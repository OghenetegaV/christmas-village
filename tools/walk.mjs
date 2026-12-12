import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage(); await p.setViewport({ width: 1280, height: 720 });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
const w = ms => new Promise(r => setTimeout(r, ms));
await p.goto('http://localhost:5199/make.html', { waitUntil: 'domcontentloaded', timeout: 120000 });
await p.evaluate(() => {
  // a 3-second tone as a stand-in voice note (WAV data URL)
  const sr = 8000, n = sr * 3, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const ws = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  ws(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); ws(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); ws(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.sin(i / sr * 2 * Math.PI * 330) * 6000, true);
  let bin = ''; new Uint8Array(buf).forEach(x => bin += String.fromCharCode(x));
  const voice = 'data:audio/wav;base64,' + btoa(bin);
  const ph = ['01', '02', '05', '10', '03', '07'].map(n => `/real/${n}-m.jpg`);
  localStorage.setItem('hollybrook-demo-villages', JSON.stringify({ 'walk-test': { edit_token: 'x', data: { to: 'Mum', from: 'Ada', photos: ph, voice, shoutouts: [] } } }));
});
await p.goto('http://localhost:5199/v/walk-test?shot', { waitUntil: 'networkidle0', timeout: 180000 }); await w(9000);
for (const f of []) { await p.evaluate(f => window.__goto(f), f); await w(3500); await p.screenshot({ path: `shots/e2e/walk-${f}.png` }); }
await p.evaluate(() => window.__goto(0.985)); await w(4000);
const hasBtn = await p.$('#voiceBtn'); console.log('voice button:', !!hasBtn);
if (hasBtn) { await p.click('#voiceBtn'); for (let i = 0; i < 6; i++) { await w(500); console.log('t', i, await p.evaluate(() => ({ paused: __voice.paused, time: +__voice.currentTime.toFixed(2), err: __voice.error?.code, playing: document.querySelector('#voiceBtn').classList.contains('playing') }))); } }
await p.screenshot({ path: 'shots/e2e/walk-finale.png' });
console.log('errors', errs.filter(e => !/GPU|WebGL/.test(e))); await b.close();
