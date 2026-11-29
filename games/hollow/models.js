// Everything the player sees, built from code:
// - pixel textures for walls, floors and bricks (drawn pixel by pixel, no smoothing);
// - monsters as pixel-art sprites standing in the 3D world, always turned to face the camera (like Doom);
// - weapons as pixel-art sprites at the bottom of the screen;
// - a few small props.
import * as THREE from './three.min.js';
import { RAMPS, sheet, deathFrames, paintHollow, paintCrawler, paintSpitter, paintFlyer, paintShotgun, paintPistol, paintSniper } from './pixel.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const hsh = (x, y, s = 0) => { const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); };

function pixTex(w, h, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapNearestFilter;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const px = (g, x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

// ---------------- textures ----------------
export const TEX = {};
export function makeTextures() {
  // striped wallpaper, peeling patches, damp streaks, grime at the bottom
  TEX.wall = pixTex(64, 64, (g) => {
    for (let x = 0; x < 64; x++) for (let y = 0; y < 64; y++) {
      const stripe = (x >> 3) % 2, r = hsh(x, y, 1);
      const base = stripe ? [78, 70, 52] : [64, 58, 44];
      const k = (r < 0.15 ? -10 : r > 0.93 ? 8 : 0) - (y > 50 ? (y - 50) * 2.2 : 0);
      px(g, x, y, `rgb(${base[0] + k},${base[1] + k},${base[2] + k})`);
    }
    for (let x = 4; x < 64; x += 16) for (let y = 4; y < 64; y += 12) { px(g, x, y, '#8a7a56'); px(g, x - 1, y + 1, '#8a7a56'); px(g, x + 1, y + 1, '#8a7a56'); px(g, x, y + 2, '#8a7a56'); }
    for (let i = 0; i < 5; i++) {                                    // torn patches
      const cx = hsh(i, 3) * 60 | 0, cy = hsh(3, i) * 44 | 0, r = 3 + hsh(i, i) * 5;
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y < r * r * (0.6 + hsh(x + cx, y) * 0.5)) px(g, (cx + x + 64) % 64, cy + y | 0, hsh(x, y, i) < 0.2 ? '#5a5650' : '#76726a');
    }
    for (let i = 0; i < 9; i++) { const x = hsh(i, 9) * 64 | 0, l = 10 + hsh(9, i) * 40; for (let y = 0; y < l; y++) if (hsh(x, y) > 0.3) px(g, x, y, 'rgba(25,18,8,.35)'); }
  });
  TEX.floor = pixTex(64, 64, (g) => {
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const board = y >> 4, b = 40 + hsh(board, 1) * 12, grain = Math.sin((x + board * 13) * 0.7 + hsh(board, 2) * 6) > 0.85 ? -8 : 0, r = hsh(x, y, 4);
      const k = b + grain + (r < 0.12 ? -7 : r > 0.95 ? 6 : 0);
      px(g, x, y, `rgb(${k + 10},${k},${k - 8})`);
    }
    for (let b = 0; b < 4; b++) { px(g, 0, b * 16, '#120c06', 64, 1); px(g, (hsh(b, 5) * 56 | 0), b * 16, '#120c06', 1, 16); px(g, 4 + (hsh(b, 6) * 50 | 0), b * 16 + 7, '#6a5a48'); }
  });
  TEX.ceiling = pixTex(32, 32, (g) => {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const r = hsh(x, y, 7), k = 38 + (r < 0.2 ? -9 : r > 0.92 ? 7 : 0); px(g, x, y, `rgb(${k},${k - 2},${k - 6})`); }
    for (let i = 0; i < 6; i++) px(g, hsh(i, 1) * 30 | 0, hsh(1, i) * 30 | 0, '#2a1e10', 2, 2);
  });
  TEX.brick = pixTex(64, 64, (g) => {
    px(g, 0, 0, '#141210', 64, 64);
    for (let r = 0; r < 8; r++) for (let c = -1; c < 5; c++) {
      const x0 = c * 16 + (r % 2) * 8, y0 = r * 8, v = 50 + hsh(r, c) * 20;
      for (let y = 1; y < 7; y++) for (let x = 1; x < 15; x++) {
        const q = hsh(x0 + x, y0 + y, 2), k = v + (y === 1 ? 10 : y === 6 ? -12 : 0) + (q < 0.12 ? -10 : q > 0.94 ? 8 : 0);
        const X = ((x0 + x) % 64 + 64) % 64; px(g, X, y0 + y, `rgb(${k + 4},${k},${k - 4})`);
      }
    }
    for (let i = 0; i < 10; i++) { const x = hsh(i, 4) * 64 | 0, l = 6 + hsh(4, i) * 30; for (let y = 0; y < l; y++) px(g, x, (hsh(i, 8) * 64 + y) % 64 | 0, 'rgba(30,12,40,.4)'); }
  });
  TEX.wood = pixTex(32, 8, (g) => {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 32; x++) { const k = 70 + Math.sin(x * 0.6 + y * 2) * 8 + (hsh(x, y) < 0.15 ? -12 : 0); px(g, x, y, `rgb(${k + 20 | 0},${k | 0},${k - 20 | 0})`); }
  });
  // purple blood splat for floors and walls (used as a cut-out mask)
  TEX.splat = pixTex(32, 32, (g) => {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const d = Math.hypot(x - 16, y - 16) / 16, n = hsh(x, y, 3);
      if (d < 0.55 + n * 0.25 || (n > 0.9 && d < 1)) px(g, x, y, '#fff');
    }
  }, false);
  TEX.glow = pixTex(16, 16, (g) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5) / 8; if (d < 1) px(g, x, y, `rgba(255,255,255,${(1 - d) * (1 - d)})`); }
  }, false);
  return TEX;
}

// a dark room with a few bright panels, prefiltered into an environment map for metal props
export function makeEnv(renderer) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.MeshBasicMaterial({ color: 0x0a080c, side: THREE.BackSide })));
  for (const [c, p, sz] of [[0xfff0dd, [0, 4.9, 0], [8, 0.1, 6]], [0x9a60ff, [-4.9, 1, 2], [0.1, 3, 4]]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...sz), new THREE.MeshBasicMaterial({ color: c })); m.position.set(...p); s.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(s, 0.04); pm.dispose();
  return rt.texture;
}

// ---------------- materials ----------------
export const MAT = {};
export function makeMaterials() {
  MAT.blood = new THREE.MeshBasicMaterial({ color: 0x8a34e8 });
  MAT.bloodDecal = new THREE.MeshStandardMaterial({ color: 0x5a16a8, emissive: 0x16032e, roughness: 0.2, alphaMap: TEX.splat, alphaTest: 0.5,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  MAT.metal = new THREE.MeshStandardMaterial({ color: 0x4a4c52, roughness: 0.4, metalness: 0.7 });
  MAT.wood = new THREE.MeshStandardMaterial({ map: TEX.wood, roughness: 0.8 });
  MAT.mouthGlow = new THREE.MeshBasicMaterial({ color: 0xb35cff });
  return MAT;
}

// ================= MONSTERS as sprites =================
// For each kind: 4 walk frames, 2 attack frames, 4 death frames, painted once and shared.
const SHEETS = {};
const LAYOUT = { walk: [0, 1, 2, 3], attack: [4, 5], death: [6, 7, 8, 9] };
const PAINT = { hollow: paintHollow, crawler: paintCrawler, spitter: paintSpitter, flyer: paintFlyer };
function nearestTex(cv) { const t = new THREE.CanvasTexture(cv); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t; }
export function monsterSheet(kind) {
  if (SHEETS[kind]) return SHEETS[kind];
  const paint = PAINT[kind];
  const walk = [0, 1, 2, 3].map(p => paint(p, 0)), atk = [paint(0, 1), paint(2, 1)];
  const fw = walk[0].w, fh = walk[0].h;
  const base = sheet(fw, fh, [walk[0]]);         // frame 0 alone, the death frames are made from it
  const sh = sheet(fw, fh, [...walk, ...atk, ...deathFrames(base.canvas, fw, fh, kind.length)]);
  sh.map = nearestTex(sh.canvas); sh.emap = nearestTex(sh.emissive);
  return (SHEETS[kind] = sh);
}

let CAM = null;
export function setCamera(c) { CAM = c; }
const _wp = new THREE.Vector3(), _cp = new THREE.Vector3();

// meters per pixel for each kind (sets the real size of the sprite)
const SCALE = { hollow: 2.55 / 82, crawler: 1.05 / 34, spitter: 1.5 / 50, flyer: 1.75 / 64 };

function makeSpriteMonster(kind, { height, hitR, headY, flying = false }) {
  const sh = monsterSheet(kind);
  const s = SCALE[kind], w = sh.fw * s, h = sh.fh * s;
  const map = sh.map.clone(), emap = sh.emap.clone();
  for (const t of [map, emap]) { t.repeat.set(1 / sh.n, 1); t.needsUpdate = true; }
  const mat = new THREE.MeshStandardMaterial({ map, emissiveMap: emap, emissive: 0xffffff, emissiveIntensity: 1.3,
    alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1, metalness: 0 });
  const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, flying ? 0 : h / 2, 0);
  const plane = new THREE.Mesh(geo, mat);
  const root = new THREE.Group(); root.add(plane);
  if (!flying) shadowBlob(root, w * 0.35);
  let frame = -1;
  const setFrame = i => { if (i === frame) return; frame = i; map.offset.x = emap.offset.x = i / sh.n; };
  setFrame(0);
  // turn the picture to the camera: upright monsters turn only around the vertical axis
  const face = () => {
    if (!CAM) return;
    root.updateWorldMatrix(true, false); plane.getWorldPosition(_wp); CAM.getWorldPosition(_cp);
    if (flying) { plane.lookAt(_cp); return; }
    plane.rotation.set(0, Math.atan2(_cp.x - _wp.x, _cp.z - _wp.z) - root.rotation.y, 0);
  };
  return {
    root, kind, height, hitR, headY, headZ: 0, plane, mat,
    // t: time, speed 0..1, attack 0..1, hurt: flash while hit
    anim(t, speed, attack, hurt) {
      face();
      if (attack > 0.25) setFrame(LAYOUT.attack[attack > 0.6 ? 1 : 0]);
      else if (flying) setFrame(LAYOUT.walk[Math.floor(t * (8 + speed * 6)) % 4]);
      else setFrame(speed > 0.05 ? LAYOUT.walk[Math.floor(t * (3 + speed * 6)) % 4] : 0);
      mat.color.setScalar(hurt ? 1.6 : 0.5);
    },
    die(t) { face(); mat.color.setScalar(0.5); setFrame(LAYOUT.death[Math.min(3, Math.floor(t * 7))]); },
  };
}

export const makeHollow = () => makeSpriteMonster('hollow', { height: 2.5, hitR: 0.45, headY: 2.25 });
export const makeCrawler = () => makeSpriteMonster('crawler', { height: 0.9, hitR: 0.55, headY: 0.55 });
export const makeSpitter = () => makeSpriteMonster('spitter', { height: 1.4, hitR: 0.65, headY: 0.8 });
export const makeFlyer = () => makeSpriteMonster('flyer', { height: 0.8, hitR: 0.55, headY: 0, flying: true });

// ================= WEAPONS as sprites =================
// Each weapon is a strip of frames shown on a flat card in the weapon layer (orthographic, in screen pixels).
const WSHEETS = {};
export function weaponSheet(id) {
  if (WSHEETS[id]) return WSHEETS[id];
  const paint = { shotgun: paintShotgun, pistol: paintPistol, sniper: paintSniper }[id];
  const nf = id === 'pistol' ? 2 : 4;
  const frames = Array.from({ length: nf }, (_, f) => paint(f));
  const sh = sheet(frames[0].w, frames[0].h, frames);
  sh.map = nearestTex(sh.canvas);
  return (WSHEETS[id] = sh);
}
export function makeWeaponSprite(id) {
  const sh = weaponSheet(id);
  const map = sh.map.clone(); map.repeat.set(1 / sh.n, 1); map.needsUpdate = true;
  const mat = new THREE.MeshBasicMaterial({ map, alphaTest: 0.5 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sh.fw, sh.fh), mat);
  const names = id === 'pistol' ? { idle: 0, fire: 1 } : id === 'shotgun' ? { idle: 0, fire: 1, act1: 3, act2: 2 } : { idle: 0, fire: 1, act1: 2, act2: 3 };
  return {
    root: mesh, w: sh.fw, h: sh.fh, mat,
    setFrame(name) { map.offset.x = (names[name] ?? 0) / sh.n; },
    // where the card sits on screen: fraction of the screen width for its center
    anchor: id === 'shotgun' ? 0.5 : id === 'pistol' ? 0.58 : 0.62,
  };
}

// ================= props =================
function mesh(geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; }
function shadowBlob(parent, r) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 12), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.5, alphaMap: TEX.glow, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.02; parent.add(m); return m;
}
export function makeLamp() {           // a bare hanging bulb on a wire
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.8, 4), new THREE.MeshBasicMaterial({ color: 0x111111 }), 0, -0.4, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.06, 6), MAT.metal, 0, -0.82, 0));
  const bulb = mesh(new THREE.SphereGeometry(0.07, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffc27a }), 0, -0.9, 0); g.add(bulb);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xff9a40, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.6 }));
  halo.scale.setScalar(0.8); halo.position.y = -0.9; g.add(halo);
  g.userData.bulb = bulb; g.userData.halo = halo;
  return g;
}
let crateTex = null;
export function makeCrate() {
  crateTex = crateTex || pixTex(16, 16, (g) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const k = 70 + (hsh(x, y, 2) < 0.15 ? -14 : 0) + (y % 5 === 0 ? -16 : 0); px(g, x, y, `rgb(${k + 18},${k},${k - 18})`); }
    px(g, 0, 0, '#2a1a0c', 16, 1); px(g, 0, 15, '#2a1a0c', 16, 1); px(g, 0, 0, '#2a1a0c', 1, 16); px(g, 15, 0, '#2a1a0c', 1, 16);
    for (let i = 1; i < 15; i++) px(g, i, i, '#3a2412');
  }, false);
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), new THREE.MeshStandardMaterial({ map: crateTex, roughness: 0.9 }), 0, 0.45, 0));
  return g;
}
export function makeCandles() {
  const g = new THREE.Group(), wax = new THREE.MeshStandardMaterial({ color: 0xcfc3a3, roughness: 0.6 });
  const fl = new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffa040, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let i = 0; i < 4; i++) {
    const h = rnd(0.1, 0.25), x = rnd(-0.15, 0.15), z = rnd(-0.15, 0.15);
    g.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, h, 5), wax, x, h / 2, z));
    const s = new THREE.Sprite(fl); s.scale.setScalar(0.12); s.position.set(x, h + 0.04, z); g.add(s);
  }
  return g;
}
function pickupSprite(draw, size) {
  const t = pixTex(16, 16, draw, false);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, emissive: 0x505050, emissiveMap: t }));
  m.position.y = size / 2; const g = new THREE.Group(); g.add(m); return g;
}
export function makeMedkit() {
  return pickupSprite((g) => {
    px(g, 1, 3, '#07050a', 14, 11); px(g, 2, 4, '#d8d4c8', 12, 9); px(g, 2, 11, '#a8a498', 12, 2); px(g, 6, 2, '#07050a', 4, 2); px(g, 7, 2, '#8a8478', 2, 2);
    px(g, 7, 5, '#b01818', 2, 7); px(g, 5, 7, '#b01818', 6, 3); px(g, 3, 5, '#ffffff', 2, 1);
  }, 0.45);
}
export function makeAmmo() {
  return pickupSprite((g) => {
    px(g, 1, 7, '#07050a', 14, 8); px(g, 2, 8, '#3d4a2a', 12, 6); px(g, 2, 12, '#2a3420', 12, 2);
    for (let i = 0; i < 4; i++) { px(g, 3 + i * 3, 2, '#07050a', 3, 6); px(g, 4 + i * 3, 2, '#b02c24', 1, 4); px(g, 4 + i * 3, 6, '#d8a83a', 1, 1); }
  }, 0.4);
}
export { RAMPS };
