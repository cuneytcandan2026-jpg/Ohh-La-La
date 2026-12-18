// Phase 4: booking error states and manage/cancel against the LOCAL mock API only.
//   node phase4-booking.mjs http://127.0.0.1:3020 http://127.0.0.1:3051 "<manage link printed by the mock>"
// Mock names: "taken" → slot_taken, "limit" → rate_limited, "fail" → server_error, "nomail" → booked, no email.
import { createRequire } from 'module';
const require = createRequire('C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/package.json');
const puppeteer = require('puppeteer-core');
import path from 'path';

const [, , BASE = 'http://127.0.0.1:3020', MOCK = 'http://127.0.0.1:3051', MANAGE = ''] = process.argv;
const out = (await import('url')).fileURLToPath(new URL('./shots/', import.meta.url));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, total = 0;
const check = (name, ok, info = '') => { total++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? `  (${info})` : ''}`); };

const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--no-sandbox'] });
async function open(url, W = 390) {
  const p = await browser.newPage();
  await p.setViewport({ width: W, height: W < 800 ? 844 : 900, isMobile: W < 800, hasTouch: W < 800 });
  await p.evaluateOnNewDocument(() => { try { localStorage.setItem('cookie-consent', 'denied'); localStorage.setItem('oll-loyalty-prompt', 'audit'); } catch {} });
  await p.setRequestInterception(true);
  p.on('request', req => { const u = req.url(); if (/script\.google|web3forms/.test(u)) return req.abort(); req.continue(); });
  p.errors = []; p.on('pageerror', e => p.errors.push(String(e).slice(0, 160)));
  await p.goto(url, { waitUntil: 'networkidle2', timeout: 45000 });
  await sleep(800);
  return p;
}
const clickText = (p, sel, text) => p.evaluate((sel, text) => { const el = [...document.querySelectorAll(sel)].find(e => e.textContent.trim().startsWith(text) && e.getClientRects().length); el?.click(); return !!el; }, sel, text);
const setVal = (p, sel, value) => p.evaluate((sel, value) => { const el = document.querySelector(sel); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, value); el.dispatchEvent(new Event('input', { bubbles: true })); }, sel, value);
const messages = p => p.evaluate(() => [...document.querySelectorAll('[role=alert],[role=status],[aria-live]')].map(e => e.innerText.trim().replace(/\s+/g, ' ')).filter(Boolean).join(' / ').slice(0, 220));

const cases = [
  ['taken', t => /taken|gone|just been|just booked|another time|alternative/i.test(t)],
  ['limit', t => /too many|limit|try again later|call/i.test(t)],
  ['fail', t => /wrong|try again|call|couldn/i.test(t)],
  ['nomail', t => /booked in/i.test(t)],
];
for (const [name, expect] of cases) {
  const p = await open(`${BASE}/book?api=${encodeURIComponent(MOCK)}`);
  const slot = await p.waitForSelector('[role=radiogroup][aria-label="Time"] button:not([disabled])', { timeout: 20000 }).catch(() => null);
  if (!slot) { check(`${name}: slots load`, false); await p.close(); continue; }
  await slot.click(); await sleep(200);
  await clickText(p, 'button', 'Continue');
  await p.waitForSelector('#bk-name', { timeout: 5000 });
  await setVal(p, '#bk-name', `Test ${name}`);
  await setVal(p, '#bk-email', `p4-${name}-${Date.now()}@example.com`);
  await setVal(p, '#bk-phone', '07700900' + String(Math.floor(Math.random() * 900) + 100));
  await clickText(p, 'button', 'Confirm booking');
  await p.waitForFunction(() => !document.querySelector('button[aria-busy=true]'), { timeout: 20000 }).catch(() => {});
  await sleep(600);
  const text = await p.evaluate(() => document.querySelector('main')?.innerText.replace(/\s+/g, ' ') || '');
  const live = await messages(p);
  const focus = await p.evaluate(() => { const e = document.activeElement; return `${e?.tagName} ${(e?.innerText || '').trim().slice(0, 40)}`; });
  check(`${name}: right message shown`, expect(live + ' ' + text), live || text.slice(0, 160));
  console.log(`      focus → ${focus}`);
  if (name === 'nomail') console.log(`      email note: ${/email|inbox/i.test(text) ? (text.match(/[^.]*(email|inbox)[^.]*\./i) || [''])[0].trim() : '(none)'}`);
  if (name === 'taken') console.log(`      alternatives offered: ${await p.evaluate(() => document.querySelectorAll('[role=radiogroup] button:not([disabled])').length)}`);
  check(`${name}: no page errors`, p.errors.length === 0, p.errors.join(' | '));
  await p.evaluate(() => (document.querySelector('[role=alert]') || document.querySelector('h2[tabindex="-1"]'))?.scrollIntoView({ block: 'center' }));
  await p.screenshot({ path: path.join(out, `p4-book-${name}-390.png`) });
  await p.close();
}

// Slots endpoint states
for (const [label, url] of [['API down → fallback form', `${BASE}/book?api=http://127.0.0.1:3999`]]) {
  const p = await open(url);
  await p.waitForSelector('#rq-name', { timeout: 40000 }).catch(() => {});
  check(label, await p.evaluate(() => !!document.getElementById('rq-name')));
  await p.close();
}

// Manage + cancel
if (MANAGE) {
  const u = new URL(MANAGE);
  const p = await open(`${BASE}/booking/manage?api=${encodeURIComponent(MOCK)}${u.hash}`);
  await sleep(1500);
  const before = await p.evaluate(() => document.querySelector('main')?.innerText.replace(/\s+/g, ' ').slice(0, 300));
  check('manage page shows the booking', /cancel/i.test(before) && /\d/.test(before), before.slice(0, 140));
  await p.screenshot({ path: path.join(out, 'p4-manage-390.png') });
  const c1 = await clickText(p, 'button', 'Cancel');
  await sleep(600);
  const confirm = await p.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.getClientRects().length).map(b => b.textContent.trim()));
  console.log(`      buttons after first click: ${confirm.join(' | ')}`);
  const c2 = await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => /yes|confirm|cancel (my|this|booking)/i.test(b.textContent) && b.getClientRects().length); b?.click(); return b?.textContent.trim(); });
  await sleep(1500);
  const after = await p.evaluate(() => document.querySelector('main')?.innerText.replace(/\s+/g, ' ').slice(0, 300));
  check('cancel completes', c1 && /cancelled/i.test(after), `${c2 || ''} → ${after.slice(0, 140)}`);
  check('manage: no page errors', p.errors.length === 0, p.errors.join(' | '));
  await p.screenshot({ path: path.join(out, 'p4-manage-cancelled-390.png') });
  await p.close();
}
await browser.close();
console.log(`\n${pass}/${total} passed`);
