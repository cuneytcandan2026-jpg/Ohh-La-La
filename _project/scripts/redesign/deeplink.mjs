import { createRequire } from 'module';
const require = createRequire('C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/package.json');
const puppeteer = require('puppeteer-core');
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const out = (await import('url')).fileURLToPath(new URL('./shots/', import.meta.url)); (await import('fs')).mkdirSync(out, { recursive: true });
for (const [path, w, name] of [['/menu#brunch', 390, 'menu-brunch'], ['/menu#cocktails', 1440, 'menu-cocktails'], ['/gallery', 390, 'gallery'], ['/#visit', 390, 'home-visit'], ['/loyalty', 390, 'loyalty']]) {
  const p = await b.newPage();
  await p.evaluateOnNewDocument(() => { localStorage.setItem('cookie-consent', 'denied'); localStorage.setItem('oll-loyalty-prompt', 'x'); });
  await p.setViewport({ width: w, height: w < 800 ? 844 : 900, isMobile: w < 800, hasTouch: w < 800 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:3020' + path, { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 1500));
  const info = await p.evaluate(() => ({ y: Math.round(scrollY), h1: document.querySelector('h1')?.textContent?.slice(0, 40), header: !!document.querySelector('header'), hs: document.documentElement.scrollWidth > innerWidth }));
  await p.screenshot({ path: out + name + '.png' });
  console.log(path, w, JSON.stringify(info), errs);
  await p.close();
}
await b.close();
