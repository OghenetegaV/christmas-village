import puppeteer from 'puppeteer-core';
const w = ms => new Promise(r => setTimeout(r, ms));
for (const [label, extra] of [['default policy', ['--autoplay-policy=document-user-activation-required']], ['autoplay allowed', ['--autoplay-policy=no-user-gesture-required']]]) {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', ...extra] });
  for (const mob of [false, true]) {
    const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.setViewport({ width: mob ? 390 : 1366, height: mob ? 844 : 700, isMobile: mob, hasTouch: mob });
    await p.goto('http://localhost:5199/', { waitUntil: 'domcontentloaded', timeout: 90000 });
    await p.waitForFunction(() => document.querySelector('#loader').classList.contains('gone'), { timeout: 120000 }); await w(1200);
    const before = await p.$eval('#sound', b => b.getAttribute('aria-label'));
    if (mob) await p.touchscreen.tap(200, 450); else await p.mouse.click(600, 400);
    await w(800);
    const after = await p.$eval('#sound', b => b.getAttribute('aria-label'));
    await p.click('#sound'); await w(500); const muted = await p.$eval('#sound', b => b.getAttribute('aria-label'));
    await p.click('#sound'); await w(500); const unmuted = await p.$eval('#sound', b => b.getAttribute('aria-label'));
    console.log(label, mob ? 'phone' : 'desktop', '| on open:', before, '| after tap:', after, '| button:', muted, '->', unmuted, errs.length ? errs : '');
    await p.close();
  }
  await b.close();
}
