import { chromium } from 'playwright';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const BASE = 'http://localhost:5173';
const OUT = path.join(process.env.TEMP, 'ecashier-shots', 'mobile-routes');
fs.mkdirSync(OUT, { recursive: true });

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

const routes = [
  ['login', '/login', null],
  ['dashboard', '/dashboard', 'student'],
  ['balance', '/balance', 'student'],
  ['payments-new', '/payments/new', 'student'],
  ['payments-history', '/payments/history', 'student'],
  ['settings', '/settings', 'student'],
  ['change-password', '/change-password', 'student-must-change'],
  ['admin-dashboard', '/admin/dashboard', 'admin'],
  ['admin-payments', '/admin/payments', 'admin'],
  ['admin-students', '/admin/students', 'admin'],
  ['admin-fees', '/admin/fees', 'admin'],
  ['admin-student-history', '/admin/students/2/history', 'admin'],
  ['not-found', '/this-route-does-not-exist', 'student'],
];

const browser = await chromium.launch();
const findings = [];

async function audit(route, who, width, height) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 3,
  });
  await ctx.addInitScript(({ role, tokenValue, mustChange }) => {
    localStorage.clear();
    if (!role) return;
    localStorage.setItem('token', tokenValue);
    localStorage.setItem('studentId', role === 'Admin' ? '1' : '2');
    localStorage.setItem('studentNumber', role === 'Admin' ? 'ADMIN001' : 'STU001');
    localStorage.setItem('fullName', role === 'Admin' ? 'System Administrator' : 'Test Student');
    localStorage.setItem('role', role);
    localStorage.setItem('ecashierTourDone', 'true');
    if (mustChange) localStorage.setItem('mustChangePassword', 'true');
  }, {
    role: who === 'admin' ? 'Admin' : who ? 'Student' : null,
    tokenValue: who ? token(who === 'admin' ? 'Admin' : 'Student', who === 'admin' ? 1 : 2) : '',
    mustChange: who === 'student-must-change',
  });

  const page = await ctx.newPage();
  const consoleErrors = [];
  page.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()));
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  await page.goto(BASE + route, { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);

  const result = await page.evaluate(() => {
    const vw = window.innerWidth;
    const issues = [];
    const doc = document.documentElement;

    if (doc.scrollWidth > vw + 1) {
      issues.push(`page overflows horizontally (${doc.scrollWidth} > ${vw})`);
    }

    const burger = [...document.querySelectorAll('button')].find((b) => {
      const c = String(b.className);
      return c.includes('fixed') && c.includes('top-4') && c.includes('left-4');
    });
    const header = document.querySelector('header');

    const inScroller = (el) => {
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const ox = getComputedStyle(p).overflowX;
        if (ox === 'auto' || ox === 'scroll') return true;
      }
      return false;
    };

    if (burger) {
      const br = burger.getBoundingClientRect();
      for (const el of document.querySelectorAll('h1,h2,h3,p,button,a,span,td,th,dd,dt')) {
        if (el === burger || el.contains(burger) || burger.contains(el)) continue;
        const style = getComputedStyle(el);
        if (style.visibility === 'hidden' || style.display === 'none' || Number(style.opacity) === 0) continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        const overlaps = !(r.right <= br.left || r.left >= br.right || r.bottom <= br.top || r.top >= br.bottom);
        if (overlaps) issues.push(`hamburger overlaps ${el.tagName.toLowerCase()} "${(el.innerText || '').trim().slice(0, 35)}"`);
      }
    }

    for (const el of document.querySelectorAll('header h1, header p, main h1, main h2, main h3, main p, main button, main a')) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (r.right > vw + 1 && !inScroller(el)) {
        issues.push(`content clipped right: ${el.tagName.toLowerCase()} "${(el.innerText || '').trim().slice(0, 35)}" right=${Math.round(r.right)}`);
      }
    }

    const tableScrollers = [...document.querySelectorAll('main .overflow-x-auto')];
    return {
      issues: [...new Set(issues)],
      viewport: vw,
      scrollWidth: doc.scrollWidth,
      tables: tableScrollers.map((el) => ({
        client: el.clientWidth,
        scroll: el.scrollWidth,
        overflowing: el.scrollWidth > el.clientWidth + 1,
      })),
      headerHeight: header ? Math.round(header.getBoundingClientRect().height) : 0,
    };
  });

  await page.screenshot({ path: path.join(OUT, `${route.replaceAll('/', '_') || 'root'}-${width}.png`) });
  findings.push({ route, who, width, height, consoleErrors, ...result });
  await ctx.close();
}

for (const [name, route, who] of routes) {
  for (const [width, height] of [[390, 844], [360, 800]]) {
    await audit(route, who, width, height);
  }
}

await browser.close();
fs.writeFileSync(path.join(OUT, 'findings.json'), JSON.stringify(findings, null, 2));
for (const f of findings) {
  const tableNote = f.tables.some((t) => t.overflowing) ? ' [table scrolls]' : '';
  console.log(`${f.width}px ${f.route}${f.who ? ` (${f.who})` : ''}: ${f.issues.length ? f.issues.join(' | ') : 'ok'}${tableNote}`);
  if (f.consoleErrors.length) console.log(`  console: ${f.consoleErrors.join(' | ')}`);
}

const problems = findings.filter((f) => f.issues.length || f.consoleErrors.length);
if (problems.length) {
  console.error(`\n${problems.length} mobile route(s) need attention`);
  process.exitCode = 1;
} else {
  console.log('\nmobile route checks passed');
}
