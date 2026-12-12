import * as THREE from 'three';
import { get } from './assets.js';

const H = 'holiday/';
const PI = Math.PI;
// rotation that moves a piece authored on the cell's +z edge to a given side
const SIDE = { front: 0, right: PI / 2, back: PI, left: -PI / 2 };

/**
 * Snowy log cabin made from holiday-kit modular pieces.
 * w = cells along x (1 or 2), d = cells along z. Front faces +z.
 */
export function cabin({ porch = Math.random() > 0.5, w = 2, d = 2, door = 0, windows = 'a', wreath = true, chimney = true, glow = '#ffb85c' } = {}) {
  const g = new THREE.Group();
  const x0 = -(w - 1) / 2, z0 = -(d - 1) / 2;
  const win = [`${H}cabin-window-${windows}`];
  const piece = (n, x, z, ry, y = 0) => get(n, { x, y, z, ry, parent: g });
  for (let i = 0; i < w; i++) {
    const x = x0 + i;
    // front + back walls
    const wallPiece = piece(i === door ? (porch ? `${H}cabin-overhang-door-rotate` : `${H}cabin-door-rotate`) : (wreath && i !== door && w > 1 ? `${H}cabin-wall-wreath` : win[0]), x, z0 + (d - 1), SIDE.front);
    if (i === door) g.userData.door = wallPiece;
    piece(i % 2 ? `${H}cabin-wall` : win[0], x, z0, SIDE.back);
  }
  for (let j = 0; j < d; j++) {
    const z = z0 + j;
    piece(j % 2 === 0 ? win[0] : `${H}cabin-wall`, x0 + w - 1, z, SIDE.right);
    piece(j % 2 === 1 ? win[0] : `${H}cabin-wall`, x0, z, SIDE.left);
  }
  // corners
  piece(`${H}cabin-corner`, x0, z0 + d - 1, 0);
  piece(`${H}cabin-corner`, x0 + w - 1, z0 + d - 1, PI / 2);
  piece(`${H}cabin-corner`, x0 + w - 1, z0, PI);
  piece(`${H}cabin-corner`, x0, z0, -PI / 2);
  // roof: ridge along z
  for (let j = 0; j < d; j++) {
    const z = z0 + j;
    if (w === 1) {
      piece(`${H}cabin-roof-snow-point`, x0, z, 0, 1);
    } else {
      const chim = chimney && j === Math.floor(d / 2);
      piece(chim ? `${H}cabin-roof-snow-chimney` : `${H}cabin-roof-snow`, x0 + 1, z, 0, 1);
      piece(`${H}cabin-roof-snow`, x0, z, PI, 1);
    }
  }
  // gables
  if (w === 1) {
    piece(`${H}cabin-wall-roof-center`, x0, z0 + d - 1, SIDE.front, 1);
    piece(`${H}cabin-wall-roof-center`, x0, z0, SIDE.back, 1);
  } else {
    piece(`${H}cabin-wall-roof`, x0 + 1, z0 + d - 1, SIDE.front, 1);
    piece(`${H}cabin-wall-roof`, x0, z0 + d - 1, SIDE.front, 1).scale.x = -1;
    piece(`${H}cabin-wall-roof`, x0, z0, SIDE.back, 1);
    piece(`${H}cabin-wall-roof`, x0 + 1, z0, SIDE.back, 1).scale.x = -1;
  }
  // warm interior glow: an emissive box just inside the walls lights every window
  const inner = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.9, d - 0.1),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(glow).multiplyScalar(1.5) }));
  inner.position.y = 0.48; inner.userData.glow = true; g.add(inner);
  return g;
}
