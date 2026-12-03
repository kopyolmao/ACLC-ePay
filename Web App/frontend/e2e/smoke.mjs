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
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const consoleErrors = [];
page.on('console', (msg) => msg.type() === 'error' && consoleErrors.push(msg.text()));
page.on('pageerror', (err) => consoleErrors.push(String(err)));

const login = async (role, id) => {
  await page.goto(`${BASE}/login`);
  await page.evaluate((data) => {
    localStorage.setItem('token', data.token);
    localStorage.setItem('studentId', String(data.id));
    localStorage.setItem('role', data.role);
    localStorage.setItem('ecashierTourDone', 'true');
  }, { token: token(role, id), id, role });
};

await login('Admin', 1);

await page.goto(`${BASE}/admin/dashboard`, { waitUntil: 'networkidle' });
const studentTile = page.getByRole('button', { name: /Total Students/ });
check('admin dashboard stats are not clickable', await studentTile.count() === 0);
check('admin dashboard shows total students', await page.getByText('Total Students', { exact: true }).count() === 1);
check('admin summary band has no buttons', await page.locator('section[aria-label="Summary"] button').count() === 0);
check('dashboard duplicate shortcuts removed', await page.getByRole('button', { name: /View All Payments|View All Students/ }).count() === 0);

await page.goto(`${BASE}/admin/payments`, { waitUntil: 'networkidle' });
const pendingCard = page.getByRole('button', { name: /Pending/ });
await pendingCard.click();
check('pending stat card filters table', await pendingCard.getAttribute('aria-pressed') === 'true');
const failedCard = page.getByRole('button', { name: /Failed/ });
await failedCard.click();
check('failed stat card filters table', await failedCard.getAttribute('aria-pressed') === 'true');
check('status dropdown removed', await page.locator('select').count() === 1);
check('filtered total label', await page.getByText('Filtered Total', { exact: true }).count() === 1);
check('success wording consistent', await page.getByText('Successful', { exact: true }).count() === 0);

await page.goto(`${BASE}/admin/students`, { waitUntil: 'networkidle' });
const hoverCards = await page.locator('[class*="hover:scale"]').count();
check('admin students stat cards no longer lift', hoverCards === 0, `${hoverCards} found`);
check('student import actions labelled', await page.getByText('Download Template', { exact: true }).count() === 1 && await page.getByText('Import Students', { exact: true }).count() === 1);

await page.goto(`${BASE}/admin/fees`, { waitUntil: 'networkidle' });
check('fee import actions labelled', await page.getByText('Download Template', { exact: true }).count() === 1 && await page.getByText('Import Fees', { exact: true }).count() === 1);

await login('Student', 2);
await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' });
check('dashboard assessment wording', await page.getByText('Total Assessment', { exact: true }).count() === 1);
check('dashboard outstanding balance wording', await page.getByText('Outstanding Balance', { exact: true }).count() === 1);

await page.goto(`${BASE}/balance`, { waitUntil: 'networkidle' });
const balanceLift = await page.locator('[class*="hover:scale"]').count();
check('balance cards no longer lift', balanceLift === 0, `${balanceLift} found`);
check('balance assessment wording', await page.getByText('Total Assessment', { exact: true }).count() > 0);
check('balance outstanding wording', await page.getByText('Outstanding Balance', { exact: true }).count() > 0);

await page.goto(`${BASE}/payments/history`, { waitUntil: 'networkidle' });
check('payment history stat cards no longer lift', await page.locator('[class*="hover:scale"]').count() === 0);
const historyText = await page.locator('body').innerText();
check('payment description is human readable', !historyText.includes('PERIODS:'));
check('receipt actions labelled', await page.getByRole('button', { name: 'View Receipt' }).count() > 0 && await page.getByRole('button', { name: /Download PDF/ }).count() > 0);

await page.goto(`${BASE}/admin/payments`, { waitUntil: 'networkidle' });
check('student blocked from admin pages', page.url().endsWith('/dashboard'), page.url());

await login('Admin', 1);
await page.goto(`${BASE}/balance`, { waitUntil: 'networkidle' });
check('admin blocked from student pages', page.url().endsWith('/admin/dashboard'), page.url());

check('no console errors', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));

await browser.close();
if (failures.length) {
  console.error(`\n${failures.length} check(s) failed`);
  process.exit(1);
}
console.log('\nall checks passed');
