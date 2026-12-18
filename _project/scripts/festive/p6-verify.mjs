// FESTIVE 2026 Phase 6, Step 3: full verification on the built site.
//
//   node p6-verify.mjs <base url> <label> <part> [baseline url]
//   parts:
//     states    every state at 1440 and 390 (Christmas, New Year, the morning of 1 Jan, after
//               the end), home and /menu; after the end no festive chunk or photo is fetched
//     chips     the chip's words on 23, 24, 25, 26, 29 and 31 Dec and on 1 Jan
//     calm      reduced motion, Save-Data and 2G in both acts: no canvas, no pill, nothing
//               looping; the hat, chip, cracker and card are still there
//     keyboard  New Year act: tab order and focus rings, the pill, the card dialog (focus moves
//               in, stays in, comes back), the cracker's joke in its live region, and the
//               accessibility tree (decorations hidden, the chip read as plain text)
//     touch     390 with touch: a swipe over the photo and over the controls scrolls the page
//               and launches no firework, in both acts
//     cpu       glitter on: frames and main-thread time in view, scrolled away, in a hidden tab
//     afterend  1 Jan 14:00:05 against the pre-theme build (baseline url), full page, six
//               routes, at 360, 390, 768 and 1440: changed pixels per page
// Screenshots go to shots/<label>-<step>-<width>.png, diffs to shots/<label>-diff-*.png
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const require = createRequire('C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/package.json');
const puppeteer = require('puppeteer-core');
const sharp = require('C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/ohh-la-la-temp/node_modules/sharp');
const here = path.dirname(fileURLToPath(import.meta.url));
const [base, label, part, baseline] = process.argv.slice(2);
if (!base || !label || !part) {
  console.error('usage: node p6-verify.mjs <base url> <label> <states|chips|calm|keyboard|touch|cpu|afterend> [baseline url]');
  process.exit(1);
}
const out = path.join(here, 'shots');
fs.mkdirSync(out, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));

const XMAS = '2026-12-10T12:00:00Z';
const NY = '2026-12-29T12:00:00Z';
const JAN1 = '2027-01-01T10:00:00Z';
const AFTER = '2027-01-01T14:00:05Z';
const FESTIVE_CHUNK = /\/assets\/(FestiveLayer|HeroLayer|SleepsChip|NewYearChip|ECard|newYear)-[\w-]+\.js/;
const FESTIVE_PHOTO = /festive|xmas|christmas/i;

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

async function open(w, iso, { calm, saveData, effectiveType, url = base, route = '/', raf } = {}) {
  const mobile = w < 800;
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: mobile ? 844 : 900, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile });
  if (calm) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  if (iso) await page.evaluateOnNewDocument(fakeClock, Date.parse(iso));
  if (saveData || effectiveType) {
    await page.evaluateOnNewDocument((sd, et) => {
      Object.defineProperty(navigator, 'connection', { configurable: true, get: () => ({ saveData: sd, effectiveType: et, addEventListener() {}, removeEventListener() {} }) });
    }, !!saveData, effectiveType || '4g');
  }
  if (raf) {
    await page.evaluateOnNewDocument(() => {
      const r = window.requestAnimationFrame.bind(window);
      window.__raf = 0;
      window.requestAnimationFrame = cb => r(t => { window.__raf++; cb(t); });
    });
  }
  await page.evaluateOnNewDocument(() => {
    try {
      if (!sessionStorage.getItem('p6v-init')) { localStorage.clear(); sessionStorage.setItem('p6v-init', '1'); }
      localStorage.setItem('cookie-consent', 'denied');
      localStorage.setItem('oll-join-prompt-dismissed', '1');
      localStorage.setItem('oll-loyalty-prompt', 'audit');
    } catch { /* ignore */ }
  });
  const errors = [];
  const requests = [];
  page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  page.on('console', m => { if (m.type() === 'error') { const t = m.text(); if (!/404|DevTools/.test(t)) errors.push(t.slice(0, 160)); } });
  page.on('request', r => requests.push(r.url().replace(/^https?:\/\/[^/]+/, '')));
  await page.goto(url + route, { waitUntil: 'networkidle0', timeout: 60000 });
  return { page, mobile, errors, requests };
}

const read = page => page.evaluate(() => {
  const pill = document.querySelector('.oll-fx-pill');
  return {
    html: [...document.documentElement.classList].filter(c => /oll-fx|festive/.test(c)).sort().join(' '),
    hat: document.querySelector('.fx-hat--party') ? 'party' : document.querySelector('.fx-hat') ? 'santa' : null,
    chip: document.querySelector('[data-festive-chip]')?.textContent?.trim() ?? null,
    pill: pill?.dataset.mode ?? null,
    pillText: pill?.textContent?.trim() ?? null,
    canvas: !!document.querySelector('.oll-fx-slot canvas'),
    card: !!document.querySelector('.oll-fx-btn--card'),
    cracker: !!document.querySelector('.oll-fx-btn--cracker'),
    wrap: !!document.querySelector('.fx-book'),
    caption: document.querySelector('#hero figcaption')?.textContent ?? null,
    src: document.querySelector('#hero img')?.currentSrc.replace(location.origin, '') ?? null,
    looping: document.getAnimations().filter(a => a.playState === 'running' && a.effect?.getTiming().iterations === Infinity).length,
  };
});

const waitLayer = page => page.waitForFunction(() => document.documentElement.classList.contains('oll-fx-festive'), { timeout: 15000 }).then(() => true, () => false);
const shot = (page, step, w, clip) => page.screenshot({ path: path.join(out, `${label}-${step}-${w}.png`), ...(clip ? { clip } : {}) });

try {
  if (part === 'states') {
    for (const [name, iso] of [['xmas', XMAS], ['ny', NY], ['jan1', JAN1], ['after', AFTER]]) {
      for (const w of [1440, 390]) {
        const { page, mobile, errors, requests } = await open(w, iso);
        if (name !== 'after') {
          await waitLayer(page);
          await page.waitForSelector('.oll-fx-pill', { timeout: 15000 }).catch(() => {});
        }
        await sleep(name === 'jan1' ? 900 : 2500);
        const s = await read(page);
        console.log(`${name} @${w}`, JSON.stringify(s));
        await shot(page, `${name}-home`, w);
        if (name === 'jan1') { await sleep(5000); await shot(page, `${name}-home-later`, w); }
        if (name === 'xmas') check(`xmas @${w}: Santa hat, sleeps chip, Christmas pill`, s.hat === 'santa' && s.chip === '15 sleeps to Christmas' && s.pillText === '✨Add a little Christmas sparkle', `${s.hat} / ${s.chip} / ${s.pillText}`);
        if (name === 'ny') check(`ny @${w}: party hat, countdown, New Year pill`, s.hat === 'party' && /^2027 in 2d 1[12]h \d\dm$/.test(s.chip ?? '') && s.pillText === '✨Add a little sparkle', `${s.hat} / ${s.chip} / ${s.pillText}`);
        if (name === 'jan1') check(`jan1 @${w}: party hat, "Happy New Year 2027"`, s.hat === 'party' && s.chip === 'Happy New Year 2027', `${s.hat} / ${s.chip}`);
        if (name === 'after') {
          const festive = requests.filter(u => FESTIVE_CHUNK.test(u) || FESTIVE_PHOTO.test(u));
          // the chip's slot stays in the HTML by design (prerendered), empty and display: none
          const slot = await page.evaluate(() => { const c = document.querySelector('[data-festive-chip]'); return c ? `${getComputedStyle(c).display}:${c.childElementCount}` : 'none'; });
          check(`after @${w}: no festive class, hat, wrap or canvas; chip slot empty and hidden`, !s.html && !s.hat && !s.chip && slot === 'none:0' && !s.wrap && !s.canvas, `${JSON.stringify(s)} slot ${slot}`);
          check(`after @${w}: the mural and its caption`, /brand-assets\/hero/.test(s.src ?? '') && s.caption === 'The mural in our dining room', `${s.src} / ${s.caption}`);
          check(`after @${w}: no festive chunk or photo fetched`, festive.length === 0, festive.join(', '));
        }
        // the header on another page
        await page.goto(base + '/menu', { waitUntil: 'networkidle0', timeout: 60000 });
        if (name !== 'after') await waitLayer(page);
        await sleep(1500);
        await shot(page, `${name}-menu`, w, { x: 0, y: 0, width: w, height: mobile ? 140 : 160 });
        const m = await read(page);
        if (name === 'after') check(`after @${w}: /menu plain`, !m.html && !m.hat && !m.wrap, JSON.stringify({ html: m.html, hat: m.hat, wrap: m.wrap }));
        else check(`${name} @${w}: /menu hat and wrap, no pill`, !!m.hat && m.wrap && m.pill === null, JSON.stringify({ hat: m.hat, wrap: m.wrap, pill: m.pill }));
        check(`${name} @${w}: no page errors`, errors.length === 0, errors.join(' / '));
        await page.close();
      }
    }
  }

  if (part === 'chips') {
    const cases = [
      ['2026-12-23T12:00:00Z', '2 sleeps to Christmas'],
      ['2026-12-24T12:00:00Z', 'Christmas Eve · 1 sleep to go'],
      ['2026-12-25T12:00:00Z', 'Merry Christmas!'],
      ['2026-12-26T12:00:00Z', 'Merry Christmas from Hertford Road'],
      ['2026-12-27T00:00:20Z', '2027 in 4d 23h 59m'],
      ['2026-12-29T11:59:30Z', '2027 in 2d 12h 00m'],
      ['2026-12-31T21:59:30Z', '2027 in 2h 00m'],
      ['2026-12-31T23:29:30Z', '2027 in 30m'],
      ['2026-12-31T23:59:15Z', '2027 in under a minute'],
      ['2027-01-01T12:00:00Z', 'Happy New Year 2027'],
    ];
    for (const w of [390, 1440]) {
      for (const [iso, want] of cases) {
        if (w === 1440 && !/12-24|12-29|01-01/.test(iso)) continue;
        const { page, errors } = await open(w, iso);
        await page.waitForSelector('[data-festive-chip] p', { timeout: 15000 }).catch(() => {});
        await sleep(1200);
        const s = await read(page);
        const box = await page.evaluate(() => {
          const r = document.querySelector('[data-festive-chip]')?.getBoundingClientRect();
          return r && { x: r.x, y: r.y, width: r.width, height: r.height, shown: r.height > 0 };
        });
        check(`@${w} ${iso.slice(0, 16)} "${want}"`, s.chip === want && box?.shown, `${s.chip} / ${box ? `${Math.round(box.width)}×${Math.round(box.height)}` : 'no box'}`);
        if (box?.shown) await shot(page, `chip-${iso.slice(5, 16).replace(/:/g, '')}`, w, { x: 0, y: Math.max(0, box.y - 70), width: w, height: Math.min(260, 844 - Math.max(0, box.y - 70)) });
        if (errors.length) check(`@${w} ${iso} no page errors`, false, errors.join(' / '));
        await page.close();
      }
    }
  }

  if (part === 'calm') {
    const modes = [
      ['reduced motion', { calm: true }],
      ['Save-Data', { saveData: true }],
      ['2G', { effectiveType: '2g' }],
    ];
    for (const [actName, iso] of [['Christmas', XMAS], ['New Year', NY]]) {
      for (const [modeName, opts] of modes) {
        for (const w of [1440, 390]) {
          const { page, mobile, errors } = await open(w, iso, opts);
          await waitLayer(page);
          await page.waitForSelector('.oll-fx-btn--cracker', { timeout: 15000 }).catch(() => {});
          await sleep(2500);
          const s = await read(page);
          check(`${actName}, ${modeName} @${w}: calm class, hat, chip, cracker, card; no canvas, pill or loop`,
            /oll-fx-calm/.test(s.html) && !!s.hat && !!s.chip && s.cracker && s.card && !s.canvas && s.pill === null && s.looping === 0,
            JSON.stringify({ html: s.html, hat: s.hat, chip: s.chip, canvas: s.canvas, pill: s.pill, looping: s.looping }));
          if (w === 390 || modeName === 'Save-Data') await shot(page, `calm-${actName === 'Christmas' ? 'xmas' : 'ny'}-${modeName.replace(/\W+/g, '').toLowerCase()}`, w);
          // the cracker still opens, and tapping the photo does nothing
          const btn = await page.$('.oll-fx-btn--cracker');
          if (mobile) await btn.tap(); else await btn.click();
          await sleep(900);
          const joke = await page.evaluate(() => document.querySelector('.oll-cracker-card__joke')?.textContent?.trim() ?? '');
          check(`${actName}, ${modeName} @${w}: the cracker still works`, joke.length > 10, joke.slice(0, 60));
          await page.keyboard.press('Escape');
          check(`${actName}, ${modeName} @${w}: no page errors`, errors.length === 0, errors.join(' / '));
          await page.close();
        }
      }
    }
  }

  if (part === 'keyboard') {
    for (const w of [1440, 390]) {
      const { page, errors } = await open(w, NY);
      await waitLayer(page);
      await page.waitForSelector('.oll-fx-pill', { timeout: 15000 }).catch(() => {});
      await sleep(1500);
      // Tab through the top of the page
      await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
      const order = [];
      for (let i = 0; i < 30; i++) {
        await page.keyboard.press('Tab');
        const f = await page.evaluate(() => {
          const el = document.activeElement;
          if (!el || el === document.body) return null;
          const cs = getComputedStyle(el);
          const after = getComputedStyle(el, '::after');
          const ring = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none' ||
            (after.outlineStyle !== 'none' && parseFloat(after.outlineWidth) > 0) || after.boxShadow !== 'none';
          const name = (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);
          return { name, cls: el.className?.toString?.().split(' ')[0] ?? '', cracker: el.classList.contains('oll-fx-btn--cracker'), inHero: !!el.closest('#hero'), ring, visible: el.getBoundingClientRect().height > 0 };
        });
        if (!f) continue;
        order.push(f);
        if (f.cracker || order.length > 25) break;
      }
      console.log(`@${w} tab order:`, order.map(f => `${f.name}${f.ring ? '' : ' [NO RING]'}`).join(' → '));
      const fest = order.filter(f => /oll-fx-/.test(f.cls));
      // first visit: the card button only arrives with the first sparkle
      check(`@${w} first visit: Tab reaches the pill, then the cracker`, fest.map(f => f.name).join(' → ') === '✨Add a little sparkle → Pull a cracker', fest.map(f => f.name).join(' → '));
      check(`@${w} every stop shows a focus ring`, order.every(f => f.ring), order.filter(f => !f.ring).map(f => f.name).join(', '));
      check(`@${w} no hidden element takes focus`, order.every(f => f.visible), order.filter(f => !f.visible).map(f => f.name).join(', '));

      // The pill by keyboard: Enter sparkles and focus stays on the pill
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await page.focus('.oll-fx-pill');
      await page.keyboard.press('Enter');
      const t0 = Date.now();
      const waited = await page.waitForFunction(() => document.querySelector('.oll-fx-pill')?.dataset.mode === 'snow', { timeout: 25000, polling: 250 }).then(() => 'ok', e => String(e).slice(0, 80));
      const p = await page.evaluate(() => ({ mode: document.querySelector('.oll-fx-pill')?.dataset.mode, focused: document.activeElement?.classList.contains('oll-fx-pill'), logo: document.querySelector('.fx-logo')?.dataset.snow }));
      check(`@${w} Enter on the pill sparkles, focus stays on it`, p.mode === 'snow' && p.focused, `${JSON.stringify(p)} after ${((Date.now() - t0) / 1000).toFixed(1)}s, ${waited}`);
      // after the sparkle: pill → card → cracker
      const seq = [];
      for (let i = 0; i < 2; i++) {
        await page.keyboard.press('Tab');
        seq.push(await page.evaluate(() => (document.activeElement?.textContent || '').trim()));
      }
      await page.focus('.oll-fx-pill');
      // DOM order pill, cracker, card; from 640px the card sits on its own line below
      check(`@${w} after the sparkle: Tab goes pill → cracker → card`, seq.join(' → ') === 'Pull a cracker → 💌Send a New Year card', seq.join(' → '));
      await page.keyboard.press('Space');
      await sleep(600);
      const g = await page.evaluate(() => ({ text: document.querySelector('.oll-fx-pill')?.textContent?.trim(), focused: document.activeElement?.classList.contains('oll-fx-pill') }));
      check(`@${w} Space: "Stop the glitter", focus kept`, g.text === 'Stop the glitter' && g.focused, JSON.stringify(g));
      await page.keyboard.press('Enter');
      await sleep(600);

      // The card dialog
      await page.focus('.oll-fx-btn--card');
      await page.keyboard.press('Enter');
      await page.waitForSelector('.oll-card-dialog [role="dialog"]', { timeout: 10000 }).catch(() => {});
      await sleep(900);
      const inDialog = () => page.evaluate(() => !!document.activeElement?.closest('.oll-card-dialog [role="dialog"]'));
      const d0 = await page.evaluate(() => {
        const dlg = document.querySelector('.oll-card-dialog [role="dialog"]');
        const lab = dlg && (dlg.getAttribute('aria-labelledby') ? document.getElementById(dlg.getAttribute('aria-labelledby'))?.textContent : dlg.getAttribute('aria-label'));
        return { name: lab, modal: dlg?.getAttribute('aria-modal'), focus: (document.activeElement?.getAttribute('aria-label') || document.activeElement?.tagName) };
      });
      check(`@${w} card dialog: named "Send a New Year card", modal, focus inside`, d0.name === 'Send a New Year card' && d0.modal === 'true' && await inDialog(), JSON.stringify(d0));
      let trapped = true;
      for (let i = 0; i < 20; i++) { await page.keyboard.press('Tab'); if (!(await inDialog())) { trapped = false; break; } }
      for (let i = 0; i < 6 && trapped; i++) { await page.keyboard.down('Shift'); await page.keyboard.press('Tab'); await page.keyboard.up('Shift'); if (!(await inDialog())) trapped = false; }
      check(`@${w} card dialog keeps focus (Tab and Shift+Tab)`, trapped);
      await page.keyboard.press('Escape');
      await sleep(600);
      const back = await page.evaluate(() => ({ open: !!document.querySelector('.oll-card-dialog [role="dialog"]'), focus: document.activeElement?.classList.contains('oll-fx-btn--card') }));
      check(`@${w} Escape closes it, focus back on the card button`, !back.open && back.focus, JSON.stringify(back));

      // The cracker: the joke lands in a polite live region
      await page.focus('.oll-fx-btn--cracker');
      await page.keyboard.press('Enter');
      await sleep(1300);
      const c = await page.evaluate(() => {
        const live = [...document.querySelectorAll('#hero [aria-live]')].map(n => ({ live: n.getAttribute('aria-live'), text: n.textContent.trim().slice(0, 80) }));
        return { live, focus: (document.activeElement?.className?.toString() || '').split(' ')[0] };
      });
      check(`@${w} cracker joke announced politely`, c.live.some(l => l.live === 'polite' && l.text.length > 10), JSON.stringify(c));
      await page.keyboard.press('Escape');
      await sleep(600);
      const cb = await page.evaluate(() => (document.activeElement?.className?.toString() || '').split(' ')[0]);
      check(`@${w} after the cracker, focus is on a hero control`, /oll-fx-/.test(cb), cb);

      // Screen reader view: the accessibility tree
      const tree = await page.accessibility.snapshot({ interestingOnly: true });
      const nodes = [];
      (function walk(n) { if (!n) return; nodes.push({ role: n.role, name: (n.name || '').slice(0, 60) }); (n.children || []).forEach(walk); })(tree);
      const unnamedGraphics = nodes.filter(n => /^(img|image|graphics-symbol|graphics-document)$/.test(n.role) && !n.name);
      // inline spans give separate text runs; a screen reader reads the paragraph's runs in order
      const runs = nodes.map(n => (n.role === 'StaticText' ? n.name : '|')).join('');
      const chipText = /2027 in 2d 1[12]h \d\dm/.test(runs);
      const buttons = nodes.filter(n => n.role === 'button').map(n => n.name);
      check(`@${w} tree: no unnamed graphics (hat, garland, wrap, canvas hidden)`, unnamedGraphics.length === 0, JSON.stringify(unnamedGraphics.slice(0, 5)));
      check(`@${w} tree: the chip is read as its words`, chipText, (runs.match(/[^|]*2027[^|]*/) || [''])[0]);
      check(`@${w} tree: festive buttons named in words`, buttons.includes('Let it glitter') && buttons.includes('Send a New Year card') && buttons.some(b => /cracker/i.test(b)), buttons.filter(b => /sparkle|glitter|card|cracker|firework/i.test(b)).join(' | '));
      const liveChip = await page.evaluate(() => !!document.querySelector('[data-festive-chip]')?.closest('[aria-live]') || !!document.querySelector('[data-festive-chip] [aria-live]'));
      check(`@${w} the chip is not a live region (the countdown won't chatter)`, !liveChip);
      check(`@${w} no page errors`, errors.length === 0, errors.join(' / '));
      await page.close();
    }
  }

  if (part === 'touch') {
    for (const [actName, iso] of [['Christmas', XMAS], ['New Year', NY]]) {
      const { page, errors } = await open(390, iso);
      await waitLayer(page);
      await page.waitForSelector('.oll-fx-pill', { timeout: 15000 }).catch(() => {});
      await sleep(1000);
      await (await page.$('.oll-fx-pill')).tap();
      await sleep(1500);
      await page.evaluate(() => { window.__clicks = 0; document.querySelector('#hero figure')?.addEventListener('click', () => window.__clicks++, true); });
      const cdp = await page.target().createCDPSession();
      for (const [where, sel] of [['photo', '#hero figure'], ['controls', '.oll-fx-controls']]) {
        await page.evaluate(() => window.scrollTo(0, 0));
        await sleep(500);
        const box = await (await page.$(sel)).boundingBox();
        const x = Math.round(box.x + box.width / 2), y = Math.round(Math.min(box.y + box.height / 2, 700));
        // a finger moving up 420px (Input.synthesizeScrollGesture doesn't scroll in headless
        // Chrome, even on the plain site, so the touch events are sent one by one)
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        for (let i = 1; i <= 12; i++) {
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - i * 35 }] });
          await sleep(16);
        }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await sleep(1200);
        const r = await page.evaluate(() => ({ y: Math.round(window.scrollY), clicks: window.__clicks, pill: document.querySelector('.oll-fx-pill')?.dataset.mode, cracker: !!document.querySelector('.oll-cracker-card') }));
        check(`${actName} @390: a swipe on the ${where} scrolls the page, presses nothing`, r.y > 250 && r.clicks === 0 && !r.cracker, JSON.stringify(r));
      }
      check(`${actName} @390: no page errors`, errors.length === 0, errors.join(' / '));
      await page.close();
    }
  }

  if (part === 'cpu') {
    for (const w of [1440, 390]) {
      const { page, mobile, errors } = await open(w, NY, { raf: true });
      await waitLayer(page);
      await page.waitForSelector('.oll-fx-pill', { timeout: 15000 }).catch(() => {});
      await sleep(1000);
      const press = async () => { const el = await page.$('.oll-fx-pill'); if (mobile) await el.tap(); else await el.click(); };
      await press();
      await page.waitForFunction(() => document.querySelector('.oll-fx-pill')?.dataset.mode === 'snow', { timeout: 15000 }).catch(() => {});
      await press(); // "Let it glitter": runs until stopped
      await sleep(3000);
      const cdp = await page.target().createCDPSession();
      await cdp.send('Performance.enable');
      const measure = async () => {
        const m0 = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
        const r0 = await page.evaluate(() => window.__raf);
        await sleep(3000);
        const m1 = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
        const r1 = await page.evaluate(() => window.__raf);
        return { frames: r1 - r0, taskMs: Math.round((m1.TaskDuration - m0.TaskDuration) * 1000), scriptMs: Math.round((m1.ScriptDuration - m0.ScriptDuration) * 1000) };
      };
      const onScreen = await measure();
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await sleep(1200);
      const away = await measure();
      await page.evaluate(() => window.scrollTo(0, 0));
      await sleep(1200);
      const back = await measure();
      await page.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
        Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await sleep(800);
      const hidden = await measure();
      console.log(`@${w}`, JSON.stringify({ onScreen, away, back, hidden }));
      check(`@${w} glitter on screen: animating`, onScreen.frames > 60, `${onScreen.frames} frames / 3s, ${onScreen.taskMs}ms main thread`);
      check(`@${w} scrolled away: idle`, away.frames <= 3 && away.taskMs < 60, `${away.frames} frames, ${away.taskMs}ms main thread`);
      check(`@${w} back in view: wakes up`, back.frames > 60, `${back.frames} frames`);
      check(`@${w} hidden tab: idle`, hidden.frames <= 3 && hidden.taskMs < 60, `${hidden.frames} frames, ${hidden.taskMs}ms main thread`);
      check(`@${w} no page errors`, errors.length === 0, errors.join(' / '));
      await page.close();
    }
  }

  if (part === 'afterend') {
    if (!baseline) { console.error('afterend needs the baseline url'); process.exit(1); }
    const routes = process.env.ROUTES ? process.env.ROUTES.split(',') : ['/', '/menu', '/gallery', '/private-hire', '/book', '/privacy'];
    const widths = process.env.WIDTHS ? process.env.WIDTHS.split(',').map(Number) : [360, 390, 768, 1440];
    // undo: put back the fractional phone hero height (the permanent Phase 1 fix rounds it),
    // to show that the rounding is the only difference on phones
    const UNDO = '@media (max-width: 639px) { [data-hero-figure] { height: min(62vw, 24rem) !important; } }';
    async function full(origin, route, w, file, undo = false) {
      const p = await browser.newPage();
      // AT=<ISO> moves the clock, e.g. into the season to test a build with the theme removed
      await p.evaluateOnNewDocument(fakeClock, Date.parse(process.env.AT || AFTER));
      await p.evaluateOnNewDocument(() => { try { localStorage.setItem('cookie-consent', 'denied'); localStorage.setItem('oll-loyalty-prompt', 'diff'); localStorage.setItem('oll-join-prompt-dismissed', '1'); } catch { /* ignore */ } });
      await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
      await p.setViewport({ width: w, height: 900, deviceScaleFactor: 1, isMobile: w < 800, hasTouch: w < 800 });
      const reqs = [];
      p.on('request', r => reqs.push(r.url().replace(/^https?:\/\/[^/]+/, '')));
      await p.goto(origin + route, { waitUntil: 'networkidle0', timeout: 60000 });
      await p.evaluate(async () => {
        await document.fonts.ready;
        document.querySelectorAll('[data-reveal]').forEach(e => e.classList.add('revealed'));
        const s = document.createElement('style');
        s.textContent = '*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}';
        document.head.appendChild(s);
      });
      if (undo) await p.addStyleTag({ content: UNDO });
      await p.evaluate(async () => {
        document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; });
        for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); }
        scrollTo(0, 0);
        await Promise.all([...document.images].map(i => (i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))));
        await Promise.all([...document.images].map(i => i.decode().catch(() => {})));
      });
      await sleep(1200);
      await p.screenshot({ path: file, fullPage: true });
      await p.close();
      return reqs;
    }
    async function compare(fa, fb, maskFile) {
      const [a, b] = await Promise.all([fa, fb].map(f => sharp(f).raw().ensureAlpha().toBuffer({ resolveWithObject: true })));
      let detail;
      let diff = 0;
      if (a.info.width !== b.info.width || a.info.height !== b.info.height) {
        detail = `size differs ${a.info.width}×${a.info.height} vs ${b.info.width}×${b.info.height}`;
        diff = -1;
      } else {
        let minY = Infinity, maxY = -1, minX = Infinity, maxX = -1;
        const mask = Buffer.alloc(a.info.width * a.info.height * 4);
        for (let i = 0; i < a.data.length; i += 4) {
          const d = Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]);
          if (d > 24) {
            diff++;
            const px = i / 4, y = Math.floor(px / a.info.width), x = px % a.info.width;
            minY = Math.min(minY, y); maxY = Math.max(maxY, y); minX = Math.min(minX, x); maxX = Math.max(maxX, x);
            mask[i] = 255; mask[i + 3] = 255;
          }
        }
        detail = diff ? `${diff} px, box x${minX}-${maxX} y${minY}-${maxY}` : 'identical';
        if (diff) await sharp(fb).composite([{ input: mask, raw: { width: a.info.width, height: a.info.height, channels: 4 } }]).toFile(maskFile);
      }
      return { diff, detail };
    }
    for (const route of routes) {
      for (const w of widths) {
        const slug = route === '/' ? 'home' : route.slice(1);
        const fa = path.join(out, `${label}-diff-${slug}-${w}-before.png`);
        const fb = path.join(out, `${label}-diff-${slug}-${w}-after.png`);
        await full(baseline, route, w, fa);
        const reqs = await full(base, route, w, fb);
        const festive = reqs.filter(u => FESTIVE_CHUNK.test(u) || FESTIVE_PHOTO.test(u));
        let { diff, detail } = await compare(fa, fb, path.join(out, `${label}-diff-${slug}-${w}-mask.png`));
        if (diff && w < 640) {
          const fu = path.join(out, `${label}-diff-${slug}-${w}-undo.png`);
          await full(base, route, w, fu, true);
          const u = await compare(fa, fu, path.join(out, `${label}-diff-${slug}-${w}-undo-mask.png`));
          detail += ` | with the phone hero height unrounded: ${u.detail}`;
          if (u.diff === 0) { fs.unlinkSync(fu); diff = 0; detail += ' (only the rounding differs)'; }
        }
        if (diff === 0) { fs.unlinkSync(fa); fs.unlinkSync(fb); }
        console.log(`${route} @${w}: ${detail}${festive.length ? `  FESTIVE REQUESTS: ${festive.join(', ')}` : ''}`);
        results.push({ name: `${route} @${w}`, ok: diff === 0 && festive.length === 0, detail });
      }
    }
  }
} finally {
  await browser.close();
}
const failed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
