import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as skClone } from 'three/examples/jsm/utils/SkeletonUtils.js';

const loader = new GLTFLoader();
const cache = new Map();
export const manager = { total: 0, done: 0, onProgress: null };

export function preload(names) {
  return Promise.all([...new Set(names)].map(load));
}
export function load(name) {
  if (cache.has(name)) return cache.get(name);
  manager.total++;
  const p = new Promise((res, rej) => loader.load(`${import.meta.env.BASE_URL}models/${name}.glb`, g => {
    g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    manager.done++; manager.onProgress?.(manager.done / manager.total);
    res(g);
  }, undefined, e => { console.warn('missing model', name); manager.done++; rej(e); }));
  cache.set(name, p);
  return p;
}
const ready = new Map();
export async function preloadAll(names) { await Promise.all([...new Set(names)].map(async n => ready.set(n, await load(n)))); }

/** Synchronous clone of a preloaded model. */
export function get(name, { x = 0, y = 0, z = 0, ry = 0, s = 1, parent } = {}) {
  const g = ready.get(name);
  if (!g) throw new Error('not preloaded: ' + name);
  const o = g.animations?.length ? skClone(g.scene) : g.scene.clone(true);
  o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s);
  if (g.animations?.length) o.userData.clips = g.animations;
  parent?.add(o);
  return o;
}
