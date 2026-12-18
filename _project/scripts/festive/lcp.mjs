// FESTIVE 2026: phone LCP sampler. Loads the page N times at 390px @3x, CPU 4x, 8 Mbps, cache off,
// and prints each hero LCP entry as startTime:size. A run with two entries (e.g. 1000:94300,2900:94380)
// means the browser counted a later repaint of the hero as the LCP: a regression.
//   node lcp.mjs <url> [runs=6] [ISO clock]
//   node lcp.mjs http://127.0.0.1:3030/ 8 2026-12-10T10:00:00Z
import { createRequire } from 'module';
const require = createRequire('C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/package.json');
const puppeteer = require('puppeteer-core');
const [url, n = '6', iso] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const out = [];
for (let i = 0; i < +n; i++) {
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
  if (iso) await p.evaluateOnNewDocument((t) => { const o = t - Date.now(); const R = Date; class F extends R { constructor(...a) { a.length ? super(...a) : super(R.now() + o) } static now() { return R.now() + o } } window.Date = F; }, Date.parse(iso));
  const c = await p.target().createCDPSession();
  await c.send('Network.enable'); await c.send('Network.setCacheDisabled', { cacheDisabled: true });
  await c.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: 8e6 / 8, uploadThroughput: 2e6 / 8 });
  await c.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.evaluateOnNewDocument(() => { window.__l = []; new PerformanceObserver(l => { for (const e of l.getEntries()) if (/hero/.test(e.url)) window.__l.push(Math.round(e.startTime) + ':' + e.size); }).observe({ type: 'largest-contentful-paint', buffered: true }); });
  await p.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
  await new Promise(r => setTimeout(r, 1500));
  out.push((await p.evaluate(() => window.__l)).join(','));
  await p.close();
}
console.log(url, iso || '', out.join('  |  '));
await b.close();
