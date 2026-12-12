import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const pg = await b.newPage(); await pg.setViewport({ width: 1280, height: 760 });
const logs = []; pg.on('console', m => { const t = m.text(); if (t.startsWith('[ga]') || m.type() === 'error') logs.push(t + ' ' + (m.args().length > 2 ? '' : '')); }); pg.on('pageerror', e => logs.push('PAGEERROR ' + e.message));
await pg.goto('http://localhost:5199/?debug_ga', { waitUntil: 'networkidle0', timeout: 120000 });
await pg.waitForFunction(() => !document.querySelector('#enter').disabled, { timeout: 120000 });
await pg.click('#enter'); await new Promise(r => setTimeout(r, 9000)); console.log('loader:', await pg.$eval('#loader', e => e.className + ' ' + getComputedStyle(e).visibility + ' ' + getComputedStyle(e).opacity));
for (const q of [0.178, 0.415]) { await pg.evaluate(q => window.__goto(q), q); await new Promise(r => setTimeout(r, 1500)); }
await pg.type('#wishbar input[name=name]', 'Ada'); await pg.type('#wishbar input[name=wish]', 'Good health for my family');
await pg.click('#wishbar button'); await new Promise(r => setTimeout(r, 800));
await pg.click('#sound'); await pg.screenshot({ path: 'shots/glass.png' });
await pg.evaluate(() => window.__goto(1)); await new Promise(r => setTimeout(r, 2500));
console.log(logs.join('\n')); await b.close();
