// Realistic Hollybrook: AI-photographed scenes, scroll-driven camera moves, live snow, wish lanterns and sound.
import Lenis from 'lenis';
import { createAudio } from './audio.js';

// ------------------------------------------------------------ edit me
const CONFIG = {
  email: '',          // TODO: the email Victoria wants visitors to use
  x: '',              // TODO: Victoria's X handle, without the @
};

// Each scene: image, camera move (from -> to: scale, x%, y%), headline and side for the text.
const SCENES = [
  { img: '00', label: 'Welcome', move: [1.18, 0, 6, 1.02, 0, 0] },
  { img: '01', label: 'Arrive', move: [1.04, 2, 0, 1.14, -2, -1], side: 'left',
    kicker: 'Stop 01 · The Christmas Express', h: 'All aboard.<br>You\'re right on time.', p: 'The last train into Hollybrook just pulled in, and it was waiting for you.' },
  { img: '02', label: 'Main St', move: [1.03, 0, 0, 1.16, 0, 2], side: 'right',
    kicker: 'Stop 02 · Main Street', h: 'Every window<br>is lit for you.', p: 'Cocoa\'s warm, the lights are up, and nobody\'s in a hurry tonight.' },
  { img: '03', label: 'Home', move: [1.12, 2, 0, 1.03, -1, 0], side: 'left',
    kicker: 'Stop 03 · Main Street', h: 'Thank you for<br>this year.', p: 'For every message, referral, review and project. This village is my little thank-you.' },
  { img: '04', label: 'Square', move: [1.03, 0, 2, 1.14, 0, -2], side: 'right',
    kicker: 'Stop 04 · Town Square', h: 'The tallest tree<br>in town.', p: 'Every light on it is someone who believed in me this year.' },
  { img: '05', label: 'The star', move: [1.05, 0, 4, 1.17, 0, -4], side: 'left',
    kicker: 'Stop 05 · The Star', h: 'Make a wish<br>on the star.', p: 'Type it in the bar below and watch your lantern float over the village.' },
  { img: '06', label: 'Market', move: [1.04, -2, 0, 1.15, 2, 0], side: 'right',
    kicker: 'Stop 06 · Christmas Market', h: 'Handmade,<br>piece by piece.', p: 'Like every site I build: no templates, every detail placed on purpose.' },
  { img: '07', label: 'Sled run', move: [1.02, 3, -2, 1.2, -3, 3], side: 'left',
    kicker: 'Stop 07 · Sled Hill', h: 'Hold on tight.', p: 'Some years feel like this one. Fast, a little scary, and worth every second.' },
  { img: '08', label: 'Lake', move: [1.12, -2, 0, 1.03, 2, 0], side: 'right',
    kicker: 'Stop 08 · Frozen Lake', h: 'Glide into<br>the new year.', p: 'Slow down for a second. You made it through another one.' },
  { img: '09', label: 'Workshop', move: [1.03, 0, 0, 1.15, 1, 1], side: 'left',
    kicker: 'Stop 09 · The Workshop', h: 'Where the<br>magic gets made.', p: 'I design for the world we live in.' },
  { img: '10', label: 'Stables', move: [1.04, 2, 0, 1.14, -1, 0], side: 'right',
    kicker: 'Stop 10 · Reindeer Stables', h: 'The team that never<br>misses a deadline.', p: 'I build for the world we\'re moving to.' },
  { img: '11', label: 'Greeting', move: [1.14, 0, -3, 1.02, 0, 0], finale: true },
];

const $ = s => document.querySelector(s);
const N = SCENES.length;
const isMobile = matchMedia('(max-width: 760px)').matches;
document.body.classList.add('locked');

// contact links
const mail = CONFIG.email ? `mailto:${CONFIG.email}?subject=${encodeURIComponent('Hello from Hollybrook 🎄')}` : '#';
const xUrl = CONFIG.x ? `https://x.com/${CONFIG.x}` : '#';
$('#ctaEmail').href = mail; $('#contactTop').href = mail; $('#ctaX').href = xUrl;
if (!CONFIG.x) $('#ctaX').addEventListener('click', e => e.preventDefault());
if (!CONFIG.email) [$('#ctaEmail'), $('#contactTop')].forEach(a => a.addEventListener('click', e => e.preventDefault()));

// ------------------------------------------------------------ build scenes + headlines
const stage = $('#stage');
const layers = SCENES.map((s, i) => {
  const d = document.createElement('div'); d.className = 'scene';
  const img = new Image(); img.alt = s.label; img.decoding = 'async';
  img.src = `${import.meta.env.BASE_URL}real/${s.img}${isMobile ? '-m' : ''}.jpg`;
  d.appendChild(img); stage.appendChild(d); return { el: d, img };
});
const heads = SCENES.map((s, i) => {
  if (!s.h) return null;
  const a = document.createElement('article'); a.className = s.side;
  a.innerHTML = `<p class="kicker">${s.kicker}</p><h2>${s.h}</h2><p>${s.p}</p>`;
  $('#headlines').appendChild(a); return a;
});

// loading
// wait only for the first scenes; the rest keep loading while the visitor reads
let loaded = 0; const FIRST = 3;
await Promise.all(layers.slice(0, FIRST).map(l => new Promise(r => {
  const done = () => { loaded++; $('#loadbar').style.width = (loaded / FIRST * 100) + '%'; r(); };
  if (l.img.complete) done(); else { l.img.onload = done; l.img.onerror = done; }
})));
layers.slice(FIRST).forEach(l => (l.img.loading = 'eager'));
$('#enter').disabled = false; $('#enter').textContent = 'Enter the village';

// ------------------------------------------------------------ scroll
const lenis = new Lenis({ lerp: 0.08, wheelMultiplier: 0.9, touchMultiplier: 1.4 });
lenis.stop();
let p = 0, pv = 0;
lenis.on('scroll', e => { p = e.progress || 0; });
// scene i is "settled" at progress i/(N-1)
const stopP = i => i / (N - 1);
const scrollToP = (q, immediate) => lenis.scrollTo(q * (document.documentElement.scrollHeight - innerHeight), { immediate, duration: 2.4 });
window.__goto = q => { scrollToP(+q, true); p = pv = +q; };

const audio = createAudio();
const soundBtn = $('#sound');
const setIcon = () => { soundBtn.textContent = audio.muted ? '🔇' : '🔊'; };
soundBtn.onclick = () => { audio.started ? audio.toggle() : audio.start(); setIcon(); };
['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, () => { if (!audio.started) { audio.start(); setIcon(); } }, { once: true }));

function enter() {
  audio.start(); setIcon();
  $('#loader').classList.add('gone'); document.body.classList.remove('locked'); lenis.start();
}
$('#enter').onclick = enter; $('#skip').onclick = enter;
if (location.search.includes('shot')) { $('#loader').style.display = 'none'; document.body.classList.remove('locked'); lenis.start(); }
document.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', e => {
  e.preventDefault(); if (!$('#loader').classList.contains('gone')) enter(); scrollToP(stopP(+a.dataset.go));
}));

// journey bar (skip the welcome scene)
const ol = $('#journey ol');
const lis = SCENES.map((s, i) => { if (i === 0) return null; const li = document.createElement('li'); li.textContent = s.label; li.onclick = () => scrollToP(stopP(i)); ol.appendChild(li); return li; });

// ------------------------------------------------------------ snow (three depth layers) + twinkles
const cv = $('#snowfx'), cx = cv.getContext('2d');
let W, H, DPR = Math.min(devicePixelRatio, 2);
function resize() { W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; cx.setTransform(DPR, 0, 0, DPR, 0, 0); }
resize(); addEventListener('resize', resize);
const flakes = [...Array(isMobile ? 160 : 380)].map(() => {
  const z = Math.random(); return { x: Math.random(), y: Math.random(), z, r: 0.6 + z * z * 3.4, s: 0.02 + z * 0.09, ph: Math.random() * 6 };
});

// ------------------------------------------------------------ wishes: sky lanterns
const lanterns = [];
function addLantern(name, wish, { x = 0.5, y = 0.8, born = performance.now(), quiet = false } = {}) {
  const el = document.createElement('div'); el.className = 'skylantern';
  if (!quiet) el.innerHTML = `<div class="msg">“${esc(wish)}” <b>— ${esc(name)}</b></div>`;
  $('#lanterns').appendChild(el);
  lanterns.push({ el, x, y, born, ph: Math.random() * 6, sc: 0.7 + Math.random() * 0.6 });
}
const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
JSON.parse(localStorage.getItem('hollybrook-wishes') || '[]').slice(-10).forEach((w, i) =>
  addLantern(w.name, w.wish, { x: 0.1 + (i * 0.137) % 0.8, y: 0.35 + Math.random() * 0.2, born: performance.now() - 60000, quiet: true }));
$('#wishbar').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target), name = (f.get('name') || '').toString().trim() || 'A friend', wish = f.get('wish').toString().trim();
  if (!wish) return;
  addLantern(name, wish, { x: 0.35 + Math.random() * 0.3, y: 0.85 });
  const saved = JSON.parse(localStorage.getItem('hollybrook-wishes') || '[]'); saved.push({ name, wish }); localStorage.setItem('hollybrook-wishes', JSON.stringify(saved.slice(-30)));
  e.target.reset(); toast(`Your wish is floating over Hollybrook, ${esc(name)} ✨`);
});
let tt; function toast(m) { const t = $('#toast'); t.innerHTML = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3600); }

// ------------------------------------------------------------ loop
let mx = 0, my = 0, smx = 0, smy = 0;
addEventListener('pointermove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
const ease = t => t * t * (3 - 2 * t);
let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  lenis.raf(now);
  pv += (p - pv) * Math.min(1, dt * 6);
  smx += (mx - smx) * dt * 2; smy += (my - smy) * dt * 2;

  const f = pv * (N - 1);                 // 0..N-1
  const i0 = Math.min(N - 1, Math.floor(f)), k = f - i0;
  // cross-dissolve during the last 40% of each segment, pushing into the next scene
  const blend = ease(Math.min(1, Math.max(0, (k - 0.6) / 0.4)));
  layers.forEach((l, i) => {
    let o = 0, local = 0;
    if (i === i0) { o = 1; local = k; }
    else if (i === i0 + 1) { o = blend; local = 0; }
    if (o <= 0.001) { if (l.el.style.opacity !== '0') l.el.style.opacity = '0'; return; }
    const [s0, x0, y0, s1, x1, y1] = SCENES[i].move;
    const t = Math.min(1, local);
    const s = s0 + (s1 - s0) * t, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
    const push = i === i0 ? 1 + blend * 0.06 : 1;   // the outgoing scene zooms a touch as it fades
    l.el.style.opacity = i === i0 + 1 ? o.toFixed(3) : '1';
    l.el.style.zIndex = i === i0 + 1 ? 2 : 1;
    l.el.style.filter = i === i0 && blend > 0 ? `blur(${(blend * 6).toFixed(1)}px)` : (i === i0 + 1 ? `blur(${((1 - blend) * 6).toFixed(1)}px)` : 'none');
    l.el.style.transform = `translate3d(${(x - smx * 1.2).toFixed(2)}%, ${(y - smy * 1.2).toFixed(2)}%, 0) scale(${(s * push).toFixed(4)})`;
  });

  // headlines: visible while their scene is settled
  heads.forEach((el, i) => {
    if (!el) return;
    const d = Math.abs(f - i); const o = Math.max(0, 1 - Math.max(0, d - 0.12) / 0.28);
    el.style.opacity = o.toFixed(3); el.style.setProperty('--y', ((1 - o) * 24).toFixed(1) + 'px');
  });
  // darken the side the text sits on
  const cur = SCENES[Math.round(f)] || {};
  const vg = $('#vignette').style; const hv = Math.max(0, 1 - Math.abs(f - Math.round(f)) / 0.4);
  vg.setProperty('--l', cur.side === 'left' ? hv : 0); vg.setProperty('--r', cur.side === 'right' ? hv : 0);

  $('#finale').classList.toggle('on', f > N - 1.25);
  $('#wishbar').classList.toggle('hide', f > N - 1.4 || f < 0.5);
  $('#journey .fill').style.width = (pv * 100).toFixed(2) + '%';
  $('#journey .badge').style.left = (pv * 100).toFixed(2) + '%';
  lis.forEach((li, i) => li && li.classList.toggle('on', i === Math.round(f) || (Math.round(f) === 0 && i === 1)));

  // snow
  cx.clearRect(0, 0, W, H);
  const t = now / 1000, wind = Math.sin(t * 0.2) * 0.02 + (p - pv) * 4;
  for (const fl of flakes) {
    fl.y += fl.s * dt * (1 + fl.z); fl.x += (Math.sin(t * 0.8 + fl.ph) * 0.006 + wind * (0.3 + fl.z)) * dt * 3;
    if (fl.y > 1.02) { fl.y = -0.02; fl.x = Math.random(); } if (fl.x > 1.02) fl.x = -0.02; if (fl.x < -0.02) fl.x = 1.02;
    cx.globalAlpha = 0.35 + fl.z * 0.6;
    cx.beginPath(); cx.arc(fl.x * W, fl.y * H, fl.r, 0, 6.283); cx.fillStyle = '#fff';
    if (fl.z > 0.85) { cx.shadowBlur = 6; cx.shadowColor = '#fff'; } else cx.shadowBlur = 0;
    cx.fill();
  }
  cx.globalAlpha = 1; cx.shadowBlur = 0;

  // lanterns drift upward
  for (const L of lanterns) {
    const age = (now - L.born) / 1000;
    const y = L.y - Math.min(age * 0.035, 0.75), x = L.x + Math.sin(age * 0.6 + L.ph) * 0.01;
    const sc = L.sc * Math.max(0.35, 1 - age * 0.03);
    L.el.style.transform = `translate(${(x * W).toFixed(1)}px, ${(y * H).toFixed(1)}px) scale(${sc.toFixed(3)})`;
    L.el.style.opacity = y < 0.06 ? Math.max(0, y / 0.06) : 1;
    const msg = L.el.firstChild; if (msg) msg.style.opacity = age > 8 ? 0 : 1;
  }

  audio.update(dt, (f > 6.6 && f < 7.4 ? 1 : 0) + (f > N - 1.3 ? 0.6 : 0));
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
