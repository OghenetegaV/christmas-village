import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
const wait = ms => new Promise(r => setTimeout(r, ms));
for (const [w, h, n] of [[1440, 900, 'desk'], [390, 844, 'mob']]) {
  await p.setViewport({ width: w, height: h, deviceScaleFactor: n === 'mob' ? 2 : 1 });
  await p.goto('http://localhost:5199/make.html', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.evaluate(() => localStorage.clear()); await p.reload({ waitUntil: 'domcontentloaded' });
  await p.evaluate(() => document.fonts.ready); await wait(1500);
  await p.type('#landTo', 'Mum'); await wait(300);
  await p.screenshot({ path: `shots/e2e/land-${n}.png`, fullPage: n === 'mob' });
}
await p.setViewport({ width: 1440, height: 900 });
await p.goto('http://localhost:5199/make.html', { waitUntil: 'domcontentloaded' }); await wait(1200);
await p.type('#landTo', 'Mum'); await p.click('#addr button[type=submit]'); await wait(500);
await p.screenshot({ path: 'shots/e2e/land-gate.png' });
// the brand village: no intro, straight in
await p.goto('http://localhost:5199/', { waitUntil: 'domcontentloaded', timeout: 120000 }); await wait(1500);
await p.screenshot({ path: 'shots/e2e/intro-loading.png' });
await p.waitForFunction(() => document.querySelector('#loader').classList.contains('gone'), { timeout: 240000 }); await wait(2500);
await p.screenshot({ path: 'shots/e2e/intro-after.png' });
console.log('errors:', errs);
await b.close();
