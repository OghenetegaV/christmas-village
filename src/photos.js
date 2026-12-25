// Memory photos: round glowing ornaments on the giant tree + framed pictures along the market.
import * as THREE from 'three';

const loader = new THREE.TextureLoader(); loader.setCrossOrigin('anonymous');
const gold = new THREE.MeshStandardMaterial({ color: '#e8b64c', metalness: 0.85, roughness: 0.3, emissive: '#5a3a00', emissiveIntensity: 0.4 });
const wood = new THREE.MeshStandardMaterial({ color: '#7a4a2a', roughness: 0.8 });

let group = null;
const swing = [];
const hits = [];      // clickable photo meshes: { mesh, i, root }
let photoList = [];
const ray = new THREE.Raycaster();

/** Square-crop a texture so any photo fills a round or square frame. */
function cover(tex, aspect = 1) {
  const img = tex.image, a = img.width / img.height;
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  if (a > aspect) { tex.repeat.set(aspect / a, 1); tex.offset.set((1 - aspect / a) / 2, 0); }
  else { tex.repeat.set(1, a / aspect); tex.offset.set(0, (1 - a / aspect) / 2); }
  tex.needsUpdate = true; return tex;
}
function photoMat(tex) {
  return new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.32, roughness: 0.6 });
}

export function setPhotos(scene, urls = []) {
  if (group) { scene.remove(group); group.traverse(o => { o.geometry?.dispose(); if (o.material?.map) o.material.map.dispose(); }); }
  group = new THREE.Group(); scene.add(group); swing.length = 0; hits.length = 0;
  const list = urls.filter(Boolean).slice(0, 8);
  photoList = list;
  if (!list.length) return;

  // ---- ornaments on the giant tree (tree at origin, ~14 high, ~3.8 base radius). Spread over the side facing Main Street.
  const spots = [[3.2, 0.0], [4.8, -0.55], [4.6, 0.6], [6.6, 0.1], [8.2, -0.5], [8.0, 0.55], [9.9, 0.05], [2.9, 1.1]];
  list.forEach((url, i) => {
    const [y, a] = spots[i % spots.length];
    const r = 3.9 * (1 - y / 15.5) + 0.55;
    const orn = new THREE.Group();
    orn.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
    orn.rotation.y = a;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.62, 40), photoMat(new THREE.Texture()));
    disc.position.z = 0.03;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.07, 10, 40), gold);
    const back = new THREE.Mesh(new THREE.CircleGeometry(0.66, 40), gold); back.rotation.y = Math.PI;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.16, 12), gold); cap.position.y = 0.72;
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.015, 6, 16), gold); hook.position.y = 0.84;
    orn.add(disc, ring, back, cap, hook); group.add(orn);
    hits.push({ mesh: disc, i, root: orn }, { mesh: ring, i, root: orn });
    swing.push([orn, a, i * 1.7]);
    loader.load(url, t => { disc.material.map = disc.material.emissiveMap = cover(t, 1); disc.material.needsUpdate = true; });
  });

  // ---- framed memories along the market street, angled toward the camera coming from the square
  list.slice(0, 6).forEach((url, i) => {
    const side = i % 2 ? 1 : -1, z = -13 - Math.floor(i / 2) * 4.6;
    const f = new THREE.Group(); f.position.set(side * 2.45, 0, z); f.rotation.y = side * -0.55;
    // two legs set behind the frame, so the wood never crosses the photo
    const legs = [-0.55, 0.55].map(x => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.9, 0.1), wood); l.position.set(x, 1.45, -0.12); return l; });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2, 0.08), gold); frame.position.y = 2.35;
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 1.02), photoMat(new THREE.Texture())); pic.position.set(0, 2.35, 0.045);
    const snow = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.08, 0.16), new THREE.MeshStandardMaterial({ color: '#f4f7ff' })); snow.position.y = 2.99;
    f.add(...legs, frame, pic, snow); group.add(f);
    hits.push({ mesh: pic, i, root: f }, { mesh: frame, i, root: f });
    loader.load(url, t => { pic.material.map = pic.material.emissiveMap = cover(t, 1.32 / 1.02); pic.material.needsUpdate = true; });
  });
}

let hovered = null;
export function updatePhotos(t) {
  for (const [o, a, ph] of swing) { o.rotation.z = Math.sin(t * 1.2 + ph) * 0.06; o.rotation.y = a + Math.sin(t * 0.7 + ph) * 0.08; }
  for (const h of hits) { const k = h.root === hovered ? 1.12 : 1; h.root.scale.lerp(new THREE.Vector3(k, k, k), 0.18); }
}

/** Which photo (if any) is under a screen point. x, y are client pixels. */
export function photoAt(x, y, camera) {
  if (!hits.length) return null;
  ray.setFromCamera({ x: x / innerWidth * 2 - 1, y: -(y / innerHeight) * 2 + 1 }, camera);
  const hit = ray.intersectObjects(hits.map(h => h.mesh), false)[0];
  if (!hit || hit.distance > 40) return null;
  const h = hits.find(h => h.mesh === hit.object);
  return { i: h.i, root: h.root, list: photoList };
}
export function setHover(root) { hovered = root || null; }
