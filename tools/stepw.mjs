import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
const p = await b.newPage(); await p.setViewport({ width: 1366, height: 400 });
await p.goto('http://localhost:5199/make.html', { waitUntil: 'domcontentloaded' });
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('hb-lead', JSON.stringify({ id: 'x', name: 'A' })); localStorage.setItem('hb-draft', JSON.stringify({ to: 'Tonia', from: 'Tega', title: '', message: '', photos: [], shoutouts: Array.from({ length: 10 }, () => ({})) })); });
for (const lw of [340, 460, 620, 700]) {
  await p.evaluate(v => localStorage.setItem('hb-split', v), lw);
  await p.goto('http://localhost:5199/make.html?edit', { waitUntil: 'domcontentloaded' }); await new Promise(r => setTimeout(r, 1500));
  await p.click('[data-jump="2"]'); await new Promise(r => setTimeout(r, 1500));
  const over = await p.$eval('#stepper', e => e.scrollWidth > e.clientWidth + 1);
  console.log(lw, 'overflow:', over);
  await p.screenshot({ path: `shots/e2e/step-${lw}.png`, clip: { x: 0, y: 0, width: lw + 20, height: 160 } });
}
await b.close();
