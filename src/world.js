// Builds Hollybrook, the Christmas village, out of Kenney CC0 model packs.
import * as THREE from 'three';
import { get } from './assets.js';
import { cabin } from './builders.js';

export const updaters = [];          // fn(t, dt) called every frame
export const mixers = [];
export const glowMats = [];          // materials with a uTime uniform

// ---------------------------------------------------------------- models used
const CABIN = ['wall', 'corner', 'door-rotate', 'overhang-door-rotate', 'wall-wreath', 'window-a', 'window-b', 'window-c', 'roof-snow',
  'roof-snow-chimney', 'roof-snow-point', 'wall-roof', 'wall-roof-center'].map(n => 'holiday/cabin-' + n);
const HOL = ['tree-decorated-snow', 'tree-decorated', 'tree-snow-a', 'tree-snow-b', 'tree-snow-c', 'tree', 'lantern',
  'lantern-hanging', 'lights-colored', 'lights-red', 'lights-green', 'present-a-cube', 'present-a-rectangle',
  'present-a-round', 'present-b-cube', 'present-b-rectangle', 'present-b-round', 'snowman', 'snowman-hat', 'reindeer',
  'sled-long', 'sled', 'nutcracker', 'gingerbread-man', 'gingerbread-woman', 'candy-cane-red', 'candy-cane-green',
  'bench', 'bench-short', 'rocks-large', 'rocks-medium', 'rocks-small', 'snow-pile', 'wreath-decorated', 'cabin-fence',
  'sock-red-cane', 'sock-green', 'floor-wood-snow'].map(n => 'holiday/' + n);
const TOWN = ['stall-red', 'stall-green', 'stall', 'stall-bench', 'stall-stool', 'cart', 'lantern', 'banner-red', 'banner-green']
  .map(n => 'town/' + n);
const TRAIN = ['train-locomotive-a', 'train-locomotive-passenger-a', 'railroad-straight'].map(n => 'train/' + n);
const NAT = ['fence_simple', 'log_stack', 'log_stackLarge', 'campfire_stones', 'stump_round'].map(n => 'nature/' + n);
const PEOPLE = ['female-a', 'female-b', 'female-c', 'female-d', 'female-e', 'female-f',
  'male-a', 'male-b', 'male-c', 'male-d', 'male-e', 'male-f', 'male-g'].map(n => 'chars/character-' + n);
export const MODELS = [...CABIN, ...HOL, ...TOWN, ...TRAIN, ...NAT, ...PEOPLE];

// ---------------------------------------------------------------- helpers
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = a => a[Math.floor(rnd() * a.length)];
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bump = (x, z, cx, cz, h, r) => h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));

export const SLED = [[-35, -48], [-32, -43.5], [-27.5, -40.5], [-23, -41.5], [-21, -46], [-21.5, -51], [-22, -55.5]];   // ends on flat snow beside the lake
function distToSled(x, z) {
  let d = 1e9;
  for (let i = 0; i < SLED.length - 1; i++) {
    const [ax, az] = SLED[i], [bx, bz] = SLED[i + 1], vx = bx - ax, vz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)));
    d = Math.min(d, Math.hypot(x - ax - vx * t, z - az - vz * t));
  }
  return d;
}
export const SPOTS = {
  station: new THREE.Vector3(0, 0, 42),
  square: new THREE.Vector3(0, 0, 0),
  sledTop: new THREE.Vector3(-36, 0, -50),
  lake: new THREE.Vector3(-8, 0, -50),
  workshop: new THREE.Vector3(17, 0, -42),
  stables: new THREE.Vector3(25, 0, -16),
  finale: new THREE.Vector3(0, 0, -88),
};

/** Terrain height: flat village, a sledding hill, a lookout hill, mountains on the horizon. */
export function height(x, z) {
  let y = bump(x, z, -36, -50, 17, 15) + bump(x, z, -52, -30, 9, 12) + bump(x, z, 0, -90, 11, 20)
    + bump(x, z, 44, -62, 10, 16) + bump(x, z, 48, 12, 7, 14) + bump(x, z, -46, 22, 6, 13);
  const d = Math.hypot(x, z + 15);
  y += Math.max(0, d - 105) ** 1.25 * 0.35;                                   // horizon mountains
  y += (Math.sin(x * 0.17) * Math.cos(z * 0.13) + 0.6 * Math.sin(x * 0.05 + z * 0.07)) * 0.45 * smooth(28, 60, d);
  const lake = 1 - smooth(9, 13, Math.hypot(x - SPOTS.lake.x, z - SPOTS.lake.z));
  return THREE.MathUtils.lerp(y, -0.25, lake);
}

let ROOT;
function place(name, x, z, ry = 0, s = 1, parent, dy = 0) {
  return get(name, { x, y: height(x, z) + dy, z, ry, s, parent: parent ?? ROOT });
}

// glow: bright, saturated texels of the palette (bulbs, baubles, lamp glass) light up and twinkle
const glowCache = new Map();
export function glowify(obj, strength = 2.5, twinkle = 1) {
  obj.traverse(o => {
    if (!o.isMesh) return;
    const key = o.material.uuid + strength + twinkle;
    if (!glowCache.has(key)) {
      const m = o.material.clone();
      m.userData.uTime = { value: 0 };
      m.onBeforeCompile = sh => {
        sh.uniforms.uTime = m.userData.uTime;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGPos;')
          .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvGPos = (modelMatrix * vec4(transformed,1.0)).xyz;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGPos;\nuniform float uTime;')
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { vec3 c = diffuseColor.rgb; float mx = max(c.r, max(c.g, c.b)); float mn = min(c.r, min(c.g, c.b));
            float sat = (mx - mn) / max(mx, 1e-3);
            float notGreen = step(c.g, max(c.r, c.b) * 1.02);
            float m = smoothstep(0.4, 0.75, mx) * smoothstep(0.58, 0.82, sat) * notGreen;
            float tw = mix(1.0, 0.45 + 0.55 * sin(uTime * 2.6 + dot(floor(vGPos * 6.0), vec3(1.7, 9.2, 3.1))), ${twinkle.toFixed(2)});
            totalEmissiveRadiance += c * m * ${strength.toFixed(2)} * tw; }`);
      };
      glowCache.set(key, m); glowMats.push(m);
    }
    o.material = glowCache.get(key);
  });
  return obj;
}

const warm = new THREE.Color('#ffb062');
/** Light "spots": main.js keeps a small pool of real PointLights on the spots nearest the camera. */
export const LIGHTS = [];
function lampLight(parent, x, y, z, intensity = 6, dist = 9, color = warm) {
  const s = { pos: new THREE.Vector3(x, y, z), color: new THREE.Color(color), intensity, dist }; LIGHTS.push(s); return s;
}
function glowBall(parent, x, y, z, r = 0.12, color = '#ffcf8a', k = 4) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) }));
  m.position.set(x, y, z); parent.add(m); return m;
}

export function person(name, x, z, ry, anim = 'idle', { s = 1, speed = 1, parent, dy = 0 } = {}) {
  const o = place('chars/character-' + name, x, z, ry, s, parent, dy);
  const mixer = new THREE.AnimationMixer(o);
  const clip = THREE.AnimationClip.findByName(o.userData.clips, anim) || o.userData.clips[0];
  const a = mixer.clipAction(clip); a.timeScale = speed; a.play(); a.time = rnd() * clip.duration;
  mixers.push(mixer); o.userData.mixer = mixer;
  o.userData.play = n => { mixer.stopAllAction(); mixer.clipAction(THREE.AnimationClip.findByName(o.userData.clips, n)).play(); };
  return o;
}
const FOLK = ['female-a', 'female-b', 'female-c', 'female-d', 'female-e', 'female-f', 'male-a', 'male-b', 'male-c', 'male-d', 'male-e', 'male-g'];

/** Instanced copies of a model (forests, rocks): one draw call per mesh. */
function instanced(name, list, parent) {
  const src = get(name); src.updateMatrixWorld(true);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  src.traverse(o => {
    if (!o.isMesh) return;
    const im = new THREE.InstancedMesh(o.geometry, o.material, list.length);
    list.forEach((t, i) => {
      e.set(0, t.ry, 0); q.setFromEuler(e);
      m4.compose(new THREE.Vector3(t.x, t.y, t.z), q, new THREE.Vector3(t.s, t.s * (t.sy || 1), t.s));
      im.setMatrixAt(i, m4.multiply(o.matrixWorld));
    });
    im.castShadow = im.receiveShadow = true; parent.add(im);
  });
}

// ---------------------------------------------------------------- the world
export function buildWorld(scene) {
  const W = new THREE.Group(); scene.add(W); ROOT = W;

  // snowy ground
  const geo = new THREE.PlaneGeometry(420, 420, 260, 260); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();
  const col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), n = Math.sin(x * 0.9 + Math.cos(z * 0.7)) * Math.cos(z * 1.1 - x * 0.3) * 0.5 + 0.5;
    const ny = geo.attributes.normal.getY(i);   // slopes a touch bluer
    c.setRGB(0.88 + n * 0.08, 0.9 + n * 0.07, 0.97 + n * 0.03).lerp(new THREE.Color('#aeb9e6'), (1 - ny) * 1.6);
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
  ground.receiveShadow = true; W.add(ground);

  buildStation(W);
  buildMainStreet(W);
  buildSquare(W);
  buildMarket(W);
  buildLake(W);
  buildSledHill(W);
  buildWorkshop(W);
  buildStables(W);
  buildLookout(W);
  buildForest(W);
  return W;
}

// ---------- 1. station + Christmas Express
function buildStation(W) {
  const z = 46;
  for (let x = -120; x <= 60; x += 4) place('train/railroad-straight', x, z, Math.PI / 2, 1, W);
  // platform
  const plat = new THREE.Mesh(new THREE.BoxGeometry(30, 0.5, 3.6), new THREE.MeshStandardMaterial({ color: '#8f8aa8', roughness: 0.8 }));
  plat.position.set(-3, 0.25, 42.6); plat.receiveShadow = plat.castShadow = true; W.add(plat);
  const snowTop = new THREE.Mesh(new THREE.BoxGeometry(30.2, 0.06, 3.8), new THREE.MeshStandardMaterial({ color: '#f4f7ff', roughness: 0.9 }));
  snowTop.position.set(-3, 0.52, 42.6); W.add(snowTop);
  for (const x of [-9, -3, 3, 9]) {
    glowify(place('holiday/lantern', x, 41.4, 0, 1.3, W, 0.5), 1.5, 0.2);
    lampLight(W, x, 2.4, 41.6, 5, 8);
  }
  for (const x of [-6, 6]) place('holiday/bench', x, 41.6, Math.PI, 1.2, W, 0.5);
  // station house
  const st = cabin({ w: 2, d: 2, windows: 'c' }); st.scale.setScalar(2.1); st.position.set(-12.5, 0.5, 40.6); W.add(st);
  // waiting passengers
  person('female-c', -6.6, 42.8, Math.PI * 0.9, 'sit', { dy: 0.5 });
  person('male-d', -4.5, 43.4, -Math.PI / 2, 'idle', { dy: 0.5 });
  person('female-a', 4.4, 43.6, -Math.PI * 0.6, 'emote-yes', { dy: 0.5 });
  person('male-a', 5.4, 43.4, -Math.PI * 0.5, 'idle', { dy: 0.5 });
  [...Array(5)].forEach((_, i) => place(pick(['holiday/present-a-cube', 'holiday/present-b-round', 'holiday/present-a-rectangle']), 7 + i * 0.45, 43.9, rnd() * 3, 1.3, W, 0.5));

  // train: locomotive + 3 carriages, driven by scroll (see main.js)
  const train = new THREE.Group();
  const loco = glowify(get('train/train-locomotive-a', { ry: Math.PI / 2 }), 1.2, 0.05); train.add(loco);
  for (let i = 1; i <= 3; i++) { const c = glowify(get('train/train-locomotive-passenger-a', { x: -2.75 * i, ry: Math.PI / 2 }), 1.0, 0.05); train.add(c); }
  const head = new THREE.SpotLight('#fff1c9', 60, 40, 0.35, 0.5, 1.2); head.position.set(1.4, 1, 0); head.target.position.set(12, 0, 0);
  train.add(head, head.target);
  train.position.set(-80, 0.36, z + 0.5); train.scale.setScalar(1.15);
  train.userData.chimney = new THREE.Vector3(0.75, 2.1, 0);
  W.userData.train = train; W.add(train);
}

// ---------- 2. main street
function buildMainStreet(W) {
  const road = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 30), new THREE.MeshStandardMaterial({ color: '#a7adc7', roughness: 0.85 }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.02, 24); road.receiveShadow = true; W.add(road);
  const zs = [33, 28, 23, 18, 13];
  zs.forEach((z, i) => {
    for (const side of [-1, 1]) {
      const c = cabin({ w: 2, d: pick([2, 3]), windows: pick(['a', 'b', 'c']), door: rnd() > 0.5 ? 0 : 1 });
      c.scale.setScalar(1.55); c.position.set(side * (5.8 + rnd() * 0.6), 0, z + (rnd() - 0.5)); c.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      W.add(c);
      // front-yard decor
      const fx = side * 3.3;
      if (i % 2 === 0) place(pick(['holiday/snowman', 'holiday/snowman-hat']), fx, z + 1.6, side < 0 ? 1.2 : -1.9, 1.1, W);
      else glowify(place('holiday/tree-decorated-snow', fx, z + 1.8, rnd() * 6, 1.1, W), 2.6);
      place('holiday/snow-pile', side * 3.6, z - 1.7, rnd() * 6, 1, W);
    }
    // lanterns + string lights across the street
    for (const side of [-1, 1]) { glowify(place('holiday/lantern', side * 2.6, z - 2.5, 0, 1.25, W), 1.5, 0.2); }
    lampLight(W, 0, 2.3, z - 2.5, 7, 9);
    stringLights(W, -2.6, 2.05, z - 2.5, 2.6, 2.05, z - 2.5, i % 2 ? 'holiday/lights-colored' : 'holiday/lights-red');
  });
  // villagers strolling
  [['male-b', -1.1, 1], ['female-d', 1.2, -1], ['female-e', -0.5, -1], ['male-c', 0.6, 1], ['female-b', 1.6, 1]].forEach(([n, x, dir], i) => {
    const o = person(n, x, 20, 0, 'walk', { speed: 0.9 });
    const z0 = 12, z1 = 38, off = i * 5.3;
    updaters.push(t => {
      const L = z1 - z0, u = ((t * 1.15 + off) % (2 * L));
      const fwd = u < L;
      const zz = dir > 0 ? (fwd ? z0 + u : z1 - (u - L)) : (fwd ? z1 - u : z0 + (u - L));
      const goingPlus = (dir > 0) === fwd;
      o.position.set(x, height(x, zz), zz); o.rotation.y = goingPlus ? 0 : Math.PI;
    });
  });
}

function stringLights(W, x0, y0, z0, x1, y1, z1, model = 'holiday/lights-colored') {
  const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1);
  const n = Math.max(2, Math.round(a.distanceTo(b) / 0.9));
  const pts = [...Array(n + 1)].map((_, i) => { const t = i / n; const v = a.clone().lerp(b, t); v.y -= Math.sin(t * Math.PI) * 0.55; return v; });
  for (let i = 0; i < n; i++) {
    const p0 = pts[i], p1 = pts[i + 1], mid = p0.clone().add(p1).multiplyScalar(0.5);
    const o = glowify(get(model), 3.2, 1); o.position.copy(mid); o.position.y -= 0.15;
    o.scale.set(p0.distanceTo(p1), 1, 1);
    o.lookAt(mid.clone().add(new THREE.Vector3().subVectors(p1, p0).cross(new THREE.Vector3(0, 1, 0))));
    o.rotateZ(Math.atan2(p1.y - p0.y, Math.hypot(p1.x - p0.x, p1.z - p0.z)) * (p1.x >= p0.x ? 1 : -1));
    W.add(o);
  }
}

// ---------- 3. town square + giant tree
function buildSquare(W) {
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(11, 64), new THREE.MeshStandardMaterial({ color: '#b9bdd6', roughness: 0.8 }));
  plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.025; plaza.receiveShadow = true; W.add(plaza);
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.4, 2.9, 48), new THREE.MeshStandardMaterial({ color: '#8b8fb0' }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.035; W.add(ring);
  const tree = glowify(place('holiday/tree-decorated-snow', 0, 0, 0.4, 6.2, W), 1.1, 1);
  W.userData.bigTree = tree;
  lampLight(W, 0, 3.5, 8.5, 4, 12, new THREE.Color('#ffc66e'));
  lampLight(W, 0, 9, -4, 4, 10, new THREE.Color('#ff9b7a'));
  // presents around the trunk
  const P = ['present-a-cube', 'present-a-rectangle', 'present-a-round', 'present-b-cube', 'present-b-rectangle', 'present-b-round'];
  for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2 + rnd() * 0.2, r = 3.2 + rnd() * 0.9; place('holiday/' + pick(P), Math.sin(a) * r, Math.cos(a) * r, rnd() * 6, 1.8 + rnd() * 1.2, W); }
  // lanterns, benches, snowmen
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + 0.31; if (Math.abs(Math.sin(a)) < 0.25) continue; glowify(place('holiday/lantern', Math.sin(a) * 9.6, Math.cos(a) * 9.6, 0, 1.3, W), 1.5, 0.2); }
  [[1.6, 7.4], [2.5, 7.4], [3.8, 7.4], [4.7, 7.4]].forEach(([a, r]) => place('holiday/bench', Math.sin(a) * r, Math.cos(a) * r, a + Math.PI, 1.3, W));
  person('female-f', Math.sin(1.6) * 7.25, Math.cos(1.6) * 7.25, 1.6 + Math.PI, 'sit');
  person('male-e', Math.sin(3.8) * 7.25, Math.cos(3.8) * 7.25, 3.8 + Math.PI, 'sit');
  place('holiday/snowman-hat', 6.5, 5.5, -2.3, 1.5, W); place('holiday/snowman', -7.2, -4.2, 1, 1.4, W);
  // carollers singing to the tree
  ['female-a', 'male-g', 'female-b', 'male-a', 'female-e'].forEach((n, i) => {
    const a = -0.95 + i * 0.15, r = 7.1; person(n, Math.sin(a) * r, Math.cos(a) * r, a + Math.PI, 'emote-yes', { speed: 0.55 });
  });
  // kids running around the tree
  ['female-c', 'male-c'].forEach((n, i) => {
    const o = person(n, 0, 5, 0, 'sprint', { speed: 0.9, s: 0.8 });
    updaters.push(t => { const a = t * 0.45 + i * Math.PI; o.position.set(Math.sin(a) * 5.75, 0.03, Math.cos(a) * 5.75); o.rotation.y = a + Math.PI / 2; });
  });
  // houses around the square
  [72, 110, 145, 215, 250, 288].forEach(deg => {
    const a = deg * Math.PI / 180, r = 15.5 + rnd() * 1.5;
    const c = cabin({ w: 2, d: pick([2, 3]), windows: pick(['a', 'b', 'c']) });
    c.scale.setScalar(1.6 + rnd() * 0.3); c.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); c.rotation.y = a + Math.PI; W.add(c);
    glowify(place('holiday/lantern', Math.sin(a) * (r - 3.4), Math.cos(a) * (r - 3.4), 0, 1.2, W), 1.5, 0.2);
  });
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; lampLight(W, Math.sin(a) * 9, 2.6, Math.cos(a) * 9, 5, 9); }
}

// ---------- 4. Christmas market
function buildMarket(W) {
  const road = new THREE.Mesh(new THREE.PlaneGeometry(5, 20), new THREE.MeshStandardMaterial({ color: '#a7adc7', roughness: 0.85 }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.02, -19); road.receiveShadow = true; W.add(road);
  for (const side of [-1, 1]) glowify(place('holiday/candy-cane-red', side * 3.1, -11, side > 0 ? Math.PI : 0, 4.2, W), 1.2, 0);
  stringLights(W, -3.1, 3.6, -11, 3.1, 3.6, -11, 'holiday/lights-colored');
  const goods = ['holiday/gingerbread-man', 'holiday/gingerbread-woman', 'holiday/present-a-cube', 'holiday/present-b-round', 'holiday/sock-red-cane', 'holiday/sock-green', 'holiday/candy-cane-green'];
  [-14, -18, -22, -26].forEach((z, i) => {
    for (const side of [-1, 1]) {
      const st = place('town/' + pick(['stall-red', 'stall-green', 'stall-red']), side * 3.6, z, side < 0 ? Math.PI / 2 : -Math.PI / 2, 1.7, W);
      for (let k = 0; k < 4; k++) place(pick(goods), side * 3.5 + (rnd() - 0.5) * 0.5, z - 0.6 + k * 0.4, side < 0 ? Math.PI / 2 : -Math.PI / 2, 1.1, W, 1.06);
      glowify(place('holiday/lantern-hanging', side * 3.0, z + 0.85, 0, 1.2, W, 1.25), 2.0, 0.15);
      lampLight(W, side * 2.6, 1.9, z, 4.5, 6);
      person(pick(FOLK), side * 4.4, z, side < 0 ? Math.PI / 2 : -Math.PI / 2, 'idle');
      person(pick(FOLK), side * 1.9, z + (rnd() - 0.5), side < 0 ? -Math.PI / 2 : Math.PI / 2, pick(['interact-right', 'holding-both', 'idle', 'emote-yes']), { speed: 0.7 });
    }
    if (i % 2 === 0) stringLights(W, -3.0, 2.9, z - 2, 3.0, 2.9, z - 2, 'holiday/lights-green');
  });
  place('town/cart', -1.2, -28.5, 0.4, 1.6, W);
  place('holiday/snowman-hat', 1.5, -29, -0.3, 1.2, W);
}

// ---------- 5. sled hill (chute geometry lives in main.js, built from the camera path)
function buildSledHill(W) {
  const top = SPOTS.sledTop, y = height(top.x, top.z);
  const deck = place('holiday/floor-wood-snow', top.x - 1, top.z - 1.5, 0, 3, W);
  place('holiday/sled', top.x - 2.6, top.z + 0.2, 0.6, 1.6, W);
  place('holiday/sled', top.x - 1.7, top.z - 1.2, -0.3, 1.6, W);
  person('male-f', top.x - 3.4, top.z - 0.6, 0.9, 'emote-yes');
  person('female-d', top.x - 2.2, top.z + 1.6, 0.2, 'idle');
  glowify(place('holiday/lantern', top.x - 4, top.z + 2.2, 0, 1.3, W), 1.5, 0.2);
  lampLight(W, top.x - 3.5, y + 2.5, top.z + 2, 7, 10);
}

// ---------- 6. frozen lake
function buildLake(W) {
  const L = SPOTS.lake;
  const ice = new THREE.Mesh(new THREE.CircleGeometry(11.6, 64), new THREE.MeshPhysicalMaterial({
    color: '#bfe1ff', roughness: 0.08, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.92,
  }));
  ice.rotation.x = -Math.PI / 2; ice.position.set(L.x, 0.04, L.z); ice.receiveShadow = true; W.add(ice); W.userData.ice = ice;
  const skaters = ['female-a', 'male-b', 'female-e', 'male-g', 'female-c', 'male-d', 'female-f'];
  skaters.forEach((n, i) => {
    const o = person(n, L.x, L.z, 0, i % 3 === 0 ? 'walk' : 'idle', { speed: 0.35 });
    const r = 3 + (i % 4) * 1.7, sp = 0.32 + (i % 3) * 0.06, ph = i * 1.3, dir = i % 2 ? 1 : -1;
    updaters.push(t => {
      const a = ph + t * sp * dir;
      o.position.set(L.x + Math.sin(a) * r, 0.05, L.z + Math.cos(a) * r * 0.8);
      o.rotation.y = a + (dir > 0 ? Math.PI / 2 : -Math.PI / 2);
      o.rotation.z = -0.12 * dir;
    });
  });
  // lakeside: campfire, benches, snowmen
  const fx = L.x + 13.5, fz = L.z + 4;
  place('nature/campfire_stones', fx, fz, 0, 2.2, W);
  const fire = glowBall(W, fx, height(fx, fz) + 0.35, fz, 0.32, '#ff8a3c', 5); W.userData.fire = fire;
  const fl = lampLight(W, fx, height(fx, fz) + 1.2, fz, 14, 12, new THREE.Color('#ff8c42'));
  updaters.push(t => { fl.intensity = 12 + Math.sin(t * 13) * 2 + Math.sin(t * 7.3) * 2; fire.scale.setScalar(1 + Math.sin(t * 11) * 0.12); });
  person('female-b', fx - 1.6, fz + 0.6, 1.9, 'sit'); person('male-c', fx + 1.5, fz + 0.9, -2.1, 'sit');
  place('nature/log_stack', fx - 1.6, fz + 0.6, 0.3, 1.6, W); place('nature/log_stack', fx + 1.5, fz + 0.9, -0.4, 1.6, W);
  place('holiday/snowman', L.x - 6, L.z + 11, 0.5, 1.3, W);
  [0.6, 1.5, 2.4, 3.6, 4.5, 5.6].forEach(a => glowify(place('holiday/lantern', L.x + Math.sin(a) * 12.8, L.z + Math.cos(a) * 12.8, 0, 1.2, W), 1.5, 0.2));
}

// ---------- 7. Santa's workshop
function buildWorkshop(W) {
  const S = SPOTS.workshop, ry = -Math.PI / 4;
  const ws = cabin({ w: 2, d: 3, windows: 'b', glow: '#ffc06a', porch: true }); ws.scale.setScalar(3.2);
  ws.position.set(S.x, height(S.x, S.z), S.z); ws.rotation.y = ry; W.add(ws);
  { // swing the front door open and keep it open
    const door = ws.userData.door, mixer = new THREE.AnimationMixer(door);
    const a = mixer.clipAction(THREE.AnimationClip.findByName(door.userData.clips, 'open'));
    a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; a.play(); mixers.push(mixer); }
  const f = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry)), r = new THREE.Vector3(Math.cos(ry), 0, -Math.sin(ry));
  const at = (fw, side) => S.clone().addScaledVector(f, fw).addScaledVector(r, side);
  for (const s of [-1, 1]) { const p = at(6.8, s * 2.6); place('holiday/nutcracker', p.x, p.z, ry, 2.3, W); }
  for (const s of [-1, 1]) { const p = at(9.5, s * 3.5); glowify(place('holiday/candy-cane-' + (s > 0 ? 'red' : 'green'), p.x, p.z, ry, 4, W), 1, 0); }
  { const a = at(9.5, -3.5), b = at(9.5, 3.5); stringLights(W, a.x, 3.4, a.z, b.x, 3.4, b.z, 'holiday/lights-colored'); }
  const P = ['present-a-cube', 'present-a-rectangle', 'present-a-round', 'present-b-cube', 'present-b-rectangle', 'present-b-round'];
  for (let i = 0; i < 26; i++) { const p = at(6 + rnd() * 3, (rnd() > 0.5 ? 1 : -1) * (3.5 + rnd() * 3)); place('holiday/' + pick(P), p.x, p.z, rnd() * 6, 1.8 + rnd() * 1.5, W); }
  { const p = at(8, 5.8); place('holiday/sled-long', p.x, p.z, ry + 0.4, 2.4, W);
    for (let i = 0; i < 5; i++) place('holiday/' + pick(P), p.x + (rnd() - 0.5) * 0.8, p.z + (rnd() - 0.5) * 1.2, rnd() * 6, 1.6, W, 0.5); }
  // gingerbread crew marching presents in
  // they march single file through the open door (door is the left cell: side -1.6, front wall at 4.8)
  for (let i = 0; i < 6; i++) {
    const g = place('holiday/gingerbread-' + (i % 2 ? 'woman' : 'man'), 0, 0, 0, 2.6, W);
    updaters.push(t => {
      const u = (t * 0.07 + i / 6) % 1, fw = 13 - u * 9.5;            // 13 -> 3.5 (inside)
      const p = at(fw, -1.6 + Math.sin(u * 14 + i) * 0.12 * Math.min(1, (fw - 4.8) / 2));
      g.position.set(p.x, height(p.x, p.z) + Math.abs(Math.sin(t * 6 + i)) * 0.1, p.z); g.rotation.y = ry + Math.PI;
      g.scale.setScalar(2.6 * Math.min(1, u / 0.04));                    // pop in at the gate
    });
  }
  person('male-f', at(7.8, -3.9).x, at(7.8, -3.9).z, ry + 0.5, 'holding-both', { s: 1.25 });
  person('female-e', at(7.2, 1.8).x, at(7.2, 1.8).z, ry, 'emote-yes', { s: 1.1 });
  { const p = at(7.2, 0); lampLight(W, p.x, 3, p.z, 8, 12, new THREE.Color('#ffb15e')); }
  for (const s of [-1, 1]) { const p = at(5.4, s * 4.4); glowify(place('holiday/lantern', p.x, p.z, 0, 1.5, W), 1.5, 0.2); }
}

// ---------- 8. reindeer stables
function buildStables(W) {
  const S = SPOTS.stables;
  const barn = cabin({ w: 2, d: 2, windows: 'a', wreath: true }); barn.scale.setScalar(2.4);
  barn.position.set(S.x + 4, 0, S.z - 5); barn.rotation.y = -Math.PI * 0.75; W.add(barn);
  const n = 26, R = 6.5;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2; if (i === 9 || i === 10) continue;
    place('nature/fence_simple', S.x + Math.sin(a) * R, S.z + Math.cos(a) * R, a + Math.PI / 2, 1.6, W);
  }
  const deer = [];
  for (let i = 0; i < 7; i++) {
    const a = rnd() * Math.PI * 2, r = 1 + rnd() * 4;
    const d = place('holiday/reindeer', S.x + Math.sin(a) * r, S.z + Math.cos(a) * r, rnd() * 6, 1.55 + rnd() * 0.3, W);
    deer.push([d, rnd() * 10, d.rotation.y]);
  }
  const rudolph = deer[0][0]; const nose = glowBall(rudolph, 0, 0.88, 0.47, 0.06, '#ff2a2a', 8);
  updaters.push(t => deer.forEach(([d, ph, ry]) => { d.rotation.x = Math.max(0, Math.sin(t * 0.7 + ph)) * 0.25; d.rotation.y = ry + Math.sin(t * 0.3 + ph) * 0.4; }));
  for (const [x, z] of [[S.x - 7.5, S.z + 3], [S.x - 6.8, S.z - 3.2]]) place('nature/log_stackLarge', x, z, rnd() * 3, 1.8, W);
  place('holiday/sled-long', S.x - 8.5, S.z - 0.2, 0.3, 2.2, W);
  person('male-a', S.x - 5, S.z + 5.4, -0.6, 'interact-left');
  for (const p of [[-7.5, 6], [7, 6.5], [-3, -7.5]]) glowify(place('holiday/lantern', S.x + p[0], S.z + p[1], 0, 1.4, W), 1.5, 0.2);
  lampLight(W, S.x, 3.5, S.z, 12, 14);
}

// ---------- 9. lookout hill + flying sleigh
function buildLookout(W) {
  const F = SPOTS.finale, y = height(F.x, F.z);
  for (let i = 0; i < 6; i++) { const z = F.z + 4 + i * 2.6; for (const s of [-1, 1]) glowify(place('holiday/lantern', s * 1.6, z, 0, 1.1, W), 1.5, 0.2); }
  place('holiday/bench', -1.2, F.z + 1.6, Math.PI * 0, 1.3, W); place('holiday/bench', 1.6, F.z + 1.6, 0, 1.3, W);
  person('female-a', -1.2, F.z + 1.4, 0, 'sit'); person('male-b', -0.4, F.z + 1.4, 0, 'sit');
  glowify(place('holiday/tree-decorated-snow', 4.5, F.z - 1, 0, 2.2, W), 3, 1);
  lampLight(W, 0, y + 2.5, F.z + 2, 8, 10);

  // Santa's sleigh: sled + presents + a team of reindeer, flying past the moon
  const sleigh = new THREE.Group();
  glowify(get('holiday/sled-long', { s: 2.2, parent: sleigh }), 1.5, 0);
  for (let i = 0; i < 4; i++) get('holiday/present-' + pick(['a-cube', 'b-cube', 'a-round', 'b-round']), { x: (rnd() - 0.5) * 0.6, y: 0.6, z: -0.6 + i * 0.35, s: 1.4, ry: rnd() * 6, parent: sleigh });
  const rider = person('male-f', 0, 0, Math.PI * 0, 'sit', { parent: sleigh });
  rider.position.set(0, 0.6, 0.4); rider.scale.setScalar(1.1);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const d = get('holiday/reindeer', { x: s * 0.4, z: 2.2 + i * 1.3, s: 1.2, parent: sleigh });
    updaters.push(t => { d.position.y = Math.sin(t * 8 + i) * 0.12; d.rotation.x = Math.sin(t * 8 + i) * 0.15; });
  }
  glowBall(sleigh, 0.4, 1.05, 2.2 + 3 * 1.3 + 0.55, 0.07, '#ff2a2a', 8);
  W.userData.sleigh = sleigh; W.add(sleigh); sleigh.visible = false;
}

// ---------- forest + rocks around the edges
function buildForest(W) {
  const clear = [[0, 20, 24, 30], [0, 44, 30, 6], [-8, -50, 15, 15], [17, -42, 12, 12], [25, -16, 11, 11], [0, -88, 9, 9], [0, -18, 8, 14], [-37, -50, 5, 5], [-8, 53, 18, 9]];
  const blocked = (x, z) => clear.some(([cx, cz, rx, rz]) => ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 < 1);
  const sets = { 'holiday/tree-snow-a': [], 'holiday/tree-snow-b': [], 'holiday/tree-snow-c': [], 'holiday/tree': [] };
  const keys = Object.keys(sets);
  // a dense avenue of snowy pines along the sled run
  for (let i = 0; i < 260; i++) {
    const a = rnd() * Math.PI * 2, x = -27 + Math.sin(a) * rnd() * 16, z = -47 + Math.cos(a) * rnd() * 14, dd = distToSled(x, z);
    if (dd < 4.2 || dd > 9 || Math.hypot(x - SPOTS.lake.x, z - SPOTS.lake.z) < 16) continue;
    sets[keys[Math.floor(rnd() * 3)]].push({ x, y: height(x, z) - 0.1, z, ry: rnd() * 6, s: 1.6 + rnd() * 1.6, sy: 0.9 + rnd() * 0.4 });
  }
  for (let i = 0; i < 2400 && Object.values(sets).flat().length < 980; i++) {
    const a = rnd() * Math.PI * 2, r = 18 + Math.sqrt(rnd()) * 150;
    const x = Math.sin(a) * r, z = Math.cos(a) * r - 15;
    if (blocked(x, z) || (Math.abs(x) < 4 && z > -86 && z < 50)) continue;
    // keep the sled run clear
    if (distToSled(x, z) < 4.2) continue;
    const s = 2 + rnd() * 2.6 + (r > 90 ? 1.5 : 0);
    sets[keys[rnd() < 0.08 ? 3 : Math.floor(rnd() * 3)]].push({ x, y: height(x, z) - 0.1, z, ry: rnd() * 6, s, sy: 0.9 + rnd() * 0.4 });
  }
  for (const k of keys) instanced(k, sets[k], W);
  const rocks = [];
  for (let i = 0; i < 90; i++) { const a = rnd() * 6.28, r = 25 + rnd() * 100, x = Math.sin(a) * r, z = Math.cos(a) * r - 15; if (!blocked(x, z)) rocks.push({ x, y: height(x, z), z, ry: rnd() * 6, s: 1.5 + rnd() * 2.5 }); }
  instanced('holiday/rocks-large', rocks, W);
  const piles = [];
  for (let i = 0; i < 160; i++) { const a = rnd() * 6.28, r = 8 + rnd() * 80, x = Math.sin(a) * r, z = Math.cos(a) * r - 10; if (Math.abs(x) > 3) piles.push({ x, y: height(x, z) - 0.05, z, ry: rnd() * 6, s: 1 + rnd() * 2 }); }
  instanced('holiday/snow-pile', piles, W);
  // a few decorated trees lit up in the woods
  for (const [x, z] of [[-14, 10], [14, -8], [-12, 30], [12, 30], [-22, -20], [30, -30], [8, -60], [-26, -64]]) {
    glowify(place('holiday/tree-decorated-snow', x, z, rnd() * 6, 2.4 + rnd(), W), 3.2, 1);
  }
}
