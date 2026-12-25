import * as THREE from 'three';
import Lenis from 'lenis';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { preloadAll, manager, get } from './assets.js';
import { MODELS, buildWorld, updaters, mixers, glowMats, LIGHTS, height, SPOTS, SLED, person } from './world.js';
import { createAudio } from './audio.js';
import { initAnalytics, track } from './analytics.js';
// ------------------------------------------------------------ personal villages (/v/slug) and the editor preview (?preview)
import { getVillage } from './backend.js';
import { applyText } from './personal.js';
import { setPhotos, updatePhotos, photoAt, setHover } from './photos.js';
const QS = new URLSearchParams(location.search);
const SLUG = location.pathname.match(/\/v\/([a-z0-9-]+)/)?.[1] || QS.get('v');
const PREVIEW = QS.has('preview');
const WISH_KEY = import.meta.env.VITE_WISH_KEY || '';
const PERSONAL = !!SLUG || PREVIEW;
const CREATOR = { make: '/make.html' + (SLUG ? `?ref=${SLUG}` : ''), x: 'https://x.com/itsVictoria_dev' };
const villageData = SLUG ? getVillage(SLUG).catch(() => null) : null;
if (PERSONAL) document.body.classList.add('personal');
if (PREVIEW) document.body.classList.add('preview');
if (QS.has('clean')) document.body.classList.add('clean');
if (!PREVIEW) initAnalytics();
const T0 = performance.now();
import { buildSky, buildSnow, buildPuffs, buildFireworks, buildWishes, MOON_DIR } from './fx.js';

// ------------------------------------------------------------ edit me
const CONFIG = {
  email: 'omonighooghenetega16@gmail.com',
  x: 'itsVictoria_dev',
};

const isMobile = matchMedia('(max-width: 760px)').matches || /Mobi|Android/i.test(navigator.userAgent);
const $ = s => document.querySelector(s);
document.body.classList.add('locked');
const MAIL = `mailto:${CONFIG.email}?subject=${encodeURIComponent('Hello from Hollybrook 🎄')}`;
$('#ctaEmail').href = MAIL;
$('#hireTop').href = `https://wa.me/2347059044266?text=${encodeURIComponent('Hi Victoria, I just walked through your Christmas village 🎄')}`; $('#ctaX').href = `https://x.com/${CONFIG.x}`;
[['#hireTop', 'whatsapp', 'nav'], ['#ctaEmail', 'email', 'finale'], ['#ctaX', 'x', 'finale']].forEach(([s, method, where]) =>
  $(s).addEventListener('click', () => track('contact_click', { method, location: where, stop_name: STOPS[curStop]?.[0] })));

// ------------------------------------------------------------ renderer
const canvas = $('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, powerPreference: 'high-performance' });
renderer.setPixelRatio(location.search.includes('shot') ? devicePixelRatio : Math.min(devicePixelRatio, isMobile ? 1.5 : 1.75));   // film capture renders at full sharpness
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(new THREE.Color().setRGB(0.06, 0.07, 0.17, THREE.LinearSRGBColorSpace), 0.0105);
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 1500);

scene.add(new THREE.HemisphereLight('#6f80d8', '#1d2048', 0.55));
const moonLight = new THREE.DirectionalLight('#a9bfff', 1.05);
moonLight.castShadow = true; moonLight.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
Object.assign(moonLight.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 160 });
moonLight.shadow.bias = -0.0006; moonLight.shadow.normalBias = 0.03;
scene.add(moonLight, moonLight.target);

const pool = [...Array(isMobile ? 6 : 10)].map(() => { const l = new THREE.PointLight('#ffb062', 0, 8, 1.6); scene.add(l); return l; });

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.5, 0.22, 1.0);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ------------------------------------------------------------ camera path
// Each key: progress p, camera position, look target. ease=false keeps speed constant (sled run).
const h = (x, z) => height(x, z);
const KEYS = [
  { p: 0.000, pos: [0, 60, 120], look: [0, 0, 10] },
  { p: 0.035, pos: [-34, 16, 74], look: [-8, 2, 44] },
  { p: 0.100, pos: [-13, 3.4, 56], look: [1, 2, 44] },            // 1 arrival
  { p: 0.178, pos: [1.4, 3.0, 39.5], look: [-0.5, 2.4, 22] },       // 2 main street
  { p: 0.255, pos: [-1.2, 2.5, 22], look: [1.5, 3.4, 6] },        // 3 main street, deeper
  { p: 0.333, pos: [2.4, 3.4, 16.5], look: [0, 5.4, 0] },           // 4 the tree
  { p: 0.415, pos: [7.5, 12.6, 9.5], look: [0, 12.4, 0] },          // 5 the star
  // 6 market: a slow walk down the street, past each pair of framed photos
  { p: 0.493, pos: [0.4, 2.4, -6.5], look: [0, 2.0, -15] },
  { p: 0.505, pos: [0.2, 1.65, -10.5], look: [0, 2.1, -19.5] },     // eye level, under the string lights
  { p: 0.517, pos: [0, 1.65, -15], look: [0, 2.1, -24] },
  { p: 0.529, pos: [0, 1.7, -19.5], look: [-1, 2.1, -28] },
  { p: 0.545, pos: [-14, 15, -28], look: [-34, 14, -48] },
];
// sled run: a run that hugs the hillside; during the ride the camera follows a sled with two riders (see frame())
const RIDE = { in0: 0.565, a: 0.585, b: 0.672 };
const runCurve = (() => {
  const rough = new THREE.CatmullRomCurve3(SLED.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const pts = rough.getSpacedPoints(120).map(v => new THREE.Vector3(v.x, h(v.x, v.z) + 0.1, v.z));
  for (let k = 0; k < 4; k++) for (let i = 1; i < pts.length - 1; i++)       // smooth bumps, never below the snow
    pts[i].y = Math.max(h(pts[i].x, pts[i].z) + 0.1, (pts[i - 1].y + 2 * pts[i].y + pts[i + 1].y) / 4);
  return new THREE.CatmullRomCurve3(pts, false, 'centripetal');
})();
const runLen = runCurve.getLength();
const _rp = new THREE.Vector3(), _rt = new THREE.Vector3(), _rb = new THREE.Vector3(), rideLook = new THREE.Vector3();
function rideCam(u, outPos, outLook) {
  runCurve.getPointAt(u, _rp); runCurve.getTangentAt(u, _rt);
  const back = 4.4 / runLen;
  if (u - back >= 0) runCurve.getPointAt(u - back, _rb);
  else { runCurve.getPointAt(0, _rb); _rb.addScaledVector(runCurve.getTangentAt(0), -(back - u) * runLen); _rb.y += (back - u) * runLen * 0.35; }
  outPos.copy(_rb); outPos.y = Math.max(outPos.y + 1.9, h(outPos.x, outPos.z) + 1.5);
  outLook.copy(_rp).addScaledVector(_rt, 2.6); outLook.y = _rp.y + 0.15;   // frame the riders a little below centre
}
const rideEnd = [new THREE.Vector3(), new THREE.Vector3()]; rideCam(1, rideEnd[0], rideEnd[1]);
KEYS.push({ p: RIDE.in0, pos: [-39.5, h(-38, -52) + 2.6, -53], look: [-33, h(-33, -45) + 0.5, -45] }); // 7 sled top
KEYS.push({ p: RIDE.b, pos: rideEnd[0].toArray(), look: rideEnd[1].toArray() });
KEYS.push(
  { p: 0.71, pos: [-3.2, 1.8, -43], look: [-9, 0.7, -51] },       // 8 lake
  { p: 0.792, pos: [6, 3.4, -29], look: [17, 2.6, -42] },           // 9 workshop
  { p: 0.873, pos: [15.5, 4, -6.5], look: [25, 1.2, -17] },        // 10 stables
  { p: 0.915, pos: [14, 18, -52], look: [0, 10, -88] },
  { p: 0.965, pos: [0, h(0, -88) + 3.2, -85], look: [0, 10, 0] },    // finale
  { p: 1.000, pos: [0, h(0, -88) + 4.5, -90], look: [0, 13, 0] },
);
KEYS.sort((a, b) => a.p - b.p);
const posCurve = new THREE.CatmullRomCurve3(KEYS.map(k => new THREE.Vector3(...k.pos)), false, 'centripetal');
const lookCurve = new THREE.CatmullRomCurve3(KEYS.map(k => new THREE.Vector3(...k.look)), false, 'centripetal');
function sample(p, outPos, outLook) {
  let i = 0; while (i < KEYS.length - 2 && p > KEYS[i + 1].p) i++;
  let t = THREE.MathUtils.clamp((p - KEYS[i].p) / (KEYS[i + 1].p - KEYS[i].p), 0, 1);
  if (KEYS[i].ease !== false || KEYS[i + 1].ease !== false) {
    const lin = KEYS[i].ease === false && KEYS[i + 1].ease === false;
    if (!lin) t = KEYS[i].ease === false ? 1 - (1 - t) ** 2 : KEYS[i + 1].ease === false ? t * t : t * t * (3 - 2 * t);
  }
  const u = (i + t) / (KEYS.length - 1);
  posCurve.getPoint(u, outPos); lookCurve.getPoint(u, outLook);
}

// journey stops (labels in the bar)
const STOPS = [
  ['Arrive', 0.10], ['Main St', 0.178], ['Square', 0.333], ['The star', 0.415], ['Market', 0.493],
  ['Sled run', 0.565], ['Lake', 0.71], ['Workshop', 0.792], ['Stables', 0.873], ['Greeting', 0.985],
];

// ------------------------------------------------------------ build
const world = { W: null };
const sky = buildSky(scene);
const snow = buildSnow(scene, isMobile ? 1500 : 4500);
const puffs = buildPuffs(scene);
const fireworks = buildFireworks(scene);
let wishes;

manager.onProgress = f => ($('#loadbar').style.width = (f * 100).toFixed(0) + '%');
await preloadAll(MODELS);
world.W = buildWorld(scene);
buildChute(scene);
const mirror = buildMirror();
// the sled that goes down the run: a parent and a kid, waiting at the top until you scroll
const rideSled = new THREE.Group(); scene.add(rideSled);
get('holiday/sled', { s: 1.7, parent: rideSled });
person('female-d', 0, 0.25, 0, 'sit', { parent: rideSled, s: 0.95, dy: 0.32 });
person('male-a', 0, -0.55, 0, 'sit', { parent: rideSled, s: 0.75, dy: 0.32 });
rideSled.children.slice(1).forEach(c => c.position.y = 0.32);
// inspection camera: ?cam=x,y,z,lx,ly,lz
const CAM = new URLSearchParams(location.search).get('cam')?.split(',').map(Number);
wishes = buildWishes(scene);
loadSavedWishes();
// ---- voice message: plays at the greeting with the carol softly underneath
const voice = new Audio(); voice.preload = 'auto'; let voiceAuto = false;
function setVoiceSrc(src) { if (!src) { voice.pause(); voice.removeAttribute('src'); return; } if (voice.src !== src) { voice.src = src; voiceAuto = false; } }
function voiceUI() { const b = $('#voiceBtn'); if (!b) return; b.querySelector('.vi').textContent = voice.paused ? '▶' : '❚❚'; b.classList.toggle('playing', !voice.paused); }
function playVoice(via) {
  if (!voice.src) return;
  if (!audio.running) { audio.unlock(); setTimeout(setSoundIcon, 300); }
  voice.currentTime = voice.ended ? 0 : voice.currentTime;
  voice.play().then(() => { audio.duck(true); voiceUI(); track('voice_play', { via }); }).catch(() => voiceUI());
}
voice.addEventListener('pause', () => { audio.duck(false); voiceUI(); });
voice.addEventListener('ended', () => { audio.duck(false); voiceUI(); });
document.addEventListener('click', e => { if (e.target.closest?.('#voiceBtn')) voice.paused ? playVoice('button') : voice.pause(); });
if (SLUG) {
  const d = await villageData;
  if (!d) {
    $('#loader .eyebrow').textContent = 'Hmm…';
    $('#loader h1').textContent = 'Village not found';
    $('#loader .sub').innerHTML = 'This link may be mistyped. <a href="/make.html" style="color:var(--gold)">Make your own village →</a>';
    $('#loader').classList.add('msg'); throw new Error('village not found');
  }
  applyText(d, CREATOR); setPhotos(scene, d.photos); setVoiceSrc(d.voice);
  track('personal_village_view', { has_photos: (d.photos || []).length > 0, photo_count: (d.photos || []).length, shoutouts: (d.shoutouts || []).filter(x => x?.title || x?.text).length });
}
if (PREVIEW) {
  // the editor (make.html) sends drafts here as people type
  let lastPhotos = '';
  addEventListener('message', e => {
    if (e.origin !== location.origin) return;
    const m = e.data || {};
    if (m.type === 'draft') {
      applyText(m.data, CREATOR); setVoiceSrc(m.data.voice); voiceUI();
      const key = JSON.stringify(m.data.photos || []); if (key !== lastPhotos) { lastPhotos = key; setPhotos(scene, m.data.photos); }
    }
    if (m.type === 'goto') scrollToP(m.stop >= STOPS.length ? 0.985 : [0.10, 0.178, 0.255, 0.333, 0.415, 0.493, 0.565, 0.71, 0.792, 0.873, 0.985][m.stop]);
  });
  parent.postMessage({ type: 'preview-ready' }, location.origin);
}
document.addEventListener('click', e => { const a = e.target.closest?.('a[href^="/make"]'); if (a) track('make_your_own_click', { from: PREVIEW ? 'preview' : SLUG ? 'personal' : 'brand' }); });

renderer.compile(scene, camera);
$('#enter').disabled = false; $('#enter').textContent = 'Enter the village';
track('village_loaded', { load_time_ms: Math.round(performance.now() - T0), device: isMobile ? 'mobile' : 'desktop' });
if (location.search.includes('shot') || PREVIEW) setTimeout(() => { $('#loader').style.display = 'none'; document.body.classList.remove('locked'); lenis.start(); }, 0);
else setTimeout(() => enter('auto'), 250);   // no intro screen: fade straight into the village

function buildMirror() {
  // reflective ice under the (semi-transparent) lake surface; only rendered near the lake
  const L = SPOTS.lake;
  const m = new Reflector(new THREE.CircleGeometry(11.6, 64), { textureWidth: innerWidth * 0.5, textureHeight: innerHeight * 0.5, color: '#7e95c8', clipBias: 0.003 });
  m.rotation.x = -Math.PI / 2; m.position.set(L.x, 0.01, L.z); scene.add(m);
  const ice = world.W.userData.ice; ice.material.opacity = 0.55; ice.material.color.set('#d6ecff'); ice.position.y = 0.05;
  return m;
}

function buildChute(scene) {
  // icy U-shaped chute following the sled run
  const curve = runCurve;
  const N = 200, M = 18, R = 1.9, pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, c = curve.getPoint(t), tan = curve.getTangent(t);
    const side = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(side, tan).normalize();
    for (let j = 0; j <= M; j++) {
      const a = Math.PI * (j / M);   // 0..PI half circle, bottom at PI/2
      const v = c.clone().addScaledVector(side, Math.cos(a) * R).addScaledVector(up, (1 - Math.sin(a)) * R * 0.42);
      pos.push(v.x, v.y, v.z);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const chute = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#eaf3ff', roughness: 0.35, metalness: 0.05, side: THREE.DoubleSide }));
  chute.receiveShadow = true; scene.add(chute);
  // lanterns along the run
  for (let i = 1; i < 10; i++) {
    const t = i / 10, c = curve.getPoint(t), side = new THREE.Vector3().crossVectors(curve.getTangent(t), new THREE.Vector3(0, 1, 0)).normalize();
    const s = i % 2 ? 1 : -1; const p = c.clone().addScaledVector(side, s * 2.3);
    LIGHTS.push({ pos: p.clone().add(new THREE.Vector3(0, 1.4, 0)), color: new THREE.Color('#ffb062'), intensity: 5, dist: 8 });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffcf8a').multiplyScalar(5) }));
    ball.position.copy(p).add(new THREE.Vector3(0, 1.4, 0)); scene.add(ball);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.4), new THREE.MeshStandardMaterial({ color: '#30344d' }));
    pole.position.copy(p).add(new THREE.Vector3(0, 0.7, 0)); scene.add(pole);
  }
}

// ------------------------------------------------------------ scroll
const lenis = new Lenis({ lerp: 0.075, wheelMultiplier: 0.9, touchMultiplier: 1.4 });
lenis.stop();
let p = 0, pView = 0;
// scroll → story progress. The market walk gets extra scroll so every photo is seen before moving on.
const WARP_P = [0, 0.488, 0.545, 1], WARP_W = [1, 2.4, 1];
const WARP_S = (() => { const seg = WARP_W.map((w, i) => (WARP_P[i + 1] - WARP_P[i]) * w), tot = seg.reduce((a, b) => a + b); let acc = 0; return [0, ...seg.map(x => (acc += x) / tot)]; })();
const lerpKnots = (v, from, to) => { let i = 0; while (i < from.length - 2 && v > from[i + 1]) i++; return to[i] + (to[i + 1] - to[i]) * THREE.MathUtils.clamp((v - from[i]) / (from[i + 1] - from[i]), 0, 1); };
const pFromS = s => lerpKnots(s, WARP_S, WARP_P), sFromP = q => lerpKnots(q, WARP_P, WARP_S);
lenis.on('scroll', e => { p = pFromS(e.progress || 0); });
const scrollToP = (q, immediate) => lenis.scrollTo(sFromP(q) * (document.documentElement.scrollHeight - innerHeight), { immediate, duration: 2.2 });
window.__dbg = { camera, sample, KEYS };
window.__goto = q => { scrollToP(+q, true); p = pView = +q; };

const audio = createAudio();
const soundBtn = $('#sound');
function setSoundIcon() { const off = !audio.running || audio.muted; soundBtn.textContent = off ? '🔇' : '🔊'; soundBtn.setAttribute('aria-label', off ? 'Turn sound on' : 'Mute sound'); if (!off) soundBtn.classList.remove('nudge'); }
setSoundIcon();
audio.onchange = setSoundIcon;
soundBtn.onclick = () => { audio.toggle(); setSoundIcon(); setTimeout(setSoundIcon, 300); track('sound_toggle', { state: audio.muted ? 'off' : 'on' }); };
// The music tries to start as soon as the village opens. Browsers may hold it until the visitor's first real
// tap, click or key press (touchstart and scrolling don't count), so every such gesture wakes it until it plays.
const WAKE = ['pointerup', 'touchend', 'click', 'keydown', 'mousedown'];
function wake(e) {
  if (audio.running) return WAKE.forEach(ev => removeEventListener(ev, wake, true));
  if (e.target.closest?.('#sound')) return;          // the sound button handles itself
  audio.unlock(); setTimeout(() => { setSoundIcon(); if (audio.running) { track('sound_autostart', { via: e.type }); WAKE.forEach(ev => removeEventListener(ev, wake, true)); } }, 200);
}
if (!PREVIEW) WAKE.forEach(ev => addEventListener(ev, wake, true));
let enteredAt = 0;
function enter(method = 'button') {
  if (!enteredAt) { enteredAt = performance.now(); track('enter_village', { method, wait_ms: Math.round(enteredAt - T0) }); }
  if (!PREVIEW) { audio.unlock(); setTimeout(() => { setSoundIcon(); if (!audio.running) $('#sound').classList.add('nudge'); }, 400); }
  $('#loader').classList.add('gone'); document.body.classList.remove('locked'); lenis.start();
  if (p < 0.02) setTimeout(() => scrollToP(STOPS[0][1]), 700);
}
$('#enter').onclick = () => enter('button'); $('#skip').onclick = () => enter('skip');
document.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); track('nav_click', { target: STOPS[+a.dataset.go][0] }); if (!$('#loader').classList.contains('gone')) enter('nav'); scrollToP(STOPS[+a.dataset.go][1]); }));

// journey bar
const ol = $('#journey ol');
STOPS.forEach(([label, sp], i) => { const li = document.createElement('li'); li.textContent = label; li.onclick = () => { track('journey_click', { target: label, from: STOPS[curStop]?.[0] }); scrollToP(sp); }; ol.appendChild(li); });
const lis = [...ol.children];

// headlines
const heads = [...document.querySelectorAll('#headlines article')].map(el => ({ el, a: +el.dataset.from, b: +el.dataset.to }));

// ------------------------------------------------------------ wishes
function loadSavedWishes() {
  const saved = JSON.parse(localStorage.getItem('hollybrook-wishes') || '[]');
  saved.slice(-12).forEach((w, i) => {
    const a = i * 2.1; wishes.add(w.wish, new THREE.Vector3(Math.sin(a) * 18, 2, Math.cos(a) * 18 - 10), { instant: true });
  });
}
const labels = [];
// phones: the ornament opens the wish card
const setWishOpen = on => { document.body.classList.toggle('wishopen', on); $('#wishfab').setAttribute('aria-expanded', on); if (on) { document.body.classList.add('wishseen'); setTimeout(() => $('#wishbar [name=wish]').focus(), 250); } };
$('#wishfab').addEventListener('click', () => { setWishOpen(true); track('wish_open', { via: 'ornament' }); });
$('#wishbar .wishx').addEventListener('click', () => setWishOpen(false));
$('#wishbar').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target), name = (f.get('name') || '').toString().trim() || 'A friend', wish = f.get('wish').toString().trim();
  if (!wish) return;
  const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
  const start = camera.position.clone().addScaledVector(fwd, 7).add(new THREE.Vector3(0, -1.5, 0));
  const w = wishes.add(wish, start);
  const el = document.createElement('div'); el.className = 'wishlabel';
  el.innerHTML = `“${escapeHtml(wish)}”<br><b>— ${escapeHtml(name)}</b>`; $('#labels').appendChild(el);
  labels.push({ el, w, born: performance.now() });
  const saved = JSON.parse(localStorage.getItem('hollybrook-wishes') || '[]'); saved.push({ name, wish }); localStorage.setItem('hollybrook-wishes', JSON.stringify(saved.slice(-30)));
  // brand village only: every wish is emailed to Victoria (Web3Forms; the access key is public by design)
  if (!PERSONAL && WISH_KEY) fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ access_key: WISH_KEY, subject: `New wish from ${name} 🎄`, from_name: 'Hollybrook wishes', name, message: wish, stop: STOPS[curStop]?.[0] || '', page: location.href }) }).catch(() => {});
  track('wish_sent', { has_name: name !== 'A friend', wish_length: wish.length, stop_name: STOPS[curStop]?.[0], wishes_this_visit: ++wishCount });
  e.target.reset(); document.body.classList.remove('wishopen'); $('#wishfab').setAttribute('aria-expanded', 'false'); toast(`Your wish is floating over Hollybrook, ${escapeHtml(name)} ✨`);
});
// ------------------------------------------------------------ analytics helpers
let curStop = -1, stopTime = 0, wishCount = 0, fpsSum = 0, fpsN = 0, fpsSent = false;
const seenStops = new Set(), depths = new Set();
function trackProgress(cur, dt) {
  if (!enteredAt) return;
  stopTime += dt; fpsSum += 1 / Math.max(dt, 1e-3); fpsN++;
  if (cur !== curStop) {
    if (curStop >= 0 && stopTime > 0.5) track('stop_time', { stop_name: STOPS[curStop][0], seconds: Math.round(stopTime) });
    curStop = cur; stopTime = 0;
    if (!seenStops.has(cur)) {
      seenStops.add(cur);
      track('stop_view', { stop_name: STOPS[cur][0], stop_index: cur + 1, stops_seen: seenStops.size, seconds_in: Math.round((performance.now() - enteredAt) / 1000) });
      if (cur === STOPS.length - 1 && voice.src && !voiceAuto && audio.running && !audio.muted && !PREVIEW) { voiceAuto = true; setTimeout(() => playVoice('auto'), 1800); }
      if (cur === STOPS.length - 1) track('finale_reached', { seconds_in: Math.round((performance.now() - enteredAt) / 1000), stops_seen: seenStops.size });
    }
  }
  for (const d of [25, 50, 75, 100]) if (pView * 100 >= d - 1 && !depths.has(d)) { depths.add(d); track('village_scroll', { percent: d }); }
  if (!fpsSent && fpsN > 600) { fpsSent = true; const f = fpsSum / fpsN; track('performance', { fps: Math.round(f), fps_band: f > 50 ? 'smooth' : f > 30 ? 'ok' : 'slow', device: isMobile ? 'mobile' : 'desktop' }); }
}
addEventListener('visibilitychange', () => { if (document.hidden && curStop >= 0) track('stop_time', { stop_name: STOPS[curStop][0], seconds: Math.round(stopTime), left_page: true }); });
const escapeHtml = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let toastT; function toast(msg) { const t = $('#toast'); t.innerHTML = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3600); }

// ------------------------------------------------------------ loop
const clock = new THREE.Clock();
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), tmp = new THREE.Vector3();
let lightTimer = 0, steamT = 0;
const train = world.W.userData.train, sleigh = world.W.userData.sleigh;
const finaleCam = new THREE.Vector3(...KEYS[KEYS.length - 2].pos);
const sleighSide = new THREE.Vector3().crossVectors(MOON_DIR, new THREE.Vector3(0, 1, 0)).normalize();
const fwCenter = new THREE.Vector3(0, 0, 10);

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  lenis.raf(t * 1000);
  pView += (p - pView) * Math.min(1, dt * 5);
  if (Math.abs(p - pView) < 1e-5) pView = p;

  // camera
  sample(pView, camPos, camLook);
  if (pView > RIDE.in0 && pView < RIDE.b) {
    const rt = THREE.MathUtils.clamp((pView - RIDE.a) / (RIDE.b - RIDE.a), 0, 1), u = rt * rt * (3 - 2 * rt);
    rideCam(u, tmp, rideLook); const look = rideLook;
    const w = THREE.MathUtils.smoothstep(pView, RIDE.in0, RIDE.a);
    camPos.lerp(tmp, w); camLook.lerp(look, w);
  }
  document.body.classList.toggle('riding', pView > RIDE.a - 0.008 && pView < RIDE.b - 0.004);
  camera.position.copy(camPos);
  camera.position.y += Math.sin(t * 0.6) * 0.04;
  if (CAM) { camPos.set(CAM[0], CAM[1], CAM[2]); camLook.set(CAM[3], CAM[4], CAM[5]); camera.position.copy(camPos); }
  camera.lookAt(camLook);
  { // the sled: parked at the top, rides down with the scroll, glides to a stop by the lake
    const rt = THREE.MathUtils.clamp((pView - RIDE.a) / (RIDE.b - RIDE.a), 0, 1), u = rt * rt * (3 - 2 * rt);
    runCurve.getPointAt(u, rideSled.position); runCurve.getTangentAt(u, _rt);
    rideSled.lookAt(rideSled.position.clone().add(_rt));
    if (rt > 0 && rt < 1) rideSled.position.y += Math.sin(t * 9) * 0.02;
  }
  sky.position.copy(camera.position);
  sky.userData.dome.material.uniforms.uTime.value = t;

  // moon shadow follows what we're looking at
  tmp.copy(camLook).lerp(camPos, 0.35);
  moonLight.target.position.copy(tmp); moonLight.position.copy(tmp).addScaledVector(MOON_DIR, 70);

  // nearest lamps get the real lights
  if ((lightTimer -= dt) <= 0) {
    lightTimer = 0.2;
    const ref = camPos.clone().lerp(camLook, 0.5);
    const near = LIGHTS.map(l => [l, l.pos.distanceToSquared(ref)]).sort((a, b) => a[1] - b[1]).slice(0, pool.length);
    pool.forEach((pl, i) => { const n = near[i]; if (!n) { pl.intensity = 0; return; } pl.userData.spot = n[0]; pl.position.copy(n[0].pos); pl.color.copy(n[0].color); pl.distance = n[0].dist; });
  }
  pool.forEach(pl => { if (pl.userData.spot) pl.intensity += (pl.userData.spot.intensity - pl.intensity) * Math.min(1, dt * 6); });

  // train arrives with the first scroll
  const tp = THREE.MathUtils.clamp((pView - 0.015) / 0.085, 0, 1);
  const ease = 1 - (1 - tp) ** 3;
  train.position.x = THREE.MathUtils.lerp(-70, 4, ease);
  const moving = tp > 0 && tp < 1;
  if ((steamT -= dt) <= 0) {
    steamT = moving ? 0.05 : 0.35;
    const c = train.localToWorld(train.userData.chimney.clone());
    puffs.emit(c, new THREE.Vector3(moving ? -3 : 0, 2.2, 0).add(new THREE.Vector3().randomDirection().multiplyScalar(0.3)));
  }

  // sleigh across the moon + fireworks in the finale
  const fin = pView > 0.9;
  sleigh.visible = fin;
  if (fin) {
    const u = ((t * 0.07) % 1) * 2 - 1;
    const c = finaleCam.clone().addScaledVector(MOON_DIR, 75).addScaledVector(sleighSide, u * 70);
    c.y += -Math.abs(u) * 8 + 2;
    sleigh.position.copy(c); sleigh.scale.setScalar(2.2);
    sleigh.lookAt(c.clone().addScaledVector(sleighSide, 1).add(new THREE.Vector3(0, -u * 0.12, 0)));
    if (Math.random() < 0.5) puffs.emit(c.clone().add(new THREE.Vector3(0, 0.5, 0)), new THREE.Vector3(0, -0.4, 0));
  }
  mirror.visible = pView > 0.6 && pView < 0.77;
  fireworks.update(dt, pView > 0.93, fwCenter);
  if (world.W.userData.star) world.W.userData.star.scale.setScalar(1 + Math.sin(t * 2.2) * 0.15);

  // world motion
  updaters.forEach(f => f(t, dt));
  updatePhotos(t);
  mixers.forEach(m => m.update(dt));
  glowMats.forEach(m => (m.userData.uTime.value = t));
  snow(dt, t, camera);
  audio.update(dt, (pView > 0.57 && pView < 0.68 ? 1 : 0) + (pView > 0.9 ? 0.6 : 0));
  puffs.update(dt);
  wishes.update(dt);

  // UI
  heads.forEach(({ el, a, b }) => {
    const f = 0.018; const o = Math.min(THREE.MathUtils.smoothstep(pView, a - f, a + f * 0.3), 1 - THREE.MathUtils.smoothstep(pView, b - f * 0.3, b + f));
    el.style.opacity = o.toFixed(3); el.style.setProperty('--y', ((1 - o) * 24).toFixed(1) + 'px');
  });
  $('#finale').classList.toggle('on', pView > 0.955);
  $('#wishbar').classList.toggle('hide', pView > 0.95 || pView < 0.05);
  document.body.classList.toggle('nofab', pView > 0.95 || pView < 0.05);
  $('#journey .fill').style.width = (pView * 100).toFixed(2) + '%';
  $('#journey .badge').style.left = (pView * 100).toFixed(2) + '%';
  let cur = 0; STOPS.forEach(([, sp], i) => { if (pView >= sp - 0.03) cur = i; });
  trackProgress(cur, dt);
  lis.forEach((li, i) => li.classList.toggle('on', i === cur));
  for (let i = labels.length - 1; i >= 0; i--) {
    const L = labels[i], age = (performance.now() - L.born) / 1000;
    const v = L.w.o.position.clone().add(new THREE.Vector3(0, 1.2, 0)).project(camera);
    L.el.style.left = ((v.x + 1) / 2 * innerWidth) + 'px'; L.el.style.top = ((1 - v.y) / 2 * innerHeight) + 'px';
    L.el.style.opacity = age > 7 || v.z > 1 ? 0 : 1;
    if (age > 9) { L.el.remove(); labels.splice(i, 1); }
  }

  composer.render(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
});

// ---- contact the developer pop-up
document.addEventListener('click', e => {
  const open = e.target.closest?.('[data-devopen]'), close = e.target.closest?.('[data-devclose]'), dev = document.getElementById('dev');
  if (!dev) return;
  if (open) { e.preventDefault(); dev.hidden = false; track('dev_contact_open', { from: open.dataset.devopen }); }
  else if (close || e.target === dev) dev.hidden = true;
  const row = e.target.closest?.('[data-dev]'); if (row) track('contact_click', { method: row.dataset.dev, location: 'dev_popup' });
});
addEventListener('keydown', e => { if (e.key === 'Escape') { const dev = document.getElementById('dev'); if (dev) dev.hidden = true; } });

// ---- tap a photo on the tree or the market to see it big
const pbox = document.createElement('div');
pbox.id = 'photobox'; pbox.hidden = true;
pbox.setAttribute('role', 'dialog'); pbox.setAttribute('aria-label', 'Photo');
pbox.innerHTML = '<button type="button" class="pbx" aria-label="Close">&times;</button>' +
  '<button type="button" class="pbnav prev" aria-label="Previous photo">&#8249;</button>' +
  '<img alt="" /><button type="button" class="pbnav next" aria-label="Next photo">&#8250;</button><p class="pbcount"></p>';
document.body.appendChild(pbox);
let pbList = [], pbAt = 0;
function showPhoto(k) {
  pbAt = (k + pbList.length) % pbList.length;
  const img = pbox.querySelector('img');
  img.classList.remove('in'); img.src = pbList[pbAt];
  img.onload = () => img.classList.add('in');
  const multi = pbList.length > 1;
  pbox.querySelectorAll('.pbnav').forEach(b => b.hidden = !multi);
  pbox.querySelector('.pbcount').textContent = multi ? `${pbAt + 1} / ${pbList.length}` : '';
}
function openPhoto(list, k) {
  pbList = list; showPhoto(k); pbox.hidden = false; setHover(null); canvas.style.cursor = '';
  requestAnimationFrame(() => pbox.classList.add('on'));
  lenis.stop(); track('photo_open', { index: k, count: list.length, stop_name: STOPS[curStop]?.[0] });
}
function closePhoto() {
  pbox.classList.remove('on'); setTimeout(() => { pbox.hidden = true; }, 250);
  if ($('#loader').classList.contains('gone')) lenis.start();
}
pbox.addEventListener('click', e => {
  if (e.target.closest('.pbx') || e.target === pbox) closePhoto();
  else if (e.target.closest('.prev')) showPhoto(pbAt - 1);
  else if (e.target.closest('.next')) showPhoto(pbAt + 1);
});
addEventListener('keydown', e => {
  if (pbox.hidden) return;
  if (e.key === 'Escape') closePhoto();
  if (e.key === 'ArrowRight') showPhoto(pbAt + 1);
  if (e.key === 'ArrowLeft') showPhoto(pbAt - 1);
});
// a tap is a short press that barely moves, so scrolling or swiping never opens a photo
let downAt = null;
canvas.addEventListener('pointerdown', e => { downAt = { x: e.clientX, y: e.clientY, t: performance.now() }; });
canvas.addEventListener('pointerup', e => {
  if (!downAt) return;
  const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y), quick = performance.now() - downAt.t < 600;
  downAt = null;
  if (moved > 10 || !quick || !pbox.hidden) return;
  const hit = photoAt(e.clientX, e.clientY, camera);
  if (hit) openPhoto(hit.list, hit.i);
});
let hoverQueued = false;
canvas.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || hoverQueued) return;
  hoverQueued = true;
  requestAnimationFrame(() => {
    hoverQueued = false;
    const hit = photoAt(e.clientX, e.clientY, camera);
    setHover(hit?.root); canvas.style.cursor = hit ? 'zoom-in' : '';
  });
});
