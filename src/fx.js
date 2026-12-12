// Night sky, snowfall, steam, fireworks and wish lanterns.
import * as THREE from 'three';
import { get } from './assets.js';
import { glowify } from './world.js';

export const MOON_DIR = new THREE.Vector3(0.42, 0.2, 1).normalize();

function dotTexture(soft = 0.5) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(soft, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const DOT = dotTexture(0.35);

// ------------------------------------------------------------------ sky
export function buildSky(scene) {
  const sky = new THREE.Group(); scene.add(sky);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(600, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uMoon: { value: MOON_DIR }, uTime: { value: 0 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `varying vec3 vDir; uniform vec3 uMoon; uniform float uTime;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        float y = clamp(vDir.y, -0.2, 1.0);
        vec3 top = vec3(0.012, 0.02, 0.07), mid = vec3(0.05, 0.07, 0.2), hor = vec3(0.22, 0.2, 0.42);
        vec3 col = mix(hor, mid, smoothstep(0.0, 0.18, y)); col = mix(col, top, smoothstep(0.18, 0.75, y));
        float md = max(dot(vDir, uMoon), 0.0);
        col += vec3(0.35, 0.42, 0.7) * pow(md, 24.0) * 0.6 + vec3(0.2, 0.25, 0.45) * pow(md, 4.0) * 0.25;
        // aurora ribbons
        vec2 q = vDir.xz / max(vDir.y + 0.25, 0.08);
        float band = n(vec2(q.x * 1.2 + uTime * 0.03, q.y * 0.35)) * n(vec2(q.x * 3.1 - uTime * 0.05, q.y * 1.4 + 3.0));
        float a = smoothstep(0.25, 0.75, band) * smoothstep(0.06, 0.3, y) * (1.0 - smoothstep(0.55, 0.9, y));
        a *= smoothstep(-0.2, 0.6, -vDir.z);   // aurora sits in the north, opposite the moon
        col += mix(vec3(0.05, 0.75, 0.45), vec3(0.5, 0.25, 0.9), smoothstep(0.1, 0.5, y)) * a * 0.55;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  sky.add(dome);
  // stars
  const N = 3500, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const v = new THREE.Vector3().randomDirection(); v.y = Math.abs(v.y) * 0.95 + 0.05; v.normalize().multiplyScalar(560);
    pos.set([v.x, v.y, v.z], i * 3); const b = 0.6 + Math.random() * 1.8; col.set([b, b, b * (1.05 + Math.random() * 0.2)], i * 3);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, map: DOT, vertexColors: true, transparent: true, depthWrite: false, fog: false }));
  sky.add(stars);
  // moon
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTexture(), color: new THREE.Color(1.6, 1.6, 1.7), fog: false, depthWrite: false }));
  moon.position.copy(MOON_DIR).multiplyScalar(520); moon.scale.setScalar(70); sky.add(moon);
  sky.userData = { dome, moon };
  return sky;
}
function moonTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const glow = g.createRadialGradient(128, 128, 30, 128, 128, 128); glow.addColorStop(0, 'rgba(220,230,255,0.55)'); glow.addColorStop(1, 'rgba(220,230,255,0)');
  g.fillStyle = glow; g.fillRect(0, 0, 256, 256);
  const d = g.createRadialGradient(118, 116, 4, 128, 128, 44); d.addColorStop(0, '#fffdf2'); d.addColorStop(1, '#d9def0');
  g.fillStyle = d; g.beginPath(); g.arc(128, 128, 42, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(150,160,190,0.35)';
  for (const [x, y, r] of [[112, 118, 9], [140, 108, 6], [136, 140, 11], [114, 146, 5], [150, 128, 4]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ------------------------------------------------------------------ snowfall around the camera
export function buildSnow(scene, count) {
  const R = 40, H = 30;
  const pos = new Float32Array(count * 3), spd = new Float32Array(count);
  for (let i = 0; i < count; i++) { pos.set([(Math.random() - 0.5) * 2 * R, Math.random() * H, (Math.random() - 0.5) * 2 * R], i * 3); spd[i] = 0.6 + Math.random() * 1.2; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.16, map: DOT, transparent: true, depthWrite: false, color: '#ffffff', opacity: 0.9 }));
  pts.frustumCulled = false; scene.add(pts);
  return (dt, t, cam) => {
    const a = g.attributes.position.array;
    for (let i = 0; i < count; i++) {
      const k = i * 3;
      a[k + 1] -= spd[i] * dt; a[k] += Math.sin(t * 0.7 + i) * 0.25 * dt; a[k + 2] += Math.cos(t * 0.5 + i * 0.3) * 0.2 * dt;
      // wrap around the camera
      let dx = a[k] - cam.position.x, dy = a[k + 1] - cam.position.y, dz = a[k + 2] - cam.position.z;
      if (dy < -H / 2) a[k + 1] += H; else if (dy > H / 2) a[k + 1] -= H;
      if (dx < -R) a[k] += 2 * R; else if (dx > R) a[k] -= 2 * R;
      if (dz < -R) a[k + 2] += 2 * R; else if (dz > R) a[k + 2] -= 2 * R;
    }
    g.attributes.position.needsUpdate = true;
  };
}

// ------------------------------------------------------------------ puffs (train steam, chimney smoke)
export function buildPuffs(scene, max = 260) {
  const pos = new Float32Array(max * 3), size = new Float32Array(max), alpha = new Float32Array(max);
  const life = new Float32Array(max), vel = []; let head = 0;
  for (let i = 0; i < max; i++) { vel.push(new THREE.Vector3()); life[i] = 0; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('size', new THREE.BufferAttribute(size, 1)); g.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { map: { value: DOT }, uScale: { value: innerHeight / 2 } },
    vertexShader: `attribute float size; attribute float alpha; varying float vA; uniform float uScale;
      void main(){ vA = alpha; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = size * uScale / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D map; varying float vA; void main(){ vec4 c = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vec3(0.86,0.88,0.97), c.a * vA); }`,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
  return {
    emit(p, v = new THREE.Vector3(0, 1.5, 0)) { const i = head = (head + 1) % max; pos.set([p.x, p.y, p.z], i * 3); vel[i].copy(v); life[i] = 1; },
    update(dt) {
      for (let i = 0; i < max; i++) {
        if (life[i] <= 0) { alpha[i] = 0; continue; }
        life[i] -= dt * 0.35; const k = i * 3;
        pos[k] += vel[i].x * dt; pos[k + 1] += vel[i].y * dt; pos[k + 2] += vel[i].z * dt; vel[i].multiplyScalar(0.985);
        size[i] = 0.6 + (1 - life[i]) * 2.6; alpha[i] = Math.max(0, life[i]) * 0.55;
      }
      g.attributes.position.needsUpdate = g.attributes.size.needsUpdate = g.attributes.alpha.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ fireworks
export function buildFireworks(scene) {
  const MAX = 4000;
  const pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3), vel = new Float32Array(MAX * 3), life = new Float32Array(MAX);
  let head = 0;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.9, map: DOT, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  pts.frustumCulled = false; scene.add(pts);
  const palette = ['#ffd36b', '#ff5a5a', '#6bffb0', '#7fb6ff', '#ff8be0', '#ffffff'].map(c => new THREE.Color(c));
  let timer = 0;
  function burst(c) {
    const color = palette[Math.floor(Math.random() * palette.length)];
    const n = 160;
    for (let j = 0; j < n; j++) {
      const i = head = (head + 1) % MAX, v = new THREE.Vector3().randomDirection().multiplyScalar(7 + Math.random() * 3);
      pos.set([c.x, c.y, c.z], i * 3); vel.set([v.x, v.y, v.z], i * 3); life[i] = 1 + Math.random() * 0.4;
    }
    pts.userData.color = color;
    for (let j = 0; j < n; j++) { const i = (head - j + MAX) % MAX; col.set([color.r * 3, color.g * 3, color.b * 3], i * 3); }
  }
  return {
    update(dt, active, center) {
      if (active) { timer -= dt; if (timer <= 0) { timer = 0.45 + Math.random() * 0.7; burst(center.clone().add(new THREE.Vector3((Math.random() - 0.5) * 60, 22 + Math.random() * 18, (Math.random() - 0.5) * 30))); } }
      for (let i = 0; i < MAX; i++) {
        if (life[i] <= 0) continue; const k = i * 3; life[i] -= dt * 0.75;
        vel[k + 1] -= 4 * dt; vel[k] *= 0.985; vel[k + 1] *= 0.985; vel[k + 2] *= 0.985;
        pos[k] += vel[k] * dt; pos[k + 1] += vel[k + 1] * dt; pos[k + 2] += vel[k + 2] * dt;
        const f = Math.max(0, life[i]) ** 1.5; col[k] *= 0.985; col[k + 1] *= 0.985; col[k + 2] *= 0.985;
        if (life[i] <= 0) { pos[k + 1] = -999; }
        if (f < 0.02) { col[k] = col[k + 1] = col[k + 2] = 0; }
      }
      g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ wish lanterns
export function buildWishes(scene) {
  const list = [];
  function add(text, start, { instant = false } = {}) {
    const o = glowify(get('holiday/lantern-hanging', { s: 1.4 }), 4, 0.1);
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb35c').multiplyScalar(5) }));
    light.position.y = 0.45; o.add(light);
    o.position.copy(start); scene.add(o);
    const w = { o, text, t: instant ? 30 + Math.random() * 60 : 0, start: start.clone(), drift: new THREE.Vector3((Math.random() - 0.5) * 0.8, 0, (Math.random() - 0.5) * 0.8), ph: Math.random() * 6 };
    list.push(w); return w;
  }
  function update(dt) {
    for (const w of list) {
      w.t += dt; const rise = Math.min(w.t * 1.6, 60 + w.ph * 4);
      w.o.position.set(w.start.x + w.drift.x * w.t + Math.sin(w.t * 0.8 + w.ph) * 0.6, w.start.y + rise, w.start.z + w.drift.z * w.t);
      w.o.rotation.z = Math.sin(w.t * 1.3 + w.ph) * 0.1;
    }
  }
  return { add, update, list };
}
