// Pixel textures, drawn by code into one atlas: a row of 32x32 grayscale tiles.
// World materials multiply their vertex color by a tile, picked per vertex (see vcMat in gfx.ts),
// and project it from world space (triplanar), so no model needs UV coordinates.
import * as THREE from 'three';
import { rng } from './util';

export const TEX = { plain: 0, wood: 1, brick: 2, roof: 3, leaves: 4, rock: 5, sand: 6, grass: 7, cobble: 8, dirt: 9, metal: 10, cloth: 11, window: 12 } as const;
export const TILE = 32, NT = 13;

export function makeAtlas() {
  const c = document.createElement('canvas');
  c.width = TILE * NT; c.height = TILE;
  const g = c.getContext('2d')!;
  const r = rng(77);
  // v: brightness 0..1.25 (1 = no change); drawn as gray, the shader rescales
  const px = (tile: number, x: number, y: number, v: number) => {
    const k = Math.max(0, Math.min(255, Math.round(v / 1.25 * 255)));
    g.fillStyle = `rgb(${k},${k},${k})`;
    g.fillRect(tile * TILE + ((x % TILE) + TILE) % TILE, ((y % TILE) + TILE) % TILE, 1, 1);
  };
  const fill = (tile: number, f: (x: number, y: number) => number) => {
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) px(tile, x, y, f(x, y));
  };
  const n = () => (r() - 0.5);

  // 0 plain: very light noise
  fill(TEX.plain, () => 1 + n() * 0.06);
  // 1 wood planks: horizontal boards with dark seams, grain and nail dots
  fill(TEX.wood, (x, y) => {
    const board = Math.floor(y / 8), yy = y % 8;
    let v = 1 + Math.sin((x + board * 13) * 0.45) * 0.04 + n() * 0.08;
    if (yy === 0) v = 0.55;
    if (yy === 1) v *= 1.1;
    if (((x + board * 11) % 32) === 0) v = 0.6;
    if (yy === 4 && (x + board * 5) % 16 === 3) v = 0.7;
    return v;
  });
  // 2 bricks / plaster blocks
  fill(TEX.brick, (x, y) => {
    const row = Math.floor(y / 8), off = row % 2 ? 8 : 0;
    let v = 1.02 + n() * 0.07;
    if (y % 8 === 0 || (x + off) % 16 === 0) v = 0.72;
    return v;
  });
  // 3 roof tiles: rows of rounded shingles
  fill(TEX.roof, (x, y) => {
    const row = Math.floor(y / 6), off = row % 2 ? 4 : 0, xx = (x + off) % 8, yy = y % 6;
    let v = 1.05 - yy * 0.05 + n() * 0.06;
    if (yy === 5) v = 0.6;
    if (xx === 0 && yy > 1) v = 0.7;
    return v;
  });
  // 4 leaves: soft blobs
  fill(TEX.leaves, () => 0.92 + n() * 0.1);
  for (let i = 0; i < 60; i++) {
    const cx = Math.floor(r() * TILE), cy = Math.floor(r() * TILE), b = 0.8 + r() * 0.4;
    for (let k = 0; k < 4; k++) px(TEX.leaves, cx + (k % 2), cy + (k >> 1), b);
  }
  // 5 rock: noise with cracks
  fill(TEX.rock, (x, y) => 1 + n() * 0.14 + Math.sin(x * 0.7 + y * 0.3) * 0.04);
  for (let i = 0; i < 5; i++) {
    let x = Math.floor(r() * TILE), y = Math.floor(r() * TILE);
    for (let k = 0; k < 9; k++) { px(TEX.rock, x, y, 0.6); x += r() < 0.5 ? 1 : 0; y += r() < 0.6 ? 1 : -1; }
  }
  // 6 sand: grains
  fill(TEX.sand, () => 1 + n() * 0.08);
  for (let i = 0; i < 70; i++) px(TEX.sand, Math.floor(r() * TILE), Math.floor(r() * TILE), r() < 0.5 ? 0.82 : 1.15);
  // 7 grass: blades
  fill(TEX.grass, () => 0.95 + n() * 0.08);
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(r() * TILE), y = Math.floor(r() * TILE), b = r() < 0.5 ? 1.18 : 0.8;
    px(TEX.grass, x, y, b); px(TEX.grass, x, y - 1, b * 0.97);
  }
  // 8 cobblestones
  fill(TEX.cobble, () => 0.7);
  for (let i = 0; i < 26; i++) {
    const cx = Math.floor(r() * TILE), cy = Math.floor(r() * TILE), s = 3 + Math.floor(r() * 3), b = 0.95 + r() * 0.2;
    for (let y = -s; y <= s; y++) for (let x = -s; x <= s; x++) if (x * x + y * y <= s * s - 1) px(TEX.cobble, cx + x, cy + y, b - (y < 0 ? -0.05 : 0.05));
  }
  // 9 dirt path
  fill(TEX.dirt, () => 1 + n() * 0.12);
  for (let i = 0; i < 25; i++) px(TEX.dirt, Math.floor(r() * TILE), Math.floor(r() * TILE), 0.7);
  // 10 metal: brushed with rivets
  fill(TEX.metal, (x, y) => 1 + Math.sin(y * 1.3) * 0.03 + n() * 0.04 - ((x % 16 === 2 && y % 16 === 2) ? -0.25 : 0));
  // 11 cloth: weave
  fill(TEX.cloth, (x, y) => 1 + ((x + y) % 2 ? 0.05 : -0.05) + n() * 0.04);

  // 12 window: glass panes in a cross frame (glows at night, see gfx.ts)
  fill(TEX.window, (x, y) => ((x % 16) < 2 || (y % 16) < 2) ? 0.45 : 1.15 + n() * 0.05);

  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.NoColorSpace;
  return t;
}
