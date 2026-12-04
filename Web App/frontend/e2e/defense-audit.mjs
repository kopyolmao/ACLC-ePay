import { chromium } from 'playwright';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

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

const browser = await chromium.launch();
const results = [];
const issues = [];

async function makeContext(role, id) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(({ t, id, role }) => {
    localStorage.setItem('token', t);
    localStorage.setItem('studentId', String(id));
    localStorage.setItem('role', role);
    localStorage.setItem('ecashierTourDone', 'true');
    localStorage.setItem('fullName', role === 'Admin' ? 'System Administrator' : 'Test Student');
    localStorage.setItem('studentNumber', role === 'Admin' ? 'ADMIN001' : 'STU001');
  }, { t: token(role, id), id, role });
  return ctx;
}

async function auditRoute(ctx, route, label) {
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + String(e).slice(0, 200)));
  page.on('response', (r) => {
    if (r.status() >= 400 && r.url().includes('/api/')) errors.push(`HTTP ${r.status()} ${r.url()}`);
  });
  await page.goto(BASE + route, { waitUntil: 'networkidle', timeout: 45000 });
  await page.waitForTimeout(600);
  const info = await page.evaluate(() => {
    const text = document.body.innerText;
    return {
      url: location.pathname,
      title: document.querySelector('h1')?.innerText || '',
      suspicious: ['undefined', 'NaN', 'PERIODS:', 'Invalid Date', 'null'].filter((s) => text.includes(s)),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      text: text.slice(0, 4000),
      buttons: [...document.querySelectorAll('button')].map((b) => ({
        text: b.innerText.trim().slice(0, 40),
        aria: b.getAttribute('aria-label'),
        title: b.getAttribute('title'),
        disabled: b.disabled,
      })).filter((b) => b.text || b.aria || b.title),
      inputs: [...document.querySelectorAll('input, select, textarea')].map((i) => ({
        tag: i.tagName, type: i.type, placeholder: i.placeholder, disabled: i.disabled, value: i.value?.slice(0, 40),
      })),
    };
  });
  await page.screenshot({ path: path.join(SHOTS, `${label}.png`), fullPage: false });
  const row = { label, route, ...info, errors };
  results.push(row);
  if (errors.length) issues.push(`[${label}] console/api: ${errors.slice(0, 3).join(' | ')}`);
  if (info.suspicious.length) issues.push(`[${label}] suspicious text: ${info.suspicious.join(', ')}`);
  if (info.overflow > 0) issues.push(`[${label}] horizontal overflow ${info.overflow}px at 1440`);
  await page.close();
  return row;
}

const studentCtx = await makeContext('Student', 2);
const adminCtx = await makeContext('Admin', 1);

const studentRoutes = [
  ['/dashboard', 'student-dashboard'],
  ['/balance', 'student-balance'],
  ['/payments/history', 'student-payments'],
  ['/settings', 'student-settings'],
];
const adminRoutes = [
  ['/admin/dashboard', 'admin-dashboard'],
  ['/admin/students', 'admin-students'],
  ['/admin/payments', 'admin-payments'],
  ['/admin/fees', 'admin-fees'],
  ['/admin/students/2/history', 'admin-student-history'],
];

for (const [route, label] of studentRoutes) await auditRoute(studentCtx, route, label);
for (const [route, label] of adminRoutes) await auditRoute(adminCtx, route, label);

// Role guard: student opening admin area, admin opening student area
async function guardCheck(ctx, route, label, expectPath) {
  const page = await ctx.newPage();
  await page.goto(BASE + route, { waitUntil: 'networkidle', timeout: 45000 });
  await page.waitForTimeout(800);
  const actual = await page.evaluate(() => location.pathname + ' | ' + document.body.innerText.slice(0, 120).replace(/\s+/g, ' '));
  await page.screenshot({ path: path.join(SHOTS, `${label}.png`) });
  results.push({ label, route, guardActual: actual, expectPath });
  if (!actual.startsWith(expectPath)) {
    issues.push(`[ROLE GUARD] ${label}: went to ${actual.split(' | ')[0]} (expected ${expectPath}) — student sees admin UI or admin sees student UI`);
  }
  await page.close();
}
await guardCheck(studentCtx, '/admin/dashboard', 'guard-student-admin', '/dashboard');
await guardCheck(adminCtx, '/dashboard', 'guard-admin-student', '/admin/dashboard');

// Navigation: click every sidebar item as admin
{
  const page = await adminCtx.newPage();
  await page.goto(BASE + '/admin/dashboard', { waitUntil: 'networkidle' });
  const nav = await page.locator('nav button').allInnerTexts();
  results.push({ label: 'admin-nav', nav });
  for (const name of ['Students', 'Payments', 'Fees', 'Dashboard']) {
    const btn = page.locator('nav button').filter({ hasText: name }).first();
    if (await btn.count()) {
      await btn.click();
      await page.waitForTimeout(700);
      if (!page.url().includes('/admin/')) issues.push(`[NAV] admin ${name} did not navigate, url ${page.url()}`);
    }
  }
  await page.close();
}

// Mobile: 390px overflow on every route
for (const [ctx, routes] of [[studentCtx, studentRoutes], [adminCtx, adminRoutes]]) {
  const page = await ctx.newPage();
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [route, label] of routes) {
    await page.goto(BASE + route, { waitUntil: 'networkidle', timeout: 45000 });
    await page.waitForTimeout(300);
    const o = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      h1: document.querySelector('h1')?.innerText,
    }));
    if (o.overflow > 0) issues.push(`[MOBILE] ${label}: horizontal overflow ${o.overflow}px`);
    await page.screenshot({ path: path.join(SHOTS, `mobile-${label}.png`) });
  }
  await page.close();
}

// Admin students interactions
{
  const page = await adminCtx.newPage();
  await page.goto(BASE + '/admin/students', { waitUntil: 'networkidle' });
  const search = page.getByPlaceholder(/Search by name/);
  await search.fill('zzzznomatch');
  await page.waitForTimeout(500);
  const emptyText = await page.locator('body').innerText();
  results.push({ label: 'students-search-empty', hasEmptyState: /no students/i.test(emptyText), rowCount: await page.locator('tbody tr').count() });
  if (!/no students/i.test(emptyText)) issues.push('[EMPTY STATE] admin students has no empty message for unmatched search');
  await search.fill('');
  await page.waitForTimeout(300);

  const addBtn = page.getByRole('button', { name: /Add Student/ });
  await addBtn.click();
  await page.waitForTimeout(400);
  const addModal = page.locator('.fixed.inset-0').last();
  const addText = (await addModal.innerText()).slice(0, 600);
  await page.screenshot({ path: path.join(SHOTS, 'modal-add-student.png') });
  results.push({ label: 'add-student-modal', text: addText });
  // submit empty
  const submit = addModal.getByRole('button', { name: /Add Student|Create|Save/i }).last();
  let nativeBlocked = false;
  if (await submit.count()) {
    await submit.click();
    await page.waitForTimeout(400);
    nativeBlocked = await page.evaluate(() => !document.querySelector('input:invalid') === false);
  }
  results.push({ label: 'add-student-validation', nativeBlocked });
  await page.keyboard.press('Escape');
  const closeBtn = addModal.locator('button').first();
  if (await closeBtn.count()) await closeBtn.click().catch(() => {});
  await page.waitForTimeout(300);

  // Quick view first row
  const quick = page.locator('tbody button[title="Quick View"]').first();
  if (await quick.count()) {
    await quick.click();
    await page.waitForTimeout(500);
    const t = (await page.locator('.fixed.inset-0').last().innerText()).slice(0, 800);
    results.push({ label: 'student-quick-view', text: t });
    await page.screenshot({ path: path.join(SHOTS, 'modal-student-quick-view.png') });
    await page.keyboard.press('Escape');
    await page.locator('.fixed.inset-0').last().locator('button').first().click().catch(() => {});
  }
  await page.close();
}

// Admin fees create modal
{
  const page = await adminCtx.newPage();
  await page.goto(BASE + '/admin/fees', { waitUntil: 'networkidle' });
  const create = page.getByRole('button', { name: /Create Fee/ });
  if (await create.count()) {
    await create.click();
    await page.waitForTimeout(500);
    const modal = page.locator('.fixed.inset-0').last();
    const text = (await modal.innerText()).slice(0, 1200);
    results.push({ label: 'create-fee-modal', text });
    await page.screenshot({ path: path.join(SHOTS, 'modal-create-fee.png') });
    const inputs = await modal.locator('input, select').evaluateAll((els) => els.map((e) => ({
      tag: e.tagName, type: e.type, placeholder: e.placeholder, value: e.value, name: e.name,
    })));
    results.push({ label: 'create-fee-inputs', inputs });
    await page.keyboard.press('Escape');
    await modal.locator('button').first().click().catch(() => {});
    await page.waitForTimeout(300);
  }
  await page.close();
}

// Admin payments detail
{
  const page = await adminCtx.newPage();
  await page.goto(BASE + '/admin/payments', { waitUntil: 'networkidle' });
  const view = page.getByRole('button', { name: /View Details/ }).first();
  if (await view.count()) {
    await view.click();
    await page.waitForTimeout(500);
    const modal = page.locator('.fixed.inset-0').last();
    const text = (await modal.innerText()).slice(0, 1000);
    results.push({ label: 'payment-detail-modal', text });
    await page.screenshot({ path: path.join(SHOTS, 'modal-payment-detail.png') });
    await page.keyboard.press('Escape');
    await modal.locator('button').first().click().catch(() => {});
  }
  await page.close();
}

// Settings tabs
{
  const page = await studentCtx.newPage();
  await page.goto(BASE + '/settings', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /Security/ }).click();
  await page.waitForTimeout(300);
  const security = await page.locator('body').innerText();
  results.push({ label: 'settings-security', hasCurrent: /Current Password/.test(security), hasNew: /New Password/.test(security), hasConfirm: /Confirm New Password/.test(security) });
  await page.screenshot({ path: path.join(SHOTS, 'student-settings-security.png') });

  // Check editable identity fields
  await page.getByRole('button', { name: /Profile Information/ }).click();
  await page.waitForTimeout(300);
  const disabled = await page.evaluate(() => {
    const labels = [...document.querySelectorAll('label')];
    const target = labels.find((l) => /Course/.test(l.innerText));
    const input = target?.parentElement?.querySelector('input');
    return input ? input.disabled : null;
  });
  results.push({ label: 'settings-course-disabled', disabled });
  if (disabled === false) issues.push('[LOGIC] student can edit Course/Year — identity fields should be read-only');
  await page.close();
}

fs.writeFileSync(path.join(SHOTS, 'audit.json'), JSON.stringify({ results, issues }, null, 2));
console.log(JSON.stringify({ issues, count: results.length }, null, 2));
await browser.close();
