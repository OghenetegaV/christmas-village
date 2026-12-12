import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); await p.setViewport({ width: 1440, height: 900 });
const w = ms => new Promise(r => setTimeout(r, ms));
await p.goto('http://localhost:5199/make.html', { waitUntil: 'domcontentloaded' }); await p.evaluate(() => document.fonts.ready); await w(1500);
await p.screenshot({ path: 'shots/e2e/land2.png' });
await p.goto('http://localhost:5199/?shot', { waitUntil: 'networkidle0', timeout: 120000 }); await w(9000);
await p.evaluate(() => window.__goto(0.333)); await w(5000); await p.screenshot({ path: 'shots/e2e/head2.png' });
await b.close();
