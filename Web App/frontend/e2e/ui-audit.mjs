import { chromium } from 'playwright';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const BASE = 'http://localhost:5173';
const OUT = path.join(process.env.TEMP, 'ecashier-shots');
fs.mkdirSync(OUT, { recursive: true });

// Mint a JWT with the dev signing key so we can review pages without touching accounts.
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const sign = (payload) => {
  const head = b64({ alg: 'HS256', typ: 'JWT' });
  const body = b64(payload);
  const sig = crypto.createHmac('sha256', 'YourSuperSecretKeyForJWTTokenGeneration12345')
    .update(`${head}.${body}`).digest('base64url');
  return `${head}.${body}.${sig}`;
};
const token = (id, number, name, email, role) => sign({
  nameid: String(id),
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier': String(id),
  unique_name: email,
  role,
  'http://schemas.microsoft.com/ws/2008/06/identity/claims/role': role,
  iss: 'ECashierAPI',
  aud: 'ECashierClient',
  exp: Math.floor(Date.now() / 1000) + 60 * 60 * 8,
});

const users = {
  admin: { token: token(1, 'ADMIN001', 'System Administrator', 'admin@ecashier.com', 'Admin') },
  student: { token: token(2, 'STU001', 'Student', 'student@ecashier.com', 'Student') },
};

const routes = [
  ['login', '/login', null],
  ['dashboard', '/dashboard', 'student'],
  ['balance', '/balance', 'student'],
  ['payments-new', '/payments/new', 'student'],
  ['payments-history', '/payments/history', 'student'],
  ['settings', '/settings', 'student'],
  ['admin-dashboard', '/admin/dashboard', 'admin'],
  ['admin-payments', '/admin/payments', 'admin'],
  ['admin-students', '/admin/students', 'admin'],
  ['admin-fees', '/admin/fees', 'admin'],
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(BASE + '/login');

const findings = [];
for (const [name, route, who] of routes) {
  if (who) {
    await page.evaluate((data) => {
      localStorage.setItem('token', data.token);
      localStorage.setItem('studentId', data.id);
      localStorage.setItem('studentNumber', data.number);
      localStorage.setItem('fullName', data.name);
      localStorage.setItem('role', data.role);
      localStorage.setItem('ecashierTourDone', 'true');
    }, { token: users[who].token, id: who === 'admin' ? 1 : 2, number: who === 'admin' ? 'ADMIN001' : 'STU001', name: who === 'admin' ? 'System Administrator' : 'Student', role: who === 'admin' ? 'Admin' : 'Student' });
  } else {
    await page.evaluate(() => localStorage.clear());
  }

  await page.goto(BASE + route, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: true });

  const cards = await page.evaluate(() => {
    const out = [];
    const interactive = (el) => {
      for (let n = el; n && n !== document.body; n = n.parentElement) {
        const cls = String(n.className?.baseVal ?? n.className ?? '');
        if (n.hasAttribute('onclick') || n.tagName === 'A' || n.tagName === 'BUTTON' || n.getAttribute('role') === 'button' || cls.includes('cursor-pointer')) return true;
      }
      return false;
    };
    for (const el of document.querySelectorAll('[class*="hover:scale"],[class*="hover:shadow"],[class*="hover:-translate"]')) {
      const cls = String(el.className?.baseVal ?? el.className ?? '');
      if (!/rounded-(xl|2xl|3xl)/.test(cls)) continue;
      if (interactive(el)) continue;
      if (el.querySelector('button,a,input,select,textarea')) continue;
      const text = el.innerText.replace(/\s+/g, ' ').trim().slice(0, 70);
      if (text) out.push({ text, cls: cls.slice(0, 130) });
    }
    return out;
  });
  if (cards.length) findings.push({ route, cards });
  console.log(`${route} -> ${cards.length} static cards with hover affordance`);
}

fs.writeFileSync(path.join(OUT, 'findings.json'), JSON.stringify(findings, null, 2));
console.log(JSON.stringify(findings, null, 2));
await browser.close();
console.log('shots in', OUT);
