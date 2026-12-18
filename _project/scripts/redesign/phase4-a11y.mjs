// Phase 4 accessibility sweep over the redesigned pages at 360/390/768/1440:
// - accessible names (buttons, links, form fields, images), duplicate ids, headings, landmarks
// - text contrast against the composited background (text over photos is listed separately)
// - horizontal overflow, text under 12px, touch targets under 44px on phones (inline links in
//   sentences are exempt under WCAG 2.5.8)
// - keyboard pass (390 + 1440): visible focus indicator, focus not hidden under sticky bars,
//   no focus on invisible elements, Tab order reaches the end of the page
//   node phase4-a11y.mjs http://127.0.0.1:3020            (details → shots/p4-a11y.json)
//   FAKE_NOW=2026-12-29T10:00:00Z node phase4-a11y.mjs …   runs with the page clock set to that moment
import { createRequire } from 'module';
const require = createRequire('C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/package.json');
const puppeteer = require('puppeteer-core');
import fs from 'fs';

const [, , BASE = 'http://127.0.0.1:3020', ONLY] = process.argv;
const PAGES = ['/', '/menu', '/gallery', '/private-hire', '/book', '/booking/manage', '/privacy', '/nope'].filter(p => !ONLY || p === ONLY);
const WIDTHS = [360, 390, 768, 1440];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const report = {};
let problems = 0;

async function open(route, W, firstVisit = false) {
  const p = await browser.newPage();
  await p.setViewport({ width: W, height: W < 800 ? 844 : 900, isMobile: W < 800, hasTouch: W < 800 });
  if (process.env.FAKE_NOW) {
    await p.evaluateOnNewDocument(target => {
      const offset = target - Date.now();
      const RealDate = Date;
      class FakeDate extends RealDate {
        constructor(...args) { if (args.length === 0) super(RealDate.now() + offset); else super(...args); }
        static now() { return RealDate.now() + offset; }
      }
      window.Date = FakeDate;
    }, Date.parse(process.env.FAKE_NOW));
  }
  await p.evaluateOnNewDocument(first => { try { if (first) localStorage.clear(); else { localStorage.setItem('cookie-consent', 'denied'); localStorage.setItem('oll-loyalty-prompt', 'audit'); } } catch {} }, firstVisit);
  await p.setRequestInterception(true);
  p.on('request', r => (/script\.google|web3forms|googletagmanager|google-analytics/.test(r.url()) ? r.abort() : r.continue()));
  p.errors = [];
  p.on('pageerror', e => p.errors.push(String(e).slice(0, 160)));
  await p.goto(BASE + route, { waitUntil: 'networkidle2', timeout: 45000 });
  await p.evaluate(async () => { await document.fonts.ready; document.documentElement.style.scrollBehavior = 'auto'; });
  // Reveal everything that animates in on scroll so it is measured in its final state
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise(r => setTimeout(r, 30)); } scrollTo(0, 0); document.querySelectorAll('[data-reveal]').forEach(e => e.classList.add('revealed')); const st = document.createElement('style'); st.textContent = '*,*::before,*::after{transition:none!important;animation:none!important} [data-reveal]{opacity:1!important;transform:none!important}'; document.head.appendChild(st); });
  await sleep(700);
  return p;
}

const staticChecks = (W) => {
  const vis = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && !el.closest('[aria-hidden="true"],[inert]'); };
  const name = el => {
    if (el.getAttribute('aria-label')) return el.getAttribute('aria-label').trim();
    const lb = el.getAttribute('aria-labelledby'); if (lb) return lb.split(/\s+/).map(id => document.getElementById(id)?.textContent || '').join(' ').trim();
    if (el.labels && el.labels.length) return [...el.labels].map(l => l.textContent).join(' ').trim();
    if (el.tagName === 'IMG') return (el.getAttribute('alt') ?? '').trim();
    const t = [...el.querySelectorAll('*')].reduce((s, c) => s + (c.tagName === 'IMG' ? ' ' + (c.alt || '') : ''), el.innerText || el.textContent || '');
    return (t + ' ' + (el.title || '') + ' ' + (el.placeholder || '')).trim();
  };
  const desc = el => `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''} "${(el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 40)}"`;
  const out = { unnamed: [], noAlt: [], dupIds: [], headings: [], landmarks: {}, lang: document.documentElement.lang, overflowX: document.documentElement.scrollWidth > innerWidth + 1, tiny: [], small: [], contrast: [], overImage: 0 };

  for (const el of document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,[role=button],[role=tab],[role=radio],[role=checkbox],[role=switch]')) {
    if (el.closest('[aria-hidden="true"]')) continue;
    if (!vis(el) && !el.matches('.sr-only,.sr-only *') && el.tagName !== 'INPUT') continue;
    if (!name(el)) out.unnamed.push(desc(el));
  }
  for (const img of document.querySelectorAll('img')) if (!img.hasAttribute('alt') && !img.closest('[aria-hidden="true"]')) out.noAlt.push(img.src.split('/').pop());
  const ids = {}; for (const el of document.querySelectorAll('[id]')) ids[el.id] = (ids[el.id] || 0) + 1;
  out.dupIds = Object.entries(ids).filter(([, n]) => n > 1).map(([id]) => id);
  const hs = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(h => vis(h) || h.closest('.sr-only'));
  out.headings = hs.map(h => +h.tagName[1]);
  out.h1 = out.headings.filter(l => l === 1).length;
  out.headingSkips = hs.filter((h, i) => i > 0 && +h.tagName[1] > out.headings[i - 1] + 1).map(h => `h${out.headings[hs.indexOf(h) - 1]}→${h.tagName.toLowerCase()} "${h.textContent.trim().slice(0, 30)}"`);
  out.landmarks = { main: document.querySelectorAll('main').length, nav: document.querySelectorAll('nav').length, header: document.querySelectorAll('header').length, footer: document.querySelectorAll('footer').length };

  // Targets: phones only. Inline links inside running text are exempt (WCAG 2.5.8 "inline").
  if (W < 800) {
    for (const el of document.querySelectorAll('a[href],button,input:not([type=hidden]),select,[role=button],[role=tab]')) {
      if (!vis(el) || el.closest('[aria-hidden="true"]')) continue;
      const r = el.getBoundingClientRect();
      if (r.width >= 44 && r.height >= 44) continue;
      const p = el.parentElement; const inline = el.tagName === 'A' && getComputedStyle(el).display === 'inline' && p && (p.innerText || '').trim().length > (el.innerText || '').trim().length + 15;
      if (inline) continue;
      // Radio/checkbox inputs wrapped by a big enough label are fine
      const lab = el.closest('label'); if (lab) { const lr = lab.getBoundingClientRect(); if (lr.width >= 44 && lr.height >= 44) continue; }
      out.small.push(`${desc(el)} ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
  }

  // Contrast
  const parse = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [r, g, b, a]; };
  const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const blend = (top, bot) => { const a = top[3]; return [top[0] * a + bot[0] * (1 - a), top[1] * a + bot[1] * (1 - a), top[2] * a + bot[2] * (1 - a), 1]; };
  const bgOf = el => {
    const layers = []; let complex = false;
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.backgroundImage !== 'none' && !/^radial-gradient|^linear-gradient\(.*transparent/.test(s.backgroundImage) && e !== document.body) complex = true;
      const c = parse(s.backgroundColor); if (c && c[3] > 0) { layers.push(c); if (c[3] >= 1) break; }
    }
    let bg = [255, 255, 255, 1]; for (let i = layers.length - 1; i >= 0; i--) bg = blend(layers[i], bg);
    return { bg, complex };
  };
  const seen = new Set();
  for (const el of document.querySelectorAll('body *')) {
    if (!vis(el) || el.closest('svg,[aria-hidden="true"]') || el.matches('.sr-only') ) continue;
    const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (!own) continue;
    const s = getComputedStyle(el);
    const fs = parseFloat(s.fontSize);
    if (fs < 12 && !el.closest('.ph-root,[data-legacy]')) out.tiny.push(`${desc(el)} ${fs}px`);
    let col = parse(s.color); if (!col) continue;
    const opacity = (() => { let o = 1; for (let e = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o; })();
    const r = el.getBoundingClientRect();
    // Something painted underneath that isn't an ancestor (photo, video)?
    const cx = Math.min(innerWidth - 1, Math.max(0, r.left + Math.min(r.width / 2, 20))), cy = r.top + r.height / 2;
    let overImage = false;
    if (cy >= 0 && cy < innerHeight) overImage = document.elementsFromPoint(cx, cy).some(x => /^(IMG|VIDEO|PICTURE|CANVAS)$/.test(x.tagName) && !el.contains(x));
    const { bg, complex } = bgOf(el);
    col = blend([col[0], col[1], col[2], col[3] * opacity], bg);
    const L1 = lum(col), L2 = lum(bg); const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const large = fs >= 24 || (fs >= 18.66 && +s.fontWeight >= 700);
    const need = large ? 3 : 4.5;
    if (overImage || complex) { out.overImage++; continue; }
    if (ratio < need) {
      const key = `${s.color}|${bg.map(Math.round).join(',')}|${fs}`; if (seen.has(key)) continue; seen.add(key);
      out.contrast.push(`${ratio.toFixed(2)} (needs ${need}) ${desc(el)} color ${s.color} on rgb(${bg.slice(0, 3).map(Math.round).join(',')}) ${fs}px`);
    }
  }
  return out;
};

async function keyboard(p, W, back = false) {
  await p.evaluate(b => { scrollTo(0, b ? document.body.scrollHeight : 0); document.activeElement?.blur(); }, back);
  if (!back) await p.mouse.click(2, 2).catch(() => {});
  const seq = []; const issues = [];
  for (let i = 0; i < (back ? 60 : 220); i++) {
    if (back) { await p.keyboard.down('Shift'); await p.keyboard.press('Tab'); await p.keyboard.up('Shift'); } else await p.keyboard.press('Tab');
    await sleep(+process.env.TABWAIT || 60);
    const r = await p.evaluate(() => {
      const el = document.activeElement; if (!el || el === document.body) return { end: true };
      const label = (el.getAttribute('aria-label') || el.innerText || el.value || el.id || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 40);
      const rect = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      const snap = e => { const c = getComputedStyle(e); return [c.outlineStyle, c.outlineWidth, c.outlineColor, c.boxShadow, c.backgroundColor, c.borderColor, c.color, c.textDecorationLine].join('|'); };
      const target = el; const par = el.parentElement;
      const fA = snap(target), pA = par ? snap(par) : '';
      const hasRing = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none';
      // Compare with the unfocused look
      let fB = fA, pB = pA; if (!el.matches('input[type=date],input[type=time],input[type=datetime-local]')) { target.blur(); fB = snap(target); pB = par ? snap(par) : ''; target.focus({ preventScroll: true }); }
      const visible = rect.width > 1 && rect.height > 1 && s.visibility !== 'hidden' && +s.opacity > 0;
      let obscured = false; let by = '';
      if (visible) {
        const x = Math.min(innerWidth - 1, Math.max(0, rect.left + rect.width / 2)), y = rect.top + rect.height / 2;
        if (y < 0 || y > innerHeight) { obscured = true; by = 'offscreen'; }
        else { const hit = document.elementFromPoint(x, y); if (hit && !el.contains(hit) && !hit.contains(el) && !(el.labels && [...el.labels].some(l => l.contains(hit)))) { obscured = true; by = (hit.closest('header,[class*=fixed],[class*=sticky]') || hit).tagName + '.' + String(hit.className).slice(0, 40); } }
      }
      return { label, tag: el.tagName.toLowerCase(), indicator: hasRing || fA !== fB || pA !== pB, visible, obscured, by, top: Math.round(rect.top + scrollY) };
    });
    if (r.end) { seq.push('<end>'); break; }
    const key = `${r.tag}:${r.label}:${r.top}`;
    if (seq.length > 4 && seq.slice(0, 3).join() === [...seq.slice(-2), key].join()) { seq.push('<cycle>'); break; }
    seq.push(key);
    if (!r.visible) issues.push(`invisible focus: ${r.tag} "${r.label}"`);
    else if (!r.indicator) issues.push(`no focus indicator: ${r.tag} "${r.label}"`);
    if (r.visible && r.obscured) issues.push(`obscured (${r.by}): ${r.tag} "${r.label}"`);
  }
  return { count: seq.length, ended: seq.at(-1), issues: [...new Set(issues)], order: seq };
}

for (const route of PAGES) {
  report[route] = {};
  for (const W of WIDTHS) {
    const p = await open(route, W);
    const s = await p.evaluate(staticChecks, W);
    s.errors = p.errors;
    if ([390, 1440].includes(W)) { s.keyboard = await keyboard(p, W); const kb = await keyboard(p, W, true); s.keyboard.issues.push(...kb.issues.filter(x => x.startsWith('obscured')).map(x => 'shift-tab ' + x)); }
    report[route][W] = s;
    const bad = [
      s.unnamed.length && `unnamed ${s.unnamed.length}`, s.noAlt.length && `noAlt ${s.noAlt.length}`, s.dupIds.length && `dupIds ${s.dupIds.join(',')}`,
      s.h1 !== 1 && `h1×${s.h1}`, s.headingSkips.length && `skips ${s.headingSkips.length}`, !s.landmarks.main && 'no main', s.lang !== 'en-GB' && s.lang !== 'en' && `lang ${s.lang}`,
      s.overflowX && 'H-OVERFLOW', s.tiny.length && `tiny ${s.tiny.length}`, s.small.length && `small ${s.small.length}`, s.contrast.length && `contrast ${s.contrast.length}`,
      s.keyboard?.issues.length && `kbd ${s.keyboard.issues.length}`, s.keyboard && s.keyboard.ended !== '<end>' && `kbd-ended ${s.keyboard.ended}`, s.errors.length && `errors ${s.errors.length}`,
    ].filter(Boolean);
    problems += bad.length;
    console.log(`${route.padEnd(16)} ${String(W).padEnd(5)} ${bad.length ? bad.join(' · ') : 'ok'}${s.keyboard ? `  (tab stops ${s.keyboard.count})` : ''}  [over-image text ${s.overImage}]`);
    await p.close();
  }
}

// First visit: cookie banner + join prompt keyboard reachability on the home page
{
  // Banner reachability from a fresh load, on its own page: keyboard() clicks in the header
  // first, which moves the sequential focus start past the banner.
  const p0 = await open('/', 390, true);
  const firstStops = [];
  for (let i = 0; i < 2; i++) { await p0.keyboard.press('Tab'); firstStops.push(await p0.evaluate(() => document.activeElement?.innerText?.trim() || '')); }
  const bannerFirst = firstStops.some(x => /Accept|Reject/i.test(x));
  await p0.close();
  const p = await open('/', 390, true);
  const s = await p.evaluate(staticChecks, 390);
  const k = await keyboard(p, 390);
  report['/ first-visit'] = { 390: { ...s, keyboard: k, firstStops } };
  console.log(`/ first-visit     390   banner reachable early in Tab order: ${bannerFirst}; contrast ${s.contrast.length}; kbd issues ${k.issues.length}`);
  await p.close();
}

fs.writeFileSync(new URL('./shots/p4-a11y.json', import.meta.url), JSON.stringify(report, null, 1));
await browser.close();
console.log(problems ? `\n${problems} flagged (see shots/p4-a11y.json)` : '\nall clean');
