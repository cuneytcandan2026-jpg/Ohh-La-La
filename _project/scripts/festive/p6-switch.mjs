// FESTIVE 2026 Phase 6: changeovers in a tab left open, on the built site.
//   node p6-switch.mjs <base url> <label> <xmas-ny|end>
//   xmas-ny  26 Dec 23:59:50 → 27 Dec: Santa hat → party hat, bauble favicon goes, garland turns
//            gold, sleeps chip → countdown, the pill's words change; nothing doubled or left behind
//   end      1 Jan 13:59:50 → 14:00: every festive layer unmounts, the normal favicon stays, the
//            html classes go and the hero shows the mural again
// Screenshots before and after, at 1440 and 390: shots/<label>-<before|after>-<width>.png
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const require = createRequire('C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/package.json');
const puppeteer = require('puppeteer-core');
const here = path.dirname(fileURLToPath(import.meta.url));
const [base, label, which] = process.argv.slice(2);
const START = { 'xmas-ny': '2026-12-26T23:59:50Z', end: '2027-01-01T13:59:50Z' }[which];
if (!base || !label || !START) {
  console.error('usage: node p6-switch.mjs <base url> <label> <xmas-ny|end>');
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

const read = page => page.evaluate(() => {
  const img = document.querySelector('#hero img');
  return {
    clock: new Date().toISOString().slice(11, 19),
    html: [...document.documentElement.classList].filter(c => /festive|oll-fx/.test(c)).sort().join(' '),
    hats: [...document.querySelectorAll('.fx-hat')].map(h => (h.classList.contains('fx-hat--party') ? 'party' : 'santa')).join(','),
    wraps: document.querySelectorAll('.fx-book').length,
    garlands: document.querySelectorAll('.fx-garland').length,
    berries: document.querySelectorAll('.fx-berry:not(.fx-berry--bead)').length,
    beads: document.querySelectorAll('.fx-berry--bead').length,
    lights: document.querySelectorAll('.fx-lights').length,
    canvases: document.querySelectorAll('.oll-fx-slot canvas').length,
    controls: document.querySelectorAll('.oll-fx-controls').length,
    pill: document.querySelector('.oll-fx-pill')?.textContent?.trim() ?? null,
    chip: document.querySelector('[data-festive-chip]')?.textContent?.trim() ?? null,
    chipShown: (() => { const c = document.querySelector('[data-festive-chip]'); return c ? getComputedStyle(c).display !== 'none' : false; })(),
    favicon: [...document.querySelectorAll('link[rel~="icon"]')].map(l => l.getAttribute('href')).join(' '),
    src: img?.currentSrc.replace(location.origin, ''),
    caption: document.querySelector('#hero figcaption')?.textContent,
  };
});

try {
  for (const w of [1440, 390]) {
    const mobile = w < 800;
    const page = await browser.newPage();
    await page.setViewport({ width: w, height: mobile ? 844 : 900, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile });
    await page.evaluateOnNewDocument(fakeClock, Date.parse(START));
    await page.evaluateOnNewDocument(() => {
      try {
        localStorage.clear();
        localStorage.setItem('cookie-consent', 'denied');
        localStorage.setItem('oll-join-prompt-dismissed', '1');
        localStorage.setItem('oll-loyalty-prompt', 'audit');
      } catch { /* ignore */ }
    });
    const errors = [];
    page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
    await page.goto(base + '/', { waitUntil: 'networkidle0', timeout: 60000 });
    await page.waitForSelector('.oll-fx-pill', { timeout: 15000 }).catch(() => {});
    await page.waitForSelector('[data-festive-chip] .oll-sleeps', { timeout: 15000 }).catch(() => {});
    await sleep(500);
    const a = await read(page);
    console.log(`@${w} before`, JSON.stringify(a));
    await page.screenshot({ path: path.join(out, `${label}-before-${w}.png`) });

    // Wait past the changeover (the hook's timer adds 1s), then for the lazy layers
    const now = await page.evaluate(() => Date.now());
    const change = which === 'end' ? Date.UTC(2027, 0, 1, 14) : Date.UTC(2026, 11, 27);
    await sleep(Math.max(0, change - now) + 1500);
    if (which === 'xmas-ny') {
      await page.waitForFunction(() => document.querySelector('.fx-hat--party') && document.querySelector('.oll-fx-pill'), { timeout: 15000 }).catch(() => {});
      await page.waitForSelector('[data-festive-chip] .oll-ny', { timeout: 15000 }).catch(() => {});
    }
    await sleep(2500);
    const b = await read(page);
    console.log(`@${w} after `, JSON.stringify(b));
    await page.screenshot({ path: path.join(out, `${label}-after-${w}.png`) });

    if (which === 'xmas-ny') {
      check(`@${w} before: Christmas`, a.html === 'oll-festive-hero oll-fx-festive oll-fx-xmas' && a.hats === 'santa' && /bauble|^data:image\/png/.test(a.favicon) && a.berries > 0 && /Merry Christmas from Hertford Road/.test(a.chip ?? ''), `${a.html} / ${a.hats} / ${a.chip}`);
      check(`@${w} after: New Year classes only`, b.html === 'oll-festive-hero oll-fx-festive oll-fx-ny', b.html);
      check(`@${w} one party hat, one wrap, one garland, one set of lights per link`, b.hats === 'party' && b.wraps === 1 && b.garlands === 1 && b.lights === a.lights, JSON.stringify({ hats: b.hats, wraps: b.wraps, garlands: b.garlands, lights: `${a.lights}→${b.lights}` }));
      check(`@${w} gold garland: beads, no berries`, b.beads > 0 && b.berries === 0, `beads ${b.beads}, berries ${b.berries}`);
      check(`@${w} the site's own favicon is back`, b.favicon === '/favicon.png /favicon.ico', b.favicon);
      check(`@${w} one canvas, one controls row, New Year pill`, b.canvases === 1 && b.controls === 1 && b.pill === '✨Add a little sparkle', JSON.stringify({ canvases: b.canvases, controls: b.controls, pill: b.pill }));
      check(`@${w} chip: the countdown`, /^2027 in 4d 23h 59m$/.test(b.chip ?? ''), b.chip);
      check(`@${w} caption "New Year at Ooh La La", same photo`, b.caption === 'New Year at Ooh La La' && b.src === a.src, `${b.caption} / ${b.src}`);
    } else {
      check(`@${w} before: New Year`, a.html === 'oll-festive-hero oll-fx-festive oll-fx-ny' && a.hats === 'party' && a.chip === 'Happy New Year 2027', `${a.html} / ${a.hats} / ${a.chip}`);
      check(`@${w} after: no festive html classes`, b.html === '', b.html);
      check(`@${w} after: no hat, wrap, garland, lights, canvas or controls`, !b.hats && !b.wraps && !b.garlands && !b.lights && !b.canvases && !b.controls, JSON.stringify(b));
      check(`@${w} after: the chip slot takes no space`, !b.chipShown && !b.chip, `${b.chipShown} / ${b.chip}`);
      check(`@${w} after: the normal favicon`, b.favicon === '/favicon.png /favicon.ico', b.favicon);
      check(`@${w} after: the mural and its caption`, /brand-assets\/hero/.test(b.src ?? '') && b.caption === 'The mural in our dining room', `${b.src} / ${b.caption}`);
    }
    check(`@${w} no page errors`, errors.length === 0, errors.join(' / '));
    await page.close();
  }
} finally {
  await browser.close();
}
const failed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
