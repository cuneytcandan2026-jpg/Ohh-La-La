// FESTIVE 2026 Track B (header) checks. Fakes the clock, waits for the lazy header layer,
// then saves screenshots and measures the header so it can be compared with the season off.
//
//   node header-check.mjs <base url> <label> <ISO time> [mode]
//   modes:
//     pages     (default) /, /menu, /private-hire at 1440 and 390, the mobile menu open,
//               and close-ups of the header; prints header/nav/logo/button boxes
//     measure   prints the boxes only (use with a time after the season for the baseline)
//     snow      dev server only: /?festive-snow=on, close-ups of the cap after 22s, then
//               hovers the Book button to shake it off
//     interact  hover/press close-ups: hat swing, shimmer, sparkles, nav lights, garland
//     calm      reduced motion: decorations stay, nothing moves
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const require = createRequire('C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/package.json');
const puppeteer = require('puppeteer-core');
const here = path.dirname(fileURLToPath(import.meta.url));
const [base, label, iso, mode = 'pages'] = process.argv.slice(2);
if (!base || !label || !iso) {
  console.error('usage: node header-check.mjs <base url> <label> <ISO time> [pages|measure|snow|interact|calm]');
  process.exit(1);
}
const out = path.join(here, 'shots');
fs.mkdirSync(out, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));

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

async function open(route, w, { calm = false } = {}) {
  const mobile = w < 800;
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: mobile ? 844 : 900, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile });
  await page.evaluateOnNewDocument(fakeClock, Date.parse(iso));
  await page.evaluateOnNewDocument(() => {
    try { localStorage.setItem('cookie-consent', 'denied'); localStorage.setItem('oll-join-prompt-dismissed', '1'); localStorage.setItem('oll-loyalty-prompt', 'audit'); } catch { /* ignore */ }
  });
  if (calm) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  page.errors = [];
  page.on('pageerror', e => page.errors.push(String(e).slice(0, 200)));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') { const t = m.text(); if (!/404|DevTools|vite/.test(t)) page.errors.push(t.slice(0, 160)); } });
  await page.goto(base + route, { waitUntil: 'networkidle0', timeout: 60000 });
  const layer = await page.waitForFunction(() => document.documentElement.classList.contains('oll-fx-xmas'), { timeout: 12000 }).then(() => true, () => false);
  await sleep(layer ? 2200 : 500); // let the arrival animations finish
  page.layer = layer;
  return page;
}

const measure = page => page.evaluate(() => {
  const box = el => { if (!el) return null; const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(v => Math.round(v * 100) / 100).join(','); };
  const header = document.querySelector('header');
  return {
    header: box(header),
    logo: box(header?.querySelector('a img')),
    nav: [...(header?.querySelectorAll('nav ul a') ?? [])].map(box).join(' | '),
    book: box(header?.querySelector('button[aria-label="Book a table"]')),
    favicon: [...document.querySelectorAll('link[rel~="icon"]')].map(l => l.href.slice(0, 40)).join(' '),
    festive: document.documentElement.classList.contains('oll-fx-xmas'),
  };
});

const shot = (page, name, clip) => page.screenshot({ path: path.join(out, `${label}-${name}.png`), ...(clip ? { clip } : {}) });
const headerClip = (w, h = 140) => ({ x: 0, y: 0, width: Math.min(w, 760), height: h });

try {
  if (mode === 'pages' || mode === 'measure') {
    for (const route of ['/', '/menu', '/private-hire']) {
      for (const w of [1440, 390]) {
        const page = await open(route, w);
        const m = await measure(page);
        console.log(`${route} @${w}`, JSON.stringify(m), page.errors.length ? `errors: ${page.errors.join(' / ')}` : '');
        if (mode === 'pages') {
          const name = `${route === '/' ? 'home' : route.slice(1)}-${w}`;
          await shot(page, name, { x: 0, y: 0, width: w, height: w < 800 ? 844 : 900 });
          await shot(page, `${name}-zoom`, headerClip(w));
          if (w === 1440) await shot(page, `${name}-zoom-right`, { x: 700, y: 0, width: 740, height: 140 });
          if (route === '/' && w === 390) {
            await page.click('button[aria-label="Open menu"]');
            await sleep(700);
            await shot(page, 'home-390-menu', { x: 0, y: 0, width: 390, height: 844 });
            await page.keyboard.press('Escape');
            await sleep(600);
          }
          if (route === '/' ) {
            await page.evaluate(() => window.scrollTo(0, 200));
            await sleep(700);
            const y = await page.evaluate(() => window.scrollY);
            await shot(page, `${name}-scrolled`, { ...headerClip(w, 200), y });
          }
        }
        await page.close();
      }
    }
  }

  if (mode === 'snow') {
    for (const w of [1440, 390]) {
      const page = await open('/?festive-snow=on', w);
      await sleep(21000);
      await shot(page, `snow-${w}`, headerClip(w));
      const bookClip = w === 1440 ? { x: 1040, y: 0, width: 300, height: 100 } : { x: 220, y: 0, width: 170, height: 80 };
      await shot(page, `snow-${w}-book`, bookClip);
      const book = await page.$('button[aria-label="Book a table"]');
      if (w === 1440) await book.hover(); else await book.tap();
      await sleep(180);
      await shot(page, `snow-${w}-shake`, bookClip);
      if (w === 390) {
        // the tap opened the booking modal; confirm it, close it, and check the cap rebuilds
        const modal = await page.evaluate(() => !!document.querySelector('[role="dialog"][aria-modal="true"]:not(#site-drawer)'));
        console.log('snow @390: booking modal opened after tap:', modal);
      }
      await sleep(1500);
      await shot(page, `snow-${w}-after`, bookClip);
      const capScale = await page.evaluate(() => { const c = document.querySelector('.fx-book__cap'); return c && new DOMMatrixReadOnly(getComputedStyle(c).transform).d; });
      console.log(`snow @${w}: cap scaleY 1.5s after the shake (rebuilding from 0):`, capScale?.toFixed(3));
      await page.close();
    }
  }

  if (mode === 'interact') {
    const page = await open('/', 1440);
    console.log('nav li vs link boxes:', await page.evaluate(() => [...document.querySelectorAll('[data-festive="nav"] > li')].map(li => { const a = li.firstElementChild.getBoundingClientRect(), l = li.getBoundingClientRect(); return [l.x - a.x, l.y - a.y, l.width - a.width, l.height - a.height].map(v => +v.toFixed(2)).join(','); }).join(' | ')));
    const logo = await page.$('[data-festive="logo"]');
    await logo.hover(); await sleep(250);
    await shot(page, 'hat-swing', { x: 0, y: 0, width: 520, height: 110 });
    const link = await page.$('[data-festive="nav"] a');
    await link.hover(); await sleep(120);
    await shot(page, 'lights-mid', { x: 450, y: 0, width: 600, height: 90 });
    await sleep(600);
    await shot(page, 'lights-on', { x: 450, y: 0, width: 600, height: 90 });
    const book = await page.$('button[aria-label="Book a table"]');
    await book.hover(); await sleep(300);
    await shot(page, 'book-hover', { x: 1000, y: 0, width: 440, height: 110 });
    const r = await book.boundingBox();
    await page.mouse.down(); await sleep(260);
    await shot(page, 'book-press', { x: 1000, y: 0, width: 440, height: 130 });
    await page.mouse.up(); await sleep(500);
    const modal = await page.evaluate(() => !!document.querySelector('[role="dialog"][aria-modal="true"]:not(#site-drawer)'));
    console.log('mouse click opens the booking modal:', modal, 'button box', JSON.stringify(r));
    await page.keyboard.press('Escape'); await sleep(500);
    // garland: hover a bauble
    const b = await page.evaluate(() => { const el = [...document.querySelectorAll('.fx-garland__set--wide .fx-bauble')][1]; const r = el.getBoundingClientRect(); return { x: r.x, y: r.y }; });
    await page.mouse.move(b.x, b.y + 14); await sleep(250);
    await shot(page, 'garland-swing', { x: 0, y: 40, width: 720, height: 90 });
    console.log('errors:', page.errors.join(' / ') || 'none');
    await page.close();

    // keyboard: focus ring on the Book button and Enter opens the modal
    const kp = await open('/', 1440);
    for (let i = 0; i < 12; i++) {
      await kp.keyboard.press('Tab');
      const isBook = await kp.evaluate(() => document.activeElement?.getAttribute('aria-label') === 'Book a table');
      if (isBook) break;
    }
    await sleep(200);
    await shot(kp, 'book-focus', { x: 1000, y: 0, width: 440, height: 110 });
    await kp.keyboard.press('Enter'); await sleep(150);
    await shot(kp, 'book-enter', { x: 1000, y: 0, width: 440, height: 130 });
    await sleep(500);
    console.log('Enter opens the booking modal:', await kp.evaluate(() => !!document.querySelector('[role="dialog"][aria-modal="true"]:not(#site-drawer)')));
    await kp.close();

    // touch: tap the Book button on a phone
    const tp = await open('/', 390);
    await tp.tap('button[aria-label="Book a table"]'); await sleep(600);
    console.log('touch tap opens the booking modal:', await tp.evaluate(() => !!document.querySelector('[role="dialog"][aria-modal="true"]:not(#site-drawer)')));
    await tp.close();
  }

  if (mode === 'switchoff') {
    // A tab left open over a changeover: give an ISO time 20s before it, e.g.
    // 2026-12-26T23:59:40Z (Christmas → New Year: the header layer unmounts) or
    // 2027-01-01T13:59:40Z (the end of the season)
    for (const w of [1440, 390]) {
      const page = await open(`/?festive-now=${encodeURIComponent(iso)}`, w);
      const state = () => page.evaluate(() => ({
        clock: new Date().toISOString().slice(0, 19),
        layer: document.documentElement.classList.contains('oll-fx-xmas'),
        heroClass: document.documentElement.classList.contains('oll-festive-hero'),
        decorations: document.querySelectorAll('[class^="fx-"], [class*=" fx-"]').length,
        favicon: [...document.querySelectorAll('link[rel~="icon"]')].map(l => l.getAttribute('href').slice(0, 22)).join(' '),
      }));
      const before = await state();
      const mBefore = await measure(page);
      await shot(page, `switchoff-${w}-before`, headerClip(w));
      // wait until the page's clock is 23s past the start (3s past the changeover)
      const wait = Date.parse(iso) + 23000 - Date.parse(before.clock + 'Z');
      await sleep(Math.max(0, wait));
      const after = await state();
      const mAfter = await measure(page);
      await shot(page, `switchoff-${w}-after`, headerClip(w));
      delete mBefore.favicon; delete mAfter.favicon; delete mBefore.festive; delete mAfter.festive;
      console.log(`@${w} before`, JSON.stringify(before));
      console.log(`@${w} after `, JSON.stringify(after));
      console.log(`@${w} header boxes unchanged:`, JSON.stringify(mBefore) === JSON.stringify(mAfter), page.errors.length ? `errors: ${page.errors.join(' / ')}` : '');
      await page.close();
    }
  }

  if (mode === 'calm') {
    for (const w of [1440, 390]) {
      const page = await open('/', w, { calm: true });
      const info = await page.evaluate(() => ({
        calm: document.documentElement.classList.contains('oll-fx-calm'),
        hat: !!document.querySelector('.fx-hat'),
        ribbon: !!document.querySelector('.fx-rib'),
        shine: !!document.querySelector('.fx-shine'),
        cap: !!document.querySelector('.fx-book__cap'),
        lumps: document.querySelectorAll('.fx-lump').length,
        running: document.getAnimations().map(a => a.animationName || a.constructor.name),
      }));
      console.log(`calm @${w}`, JSON.stringify(info));
      await shot(page, `calm-${w}`, headerClip(w));
      await page.close();
    }
  }
} finally {
  await browser.close();
}
