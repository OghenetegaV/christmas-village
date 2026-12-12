import puppeteer from 'puppeteer-core';
const fr = process.argv.slice(2).map(Number);
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); await p.setViewport({ width: 1280, height: 720 });
const errs = []; p.on('pageerror', e => errs.push(e.message));
const w = ms => new Promise(r => setTimeout(r, ms));
await p.goto('http://localhost:5199/?shot', { waitUntil: 'networkidle0', timeout: 180000 }); await w(9000);
for (const f of fr) { await p.evaluate(f => window.__goto(f), f); await w(3500); await p.screenshot({ path: `shots/e2e/sled-${f}.png` }); }
console.log('errors', errs); await b.close();
