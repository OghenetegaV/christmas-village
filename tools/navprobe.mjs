import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); await p.setViewport({ width: 1366, height: 700 });
await p.goto('http://localhost:5199/', { waitUntil: 'domcontentloaded', timeout: 90000 });
await p.waitForFunction(() => document.querySelector('#loader').classList.contains('gone'), { timeout: 120000 });
await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.12)); await new Promise(r => setTimeout(r, 2500));
console.log(await p.evaluate(() => { const n = document.querySelector('#nav'), r = n.getBoundingClientRect(), cs = getComputedStyle(n);
  const e = document.elementFromPoint(600, 5); return { top: r.top, h: r.height, cssTop: cs.top, tr: cs.transform, at5: e && (e.id || e.className || e.tagName), scrollY, vv: visualViewport.offsetTop }; }));
await b.close();
