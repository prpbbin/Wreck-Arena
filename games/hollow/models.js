// Everything the player sees, built from code, in the "pixel 3D" style of Wreck Arena:
// real 3D models made of a few flat-shaded polygons, pixel textures without smoothing,
// and the whole frame drawn at a low resolution, so the models come out as chunky pixels.
// - monsters assembled from simple shapes on a skeleton of pivots (animated by rotating the pivots);
// - first-person weapons with gloved hands;
// - a few props.
import * as THREE from './three.min.js';

const hsh = (x, y, s = 0) => { const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); };
const rnd = (a, b) => a + Math.random() * (b - a);

function hash(x, y, z) { let h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); }
// value noise in 3D: smooth random field used to make skin bumpy
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const s = t => t * t * (3 - 2 * t), u = s(xf), v = s(yf), w = s(zf);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v),
           L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}

// push every vertex along its normal by a noise amount: turns smooth spheres into lumpy flesh
function lumpy(geo, amt = 0.04, freq = 4, seed = 0) {
  geo = geo.toNonIndexed ? geo : geo;
  const p = geo.attributes.position, n = geo.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = (noise3(v.x * freq + seed, v.y * freq, v.z * freq) - 0.5) * 2 * amt;
    p.setXYZ(i, v.x + n.getX(i) * k, v.y + n.getY(i) * k, v.z + n.getZ(i) * k);
  }
  geo.computeVertexNormals();
  return geo;
}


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
  // dead grey skin with purple veins and bruises, and a dark wet hide for the flyer
  TEX.flesh = pixTex(32, 32, (g) => {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const r = hsh(x, y, 11), k = 150 + (r < 0.18 ? -28 : r > 0.92 ? 18 : 0) + (hsh(x >> 2, y >> 2, 5) < 0.25 ? -18 : 0); px(g, x, y, `rgb(${k},${k - 4},${k - 6})`); }
    for (let i = 0; i < 6; i++) { let x = hsh(i, 2) * 32, y = hsh(2, i) * 32; for (let k = 0; k < 9; k++) { px(g, x & 31, y & 31, '#6a4a7a'); x += hsh(i, k) * 3 - 1.5; y += hsh(k, i) * 3 - 1; } }
    for (let i = 0; i < 4; i++) px(g, hsh(i, 9) * 30 | 0, hsh(9, i) * 30 | 0, '#7a5a86', 2, 2);
  });
  TEX.dark = pixTex(32, 32, (g) => {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const r = hsh(x, y, 13), k = 48 + (r < 0.2 ? -16 : r > 0.9 ? 14 : 0); px(g, x, y, `rgb(${k - 4},${k - 10},${k + 6})`); }
  });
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

export const MAT = {};
export function makeMaterials() {
  MAT.flesh = new THREE.MeshStandardMaterial({ map: TEX.flesh, roughness: 0.55, metalness: 0, color: 0x8e9094 });
  MAT.fleshDark = new THREE.MeshStandardMaterial({ map: TEX.flesh, color: 0x8a7f8c, roughness: 0.45 });
  MAT.hide = new THREE.MeshStandardMaterial({ map: TEX.dark, roughness: 0.4, metalness: 0.05 });
  MAT.membrane = new THREE.MeshStandardMaterial({ color: 0x7a5068, roughness: 0.45, side: THREE.DoubleSide, transparent: true, opacity: 0.88, emissive: 0x3a0c2c });
  MAT.bone = new THREE.MeshStandardMaterial({ color: 0xd8cfb5, roughness: 0.45 });
  MAT.teeth = new THREE.MeshStandardMaterial({ color: 0xe8dfc6, roughness: 0.3 });
  MAT.gum = new THREE.MeshStandardMaterial({ color: 0x3a0f22, roughness: 0.3, emissive: 0x12020a });
  MAT.mouthGlow = new THREE.MeshBasicMaterial({ color: 0xb35cff });
  MAT.eyeYellow = new THREE.MeshBasicMaterial({ color: 0xffe9a8 });
  MAT.eyeWhite = new THREE.MeshStandardMaterial({ color: 0xe9e4d6, roughness: 0.15 });
  MAT.iris = new THREE.MeshBasicMaterial({ color: 0xc07bff });
  MAT.pupil = new THREE.MeshBasicMaterial({ color: 0x050008 });
  MAT.blood = new THREE.MeshStandardMaterial({ color: 0x8a2cff, emissive: 0x2a0657, roughness: 0.15, metalness: 0.1 });
  MAT.bloodDecal = new THREE.MeshStandardMaterial({ color: 0x5a16a8, emissive: 0x16032e, roughness: 0.2, alphaMap: TEX.splat, alphaTest: 0.5,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  MAT.metal = new THREE.MeshStandardMaterial({ color: 0x4a4c52, roughness: 0.32, metalness: 0.8 });
  MAT.metalWorn = new THREE.MeshStandardMaterial({ color: 0x55565a, roughness: 0.3, metalness: 0.9 });
  MAT.blackPoly = new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: 0.6, metalness: 0.15 });
  MAT.wood = new THREE.MeshStandardMaterial({ map: TEX.wood, roughness: 0.6, color: 0xb08060 });
  MAT.glove = new THREE.MeshStandardMaterial({ color: 0x1d1b19, roughness: 0.85 });
  MAT.sleeve = new THREE.MeshStandardMaterial({ color: 0x23261f, roughness: 0.95 });
  MAT.lens = new THREE.MeshStandardMaterial({ color: 0x1a3550, roughness: 0.05, metalness: 0.9, emissive: 0x061525 });
  // flat shading: every polygon gets one color, the faceted look of Wreck Arena's boxes
  for (const k in MAT) if (MAT[k].isMeshStandardMaterial && k !== 'bloodDecal') MAT[k].flatShading = true;
  return MAT;
}


function mesh(geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; }
function pivot(parent, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
// a limb segment hanging down from a pivot (local -Y), length len
function segment(parent, len, r0, r1, mat) {
  const m = mesh(new THREE.CylinderGeometry(r0, r1, len, 9, 1), mat, 0, -len / 2, 0); parent.add(m);
  const j = mesh(new THREE.SphereGeometry(Math.max(r0, r1) * 1.05, 9, 7), mat); parent.add(j);   // joint knob
  return pivot(parent, 0, -len, 0);
}
function teethRing(parent, r, n, len, mat, y = 0, tilt = 1) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, t = mesh(new THREE.ConeGeometry(0.012 + Math.random() * 0.01, len * rnd(0.6, 1.2), 5), mat);
    t.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    t.rotation.set(Math.sin(a) * 0.9 * tilt, 0, -Math.cos(a) * 0.9 * tilt);
    parent.add(t);
  }
}
function claw(parent, n, len, spread, mat) {
  for (let i = 0; i < n; i++) {
    const c = mesh(new THREE.ConeGeometry(0.018, len, 6), mat);
    c.position.set((i - (n - 1) / 2) * spread, -len / 2, 0.02);
    c.rotation.x = Math.PI + 0.25; c.rotation.z = (i - (n - 1) / 2) * 0.15;
    parent.add(c);
  }
}
function shadowBlob(parent, r) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 20), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.45, alphaMap: TEX.glow, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.02; parent.add(m); return m;
}

// ================= MONSTERS =================
// Each returns { root, kind, height, hitR, headY, anim(t, speed, attack) }.

// Crawler: a low, long body on four bent, human-like limbs, a split jaw full of teeth.
function rawCrawler() {
  const root = new THREE.Group(), body = pivot(root, 0, 0.62, 0);
  const torso = mesh(lumpy(new THREE.CapsuleGeometry(0.26, 0.75, 3, 8), 0.05, 5, 1), MAT.flesh); torso.rotation.x = Math.PI / 2; body.add(torso);
  // ridge of vertebrae poking through the back
  for (let i = 0; i < 8; i++) { const v = mesh(new THREE.ConeGeometry(0.04, 0.1, 6), MAT.bone, 0, 0.26, -0.45 + i * 0.13); v.rotation.x = -0.4; body.add(v); }
  // ribs along the sides
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
    const r = mesh(new THREE.TorusGeometry(0.24, 0.012, 4, 10, Math.PI * 0.5), MAT.bone, 0, 0, -0.1 + i * 0.1);
    r.rotation.y = Math.PI / 2; r.rotation.z = s > 0 ? -0.3 : Math.PI + 0.3; body.add(r);
  }
  const head = pivot(body, 0, 0.05, 0.68);
  head.add(mesh(lumpy(new THREE.SphereGeometry(0.22, 9, 7), 0.03, 6, 2), MAT.flesh));
  head.children[0].scale.set(1, 0.85, 1.25);
  const jaw = pivot(head, 0, -0.04, 0.0);
  const jm = mesh(new THREE.SphereGeometry(0.19, 9, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), MAT.flesh, 0, 0, 0.08); jm.scale.set(1, 0.7, 1.4); jaw.add(jm);
  jaw.add(mesh(new THREE.SphereGeometry(0.15, 9, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), MAT.gum, 0, 0.005, 0.1));
  teethRing(jaw, 0.15, 14, 0.07, MAT.teeth, 0.02, -0.4);
  teethRing(head, 0.16, 14, 0.07, MAT.teeth, -0.07, 0.4);
  const mouth = mesh(new THREE.SphereGeometry(0.13, 9, 7), MAT.gum, 0, -0.06, 0.15); mouth.scale.set(1, 0.5, 1.2); head.add(mouth);
  // a cluster of small yellow eyes
  for (const [x, y, z, r] of [[-0.1, 0.08, 0.2, 0.03], [0.1, 0.08, 0.2, 0.03], [-0.05, 0.14, 0.17, 0.02], [0.05, 0.14, 0.17, 0.02], [0, 0.11, 0.22, 0.018]])
    head.add(mesh(new THREE.SphereGeometry(r, 8, 6), MAT.eyeYellow, x, y, z));
  const legs = [];
  for (const [x, z, fwd] of [[-0.26, 0.32, 1], [0.26, 0.32, 1], [-0.26, -0.32, -1], [0.26, -0.32, -1]]) {
    const hip = pivot(body, x, 0, z); hip.rotation.z = Math.sign(x) * 1.9;   // upper limb goes out and up
    const knee = segment(hip, 0.42, 0.06, 0.045, MAT.flesh);
    knee.rotation.z = -Math.sign(x) * 2.2;
    const foot = segment(knee, 0.55, 0.045, 0.03, MAT.flesh);
    claw(foot, 3, 0.09, 0.03, MAT.bone);
    legs.push({ hip, knee, side: Math.sign(x), fwd });
  }
  shadowBlob(root, 0.7);
  return {
    root, kind: 'crawler', height: 0.9, hitR: 0.5, headY: 0.66, headZ: 0.7,
    anim(t, speed, attack) {
      const f = t * (6 + speed * 3);
      legs.forEach((l, i) => {
        const ph = f + (i === 0 || i === 3 ? 0 : Math.PI);
        l.hip.rotation.x = Math.sin(ph) * 0.5 * Math.min(1, speed + 0.1);
        l.hip.rotation.z = l.side * (1.9 + Math.max(0, Math.cos(ph)) * 0.25 * speed);
      });
      body.position.y = 0.62 + Math.abs(Math.sin(f)) * 0.04 * speed;
      body.rotation.z = Math.sin(f) * 0.05 * speed;
      jaw.rotation.x = 0.15 + attack * 0.9 + Math.sin(t * 9) * 0.05;
      head.rotation.y = Math.sin(t * 2.3) * 0.15;
      head.rotation.x = -attack * 0.4;
    },
  };
}

// Hollow: a starved giant, two and a half meters tall, arms down to the knees, a faceless head
// split by a vertical glowing mouth.
function rawHollow() {
  const root = new THREE.Group(), hips = pivot(root, 0, 1.22, 0);
  hips.add(mesh(lumpy(new THREE.SphereGeometry(0.17, 9, 7), 0.02, 6), MAT.flesh)).scale.set(1.2, 0.8, 0.9);
  const spine = pivot(hips, 0, 0.05, 0);
  const chest = mesh(lumpy(new THREE.CapsuleGeometry(0.17, 0.5, 3, 8), 0.03, 5, 3), MAT.flesh, 0, 0.35, 0); chest.scale.set(1.15, 1, 0.75); spine.add(chest);
  for (let i = 0; i < 6; i++) {                                   // ribs pressing out of the skin
    const r = mesh(new THREE.TorusGeometry(0.17 - i * 0.008, 0.013, 4, 10, Math.PI * 1.1), MAT.fleshDark, 0, 0.55 - i * 0.065, 0.005);
    r.rotation.set(Math.PI / 2 + 0.25, 0, Math.PI * 1.45); r.scale.set(1.1, 0.8, 1); spine.add(r);
  }
  const neck = pivot(spine, 0, 0.72, 0.02);
  neck.add(mesh(new THREE.CylinderGeometry(0.045, 0.07, 0.28, 7), MAT.flesh, 0, 0.12, 0));
  const head = pivot(neck, 0, 0.3, 0.04);
  const skull = mesh(lumpy(new THREE.SphereGeometry(0.16, 9, 7), 0.02, 5, 4), MAT.flesh, 0, 0.1, 0); skull.scale.set(0.85, 1.55, 0.95); head.add(skull);
  // vertical mouth: a dark slit with a purple glow inside and a row of teeth on each lip
  const slit = mesh(new THREE.CapsuleGeometry(0.03, 0.2, 3, 8), MAT.mouthGlow, 0, 0.06, 0.14); slit.scale.set(1, 1, 0.5); head.add(slit);
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
    const tt = mesh(new THREE.ConeGeometry(0.01, 0.045, 4), MAT.teeth, s * 0.03, -0.04 + i * 0.033, 0.15);
    tt.rotation.z = s * Math.PI / 2; head.add(tt);
  }
  const arms = [], legs = [];
  for (const s of [-1, 1]) {
    const sh = pivot(spine, s * 0.24, 0.66, 0.02);
    sh.add(mesh(lumpy(new THREE.SphereGeometry(0.08, 9, 7), 0.02, 8), MAT.flesh));
    const el = segment(sh, 0.74, 0.048, 0.036, MAT.flesh);
    const wr = segment(el, 0.72, 0.036, 0.026, MAT.flesh);
    const hand = mesh(new THREE.BoxGeometry(0.07, 0.12, 0.04), MAT.flesh, 0, -0.06, 0); wr.add(hand);
    const fingers = pivot(wr, 0, -0.1, 0);
    for (let i = 0; i < 4; i++) {
      const f = pivot(fingers, (i - 1.5) * 0.02, 0, 0); f.rotation.z = (i - 1.5) * 0.12;
      const tip = segment(f, 0.16, 0.009, 0.007, MAT.flesh); tip.rotation.x = -0.3;
      const c = mesh(new THREE.ConeGeometry(0.009, 0.07, 5), MAT.bone, 0, -0.035, 0); c.rotation.x = Math.PI; tip.add(c);
    }
    sh.rotation.z = s * 0.12;
    arms.push({ sh, el, s });
    const hip = pivot(hips, s * 0.12, -0.05, 0);
    const kn = segment(hip, 0.6, 0.065, 0.045, MAT.flesh);
    const an = segment(kn, 0.58, 0.045, 0.03, MAT.flesh);
    const foot = mesh(new THREE.BoxGeometry(0.08, 0.04, 0.22), MAT.flesh, 0, 0, 0.06); an.add(foot);
    legs.push({ hip, kn, s });
  }
  shadowBlob(root, 0.6);
  return {
    root, kind: 'hollow', height: 2.5, hitR: 0.42, headY: 2.38, headZ: 0.05,
    anim(t, speed, attack) {
      const f = t * (3.2 + speed * 1.5);
      legs.forEach((l, i) => {
        const ph = f + i * Math.PI;
        l.hip.rotation.x = Math.sin(ph) * 0.45 * speed;
        l.kn.rotation.x = Math.max(0, Math.cos(ph)) * 0.7 * speed + 0.05;
      });
      arms.forEach((a, i) => {
        const ph = f + i * Math.PI + Math.PI;
        a.sh.rotation.x = -0.45 + Math.sin(ph) * 0.3 * speed - attack * 1.9;
        a.el.rotation.x = -0.15 - attack * 0.6;
      });
      hips.position.y = 1.22 + Math.abs(Math.cos(f)) * 0.05 * speed;
      spine.rotation.x = 0.5 + Math.sin(t * 1.3) * 0.04 - attack * 0.25;     // hunched forward
      spine.rotation.z = Math.sin(t * 0.7) * 0.06;
      neck.rotation.x = 0.35;
      head.rotation.z = 0.35 + Math.sin(t * 0.9) * 0.25;                    // head hangs to one side and lolls
      head.rotation.x = -0.75;
      slit.scale.y = 1 + attack * 0.6 + Math.sin(t * 7) * 0.08;
    },
  };
}

// Spitter: a swollen sac of flesh on stubby legs with a tube-mouth that spits glowing purple bile.
function rawSpitter() {
  const root = new THREE.Group(), body = pivot(root, 0, 0.75, 0);
  const sac = mesh(lumpy(new THREE.SphereGeometry(0.55, 9, 7), 0.09, 2.6, 7), MAT.flesh); sac.scale.set(1, 0.9, 1.05); body.add(sac);
  // glowing pustules
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * 6.28, b = rnd(-0.6, 1);
    const p = mesh(new THREE.SphereGeometry(rnd(0.04, 0.08), 8, 6), MAT.blood, Math.cos(a) * Math.cos(b) * 0.52, Math.sin(b) * 0.47, Math.sin(a) * Math.cos(b) * 0.54);
    body.add(p);
  }
  const mouth = pivot(body, 0, 0.05, 0.5);
  const tube = mesh(new THREE.CylinderGeometry(0.13, 0.18, 0.3, 7, 1, true), MAT.fleshDark); tube.rotation.x = Math.PI / 2; tube.position.z = 0.1; mouth.add(tube);
  const lip = mesh(new THREE.TorusGeometry(0.13, 0.04, 4, 10), MAT.gum, 0, 0, 0.26); mouth.add(lip);
  mouth.add(mesh(new THREE.CircleGeometry(0.12, 16), MAT.mouthGlow, 0, 0, 0.2));
  teethRing(mouth, 0.12, 12, 0.06, MAT.teeth, 0, 0); mouth.children.slice(-12).forEach(t => { t.position.z = 0.25; t.rotation.set(Math.PI / 2, 0, 0); t.position.y = t.position.y; });
  // several mismatched eyes
  for (const [x, y, r] of [[-0.22, 0.28, 0.07], [0.2, 0.3, 0.055], [0.05, 0.4, 0.045], [-0.32, 0.12, 0.04], [0.33, 0.15, 0.05]]) {
    const z = Math.sqrt(Math.max(0, 0.3 - x * x - y * y)) + 0.02;
    const e = pivot(body, x, y, z);
    e.add(mesh(new THREE.SphereGeometry(r, 9, 7), MAT.eyeWhite));
    e.add(mesh(new THREE.SphereGeometry(r * 0.5, 8, 6), MAT.iris, 0, 0, r * 0.6));
    e.add(mesh(new THREE.SphereGeometry(r * 0.22, 6, 4), MAT.pupil, 0, 0, r * 0.95));
  }
  const legs = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const hip = pivot(body, Math.cos(a) * 0.38, -0.3, Math.sin(a) * 0.38);
    hip.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4);
    const k = segment(hip, 0.25, 0.08, 0.06, MAT.flesh);
    const f = segment(k, 0.22, 0.06, 0.05, MAT.flesh);
    claw(f, 3, 0.07, 0.04, MAT.bone);
    legs.push(hip);
  }
  shadowBlob(root, 0.75);
  return {
    root, kind: 'spitter', height: 1.4, hitR: 0.62, headY: 0.8, headZ: 0.5, mouth,
    anim(t, speed, attack) {
      const s = 1 + Math.sin(t * 2.2) * 0.04 + attack * 0.12;
      sac.scale.set(s, 0.9 * (2 - s), 1.05 * s);
      body.position.y = 0.75 + Math.abs(Math.sin(t * 5)) * 0.12 * speed;
      mouth.scale.setScalar(1 + attack * 0.35);
      legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 10 + i) * 0.3 * speed; });
    },
  };
}

// Flyer: a heavy head with one huge eye, a jaw hanging under it, leathery wings and dangling tentacles.
function rawFlyer(scale = 1) {
  const root = new THREE.Group(), body = pivot(root, 0, 0, 0);
  const head = mesh(lumpy(new THREE.SphereGeometry(0.36, 9, 7), 0.04, 4, 9), MAT.hide); head.scale.set(1, 0.9, 1.05); body.add(head);
  // the eye
  const eye = pivot(body, 0, 0.04, 0.27);
  eye.add(mesh(new THREE.SphereGeometry(0.17, 9, 7), MAT.eyeWhite));
  eye.add(mesh(new THREE.SphereGeometry(0.095, 9, 7), MAT.iris, 0, 0, 0.1));
  eye.add(mesh(new THREE.SphereGeometry(0.045, 9, 7), MAT.pupil, 0, 0, 0.165));
  const lidT = mesh(new THREE.SphereGeometry(0.185, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.32), MAT.hide); lidT.rotation.x = 0.5; eye.add(lidT);
  // veins around the eye
  for (let i = 0; i < 6; i++) { const v = mesh(new THREE.TorusGeometry(0.2 + i * 0.006, 0.006, 4, 10, 0.8), MAT.blood, 0, 0, 0); v.rotation.z = i; eye.add(v); }
  // hanging jaw
  const jaw = pivot(body, 0, -0.18, 0.12);
  const jm = mesh(new THREE.SphereGeometry(0.24, 9, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), MAT.hide); jm.scale.set(0.95, 0.8, 1.1); jaw.add(jm);
  jaw.add(mesh(new THREE.SphereGeometry(0.2, 9, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), MAT.gum, 0, 0.01, 0));
  teethRing(jaw, 0.2, 16, 0.09, MAT.teeth, 0.02, -0.5);
  // wings: a fan of finger bones with a membrane stretched between them
  const wings = [];
  for (const s of [-1, 1]) {
    const w = pivot(body, s * 0.3, 0.1, -0.05);
    const shape = new THREE.Shape();
    shape.moveTo(0, 0); shape.lineTo(0.55, 0.42); shape.quadraticCurveTo(0.75, 0.15, 1.05, 0.12);
    shape.quadraticCurveTo(0.85, -0.05, 0.95, -0.25); shape.quadraticCurveTo(0.6, -0.15, 0.55, -0.4);
    shape.quadraticCurveTo(0.35, -0.18, 0, -0.12);
    const mem = mesh(new THREE.ShapeGeometry(shape, 10), MAT.membrane); mem.rotation.x = -Math.PI / 2; mem.scale.x = s; w.add(mem);
    // shape point (x, y) lies at (s*x, 0, -y) after the membrane's rotation; bones run from the root to those points
    for (const [x, y] of [[0.55, 0.42], [1.05, 0.12], [0.95, -0.25], [0.55, -0.4]]) {
      const dir = new THREE.Vector3(s * x, 0.005, -y), len = dir.length();
      const b = mesh(new THREE.CylinderGeometry(0.008, 0.02, len, 5), MAT.bone);
      b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      b.position.copy(dir).multiplyScalar(0.5); w.add(b);
      const tip = mesh(new THREE.ConeGeometry(0.014, 0.08, 5), MAT.bone);
      tip.quaternion.copy(b.quaternion); tip.position.copy(dir).multiplyScalar(1.04); w.add(tip);
    }
    wings.push({ w, s });
  }
  // tentacles: chains of tapering segments, swung with a travelling wave
  const tents = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    let p = pivot(body, Math.cos(a) * 0.15, -0.25, Math.sin(a) * 0.12 - 0.08);
    const chain = [];
    for (let j = 0; j < 7; j++) { chain.push(p); p = segment(p, 0.11, 0.035 * (1 - j / 8), 0.035 * (1 - (j + 1) / 8), j % 2 ? MAT.hide : MAT.fleshDark); }
    tents.push({ chain, ph: Math.random() * 6 });
  }
  const light = new THREE.PointLight(0xb070ff, 0.6, 3.5, 2); light.position.set(0, 0.05, 0.5); body.add(light);
  root.scale.setScalar(scale);
  return {
    root, kind: 'flyer', height: 0.8 * scale, hitR: 0.5 * scale, headY: 0, headZ: 0.27, eye,
    anim(t, speed, attack) {
      const f = t * (9 + speed * 4);
      wings.forEach(({ w, s }) => { w.rotation.z = s * Math.sin(f) * 0.7; w.rotation.y = -s * 0.2; });
      body.position.y = Math.sin(f + 1) * 0.06;
      jaw.rotation.x = 0.2 + attack * 0.9 + Math.sin(t * 3) * 0.1;
      tents.forEach(tn => tn.chain.forEach((p, j) => {
        p.rotation.x = Math.sin(t * 3 + tn.ph - j * 0.6) * 0.25;
        p.rotation.z = Math.cos(t * 2.4 + tn.ph - j * 0.5) * 0.2;
      }));
    },
  };
}

// ================= WEAPONS (first-person view models) =================
// Built facing -Z, the way the camera looks. Hands and sleeves are part of the model.

function hands(g, gripPos, forePos) {
  // a gloved hand with the forearm running back and down toward the camera
  const mk = p => {
    const h = pivot(g, ...p);
    h.add(mesh(new THREE.BoxGeometry(0.07, 0.08, 0.1), MAT.glove));
    for (let i = 0; i < 4; i++) { const f = mesh(new THREE.CapsuleGeometry(0.012, 0.04, 3, 6), MAT.glove, -0.042, 0.028 - i * 0.02, -0.01); f.rotation.z = Math.PI / 2; h.add(f); }
    const axis = new THREE.Vector3(0.12, -0.42, 0.9).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);
    const cuff = mesh(new THREE.CylinderGeometry(0.043, 0.043, 0.06, 7), MAT.glove); cuff.quaternion.copy(q); cuff.position.copy(axis).multiplyScalar(0.07); h.add(cuff);
    const sleeve = mesh(new THREE.CylinderGeometry(0.05, 0.065, 0.42, 7), MAT.sleeve); sleeve.quaternion.copy(q); sleeve.position.copy(axis).multiplyScalar(0.3); h.add(sleeve);
    return h;
  };
  mk(gripPos); mk(forePos);
}

export function makeShotgun() {
  const g = new THREE.Group();
  const recv = mesh(new THREE.BoxGeometry(0.06, 0.08, 0.3), MAT.metal, 0, 0, 0); g.add(recv);
  g.add(mesh(new THREE.BoxGeometry(0.062, 0.02, 0.18), MAT.metalWorn, 0, -0.03, -0.02));       // ejection port edge
  const barrel = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 7), MAT.metal, 0, 0.02, -0.46); barrel.rotation.x = Math.PI / 2; g.add(barrel);
  const tube = mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.52, 7), MAT.metal, 0, -0.022, -0.41); tube.rotation.x = Math.PI / 2; g.add(tube);
  g.add(mesh(new THREE.BoxGeometry(0.008, 0.012, 0.6), MAT.metalWorn, 0, 0.042, -0.45));        // rib
  g.add(mesh(new THREE.SphereGeometry(0.008, 6, 4), MAT.metalWorn, 0, 0.05, -0.76));             // bead sight
  const pump = pivot(g, 0, -0.022, -0.36);
  const pm = mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.18, 7), MAT.wood); pm.rotation.x = Math.PI / 2; pump.add(pm);
  for (let i = 0; i < 6; i++) { const r = mesh(new THREE.TorusGeometry(0.033, 0.004, 4, 10), MAT.blackPoly, 0, 0, -0.07 + i * 0.028); pump.add(r); }
  const stock = mesh(new THREE.BoxGeometry(0.05, 0.09, 0.34), MAT.wood, 0, -0.05, 0.3); stock.rotation.x = 0.18; g.add(stock);
  const grip = mesh(new THREE.BoxGeometry(0.045, 0.12, 0.06), MAT.wood, 0, -0.08, 0.13); grip.rotation.x = 0.4; g.add(grip);
  const guard = mesh(new THREE.TorusGeometry(0.03, 0.006, 4, 10, Math.PI), MAT.metal, 0, -0.045, 0.06); guard.rotation.y = Math.PI / 2; g.add(guard);
  hands(g, [0.01, -0.1, 0.14], [0.0, -0.05, -0.36]);
  const flash = muzzleFlash(0.18); flash.position.set(0, 0.02, -0.8); g.add(flash);
  return { root: g, pump, flash, muzzle: new THREE.Vector3(0, 0.02, -0.8), hip: new THREE.Vector3(0.19, -0.22, -0.46) };
}

export function makePistol() {
  const g = new THREE.Group();
  const slide = pivot(g, 0, 0.02, -0.08);
  slide.add(mesh(new THREE.BoxGeometry(0.035, 0.04, 0.2), MAT.metal));
  for (let i = 0; i < 6; i++) slide.add(mesh(new THREE.BoxGeometry(0.037, 0.03, 0.004), MAT.metalWorn, 0, 0, 0.06 + i * 0.008));
  slide.add(mesh(new THREE.BoxGeometry(0.008, 0.01, 0.01), MAT.metalWorn, 0, 0.025, -0.09));
  g.add(mesh(new THREE.BoxGeometry(0.032, 0.03, 0.17), MAT.blackPoly, 0, -0.012, -0.08));
  const grip = mesh(new THREE.BoxGeometry(0.032, 0.11, 0.05), MAT.blackPoly, 0, -0.07, 0.0); grip.rotation.x = 0.25; g.add(grip);
  hands(g, [0.0, -0.08, 0.02], [-0.03, -0.09, 0.0]);
  const flash = muzzleFlash(0.1); flash.position.set(0, 0.02, -0.2); g.add(flash);
  return { root: g, slide, flash, muzzle: new THREE.Vector3(0, 0.02, -0.2), hip: new THREE.Vector3(0.14, -0.15, -0.32) };
}

export function makeSniper() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(0.055, 0.065, 0.34), MAT.metal, 0, 0, -0.02));
  const barrel = mesh(new THREE.CylinderGeometry(0.014, 0.019, 0.8, 7), MAT.metal, 0, 0.01, -0.6); barrel.rotation.x = Math.PI / 2; g.add(barrel);
  const brake = mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.08, 7), MAT.metalWorn, 0, 0.01, -1.02); brake.rotation.x = Math.PI / 2; g.add(brake);
  for (let i = 0; i < 3; i++) g.add(mesh(new THREE.BoxGeometry(0.05, 0.008, 0.012), MAT.blackPoly, 0, 0.01, -1.0 - i * 0.02));
  const hand = mesh(new THREE.BoxGeometry(0.06, 0.06, 0.4), MAT.blackPoly, 0, -0.01, -0.36); g.add(hand);
  for (let i = 0; i < 7; i++) g.add(mesh(new THREE.BoxGeometry(0.062, 0.012, 0.025), MAT.metal, 0, 0.025, -0.22 - i * 0.04));
  // scope
  const sc = mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.3, 7), MAT.blackPoly, 0, 0.085, -0.05); sc.rotation.x = Math.PI / 2; g.add(sc);
  const bellF = mesh(new THREE.CylinderGeometry(0.038, 0.027, 0.08, 7), MAT.blackPoly, 0, 0.085, -0.23); bellF.rotation.x = Math.PI / 2; g.add(bellF);
  const bellB = mesh(new THREE.CylinderGeometry(0.027, 0.033, 0.06, 7), MAT.blackPoly, 0, 0.085, 0.13); bellB.rotation.x = Math.PI / 2; g.add(bellB);
  const lens = mesh(new THREE.CircleGeometry(0.034, 18), MAT.lens, 0, 0.085, -0.271); lens.rotation.y = Math.PI; g.add(lens);
  const turret = mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 7), MAT.metalWorn, 0, 0.12, -0.05); g.add(turret);
  const turret2 = mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 7), MAT.metalWorn, 0.033, 0.085, -0.05); turret2.rotation.z = Math.PI / 2; g.add(turret2);
  for (const z of [-0.12, 0.04]) g.add(mesh(new THREE.BoxGeometry(0.03, 0.04, 0.02), MAT.metal, 0, 0.05, z));
  // bolt
  const bolt = pivot(g, 0.035, 0.015, 0.06);
  const bh = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.07, 6), MAT.metalWorn, 0.03, 0, 0); bh.rotation.z = Math.PI / 2; bolt.add(bh);
  bolt.add(mesh(new THREE.SphereGeometry(0.014, 8, 6), MAT.metalWorn, 0.07, 0, 0));
  g.add(mesh(new THREE.BoxGeometry(0.04, 0.1, 0.06), MAT.blackPoly, 0, -0.07, -0.08));           // magazine
  const grip = mesh(new THREE.BoxGeometry(0.045, 0.12, 0.055), MAT.blackPoly, 0, -0.08, 0.15); grip.rotation.x = 0.35; g.add(grip);
  const stock = mesh(new THREE.BoxGeometry(0.05, 0.11, 0.36), MAT.blackPoly, 0, -0.035, 0.38); g.add(stock);
  g.add(mesh(new THREE.BoxGeometry(0.052, 0.03, 0.2), MAT.metal, 0, 0.035, 0.36));               // cheek rest
  g.add(mesh(new THREE.BoxGeometry(0.056, 0.12, 0.025), MAT.glove, 0, -0.035, 0.57));            // butt pad
  hands(g, [0.0, -0.1, 0.16], [0.0, -0.06, -0.38]);
  const flash = muzzleFlash(0.28); flash.position.set(0, 0.01, -1.08); g.add(flash);
  return { root: g, bolt, flash, muzzle: new THREE.Vector3(0, 0.01, -1.08), hip: new THREE.Vector3(0.2, -0.25, -0.68), ads: new THREE.Vector3(0, -0.085, -0.42) };
}

function muzzleFlash(size) {
  const g = new THREE.Group();
  const mat = new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffd9a0, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let i = 0; i < 3; i++) { const s = new THREE.Sprite(mat); s.scale.setScalar(size * (1 - i * 0.25)); s.position.z = -i * size * 0.3; g.add(s); }
  const l = new THREE.PointLight(0xffb060, 0, 6, 2); g.add(l); g.userData.light = l;
  g.visible = false;
  return g;
}


// ---------------- hit flash and death for the 3D monsters ----------------
// hurt: a short swell; die(t): the body falls over and slowly sinks, a flyer tumbles
function alive(m) {
  const side = Math.random() < 0.5 ? -1 : 1, anim = m.anim;
  m.anim = (t, speed, attack, hurt) => { anim(t, speed, attack); m.root.scale.setScalar(hurt ? 1.06 : 1); };
  m.die = t => {
    const k = Math.min(1, t * 3);
    m.root.scale.setScalar(1);
    if (m.kind === 'hollow') m.root.rotation.x = -1.45 * k * k;
    else if (m.kind === 'flyer') m.root.rotation.x = t * 5;
    else m.root.rotation.z = side * 1.4 * k * k;
    if (t > 6) m.root.position.y -= 0.003;
  };
  return m;
}
export const makeHollow = () => alive(rawHollow());
export const makeCrawler = () => alive(rawCrawler());
export const makeSpitter = () => alive(rawSpitter());
export const makeFlyer = () => alive(rawFlyer(1));
export function setCamera() {}

// ================= props =================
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
