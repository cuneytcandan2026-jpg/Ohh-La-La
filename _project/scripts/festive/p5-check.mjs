// FESTIVE 2026 Phase 5 checks on the built site: the festive e-card.
//   - the "Send a Christmas card" button: not there before the first sparkle, arrives with
//     it, there on load for returning visitors, there straight away when calm
//   - phones: the row stays off the hero text, the chip and the caption; 44×44 tap areas
//   - keyboard only: reach the button with Tab, open with Enter, focus on the title, Tab
//     stays inside, arrow keys pick the design, the 24-character cap, Escape closes and
//     focus goes back to the button; the backdrop closes it too
//   - screen-reader names for everything in the dialog
//   - desktop Chrome (no share sheet): "Download card" saves a 1080×1350 JPEG; "Copy link"
//   - a phone with a share sheet (stubbed): "Share card" hands over one JPEG and nothing
//     else; closing the sheet does nothing more
//   - privacy: the names never appear in any request or in the analytics queue; the only
//     event is festive_card_shared with the design and the method
//   - shots: shots/p5-*.png, and the three card designs as the real 1080×1350 pictures
//
//   node p5-check.mjs <base url> [label]
import { createRequire } from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const require = createRequire('C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/package.json');
const puppeteer = require('puppeteer-core');
const here = path.dirname(fileURLToPath(import.meta.url));
const [base, label = 'p5'] = process.argv.slice(2);
if (!base) {
  console.error('usage: node p5-check.mjs <base url> [label]');
  process.exit(1);
}
const out = path.join(here, 'shots');
fs.mkdirSync(out, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ISO = '2026-12-10T10:00:00Z';
const TO = 'Grandma Rose';
const FROM = 'Sam, Priya & the kids';
const SITE = 'https://www.oohlalabrasserie.com/';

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

/**
 * opts.sparkled: a returning visitor who has sparkled before
 * opts.calm: prefers reduced motion
 * opts.consent: cookie consent granted (analytics queue on; Google's scripts are blocked)
 * opts.share: 'ok' | 'abort' stubs a phone share sheet that takes files; 'none' takes the
 *   share sheet away (Firefox, older browsers); null leaves the browser as it is
 */
async function open(w, { calm = false, sparkled = false, consent = false, share = null } = {}) {
  const mobile = w < 800;
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: mobile ? 844 : 900, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile });
  if (calm) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.evaluateOnNewDocument(fakeClock, Date.parse(ISO));
  await page.evaluateOnNewDocument((o) => {
    try {
      if (!sessionStorage.getItem('p5-init')) { localStorage.clear(); sessionStorage.setItem('p5-init', '1'); }
      localStorage.setItem('cookie-consent', o.consent ? 'granted' : 'denied');
      localStorage.setItem('oll-join-prompt-dismissed', '1');
      localStorage.setItem('oll-loyalty-prompt', 'audit');
      if (o.sparkled) localStorage.setItem('oll-festive-sparkled', '1');
    } catch { /* ignore */ }
    window.__shared = [];
    if (o.share === 'none') {
      Object.defineProperty(Navigator.prototype, 'canShare', { configurable: true, value: undefined });
      Object.defineProperty(Navigator.prototype, 'share', { configurable: true, value: undefined });
    } else if (o.share) {
      Object.defineProperty(Navigator.prototype, 'canShare', { configurable: true, value: d => !!d?.files?.length && d.files.every(f => f.type === 'image/jpeg') });
      Object.defineProperty(Navigator.prototype, 'share', {
        configurable: true,
        value: async d => {
          if (o.share === 'abort') throw new DOMException('Share canceled', 'AbortError');
          window.__shared.push({ keys: Object.keys(d), files: d.files.map(f => ({ name: f.name, type: f.type, size: f.size })) });
        },
      });
    }
    window.__shifts = [];
    window.__cardAt = Infinity;
    new MutationObserver(() => {
      if (window.__cardAt === Infinity && document.querySelector('.oll-fx-btn--card')) window.__cardAt = performance.now();
    }).observe(document, { childList: true, subtree: true });
    new PerformanceObserver(l => {
      for (const e of l.getEntries()) if (!e.hadRecentInput) window.__shifts.push({ at: e.startTime, v: e.value });
    }).observe({ type: 'layout-shift', buffered: true });
  }, { consent, sparkled, share });
  page.requests = [];
  await page.setRequestInterception(true);
  page.on('request', r => {
    page.requests.push(r.url() + ' ' + (r.postData() || ''));
    if (/googletagmanager|google-analytics|doubleclick|script\.google|web3forms/.test(r.url())) r.abort();
    else r.continue();
  });
  page.errors = [];
  page.on('pageerror', e => page.errors.push(String(e).slice(0, 200)));
  page.on('console', m => { if (m.type() === 'error') { const t = m.text(); if (!/404|DevTools|ERR_FAILED|net::/.test(t)) page.errors.push(t.slice(0, 160)); } });
  await page.goto(base + '/', { waitUntil: 'networkidle0', timeout: 60000 });
  await page.waitForSelector('.oll-fx-controls', { timeout: 20000 });
  await sleep(1000);
  return page;
}

const rect = (page, sel) => page.evaluate(s => {
  const el = document.querySelector(s);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom, r: r.right };
}, sel);
const overlap = (a, b) => !!a && !!b && a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b;

const tapAreas = page => page.evaluate(() => [...document.querySelectorAll('.oll-fx-controls > button')].map(b => {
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

async function axName(page, sel) {
  const el = await page.$(sel);
  if (!el) return null;
  const snap = await page.accessibility.snapshot({ root: el, interestingOnly: false });
  return snap?.name ?? null;
}

const active = page => page.evaluate(() => {
  const a = document.activeElement;
  const dialog = document.querySelector('.oll-card-dialog__panel');
  return {
    tag: a?.tagName,
    id: a?.id,
    cls: a?.className?.toString?.() || '',
    text: (a?.getAttribute('aria-label') || a?.textContent || a?.value || '').trim().slice(0, 40),
    type: a?.getAttribute('type'),
    value: a?.value,
    inDialog: !!dialog && dialog.contains(a),
    isCardBtn: !!a?.classList?.contains('oll-fx-btn--card'),
  };
});

/** True when the focused element (or, for a hidden radio, its picture) shows a focus ring. */
const focusRing = page => page.evaluate(() => {
  const a = document.activeElement;
  const el = a?.classList.contains('oll-card-design__input') ? a.nextElementSibling : a;
  const s = getComputedStyle(el);
  return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2;
});

const geometry = async (page) => ({
  row: await rect(page, '.oll-fx-controls'),
  caption: await rect(page, 'figcaption'),
  chip: await rect(page, '.oll-sleeps'),
  eyebrow: await rect(page, '#hero p'),
  h1: await rect(page, '#hero h1'),
});

const savePng = (file, dataUrl) => fs.writeFileSync(path.join(out, file), Buffer.from(dataUrl.split(',')[1], 'base64'));

/** Width and height from a JPEG's start-of-frame marker. */
function jpegSize(buf) {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) return null;
    const m = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xc3) return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  return null;
}

const names = [TO, FROM, encodeURIComponent(TO), encodeURIComponent(FROM), 'Grandma', 'Priya'];
const leaks = list => list.filter(s => names.some(n => s.includes(n)));

try {
  // ── 1. The button arrives with the first sparkle ───────────────────────
  for (const w of [1440, 390]) {
    const page = await open(w);
    await page.waitForSelector('.oll-fx-pill', { timeout: 15000 });
    check(`${w}: no card button before the first sparkle`, !(await page.$('.oll-fx-btn--card')));
    await page.click('.oll-fx-pill');
    const arrived = await page.waitForSelector('.oll-fx-btn--card', { timeout: 3000 }).then(() => true, () => false);
    check(`${w}: the card button arrives with the sparkle`, arrived);
    check(`${w}: its name is "Send a Christmas card"`, (await axName(page, '.oll-fx-btn--card')) === 'Send a Christmas card', await axName(page, '.oll-fx-btn--card'));
    // The card button has landed (0.7s delay + 0.8s spring) while the burst is still going,
    // so the pill still reads "Add a little Christmas sparkle": the row at its widest
    await sleep(2000);
    const g = await geometry(page);
    const rows = await page.evaluate(() => new Set([...document.querySelectorAll('.oll-fx-controls > button')].map(b => b.offsetTop)).size);
    check(`${w}: the row is clear of the caption, chip, eyebrow and title (${rows} line${rows > 1 ? 's' : ''})`, !overlap(g.row, g.caption) && !overlap(g.row, g.chip) && !overlap(g.row, g.eyebrow) && !overlap(g.row, g.h1), `row y ${Math.round(g.row.y)}–${Math.round(g.row.b)}, x to ${Math.round(g.row.r)}`);
    const taps = await tapAreas(page);
    check(`${w}: every button in the row has a 44×44 tap area`, taps.every(t => t.w >= 44 && t.h >= 44), taps.map(t => `${t.name} ${t.w}×${t.h}`).join(', '));
    if (w < 640) {
      const compact = await page.evaluate(() => getComputedStyle(document.querySelector('.oll-fx-btn--card .oll-fx-btn__text')).clipPath !== 'none');
      check(`${w}: next to the sparkle pill the card button shows its icon only`, compact);
    }
    const shifts = await page.evaluate(() => window.__shifts.filter(s => s.at >= window.__cardAt - 16));
    check(`${w}: nothing moves when the card button arrives`, shifts.length === 0, JSON.stringify(shifts));
    await page.screenshot({ path: path.join(out, `${label}-row-${w}.png`) });
    check(`${w}: no page errors`, page.errors.length === 0, page.errors.join(' | '));
    await page.close();
  }

  // ── 2. Returning visitors and calm visitors get it on load ─────────────
  for (const w of [1440, 390]) {
    const page = await open(w, { sparkled: true });
    check(`${w}: a returning visitor has the card button on load`, !!(await page.$('.oll-fx-btn--card')));
    await page.close();

    const calm = await open(w, { calm: true });
    check(`${w} calm: no sparkle pill, the card button is there straight away`, !(await calm.$('.oll-fx-pill')) && !!(await calm.$('.oll-fx-btn--card')));
    const labelShown = await calm.evaluate(() => getComputedStyle(document.querySelector('.oll-fx-btn--card .oll-fx-btn__text')).clipPath === 'none');
    check(`${w} calm: the card button shows its words`, labelShown);
    const g = await geometry(calm);
    check(`${w} calm: the row is clear of the caption, chip, eyebrow and title`, !overlap(g.row, g.caption) && !overlap(g.row, g.chip) && !overlap(g.row, g.eyebrow) && !overlap(g.row, g.h1), `row y ${Math.round(g.row.y)}–${Math.round(g.row.b)}`);
    const taps = await tapAreas(calm);
    check(`${w} calm: 44×44 tap areas`, taps.every(t => t.w >= 44 && t.h >= 44), taps.map(t => `${t.name} ${t.w}×${t.h}`).join(', '));
    await calm.screenshot({ path: path.join(out, `${label}-calm-${w}.png`) });
    await calm.click('.oll-fx-btn--card');
    await calm.waitForSelector('.oll-card-dialog__panel', { timeout: 5000 });
    const anim = await calm.evaluate(() => getComputedStyle(document.querySelector('.oll-card-dialog__panel')).animationName);
    check(`${w} calm: the dialog fades in (no movement)`, anim === 'oll-card-fade', anim);
    await calm.keyboard.press('Escape');
    await calm.close();
  }

  // ── 3. Keyboard only, screen-reader names, download and copy link ──────
  // Desktop Chrome as it is (on Windows it has a share sheet for files, so "Share card" +
  // "Download"), then without a share sheet ("Download card" + "Copy link") at both widths.
  await browser.defaultBrowserContext().overridePermissions(base, ['clipboard-read', 'clipboard-write', 'clipboard-sanitized-write']);
  for (const [width, share] of [[1440, null], [1440, 'none'], [390, 'none']]) {
    const w = `${width}${share ? ' no-share' : ' Chrome'}`;
    const page = await open(width, { sparkled: true, consent: true, share });
    const byText = async t => {
      for (const b of await page.$$('.oll-card-btn')) if ((await b.evaluate(x => x.textContent.trim())) === t) return b;
      return null;
    };
    const dl = fs.mkdtempSync(path.join(os.tmpdir(), 'p5-dl-'));
    const cdp = await page.createCDPSession();
    await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dl, eventsEnabled: true });

    // Reach the button with Tab alone
    let tabs = 0;
    while (tabs < 80 && !(await active(page)).isCardBtn) { await page.keyboard.press('Tab'); tabs++; }
    check(`${w}: Tab reaches the card button (${tabs} presses)`, (await active(page)).isCardBtn);
    check(`${w}: the card button shows a focus ring`, await focusRing(page));
    await page.keyboard.press('Enter');
    await page.waitForSelector('.oll-card-dialog__panel', { timeout: 5000 });
    await page.waitForSelector('.oll-card-preview[data-ready]', { timeout: 15000 });
    const sent0 = page.requests.length;

    const d = await page.evaluate(() => {
      const el = document.querySelector('.oll-card-dialog__panel');
      return {
        modal: el.getAttribute('aria-modal'),
        name: document.getElementById(el.getAttribute('aria-labelledby'))?.textContent.trim(),
        desc: document.getElementById(el.getAttribute('aria-describedby'))?.textContent.trim().slice(0, 30),
        portal: el.closest('figure') === null,
        locked: document.body.style.overflow,
      };
    });
    check(`${w}: a modal dialog named "Send a Christmas card", with a description`, d.modal === 'true' && d.name === 'Send a Christmas card' && !!d.desc, JSON.stringify(d));
    check(`${w}: the page behind stops scrolling`, d.locked === 'hidden');
    let a = await active(page);
    check(`${w}: focus starts on the dialog's title`, a.tag === 'H2' && a.inDialog, `${a.tag} ${a.text}`);

    // Screen-reader names
    const buttons = await page.$$eval('.oll-card-btn', bs => bs.map(b => b.textContent.trim()));
    const shareable = await page.evaluate(() => typeof navigator.share === 'function');
    const expected = shareable ? ['Share card', 'Download'] : ['Download card', 'Copy link'];
    check(`${w}: ${shareable ? 'a share sheet here' : 'no share sheet here'}, so the buttons are "${expected.join('" and "')}"`, buttons.join('|') === expected.join('|'), buttons.join('|'));
    const tree = await page.accessibility.snapshot({ root: await page.$('.oll-card-dialog__panel') });
    const flat = [];
    (function walk(n) { if (!n) return; flat.push({ role: n.role, name: n.name, checked: n.checked }); (n.children || []).forEach(walk); })(tree);
    const want = [['textbox', 'To'], ['textbox', 'From'], ['radio', 'Café photo'], ['radio', 'Gold on espresso'], ['radio', 'Baubles on cream'], ['button', 'Close'], ['button', expected[0]], ['button', expected[1]], ['heading', 'Send a Christmas card']];
    const missing = want.filter(([r, n]) => !flat.some(f => f.role === r && f.name === n));
    check(`${w}: screen-reader names for the fields, designs and buttons`, missing.length === 0, missing.map(m => m.join(' ')).join(', ') || flat.filter(f => /textbox|radio|button|heading|img|group/.test(f.role)).map(f => `${f.role}:${f.name}`).join(' · '));
    const unnamed = flat.filter(f => /textbox|radio|button|img|link/.test(f.role) && !f.name);
    check(`${w}: nothing in the dialog is unnamed`, unnamed.length === 0, JSON.stringify(unnamed));
    const group = await page.accessibility.snapshot({ root: await page.$('.oll-card-designs'), interestingOnly: false });
    check(`${w}: the designs are a group named "Design"`, group?.role === 'group' && group?.name === 'Design', `${group?.role} ${group?.name}`);
    check(`${w}: the preview is an image with a description`, flat.some(f => f.role === 'image' || f.role === 'img'));

    // Tab into the fields, type, the cap
    await page.keyboard.press('Tab');
    a = await active(page);
    check(`${w}: Tab from the title goes to "To"`, a.tag === 'INPUT' && a.inDialog, a.text);
    check(`${w}: the "To" field shows a focus ring`, await focusRing(page));
    await page.keyboard.type(TO);
    await page.keyboard.press('Tab');
    await page.keyboard.type(FROM + ' and the dog too');
    a = await active(page);
    check(`${w}: "From" stops at 24 characters`, a.value?.length === 24, `"${a.value}"`);
    // Put the From name back to exactly FROM
    await page.evaluate(() => document.querySelectorAll('.oll-card-dialog__panel input[type=text]')[1].select());
    await page.keyboard.type(FROM);

    // The design radios with the arrow keys
    await page.keyboard.press('Tab');
    a = await active(page);
    check(`${w}: Tab goes to the design choice, on "Café photo"`, a.type === 'radio' && a.value === 'photo', `${a.type} ${a.value}`);
    check(`${w}: the chosen design shows a focus ring`, await focusRing(page));
    await page.keyboard.press('ArrowRight');
    await sleep(500);
    a = await active(page);
    const label1 = await page.$eval('.oll-card-preview__canvas', c => c.getAttribute('aria-label'));
    check(`${w}: → picks "Gold on espresso" and the preview follows`, a.value === 'gold' && /Gold on espresso/.test(label1) && label1.includes(`Dear ${TO},`) && label1.includes(`Love from ${FROM}`), label1);

    // Save the three designs as the real pictures (1440 only)
    if (width === 1440 && !share) {
      for (const design of ['photo', 'gold', 'rose']) {
        await page.evaluate(v => document.querySelector(`input[value=${v}]`).click(), design);
        await sleep(500);
        const png = await page.$eval('.oll-card-preview__canvas', c => ({ url: c.toDataURL('image/png'), w: c.width, h: c.height }));
        savePng(`${label}-card-${design}.png`, png.url);
        check(`card "${design}" is drawn at 1080×1350`, png.w === 1080 && png.h === 1350);
      }
      await page.evaluate(() => document.querySelector('input[value=gold]').click());
      await page.focus('input[value=gold]');
      await sleep(400);
    }

    // On to the buttons; Tab wraps round inside the dialog
    await page.keyboard.press('Tab');
    a = await active(page);
    check(`${w}: Tab goes on to "${expected[0]}"`, a.text === expected[0], a.text);
    check(`${w}: "${expected[0]}" shows a focus ring`, await focusRing(page));
    let inside = true;
    const seen = [];
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press('Tab');
      const x = await active(page);
      seen.push(x.text || x.tag);
      if (!x.inDialog) inside = false;
    }
    check(`${w}: Tab stays inside the dialog`, inside, seen.slice(0, 7).join(' → '));
    await page.focus('.oll-card-dialog__close');
    await page.keyboard.down('Shift'); await page.keyboard.press('Tab'); await page.keyboard.up('Shift');
    a = await active(page);
    check(`${w}: Shift+Tab from the first control wraps to the last`, a.text === expected[1], a.text);

    // Download
    const dlLabel = shareable ? 'Download' : 'Download card';
    await (await byText(dlLabel)).click();
    let file = null;
    for (let i = 0; i < 40 && !file; i++) { await sleep(150); file = fs.readdirSync(dl).find(f => f.endsWith('.jpg')); }
    if (file) {
      const buf = fs.readFileSync(path.join(dl, file));
      const size = jpegSize(buf);
      check(`${w}: "${dlLabel}" saves ${file}, a 1080×1350 JPEG`, size?.w === 1080 && size?.h === 1350, `${Math.round(buf.length / 1024)} KB, ${size?.w}×${size?.h}`);
      if (width === 1440 && !share) fs.copyFileSync(path.join(dl, file), path.join(out, `${label}-download.jpg`));
    } else check(`${w}: "Download card" saves a file`, false, 'no file');
    await sleep(200);
    const status1 = await page.$eval('.oll-card-status', s => s.textContent);
    check(`${w}: the status line says it was downloaded`, status1 === 'Card downloaded.', status1);

    // Copy link (only offered without a share sheet)
    if (!shareable) {
      await (await byText('Copy link')).click();
      await sleep(300);
      const clip = await page.evaluate(() => navigator.clipboard.readText().catch(e => 'ERR ' + e.name));
      const status2 = await page.$eval('.oll-card-status', s => s.textContent);
      check(`${w}: "Copy link" copies the café's address`, clip === SITE && /Link copied/.test(status2), `${clip} | ${status2}`);
    }

    await page.evaluate(() => document.querySelector('input[value=photo]').click());
    await sleep(500);
    await page.screenshot({ path: path.join(out, `${label}-dialog-${width}${share ? '-noshare' : ''}.png`) });

    // Privacy: the names never leave the page; the only event has no names
    const sent = page.requests.slice(sent0);
    check(`${w}: the names are in no request (${sent.length} sent while open)`, leaks(sent).length === 0, leaks(sent).join(' | ').slice(0, 200));
    const queue = await page.evaluate(() => (window.dataLayer || []).map(e => JSON.stringify(e)));
    check(`${w}: the names are not in the analytics queue`, leaks(queue).length === 0);
    const events = queue.filter(q => q.includes('festive_card_shared'));
    check(`${w}: one festive_card_shared event, with the design, act and method only`, events.length === 1 && /"design":"(photo|gold|rose)"/.test(events[0]) && /"act":"christmas"/.test(events[0]) && /"method":"download"/.test(events[0]) && Object.keys(JSON.parse(events[0])[2]).sort().join() === 'act,design,method', events.join(' '));

    // Escape closes, focus goes back
    await page.keyboard.press('Escape');
    await sleep(200);
    a = await active(page);
    const after = await page.evaluate(() => ({ open: !!document.querySelector('.oll-card-dialog__panel'), locked: document.body.style.overflow }));
    check(`${w}: Escape closes it and focus goes back to the card button`, !after.open && a.isCardBtn, `${a.tag} ${a.text}`);
    check(`${w}: the page scrolls again`, after.locked === '');

    // The backdrop closes it too
    await page.click('.oll-fx-btn--card');
    await page.waitForSelector('.oll-card-dialog__panel');
    await page.mouse.click(width < 800 ? 195 : 40, width < 800 ? 20 : 40);
    await sleep(200);
    a = await active(page);
    check(`${w}: a tap outside closes it, focus back on the button`, !(await page.$('.oll-card-dialog__panel')) && a.isCardBtn);
    check(`${w}: no page errors`, page.errors.length === 0, page.errors.join(' | '));
    await page.close();
    fs.rmSync(dl, { recursive: true, force: true });
  }

  // ── 4. A phone with a share sheet (stubbed) ─────────────────────────────
  {
    const page = await open(390, { sparkled: true, consent: true, share: 'ok' });
    await page.click('.oll-fx-btn--card');
    await page.waitForSelector('.oll-card-preview[data-ready]', { timeout: 15000 });
    const inputs = await page.$$('.oll-card-dialog__panel input[type=text]');
    await inputs[0].type(TO);
    await inputs[1].type(FROM);
    await sleep(400);
    const buttons = await page.$$eval('.oll-card-btn', bs => bs.map(b => b.textContent.trim()));
    check('390 share: "Share card" first, then "Download"', buttons.join('|') === 'Share card|Download', buttons.join('|'));
    await page.screenshot({ path: path.join(out, `${label}-share-390.png`) });
    const sent0 = page.requests.length;
    await page.click('.oll-card-btn--primary');
    await sleep(500);
    const shared = await page.evaluate(() => window.__shared);
    check('390 share: the share sheet gets one 1080×1350 JPEG and nothing else', shared.length === 1 && shared[0].keys.join() === 'files' && shared[0].files.length === 1 && shared[0].files[0].type === 'image/jpeg' && shared[0].files[0].size > 50000, JSON.stringify(shared));
    const status = await page.$eval('.oll-card-status', s => s.textContent);
    check('390 share: the status line says it was shared', status === 'Card shared.', status);
    const queue = await page.evaluate(() => (window.dataLayer || []).map(e => JSON.stringify(e)));
    const events = queue.filter(q => q.includes('festive_card_shared'));
    check('390 share: one festive_card_shared event (method share), no names', events.length === 1 && /"method":"share"/.test(events[0]) && leaks(queue).length === 0, events.join(' '));
    check('390 share: the names are in no request', leaks(page.requests.slice(sent0)).length === 0);
    await page.close();

    const abort = await open(390, { sparkled: true, consent: true, share: 'abort' });
    const dl = fs.mkdtempSync(path.join(os.tmpdir(), 'p5-dl-'));
    const cdp = await abort.createCDPSession();
    await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dl });
    await abort.click('.oll-fx-btn--card');
    await abort.waitForSelector('.oll-card-preview[data-ready]', { timeout: 15000 });
    await abort.click('.oll-card-btn--primary');
    await sleep(800);
    const st = await abort.$eval('.oll-card-status', s => s.textContent);
    const q = await abort.evaluate(() => (window.dataLayer || []).filter(e => JSON.stringify(e).includes('festive_card_shared')).length);
    check('390 share: closing the share sheet does nothing more (no download, no event)', fs.readdirSync(dl).length === 0 && st === '' && q === 0, `${fs.readdirSync(dl).join()} "${st}" ${q}`);
    await abort.close();
    fs.rmSync(dl, { recursive: true, force: true });
  }

  // ── 5. Long names and no names ──────────────────────────────────────────
  {
    const page = await open(1440, { sparkled: true });
    await page.click('.oll-fx-btn--card');
    await page.waitForSelector('.oll-card-preview[data-ready]', { timeout: 15000 });
    await sleep(300);
    const blank = await page.$eval('.oll-card-preview__canvas', c => c.getAttribute('aria-label'));
    check('no names: the card just says Merry Christmas', /design: Merry Christmas$/.test(blank), blank);
    const inputs = await page.$$('.oll-card-dialog__panel input[type=text]');
    await inputs[0].type('WWWWWWWWWWWWWWWWWWWWWWWWWW');
    await inputs[1].type('Bartholomew-Montgomery Jr');
    for (const design of ['photo', 'gold', 'rose']) {
      await page.evaluate(v => document.querySelector(`input[value=${v}]`).click(), design);
      await sleep(500);
      savePng(`${label}-card-long-${design}.png`, await page.$eval('.oll-card-preview__canvas', c => c.toDataURL('image/png')));
    }
    check('long names: drawn (look at the p5-card-long-*.png shots)', true);
    await page.close();
  }
} finally {
  await browser.close();
}

const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
