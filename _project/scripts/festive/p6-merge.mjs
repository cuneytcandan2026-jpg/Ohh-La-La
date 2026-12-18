// FESTIVE 2026 Phase 6, Step 1: checks that the hero track (A) and the header track (B)
// work together once merged. Fakes the clock into the Christmas act, then on the built site:
//   - waits for both lazy layers (header: html.oll-fx-xmas, hero: the pill)
//   - presses the sparkle pill: the header's logo cap must start building during the burst
//   - waits for "Let it snow", presses it, waits for the cap to build (~20s), screenshots
//   - taps/hovers the Book button: the snow shakes off and the booking modal still opens
//   - "Stop the snow": the cap melts; a reload remembers the choice
//   - /menu: header decorated, no hero layer
//
//   node p6-merge.mjs <base url> <label> <ISO time>
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const require = createRequire('C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/package.json');
const puppeteer = require('puppeteer-core');
const here = path.dirname(fileURLToPath(import.meta.url));
const [base, label, iso] = process.argv.slice(2);
if (!base || !label || !iso) {
  console.error('usage: node p6-merge.mjs <base url> <label> <ISO time>');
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
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); };

async function open(page, route) {
  await page.goto(base + route, { waitUntil: 'networkidle0', timeout: 60000 });
  const header = await page.waitForFunction(() => document.documentElement.classList.contains('oll-fx-xmas'), { timeout: 15000 }).then(() => true, () => false);
  return header;
}

const state = page => page.evaluate(() => {
  const cap = document.querySelector('.fx-book__cap');
  return {
    pill: document.querySelector('.oll-fx-pill')?.dataset.mode ?? null,
    pillText: document.querySelector('.oll-fx-pill')?.textContent ?? null,
    logoSnow: document.querySelector('.fx-logo')?.dataset.snow ?? null,
    capScale: cap ? +new DOMMatrixReadOnly(getComputedStyle(cap).transform).d.toFixed(3) : null,
  };
});

async function press(page, mobile, selector) {
  const el = await page.$(selector);
  if (mobile) await el.tap(); else await el.click();
}

try {
  for (const w of [1440, 390]) {
    const mobile = w < 800;
    const h = mobile ? 844 : 900;
    const page = await browser.newPage();
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile });
    await page.evaluateOnNewDocument(fakeClock, Date.parse(iso));
    // A fresh visitor: no saved snow or sparkle. Cookie banner and the coffee-card prompt dismissed.
    await page.evaluateOnNewDocument(() => {
      try {
        if (!sessionStorage.getItem('p6-init')) {
          localStorage.clear();
          sessionStorage.setItem('p6-init', '1');
        }
        localStorage.setItem('cookie-consent', 'denied');
        localStorage.setItem('oll-join-prompt-dismissed', '1');
        localStorage.setItem('oll-loyalty-prompt', 'audit');
      } catch { /* ignore */ }
    });
    const errors = [];
    page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
    page.on('console', m => { if (m.type() === 'error') { const t = m.text(); if (!/404|DevTools/.test(t)) errors.push(t.slice(0, 160)); } });

    const header = await open(page, '/');
    const pill = await page.waitForSelector('.oll-fx-pill', { timeout: 15000 }).then(() => true, () => false);
    check(`@${w} header layer mounted`, header);
    check(`@${w} hero layer mounted`, pill);
    await sleep(6000); // let the ~5s arrival motion rest
    let s = await state(page);
    check(`@${w} fresh visit: sparkle pill, no cap`, s.pill === 'sparkle' && s.logoSnow === 'off', JSON.stringify(s));
    await page.screenshot({ path: path.join(out, `${label}-rest-${w}.png`) });

    // 1. Sparkle: the burst snowfall must reach the header
    await press(page, mobile, '.oll-fx-pill');
    await sleep(2500);
    s = await state(page);
    check(`@${w} sparkle burst builds the header cap`, s.logoSnow === 'on' && s.capScale > 0, JSON.stringify(s));
    await page.screenshot({ path: path.join(out, `${label}-sparkle-${w}.png`) });

    // 2. After the burst: "Let it snow", the cap melts
    await page.waitForFunction(() => document.querySelector('.oll-fx-pill')?.dataset.mode === 'snow', { timeout: 15000 }).catch(() => {});
    await sleep(2500);
    s = await state(page);
    check(`@${w} after the burst: "Let it snow", cap melted`, s.pill === 'snow' && s.logoSnow === 'off' && s.capScale < 0.05, JSON.stringify(s));

    // 3. Let it snow: the cap builds over ~20s
    await press(page, mobile, '.oll-fx-pill');
    await sleep(22000);
    s = await state(page);
    check(`@${w} "Let it snow": pill reads Stop, cap fully built`, s.pill === 'stop' && s.logoSnow === 'on' && s.capScale > 0.95, JSON.stringify(s));
    await page.screenshot({ path: path.join(out, `${label}-snowcap-${w}.png`) });
    await page.screenshot({ path: path.join(out, `${label}-snowcap-${w}-zoom.png`), clip: { x: 0, y: 0, width: w, height: mobile ? 90 : 110 } });

    // 4. Book button: the snow shakes off and the booking modal still opens
    const book = await page.$('button[aria-label="Book a table"]');
    if (mobile) await book.tap(); else { await book.hover(); await sleep(150); await book.click(); }
    await sleep(900);
    const modal = await page.evaluate(() => !!document.querySelector('[role="dialog"][aria-modal="true"]:not(#site-drawer)'));
    s = await state(page);
    check(`@${w} Book press opens the booking modal`, modal);
    check(`@${w} Book press shakes the cap off`, s.capScale < 0.5, `cap scaleY ${s.capScale}`);
    await page.keyboard.press('Escape');
    await sleep(800);

    // 5. Stop the snow: the logo cap melts and the choice survives a reload
    await press(page, mobile, '.oll-fx-pill');
    await sleep(3000);
    s = await state(page);
    check(`@${w} "Stop the snow": cap melts`, s.pill === 'snow' && s.logoSnow === 'off', JSON.stringify(s));
    await page.reload({ waitUntil: 'networkidle0' });
    await page.waitForSelector('.oll-fx-pill', { timeout: 15000 }).catch(() => {});
    await sleep(2500);
    s = await state(page);
    check(`@${w} reload remembers: "Let it snow", no snow, no cap`, s.pill === 'snow' && s.logoSnow === 'off', JSON.stringify(s));

    // 6. Another page: the header is festive, the hero layer is home-only
    await open(page, '/menu');
    await sleep(2500);
    const menu = await page.evaluate(() => ({
      hat: !!document.querySelector('.fx-hat'),
      wrap: !!document.querySelector('.fx-book'),
      garland: !!document.querySelector('.fx-garland, [class*="garland"]'),
      pill: !!document.querySelector('.oll-fx-pill'),
      favicon: [...document.querySelectorAll('link[rel~="icon"]')].map(l => l.href.slice(0, 30)).join(' '),
    }));
    check(`@${w} /menu: hat and wrap, no garland, no hero pill`, menu.hat && menu.wrap && !menu.garland && !menu.pill, JSON.stringify(menu));
    await page.screenshot({ path: path.join(out, `${label}-menu-${w}.png`) });

    check(`@${w} no page errors`, errors.length === 0, errors.join(' / '));
    await page.close();
  }
} finally {
  await browser.close();
}
const failed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
