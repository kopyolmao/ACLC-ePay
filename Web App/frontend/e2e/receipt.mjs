import { chromium } from 'playwright';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const BASE = 'http://localhost:5173';
const SHOTS = path.join(process.env.TEMP, 'ecashier-shots', 'defense');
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
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
await ctx.addInitScript(({ t }) => {
  localStorage.setItem('token', t);
  localStorage.setItem('studentId', '2');
  localStorage.setItem('role', 'Student');
  localStorage.setItem('fullName', 'Test Student');
}, { t: token('Student', 2) });
const page = await ctx.newPage();
await page.goto(`${BASE}/payments/history`, { waitUntil: 'networkidle' });
await page.waitForTimeout(600);

const downloadPromise = page.waitForEvent('download', { timeout: 20000 });
await page.getByRole('button', { name: /Download PDF/ }).first().click();
const download = await downloadPromise;
const target = path.join(SHOTS, 'receipt-download.pdf');
await download.saveAs(target);
const buf = fs.readFileSync(target);
check('receipt download works', buf.length > 1000, `${buf.length} bytes`);
check('receipt is a PDF', buf.subarray(0, 4).toString() === '%PDF');

// View receipt modal carries the readable description and amount
await page.getByRole('button', { name: 'View Receipt' }).first().click();
await page.waitForTimeout(500);
const modal = page.locator('.fixed.inset-0').last();
const modalText = await modal.innerText();
check('receipt modal opens', modalText.includes('Payment Details') || modalText.includes('Receipt'));
check('receipt modal has amount', /₱100/.test(modalText));
await page.screenshot({ path: path.join(SHOTS, 'receipt-modal.png') });

await browser.close();
if (failures.length) {
  console.error(`\n${failures.length} receipt check(s) failed`);
  process.exit(1);
}
console.log('\nreceipt checks passed');
