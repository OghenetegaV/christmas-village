import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); await p.setViewport({ width: 1280, height: 800 });
await p.goto('http://localhost:5199/make.html', { waitUntil: 'domcontentloaded', timeout: 120000 });
await p.evaluate(() => {
  const ph = ['01', '02', '05', '10', '03', '07'].map(n => `/real/${n}-m.jpg`);
  localStorage.setItem('hollybrook-demo-villages', JSON.stringify({ 'frame-test': { edit_token: 'x', data: { to: 'Mum', from: 'Ada', photos: ph, shoutouts: [] } } }));
});
await p.goto('http://localhost:5199/v/frame-test?shot', { waitUntil: 'networkidle0', timeout: 120000 });
await new Promise(r => setTimeout(r, 9000));
await p.evaluate(() => window.__goto(0.493)); await new Promise(r => setTimeout(r, 6000));
await p.screenshot({ path: 'shots/e2e/after-market.png' });
for (const [n,f] of [['tree',0.333],['arrive',0.10],['lake',0.71]]) { await p.evaluate(f => window.__goto(f), f); await new Promise(r => setTimeout(r, 5000)); await p.screenshot({ path: 'shots/e2e/after-'+n+'.png' }); }
await b.close();
