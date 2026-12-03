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
const token = (role, id) => sign({
  nameid: String(id), role,
  'http://schemas.microsoft.com/ws/2008/06/identity/claims/role': role,
  iss: 'ECashierAPI', aud: 'ECashierClient',
  exp: Math.floor(Date.now() / 1000) + 3600,
});

const admin = token('Admin', 1);
const student = token('Student', 2);
const mustChangeToken = sign({
  nameid: '2', role: 'Student',
  'http://schemas.microsoft.com/ws/2008/06/identity/claims/role': 'Student',
  mustChangePassword: 'true',
  iss: 'ECashierAPI', aud: 'ECashierClient',
  exp: Math.floor(Date.now() / 1000) + 3600,
});

const call = async (method, path, auth, body) => {
  const res = await fetch(API + path, {
    method,
    headers: { Authorization: `Bearer ${auth}`, 'Content-Type': 'application/json' },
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
const usn = `TMP${stamp}`;
let tempId = null;

try {
  // Create a disposable student
  const created = await call('POST', '/students/bulk-upload', admin, [{
    studentNumber: usn,
    fullName: 'Temporary Defense Check',
    email: `tmp${stamp}@example.com`,
    address: null,
    course: 'BSIT',
    yearLevel: '1st Year',
  }]);
  check('temp student created', created.status === 200 && created.data.createdCount === 1, JSON.stringify(created.data));

  const list = await call('GET', `/students?search=${usn}`, admin);
  tempId = list.data?.[0]?.id;
  check('temp student found', Boolean(tempId));

  // Non-tuition fee gets a Full Payment period
  const lab = await call('POST', '/fees/create', admin, {
    studentId: tempId,
    feeType: 'Laboratory',
    semester: 'Defense Check',
    totalAmount: 500,
    dueDate: '2026-12-31',
  });
  check('non-tuition fee created', lab.status === 200, JSON.stringify(lab.data));

  const tempToken = token('Student', tempId);
  const fees = await call('GET', `/fees/student/${tempId}`, tempToken);
  const labFee = fees.data?.find((f) => f.semester === 'Defense Check' && f.feeType === 'Laboratory');
  check('non-tuition fee is payable', labFee?.paymentPeriods?.length === 1 && labFee.paymentPeriods[0].periodName === 'Full Payment', JSON.stringify(labFee?.paymentPeriods));

  // Mismatched tuition periods are rejected
  const badTuition = await call('POST', '/fees/create', admin, {
    studentId: tempId,
    feeType: 'Tuition',
    semester: 'Defense Check',
    totalAmount: 100,
    dueDate: '2026-12-31',
    periodAmounts: [
      { periodName: 'Prelim', amount: 25 },
      { periodName: 'Midterm', amount: 25 },
      { periodName: 'Prefinal', amount: 25 },
      { periodName: 'Final', amount: 10 },
    ],
  });
  check('mismatched period sum rejected', badTuition.status === 400, JSON.stringify(badTuition.data));

  // Tuition without periods is rejected
  const noPeriods = await call('POST', '/fees/create', admin, {
    studentId: tempId,
    feeType: 'Tuition',
    semester: 'Defense Check 2',
    totalAmount: 100,
    dueDate: '2026-12-31',
  });
  check('tuition without periods rejected', noPeriods.status === 400, JSON.stringify(noPeriods.data));

  // Cannot initiate a payment above the balance
  const overpay = await call('POST', '/payments/initiate', tempToken, {
    paymentType: 'Laboratory',
    amount: 600,
    description: 'Overpay attempt',
    feeStructureId: labFee?.id,
    selectedPeriodIds: labFee?.paymentPeriods?.map((p) => p.id),
  });
  check('overpayment rejected', overpay.status === 400, JSON.stringify(overpay.data));

  // Cannot pay another student's fee
  const otherFee = await call('POST', '/payments/initiate', student, {
    paymentType: 'Laboratory',
    amount: 500,
    description: 'IDOR attempt',
    feeStructureId: labFee?.id,
    selectedPeriodIds: labFee?.paymentPeriods?.map((p) => p.id),
  });
  check('cross-student fee payment rejected', otherFee.status === 400, JSON.stringify(otherFee.data));

  // Manual allocation is admin-only
  const allocate = await call('PUT', `/fees/${labFee?.id}/allocate-payment`, tempToken, { amount: 500 });
  check('manual allocation blocked for students', allocate.status === 403, JSON.stringify(allocate.data));

  // Forced password change blocks every endpoint except change-password
  const blocked = await call('GET', '/fees/my-balance', mustChangeToken);
  check('must-change-password blocks other endpoints', blocked.status === 403, JSON.stringify(blocked.data));
  const allowed = await call('POST', '/auth/change-password', mustChangeToken, {
    currentPassword: 'wrong-password',
    newPassword: 'NewPassword123!',
  });
  check('must-change-password allows change-password endpoint', allowed.status !== 403, JSON.stringify(allowed.data));

  // Paid periods and mismatched amounts are rejected at payment initiation
  await call('POST', '/fees/create', admin, {
    studentId: tempId,
    feeType: 'Tuition',
    semester: 'Defense Tuition',
    totalAmount: 100,
    dueDate: '2026-12-31',
    periodAmounts: [
      { periodName: 'Prelim', amount: 25 },
      { periodName: 'Midterm', amount: 25 },
      { periodName: 'Prefinal', amount: 25 },
      { periodName: 'Final', amount: 25 },
    ],
  });
  const allFees = await call('GET', `/fees/student/${tempId}`, tempToken);
  const tuition = allFees.data?.find((f) => f.semester === 'Defense Tuition');
  const prelim = tuition?.paymentPeriods?.find((p) => p.periodName === 'Prelim');
  const midterm = tuition?.paymentPeriods?.find((p) => p.periodName === 'Midterm');

  await call('PUT', `/fees/${tuition?.id}/allocate-payment`, admin, {
    amount: 25,
    selectedPeriodIds: [prelim?.id],
  });
  const paidPeriod = await call('POST', '/payments/initiate', tempToken, {
    paymentType: 'Tuition',
    amount: 25,
    description: 'Already paid attempt',
    feeStructureId: tuition?.id,
    selectedPeriodIds: [prelim?.id],
  });
  check('already-paid period rejected', paidPeriod.status === 400, JSON.stringify(paidPeriod.data));

  const mismatch = await call('POST', '/payments/initiate', tempToken, {
    paymentType: 'Tuition',
    amount: 10,
    description: 'Amount mismatch attempt',
    feeStructureId: tuition?.id,
    selectedPeriodIds: [midterm?.id],
  });
  check('amount/period mismatch rejected', mismatch.status === 400, JSON.stringify(mismatch.data));
} finally {
  if (tempId) {
    const del = await call('DELETE', `/students/${tempId}`, admin);
    check('temp student cleaned up', del.status === 200, JSON.stringify(del.data));
  }
}

if (failures.length) {
  console.error(`\n${failures.length} integrity check(s) failed`);
  process.exit(1);
}
console.log('\nall integrity checks passed');
