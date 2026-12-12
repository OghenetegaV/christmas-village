import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
const p = await b.newPage(); await p.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
await p.goto('http://localhost:5199/make.html', { waitUntil: 'domcontentloaded' }); await p.evaluate(() => document.fonts.ready); await new Promise(r => setTimeout(r, 1500));
const el = await p.$('.postcard figcaption'); await el.screenshot({ path: 'shots/e2e/stamp.png' }); await b.close();
