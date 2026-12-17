import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const w = ms => new Promise(r => setTimeout(r, ms)); const errs = [];
for (const [W, H, n, m] of [[1366, 700, 'desk', false], [390, 844, 'mob', true]]) {
  const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.setViewport({ width: W, height: H, deviceScaleFactor: 2, isMobile: m, hasTouch: m });
  await p.goto('http://localhost:5199/', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForFunction(() => document.querySelector('#loader').classList.contains('gone'), { timeout: 120000 });
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.12)); await w(3000);
  await p.screenshot({ path: `shots/e2e/nav-${n}.png` });
  console.log(n, await p.$eval('#hireTop', a => a.href));
}
console.log('errors', errs); await b.close();
