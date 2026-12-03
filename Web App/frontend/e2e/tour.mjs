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
await ctx.addInitScript(({ t }) => {
  localStorage.setItem('token', t);
  localStorage.setItem('studentId', '2');
  localStorage.setItem('studentNumber', 'STU001');
  localStorage.setItem('fullName', 'Test Student');
  localStorage.setItem('role', 'Student');
}, { t: token('Student', 2) });
const page = await ctx.newPage();

await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' });
const dialog = page.getByRole('dialog');
const tooltip = page.getByTestId('tour-tooltip');
await dialog.waitFor({ state: 'visible', timeout: 8000 });
check('tour opens on first dashboard visit', await dialog.count() === 1);
check('mascot appears with the tour', await page.getByRole('button', { name: 'Boop the LUMÉ tour guide' }).count() === 1);
check('tour starts at step 1', /step 1 of 4/i.test(await tooltip.innerText()));
check('tour highlights the balance', await page.locator('[data-tour="balance"]').count() === 1);

await dialog.getByRole('button', { name: 'Next' }).click();
check('tour advances to step 2', /step 2 of 4/i.test(await tooltip.innerText()));
await dialog.getByRole('button', { name: 'Back' }).click();
check('tour goes back to step 1', /step 1 of 4/i.test(await tooltip.innerText()));

for (let i = 0; i < 4; i++) {
  await dialog.getByRole('button', { name: i === 3 ? 'Finish' : 'Next' }).click();
  await page.waitForTimeout(300);
}
check('tour closes after finish', await dialog.count() === 0);
check('mascot disappears with the tour', await page.getByRole('button', { name: /Boop the LUMÉ/ }).count() === 0);
check('no mascot outside the tour', await page.getByRole('button', { name: /Boop the LUMÉ/ }).count() === 0);
check('tour completion persists', await page.evaluate(() => localStorage.getItem('ecashierTourDone')) === 'true');

await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
check('tour does not reopen after completion', await dialog.count() === 0);
check('no mascot after reload', await page.getByRole('button', { name: /Boop the LUMÉ/ }).count() === 0);

await page.getByRole('button', { name: 'Take the tour' }).click();
await dialog.waitFor({ state: 'visible', timeout: 3000 });
check('take the tour replays', await dialog.count() === 1);
check('tour mascot returns', await page.getByRole('button', { name: 'Boop the LUMÉ tour guide' }).isVisible());
await dialog.getByRole('button', { name: 'Skip' }).click();
check('skip closes the tour', await dialog.count() === 0);
check('no mascot after skip', await page.getByRole('button', { name: /Boop the LUMÉ/ }).count() === 0);

// Mobile tooltip must stay inside the viewport, and the mascot is desktop-only
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(300);
await page.getByRole('button', { name: 'Take the tour' }).click();
await dialog.waitFor({ state: 'visible', timeout: 3000 });
check('tour mascot hidden on mobile', !(await page.getByRole('button', { name: 'Boop the LUMÉ tour guide' }).isVisible()));
const box = await tooltip.boundingBox();
check('tour fits on mobile', Boolean(box) && box.x >= 0 && box.x + box.width <= 390, JSON.stringify(box));
await dialog.getByRole('button', { name: 'Skip' }).click();
check('no mascot after mobile tour', await page.getByRole('button', { name: /Boop the LUMÉ/ }).count() === 0);

await page.setViewportSize({ width: 1024, height: 768 });
await page.waitForTimeout(300);
await page.getByRole('button', { name: 'Take the tour' }).click();
await dialog.waitFor({ state: 'visible', timeout: 3000 });
check('tour mascot hidden on small desktop', !(await page.getByRole('button', { name: 'Boop the LUMÉ tour guide' }).isVisible()));
await dialog.getByRole('button', { name: 'Skip' }).click();

await page.setViewportSize({ width: 1280, height: 800 });
await page.waitForTimeout(300);
await page.getByRole('button', { name: 'Take the tour' }).click();
await dialog.waitFor({ state: 'visible', timeout: 3000 });
check('tour mascot visible on large desktop', await page.getByRole('button', { name: 'Boop the LUMÉ tour guide' }).isVisible());
await dialog.getByRole('button', { name: 'Skip' }).click();
check('no mascot after desktop tour', await page.getByRole('button', { name: /Boop the LUMÉ/ }).count() === 0);

await browser.close();
if (failures.length) {
  console.error(`\n${failures.length} tour check(s) failed`);
  process.exit(1);
}
console.log('\ntour checks passed');
