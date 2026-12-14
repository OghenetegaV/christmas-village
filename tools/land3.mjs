import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
const w = ms => new Promise(r => setTimeout(r, ms));
for (const [W, H, n] of [[1366, 650, 'desk'], [390, 844, 'mob']]) {
  await p.setViewport({ width: W, height: H, deviceScaleFactor: n === 'mob' ? 2 : 1 });
  await p.goto('http://localhost:5199/make.html', { waitUntil: 'domcontentloaded', timeout: 90000 }); await p.evaluate(() => localStorage.clear());
  await p.reload({ waitUntil: 'domcontentloaded', timeout: 90000 }); await p.evaluate(() => document.fonts.ready); await w(2500);
  console.log(n, 'video playing:', await p.$eval('#film', v => !v.paused && v.currentTime > 0));
  await p.screenshot({ path: `shots/e2e/land3-${n}.png`, fullPage: true });
}
await p.click('[data-start]'); await w(500); await p.screenshot({ path: 'shots/e2e/land3-gate.png' });
console.log('errors', errs); await b.close();
