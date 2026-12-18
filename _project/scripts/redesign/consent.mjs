import { createRequire } from 'module';
const require = createRequire('C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/package.json');
const puppeteer = require('puppeteer-core');
const base = process.argv[2];
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
async function run(label, prep, act) {
  const p = await browser.newPage();
  await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  const reqs = [];
  await p.setRequestInterception(true);
  p.on('request', r => { const u = r.url(); if (/googletagmanager|google-analytics|maps\.google|google\.com\/maps/.test(u)) { reqs.push(u.replace(/\?.*/, '')); return r.respond({ status: 204, body: '' }); } r.continue(); });
  if (prep) await p.evaluateOnNewDocument(prep);
  await p.goto(base + '/', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 2500));
  const before = [...reqs];
  const state = await p.evaluate(() => ({ banner: !document.getElementById('cookie-consent').hidden, hscroll: document.documentElement.scrollWidth > innerWidth, iframes: document.querySelectorAll('iframe').length }));
  let after = null;
  if (act) { await act(p); await new Promise(r => setTimeout(r, 2500)); after = reqs.slice(before.length); }
  console.log(label, JSON.stringify({ state, before, after }));
  await p.close();
}
await run('first-visit', null, async p => p.click('#cc-accept'));
await run('denied', () => localStorage.setItem('cookie-consent', 'denied'), async p => { await p.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.includes('Show the map')).click()); });
await run('granted', () => localStorage.setItem('cookie-consent', 'granted'));
await browser.close();
