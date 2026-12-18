// Records a short film of a personalised village, frame by frame, for the maker landing page.
import puppeteer from 'puppeteer-core';
const MODE = process.argv[2] || 'desk';           // desk: 1920x1080 landscape, mob: 1080x1920 portrait
const [W, H, DPR] = MODE === 'mob' ? [360, 640, 3] : [1280, 720, 1.5], FPS = 24, OUT = `shots/film-${MODE}`;
import { mkdirSync } from 'fs'; mkdirSync(OUT, { recursive: true });
const SEGS = [[0.085, 0.13, 2.6], [0.30, 0.345, 2.8], [0.493, 0.528, 3.0], [0.59, 0.66, 3.0], [0.955, 0.99, 3.2]];
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
  args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); await p.setViewport({ width: W, height: H, deviceScaleFactor: DPR, isMobile: MODE === 'mob', hasTouch: MODE === 'mob' });
const w = ms => new Promise(r => setTimeout(r, ms));
await p.goto('http://localhost:5199/make.html', { waitUntil: 'domcontentloaded', timeout: 120000 });
await p.evaluate(() => {
  const ph = ['01', '02', '05', '10', '03', '07'].map(n => `/real/${n}.jpg`);
  localStorage.setItem('hollybrook-demo-villages', JSON.stringify({ 'film': { edit_token: 'x', data: { to: 'Mum', from: 'Ada', photos: ph,
    message: 'Thank you for every prayer this year. I love you.',
    shoutouts: [{}, {}, {}, { title: 'Our year, on the tree.', text: 'Look closely. Every ornament is a memory.' }, {}, { title: 'Remember these?', text: 'My favourite moments with you this year.' }, { title: 'Hold on tight, Mum!', text: '' }] } } }));
});
await p.goto('http://localhost:5199/v/film?shot', { waitUntil: 'networkidle0', timeout: 180000 });
await p.addStyleTag({ content: '#wishbar,#wishfab,#journey,#nav,#consent,#toast,#labels,#finale .ctas,#finale .tiny{display:none!important}' });
await w(9000);
let n = 0, s = 0;
for (const [a, z, secs] of SEGS) {
  let k = 0;
  const frames = Math.round(secs * FPS);
  await p.evaluate(a => window.__goto(a), a); await w(2500);
  for (let i = 0; i < frames; i++) {
    const t = i / (frames - 1), e = t * t * (3 - 2 * t) * 0.25 + t * 0.75;
    await p.evaluate(f => window.__goto(f), a + (z - a) * e);
    await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    await p.screenshot({ path: `${OUT}/s${s}_${String(k++).padStart(4, '0')}.jpg`, quality: 93 }); n++;
  }
  s++;
}
console.log('frames', n); await b.close();
