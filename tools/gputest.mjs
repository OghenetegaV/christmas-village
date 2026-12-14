import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
  args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-webgl'] });
const p = await b.newPage(); await p.setViewport({ width: 1280, height: 720 });
await p.goto('http://localhost:5199/v/film?shot', { waitUntil: 'networkidle0', timeout: 180000 });
await new Promise(r => setTimeout(r, 6000));
console.log('renderer', await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); const e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e.UNMASKED_RENDERER_WEBGL); }));
const t0 = Date.now();
for (let i = 0; i < 6; i++) { await p.evaluate(f => window.__goto(f), 0.3 + i * 0.005); await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); await p.screenshot({ path: `shots/gpu${i}.jpg`, quality: 92 }); }
console.log('ms/frame', (Date.now() - t0) / 6); await b.close();
