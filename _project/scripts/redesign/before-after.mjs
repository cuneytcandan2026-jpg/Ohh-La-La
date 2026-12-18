// Before/after screenshots of the redesigned pages for the client.
//   node before-after.mjs <base-url> <set-name>
//   node before-after.mjs https://www.oohlalabrasserie.com before      (live site, before go-live)
//   node before-after.mjs https://www.oohlalabrasserie.com after       (live site, after go-live)
// Saves to _project/before-after/<set-name>/: for each page and width, the first screen
// ("-fold") and the full page. Cookie banner and coffee-card invitation are suppressed
// (consent stored as "denied", so no analytics load) so they don't cover the design.
import { createRequire } from 'module';
import fs from 'fs';
import { fileURLToPath } from 'url';
const require = createRequire('C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/package.json');
const puppeteer = require('puppeteer-core');
const sharp = require('C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/ohh-la-la-temp/node_modules/sharp');

const [, , BASE, SET, ONLY] = process.argv; // ONLY: optional page name, e.g. private-hire
if (!BASE || !SET) { console.error('usage: node before-after.mjs <base-url> <set-name>'); process.exit(1); }
const OUT = new URL(`../../before-after/${SET}/`, import.meta.url);
fs.mkdirSync(OUT, { recursive: true });

const PAGES = [['home', '/'], ['menu', '/menu'], ['gallery', '/gallery'], ['book', '/book'], ['private-hire', '/private-hire'], ['privacy', '/privacy']];
const SIZES = [['desktop', 1440, 900, false], ['mobile', 390, 844, true]];
const sleep = ms => new Promise(r => setTimeout(r, ms));

const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
for (const [name, path] of PAGES.filter(([n]) => !ONLY || n === ONLY)) {
  for (const [size, w, h, mobile] of SIZES) {
    const p = await browser.newPage();
    await p.setViewport({ width: w, height: h, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile });
    await p.evaluateOnNewDocument(() => {
      try { localStorage.setItem('cookie-consent', 'denied'); localStorage.setItem('oll-loyalty-prompt', 'screenshot'); } catch { /* ignore */ }
    });
    await p.goto(BASE + path, { waitUntil: 'networkidle2', timeout: 60000 });
    await p.evaluate(async () => { await document.fonts.ready; document.documentElement.style.scrollBehavior = 'auto'; });
    await sleep(1500);
    // First screen, exactly as a visitor lands on it
    await p.screenshot({ path: fileURLToPath(new URL(`${name}-${size}-fold.png`, OUT)) });
    // Scroll through so scroll-reveal sections and lazy images load, then capture the whole page
    await p.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += 400) { scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); }
      document.querySelectorAll('img[loading="lazy"]').forEach(i => { i.loading = 'eager'; });
      scrollTo(0, 0);
    });
    await sleep(1500);
    // Full page, stitched from real viewport shots taken while scrolling (Chrome's fullPage mode
    // repeats the page at the bottom and blanks scroll-driven sections on these sites).
    // Fixed/sticky bars are shown in the first screen only, so they don't repeat down the page.
    const H = await p.evaluate(() => document.documentElement.scrollHeight);
    const tiles = [];
    for (let y = 0; y < H; y += h) {
      const top = Math.min(y, H - h);
      await p.evaluate(t => scrollTo(0, t), top);
      await sleep(700);
      const shot = await p.screenshot();
      const part = Math.min(h, H - y);
      tiles.push({ input: await sharp(shot).extract({ left: 0, top: (y - top) * 2, width: w * 2, height: part * 2 }).toBuffer(), top: y * 2, left: 0 });
      if (y === 0) {
        await p.evaluate(() => document.querySelectorAll('body *').forEach(e => {
          const pos = getComputedStyle(e).position;
          if (pos === 'fixed' || pos === 'sticky') e.style.setProperty('visibility', 'hidden', 'important');
        }));
      }
    }
    await sharp({ create: { width: w * 2, height: H * 2, channels: 3, background: '#ffffff' } })
      .composite(tiles).png().toFile(fileURLToPath(new URL(`${name}-${size}-full.png`, OUT)));
    console.log('saved', name, size);
    await p.close();
  }
}
await browser.close();
