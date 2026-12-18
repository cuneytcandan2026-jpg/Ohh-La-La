// FESTIVE 2026 Phase 4 checks on the built site: the sleeps chip and the cracker.
//   - chip wording on 29 Nov, 10, 23, 24, 25, 26 Dec, the 23→24 Dec midnight flip in an open
//     tab, and in the New Year act the slot holds the countdown chip instead (Phase 6)
//   - nothing moves when the chip and the hero layer mount (layout shifts after load)
//   - the cracker: the card opens, a joke, the live region, focus to "Pull another", a new
//     joke each pull (20 different in 20 pulls), Escape closes and focus goes back
//   - phones: the controls row and the card stay off the hero text and the caption; every
//     button has a 44×44 tap area
//   - calm (reduced motion): no canvas, no sparkle pill, the cracker works with a fade
//
//   node p4-check.mjs <base url> <label>
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const require = createRequire('C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/package.json');
const puppeteer = require('puppeteer-core');
const here = path.dirname(fileURLToPath(import.meta.url));
const [base, label = 'p4'] = process.argv.slice(2);
if (!base) {
  console.error('usage: node p4-check.mjs <base url> <label>');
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

async function open(w, iso, { calm = false, fresh = true } = {}) {
  const mobile = w < 800;
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: mobile ? 844 : 900, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile });
  if (calm) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.evaluateOnNewDocument(fakeClock, Date.parse(iso));
  await page.evaluateOnNewDocument(isFresh => {
    try {
      if (isFresh && !sessionStorage.getItem('p4-init')) { localStorage.clear(); sessionStorage.setItem('p4-init', '1'); }
      localStorage.setItem('cookie-consent', 'denied');
      localStorage.setItem('oll-join-prompt-dismissed', '1');
      localStorage.setItem('oll-loyalty-prompt', 'audit');
    } catch { /* ignore */ }
    // Layout shifts from the moment the lazy chip or hero layer mounts. (The site's own
    // font swap shifts the hero text once, near the load event, before either mounts:
    // that one is the everyday CLS and is measured by check.mjs --perf instead.)
    window.__shifts = [];
    window.__mountAt = Infinity;
    new MutationObserver(() => {
      if (window.__mountAt === Infinity && document.querySelector('.oll-sleeps, .oll-fx-controls')) window.__mountAt = performance.now();
    }).observe(document, { childList: true, subtree: true });
    new PerformanceObserver(l => {
      for (const e of l.getEntries()) {
        if (e.hadRecentInput) continue;
        window.__shifts.push({ at: Math.round(e.startTime), v: +e.value.toFixed(4), src: e.sources.map(s => s.node?.nodeName + '.' + (s.node?.className?.toString?.() || '').slice(0, 30)).join(' ') });
      }
    }).observe({ type: 'layout-shift', buffered: true });
  }, fresh);
  page.errors = [];
  page.on('pageerror', e => page.errors.push(String(e).slice(0, 200)));
  page.on('console', m => { if (m.type() === 'error') { const t = m.text(); if (!/404|DevTools/.test(t)) page.errors.push(t.slice(0, 160)); } });
  await page.goto(base + '/', { waitUntil: 'networkidle0', timeout: 60000 });
  return page;
}

const chipText = page => page.evaluate(() => document.querySelector('.oll-sleeps')?.textContent.replace(/\s+/g, ' ').trim() ?? null);
const waitChip = page => page.waitForSelector('.oll-sleeps', { timeout: 15000 }).then(() => true, () => false);

const rect = (page, sel) => page.evaluate(s => {
  const el = document.querySelector(s);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom, r: r.right };
}, sel);
const overlap = (a, b) => !!a && !!b && a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b;

// The tap area of each button in the controls row and the card: the box plus any ::after overhang
const tapAreas = page => page.evaluate(() => [...document.querySelectorAll('.oll-fx-controls button')].filter(b => getComputedStyle(b).visibility !== 'hidden').map(b => {
  const r = b.getBoundingClientRect();
  const a = getComputedStyle(b, '::after');
  let w = r.width, h = r.height;
  if (a.content !== 'none' && a.position === 'absolute') {
    const n = v => (v === 'auto' ? 0 : -parseFloat(v));
    w = Math.max(w, r.width + n(a.left) + n(a.right));
    h = Math.max(h, r.height + n(a.top) + n(a.bottom));
  }
  return { name: (b.getAttribute('aria-label') || b.textContent).trim().slice(0, 30), w: Math.round(w), h: Math.round(h) };
}));

try {
  // ── 1. The chip's words ─────────────────────────────────────────────────
  const days = [
    ['2026-11-29T10:00:00Z', '26 sleeps to Christmas'],
    ['2026-12-10T10:00:00Z', '15 sleeps to Christmas'],
    ['2026-12-23T10:00:00Z', '2 sleeps to Christmas'],
    ['2026-12-24T10:00:00Z', 'Christmas Eve · 1 sleep to go'],
    ['2026-12-25T10:00:00Z', 'Merry Christmas!'],
    ['2026-12-26T23:30:00Z', 'Merry Christmas from Hertford Road'],
  ];
  for (const [iso, want] of days) {
    const page = await open(390, iso);
    await waitChip(page);
    const got = await chipText(page);
    check(`chip ${iso.slice(0, 10)}: "${want}"`, got === want, got);
    if (iso.startsWith('2026-12-24') || iso.startsWith('2026-12-25') || iso.startsWith('2026-12-26')) {
      await page.screenshot({ path: path.join(out, `${label}-chip-${iso.slice(5, 10)}-390.png`), clip: { x: 0, y: 180, width: 390, height: 200 } });
    }
    await page.close();
  }
  {
    // A tab left open over midnight on the 23rd
    const page = await open(390, '2026-12-23T23:59:52Z');
    await waitChip(page);
    const before = await chipText(page);
    await sleep(Math.max(0, Date.parse('2026-12-24T00:00:01Z') - (await page.evaluate(() => Date.now()))) + 1200);
    const after = await chipText(page);
    check('chip flips at London midnight in an open tab', before === '2 sleeps to Christmas' && after === 'Christmas Eve · 1 sleep to go', `${before} → ${after}`);
    await page.close();
  }
  {
    // New Year act: the same slot holds the countdown (Phase 6), and the hero layer is there
    const page = await open(390, '2026-12-28T10:00:00Z');
    await sleep(4000);
    const s = await page.evaluate(() => ({
      chip: document.querySelector('[data-festive-chip]')?.textContent?.trim() ?? '',
      slotH: document.querySelector('[data-festive-chip]')?.getBoundingClientRect().height,
      layer: !!document.querySelector('.oll-fx-controls'),
    }));
    check('New Year act: countdown chip in the same 32px slot, hero layer on', /^2027 in /.test(s.chip) && s.slotH === 32 && s.layer, JSON.stringify(s));
    await page.close();
  }
  {
    // After the end: no slot height at all
    const page = await open(390, '2027-01-01T14:00:05Z');
    await sleep(3000);
    const h = await page.evaluate(() => document.querySelector('[data-festive-chip]')?.getBoundingClientRect().height);
    check('after the end: the slot takes no space', h === 0, `height ${h}`);
    await page.close();
  }

  // ── 2. The cracker, at both widths ──────────────────────────────────────
  for (const w of [1440, 390]) {
    const mobile = w < 800;
    const page = await open(w, '2026-12-10T10:00:00Z');
    const ok = await page.waitForSelector('.oll-fx-btn--cracker', { timeout: 15000 }).then(() => true, () => false);
    await waitChip(page);
    check(`@${w} cracker button in the row`, ok);
    await sleep(1500);
    const shifts = await page.evaluate(() => ({ mountAt: Math.round(window.__mountAt), after: window.__shifts.filter(s => s.at >= window.__mountAt - 16), before: window.__shifts.filter(s => s.at < window.__mountAt - 16).map(s => `${s.at}:${s.v}`) }));
    check(`@${w} nothing moves when the chip and hero layer mount`, Number.isFinite(shifts.mountAt) && shifts.after.length === 0, JSON.stringify(shifts));
    await page.screenshot({ path: path.join(out, `${label}-rest-${w}.png`) });

    // Geometry: the row stays off the hero text and the caption
    const geo = {
      row: await rect(page, '.oll-fx-controls'),
      caption: await rect(page, '#hero figcaption'),
      chip: await rect(page, '.oll-sleeps'),
      eyebrow: await rect(page, '#hero [data-festive-chip] + p'),
      h1: await rect(page, '#hero-title'),
    };
    check(`@${w} row clear of the caption and the hero text`, !overlap(geo.row, geo.caption) && !overlap(geo.row, geo.chip) && !overlap(geo.row, geo.eyebrow) && !overlap(geo.row, geo.h1), JSON.stringify({ row: geo.row, caption: geo.caption, chip: geo.chip }));
    let taps = await tapAreas(page);
    check(`@${w} row tap areas ≥ 44×44`, taps.every(t => t.w >= 44 && t.h >= 44), JSON.stringify(taps));
    const compact = await page.evaluate(() => {
      const t = document.querySelector('.oll-fx-btn--cracker .oll-fx-btn__text');
      return t.getBoundingClientRect().width <= 1;
    });
    check(`@${w} cracker ${mobile ? 'icon only next to the sparkle pill' : 'shows its label'}`, compact === mobile);
    const name = await page.evaluate(() => document.querySelector('.oll-fx-btn--cracker').textContent.trim());
    check(`@${w} cracker's accessible name`, name === 'Pull a cracker', name);

    // Pull: the card opens; mid-snap and settled screenshots
    const btn = await page.$('.oll-fx-btn--cracker');
    if (mobile) await btn.tap(); else await btn.click();
    await sleep(320);
    await page.screenshot({ path: path.join(out, `${label}-snap-${w}.png`) });
    await sleep(1500);
    await page.screenshot({ path: path.join(out, `${label}-joke-${w}.png`) });
    const card = await page.evaluate(() => ({
      open: !!document.querySelector('.oll-cracker-card'),
      setup: document.querySelector('.oll-cracker-card__setup')?.textContent,
      punch: document.querySelector('.oll-cracker-card__punchline')?.textContent,
      live: document.querySelector('.oll-fx-controls [aria-live="polite"]')?.textContent,
      focus: document.activeElement?.textContent.trim(),
      snap: !!document.querySelector('.oll-cracker-snap'),
    }));
    check(`@${w} pull opens the card with a joke`, card.open && !!card.setup && !!card.punch && card.snap, JSON.stringify(card));
    check(`@${w} joke read out by the live region`, card.live === `${card.setup} ${card.punch}`, card.live);
    check(`@${w} focus moves to "Pull another"`, card.focus === 'Pull another', card.focus);
    const cardBox = await rect(page, '.oll-cracker-card');
    check(`@${w} card clear of the hero text`, !overlap(cardBox, geo.chip) && !overlap(cardBox, geo.eyebrow) && !overlap(cardBox, geo.h1), JSON.stringify(cardBox));
    check(`@${w} card clear of the caption`, !overlap(cardBox, geo.caption), JSON.stringify({ card: cardBox, caption: geo.caption }));
    taps = await tapAreas(page);
    check(`@${w} card tap areas ≥ 44×44`, taps.every(t => t.w >= 44 && t.h >= 44), JSON.stringify(taps));

    // Pull another (keyboard) ×19: twenty different jokes
    const seen = new Set([card.setup]);
    for (let i = 0; i < 19; i++) {
      await page.keyboard.press('Enter');
      await sleep(60);
      seen.add(await page.evaluate(() => document.querySelector('.oll-cracker-card__setup')?.textContent));
    }
    check(`@${w} 20 pulls, 20 different jokes`, seen.size === 20, `${seen.size}`);
    await sleep(1200);

    // Escape closes, focus goes back to the cracker
    await page.keyboard.press('Escape');
    await sleep(200);
    const closed = await page.evaluate(() => ({ open: !!document.querySelector('.oll-cracker-card'), focus: document.activeElement?.classList.contains('oll-fx-btn--cracker') }));
    check(`@${w} Escape closes and returns focus to the cracker`, !closed.open && closed.focus, JSON.stringify(closed));

    // The close button works too, and the sparkle pill still does its job afterwards
    if (mobile) await btn.tap(); else await btn.click();
    await sleep(900);
    const x = await page.$('.oll-cracker-card__close');
    if (mobile) await x.tap(); else await x.click();
    await sleep(200);
    const pill = await page.evaluate(() => ({ card: !!document.querySelector('.oll-cracker-card'), focus: document.activeElement?.classList.contains('oll-fx-btn--cracker'), pill: document.querySelector('.oll-fx-pill')?.dataset.mode, vis: getComputedStyle(document.querySelector('.oll-fx-pill')).visibility }));
    check(`@${w} close button closes, focus back on the cracker; the sparkle pill is back`, !pill.card && pill.focus && pill.pill === 'sparkle' && pill.vis === 'visible', JSON.stringify(pill));

    check(`@${w} no page errors`, page.errors.length === 0, page.errors.join(' / '));
    await page.close();
  }

  // ── 3. Calm (reduced motion) ────────────────────────────────────────────
  for (const w of [1440, 390]) {
    const mobile = w < 800;
    const page = await open(w, '2026-12-10T10:00:00Z', { calm: true });
    const ok = await page.waitForSelector('.oll-fx-btn--cracker', { timeout: 15000 }).then(() => true, () => false);
    await waitChip(page);
    await sleep(1200);
    const s = await page.evaluate(() => ({
      canvas: !!document.querySelector('#hero canvas'),
      pill: !!document.querySelector('.oll-fx-pill'),
      label: document.querySelector('.oll-fx-btn--cracker .oll-fx-btn__text')?.getBoundingClientRect().width > 1,
    }));
    check(`@${w} calm: cracker, no canvas, no sparkle pill, label shown`, ok && !s.canvas && !s.pill && s.label, JSON.stringify(s));
    const btn = await page.$('.oll-fx-btn--cracker');
    if (mobile) await btn.tap(); else await btn.click();
    await sleep(800);
    const c = await page.evaluate(() => ({
      open: !!document.querySelector('.oll-cracker-card[data-calm]'),
      snap: !!document.querySelector('.oll-cracker-snap, .oll-cracker-bit'),
      live: document.querySelector('.oll-fx-controls [aria-live="polite"]')?.textContent,
    }));
    check(`@${w} calm: the card fades in, no snap or confetti`, c.open && !c.snap && !!c.live, JSON.stringify(c));
    await page.screenshot({ path: path.join(out, `${label}-calm-${w}.png`) });
    check(`@${w} calm: no page errors`, page.errors.length === 0, page.errors.join(' / '));
    await page.close();
  }
} finally {
  await browser.close();
}
const failed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
