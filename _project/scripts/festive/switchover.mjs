// FESTIVE 2026: a tab left open over a changeover follows the schedule.
//   node switchover.mjs <base url> <ISO start> <seconds to wait>
//   node switchover.mjs http://127.0.0.1:3020 2027-01-01T13:59:50Z 13   (switch-off)
//   node switchover.mjs http://127.0.0.1:3020 2026-12-26T23:59:55Z 8    (Christmas → New Year)
import { createRequire } from 'module';

const require = createRequire('C:/Users/cuney/OneDrive/Desktop/Claude/2. CLIENT/Ohh La la/package.json');
const puppeteer = require('puppeteer-core');
const [base, iso, wait = '13'] = process.argv.slice(2);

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
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await page.evaluateOnNewDocument(fakeClock, Date.parse(iso));
  await page.goto(base + '/', { waitUntil: 'networkidle0', timeout: 60000 });
  const read = () => page.evaluate(() => {
    const img = document.querySelector('#hero img');
    return {
      clock: new Date().toISOString().slice(0, 19),
      htmlClass: document.documentElement.classList.contains('oll-festive-hero'),
      src: img?.currentSrc.replace(location.origin, ''),
      caption: document.querySelector('#hero figcaption')?.textContent,
    };
  });
  console.log('at load  ', JSON.stringify(await read()));
  await new Promise(r => setTimeout(r, +wait * 1000));
  console.log('later    ', JSON.stringify(await read()));
} finally {
  await browser.close();
}
