// Renders card.html into print files: a 2-page PDF (front, back) at 89.6 x 58 mm
// and 600 dpi PNGs of each face, plus guide previews for checking the safe zone.
// Run from the repo root: node drafts/nfc-card/render.mjs
import puppeteer from 'puppeteer-core';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const dir = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(dir, 'print');
mkdirSync(out, { recursive: true });
const url = pathToFileURL(path.join(dir, 'card.html')).href;

const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const page = await browser.newPage();

async function load(href, scale) {
  await page.setViewport({ width: 400, height: 500, deviceScaleFactor: scale });
  await page.goto(href, { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);
}

// 600 dpi: 600 / 96 css px per inch = 6.25.
await load(url, 6.25);
for (const face of ['front', 'back']) {
  await (await page.$(`#${face}`)).screenshot({ path: path.join(out, `ooh-la-la-nfc-card-${face}-600dpi.png`) });
}
await page.pdf({ path: path.join(out, 'ooh-la-la-nfc-card-print.pdf'), width: '89.6mm', height: '58mm', printBackground: true, pageRanges: '1-2' });

await load(`${url}?guides`, 3);
for (const face of ['front', 'back']) {
  await (await page.$(`#${face}`)).screenshot({ path: path.join(out, `guides-${face}.png`) });
}

await browser.close();
console.log('Saved to', out);
