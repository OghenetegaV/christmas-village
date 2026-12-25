// Launch video overlays: typed red-box captions (one PNG per typed state), the phone bezel and the end card.
import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync, rmSync } from 'fs';
const OUT = 'shots/launch/caps'; rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
const H = 260;
const CAPS = [ // start, end, text
  [0.3, 4.0, 'I built a Christmas village\nyou can give to someone'],
  [4.0, 7.5, 'Your photos hang on the tree'],
  [7.5, 11.0, 'Your words at every stop'],
  [11.0, 15.3, 'Takes 5 minutes on your phone'],
  [15.3, 17.0, 'Then send them one link'],
  [17.0, 20.5, 'Works for Christmas AND New Year'],
];
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
const p = await b.newPage(); await p.setViewport({ width: 1920, height: H });
await p.setContent(`<html><head><link href="https://fonts.googleapis.com/css2?family=TikTok+Sans:wght@700&display=block" rel="stylesheet"><style>
html,body{margin:0;background:transparent;width:1920px;height:${H}px}
#c{position:absolute;top:10px;left:200px;right:200px;text-align:center}
#t{display:inline;font:700 62px/1.5 'TikTok Sans',sans-serif;color:#fff;background:#d4202a;padding:8px 24px;border-radius:14px;
  -webkit-box-decoration-break:clone;box-decoration-break:clone;white-space:pre-line}
#t i{display:inline-block;width:4px;height:58px;background:#fff;margin-left:4px;vertical-align:-9px;font-style:normal}
#t i.off{visibility:hidden}
</style></head><body><div id="c"><span id="t"></span></div></body></html>`, { waitUntil: 'load', timeout: 90000 });
await p.evaluate(async () => { await document.fonts.load("700 62px 'TikTok Sans'"); await document.fonts.ready; });
const list = [];
for (const [i, [s, e, text]] of CAPS.entries()) {
  const states = [];
  for (let n = 1; n <= text.length; n++) {
    if (text[n - 1] === ' ' || text[n - 1] === '\n') continue;
    for (const caret of n < text.length ? [1] : [1, 0]) {
      await p.evaluate((t, c) => { const el = document.getElementById('t'); el.textContent = t; const k = document.createElement('i'); if (!c) k.className = 'off'; el.appendChild(k); }, text.slice(0, n), caret);
      const f = `${OUT}/c${i}_${String(n).padStart(3, '0')}${caret ? '' : 'x'}.png`;
      await p.screenshot({ path: f, omitBackground: true }); states.push([n, caret, f]);
    }
  }
  list.push({ s, e, text, states });
}
writeFileSync(`${OUT}/caps.json`, JSON.stringify({ top: 120, caps: list }));

// phone bezel (screen hole is transparent) and the screen's rounded-corner mask
await p.setViewport({ width: 440, height: 860 });
await p.setContent(`<html><body style="margin:0;background:transparent"><div style="position:absolute;inset:0;border-radius:66px;background:transparent;
  box-shadow:0 0 0 20px #0b0b0f inset, 0 0 0 22px #3a3a44 inset"></div></body></html>`);
await p.screenshot({ path: `${OUT}/bezel.png`, omitBackground: true });
await p.setViewport({ width: 400, height: 820 });
await p.setContent(`<html><body style="margin:0;background:transparent"><div style="position:absolute;inset:0;border-radius:48px;background:#fff"></div></body></html>`);
await p.screenshot({ path: `${OUT}/mask.png`, omitBackground: true });

// end card text (transparent, laid over the blurred finale)
await p.setViewport({ width: 1920, height: 1080 });
await p.setContent(`<html><head><link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,600;1,9..144,400&family=Poppins:wght@400;500;600&display=block" rel="stylesheet"><style>
html,body{margin:0;background:transparent;width:1920px;height:1080px;color:#f5f7ff;font-family:Poppins,sans-serif}
.w{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;text-shadow:0 4px 40px rgba(5,8,30,.8)}
h1{font:600 190px/1 Fraunces,serif;margin:0 0 26px;letter-spacing:-.02em}
h1 em{font-style:italic;font-weight:400;color:#f1c86a}
p{font-size:44px;margin:0 0 54px;opacity:.95}
.u{font:600 46px/1 Poppins;color:#2a1a00;background:linear-gradient(180deg,#f1c86a,#d9a441);padding:26px 46px;border-radius:999px;text-shadow:none;box-shadow:0 14px 50px rgba(241,200,106,.4)}
.s{position:absolute;bottom:56px;left:0;right:0;text-align:center;font-size:28px;opacity:.75}
</style></head><body><div class="w"><h1>It's <em>free.</em></h1><p>Make one for someone you love this Christmas or New Year.</p>
<div class="u">my-christmas-village.onrender.com/make</div></div><p class="s">Hollybrook · built by Victoria</p></body></html>`, { waitUntil: 'load', timeout: 90000 });
await p.evaluate(async () => { await document.fonts.load("600 190px Fraunces"); await document.fonts.load("italic 400 190px Fraunces"); await document.fonts.load("600 46px Poppins"); await document.fonts.load("400 44px Poppins"); await document.fonts.ready; });
await p.screenshot({ path: `${OUT}/end.png`, omitBackground: true });
console.log('caps', list.length, 'states', list.reduce((a, c) => a + c.states.length, 0)); await b.close();
