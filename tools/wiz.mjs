import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const w = ms => new Promise(r => setTimeout(r, ms)); const errs = [];
for (const [W, H, n, m] of [[1366, 768, 'desk', false], [390, 844, 'mob', true]]) {
  const p = await b.newPage(); p.on('pageerror', e => errs.push(n + ': ' + e.message));
  await p.setViewport({ width: W, height: H, deviceScaleFactor: m ? 2 : 1, isMobile: m, hasTouch: m });
  await p.goto('http://localhost:5199/make.html', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('hb-lead', JSON.stringify({ id: 'demo-test', name: 'Ada' })); });
  await p.goto('http://localhost:5199/make.html?edit', { waitUntil: 'domcontentloaded', timeout: 90000 }); await w(2500);
  if (await p.$eval('#editor', e => e.hidden)) { await p.click('[data-start]'); await w(800); }
  await p.screenshot({ path: `shots/e2e/wiz-${n}-1.png` });
  await p.click('.wcard[data-pos=now] .next'); await w(700); await p.screenshot({ path: `shots/e2e/wiz-${n}-shake.png` });
  await p.type('[data-f=to]', 'Mum'); await p.type('[data-f=from]', 'Ada');
  await p.click('.wcard[data-pos=now] .next'); await w(350); await p.screenshot({ path: `shots/e2e/wiz-${n}-mid.png` }); await w(350); await p.screenshot({ path: `shots/e2e/wiz-${n}-mid2.png` }); await w(800);
  await p.screenshot({ path: `shots/e2e/wiz-${n}-2.png` });
  await p.click('.wcard[data-pos=now] .next'); await w(1300);
  await p.click('.wcard[data-pos=now] .chip'); await w(300); await p.click('#shNext'); await w(500);
  await p.screenshot({ path: `shots/e2e/wiz-${n}-3.png` });
  await p.click('.wcard[data-pos=now] .next'); await w(1300); await p.click('.wcard[data-pos=now] .next'); await w(1300);
  await p.screenshot({ path: `shots/e2e/wiz-${n}-5.png` });
  console.log(n, await p.$eval('#stepsLeft', e => e.textContent));
  await p.click('#publish'); await p.waitForSelector('#share:not([hidden])', { timeout: 30000 }); await w(1200);
  await p.screenshot({ path: `shots/e2e/wiz-${n}-share.png` });
}
console.log('errors', errs); await b.close();
