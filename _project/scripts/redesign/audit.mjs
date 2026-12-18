// Read-only audit of the live site: viewport-slice screenshots + layout metrics.
import { createRequire } from 'module';
const require = createRequire('C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/package.json');
const puppeteer = require('puppeteer-core');
import fs from 'fs';
import path from 'path';

const [, , url, width = '390', name = 'page', slices = '8'] = process.argv;
const out = (await import('url')).fileURLToPath(new URL('./shots/', import.meta.url));
fs.mkdirSync(out, { recursive: true });
const W = +width, H = W < 800 ? 844 : 900;

const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox'] });
const page = await browser.newPage();
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)); });
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: W < 800, hasTouch: W < 800 });
// Suppress the coffee-card join prompt and cookie banner (unless FIRST=1) so they don't cover slices
if (!process.env.FIRST) await page.evaluateOnNewDocument(() => { try { localStorage.setItem('cookie-consent', 'denied'); localStorage.setItem('oll-loyalty-prompt', 'audit'); } catch {} });
await page.goto(url, { waitUntil: 'networkidle2', timeout: 45000 });
await new Promise(r => setTimeout(r, 1500));

const metrics = await page.evaluate(async () => {
  const total = document.documentElement.scrollHeight;
  for (let y = 0; y < total; y += 400) { scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); }
  scrollTo(0, 0);
  const vw = innerWidth;
  const overflow = [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.right > vw + 1 && getComputedStyle(e).position !== 'fixed'; }).slice(0, 8).map(e => e.tagName + '.' + String(e.className).slice(0, 50));
  const small = [...document.querySelectorAll('a,button,input,select,[role=tab]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.width < 44 || r.height < 44) && e.offsetParent; }).map(e => `${e.tagName} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)} "${(e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30)}"`);
  const tinyText = new Set();
  document.querySelectorAll('p,span,a,li,button,label,dd,dt').forEach(e => { const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < 13 && e.textContent.trim() && e.offsetParent && e.children.length === 0) tinyText.add(`${fs}px "${e.textContent.trim().slice(0, 30)}"`); });
  const imgs = [...document.images].filter(i => !i.getAttribute('width') && !i.getAttribute('height')).length;
  const sections = [...document.querySelectorAll('main section, footer')].map(s => `${s.id || '-'}:${(s.querySelector('h1,h2')?.textContent || '').trim().slice(0, 25)}:${s.offsetHeight}`);
  return { total, overflowEls: overflow, smallTargets: small.slice(0, 25), smallTargetCount: small.length, tinyText: [...tinyText].slice(0, 20), tinyCount: tinyText.size, imgsNoDims: imgs, imgCount: document.images.length, sections };
});
await new Promise(r => setTimeout(r, 500));
const n = Math.min(+slices, Math.ceil(metrics.total / H));
const step = Math.max(H, Math.floor((metrics.total - H) / Math.max(1, n - 1)));
for (let i = 0; i < n; i++) {
  await page.evaluate(y => scrollTo(0, y), i * step);
  await new Promise(r => setTimeout(r, 700));
  await page.screenshot({ path: path.join(out, `${name}-${W}-${String(i).padStart(2, '0')}.png`) });
}
console.log(JSON.stringify({ url, W, ...metrics, consoleErrors: errors.slice(0, 5) }, null, 1));
await browser.close();
