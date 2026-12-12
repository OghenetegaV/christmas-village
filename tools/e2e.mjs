// End-to-end test of the maker (demo mode): landing → gate → editor → publish → open the shared village.
import puppeteer from 'puppeteer-core';
import { resolve } from 'path';
const base = 'http://localhost:5199', out = 'shots/e2e/';
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--window-size=1440,900'] });
const page = await browser.newPage(); await page.setViewport({ width: 1440, height: 900 });
const logs = []; page.on('console', m => logs.push(m.type() + ': ' + m.text())); page.on('pageerror', e => logs.push('PAGEERROR: ' + e.message));
const wait = ms => new Promise(r => setTimeout(r, ms));
await page.goto(base + '/make.html?utm_source=test', { waitUntil: 'networkidle0', timeout: 120000 });
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'networkidle0' });
await page.screenshot({ path: out + '1-landing.png' });
await page.click('#addr button[type=submit]'); await wait(400);
await page.screenshot({ path: out + '2-gate.png' });
await page.type('#gateForm [name=name]', 'Ada'); await page.type('#gateForm [name=email]', 'ada@example.com');
await page.click('#gateForm [name=consent]'); await page.click('#gateForm button[type=submit]');
await page.waitForSelector('#editor:not([hidden])', { timeout: 10000 });
await page.type('[data-f=to]', 'Mum');
await page.click('.shout[data-i="0"] .chip[data-idea="Shout-out"]');
await page.type('.shout[data-i="3"] [data-s=title]', 'Our year in photos');
await page.type('.shout[data-i="3"] [data-s=text]', 'Look closely at the ornaments, Mum.');
const input = await page.$('#files');
await input.uploadFile(...['01', '02', '05', '10'].map(n => resolve(`public/real/${n}-m.jpg`)));
await page.type('[data-f=message]', 'Thank you for every prayer this year. I love you.');
await wait(25000);           // let the preview iframe load the 3D village
await page.click('.shout[data-i="3"] [data-s=title]'); await wait(6000);
await page.screenshot({ path: out + '3-editor.png' });
const state = await page.evaluate(() => ({ lead: localStorage.getItem('hb-lead'), photos: JSON.parse(localStorage.getItem('hb-draft')).photos.length, saved: document.querySelector('#saved').textContent }));
console.log('STATE', JSON.stringify(state));
await page.click('#publish');
await page.waitForSelector('#share:not([hidden])', { timeout: 20000 });
await page.screenshot({ path: out + '4-share.png' });
const link = await page.$eval('#shareLink', e => e.value); console.log('LINK', link);
const v = await browser.newPage(); await v.setViewport({ width: 1440, height: 900 });
v.on('pageerror', e => logs.push('V-PAGEERROR: ' + e.message));
v.on('console', m => m.type() === 'error' && logs.push('V-ERR: ' + m.text()));
await v.goto(link + '?shot', { waitUntil: 'networkidle0', timeout: 120000 }); await wait(9000);
for (const [n, f] of [['5-v-arrive', 0.10], ['6-v-tree', 0.333], ['7-v-market', 0.493], ['8-v-finale', 0.985]]) {
  await v.evaluate(f => window.__goto(f), f); await wait(5000); await v.screenshot({ path: out + n + '.png' });
}
console.log(logs.filter(l => !/GPU stall|swiftshader|WebGL|GroupMarker/i.test(l)).slice(0, 25).join('\n'));
await browser.close();
