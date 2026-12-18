// FESTIVE 2026 Phase 6, Step 2: the New Year act. Fakes the clock and drives the home page
// at 1440 and 390, checking and screenshotting each piece.
//
//   node p6-ny.mjs <base url> <label> <part> [--only=1440|390]
//   parts:
//     act       27–31 Dec: party hat, gold garland, champagne ribbon, countdown chip, the pill's
//               New Year words, sparkle (confetti + fireworks), "Let it glitter" and the glitter
//               cap, tap-a-firework, the New Year card, /menu
//     midnight  31 Dec 23:59:46 → 1 Jan 00:00:25: the last-ten-seconds countdown, the 20s show
//               with "Stop the fireworks", then "Happy New Year 2027"
//     stopshow  as midnight, but presses "Stop the fireworks" two seconds in
//     newday    1 Jan 10:00: "Happy New Year 2027" and the gold confetti on arrival
//     calm      reduced motion at 29 Dec: hat and wrap still, chip text, cracker and card, no pill
// Screenshots go to shots/<label>-<step>-<width>.png
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const require = createRequire('C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/package.json');
const puppeteer = require('puppeteer-core');
const here = path.dirname(fileURLToPath(import.meta.url));
const [base, label, part] = process.argv.slice(2);
const only = process.argv.find(a => a.startsWith('--only='))?.slice(7);
if (!base || !label || !part) {
  console.error('usage: node p6-ny.mjs <base url> <label> <act|midnight|stopshow|newday|calm> [--only=1440|390]');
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

const START = {
  act: '2026-12-29T10:00:00Z',
  calm: '2026-12-29T10:00:00Z',
  midnight: '2026-12-31T23:59:42Z',
  stopshow: '2026-12-31T23:59:42Z',
  newday: '2027-01-01T10:00:00Z',
}[part];
if (!START) { console.error('unknown part', part); process.exit(1); }

const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); };

const state = page => page.evaluate(() => {
  const cap = document.querySelector('.fx-book__cap');
  const pill = document.querySelector('.oll-fx-pill');
  const canvas = document.querySelector('.oll-fx-slot canvas');
  let painted = null;
  if (canvas) {
    // count non-transparent pixels on a coarse grid: is anything drawn right now?
    const c = document.createElement('canvas');
    c.width = Math.round(canvas.width / 2); c.height = Math.round(canvas.height / 2);
    const g = c.getContext('2d');
    g.drawImage(canvas, 0, 0, c.width, c.height);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    painted = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 24) painted++;
  }
  return {
    html: ['oll-fx-festive', 'oll-fx-xmas', 'oll-fx-ny', 'oll-fx-calm'].filter(c => document.documentElement.classList.contains(c)).join(' '),
    hat: document.querySelector('.fx-hat--party') ? 'party' : document.querySelector('.fx-hat') ? 'santa' : null,
    chip: document.querySelector('[data-festive-chip]')?.textContent?.trim() ?? null,
    chipKind: document.querySelector('[data-festive-chip] .oll-sleeps')?.dataset.kind ?? null,
    pill: pill?.dataset.mode ?? null,
    pillText: pill?.textContent?.trim() ?? null,
    card: document.querySelector('.oll-fx-btn--card')?.textContent?.trim() ?? null,
    logoSnow: document.querySelector('.fx-logo')?.dataset.snow ?? null,
    capScale: cap ? +new DOMMatrixReadOnly(getComputedStyle(cap).transform).d.toFixed(3) : null,
    beads: document.querySelectorAll('.fx-berry--bead').length,
    berries: document.querySelectorAll('.fx-berry:not(.fx-berry--bead)').length,
    favicon: [...document.querySelectorAll('link[rel~="icon"]')].map(l => l.getAttribute('href')).join(' '),
    caption: document.querySelector('#hero figcaption')?.textContent,
    painted,
  };
});

async function press(page, mobile, selector) {
  const el = await page.$(selector);
  if (!el) return false;
  if (mobile) await el.tap(); else await el.click();
  return true;
}
const shot = (page, step, w, clip) => page.screenshot({ path: path.join(out, `${label}-${step}-${w}.png`), ...(clip ? { clip } : {}) });

try {
  for (const w of [1440, 390]) {
    if (only && String(w) !== only) continue;
    const mobile = w < 800;
    const h = mobile ? 844 : 900;
    const page = await browser.newPage();
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile });
    if (part === 'calm') await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await page.evaluateOnNewDocument(fakeClock, Date.parse(START));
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

    await page.goto(base + '/', { waitUntil: 'networkidle0', timeout: 60000 });
    const layer = await page.waitForFunction(() => document.documentElement.classList.contains('oll-fx-festive'), { timeout: 15000 }).then(() => true, () => false);
    check(`@${w} header layer mounted`, layer);
    await page.waitForSelector(part === 'calm' ? '.oll-fx-btn--cracker' : '.oll-fx-pill', { timeout: 15000 }).catch(() => {});
    await page.waitForSelector('[data-festive-chip] .oll-sleeps', { timeout: 15000 }).catch(() => {});
    const header = { x: 0, y: 0, width: w, height: mobile ? 100 : 120 };

    if (part === 'act') {
      await sleep(1200);
      let s = await state(page);
      check(`@${w} New Year classes, party hat, no bauble favicon`, s.html === 'oll-fx-festive oll-fx-ny' && s.hat === 'party' && !/bauble|data:image/.test(s.favicon), JSON.stringify({ html: s.html, hat: s.hat, favicon: s.favicon }));
      check(`@${w} gold garland: beads, no berries`, s.beads > 0 && s.berries === 0, `beads ${s.beads}, berries ${s.berries}`);
      check(`@${w} countdown chip "2027 in 2d 14h 00m"`, /^2027 in 2d 1[34]h \d\dm$/.test(s.chip ?? ''), s.chip);
      check(`@${w} caption "New Year at Ooh La La"`, s.caption === 'New Year at Ooh La La', s.caption);
      check(`@${w} pill "Add a little sparkle"`, s.pill === 'sparkle' && s.pillText === '✨Add a little sparkle', s.pillText);
      await shot(page, 'arrive', w);
      await shot(page, 'arrive-header', w, header);
      await sleep(5000);
      await shot(page, 'rest', w);

      await press(page, mobile, '.oll-fx-pill');
      await sleep(1700);
      s = await state(page);
      check(`@${w} sparkle: confetti/fireworks drawn, glitter burst reaches the header`, s.painted > 200 && s.logoSnow === 'on', `painted ${s.painted}, logo ${s.logoSnow}`);
      await shot(page, 'sparkle', w);
      await page.waitForFunction(() => document.querySelector('.oll-fx-pill')?.dataset.mode === 'snow', { timeout: 15000 }).catch(() => {});
      s = await state(page);
      check(`@${w} then "Let it glitter", and the card button "Send a New Year card"`, s.pillText === '✦Let it glitter' && s.card?.endsWith('Send a New Year card'), `${s.pillText} / ${s.card}`);

      await press(page, mobile, '.oll-fx-pill');
      await sleep(21500);
      s = await state(page);
      check(`@${w} "Let it glitter": "Stop the glitter", cap built`, s.pillText === 'Stop the glitter' && s.logoSnow === 'on' && s.capScale > 0.95, JSON.stringify({ pill: s.pillText, cap: s.capScale }));
      await shot(page, 'glitter', w);
      await shot(page, 'glitter-header', w, header);

      // Tap the photo: a firework flies to that spot
      const before = (await state(page)).painted;
      const fig = await page.$('#hero figure');
      const box = await fig.boundingBox();
      const tx = box.x + box.width * 0.62, ty = box.y + box.height * 0.3;
      if (mobile) await page.touchscreen.tap(tx, ty); else await page.mouse.click(tx, ty);
      await sleep(900);
      await shot(page, 'firework', w);
      const after = (await state(page)).painted;
      check(`@${w} tapping the photo launches a firework`, after > before + 150, `painted ${before} → ${after}`);

      // The Book button still opens the booking modal, and shakes the glitter off
      const book = await page.$('button[aria-label="Book a table"]');
      if (mobile) await book.tap(); else { await book.hover(); await sleep(150); await book.click(); }
      await sleep(900);
      const modal = await page.evaluate(() => !!document.querySelector('[role="dialog"][aria-modal="true"]:not(#site-drawer)'));
      check(`@${w} Book opens the booking modal`, modal);
      check(`@${w} Book shakes the glitter cap off`, (await state(page)).capScale < 0.5);
      await page.keyboard.press('Escape');
      await sleep(1400);

      // Stop the glitter, remembered on reload
      await press(page, mobile, '.oll-fx-pill');
      await sleep(3000);
      s = await state(page);
      check(`@${w} "Stop the glitter": back to "Let it glitter", cap melts`, s.pillText === '✦Let it glitter' && s.logoSnow === 'off', s.pillText);

      // The New Year card
      await press(page, mobile, '.oll-fx-btn--card');
      await page.waitForSelector('.oll-card-dialog [role="dialog"]', { timeout: 10000 }).catch(() => {});
      await sleep(1500);
      const dlg = await page.evaluate(() => ({
        title: document.querySelector('.oll-card-dialog__title')?.textContent,
        preview: document.querySelector('.oll-card-preview__canvas')?.getAttribute('aria-label'),
      }));
      check(`@${w} card dialog "Send a New Year card", preview says Happy New Year 2027`, dlg.title === 'Send a New Year card' && /Happy New Year 2027/.test(dlg.preview ?? ''), JSON.stringify(dlg));
      await page.type('.oll-card-field:nth-child(1) input', 'Sam');
      await page.type('.oll-card-field:nth-child(2) input', 'Alex');
      await sleep(700);
      await shot(page, 'card', w);
      for (const d of ['gold', 'rose']) {
        await page.click(`.oll-card-design__input[value="${d}"]`);
        await sleep(700);
        await shot(page, `card-${d}`, w);
      }
      // the full-size card, for a close look
      const png = await page.evaluate(() => document.querySelector('.oll-card-preview__canvas').toDataURL('image/png'));
      fs.writeFileSync(path.join(out, `${label}-card-full-rose.png`), Buffer.from(png.split(',')[1], 'base64'));
      await page.keyboard.press('Escape');
      await sleep(500);

      // The cracker: New Year jokes
      await press(page, mobile, '.oll-fx-btn--cracker');
      await sleep(1200);
      await shot(page, 'cracker', w);
      await page.keyboard.press('Escape');

      await page.reload({ waitUntil: 'networkidle0' });
      await page.waitForSelector('.oll-fx-pill', { timeout: 15000 }).catch(() => {});
      await sleep(2000);
      s = await state(page);
      check(`@${w} reload remembers: "Let it glitter", no glitter`, s.pillText === '✦Let it glitter' && s.logoSnow === 'off', s.pillText);

      await page.goto(base + '/menu', { waitUntil: 'networkidle0' });
      await page.waitForFunction(() => document.documentElement.classList.contains('oll-fx-festive'), { timeout: 15000 }).catch(() => {});
      await sleep(1500);
      s = await state(page);
      check(`@${w} /menu: party hat, no garland, no hero pill`, s.hat === 'party' && s.beads === 0 && s.pill === null, JSON.stringify({ hat: s.hat, beads: s.beads, pill: s.pill }));
      await shot(page, 'menu', w);
      await shot(page, 'menu-header', w, header);
    }

    if (part === 'midnight' || part === 'stopshow') {
      await page.waitForFunction(() => document.querySelector('[data-festive-chip] .oll-sleeps')?.dataset.kind === 'final', { timeout: 20000 }).catch(() => {});
      let s = await state(page);
      check(`@${w} 23:59:50: the chip counts down from 10`, s.chipKind === 'final' && /^(10|9) seconds? to 2027$/.test(s.chip ?? ''), s.chip);
      await sleep(400);
      await shot(page, 'final10', w);
      await page.waitForFunction(() => /^3 seconds/.test(document.querySelector('[data-festive-chip]')?.textContent ?? ''), { timeout: 12000 }).catch(() => {});
      await sleep(150);
      await shot(page, 'final3', w);
      await page.waitForFunction(() => document.querySelector('[data-festive-chip] .oll-sleeps')?.dataset.kind === 'happy', { timeout: 8000 }).catch(() => {});
      s = await state(page);
      check(`@${w} midnight: "Happy New Year 2027" and the pill reads "Stop the fireworks"`, s.chip === 'Happy New Year 2027' && s.pill === 'show', `${s.chip} / ${s.pillText}`);
      await sleep(part === 'stopshow' ? 2000 : 2500);
      s = await state(page);
      check(`@${w} the show is drawing`, s.painted > 300, `painted ${s.painted}`);
      await shot(page, 'show', w);
      if (part === 'stopshow') {
        await press(page, mobile, '.oll-fx-pill');
        await sleep(150);
        s = await state(page);
        check(`@${w} "Stop the fireworks": the pill goes back`, s.pill === 'sparkle', s.pillText);
        await sleep(2600);
        s = await state(page);
        check(`@${w} 2.6s later the canvas is clear`, s.painted === 0, `painted ${s.painted}`);
        await shot(page, 'stopped', w);
      } else {
        await sleep(8000);
        await shot(page, 'show2', w);
        s = await state(page);
        // seconds since midnight on the page's own clock: the pill must read "Stop the
        // fireworks" for exactly as long as the 20s show runs
        const into = await page.evaluate(() => (Date.now() - Date.UTC(2027, 0, 1)) / 1000);
        check(`@${w} ${into.toFixed(1)}s in: ${into < 19.8 ? 'still going' : 'show over'}`, into < 19.8 ? s.pill === 'show' && s.painted > 100 : s.pill === 'sparkle', `pill ${s.pill}, painted ${s.painted}`);
        await sleep(11000);
        s = await state(page);
        check(`@${w} after 20s: the pill is back`, s.pill === 'sparkle', s.pillText);
        await sleep(4500);
        s = await state(page);
        check(`@${w} and the canvas comes to rest`, s.painted === 0, `painted ${s.painted}`);
        await shot(page, 'after', w);
      }
    }

    if (part === 'newday') {
      await sleep(1500);
      let s = await state(page);
      check(`@${w} 1 Jan: "Happy New Year 2027"`, s.chip === 'Happy New Year 2027' && s.hat === 'party', `${s.chip} / ${s.hat}`);
      check(`@${w} gold confetti on arrival`, s.painted > 100, `painted ${s.painted}`);
      await shot(page, 'arrive', w);
      await sleep(4500);
      s = await state(page);
      check(`@${w} confetti gone within ~5s of arriving`, s.painted === 0, `painted ${s.painted}`);
      await shot(page, 'rest', w);
    }

    if (part === 'calm') {
      await sleep(1500);
      const s = await state(page);
      check(`@${w} calm: party hat, chip, cracker and card, no pill, no canvas`, s.hat === 'party' && /^2027 in /.test(s.chip ?? '') && s.pill === null && s.painted === null && s.card?.endsWith('Send a New Year card'), JSON.stringify(s));
      check(`@${w} calm class set`, s.html.includes('oll-fx-calm'), s.html);
      await shot(page, 'calm', w);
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
