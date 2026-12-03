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
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript(({ t }) => {
  localStorage.setItem('token', t);
  localStorage.setItem('studentId', '1');
  localStorage.setItem('role', 'Admin');
  localStorage.setItem('fullName', 'System Administrator');
}, { t: token('Admin', 1) });
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));

await page.goto(`${BASE}/admin/fees`, { waitUntil: 'networkidle' });
await page.waitForTimeout(600);

// View fee details
const view = page.locator('button[title="View Fee Details"]').first();
check('fee rows have a details action', (await view.count()) > 0);
await view.click();
await page.waitForTimeout(1200);
const modal = page.locator('.fixed.inset-0').last();
const modalText = await modal.innerText();
check('fee details modal opens', modalText.includes('Fee Details'));
check('fee details shows periods', modalText.includes('Payment Periods') && (modalText.includes('Prelim') || modalText.includes('Full Payment')));
await page.screenshot({ path: path.join(SHOTS, 'fee-details-modal.png') });
await modal.getByRole('button', { name: 'Close' }).click();
await page.waitForTimeout(300);

// Create fee validation
await page.getByRole('button', { name: /Create Fee/ }).click();
await page.waitForTimeout(400);
const createModal = page.locator('.fixed.inset-0').last();
await createModal.locator('select').first().selectOption({ index: 1 });
await createModal.locator('input[type="text"]').first().fill('Defense Check');
await createModal.locator('input[type="date"]').fill('2026-12-31');
await createModal.locator('input[type="number"]').first().fill('100');
await page.waitForTimeout(300);
const periodInputs = createModal.locator('input[type="number"]');
const count = await periodInputs.count();
await periodInputs.nth(count - 1).fill('10');
await createModal.getByRole('button', { name: 'Create Fee' }).click();
await page.waitForTimeout(600);
const errorText = await createModal.innerText();
check('mismatched period sum blocks submit', /must add up to/i.test(errorText), errorText.slice(0, 120));
check('create modal stays open on error', (await page.locator('.fixed.inset-0').count()) > 0);
await page.screenshot({ path: path.join(SHOTS, 'fee-validation-error.png') });
await page.keyboard.press('Escape');
await page.locator('.fixed.inset-0').last().locator('button').first().click().catch(() => {});

// Admin accounts are not managed from the student list
await page.goto(`${BASE}/admin/students`, { waitUntil: 'networkidle' });
await page.waitForTimeout(600);
check(
  'admin account excluded from student list',
  (await page.locator('tbody tr', { hasText: 'System Administrator' }).count()) === 0
);
await ctx.close();

// Settings read-only identity in a student session
const studentCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await studentCtx.addInitScript(({ t }) => {
  localStorage.setItem('token', t);
  localStorage.setItem('studentId', '2');
  localStorage.setItem('role', 'Student');
  localStorage.setItem('fullName', 'Test Student');
}, { t: token('Student', 2) });
const studentPage = await studentCtx.newPage();
await studentPage.goto(`${BASE}/settings`, { waitUntil: 'networkidle' });
await studentPage.waitForTimeout(800);
const disabled = await studentPage.evaluate(() => {
  const labels = [...document.querySelectorAll('label')];
  const course = labels.find((l) => /Course/.test(l.innerText))?.parentElement?.querySelector('input');
  const year = labels.find((l) => /Year Level/.test(l.innerText))?.parentElement?.querySelector('input');
  return { course: course?.disabled, year: year?.disabled, note: document.body.innerText.includes('managed by the Registrar') };
});
check('course is read-only', disabled.course === true);
check('year level is read-only', disabled.year === true);
check('registrar note shown', disabled.note === true);
await studentPage.screenshot({ path: path.join(SHOTS, 'settings-readonly.png') });
await studentCtx.close();

check('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
if (failures.length) {
  console.error(`\n${failures.length} check(s) failed`);
  process.exit(1);
}
console.log('\nUI fix checks passed');
