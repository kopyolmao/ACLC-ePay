import { chromium } from 'playwright';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const API = 'http://localhost:5000/api';
const BASE = 'http://localhost:5173';
const SHOTS = path.join(process.env.TEMP, 'ecashier-shots', 'defense');
fs.mkdirSync(SHOTS, { recursive: true });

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
const call = async (method, p, auth, body) => {
  const res = await fetch(API + p, {
    method,
    headers: { Authorization: `Bearer ${auth}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  try { return { status: res.status, data: JSON.parse(text) }; } catch { return { status: res.status, data: text }; }
};

const stamp = Date.now();
const usn = `TMPUI${stamp}`;
let tempId = null;
const failures = [];
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(name);
};

const browser = await chromium.launch();
try {
  const created = await call('POST', '/students/bulk-upload', admin, [{
    studentNumber: usn,
    fullName: 'Temporary Payable Student',
    email: `tmpui${stamp}@example.com`,
    address: null,
    course: 'BSIT',
    yearLevel: '1st Year',
  }]);
  const list = await call('GET', `/students?search=${usn}`, admin);
  tempId = list.data?.[0]?.id;
  check('temp student created', created.status === 200 && Boolean(tempId));

  await call('POST', '/fees/create', admin, {
    studentId: tempId,
    feeType: 'Laboratory',
    semester: 'Defense Check',
    totalAmount: 500,
    dueDate: '2026-12-31',
  });

  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(({ t, id }) => {
    localStorage.setItem('token', t);
    localStorage.setItem('studentId', String(id));
    localStorage.setItem('role', 'Student');
    localStorage.setItem('fullName', 'Temporary Payable Student');
    localStorage.setItem('studentNumber', 'TMPUI');
  }, { t: token('Student', tempId), id: tempId });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));

  await page.goto(`${BASE}/balance`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  check('non-tuition fee visible in balance', (await page.getByText('Laboratory', { exact: true }).count()) > 0);
  await page.screenshot({ path: path.join(SHOTS, 'full-payment-balance.png') });

  await page.getByRole('button', { name: /Pay Now/ }).first().click();
  await page.waitForURL(/\/payments\/new/, { timeout: 15000 });
  await page.waitForTimeout(800);
  check('full payment period rendered', (await page.getByText('Full Payment', { exact: true }).count()) > 0);
  check('full payment amount rendered', (await page.getByText('₱500.00', { exact: true }).count()) > 0);
  check('no console errors on payment page', errors.length === 0, errors.slice(0, 3).join(' | '));
  await page.screenshot({ path: path.join(SHOTS, 'full-payment-select.png'), fullPage: false });
  await ctx.close();
} finally {
  if (tempId) {
    const del = await call('DELETE', `/students/${tempId}`, admin);
    check('temp student cleaned up', del.status === 200, JSON.stringify(del.data));
  }
  await browser.close();
}

if (failures.length) {
  console.error(`\n${failures.length} check(s) failed`);
  process.exit(1);
}
console.log('\nfull payment UI checks passed');
