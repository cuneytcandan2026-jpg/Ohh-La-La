// Phase 3 interaction checks: menu sheet/search/filters/deep link, gallery lightbox
// (keys, swipe, focus trap, focus return), booking flow against the LOCAL mock API,
// booking fallback + message form with Web3Forms intercepted. Nothing real is sent:
// Apps Script and Web3Forms requests are blocked or answered here.
//   node phase3.mjs http://127.0.0.1:3020 http://127.0.0.1:3051
import { createRequire } from 'module';
const require = createRequire('C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/package.json');
const puppeteer = require('puppeteer-core');
import fs from 'fs';
import path from 'path';

const [, , BASE = 'http://127.0.0.1:3020', MOCK = 'http://127.0.0.1:3051'] = process.argv;
const out = (await import('url')).fileURLToPath(new URL('./shots/', import.meta.url));
fs.mkdirSync(out, { recursive: true });
const results = [];
const check = (name, ok, info = '') => { results.push({ name, ok: !!ok, info }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? `  (${info})` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--no-sandbox'] });
const web3 = [];

async function open(url, W) {
  const page = await browser.newPage();
  const H = W < 800 ? 844 : 900;
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: W < 800, hasTouch: W < 800 });
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('cookie-consent', 'denied'); localStorage.setItem('oll-loyalty-prompt', 'audit'); } catch {} });
  await page.setRequestInterception(true);
  page.on('request', req => {
    const u = req.url();
    if (u.includes('script.google.com') || u.includes('script.googleusercontent.com')) return req.abort();
    if (u.startsWith('https://api.web3forms.com')) {
      const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
      if (req.method() === 'OPTIONS') return req.respond({ status: 204, headers: cors, body: '' });
      web3.push(req.postData() || '');
      return req.respond({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ success: true, message: 'intercepted by test' }) });
    }
    req.continue();
  });
  page.errors = [];
  page.on('pageerror', e => page.errors.push(String(e).slice(0, 160)));
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 45000 });
  await sleep(800);
  return page;
}
const shot = (page, name) => page.screenshot({ path: path.join(out, `p3-${name}.png`) });
const clickText = (page, sel, text) => page.evaluate((sel, text) => {
  const el = [...document.querySelectorAll(sel)].find(e => e.textContent.trim().startsWith(text) && e.getClientRects().length);
  if (el) el.click();
  return !!el;
}, sel, text);
// React-friendly value setter
const setVal = (page, sel, value) => page.evaluate((sel, value) => {
  const el = document.querySelector(sel);
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
  el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
}, sel, value);

/* ── Menu: phone sheet, search, filter ── */
{
  const p = await open(`${BASE}/menu`, 390);
  await p.click('button[aria-haspopup="dialog"]');
  await sleep(500);
  check('menu sheet opens as a dialog with focus inside', await p.evaluate(() => !!document.querySelector('[aria-labelledby=menu-sheet-title]')?.contains(document.activeElement)));
  await shot(p, 'menu-sheet-390');
  await p.type('#menu-search-sheet', 'egg');
  await sleep(400);
  const btn = await p.evaluate(() => [...document.querySelectorAll('[aria-labelledby=menu-sheet-title] button')].map(b => b.textContent.trim()).find(t => t.startsWith('Show')));
  check('sheet shows live result count', /Show \d+ items?/.test(btn || ''), btn);
  await p.keyboard.press('Escape');
  await sleep(300);
  check('Esc closes the sheet and focus returns to the opener', await p.evaluate(() => !document.querySelector('[aria-labelledby=menu-sheet-title]') && document.activeElement?.getAttribute('aria-haspopup') === 'dialog'));
  const status = await p.evaluate(() => document.querySelector('[role=status]')?.textContent || '');
  check('search results summary shown', /results? for/.test(status), status.trim().slice(0, 60));
  await shot(p, 'menu-search-390');
  // Clear, then filter vegetarian
  await clickText(p, 'button', 'Clear all');
  await sleep(300);
  await p.click('button[aria-haspopup="dialog"]');
  await sleep(400);
  await p.evaluate(() => [...document.querySelectorAll('[aria-labelledby=menu-sheet-title] [aria-pressed]')].find(b => b.textContent.includes('Vegetarian')).click());
  await sleep(200);
  await clickText(p, '[aria-labelledby=menu-sheet-title] button', 'Show');
  await sleep(500);
  const allVeg = await p.evaluate(() => {
    const rows = [...document.querySelectorAll('[data-category] li')];
    return rows.length > 0 && rows.every(li => [...li.querySelectorAll('.sr-only')].some(s => s.textContent === 'Vegetarian'));
  });
  check('vegetarian filter leaves only V dishes', allVeg);
  await shot(p, 'menu-filter-390');
  check('menu: no page errors', p.errors.length === 0, p.errors.join(' | '));
  await p.close();
}

/* ── Menu: deep link to another group ── */
for (const W of [390, 1440]) {
  const p = await open(`${BASE}/menu#cocktails`, W);
  await sleep(1500);
  const r = await p.evaluate(() => ({ top: Math.round(document.getElementById('cocktails')?.getBoundingClientRect().top ?? -1), group: (document.getElementById('menu-group'))?.value, pressed: document.querySelector('.salon-tab[aria-pressed=true]')?.textContent }));
  check(`deep link /menu#cocktails lands under the sticky bar at ${W}`, (r.group === 'bar' || /Bar/.test(r.pressed || '')) && r.top > 90 && r.top < 230, JSON.stringify(r));
  await shot(p, `menu-deeplink-${W}`);
  await p.close();
}

/* ── Menu: desktop search ── */
{
  const p = await open(`${BASE}/menu`, 1440);
  await p.type('#menu-search-desktop', 'latte');
  await sleep(500);
  const n = await p.evaluate(() => document.querySelectorAll('[data-category] li').length);
  check('desktop search finds lattes across groups', n > 0, `${n} rows`);
  await shot(p, 'menu-search-1440');
  await p.close();
}

/* ── Gallery lightbox ── */
for (const W of [390, 1440]) {
  const p = await open(`${BASE}/gallery`, W);
  const tiles = await p.$$('button[aria-label^="View larger"]');
  check(`gallery has 15 photo buttons at ${W}`, tiles.length === 15, `${tiles.length}`);
  await tiles[2].evaluate(b => b.scrollIntoView({ block: 'center' }));
  await sleep(300);
  await tiles[2].click();
  await sleep(500);
  const counter = () => p.evaluate(() => document.querySelector('[aria-label="Photo viewer"] [aria-live]')?.textContent.replace(/\s+/g, ' ').trim());
  const c1 = await counter();
  check(`lightbox opens on the clicked photo (${W})`, /^3 \/\s?of 15$|^3 \/of 15$|^3/.test(c1 || ''), c1);
  check('lightbox close button has focus', await p.evaluate(() => document.activeElement?.getAttribute('aria-label') === 'Close photo viewer'));
  await shot(p, `gallery-lightbox-${W}`);
  await p.keyboard.press('ArrowRight'); await sleep(200);
  const c2 = await counter();
  check('→ moves to the next photo', (c2 || '').startsWith('4'), c2);
  await p.keyboard.press('ArrowLeft'); await sleep(200);
  check('← moves back', ((await counter()) || '').startsWith('3'));
  for (let i = 0; i < 8; i++) await p.keyboard.press('Tab');
  check('Tab stays inside the lightbox', await p.evaluate(() => !!document.querySelector('[aria-label="Photo viewer"]')?.contains(document.activeElement)));
  if (W < 800) {
    await p.touchscreen.touchStart(300, 400);
    await p.touchscreen.touchMove(220, 405);
    await p.touchscreen.touchMove(120, 410);
    await p.touchscreen.touchEnd();
    await sleep(300);
    check('swipe left moves to the next photo', ((await counter()) || '').startsWith('4'), await counter());
  }
  await p.keyboard.press('Escape'); await sleep(300);
  check('Esc closes and focus returns to the photo', await p.evaluate(() => !document.querySelector('[aria-label="Photo viewer"]') && document.activeElement?.getAttribute('aria-label')?.startsWith('View larger') && document.body.style.overflow === ''));
  check(`gallery: no page errors (${W})`, p.errors.length === 0, p.errors.join(' | '));
  await p.close();
}

/* ── Booking: /book against the mock API ── */
for (const W of [390, 1440]) {
  const p = await open(`${BASE}/book?api=${encodeURIComponent(MOCK)}`, W);
  await p.waitForSelector('[role=radiogroup][aria-label="Time"] button:not([disabled])', { timeout: 20000 }).catch(() => {});
  await shot(p, `book-choose-${W}`);
  const t = await p.$('[role=radiogroup][aria-label="Time"] button:not([disabled])');
  check(`mock slots load (${W})`, !!t);
  if (!t) { await p.close(); continue; }
  await t.click(); await sleep(200);
  await clickText(p, 'button', 'Continue');
  await p.waitForSelector('#bk-name', { timeout: 5000 });
  await sleep(500);
  await clickText(p, 'button', 'Confirm booking');
  await sleep(400);
  const errs = await p.evaluate(() => ['name', 'email', 'phone'].map(k => !!document.getElementById(`bk-${k}-err`)));
  check('empty submit shows field errors', errs.every(Boolean));
  await p.evaluate(() => document.getElementById('bk-name')?.scrollIntoView({ block: 'center' }));
  await shot(p, `book-errors-${W}`);
  await setVal(p, '#bk-name', 'Test Person');
  await setVal(p, '#bk-email', 'test@example.com');
  await setVal(p, '#bk-phone', '07700900123');
  await clickText(p, 'button', 'Confirm booking');
  await sleep(150);
  const busy = await p.evaluate(() => document.querySelector('button[aria-busy=true]')?.textContent.trim());
  check('submit shows the loading state', /Booking your table/.test(busy || ''), busy);
  await p.evaluate(() => document.querySelector('button[aria-busy=true]')?.scrollIntoView({ block: 'center' }));
  await shot(p, `book-loading-${W}`);
  await p.waitForFunction(() => /booked in/.test(document.body.innerText), { timeout: 20000 }).catch(() => {});
  check('booking confirmed by the mock ("You’re booked in")', await p.evaluate(() => /You’re booked in/.test(document.body.innerText)));
  await p.evaluate(() => scrollTo(0, 0));
  await sleep(300);
  await p.evaluate(() => document.querySelector('h2[tabindex="-1"]')?.scrollIntoView({ block: 'start' }));
  await shot(p, `book-done-${W}`);
  check(`book: no page errors (${W})`, p.errors.length === 0, p.errors.join(' | '));
  await p.close();
}

/* ── Booking modal (home header) ── */
for (const W of [390, 1440]) {
  const p = await open(`${BASE}/?api=${encodeURIComponent(MOCK)}`, W);
  await clickText(p, 'header button', 'Book');
  await sleep(1800);
  check(`booking modal opens (${W})`, await p.evaluate(() => !!document.querySelector('[aria-labelledby="contact-modal-title"]')));
  await shot(p, `modal-booking-${W}`);
  await clickText(p, '[role=tab]', 'Send a message');
  await sleep(500);
  await shot(p, `modal-message-${W}`);
  await setVal(p, '#cm-name', 'Test Person');
  await setVal(p, '#cm-email', 'test@example.com');
  await setVal(p, '#cm-message', 'Automated test message, please ignore.');
  const before = web3.length;
  await clickText(p, 'button', 'Send message');
  await p.waitForFunction(() => /Message sent!/.test(document.body.innerText), { timeout: 8000 }).catch(() => {});
  check(`message form: Web3Forms request intercepted and success shown (${W})`, web3.length === before + 1 && await p.evaluate(() => /Message sent!/.test(document.body.innerText)));
  await shot(p, `modal-message-sent-${W}`);
  await p.close();
}

/* ── Booking fallback (API not answering) → e-mailed request via Web3Forms ── */
{
  const p = await open(`${BASE}/book?api=${encodeURIComponent('http://127.0.0.1:3999')}`, 390);
  await p.waitForSelector('#rq-name', { timeout: 30000 }).catch(() => {});
  check('fallback request form shown when the API is down', !!(await p.$('#rq-name')));
  if (await p.$('#rq-name')) {
    await setVal(p, '#rq-name', 'Test Person');
    await setVal(p, '#rq-email', 'test@example.com');
    await setVal(p, '#rq-phone', '07700900123');
    const d = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
    await setVal(p, '#rq-date', d);
    await setVal(p, '#rq-time', '10:00');
    await p.evaluate(() => document.getElementById('rq-name')?.scrollIntoView({ block: 'start' }));
    await shot(p, 'book-fallback-390');
    const before = web3.length;
    await clickText(p, 'button', 'Send booking request');
    await p.waitForFunction(() => /Request sent!/.test(document.body.innerText), { timeout: 8000 }).catch(() => {});
    check('fallback: request intercepted and "Request sent!" shown', web3.length === before + 1 && await p.evaluate(() => /Request sent!/.test(document.body.innerText)));
    await shot(p, 'book-fallback-sent-390');
  }
  await p.close();
}

await browser.close();
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
