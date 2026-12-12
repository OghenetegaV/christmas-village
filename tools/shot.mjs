// usage: node tools/shot.mjs <url> <out.png> [w] [h] [waitMs] [scrollFraction...]
import puppeteer from 'puppeteer-core';
const [url, out, w = 1440, h = 900, wait = 4000, ...fr] = process.argv.slice(2);
const browser = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: 'new',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--window-size=' + w + ',' + h],
});
const page = await browser.newPage();
await page.setViewport({ width: +w, height: +h });
const logs = [];
page.on('console', m => logs.push(m.type() + ': ' + m.text()));
page.on('pageerror', e => logs.push('PAGEERROR: ' + e.message));
await page.goto(url, { waitUntil: 'networkidle0', timeout: 120000 });
await new Promise(r => setTimeout(r, +wait));
const fracs = fr.length ? fr : [null];
let i = 0;
for (const f of fracs) {
  if (f !== null) {
    await page.evaluate(f => window.__goto ? window.__goto(+f) : window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * f), f);
    await new Promise(r => setTimeout(r, 2500));
  }
  const name = fracs.length > 1 ? out.replace('.png', `-${String(i).padStart(2, '0')}.png`) : out;
  await page.screenshot({ path: name }); i++;
}
console.log(logs.filter(l => !l.includes('GPU stall')).slice(0, 30).join('\n'));
await browser.close();
