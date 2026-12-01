// The sea and the islands: terrain with hills and mountains, textured props (trees, houses, crates, ...),
// decorations around houses and on the beaches, docks, camps with fires, lava, the water and the storm wall.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { scene, vcMat, mat, glow, GEO, flat, addLight, TIME } from './gfx';
import { PAL } from './palette';
import { ISLANDS, WORLD_R, FACTIONS, type IslandDef } from './data';
import { TEX } from './textures';
import { rng, dist, clamp } from './util';

export const DECK_Y = 1.2;       // pier deck
export const GROUND_Y = 1.0;     // typical ground level (used for loose things)

// ---------- merged, vertex-colored, textured geometry: one draw call per prop ----------

type Piece = THREE.BufferGeometry;
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
// a primitive placed, scaled and rotated, with one color and one texture tile
function pc(tex: number, geo: THREE.BufferGeometry, color: number, x: number, y: number, z: number, sx: number, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0): Piece {
  const g0 = geo.clone();
  m4.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s3.set(sx, sy, sz));
  g0.applyMatrix4(m4);
  const g = g0.index ? g0.toNonIndexed() : g0;
  const n = g.attributes.position.count, c = new THREE.Color(color), col = new Float32Array(n * 3), tx = new Float32Array(n).fill(tex);
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('tex', new THREE.BufferAttribute(tx, 1));
  g.deleteAttribute('uv');
  return g;
}
export function merged(pieces: Piece[]) {
  const g = mergeGeometries(pieces)!;
  pieces.forEach(p => p.dispose());
  g.computeBoundingSphere();
  return g;
}
const cache = new Map<string, THREE.BufferGeometry>();
function cached(key: string, make: () => THREE.BufferGeometry) {
  let g = cache.get(key);
  if (!g) { g = make(); cache.set(key, g); }
  return g;
}
const T = TEX;

// ---------- prop shapes ----------

function palmGeo(variant: number) {
  return cached('palm' + variant, () => {
    const r = rng(variant * 99 + 7), P: Piece[] = [];
    const lean = 0.15 + r() * 0.25, segs = 6;
    let x = 0, y = 0;
    for (let i = 0; i < segs; i++) {
      P.push(pc(T.wood, GEO.cylLo, i % 2 ? 0xb88a5a : 0x9a6a3a, x, y + 0.55, 0, 0.3 - i * 0.025, 1.15, 0.3 - i * 0.025, 0, 0, -lean * (i / segs)));
      x += Math.sin(lean * (i / segs)) * 1.1; y += 1.08;
    }
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2 + r() * 0.4, droop = 0.35 + r() * 0.25;
      P.push(pc(T.leaves, GEO.sphereLo, i % 2 ? PAL.palm : 0x3faa48, x + Math.cos(a) * 1.5, y - 0.35, Math.sin(a) * 1.5, 1.9, 0.16, 0.55, 0, -a, -droop));
      P.push(pc(T.leaves, GEO.sphereLo, 0x2f8a3a, x + Math.cos(a) * 2.6, y - 1.0, Math.sin(a) * 2.6, 0.9, 0.12, 0.38, 0, -a, -droop - 0.5));
    }
    for (let i = 0; i < 3; i++) P.push(pc(T.plain, GEO.sphereLo, 0x7a4a1a, x + Math.cos(i * 2) * 0.3, y - 0.45, Math.sin(i * 2) * 0.3, 0.28));
    return merged(P);
  });
}
function pineGeo(variant: number, dark = false) {
  return cached('pine' + variant + dark, () => {
    const P: Piece[] = [], h = 1 + variant * 0.2;
    P.push(pc(T.wood, GEO.cylLo, PAL.woodDark, 0, 0.9 * h, 0, 0.32, 1.8 * h, 0.32));
    for (let i = 0; i < 4; i++) P.push(pc(T.leaves, GEO.cone, i % 2 ? (dark ? PAL.pineDark : PAL.pine) : (dark ? 0x174a30 : PAL.pineDark),
      0, (1.7 + i * 1.05) * h, 0, (2.3 - i * 0.5) * h, 1.9 * h, (2.3 - i * 0.5) * h, 0, i * 0.4, 0));
    return merged(P);
  });
}
function deadTreeGeo(variant: number) {
  return cached('dead' + variant, () => {
    const P: Piece[] = [], c = 0x5a4a42;
    P.push(pc(T.wood, GEO.cylLo, c, 0, 1.5, 0, 0.26, 3, 0.26));
    P.push(pc(T.wood, GEO.cylLo, c, 0.5, 2.6, 0, 0.12, 1.4, 0.12, 0, 0, -0.8));
    P.push(pc(T.wood, GEO.cylLo, c, -0.4, 2.2, 0.2, 0.1, 1.1, 0.1, 0.3, 0, 0.9));
    if (variant % 2) P.push(pc(T.leaves, GEO.sphereLo, 0x6a8a4a, 0, 3.1, 0, 0.8, 0.5, 0.8));
    else P.push(pc(T.leaves, GEO.sphereLo, 0x7a9a5a, 0.8, 3.0, 0, 0.3, 0.6, 0.3));
    return merged(P);
  });
}
function rockGeo(variant: number, color: number = PAL.rock) {
  return cached('rock' + variant + color, () => merged([
    pc(T.rock, GEO.dodeca, color, 0, 0.5, 0, 1.3, 1.0, 1.1, variant, variant * 2, 0),
    pc(T.rock, GEO.dodeca, PAL.rockDark, 0.9, 0.3, 0.4, 0.6, 0.5, 0.6, 0, variant, 0),
    pc(T.leaves, GEO.sphereLo, 0x5a8a3a, -0.3, 1.25, 0.1, 0.5, 0.12, 0.45),
  ]));
}
function peakGeo(variant: number, R: number, color: number) {
  // a mountain: stacked rough rocks, too steep to climb
  return cached('peak' + variant + R + color, () => {
    const r = rng(variant * 31 + R), P: Piece[] = [];
    for (let i = 0; i < 9; i++) {
      const a = r() * 6.28, d = r() * R * 0.45, s = R * (0.55 - i * 0.035);
      P.push(pc(T.rock, GEO.dodeca, i % 3 ? color : PAL.rockDark, Math.cos(a) * d, s * 0.5 + i * R * 0.12, Math.sin(a) * d, s, s * (1.1 + r() * 0.5), s, r(), r() * 3, r()));
    }
    P.push(pc(T.plain, GEO.cone, 0xf2f6ff, 0, R * 1.55, 0, R * 0.24, R * 0.35, R * 0.24));
    for (let i = 0; i < 6; i++) { const a = r() * 6.28; P.push(pc(T.leaves, GEO.sphereLo, PAL.grassDark, Math.cos(a) * R * 0.8, 0.4, Math.sin(a) * R * 0.8, 1.2, 0.5, 1.2)); }
    return merged(P);
  });
}
// a tall thick bush you can hide in
function hedgeGeo(variant: number, color: number) {
  return cached('hedge' + variant + color, () => {
    const r = rng(variant * 13 + 5), P: Piece[] = [];
    for (let i = 0; i < 7; i++) {
      const a = r() * 6.28, d = r() * 0.9;
      P.push(pc(T.leaves, GEO.sphereLo, i % 3 ? color : 0x2f7a2a, Math.cos(a) * d, 0.9 + r() * 0.7, Math.sin(a) * d, 1.0 + r() * 0.4, 0.85 + r() * 0.4, 1.0 + r() * 0.4, r(), r(), r()));
    }
    for (let i = 0; i < 3; i++) P.push(pc(T.plain, GEO.sphereLo, [0xff5a7a, 0xffffff, 0xffd84a][variant % 3], Math.cos(i * 2.1) * 1.1, 1.3 + i * 0.2, Math.sin(i * 2.1) * 1.1, 0.12));
    return merged(P);
  });
}
function crateGeo() {
  return cached('crate', () => merged([
    pc(T.wood, GEO.box, PAL.woodLight, 0, 0.6, 0, 1.2, 1.2, 1.2),
    pc(T.wood, GEO.box, PAL.woodDark, 0, 0.6, 0, 1.26, 0.16, 1.26),
    pc(T.wood, GEO.box, PAL.woodDark, 0, 0.6, 0, 0.16, 1.26, 1.26),
  ]));
}
function barrelGeo() {
  return cached('barrel', () => merged([
    pc(T.wood, GEO.cyl, PAL.wood, 0, 0.65, 0, 0.55, 1.3, 0.55),
    pc(T.metal, GEO.cyl, PAL.iron, 0, 0.3, 0, 0.58, 0.1, 0.58),
    pc(T.metal, GEO.cyl, PAL.iron, 0, 1.0, 0, 0.58, 0.1, 0.58),
    pc(T.wood, GEO.cyl, PAL.woodDark, 0, 1.31, 0, 0.5, 0.02, 0.5),
  ]));
}
function houseGeo(w: number, d: number, h: number, roof: number, wall: number, variant: number) {
  return cached(`house${w}${d}${h}${roof}${wall}${variant}`, () => {
    const P: Piece[] = [], wood = variant === 2, wallTex = wood ? T.wood : T.brick;
    P.push(pc(T.cobble, GEO.box, PAL.rockDark, 0, -0.6, 0, w + 0.5, 2.0, d + 0.5));             // stone foundation
    P.push(pc(wallTex, GEO.box, wall, 0, h / 2 + 0.3, 0, w, h, d));
    if (!wood) {                                                                               // half-timber beams
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.push(pc(T.wood, GEO.box, PAL.woodDark, sx * w / 2, h / 2 + 0.3, sz * d / 2, 0.28, h, 0.28));
      P.push(pc(T.wood, GEO.box, PAL.woodDark, 0, h + 0.2, d / 2 + 0.02, w + 0.1, 0.25, 0.12));
      P.push(pc(T.wood, GEO.box, PAL.woodDark, 0, h * 0.55, d / 2 + 0.02, w + 0.1, 0.18, 0.1));
    }
    // roof with overhang, ridge beam and tile texture
    const rw = Math.max(w, d) * 0.82;
    P.push(pc(T.roof, GEO.cone4, roof, 0, h + 1.5, 0, rw, 2.6, rw * (d / w > 1.2 ? 1 : 1), 0, Math.PI / 4, 0));
    P.push(pc(T.wood, GEO.box, PAL.woodDark, 0, h + 0.38, 0, w + 0.9, 0.18, d + 0.9));
    // door with frame and step
    P.push(pc(T.wood, GEO.box, 0x5a3418, 0, 1.25, d / 2 + 0.03, 1.2, 1.9, 0.1));
    P.push(pc(T.wood, GEO.box, PAL.woodDark, 0, 2.25, d / 2 + 0.06, 1.5, 0.18, 0.14));
    P.push(pc(T.cobble, GEO.box, PAL.stone, 0, 0.35, d / 2 + 0.5, 1.6, 0.3, 0.8));
    P.push(pc(T.metal, GEO.sphereLo, PAL.gold, 0.4, 1.25, d / 2 + 0.1, 0.07));
    // windows with shutters and a flower box
    for (const sx of [-1, 1]) {
      const wx = sx * w * 0.3;
      P.push(pc(T.window, GEO.box, 0x4a6a9a, wx, h * 0.62 + 0.3, d / 2 + 0.03, 0.8, 0.75, 0.08));
      P.push(pc(T.wood, GEO.box, PAL.woodDark, wx, h * 0.62 + 0.3, d / 2 + 0.06, 0.12, 0.8, 0.08));
      P.push(pc(T.wood, GEO.box, roof, wx - 0.55, h * 0.62 + 0.3, d / 2 + 0.08, 0.3, 0.85, 0.06));
      P.push(pc(T.wood, GEO.box, roof, wx + 0.55, h * 0.62 + 0.3, d / 2 + 0.08, 0.3, 0.85, 0.06));
      P.push(pc(T.wood, GEO.box, PAL.wood, wx, h * 0.62 - 0.2, d / 2 + 0.2, 0.9, 0.22, 0.3));
      for (let k = 0; k < 3; k++) P.push(pc(T.plain, GEO.sphereLo, [0xff5a7a, 0xffd84a, 0xffffff][k], wx - 0.3 + k * 0.3, h * 0.62 - 0.02, d / 2 + 0.22, 0.13));
      // side windows
      P.push(pc(T.window, GEO.box, 0x4a6a9a, sx * (w / 2 + 0.03), h * 0.62 + 0.3, 0, 0.08, 0.75, 0.8));
    }
    if (variant % 2) {
      P.push(pc(T.brick, GEO.box, PAL.rockDark, w * 0.25, h + 2.0, -d * 0.15, 0.6, 2.0, 0.6));     // chimney
      P.push(pc(T.brick, GEO.box, PAL.rock, w * 0.25, h + 3.0, -d * 0.15, 0.75, 0.2, 0.75));
    }
    return merged(P);
  });
}
function towerGeo(color: number) {
  return cached('tower' + color, () => {
    const P: Piece[] = [
      pc(T.brick, GEO.cyl, PAL.stone, 0, 3, 0, 1.8, 6, 1.8),
      pc(T.brick, GEO.cyl, PAL.stone, 0, 6.3, 0, 2.2, 0.6, 2.2),
      pc(T.roof, GEO.cone, color, 0, 7.9, 0, 2.4, 2.8, 2.4),
      pc(T.plain, GEO.box, 0x1a1a2a, 0, 4.5, 1.75, 0.6, 1.0, 0.2),
      pc(T.cloth, GEO.box, color, 0.5, 10.3, 0, 1.2, 0.7, 0.05),
      pc(T.wood, GEO.cylLo, PAL.woodDark, 0, 9.8, 0, 0.06, 1.8, 0.06),
    ];
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; P.push(pc(T.brick, GEO.box, PAL.stone, Math.cos(a) * 2, 6.9, Math.sin(a) * 2, 0.6, 0.6, 0.6, 0, -a, 0)); }
    return merged(P);
  });
}
function wallGeo(len: number) {
  return cached('wall' + len, () => {
    const P: Piece[] = [pc(T.brick, GEO.box, PAL.stone, 0, 1.6, 0, len, 3.6, 1.4)];
    for (let i = 0; i < len / 1.6; i++) P.push(pc(T.brick, GEO.box, PAL.stone, -len / 2 + 0.6 + i * 1.6, 3.7, 0, 0.8, 0.7, 1.4));
    return merged(P);
  });
}
function tentGeo(color: number) {
  return cached('tent' + color, () => merged([
    pc(T.cloth, GEO.cone4, color, 0, 1.4, 0, 2.4, 2.8, 2.4, 0, Math.PI / 4, 0),
    pc(T.plain, GEO.box, 0x2a1a12, 0, 0.8, 1.15, 0.8, 1.4, 0.1),
    pc(T.wood, GEO.cylLo, PAL.woodDark, 0, 3.0, 0, 0.06, 0.6, 0.06),
  ]));
}
function campfireGeo() {
  return cached('fire', () => {
    const P: Piece[] = [pc(T.wood, GEO.box, PAL.woodDark, 0, 0.2, 0, 1.6, 0.25, 0.3, 0, 0.5, 0), pc(T.wood, GEO.box, PAL.woodDark, 0, 0.2, 0, 1.6, 0.25, 0.3, 0, -0.6, 0)];
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; P.push(pc(T.rock, GEO.dodeca, PAL.rock, Math.cos(a) * 1.0, 0.15, Math.sin(a) * 1.0, 0.28)); }
    return merged(P);
  });
}
const flameGeo = new THREE.ConeGeometry(0.45, 1.2, 7).translate(0, 0.6, 0);
function cageGeo() {
  return cached('cage', () => {
    const P: Piece[] = [pc(T.wood, GEO.box, PAL.woodDark, 0, 0.15, 0, 4, 0.3, 4), pc(T.wood, GEO.box, PAL.woodDark, 0, 4.1, 0, 4, 0.3, 4)];
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      P.push(pc(T.metal, GEO.cylLo, PAL.iron, Math.cos(a) * 1.8, 2.1, Math.sin(a) * 1.8, 0.09, 4, 0.09));
    }
    return merged(P);
  });
}
function chestGeo() {
  return cached('chest', () => merged([
    pc(T.wood, GEO.box, PAL.wood, 0, 0.45, 0, 1.4, 0.9, 0.95),
    pc(T.wood, GEO.cyl, PAL.woodLight, 0, 0.95, 0, 0.48, 1.4, 0.48, 0, 0, Math.PI / 2),
    pc(T.metal, GEO.box, PAL.gold, 0, 0.6, 0.5, 0.3, 0.35, 0.1),
    pc(T.metal, GEO.box, PAL.gold, -0.6, 0.6, 0, 0.1, 1.0, 1.0),
    pc(T.metal, GEO.box, PAL.gold, 0.6, 0.6, 0, 0.1, 1.0, 1.0),
  ]));
}
function statueGeo() {
  return cached('statue', () => merged([
    pc(T.brick, GEO.box, PAL.stone, 0, 0.8, 0, 3, 1.6, 3),
    pc(T.metal, GEO.capsule, PAL.gold, 0, 3.1, 0, 1.4, 1.5, 1.0),
    pc(T.metal, GEO.sphere, PAL.gold, 0, 5.0, 0, 0.75),
    pc(T.metal, GEO.cone4, PAL.gold, 0, 5.9, 0, 0.6, 0.7, 0.6),
  ]));
}
function signGeo(color: number) {
  return cached('sign' + color, () => merged([
    pc(T.wood, GEO.cylLo, PAL.woodDark, 0, 1.6, 0, 0.12, 3.2, 0.12),
    pc(T.wood, GEO.box, color, 0, 2.8, 0, 2.2, 1.0, 0.2),
    pc(T.wood, GEO.box, PAL.woodDark, 0, 2.8, 0, 2.4, 1.2, 0.12),
  ]));
}
function cauldronGeo() {
  return cached('cauldron', () => merged([
    pc(T.metal, GEO.sphere, PAL.iron, 0, 0.8, 0, 1.1, 0.8, 1.1),
    pc(T.plain, GEO.cyl, 0x4aff6a, 0, 1.35, 0, 0.9, 0.1, 0.9),
  ]));
}
function mountainGeo(r: number) {
  return cached('mtn' + r, () => merged([
    pc(T.rock, GEO.cone, PAL.ash, 0, r * 0.55, 0, r, r * 1.1, r),
    pc(T.rock, GEO.cone, 0x3a2e36, 0, r * 0.95, 0, r * 0.45, r * 0.4, r * 0.45),
  ]));
}
function palaceGeo() {
  return cached('palace', () => merged([
    pc(T.cobble, GEO.box, PAL.stone, 0, 0.3, 4, 30, 0.8, 26),
    pc(T.brick, GEO.box, PAL.plaster, 0, 4, 0, 26, 8, 16),
    pc(T.metal, GEO.box, PAL.gold, 0, 8.3, 0, 27, 0.6, 17),
    pc(T.roof, GEO.cone4, PAL.roofBlue, 0, 11, 0, 17, 5, 12, 0, Math.PI / 4, 0),
    pc(T.metal, GEO.cyl, PAL.gold, 0, 14, 0, 2.6, 4, 2.6), pc(T.metal, GEO.sphere, PAL.gold, 0, 16.5, 0, 2.4),
    pc(T.cloth, GEO.box, 0xc81a3a, 0, 2.5, 8.05, 5, 5, 0.2),
    ...[-10, -5, 5, 10].map(x => pc(T.brick, GEO.cyl, PAL.white, x, 4, 8.3, 0.7, 8, 0.7)),
    ...[-13, 13].map(x => pc(T.brick, GEO.cyl, PAL.stone, x, 6, -8, 2.5, 12, 2.5)),
    ...[-13, 13].map(x => pc(T.roof, GEO.cone, PAL.roofBlue, x, 13.5, -8, 3, 3, 3)),
    ...[-9, 9].map(x => pc(T.cloth, GEO.box, 0xc81a3a, x, 5, 8.2, 1.6, 5, 0.06)),
  ]));
}
function pierGeo(len: number) {
  return cached('pier' + len, () => {
    const P: Piece[] = [pc(T.wood, GEO.box, PAL.woodLight, 0, DECK_Y - 0.15, len / 2, 4, 0.3, len + 3)];
    for (let i = -1; i <= len; i += 3.5) for (const sx of [-1.9, 1.9]) P.push(pc(T.wood, GEO.cylLo, PAL.woodDark, sx, -0.2, i, 0.25, 3.2, 0.25));
    for (const sx of [-1.95, 1.95]) P.push(pc(T.wood, GEO.box, PAL.woodDark, sx, DECK_Y + 0.6, len / 2, 0.12, 0.12, len));
    for (let i = 0; i <= len; i += 3.5) for (const sx of [-1.95, 1.95]) P.push(pc(T.wood, GEO.box, PAL.woodDark, sx, DECK_Y + 0.3, i, 0.14, 0.7, 0.14));
    // bollards, a rope coil and crates at the end
    for (const sx of [-1.4, 1.4]) P.push(pc(T.wood, GEO.cyl, PAL.woodDark, sx, DECK_Y + 0.35, len - 0.5, 0.25, 0.7, 0.25));
    P.push(pc(T.cloth, GEO.torus, PAL.rope, 1.1, DECK_Y + 0.1, len - 2, 0.35, 0.35, 0.6, Math.PI / 2, 0, 0));
    P.push(pc(T.wood, GEO.box, PAL.woodLight, -1.2, DECK_Y + 0.45, 1.5, 0.9, 0.9, 0.9, 0, 0.3, 0));
    P.push(pc(T.wood, GEO.box, PAL.wood, -1.2, DECK_Y + 1.2, 1.6, 0.6, 0.6, 0.6, 0, 0.8, 0));
    return merged(P);
  });
}

// decorations that only look nice (merged per island)
const DECOR = {
  fence(P: Piece[], x: number, y: number, z: number, len: number, a: number) {
    const n = Math.max(2, Math.round(len / 1.2));
    for (let i = 0; i <= n; i++) {
      const t = i / n - 0.5, px = x + Math.cos(a) * len * t, pz = z + Math.sin(a) * len * t;
      P.push(pc(T.wood, GEO.box, PAL.woodLight, px, y + 0.5, pz, 0.14, 1.0, 0.14));
    }
    for (const h of [0.35, 0.8]) P.push(pc(T.wood, GEO.box, PAL.wood, x, y + h, z, len, 0.1, 0.08, 0, -a, 0));
  },
  lamp(P: Piece[], x: number, y: number, z: number) {
    P.push(pc(T.wood, GEO.cylLo, PAL.woodDark, x, y + 1.3, z, 0.08, 2.6, 0.08));
    P.push(pc(T.metal, GEO.box, PAL.iron, x, y + 2.7, z, 0.4, 0.5, 0.4));
  },
  well(P: Piece[], x: number, y: number, z: number) {
    P.push(pc(T.brick, GEO.cyl, PAL.stone, x, y + 0.5, z, 1.1, 1.0, 1.1));
    P.push(pc(T.plain, GEO.cyl, 0x1a3a5a, x, y + 1.0, z, 0.9, 0.02, 0.9));
    for (const s of [-1, 1]) P.push(pc(T.wood, GEO.box, PAL.woodDark, x + s * 0.9, y + 1.6, z, 0.15, 1.6, 0.15));
    P.push(pc(T.roof, GEO.cone4, PAL.roofRed, x, y + 2.7, z, 1.3, 0.8, 1.3, 0, Math.PI / 4, 0));
    P.push(pc(T.wood, GEO.cyl, PAL.wood, x + 0.5, y + 1.2, z, 0.25, 0.35, 0.25));
  },
  laundry(P: Piece[], x: number, y: number, z: number, a: number) {
    const L = 4, cx = Math.cos(a), cz = Math.sin(a);
    for (const s of [-1, 1]) P.push(pc(T.wood, GEO.cylLo, PAL.woodDark, x + cx * L / 2 * s, y + 1.1, z + cz * L / 2 * s, 0.07, 2.2, 0.07));
    P.push(pc(T.cloth, GEO.box, 0xeeeeee, x, y + 2.1, z, L, 0.03, 0.03, 0, -a, 0));
    const cols = [0xff6a6a, 0x6ab0ff, 0xffffff, 0xffd84a];
    for (let i = 0; i < 4; i++) { const t = (i + 0.5) / 4 - 0.5; P.push(pc(T.cloth, GEO.box, cols[i], x + cx * L * t, y + 1.75, z + cz * L * t, 0.6, 0.7, 0.04, 0, -a, 0)); }
  },
  bench(P: Piece[], x: number, y: number, z: number, a: number) {
    P.push(pc(T.wood, GEO.box, PAL.wood, x, y + 0.5, z, 1.8, 0.12, 0.5, 0, -a, 0));
    for (const s of [-0.7, 0.7]) P.push(pc(T.wood, GEO.box, PAL.woodDark, x + Math.cos(a) * s, y + 0.25, z + Math.sin(a) * s, 0.12, 0.5, 0.45, 0, -a, 0));
  },
  hay(P: Piece[], x: number, y: number, z: number) { P.push(pc(T.grass, GEO.cyl, 0xe8c85a, x, y + 0.45, z, 0.6, 0.9, 0.6, Math.PI / 2, Math.random(), 0)); },
  boat(P: Piece[], x: number, y: number, z: number, a: number) {   // a rowboat upside down on the sand
    P.push(pc(T.wood, GEO.sphere, 0x8a5a3a, x, y + 0.15, z, 1.6, 0.45, 0.65, 0, -a, Math.PI));
    P.push(pc(T.wood, GEO.box, PAL.woodDark, x + Math.cos(a) * 1.5, y + 0.12, z + Math.sin(a) * 1.5, 1.4, 0.06, 0.12, 0, -a + 0.4, 0));
  },
  net(P: Piece[], x: number, y: number, z: number, a: number) {
    for (const s of [-1, 1]) P.push(pc(T.wood, GEO.cylLo, PAL.woodDark, x + Math.cos(a) * s * 1.2, y + 0.9, z + Math.sin(a) * s * 1.2, 0.06, 1.8, 0.06));
    P.push(pc(T.cloth, GEO.box, 0xc8b88a, x, y + 1.1, z, 2.4, 1.2, 0.04, 0, -a, 0));
  },
  shell(P: Piece[], x: number, y: number, z: number) { P.push(pc(T.plain, GEO.cone, Math.random() < 0.5 ? 0xffb0a0 : 0xfff0d8, x, y + 0.08, z, 0.18, 0.16, 0.18)); },
  star(P: Piece[], x: number, y: number, z: number) { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; P.push(pc(T.plain, GEO.box, 0xff7a3a, x + Math.cos(a) * 0.15, y + 0.05, z + Math.sin(a) * 0.15, 0.3, 0.05, 0.1, 0, -a, 0)); } },
  tuft(P: Piece[], x: number, y: number, z: number, c: number) { for (let i = 0; i < 3; i++) P.push(pc(T.grass, GEO.cone4, c, x + (i - 1) * 0.15, y + 0.3, z, 0.08, 0.6, 0.08, (i - 1) * 0.3, 0, (i - 1) * 0.3)); },
  flower(P: Piece[], x: number, y: number, z: number) {
    P.push(pc(T.grass, GEO.cylLo, 0x3a8a2a, x, y + 0.25, z, 0.03, 0.5, 0.03));
    P.push(pc(T.plain, GEO.sphereLo, [0xff5a7a, 0xffd84a, 0xffffff, 0xb86aff, 0xff8a2a][Math.floor(Math.random() * 5)], x, y + 0.55, z, 0.14));
  },
  mushroom(P: Piece[], x: number, y: number, z: number) {
    P.push(pc(T.plain, GEO.cylLo, 0xf2e6cc, x, y + 0.2, z, 0.08, 0.4, 0.08));
    P.push(pc(T.plain, GEO.sphereLo, 0xe0303a, x, y + 0.42, z, 0.25, 0.14, 0.25));
  },
  bones(P: Piece[], x: number, y: number, z: number) {
    P.push(pc(T.plain, GEO.sphereLo, 0xf0ead8, x, y + 0.2, z, 0.22));
    for (let i = 0; i < 2; i++) P.push(pc(T.plain, GEO.cylLo, 0xf0ead8, x + 0.4, y + 0.06, z + i * 0.2 - 0.1, 0.05, 0.6, 0.05, 0, i, Math.PI / 2));
  },
  reed(P: Piece[], x: number, y: number, z: number) { for (let i = 0; i < 4; i++) P.push(pc(T.grass, GEO.cylLo, 0x6a8a3a, x + Math.cos(i * 2) * 0.2, y + 0.6, z + Math.sin(i * 2) * 0.2, 0.03, 1.2, 0.03)); },
  cart(P: Piece[], x: number, y: number, z: number, a: number) {
    P.push(pc(T.wood, GEO.box, PAL.wood, x, y + 0.9, z, 2.2, 0.6, 1.3, 0, -a, 0));
    for (const s of [-1, 1]) P.push(pc(T.wood, GEO.cyl, PAL.woodDark, x - Math.sin(a) * s * 0.75, y + 0.55, z + Math.cos(a) * s * 0.75, 0.55, 0.12, 0.55, Math.PI / 2, -a, 0));
    P.push(pc(T.wood, GEO.box, PAL.woodDark, x + Math.cos(a) * 1.7, y + 0.8, z + Math.sin(a) * 1.7, 1.4, 0.1, 0.1, 0, -a, -0.3));
    P.push(pc(T.wood, GEO.box, PAL.woodLight, x, y + 1.4, z, 0.7, 0.6, 0.7, 0, -a + 0.4, 0));
  },
  torchPost(P: Piece[], x: number, y: number, z: number) {
    P.push(pc(T.wood, GEO.cylLo, PAL.woodDark, x, y + 1.0, z, 0.09, 2.0, 0.09));
    P.push(pc(T.metal, GEO.cylLo, PAL.iron, x, y + 2.05, z, 0.16, 0.2, 0.16));
  },
};

// ---------- props ----------

export type PropKind = 'palm' | 'pine' | 'dead' | 'rock' | 'crate' | 'barrel' | 'house' | 'tavern' | 'bank' | 'shipyard' | 'tower' | 'wall' |
  'tent' | 'fire' | 'cage' | 'chest' | 'statue' | 'sign' | 'cauldron' | 'mountain' | 'palace' | 'bush' | 'peak' | 'well' | 'cart' | 'hedge';

export interface Prop {
  kind: PropKind; obj: THREE.Mesh; x: number; z: number; r: number; h: number;
  alive: boolean; cuttable: boolean; solid: boolean; loot: number; island: Island; respawn: number; tag?: string;
}

// how hard things are to cut: Far Rend needs at least this reach level
export const PROP_TOUGH: Partial<Record<PropKind, number>> = { tower: 2, wall: 2, palace: 3, mountain: 99, peak: 99, rock: 1, statue: 2 };

export interface Spot { kind: 'tavern' | 'bank' | 'shipyard' | 'recruit' | 'boss' | 'dock' | 'dig'; x: number; z: number; r: number; id?: string; }
export interface Camp { x: number; z: number; cleared: number; active: boolean; size: number; tag?: string; }
// where beasts live; kind is a BeastKind
export interface Den { x: number; z: number; kind: string; cleared: number; active: boolean; size: number; id: number; }

// value noise for hills
function hash2(ix: number, iz: number, seed: number) {
  let h = (ix * 374761393 + iz * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x: number, z: number, seed: number) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz, seed), b = hash2(ix + 1, iz, seed), c = hash2(ix, iz + 1, seed), d = hash2(ix + 1, iz + 1, seed);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const HILLS: Record<IslandDef['biome'], number> = { palm: 2.4, pine: 3.6, rock: 4.2, volcano: 3.0, swamp: 0.7, city: 0.6 };

export class Island {
  def: IslandDef; group = new THREE.Group(); props: Prop[] = []; camps: Camp[] = []; spots: Spot[] = [];
  dock = { x: 0, z: 0, a: 0, ex: 0, ez: 0, mx: 0, mz: 0, len: 16 };
  mtnR = 0; wallR = 0; bossX = 0; bossZ = 0;
  flats: { x: number; z: number; r: number }[] = [];      // flattened areas: town, plaza, camps
  dens: Den[] = [];
  fires: { x: number; y: number; z: number }[] = [];       // where flames are drawn
  private k: number[];

  constructor(def: IslandDef) {
    this.def = def;
    const r = rng(def.seed);
    this.k = [r() * 6, r() * 6, r() * 6, 0.1 + r() * 0.06, 0.05 + r() * 0.04, 0.03];
    build(this, r);
    scene.add(this.group);
  }
  rAt(a: number) {
    const [p1, p2, p3, a1, a2, a3] = this.k;
    return this.def.r * (1 + a1 * Math.sin(3 * a + p1) + a2 * Math.sin(5 * a + p2) + a3 * Math.sin(9 * a + p3));
  }
  inside(x: number, z: number) {
    const dx = x - this.def.x, dz = z - this.def.z;
    return this.rAt(Math.atan2(dz, dx)) - Math.hypot(dx, dz);
  }
  onPier(x: number, z: number) {
    const d = this.dock, cx = x - d.x, cz = z - d.z;
    const along = cx * Math.cos(d.a) + cz * Math.sin(d.a), across = -cx * Math.sin(d.a) + cz * Math.cos(d.a);
    return along > -2 && along < d.len && Math.abs(across) < 2;
  }
  // terrain height: beach slope, then hills that flatten around towns, plazas and camps
  height(x: number, z: number) {
    const ins = this.inside(x, z);
    if (ins < 0) return Math.max(-3, 0.25 + ins * 0.35);
    if (ins < 7) return 0.25 + ins / 7 * 0.6;
    const n = vnoise(x * 0.045, z * 0.045, this.def.seed) * 0.65 + vnoise(x * 0.11, z * 0.11, this.def.seed + 7) * 0.35;
    let f = smooth(7, 24, ins);
    for (const fl of this.flats) f = Math.min(f, smooth(fl.r * 0.6, fl.r * 1.4, dist(x, z, fl.x, fl.z)));
    return 0.85 + Math.max(0, n - 0.3) * 2 * HILLS[this.def.biome] * f;
  }
  // ground height where you can walk, or null for water / mountain
  groundY(x: number, z: number): number | null {
    if (this.onPier(x, z)) return DECK_Y;
    if (this.inside(x, z) < 0.3) return null;
    if (this.mtnR && dist(x, z, this.def.x, this.def.z) < this.mtnR) return null;
    return this.height(x, z);
  }
  pos(a: number, frac: number) {
    const rr = this.rAt(a) * frac;
    return { x: this.def.x + Math.cos(a) * rr, z: this.def.z + Math.sin(a) * rr };
  }
}

function groundColors(b: IslandDef['biome']) {
  switch (b) {
    case 'pine': return { a: 0x4a9a3a, b: 0x3a8a40, rock: PAL.rock };
    case 'rock': return { a: 0x8aa068, b: 0x7a9058, rock: 0x8a828c };
    case 'volcano': return { a: 0x8a7a72, b: 0x7a6a66, rock: 0x5a4e54 };
    case 'swamp': return { a: 0x5f8f4a, b: 0x4a7a3a, rock: 0x5a6a5a };
    case 'city': return { a: 0x7ab85a, b: 0x6aa84a, rock: PAL.stone };
    default: return { a: 0x6ac94e, b: 0x58b844, rock: PAL.rock };
  }
}

// the island ground: a polar grid from the center out past the shore, colored and textured per vertex
function terrain(isl: Island) {
  const d = isl.def, N = 120, K = 30, col = groundColors(d.biome);
  const pos: number[] = [], colr: number[] = [], tex: number[] = [], idx: number[] = [];
  const c = new THREE.Color();
  const dx0 = isl.dock.x, dz0 = isl.dock.z;
  for (let j = 0; j <= N; j++) {
    const a = j / N * Math.PI * 2, R = isl.rAt(a);
    for (let k = 0; k <= K + 2; k++) {
      const rr = k <= K ? R * Math.pow(k / K, 0.75) : R + (k - K) * 5;
      const x = d.x + Math.cos(a) * rr, z = d.z + Math.sin(a) * rr;
      const h = isl.height(x, z), ins = R - rr;
      pos.push(x - d.x, h, z - d.z);
      let t: number = TEX.grass, hex = vnoise(x * 0.15, z * 0.15, d.seed + 3) > 0.5 ? col.a : col.b;
      if (ins < 6.5) { t = TEX.sand; hex = ins < 1 ? PAL.sandDark : PAL.sand; }
      else if (h > 3.2 && d.biome !== 'palm') { t = TEX.rock; hex = col.rock; }
      else if (d.biome === 'city' && rr < R * 0.62) { t = TEX.cobble; hex = 0xc8c0b0; }
      else if (vnoise(x * 0.3, z * 0.3, d.seed + 9) > 0.82) { hex = d.biome === 'palm' ? 0xa8d860 : col.b; }
      // a dirt path from the pier into the island
      const pd = distToSeg(x, z, dx0, dz0, d.x, d.z);
      if (pd < 1.8 && ins > 5 && d.biome !== 'city') { t = TEX.dirt; hex = PAL.path; }
      c.setHex(hex);
      colr.push(c.r, c.g, c.b);
      tex.push(t);
    }
  }
  const W = K + 3;
  for (let j = 0; j < N; j++) for (let k = 0; k < K + 2; k++) {
    const a = j * W + k, b = (j + 1) * W + k;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  g.setAttribute('tex', new THREE.Float32BufferAttribute(tex, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, vcMat);
  m.receiveShadow = true;
  return m;
}
function distToSeg(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const vx = bx - ax, vz = bz - az, L = vx * vx + vz * vz || 1;
  const t = clamp(((px - ax) * vx + (pz - az) * vz) / L, 0, 1);
  return Math.hypot(px - ax - vx * t, pz - az - vz * t);
}

// shallow water and moving foam around the shore (unlit, but fogged)
const foamMat = new THREE.ShaderMaterial({
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { time: { value: 0 }, shallow: { value: new THREE.Color(PAL.shallow) }, foam: { value: new THREE.Color(PAL.foam) } }]),
  transparent: true, depthWrite: false, fog: true,
  vertexShader: `varying vec2 vUv;
#include <fog_pars_vertex>
    void main(){
      vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
    }`,
  fragmentShader: `uniform float time; uniform vec3 shallow, foam; varying vec2 vUv;
#include <fog_pars_fragment>
    void main(){
      float t = vUv.y;
      float a = (1.0 - t) * 0.7;
      vec3 c = shallow;
      float wave = 0.2 + 0.09 * sin(time * 1.6 + vUv.x * 50.0);
      float fw = 1.0 - smoothstep(0.0, 0.05, abs(t - wave));
      c = mix(c, foam * 1.3, fw); a = max(a, fw * 0.9);
      float edge = 1.0 - smoothstep(0.0, 0.07, t);
      c = mix(c, foam * 1.2, edge); a = max(a, edge * 0.85);
      gl_FragColor = vec4(c, a);
#include <fog_fragment>
    }`,
});

function foamRing(isl: Island) {
  const N = 120, W = 9, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const a = i / N * Math.PI * 2, rr = isl.rAt(a) - 0.8;
    for (const [dd, t] of [[0, 0], [W, 1]] as const) {
      pos.push(Math.cos(a) * (rr + dd), 0.04, Math.sin(a) * (rr + dd));
      uv.push(i / N, t);
    }
    if (i < N) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, foamMat);
  m.renderOrder = 1;
  return m;
}

export const lavaMat = glow(PAL.lava, 4);
const flameMat = glow(0xff7a1a, 5);
const flameMat2 = glow(0xffe06a, 7);

function build(isl: Island, r: () => number) {
  const d = isl.def, G = isl.group;
  G.position.set(d.x, 0, d.z);

  // dock first: everything else keeps away from it
  const da = d.id === 'gilly' ? 0.6 : Math.atan2(-d.z, -d.x);
  const shore = isl.rAt(da), dock = isl.dock;
  dock.a = da; dock.len = 16;
  dock.x = d.x + Math.cos(da) * (shore - 3); dock.z = d.z + Math.sin(da) * (shore - 3);
  dock.ex = dock.x + Math.cos(da) * (dock.len - 1); dock.ez = dock.z + Math.sin(da) * (dock.len - 1);
  dock.mx = dock.x + Math.cos(da) * (dock.len + 1) - Math.sin(da) * 9; dock.mz = dock.z + Math.sin(da) * (dock.len + 1) + Math.cos(da) * 9;
  isl.spots.push({ kind: 'dock', x: dock.ex, z: dock.ez, r: 4 });
  // flat ground for the town near the pier
  const town = isl.pos(da, d.hub || d.biome === 'city' ? 0.55 : 0.7);
  isl.flats.push({ x: town.x, z: town.z, r: d.r * 0.45 }, { x: dock.x, z: dock.z, r: 12 });
  if (d.biome === 'city') isl.flats.push({ x: d.x, z: d.z, r: d.r * 0.9 });
  // boss plaza on the far side
  if (d.boss) {
    const p = d.biome === 'city' ? { x: d.x, z: d.z } : isl.pos(da + Math.PI, d.biome === 'volcano' ? 0.62 : 0.55);
    isl.bossX = p.x; isl.bossZ = p.z;
    isl.flats.push({ x: p.x, z: p.z, r: 20 });
  }
  // camp places
  const campSpots: { x: number; z: number }[] = [];
  for (let i = 0, tries = 0; i < d.camps && tries < 300; tries++) {
    const a = da + Math.PI + (r() * 2 - 1) * 1.9, p = isl.pos(a, 0.35 + r() * 0.35);
    if (campSpots.some(c => dist(c.x, c.z, p.x, p.z) < 24) || (d.boss && dist(p.x, p.z, isl.bossX, isl.bossZ) < 30) || dist(p.x, p.z, town.x, town.z) < d.r * 0.4) continue;
    if (d.biome === 'volcano' && dist(p.x, p.z, d.x, d.z) < d.r * 0.34 + 10) continue;
    campSpots.push(p); isl.flats.push({ x: p.x, z: p.z, r: 11 }); i++;
  }

  G.add(terrain(isl), foamRing(isl));
  const pier = new THREE.Mesh(pierGeo(dock.len), vcMat);
  pier.position.set(dock.x - d.x, 0, dock.z - d.z);
  pier.rotation.y = Math.PI / 2 - da;
  pier.castShadow = pier.receiveShadow = true;
  G.add(pier);

  const taken: { x: number; z: number; r: number }[] = [];
  const decor: Piece[] = [];
  const gy = (x: number, z: number) => isl.height(x, z);
  const free = (x: number, z: number, rr: number) => {
    if (isl.inside(x, z) < rr + 7.5) return false;
    if (isl.mtnR && dist(x, z, d.x, d.z) < isl.mtnR + rr + 1) return false;
    if (distToSeg(x, z, dock.x - Math.cos(da) * 2, dock.z - Math.sin(da) * 2, dock.x - Math.cos(da) * 24, dock.z - Math.sin(da) * 24) < 3.5 + rr) return false;
    for (const t of taken) if (dist(x, z, t.x, t.z) < t.r + rr) return false;
    return true;
  };
  const add = (kind: PropKind, geo: THREE.BufferGeometry, x: number, z: number, rr: number, h: number, opts: Partial<Prop> = {}, rotY = r() * 6.28, sink = 0.08) => {
    const m = new THREE.Mesh(geo, vcMat);
    m.position.set(x - d.x, (kind === 'mountain' ? 0.85 : gy(x, z)) - sink, z - d.z);
    m.rotation.y = rotY;
    m.castShadow = true; m.receiveShadow = true;
    G.add(m);
    const p: Prop = { kind, obj: m, x, z, r: rr, h, alive: true, cuttable: true, solid: true, loot: 0, island: isl, respawn: 0, ...opts };
    isl.props.push(p);
    taken.push({ x, z, r: rr });
    return p;
  };
  const tryPlace = (n: number, rr: number, fn: (x: number, z: number) => void, minF = 0.05, maxF = 0.95, aC?: number, aW = Math.PI) => {
    for (let i = 0, tries = 0; i < n && tries < n * 30; tries++) {
      const a = aC === undefined ? r() * 6.283 : aC + (r() * 2 - 1) * aW;
      const p = isl.pos(a, minF + r() * (maxF - minF));
      if (!free(p.x, p.z, rr)) continue;
      fn(p.x, p.z); i++;
    }
  };
  const fire = (x: number, y: number, z: number, big = 1) => {
    isl.fires.push({ x, y, z });
    const f1 = new THREE.Mesh(flameGeo, flameMat), f2 = new THREE.Mesh(flameGeo, flameMat2);
    f1.position.set(x - d.x, y, z - d.z); f1.scale.setScalar(big);
    f2.position.set(x - d.x, y, z - d.z); f2.scale.setScalar(big * 0.6);
    f1.userData.flame = f2.userData.flame = Math.random() * 6;
    G.add(f1, f2); flames.push(f1, f2);
    addLight({ x, y: y + 1.2 * big, z, color: 0xff8a3a, intensity: 28 * big, dist: 11 * big, flicker: 1 });
  };

  if (d.biome === 'volcano') {
    isl.mtnR = d.r * 0.34;
    const mt = add('mountain', mountainGeo(isl.mtnR), d.x, d.z, isl.mtnR, 20, { cuttable: false }, 0);
    mt.obj.castShadow = false;   // a cone this big would darken the whole island
    const lava = new THREE.Mesh(new THREE.CylinderGeometry(isl.mtnR * 0.27, isl.mtnR * 0.27, 0.4, 16), lavaMat);
    lava.position.set(0, 0.85 + isl.mtnR * 1.1, 0);
    G.add(lava);
    addLight({ x: d.x, y: isl.mtnR * 1.3, z: d.z, color: 0xff5a1a, intensity: 400, dist: 40, flicker: 0.5 });
    isl.fires.push({ x: d.x, y: 0.85 + isl.mtnR * 1.1, z: d.z });
  }

  const fac = FACTIONS[d.faction];
  const roofs = d.faction === 'none' ? [PAL.roofRed, PAL.roofBlue, PAL.roofGreen, PAL.roofOrange, PAL.roofTeal] : [fac.color, fac.color, PAL.roofRed];
  const walls = d.biome === 'volcano' ? [0xd8c0a8] : [PAL.plaster, 0xf6e0c0, 0xe8d8f0, 0xd8e8f0];

  // houses get a fence, a lamp, flowers, barrels or laundry around them
  const decorateHouse = (x: number, z: number, a: number, w: number, dd: number) => {
    const y = gy(x, z), fx = Math.cos(a), fz = Math.sin(a), sx = -fz, sz = fx;
    const pick = r();
    if (pick < 0.35) DECOR.fence(decor, x + fx * (dd / 2 + 3.2) + sx * 2.5, y, z + fz * (dd / 2 + 3.2) + sz * 2.5, w * 0.6, a + Math.PI / 2);
    else if (pick < 0.55) DECOR.laundry(decor, x - sx * (w / 2 + 1.5), y, z - sz * (w / 2 + 1.5), a);
    else if (pick < 0.7) DECOR.bench(decor, x + fx * (dd / 2 + 1.5) + sx * 2, y, z + fz * (dd / 2 + 1.5) + sz * 2, a + Math.PI / 2);
    if (r() < 0.6) DECOR.lamp(decor, x + fx * (dd / 2 + 1.3) - sx * 1.6, y, z + fz * (dd / 2 + 1.3) - sz * 1.6);
    if (r() < 0.5) DECOR.hay(decor, x + sx * (w / 2 + 1), y, z + sz * (w / 2 + 1));
    for (let i = 0; i < 4; i++) DECOR.flower(decor, x + fx * (dd / 2 + 1 + r()) + sx * (r() - 0.5) * w, y, z + fz * (dd / 2 + 1 + r()) + sz * (r() - 0.5) * w);
  };

  if (d.hub) {
    const place = (kind: PropKind, off: number, frac: number, geo: THREE.BufferGeometry, rr: number, spot: Spot['kind'], signCol: number) => {
      const a = da + off, p = isl.pos(a, frac);
      add(kind, geo, p.x, p.z, rr, 6, { cuttable: false }, Math.PI / 2 - a);
      const sx = p.x + Math.cos(a) * (rr + 1.6), sz = p.z + Math.sin(a) * (rr + 1.6);
      isl.spots.push({ kind: spot, x: sx, z: sz, r: 3.2 });
      add('sign', signGeo(signCol), sx + Math.cos(a + 1.57) * 2.5, sz + Math.sin(a + 1.57) * 2.5, 0.5, 3, { solid: false }, Math.PI / 2 - a);
      // two lanterns at the door that really glow
      for (const s of [-1, 1]) {
        const lx = sx + Math.cos(a + 1.57) * s * 1.4 - Math.cos(a) * 0.8, lz = sz + Math.sin(a + 1.57) * s * 1.4 - Math.sin(a) * 0.8;
        DECOR.lamp(decor, lx, gy(lx, lz), lz);
        const bulb = new THREE.Mesh(GEO.sphereLo, glow(0xffc06a, 5)); bulb.scale.setScalar(0.16);
        bulb.position.set(lx - d.x, gy(lx, lz) + 2.7, lz - d.z); G.add(bulb);
        addLight({ x: lx, y: gy(lx, lz) + 2.6, z: lz, color: 0xffb060, intensity: 14, dist: 8, flicker: 0.25 });
      }
      decorateHouse(p.x, p.z, a, rr * 2, rr * 1.6);
    };
    place('tavern', 0.38, 0.55, houseGeo(9, 7, 4.5, PAL.roofRed, PAL.woodLight, 2), 4.6, 'tavern', PAL.roofRed);
    place('bank', -0.38, 0.55, houseGeo(8, 7, 5, PAL.gold, PAL.stone, 0), 4.4, 'bank', PAL.gold);
    const sa = da + 0.75, sp = isl.pos(sa, 0.8);
    add('shipyard', houseGeo(7, 6, 3.5, PAL.woodDark, PAL.wood, 2), sp.x, sp.z, 3.8, 5, { cuttable: false }, Math.PI / 2 - sa);
    isl.spots.push({ kind: 'shipyard', x: sp.x + Math.cos(sa) * 5.5, z: sp.z + Math.sin(sa) * 5.5, r: 3.2 });
    // a well in the town square
    const w = isl.pos(da, 0.42);
    if (free(w.x, w.z, 1.5)) { add('well', cached('wellp', () => { const P: Piece[] = []; DECOR.well(P, 0, 0, 0); return merged(P); }), w.x, w.z, 1.2, 2.5, { loot: 15 }); }
  }

  if (d.boss) {
    isl.spots.push({ kind: 'boss', x: isl.bossX, z: isl.bossZ, r: 26, id: d.boss });
    taken.push({ x: isl.bossX, z: isl.bossZ, r: 15 });
    if (d.biome === 'city') {
      add('palace', palaceGeo(), d.x - Math.cos(da) * 26, d.z - Math.sin(da) * 26, 13, 16, { cuttable: true, tag: 'palace' }, Math.PI / 2 - da);
    } else {
      for (let i = 0; i < 6; i++) {
        const b = i / 6 * Math.PI * 2, x = isl.bossX + Math.cos(b) * 16, z = isl.bossZ + Math.sin(b) * 16;
        add('tower', towerGeo(fac.color), x, z, 2, 8, { cuttable: true });
        if (i % 2 === 0) { DECOR.torchPost(decor, x + Math.cos(b) * -3, gy(x, z), z + Math.sin(b) * -3); fire(x + Math.cos(b) * -3, gy(x, z) + 2.15, z + Math.sin(b) * -3, 0.45); }
      }
    }
  }

  if (d.biome === 'city') {
    isl.wallR = d.r * 0.5;
    const N = 28;
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2;
      if (Math.abs(Math.atan2(Math.sin(a - da), Math.cos(a - da))) < 0.16) continue;
      const x = d.x + Math.cos(a) * isl.wallR, z = d.z + Math.sin(a) * isl.wallR, seg = 2 * Math.PI * isl.wallR / N;
      add('wall', wallGeo(Math.round(seg)), x, z, seg / 2, 4, { cuttable: true }, Math.PI / 2 - a);
      if (i % 4 === 0) add('tower', towerGeo(PAL.roofBlue), x, z, 2, 8, { cuttable: true });
    }
    add('statue', statueGeo(), d.x + Math.cos(da) * 30, d.z + Math.sin(da) * 30, 2, 6, { cuttable: true, loot: 400 }, Math.PI / 2 - da);
  }

  if (d.id === 'kettle') {
    const a = da + 1.2, p = isl.pos(a, 0.4);
    add('house', houseGeo(6, 5, 3.5, PAL.roofPurple, 0x8a7a5a, 2), p.x, p.z, 3.6, 5, {}, Math.PI / 2 - a);
    const c = isl.pos(a, 0.22);
    add('cauldron', cauldronGeo(), c.x, c.z, 1.2, 1.5, { cuttable: false });
    fire(c.x, gy(c.x, c.z) - 0.1, c.z, 0.6);
    addLight({ x: c.x, y: gy(c.x, c.z) + 1.8, z: c.z, color: 0x6aff7a, intensity: 18, dist: 9, flicker: 0.4 });
    isl.spots.push({ kind: 'recruit', x: c.x + Math.cos(da) * 3, z: c.z + Math.sin(da) * 3, r: 3.5, id: 'brine' });
  }
  if (d.id === 'brinehook' || d.id === 'velvet') {
    const a = da - 0.9, p = isl.pos(a, 0.42);
    taken.push({ x: p.x, z: p.z, r: 5 });
    isl.spots.push({ kind: 'recruit', x: p.x, z: p.z, r: 4, id: d.id === 'brinehook' ? 'vex' : 'dora' });
  }

  // mountains: high rocky peaks you walk around
  if (d.biome === 'rock' || d.biome === 'pine' || (d.biome === 'palm' && d.r > 50)) {
    const n = d.biome === 'palm' ? 1 : d.r > 50 ? 2 : 1;
    tryPlace(n, d.r * 0.16 + 4, (x, z) => {
      const R = d.r * 0.14 + 3;
      add('peak', peakGeo(Math.floor(r() * 3), Math.round(R), d.biome === 'pine' ? 0x8a8a92 : 0xa09088), x, z, R * 0.85, R * 2, { cuttable: false });
    }, 0.2, 0.6, da + Math.PI, 1.6);
  }

  // town houses around the pier
  tryPlace(d.houses, 4.2, (x, z) => {
    const a = Math.atan2(z - d.z, x - d.x);
    const w = 5 + Math.floor(r() * 3), dd = 4 + Math.floor(r() * 3), h = 3 + Math.floor(r() * 2);
    add('house', houseGeo(w, dd, h, roofs[Math.floor(r() * roofs.length)], walls[Math.floor(r() * walls.length)], Math.floor(r() * 3)), x, z, Math.max(w, dd) * 0.55, h + 2,
      { loot: 20 }, Math.PI / 2 - a, 0);
    decorateHouse(x, z, a, w, dd);
  }, d.biome === 'city' ? 0.12 : 0.25, d.biome === 'city' ? 0.92 : 0.85, da, d.hub || d.biome === 'city' ? Math.PI : 1.1);

  // camps: tents, a fire, torches, crates
  for (const p of campSpots) {
    const a = Math.atan2(p.z - d.z, p.x - d.x);
    const camp: Camp = { x: p.x, z: p.z, cleared: 0, active: false, size: 3 + d.danger + Math.floor(r() * 2) };
    isl.camps.push(camp);
    taken.push({ x: p.x, z: p.z, r: 3 });
    add('fire', campfireGeo(), p.x, p.z, 0.9, 1, { cuttable: false, solid: false });
    fire(p.x, gy(p.x, p.z) + 0.1, p.z, 1);
    for (let j = 0; j < 2; j++) {
      const b = a + 1.2 + j * 2.2;
      add('tent', tentGeo(fac.color), p.x + Math.cos(b) * 5, p.z + Math.sin(b) * 5, 1.8, 3, { loot: 15 });
    }
    for (let j = 0; j < 2; j++) {
      const b = a + j * Math.PI, x = p.x + Math.cos(b) * 7, z = p.z + Math.sin(b) * 7;
      DECOR.torchPost(decor, x, gy(x, z), z);
      fire(x, gy(x, z) + 2.15, z, 0.4);
    }
    for (let j = 0; j < 4; j++) {
      const b = r() * 6.28, x = p.x + Math.cos(b) * 8, z = p.z + Math.sin(b) * 8;
      if (free(x, z, 0.8)) add(j % 2 ? 'barrel' : 'crate', j % 2 ? barrelGeo() : crateGeo(), x, z, 0.8, 1.3, { loot: 10 + Math.floor(r() * 20) });
    }
    if (d.biome === 'rock' || d.biome === 'volcano') for (let j = 0; j < 3; j++) DECOR.bones(decor, p.x + (r() - 0.5) * 12, gy(p.x, p.z), p.z + (r() - 0.5) * 12);
  }
  if (d.recruit === 'bo' && isl.camps[0]) {
    const c = isl.camps[0], x = c.x + 3.5, z = c.z - 3.5;
    add('cage', cageGeo(), x, z, 2.1, 4.2, { tag: 'cage', loot: 0 }, 0);
    c.tag = 'cage';
    isl.spots.push({ kind: 'recruit', x, z, r: 4, id: 'bo' });
  }

  // crates, barrels and carts near houses
  tryPlace(Math.ceil(d.houses * 0.8) + 3, 0.8, (x, z) => {
    const c = r() < 0.5;
    add(c ? 'crate' : 'barrel', c ? crateGeo() : barrelGeo(), x, z, 0.8, 1.3, { loot: 8 + Math.floor(r() * 18) });
  }, 0.2, 0.9, da, 1.4);
  tryPlace(Math.ceil(d.houses / 5), 1.8, (x, z) => {
    add('cart', cached('cartp', () => { const P: Piece[] = []; DECOR.cart(P, 0, 0, 0, 0); return merged(P); }), x, z, 1.4, 1.8, { loot: 20 });
  }, 0.25, 0.8, da, 1.2);

  // trees by biome
  const tree = (x: number, z: number) => {
    const vv = Math.floor(r() * 3);
    switch (d.biome) {
      case 'palm': add('palm', palmGeo(vv), x, z, 0.7, 7); break;
      case 'pine': add('pine', pineGeo(vv, r() < 0.4), x, z, 0.9, 6); break;
      case 'city': add(r() < 0.5 ? 'palm' : 'pine', r() < 0.5 ? palmGeo(vv) : pineGeo(vv), x, z, 0.8, 6); break;
      case 'swamp': add('dead', deadTreeGeo(vv), x, z, 0.6, 3.5); break;
      default: r() < 0.6 ? add('dead', deadTreeGeo(vv), x, z, 0.6, 3.5) : add('pine', pineGeo(vv, true), x, z, 0.9, 6);
    }
  };
  tryPlace(d.trees, 1.4, tree, 0.05, 0.97);
  tryPlace(Math.ceil(d.r / 6) + (d.biome === 'rock' || d.biome === 'volcano' ? 8 : 0), 1.6, (x, z) => {
    add('rock', rockGeo(Math.floor(r() * 3), d.biome === 'volcano' ? 0x5a4e56 : PAL.rock), x, z, 1.5, 1.5, { loot: 0 });
  }, 0.1, 0.97);

  // beast dens: inland ones away from the town, beach ones on the sand
  const DEN: Record<IslandDef['biome'], [string, string][]> = {
    palm: [['boar', 'in'], ['crab', 'beach'], ['ape', 'in'], ['boar', 'in']],
    pine: [['wolf', 'in'], ['boar', 'in'], ['wolf', 'in'], ['crab', 'beach']],
    rock: [['tortoise', 'in'], ['hound', 'beach'], ['wolf', 'in'], ['hound', 'beach']],
    volcano: [['salamander', 'in'], ['salamander', 'in'], ['crab', 'beach']],
    swamp: [['toad', 'in'], ['wolf', 'in'], ['toad', 'in']],
    city: [['crab', 'beach'], ['ape', 'in']],
  };
  if (!d.hub) {
    const list = DEN[d.biome].slice(0, d.r > 55 ? 4 : d.r > 35 ? 3 : 2);
    for (const [kind, where] of list) {
      for (let tries = 0; tries < 60; tries++) {
        const a = r() * 6.283;
        const p = where === 'beach' ? (() => { const R = isl.rAt(a) - 4; return { x: d.x + Math.cos(a) * R, z: d.z + Math.sin(a) * R }; })() : isl.pos(a, 0.3 + r() * 0.5);
        if (dist(p.x, p.z, town.x, town.z) < d.r * 0.35 || dist(p.x, p.z, dock.x, dock.z) < 18) continue;
        if (isl.camps.some(c => dist(c.x, c.z, p.x, p.z) < 18) || isl.dens.some(c => dist(c.x, c.z, p.x, p.z) < 16)) continue;
        if (isl.groundY(p.x, p.z) === null) continue;
        isl.dens.push({ x: p.x, z: p.z, kind, cleared: 0, active: false, size: 0, id: Math.floor(r() * 1e9) });
        if (where !== 'beach') for (let k = 0; k < 4; k++) DECOR.bones(decor, p.x + (r() - 0.5) * 6, gy(p.x, p.z), p.z + (r() - 0.5) * 6);
        break;
      }
    }
  }

  // hiding bushes, in little groups
  const hedgeCol = d.biome === 'swamp' ? 0x4a7a3a : d.biome === 'volcano' ? 0x6a7a4a : d.biome === 'pine' ? 0x3a8a3a : 0x48a83a;
  const groups = { palm: 9, pine: 11, swamp: 10, rock: 5, volcano: 3, city: 6 }[d.biome];
  for (let gi = 0, tries = 0; gi < groups && tries < 200; tries++) {
    const p = isl.pos(r() * 6.283, 0.15 + r() * 0.75);
    if (!free(p.x, p.z, 4)) continue;
    const n = 2 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) {
      const x = p.x + (r() - 0.5) * 5, z = p.z + (r() - 0.5) * 5;
      if (free(x, z, 1.2)) add('hedge', hedgeGeo(Math.floor(r() * 3), hedgeCol), x, z, 1.5, 2.2, { solid: false, loot: 0 });
    }
    gi++;
  }

  // the beach: boats, nets, shells, starfish, driftwood
  for (let i = 0; i < Math.ceil(d.r / 4); i++) {
    const a = r() * 6.283, R = isl.rAt(a) - 2.5 - r() * 3, x = d.x + Math.cos(a) * R, z = d.z + Math.sin(a) * R;
    if (isl.onPier(x, z) || dist(x, z, dock.x, dock.z) < 5) continue;
    const y = gy(x, z), k = r();
    if (k < 0.1) DECOR.boat(decor, x, y, z, a + 1.57);
    else if (k < 0.18 && d.biome !== 'volcano') DECOR.net(decor, x, y, z, a + 1.57);
    else if (k < 0.5) DECOR.shell(decor, x, y, z);
    else if (k < 0.65) DECOR.star(decor, x, y, z);
    else decor.push(pc(T.wood, GEO.cylLo, 0xb8a080, x, y + 0.1, z, 0.12, 1.6, 0.12, Math.PI / 2, r() * 3, 0));
  }
  // grass tufts, flowers, bushes, mushrooms, reeds, small stones
  const bc = d.biome === 'swamp' ? 0x4a7a3a : d.biome === 'volcano' ? 0x7a5a4a : PAL.grassDark;
  for (let i = 0, t = 0; i < d.r * 2.2 && t < 1500; t++) {
    const p = isl.pos(r() * 6.283, 0.08 + r() * 0.85);
    if (!free(p.x, p.z, 0.3)) continue;
    const y = gy(p.x, p.z), k = r();
    if (d.biome === 'city' && dist(p.x, p.z, d.x, d.z) < d.r * 0.6 && k < 0.7) { i++; continue; }
    if (k < 0.35) DECOR.tuft(decor, p.x, y, p.z, d.biome === 'volcano' ? 0x8a7a5a : 0x5aa83a);
    else if (k < 0.5 && d.biome !== 'volcano') DECOR.flower(decor, p.x, y, p.z);
    else if (k < 0.62) decor.push(pc(T.leaves, GEO.sphereLo, bc, p.x, y + 0.35, p.z, 0.9, 0.6, 0.9));
    else if (k < 0.7 && (d.biome === 'pine' || d.biome === 'swamp')) DECOR.mushroom(decor, p.x, y, p.z);
    else if (k < 0.8 && d.biome === 'swamp') DECOR.reed(decor, p.x, y, p.z);
    else if (k < 0.86) decor.push(pc(T.rock, GEO.dodeca, PAL.rock, p.x, y + 0.1, p.z, 0.3, 0.22, 0.3, r(), r(), 0));
    i++;
  }
  if (decor.length) {
    const dm = new THREE.Mesh(merged(decor), vcMat);
    dm.position.set(-d.x, 0, -d.z);
    dm.castShadow = true; dm.receiveShadow = true;
    G.add(dm);
  }
}

// ---------- the sea ----------

export let islands: Island[] = [];
const flames: THREE.Mesh[] = [];
let water: THREE.Mesh, storm: THREE.Mesh, stormMat: THREE.ShaderMaterial;

// water: lit like everything else (it takes the ships' shadows), with moving bands and sparkles
const waterMat = new THREE.MeshStandardMaterial({ color: PAL.sea, roughness: 0.35, metalness: 0.05 });
waterMat.onBeforeCompile = sh => {
  sh.uniforms.uTime = TIME;
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vWP2;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP2 = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec3 vWP2;')
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 p = vWP2.xz;
      float w = sin(p.x * 0.13 + uTime * 0.9) + sin(p.y * 0.17 - uTime * 1.1) + sin((p.x + p.y) * 0.07 + uTime * 0.5);
      float w2 = sin(p.x * 0.6 + p.y * 0.25 + uTime * 2.0) * sin(p.y * 0.5 - uTime * 1.4);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.18, 0.45), smoothstep(-1.5, 1.5, -w) * 0.5);
      float edge = smoothstep(${WORLD_R - 140}.0, ${WORLD_R}.0, length(p));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02, 0.05, 0.12), edge);
      float sparkle = step(2.25, w) * step(0.8, w2) * step(0.5, fract(p.x * 0.7 + p.y * 0.3));`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.7, 0.9, 1.0) * sparkle * 0.35;');
};
waterMat.customProgramCacheKey = () => 'water1';

export function buildWorld() {
  islands = ISLANDS.map(d => new Island(d));

  water = new THREE.Mesh(new THREE.PlaneGeometry(500, 500).rotateX(-Math.PI / 2), waterMat);
  water.receiveShadow = true;
  scene.add(water);

  stormMat = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, a: { value: new THREE.Color(PAL.storm) }, b: { value: new THREE.Color(PAL.stormLight) } },
    side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      uniform float time; uniform vec3 a, b; varying vec2 vUv;
      void main(){
        float s = sin(vUv.x * 300.0 + vUv.y * 8.0 - time * 3.0) + sin(vUv.x * 170.0 - vUv.y * 5.0 + time * 2.0);
        vec3 c = s > 1.1 ? b : a;
        gl_FragColor = vec4(c * 0.25, 0.92 * smoothstep(0.0, 0.25, vUv.y));
      }`,
  });
  storm = new THREE.Mesh(new THREE.CylinderGeometry(WORLD_R + 20, WORLD_R + 20, 60, 160, 1, true), stormMat);
  storm.position.y = 25;
  scene.add(storm);

  // lonely rocks at sea
  const rr = rng(5), pieces: Piece[] = [];
  for (let i = 0; i < 70; i++) {
    const a = rr() * 6.283, dd = 60 + rr() * (WORLD_R - 90);
    const x = Math.cos(a) * dd, z = Math.sin(a) * dd;
    if (islands.some(is => dist(x, z, is.def.x, is.def.z) < is.def.r + 25)) continue;
    const s = 0.8 + rr() * 2;
    pieces.push(pc(T.rock, GEO.dodeca, PAL.rock, x, s * 0.3, z, s, s * 0.8, s, rr(), rr(), 0));
  }
  const rocks = new THREE.Mesh(merged(pieces), vcMat);
  rocks.castShadow = rocks.receiveShadow = true;
  scene.add(rocks);
}

export function updateWorld(time: number, cx: number, cz: number, viewH: number) {
  stormMat.uniforms.time.value = time;
  foamMat.uniforms.time.value = time;
  water.position.set(Math.round(cx), 0, Math.round(cz));
  lavaMat.emissiveIntensity = 3.5 + Math.sin(time * 1.7) * 1.2 + Math.sin(time * 4.3) * 0.4;
  const reach = viewH * 1.6 + 30;
  for (const is of islands) is.group.visible = dist(cx, cz, is.def.x, is.def.z) < is.def.r + reach;
  // flames dance
  for (const f of flames) {
    if (!f.parent?.visible) continue;
    const k = f.userData.flame + time * 9;
    f.scale.y = (0.85 + Math.sin(k) * 0.12 + Math.sin(k * 2.3) * 0.08) * (f.userData.s0 ?? (f.userData.s0 = f.scale.x));
    f.rotation.y = k * 0.3;
  }
}

export function islandAt(x: number, z: number, pad = 0): Island | null {
  for (const is of islands) if (dist(x, z, is.def.x, is.def.z) < is.def.r * 1.35 + pad + 20) {
    if (is.inside(x, z) > -pad || is.onPier(x, z)) return is;
  }
  return null;
}
export function nearestIsland(x: number, z: number) {
  let best = islands[0], bd = 1e9;
  for (const is of islands) { const d = dist(x, z, is.def.x, is.def.z) - is.def.r; if (d < bd) { bd = d; best = is; } }
  return { island: best, d: bd };
}
export function propsNear(x: number, z: number, rad: number) {
  const out: Prop[] = [];
  for (const is of islands) {
    if (dist(x, z, is.def.x, is.def.z) > is.def.r * 1.3 + rad) continue;
    for (const p of is.props) if (p.alive && Math.abs(p.x - x) < rad + p.r && Math.abs(p.z - z) < rad + p.r) out.push(p);
  }
  return out;
}

export const SHAPES = { chest: chestGeo, crate: crateGeo, barrel: barrelGeo };
export { flat, mat };
