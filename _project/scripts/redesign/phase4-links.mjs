// Phase 4 link check: every rendered link on every page, at 390 and 1440 (some links only exist at one width).
//   node phase4-links.mjs http://127.0.0.1:3020 [MOCK_TAP_URL]
// Internal paths must be an app route or a file in dist; #hash targets must exist on the target page;
// target=_blank needs rel=noopener. Also checks the .htaccess redirect targets and the coffee-card links.
import { createRequire } from 'module';
const require = createRequire('C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/package.json');
const puppeteer = require('puppeteer-core');
import fs from 'fs';
import path from 'path';

const [, , BASE = 'http://127.0.0.1:3020', TAP = ''] = process.argv;
const DIST = path.resolve((await import('url')).fileURLToPath(new URL('../../../ohh-la-la-temp/dist/', import.meta.url)));
const ROUTES = ['/', '/menu', '/gallery', '/private-hire', '/book', '/booking/manage', '/privacy', '/loyalty', '/loyalty/tap'];
const PAGES = ['/', '/menu', '/gallery', '/private-hire', '/book', '/booking/manage', '/privacy', '/loyalty', '/nope'];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const problems = [];
const bad = (msg) => { problems.push(msg); console.log('FAIL  ' + msg); };

const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--no-sandbox'] });
async function open(url, W) {
  const p = await browser.newPage();
  await p.setViewport({ width: W, height: W < 800 ? 844 : 900, isMobile: W < 800, hasTouch: W < 800 });
  await p.evaluateOnNewDocument(() => { try { localStorage.setItem('cookie-consent', 'denied'); localStorage.setItem('oll-loyalty-prompt', 'audit'); } catch {} });
  p.errors = []; p.on('pageerror', e => p.errors.push(String(e).slice(0, 160)));
  await p.goto(url, { waitUntil: 'networkidle2', timeout: 45000 });
  await sleep(700);
  return p;
}

const links = new Map(); // href → Set(page)
let blankBad = 0, total = 0;
for (const W of [390, 1440]) for (const pg of PAGES) {
  const p = await open(BASE + pg, W);
  const found = await p.evaluate(() => [...document.querySelectorAll('a[href]')].map(a => ({ href: a.getAttribute('href'), abs: a.href, blank: a.target === '_blank', rel: a.rel, text: (a.getAttribute('aria-label') || a.innerText).trim().slice(0, 30) })));
  for (const l of found) {
    total++;
    if (l.blank && !/noopener/.test(l.rel)) { blankBad++; bad(`${pg} @${W}: target=_blank without noopener → ${l.href} ("${l.text}")`); }
    const k = l.abs; if (!links.has(k)) links.set(k, new Set()); links.get(k).add(pg);
  }
  if (p.errors.length) bad(`${pg} @${W}: page errors ${p.errors.join(' | ')}`);
  await p.close();
}

const origin = new URL(BASE).origin;
const hashChecks = new Map(); // path → Set(ids)
const external = new Set();
for (const [abs, pages] of links) {
  const u = new URL(abs);
  if (u.origin !== origin) { if (/^https?:/.test(u.protocol)) external.add(u.origin + u.pathname); continue; }
  const pth = u.pathname.replace(/\/$/, '') || '/';
  const isRoute = ROUTES.includes(pth);
  const isFile = fs.existsSync(path.join(DIST, decodeURIComponent(pth))) && fs.statSync(path.join(DIST, decodeURIComponent(pth))).isFile();
  if (!isRoute && !isFile) bad(`unknown internal path ${pth} (linked from ${[...pages].join(', ')})`);
  if (u.hash.length > 1 && !u.hash.includes('=')) { if (!hashChecks.has(pth)) hashChecks.set(pth, new Set()); hashChecks.get(pth).add(decodeURIComponent(u.hash.slice(1))); }
}

// .htaccess redirect targets
for (const [pth, id] of [['/', 'about'], ['/', 'visit'], ['/menu', '']]) { if (id) { if (!hashChecks.has(pth)) hashChecks.set(pth, new Set()); hashChecks.get(pth).add(id); } }
if (!fs.existsSync(path.join(DIST, 'ooh-la-la-menu.pdf'))) bad('redirect target /ooh-la-la-menu.pdf missing from dist');

for (const [pth, ids] of hashChecks) {
  const p = await open(BASE + pth, 1440);
  const missing = await p.evaluate(ids => ids.filter(id => !document.getElementById(id)), [...ids]);
  for (const id of missing) bad(`${pth}#${id}: no element with that id`);
  console.log(`hash targets on ${pth}: ${ids.size - missing.length}/${ids.size} found`);
  await p.close();
}

// Coffee-card links
{
  const p = await open(BASE + '/loyalty', 390);
  const t = await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 80));
  if (p.errors.length) bad('/loyalty page errors: ' + p.errors.join(' | ')); else console.log(`/loyalty renders: "${t}"`);
  await p.close();
}
if (TAP) {
  const p = await open(TAP, 390);
  await sleep(1500);
  const t = await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 120));
  if (p.errors.length) bad('/loyalty/tap page errors: ' + p.errors.join(' | ')); else console.log(`/loyalty/tap (mock) renders: "${t}"`);
  await p.close();
}
{
  const p = await browser.newPage();
  await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await p.evaluateOnNewDocument(() => { try { localStorage.clear(); } catch {} });
  await p.goto(BASE + '/', { waitUntil: 'networkidle2' });
  await p.waitForSelector('[aria-labelledby="join-prompt-title"]', { timeout: 15000 }).catch(() => {});
  const hrefs = await p.evaluate(() => [...document.querySelectorAll('[aria-labelledby="join-prompt-title"] a')].map(a => a.getAttribute('href')));
  if (!hrefs.length || !hrefs.every(h => h.startsWith('/loyalty'))) bad(`coffee-card invitation links: ${JSON.stringify(hrefs)}`); else console.log(`coffee-card invitation links → ${hrefs.join(', ')}`);
  await p.close();
}

await browser.close();
console.log(`\n${total} links checked across ${PAGES.length} pages × 2 widths, ${links.size} unique; ${external.size} external (not fetched):`);
for (const e of [...external].sort()) console.log('   ' + e);
console.log(problems.length ? `\n${problems.length} problem(s)` : '\nall links OK');
