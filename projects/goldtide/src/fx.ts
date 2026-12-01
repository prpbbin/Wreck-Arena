// Visual effects: particles (one InstancedMesh for all of them), coins that fly to the player,
// air blades, cut lines, shock rings, warning circles on the ground, and floating text.
import * as THREE from 'three';
import { scene, toScreen, GEO, flashLight, mat } from './gfx';
import { PAL } from './palette';

// ---------- particles ----------
const MAXP = 900;
const pGeo = new THREE.BoxGeometry(1, 1, 1);
const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const pMesh = new THREE.InstancedMesh(pGeo, pMat, MAXP);
pMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
pMesh.frustumCulled = false;
pMesh.count = 0;
// glowing particles: added on top of the frame, bright enough for bloom to catch them
const gMat = new THREE.MeshBasicMaterial({ color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
const gMesh = new THREE.InstancedMesh(pGeo, gMat, MAXP);
gMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
gMesh.frustumCulled = false;
gMesh.count = 0;
interface P { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; size: number; grow: number; g: number; drag: number; floor: number; color: THREE.Color; glow: boolean; }
const parts: P[] = [];
const dummy = new THREE.Object3D();

export function initFx() {
  pMesh.setColorAt(0, new THREE.Color(1, 1, 1));
  gMesh.setColorAt(0, new THREE.Color(1, 1, 1));
  scene.add(pMesh, gMesh);
  for (let i = 0; i < 24; i++) { const r = makeRing(); rings.push(r); scene.add(r.m); }
  for (let i = 0; i < 16; i++) { const b = makeBlade(); blades.push(b); scene.add(b.m); }
  for (let i = 0; i < 20; i++) { const w = makeWarn(); warns.push(w); scene.add(w.m); }
  scene.add(coinMesh);
}

export function burst(x: number, y: number, z: number, color: number, n: number, o: { speed?: number; up?: number; size?: number; life?: number; g?: number; grow?: number; drag?: number; spread?: number; glow?: number } = {}) {
  const c = new THREE.Color(color);
  if (o.glow) c.multiplyScalar(o.glow);
  for (let i = 0; i < n && parts.length < MAXP; i++) {
    const a = Math.random() * Math.PI * 2, s = (o.speed ?? 6) * (0.4 + Math.random() * 0.8);
    const sp = o.spread ?? 0.3;
    parts.push({
      x: x + (Math.random() - 0.5) * sp, y, z: z + (Math.random() - 0.5) * sp,
      vx: Math.cos(a) * s, vy: (o.up ?? 5) * (0.5 + Math.random()), vz: Math.sin(a) * s,
      life: (o.life ?? 0.6) * (0.6 + Math.random() * 0.8), max: 0, size: (o.size ?? 0.25) * (0.6 + Math.random() * 0.8),
      grow: o.grow ?? 0, g: o.g ?? 18, drag: o.drag ?? 1.5, floor: 0.05, color: c, glow: !!o.glow,
    });
    parts[parts.length - 1].max = parts[parts.length - 1].life;
  }
}
export const fxHit = (x: number, y: number, z: number) => { burst(x, y, z, 0xfff0c0, 8, { speed: 7, up: 4, size: 0.16, life: 0.25, glow: 3 }); flashLight(x, y, z, 0xffe0b0, 12, 0.1, 6); };
export const fxWood = (x: number, y: number, z: number) => { burst(x, y, z, PAL.woodLight, 10, { speed: 6, up: 6, size: 0.3, life: 0.9 }); burst(x, y, z, PAL.wood, 6, { speed: 4, up: 5, size: 0.25, life: 0.9 }); };
export const fxSplash = (x: number, z: number, n = 14, s = 1) => { burst(x, 0.2, z, PAL.foam, n, { speed: 3 * s, up: 8 * s, size: 0.35 * s, life: 0.8, g: 20 }); burst(x, 0.2, z, PAL.water, n / 2, { speed: 4 * s, up: 6 * s, size: 0.3 * s, life: 0.7 }); };
export const fxSmoke = (x: number, y: number, z: number, n = 8, s = 1) => burst(x, y, z, 0x8a8a96, n, { speed: 1.6 * s, up: 2 * s, size: 0.6 * s, life: 1.3, g: -1.5, grow: 1.2 * s, drag: 2, spread: 1.5 * s });
export const fxBoom = (x: number, y: number, z: number, s = 1) => {
  burst(x, y, z, PAL.fireHot, 12 * s, { speed: 9 * s, up: 7 * s, size: 0.5 * s, life: 0.45, glow: 3 });
  burst(x, y, z, PAL.fire, 16 * s, { speed: 7 * s, up: 6 * s, size: 0.6 * s, life: 0.6, grow: 0.8, glow: 2 });
  burst(x, y, z, PAL.fireHot, 10 * s, { speed: 12 * s, up: 9 * s, size: 0.12, life: 0.9, glow: 5, g: 14 });
  flashLight(x, y + 1, z, 0xff9a40, 70 * s, 0.3, 14 * s);
  fxSmoke(x, y + 0.5, z, 10 * s, s);
  ring(x, z, 0.3 + y * 0, 4 * s, 0.35, PAL.fireHot);
};
export const fxMagic = (x: number, y: number, z: number, c: number = PAL.magic, n = 12) => { burst(x, y, z, c, n, { speed: 4, up: 3, size: 0.2, life: 0.7, g: -2, glow: 3 }); flashLight(x, y + 0.5, z, c, 25, 0.35, 9); };
export const fxFire = (x: number, y: number, z: number) => burst(x, y, z, Math.random() < 0.5 ? PAL.fire : PAL.fireHot, 1, { speed: 0.6, up: 2.5, size: 0.1, life: 0.9, g: -2, glow: 4 });
// floating motes around the view: dust in the light, ash and embers near the volcano, spray at sea
export function ambient(dt: number, x: number, z: number, kind: string, w: number) {
  const n = dt * (kind === 'volcano' ? 40 : 16);
  for (let i = 0; i < n; i++) {
    const px = x + (Math.random() - 0.5) * w * 1.6, pz = z + (Math.random() - 0.5) * w * 1.6, py = 1 + Math.random() * 4;
    if (kind === 'volcano') {
      if (Math.random() < 0.3) burst(px, py + 3, pz, PAL.fireHot, 1, { speed: 0.4, up: -0.5, size: 0.07, life: 3, g: -0.2, glow: 4, drag: 0.5 });
      else burst(px, py + 4, pz, 0x5a5a60, 1, { speed: 0.5, up: -1, size: 0.09, life: 4, g: 0.1, drag: 0.5 });
    } else if (kind === 'sea') {
      if (Math.random() < 0.3) burst(px, 0.2, pz, 0xffffff, 1, { speed: 0.3, up: 0.8, size: 0.08, life: 1.5, g: 0.2, glow: 1.2 });
    } else burst(px, py, pz, 0xfff0b0, 1, { speed: 0.2, up: 0.1, size: 0.05, life: 4, g: -0.02, glow: 1.6, drag: 0.2 });
  }
}

// ---------- coins: fly out, bounce, then get pulled to the collector ----------
const MAXC = 160;
const coinMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 8), mat(PAL.coin, { metal: 0.9, rough: 0.3, emissive: 0x6a4a00, ei: 1 }), MAXC);
coinMesh.frustumCulled = false; coinMesh.count = 0;
interface Coin { x: number; y: number; z: number; vx: number; vy: number; vz: number; value: number; t: number; floor: number; }
const coins: Coin[] = [];
export function dropCoins(x: number, y: number, z: number, total: number, floor = 1) {
  if (total <= 0) return;
  const n = Math.min(14, Math.max(1, Math.round(Math.sqrt(total) * 0.9)));
  let left = total;
  for (let i = 0; i < n; i++) {
    const v = i === n - 1 ? left : Math.floor(total / n);
    left -= v;
    if (coins.length >= MAXC) { pendingGold += v; continue; }
    const a = Math.random() * Math.PI * 2, s = 2 + Math.random() * 4;
    coins.push({ x, y: y + 0.5, z, vx: Math.cos(a) * s, vy: 7 + Math.random() * 4, vz: Math.sin(a) * s, value: v, t: 0, floor });
  }
}
let pendingGold = 0;
// returns gold collected this frame
export function updateCoins(dt: number, px: number, py: number, pz: number, magnet: number) {
  let got = pendingGold; pendingGold = 0;
  for (let i = coins.length - 1; i >= 0; i--) {
    const c = coins[i];
    c.t += dt;
    const dx = px - c.x, dz = pz - c.z, d = Math.hypot(dx, dz);
    if (c.t > 0.6 && d < magnet) {
      const s = 30 * dt / Math.max(d, 0.1);
      c.x += dx * Math.min(1, s); c.z += dz * Math.min(1, s); c.y += (py + 1 - c.y) * Math.min(1, s);
      if (d < 0.8) { got += c.value; coins.splice(i, 1); continue; }
    } else {
      c.vy -= 25 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
      if (c.y < c.floor) { c.y = c.floor; c.vy = Math.abs(c.vy) * 0.4; c.vx *= 0.6; c.vz *= 0.6; }
    }
    if (c.t > 25) { got += c.value; coins.splice(i, 1); }     // never lose gold you earned
  }
  coinMesh.count = coins.length;
  coins.forEach((c, i) => {
    dummy.position.set(c.x, c.y, c.z); dummy.rotation.set(Math.PI / 2, c.t * 6, 0); dummy.scale.setScalar(1);
    dummy.updateMatrix(); coinMesh.setMatrixAt(i, dummy.matrix);
  });
  coinMesh.instanceMatrix.needsUpdate = true;
  return got;
}
export function collectAllCoins() { let g = pendingGold; for (const c of coins) g += c.value; coins.length = 0; pendingGold = 0; return g; }

// ---------- rings (shock waves) ----------
interface Ring { m: THREE.Mesh; t: number; dur: number; r0: number; r1: number; on: boolean; }
const ringGeo = new THREE.RingGeometry(0.85, 1, 32).rotateX(-Math.PI / 2);
function makeRing(): Ring {
  const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  m.visible = false; m.renderOrder = 2;
  return { m, t: 0, dur: 1, r0: 0, r1: 1, on: false };
}
const rings: Ring[] = [];
export function ring(x: number, z: number, y: number, r1: number, dur: number, color: number, r0 = 0.3) {
  const r = rings.find(q => !q.on) ?? rings[0];
  r.on = true; r.t = 0; r.dur = dur; r.r0 = r0; r.r1 = r1;
  r.m.position.set(x, y + 0.15, z);
  (r.m.material as THREE.MeshBasicMaterial).color.setHex(color).multiplyScalar(2);
  r.m.visible = true;
}

// ---------- air blades (Far Rend) ----------
interface Blade { m: THREE.Mesh; t: number; dur: number; x: number; z: number; dx: number; dz: number; len: number; on: boolean; w: number; y: number; }
const bladeGeo = (() => {
  // a thin crescent seen from above
  const s = new THREE.Shape();
  s.moveTo(-1, 0); s.quadraticCurveTo(0, 0.7, 1, 0); s.quadraticCurveTo(0, 0.25, -1, 0);
  return new THREE.ShapeGeometry(s, 8).rotateX(-Math.PI / 2);
})();
function makeBlade(): Blade {
  const m = new THREE.Mesh(bladeGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  m.visible = false; m.renderOrder = 3;
  return { m, t: 0, dur: 0.3, x: 0, z: 0, dx: 0, dz: 0, len: 10, on: false, w: 1, y: 1 };
}
const blades: Blade[] = [];
// a blade that flies from x,z along dir for len units in dur seconds
export function blade(x: number, y: number, z: number, dx: number, dz: number, len: number, width: number, dur = 0.22, color = 0xffffff) {
  const b = blades.find(q => !q.on) ?? blades[0];
  Object.assign(b, { on: true, t: 0, dur, x, z, dx, dz, len, w: width, y });
  (b.m.material as THREE.MeshBasicMaterial).color.setHex(color).multiplyScalar(3);
  b.m.visible = true;
  flashLight(x + dx * 2, y, z + dz * 2, 0xc8f0ff, 25, 0.25, 10);
  b.m.rotation.set(0, Math.atan2(dx, dz) + Math.PI, 0);
  b.m.scale.set(width, 1, width * 1.6);
}

// ---------- warning circles on the ground (boss attacks) ----------
interface Warn { m: THREE.Mesh; fill: THREE.Mesh; t: number; dur: number; on: boolean; }
const discGeo = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2);
function makeWarn(): Warn {
  const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.9, depthWrite: false }));
  const fill = new THREE.Mesh(discGeo, new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.35, depthWrite: false }));
  m.add(fill); m.visible = false; m.renderOrder = 2;
  return { m, fill, t: 0, dur: 1, on: false };
}
const warns: Warn[] = [];
export function warn(x: number, y: number, z: number, r: number, dur: number, color = 0xff2a2a) {
  const w = warns.find(q => !q.on) ?? warns[0];
  w.on = true; w.t = 0; w.dur = dur;
  w.m.position.set(x, y + 0.12, z); w.m.scale.setScalar(r); w.m.visible = true;
  (w.m.material as THREE.MeshBasicMaterial).color.setHex(color);
  (w.fill.material as THREE.MeshBasicMaterial).color.setHex(color);
}

// ---------- cut lines: a white flash where something was cut ----------
const lines: { m: THREE.Mesh; t: number }[] = [];
const lineMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 4, 4), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
export function cutLine(p: THREE.Vector3, normal: THREE.Vector3, size: number) {
  const m = new THREE.Mesh(GEO.plane, lineMat.clone());
  m.position.copy(p);
  m.lookAt(p.clone().add(normal));
  m.scale.set(size, size, 1);
  m.renderOrder = 3;
  scene.add(m);
  lines.push({ m, t: 0 });
}

// ---------- floating text ----------
const texts: { el: HTMLDivElement; p: THREE.Vector3; t: number; dur: number }[] = [];
let textLayer: HTMLElement | null = null;
export function floatText(p: THREE.Vector3, text: string, cls = '') {
  textLayer = textLayer || document.getElementById('floats');
  if (!textLayer || texts.length > 40) return;
  const el = document.createElement('div');
  el.className = 'ft ' + cls; el.textContent = text;
  textLayer.appendChild(el);
  texts.push({ el, p: p.clone(), t: 0, dur: cls.includes('big') ? 1.6 : 0.9 });
}

const scr = { x: 0, y: 0 };
export function updateFx(dt: number) {
  // particles
  let n = 0;
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.life -= dt;
    if (p.life <= 0) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; }
    p.vy -= p.g * dt;
    const dr = Math.exp(-p.drag * dt);
    p.vx *= dr; p.vz *= dr;
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    if (p.y < p.floor && p.g > 0) { p.y = p.floor; p.vy *= -0.3; p.vx *= 0.5; p.vz *= 0.5; }
    p.size = Math.max(0.01, p.size + p.grow * dt);
  }
  let ng = 0;
  for (const p of parts) {
    const k = Math.min(1, p.life / p.max * 2);
    dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(p.life * 5, p.life * 3, 0); dummy.scale.setScalar(p.size * k);
    dummy.updateMatrix();
    if (p.glow) { gMesh.setMatrixAt(ng, dummy.matrix); gMesh.setColorAt(ng, p.color); ng++; }
    else { pMesh.setMatrixAt(n, dummy.matrix); pMesh.setColorAt(n, p.color); n++; }
  }
  pMesh.count = n; gMesh.count = ng;
  pMesh.instanceMatrix.needsUpdate = true; gMesh.instanceMatrix.needsUpdate = true;
  if (pMesh.instanceColor) pMesh.instanceColor.needsUpdate = true;
  if (gMesh.instanceColor) gMesh.instanceColor.needsUpdate = true;

  for (const r of rings) if (r.on) {
    r.t += dt;
    const k = r.t / r.dur;
    if (k >= 1) { r.on = false; r.m.visible = false; continue; }
    const s = r.r0 + (r.r1 - r.r0) * (1 - (1 - k) ** 2);
    r.m.scale.set(s, 1, s);
    (r.m.material as THREE.MeshBasicMaterial).opacity = 1 - k;
  }
  for (const b of blades) if (b.on) {
    b.t += dt;
    const k = b.t / b.dur;
    if (k >= 1.3) { b.on = false; b.m.visible = false; continue; }
    const d = Math.min(1, k) * b.len;
    b.m.position.set(b.x + b.dx * d, b.y, b.z + b.dz * d);
    (b.m.material as THREE.MeshBasicMaterial).opacity = k < 1 ? 0.95 : (1.3 - k) / 0.3;
  }
  for (const w of warns) if (w.on) {
    w.t += dt;
    const k = w.t / w.dur;
    if (k >= 1) { w.on = false; w.m.visible = false; continue; }
    w.fill.scale.setScalar(k);
    (w.m.material as THREE.MeshBasicMaterial).opacity = 0.5 + 0.5 * Math.sin(w.t * 25);
  }
  for (let i = lines.length - 1; i >= 0; i--) {
    const l = lines[i]; l.t += dt;
    const k = l.t / 0.35;
    if (k >= 1) { scene.remove(l.m); (l.m.material as THREE.Material).dispose(); lines.splice(i, 1); continue; }
    (l.m.material as THREE.MeshBasicMaterial).opacity = 1 - k;
    l.m.scale.y = (1 - k) * 0.15 * l.m.scale.x + 0.02;
  }
  for (let i = texts.length - 1; i >= 0; i--) {
    const t = texts[i]; t.t += dt;
    if (t.t >= t.dur) { t.el.remove(); texts.splice(i, 1); continue; }
    t.p.y += dt * 2.2;
    toScreen(t.p, scr);
    t.el.style.transform = `translate(${scr.x | 0}px,${scr.y | 0}px) translate(-50%,-50%)`;
    t.el.style.opacity = String(Math.min(1, (t.dur - t.t) * 4));
  }
}

export function clearFx() {
  parts.length = 0; coins.length = 0;
  for (const t of texts) t.el.remove();
  texts.length = 0;
}
