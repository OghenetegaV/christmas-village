import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
  args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
const w = ms => new Promise(r => setTimeout(r, ms));
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await p.goto('http://localhost:5199/', { waitUntil: 'domcontentloaded', timeout: 90000 });
await w(300); await p.screenshot({ path: 'shots/e2e/fab-loader.png' });
await p.waitForFunction(() => document.querySelector('#loader').classList.contains('gone'), { timeout: 120000 });
await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.22)); await w(3500);
await p.screenshot({ path: 'shots/e2e/fab-mob.png' });
await p.click('#wishfab'); await w(800); await p.screenshot({ path: 'shots/e2e/fab-open.png' });
await p.setViewport({ width: 1366, height: 700 }); await w(2500);
await p.screenshot({ path: 'shots/e2e/fab-desk.png' });
console.log('errors', errs); await b.close();
