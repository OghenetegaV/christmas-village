// Frame-by-frame village shots for the X launch video (1920x1080).
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'fs';
const FPS = 24, OUT = 'shots/launch/village';
const ALL = [ // name, from, to, seconds, hide the village's own headline
  ['arrive', 0.0, 0.10, 4.0, 1], ['tree', 0.30, 0.345, 3.5, 1], ['market', 0.493, 0.528, 3.5, 1],
  ['sled', 0.59, 0.66, 3.5, 1], ['finale', 0.955, 0.99, 6.5, 0],
];
const ONLY = process.argv.slice(2), SHOTS = ONLY.length ? ALL.filter(s => ONLY.includes(s[0])) : ALL;
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
  args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1.5 });
const w = ms => new Promise(r => setTimeout(r, ms));
await p.goto('http://localhost:5199/make.html', { waitUntil: 'domcontentloaded', timeout: 120000 });
await p.evaluate(() => {
  const ph = ['01', '02', '03', '04'].map(n => `/tmp-sis/${n}.jpg`);
  localStorage.setItem('hollybrook-demo-villages', JSON.stringify({ 'mum': { edit_token: 'x', data: { to: 'Mum', from: 'Ada', photos: ph,
    title: 'Merry Christmas\n& Happy New Year, Mum.', message: 'Thank you for carrying us through this year. Here\'s to 2027.' } } }));
});
await p.goto('http://localhost:5199/v/mum?shot', { waitUntil: 'networkidle0', timeout: 180000 });
await p.addStyleTag({ content: '#wishbar,#wishfab,#journey,#consent,#toast,#labels,#finale .tiny{display:none!important}' });
await w(9000);
for (const [name, a, z, secs, nohead] of SHOTS) {
  mkdirSync(`${OUT}/${name}`, { recursive: true });
  const hs = nohead ? await p.addStyleTag({ content: '#headlines{visibility:hidden!important}' }) : null;
  const frames = Math.round(secs * FPS);
  await p.evaluate(a => window.__goto(a), a); await w(2500);
  for (let i = 0; i < frames; i++) {
    const t = i / (frames - 1), e = t * t * (3 - 2 * t) * 0.25 + t * 0.75;
    await p.evaluate(f => window.__goto(f), a + (z - a) * e);
    await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    await p.screenshot({ path: `${OUT}/${name}/f${String(i).padStart(4, '0')}.jpg`, quality: 93 });
  }
  if (hs) await hs.evaluate(e => e.remove());
  console.log(name, frames);
}
console.log('errors', errs); await b.close();
