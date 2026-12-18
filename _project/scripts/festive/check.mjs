// FESTIVE 2026 checks: loads the home page with the clock set to a given moment and
// reports what the hero shows, then saves hero screenshots at 1440 and 390.
//
//   node check.mjs <base url> <label> <ISO time> [--perf]
//   node check.mjs http://127.0.0.1:3020 xmas 2026-12-10T10:00:00Z
//   node check.mjs http://127.0.0.1:3020 after 2027-01-01T14:00:05Z
//
// --perf  adds a throttled phone run (slow 4G, 4× CPU): LCP, CLS and the hero image bytes.
// Screenshots go to shots/ (git-ignored).
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const require = createRequire('C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/package.json');
const puppeteer = require('puppeteer-core');
const here = path.dirname(fileURLToPath(import.meta.url));
const [base, label, iso] = process.argv.slice(2);
const perf = process.argv.includes('--perf');
if (!base || !label || !iso) {
  console.error('usage: node check.mjs <base url> <label> <ISO time> [--perf]');
  process.exit(1);
}
const fakeNow = Date.parse(iso);
const out = path.join(here, 'shots');
fs.mkdirSync(out, { recursive: true });

// Shift the page's clock (Date.now and new Date()) to the given moment; it keeps ticking.
function fakeClock(target) {
  const offset = target - Date.now();
  const RealDate = Date;
  class FakeDate extends RealDate {
    constructor(...args) {
      if (args.length === 0) super(RealDate.now() + offset);
      else super(...args);
    }
    static now() { return RealDate.now() + offset; }
  }
  window.Date = FakeDate;
}

const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
try {
  for (const vp of [{ w: 1440, h: 900 }, { w: 390, h: 844, mobile: true }]) {
    const page = await browser.newPage();
    await page.setViewport({ width: vp.w, height: vp.h, deviceScaleFactor: 2, isMobile: !!vp.mobile, hasTouch: !!vp.mobile });
    await page.evaluateOnNewDocument(fakeClock, fakeNow);
    await page.evaluateOnNewDocument(() => {
      try { localStorage.setItem('cookie-consent', 'denied'); localStorage.setItem('oll-join-prompt-dismissed', '1'); } catch { /* ignore */ }
    });
    const images = [];
    page.on('response', r => { if (/\.(avif|webp|jpe?g)(\?|$)/.test(r.url())) images.push(r.url().replace(/^https?:\/\/[^/]+/, '')); });
    await page.goto(base + '/', { waitUntil: 'networkidle0', timeout: 60000 });
    await new Promise(r => setTimeout(r, 800));
    const info = await page.evaluate(() => {
      const img = document.querySelector('#hero img');
      const cap = document.querySelector('#hero figcaption');
      return {
        htmlClass: document.documentElement.className,
        festiveHero: !!window.__ollFestiveHero,
        src: img?.currentSrc.replace(location.origin, ''),
        objectPosition: img && getComputedStyle(img).objectPosition,
        alt: img?.alt.slice(0, 60),
        caption: cap?.textContent,
      };
    });
    const heroImages = images.filter(u => /hero/.test(u));
    console.log(`${label} @${vp.w}:`, JSON.stringify(info), '\n  hero images fetched:', heroImages.join(', ') || 'none');
    await page.screenshot({ path: path.join(out, `${label}-${vp.w}.png`), clip: { x: 0, y: 0, width: vp.w, height: vp.h } });
    await page.close();
  }

  if (perf) {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
    await page.evaluateOnNewDocument(fakeClock, fakeNow);
    const c = await page.target().createCDPSession();
    await c.send('Network.enable');
    await c.send('Network.setCacheDisabled', { cacheDisabled: true });
    await c.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
    await c.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const sizes = {};
    const urls = {};
    c.on('Network.responseReceived', e => { urls[e.requestId] = e.response.url; });
    c.on('Network.loadingFinished', e => { sizes[e.requestId] = e.encodedDataLength; });
    await page.evaluateOnNewDocument(() => {
      window.__lcp = 0; window.__lcpEl = ''; window.__cls = 0;
      new PerformanceObserver(l => { for (const e of l.getEntries()) { window.__lcp = e.startTime; window.__lcpEl = e.url || e.element?.tagName || ''; } }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto(base + '/', { waitUntil: 'networkidle2', timeout: 90000 });
    await new Promise(r => setTimeout(r, 3000));
    const r = await page.evaluate(() => ({ lcp: Math.round(window.__lcp), cls: +window.__cls.toFixed(3), lcpEl: window.__lcpEl.replace(location.origin, '') }));
    const hero = Object.entries(urls).filter(([, u]) => /hero/.test(u)).map(([id, u]) => `${u.replace(/^https?:\/\/[^/]+/, '')} ${Math.round((sizes[id] || 0) / 1024)}KB`);
    console.log(`${label} perf (390@3x, slow 4G, 4× CPU):`, JSON.stringify(r), '\n  hero:', hero.join(', '));
    await page.close();
  }
} finally {
  await browser.close();
}
