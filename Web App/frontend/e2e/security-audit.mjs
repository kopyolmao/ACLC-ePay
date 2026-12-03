import crypto from 'node:crypto';

const API = 'http://localhost:5000/api';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const sign = (payload) => {
  const head = b64({ alg: 'HS256', typ: 'JWT' });
  const body = b64(payload);
  const sig = crypto.createHmac('sha256', 'YourSuperSecretKeyForJWTTokenGeneration12345')
    .update(`${head}.${body}`).digest('base64url');
  return `${head}.${body}.${sig}`;
};
const token = (role, id, exp = Math.floor(Date.now() / 1000) + 3600) => sign({
  nameid: String(id), role,
  'http://schemas.microsoft.com/ws/2008/06/identity/claims/role': role,
  iss: 'ECashierAPI', aud: 'ECashierClient', exp,
});

const admin = token('Admin', 1);
const student = token('Student', 2);
const expired = token('Student', 2, Math.floor(Date.now() / 1000) - 60);

const call = async (method, path, auth, body) => {
  const res = await fetch(API + path, {
    method,
    headers: auth ? { Authorization: `Bearer ${auth}`, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data };
};

const failures = [];
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(name);
};

const stamp = Date.now();
const usn = `SEC${stamp}`;
let tempId = null;

try {
  const created = await call('POST', '/students/bulk-upload', admin, [{
    studentNumber: usn,
    fullName: 'Temporary Security Check',
    email: `sec${stamp}@example.com`,
    address: null,
    course: 'BSIT',
    yearLevel: '1st Year',
  }]);
  check('temp student created', created.status === 200 && created.data.createdCount === 1);
  const list = await call('GET', `/students?search=${usn}`, admin);
  tempId = list.data?.[0]?.id;
  check('temp student found', Boolean(tempId));
  const tempToken = token('Student', tempId);

  const beforeProfile = await call('GET', '/students/me', tempToken);
  await call('PUT', `/students/${tempId}`, tempToken, {
    fullName: 'Temporary Security Check',
    email: beforeProfile.data.email,
    address: null,
    course: 'HACKED',
    yearLevel: '9th Year',
  });
  const afterProfile = await call('GET', '/students/me', tempToken);
  check(
    'student cannot change registrar fields',
    afterProfile.data.course === beforeProfile.data.course && afterProfile.data.yearLevel === beforeProfile.data.yearLevel,
    `${afterProfile.data.course}/${afterProfile.data.yearLevel}`
  );

  // Authentication boundaries
  check('no token rejected', (await call('GET', '/students/me', null)).status === 401);
  check('expired token rejected', (await call('GET', '/students/me', expired)).status === 401);
  check('garbage token rejected', (await call('GET', '/students/me', 'not-a-jwt')).status === 401);

  // Student cannot use admin endpoints
  check('student cannot list students', (await call('GET', '/students', student)).status === 403);
  check('student cannot list all fees', (await call('GET', '/fees/all', student)).status === 403);
  check('student cannot list all payments', (await call('GET', '/payments/all', student)).status === 403);
  check('student cannot create fees', (await call('POST', '/fees/create', student, {})).status === 403);
  check('student cannot bulk-upload students', (await call('POST', '/students/bulk-upload', student, [])).status === 403);
  check('student cannot delete students', (await call('DELETE', `/students/${tempId}`, student)).status === 403);
  check('student cannot reset passwords', (await call('POST', `/students/${tempId}/reset-password`, student, {})).status === 403);
  check('student cannot update payment status', (await call('PUT', '/payments/1/status', student, { status: 'Success' })).status === 403);

  // Student cannot read another student's records
  check('student cannot read admin fees', (await call('GET', '/fees/student/1', tempToken)).status === 403);
  check('student cannot read another receipt', (await call('GET', '/payments/1/receipt', tempToken)).status === 403);
  check('student cannot check another payment', (await call('POST', '/payments/1/check-status', tempToken)).status === 403);
  check('student cannot update another profile', (await call('PUT', '/students/1', tempToken, { fullName: 'Tampered' })).status === 403);

  // Admin validation
  check('admin cannot create fee for missing student', (await call('POST', '/fees/create', admin, {
    studentId: 999999, feeType: 'Tuition', semester: 'X', totalAmount: 100, dueDate: '2026-12-31',
    periodAmounts: [{ periodName: 'Prelim', amount: 100 }],
  })).status === 404);
  check('admin cannot create zero fee', (await call('POST', '/fees/create', admin, {
    studentId: tempId, feeType: 'Laboratory', semester: 'X', totalAmount: 0, dueDate: '2026-12-31',
  })).status === 400);
  check('admin cannot create negative fee', (await call('POST', '/fees/create', admin, {
    studentId: tempId, feeType: 'Laboratory', semester: 'X', totalAmount: -5, dueDate: '2026-12-31',
  })).status === 400);
  check('admin cannot reset missing password', (await call('POST', '/students/999999/reset-password', admin, {})).status === 404);
  check('admin cannot delete missing student', (await call('DELETE', '/students/999999', admin)).status === 404);
  check('admin cannot delete own admin account', (await call('DELETE', '/students/1', admin)).status === 400);

  // Arbitrary status strings should be rejected
  const payments = await call('GET', '/payments/all', admin);
  const first = payments.data?.[0];
  if (first) {
    const before = first.status;
    const arbitrary = await call('PUT', `/payments/${first.id}/status`, admin, { status: 'Hacked' });
    const after = await call('GET', '/payments/all', admin);
    const now = after.data?.find((p) => p.id === first.id)?.status;
    check('arbitrary payment status rejected', arbitrary.status === 400 || now === before, JSON.stringify(arbitrary.data));
    if (now !== before) {
      await call('PUT', `/payments/${first.id}/status`, admin, { status: before });
    }
  }

  // Bulk uploads must skip unknown students instead of failing the batch
  const bulk = await call('POST', '/fees/bulk-upload', admin, [{
    studentNumber: 'NO-SUCH-STUDENT', feeType: 'Tuition', semester: 'X', totalAmount: 100,
    dueDate: '2026-12-31', prelimAmount: 25, midtermAmount: 25, prefinalAmount: 25, finalAmount: 25,
  }]);
  check('bulk fee upload skips unknown student', bulk.status === 200 && bulk.data.skipped === 1, JSON.stringify(bulk.data));
} finally {
  if (tempId) {
    const del = await call('DELETE', `/students/${tempId}`, admin);
    check('temp student cleaned up', del.status === 200, JSON.stringify(del.data));
  }
}

if (failures.length) {
  console.error(`\n${failures.length} security check(s) failed`);
  process.exit(1);
}
console.log('\nall security checks passed');
