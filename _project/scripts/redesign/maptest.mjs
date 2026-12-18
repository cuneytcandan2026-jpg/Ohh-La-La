import { createRequire } from 'module';
const require = createRequire('C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/package.json');
const puppeteer = require('puppeteer-core');
const out = (await import('url')).fileURLToPath(new URL('./shots/', import.meta.url)); (await import('fs')).mkdirSync(out, { recursive: true });
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
async function run(label, w, prep, act) {
  const p = await b.newPage();
  await p.setViewport({ width: w, height: w < 800 ? 844 : 900, isMobile: w < 800, hasTouch: w < 800 });
  await p.evaluateOnNewDocument(prep);
  await p.goto('http://127.0.0.1:3020/', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 1500));
  const iframeBefore = await p.$$eval('#visit iframe', f => f.length);
  if (act) await act(p);
  const box = await p.evaluateHandle(() => { document.documentElement.style.scrollBehavior = 'auto'; const el = document.querySelector('#visit [class*="aspect-[4/3]"]'); el.scrollIntoView({ block: 'center', behavior: 'instant' }); return el; });
  await new Promise(r => setTimeout(r, 6000));
  console.log(label, w, { iframeBefore, iframeAfter: await p.$$eval('#visit iframe', f => f.length) });
  await box.asElement().screenshot({ path: out + 'map-' + label + '-' + w + '.png' });
  await p.close();
}
await run('undecided', 390, () => localStorage.setItem('oll-loyalty-prompt', 'x'));
await run('accept-click', 390, () => localStorage.setItem('oll-loyalty-prompt', 'x'), p => p.click('#cc-accept'));
await run('denied', 1440, () => { localStorage.setItem('oll-loyalty-prompt', 'x'); localStorage.setItem('cookie-consent', 'denied'); });
await run('granted', 1440, () => { localStorage.setItem('oll-loyalty-prompt', 'x'); localStorage.setItem('cookie-consent', 'granted'); });
await b.close();
