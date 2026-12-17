import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
const p = await b.newPage(); await p.setViewport({ width: 1366, height: 650 });
await p.goto('http://localhost:5199/make.html', { waitUntil: 'domcontentloaded' }); await new Promise(r => setTimeout(r, 1500));
console.log(await p.evaluate(() => { const l = document.querySelector("#landing"), c = getComputedStyle(l); return [c.display, c.flexDirection, c.justifyContent, c.alignContent, getComputedStyle(document.querySelector(".ltop")).marginTop, getComputedStyle(document.querySelector(".hero")).marginTop]; })); console.log(await p.evaluate(() => [...document.querySelector('#landing').children].map(e => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return `${e.tagName}.${e.className} pos=${c.position} disp=${c.display} top=${Math.round(r.top)} h=${Math.round(r.height)}`; })));
await b.close();
