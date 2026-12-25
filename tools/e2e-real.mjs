// End-to-end against the real database: gate → editor (photos + voice file) → publish → open the link in a fresh browser.
import puppeteer from 'puppeteer-core';
import { resolve } from 'path';
import { mkdirSync } from 'fs';
const base = process.argv[2] || 'http://localhost:5199', out = 'shots/e2e-real/'; mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
  args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const page = await browser.newPage(); await page.setViewport({ width: 1440, height: 900 });
const logs = []; page.on('pageerror', e => logs.push('PAGEERROR: ' + e.message)); page.on('console', m => m.type() === 'error' && logs.push('ERR: ' + m.text()));
const wait = ms => new Promise(r => setTimeout(r, ms));
await page.goto(base + '/make.html?utm_source=e2e-test', { waitUntil: 'networkidle2', timeout: 120000 });
await page.evaluate(() => localStorage.clear()); await page.reload({ waitUntil: 'networkidle2' });
await page.click('[data-start]'); await wait(500);
await page.type('#gateForm [name=name]', 'Test'); await page.type('#gateForm [name=email]', 'hollybrook-test@example.com');
const c = await page.$('#gateForm [name=consent]'); if (c) await page.evaluate(e => { if (!e.checked) e.click(); }, c);
await page.click('#gateForm button[type=submit]');
await page.waitForSelector('#editor:not([hidden])', { timeout: 20000 });
await page.type('[data-f=to]', 'Mum'); await page.type('[data-f=from]', 'Tester');
await (await page.$('#files')).uploadFile(...['01', '02', '03', '04'].map(n => resolve(`public/tmp-sis/${n}.jpg`)));
await wait(8000);
await (await page.$('#voiceFile')).uploadFile(resolve('public/tmp-sis/vn.m4a'));
await wait(8000);
await page.evaluate(() => { const t = document.querySelector('[data-f=title]'); t.value = 'Merry Christmas & Happy New Year, Mum.'; t.dispatchEvent(new Event('input', { bubbles: true }));
  const m = document.querySelector('[data-f=message]'); m.value = 'E2E test village.'; m.dispatchEvent(new Event('input', { bubbles: true })); });
const draft = await page.evaluate(() => JSON.parse(localStorage.getItem('hb-draft') || '{}'));
console.log('DRAFT photos', (draft.photos || []).map(p => p.slice(0, 70)), 'voice', (draft.voice || '').slice(0, 70));
await page.evaluate(() => document.querySelector('#publish').click());
await page.waitForSelector('#share:not([hidden])', { timeout: 30000 });
const link = await page.$eval('#shareLink', e => e.value); console.log('LINK', link);
await page.screenshot({ path: out + '1-share.png' });
// the recipient: a separate browser profile with nothing saved
const ctx = await browser.createBrowserContext(); const v = await ctx.newPage(); await v.setViewport({ width: 1280, height: 720 });
v.on('pageerror', e => logs.push('V-PAGEERROR: ' + e.message));
await v.goto(link + (link.includes('?') ? '&' : '?') + 'shot', { waitUntil: 'networkidle2', timeout: 120000 }); await wait(9000);
const got = await v.evaluate(() => ({ title: document.title, notFound: document.querySelector('#loader h1')?.textContent, finale: document.querySelector('#finale h2')?.textContent, voice: !!document.querySelector('#voiceBtn') }));
console.log('RECIPIENT', JSON.stringify(got));
await v.evaluate(() => window.__goto(0.333)); await wait(5000); await v.screenshot({ path: out + '2-tree.png' });
await v.evaluate(() => window.__goto(0.985)); await wait(5000); await v.screenshot({ path: out + '3-finale.png' });
console.log(logs.slice(0, 20).join('\n')); await browser.close();
