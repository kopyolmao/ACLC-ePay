import { chromium } from 'playwright';
import crypto from 'node:crypto';

const BASE = 'http://localhost:5173';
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

const failures = [];
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(name);
};

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript(({ admin, student }) => {
  if (!localStorage.getItem('token')) {
    localStorage.setItem('token', admin);
    localStorage.setItem('studentId', '1');
    localStorage.setItem('role', 'Admin');
    localStorage.setItem('ecashierTourDone', 'true');
    localStorage.setItem('fullName', 'System Administrator');
  }
  window.__adminToken = admin;
  window.__studentToken = student;
}, { admin: token('Admin', 1), student: token('Student', 2) });

const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));

// Refresh stability
for (const [route, needle] of [
  ['/admin/dashboard', 'Total Students'],
  ['/admin/students', 'Student Management'],
  ['/admin/payments', 'All Payments'],
  ['/admin/fees', 'Fee Management'],
]) {
  await page.goto(BASE + route, { waitUntil: 'networkidle' });
  await page.reload({ waitUntil: 'networkidle' });
  await page.reload({ waitUntil: 'networkidle' });
  check(`refresh stable ${route}`, await page.getByText(needle, { exact: false }).count() > 0);
}

// Browser back from student history
await page.goto(`${BASE}/admin/students`, { waitUntil: 'networkidle' });
await page.goto(`${BASE}/admin/students/2/history`, { waitUntil: 'networkidle' });
check('admin student history loads', (await page.getByText('Student Payment History').count()) > 0);
await page.goBack({ waitUntil: 'networkidle' });
check('back returns to student list', page.url().endsWith('/admin/students'), page.url());

// Unknown student ID shows a recoverable state
await page.goto(`${BASE}/admin/students/99999/history`, { waitUntil: 'networkidle' });
check('unknown student shows not-found state', (await page.getByText('Student not found').count()) > 0);
await page.getByRole('button', { name: /Back to Students/ }).click();
await page.waitForTimeout(600);
check('not-found back button works', page.url().endsWith('/admin/students'), page.url());

// Student refresh + history description
await page.evaluate((t) => {
  localStorage.setItem('token', t);
  localStorage.setItem('studentId', '2');
  localStorage.setItem('role', 'Student');
  localStorage.setItem('fullName', 'Test Student');
}, await page.evaluate(() => window.__studentToken));
await page.goto(`${BASE}/settings`, { waitUntil: 'networkidle' });
await page.reload({ waitUntil: 'networkidle' });
const settingsValues = await page.evaluate(() => [...document.querySelectorAll('input')].map((i) => i.value));
check('settings survives refresh', settingsValues.includes('BSIT'));
await page.goto(`${BASE}/payments/history`, { waitUntil: 'networkidle' });
await page.reload({ waitUntil: 'networkidle' });
const text = await page.locator('body').innerText();
check('payment history survives refresh', text.includes('First Sem') && !text.includes('PERIODS:'));
check('payment history status readable', text.includes('Success'));

// Forced password change cannot be bypassed by typing a URL
const forced = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await forced.addInitScript(({ t }) => {
  localStorage.setItem('token', t);
  localStorage.setItem('studentId', '2');
  localStorage.setItem('role', 'Student');
  localStorage.setItem('fullName', 'Test Student');
  localStorage.setItem('mustChangePassword', 'true');
}, { t: token('Student', 2) });
const forcedPage = await forced.newPage();
await forcedPage.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' });
check('forced password change redirects dashboard', forcedPage.url().endsWith('/change-password'), forcedPage.url());
await forcedPage.goto(`${BASE}/settings`, { waitUntil: 'networkidle' });
check('forced password change redirects settings', forcedPage.url().endsWith('/change-password'), forcedPage.url());
await forcedPage.goto(`${BASE}/change-password`, { waitUntil: 'networkidle' });
check('change-password page stays reachable', forcedPage.url().endsWith('/change-password'), forcedPage.url());
await forced.close();

// Unauthenticated deep links go to login
const anon = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const anonPage = await anon.newPage();
await anonPage.goto(`${BASE}/admin/fees`, { waitUntil: 'networkidle' });
check('unauthenticated admin URL goes to login', anonPage.url().endsWith('/login'), anonPage.url());
await anonPage.goto(`${BASE}/balance`, { waitUntil: 'networkidle' });
check('unauthenticated student URL goes to login', anonPage.url().endsWith('/login'), anonPage.url());
await anon.close();

check('no console errors during navigation', errors.length === 0, errors.slice(0, 3).join(' | '));

await browser.close();
if (failures.length) {
  console.error(`\n${failures.length} navigation check(s) failed`);
  process.exit(1);
}
console.log('\nnavigation checks passed');
