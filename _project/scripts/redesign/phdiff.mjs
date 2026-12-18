// Pixel-diff a page between two origins at several widths. Usage: node phdiff.mjs <baseOrigin> <newOrigin> [path] [label]
import { createRequire } from 'module';
const require = createRequire('C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/package.json');
const puppeteer = require('puppeteer-core');
const sharp = require('C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/ohh-la-la-temp/node_modules/sharp');
import fs from 'fs';
const [, , A, B, route = '/private-hire', label = 'ph'] = process.argv;
const dir = (await import('url')).fileURLToPath(new URL('./diff/', import.meta.url));
fs.mkdirSync(dir, { recursive: true });
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
async function shot(origin, w, file) {
  const p = await browser.newPage();
  await p.evaluateOnNewDocument(() => { try { localStorage.setItem('cookie-consent', 'denied'); localStorage.setItem('oll-loyalty-prompt', 'diff'); } catch {} });
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await p.setViewport({ width: w, height: 900, deviceScaleFactor: 1, isMobile: w < 800, hasTouch: w < 800 });
  await p.goto(origin + route, { waitUntil: 'networkidle0', timeout: 60000 });
  await p.evaluate(async () => { await document.fonts.ready; document.querySelectorAll('[data-reveal]').forEach(e => e.classList.add('revealed'));
    const s = document.createElement('style'); s.textContent = '*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}'; document.head.appendChild(s); });
  await p.evaluate(async () => { document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } scrollTo(0, 0); await Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))); });
  await new Promise(r => setTimeout(r, 1200));
  await p.screenshot({ path: file, fullPage: true });
  await p.close();
}
let total = 0;
for (const w of [360, 390, 768, 1440]) {
  const fa = `${dir}${label}-${w}-A.png`, fb = `${dir}${label}-${w}-B.png`;
  await shot(A, w, fa); await shot(B, w, fb);
  const [a, b] = await Promise.all([fa, fb].map(f => sharp(f).raw().ensureAlpha().toBuffer({ resolveWithObject: true })));
  if (a.info.width !== b.info.width || a.info.height !== b.info.height) { console.log(w, 'SIZE DIFFERS', a.info.width + 'x' + a.info.height, 'vs', b.info.width + 'x' + b.info.height); total++; continue; }
  let diff = 0; let minY = Infinity, maxY = -1;
  for (let i = 0; i < a.data.length; i += 4) {
    if (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]) > 24) { diff++; const y = Math.floor(i / 4 / a.info.width); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  }
  console.log(w, `${a.info.width}x${a.info.height}`, 'changed px:', diff, diff ? `rows ${minY}-${maxY}` : '');
  total += diff;
}
await browser.close();
console.log(total ? 'DIFFERENCES FOUND' : 'IDENTICAL');
