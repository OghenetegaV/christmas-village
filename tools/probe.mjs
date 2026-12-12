import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const pg = await b.newPage(); await pg.setViewport({ width: 400, height: 300 });
await pg.goto('http://localhost:5199/?shot', { waitUntil: 'networkidle0', timeout: 120000 });
await pg.waitForFunction(() => window.__dbg, { timeout: 120000 });
console.log(await pg.evaluate(() => {
  const { sample, KEYS } = window.__dbg; const V = window.__dbg.camera.position.constructor; const a = new V(), c = new V();
  const out = [JSON.stringify(KEYS.map(k => [k.p, k.pos.map(v => +v.toFixed(1)), k.ease]))];
  for (const p of [0.55, 0.565, 0.58, 0.6, 0.62, 0.66, 0.7, 0.71]) { sample(p, a, c); out.push(p + ' pos ' + a.toArray().map(v => v.toFixed(2)) + ' look ' + c.toArray().map(v => v.toFixed(2))); }
  return out.join('\n');
}));
await b.close();
