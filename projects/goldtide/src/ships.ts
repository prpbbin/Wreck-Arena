// Ships: the player's ship, merchants with cargo, gang patrols, navy hunters and treasure galleons.
// Sailing, cannon broadsides, boarding, sinking and being cut in half.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { scene, vcMat, GEO, shake, toScreen, cam } from './gfx';
import { PAL } from './palette';
import { TEX } from './textures';
import { FACTIONS, ISLANDS, SHIP_NAMES, WORLD_R, type FactionId } from './data';
import { islands, type Island } from './world';
import { cutObject } from './slice';
import { burst, fxSplash, fxSmoke, fxBoom, dropCoins, floatText, cutLine } from './fx';
import { sfx } from './audio';
import { G, SHIP_HP, SHIP_CANNONS, SHIP_SPEED } from './state';
import { hooks, shoot, setDeckFn } from './combat';
import { rand, pick, dist, angDiff, turnTo, segDist, fmt, randi } from './util';

export type ShipSize = 'sloop' | 'brig' | 'galleon';
export type Role = 'player' | 'trade' | 'patrol' | 'hunt' | 'escort' | 'treasure';
export interface Ship {
  id: number; obj: THREE.Group; size: ShipSize; len: number; w: number; deckY: number;
  x: number; z: number; a: number; speed: number; vmax: number; turn: number;
  hp: number; max: number; team: 0 | 1 | 2; faction: FactionId; name: string; cargo: number;
  role: Role; dest: Island | null; home: Island | null; leader: Ship | null;
  cd: number; cannons: number; alive: boolean; sinking: number; looted: boolean; crew: number; level: number;
  intel: boolean; aggro: boolean; tag: HTMLDivElement | null; bar: HTMLDivElement | null; bob: number; captain: string;
  orbit: number; stuck: number;
}

const SPEC: Record<ShipSize, { len: number; w: number; masts: number; hp: number; cannons: number; crew: number; vmax: number; rank: number }> = {
  sloop: { len: 10, w: 3.8, masts: 1, hp: 180, cannons: 1, crew: 4, vmax: 15, rank: 1 },
  brig: { len: 15, w: 5.2, masts: 2, hp: 420, cannons: 2, crew: 6, vmax: 13.5, rank: 2 },
  galleon: { len: 22, w: 7.2, masts: 3, hp: 900, cannons: 4, crew: 9, vmax: 11.5, rank: 3 },
};
export const shipRank = (s: Ship) => SPEC[s.size].rank;

// ---------- model ----------

function pc(geo: THREE.BufferGeometry, color: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, rx = 0, ry = 0, rz = 0, tex: number = TEX.wood) {
  const g = geo.clone();
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
  const ng = g.index ? g.toNonIndexed() : g;
  const n = ng.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  ng.setAttribute('color', new THREE.BufferAttribute(a, 3));
  ng.setAttribute('tex', new THREE.BufferAttribute(new Float32Array(n).fill(tex), 1));
  ng.deleteAttribute('uv');
  return ng;
}
const modelCache = new Map<string, THREE.BufferGeometry>();
function shipGeo(size: ShipSize, sail: number, stripe: number, hull: number) {
  const key = size + sail + ':' + stripe + ':' + hull;
  const hit = modelCache.get(key); if (hit) return hit;
  const S = SPEC[size], L = S.len, W = S.w, P: THREE.BufferGeometry[] = [];
  P.push(pc(GEO.box, hull, 0, 0.55, -L * 0.05, W, 1.7, L * 0.72));                      // hull
  P.push(pc(GEO.cone4, hull, 0, 0.55, L * 0.38, W * 0.71, L * 0.3, 1.2, Math.PI / 2, 0, Math.PI / 4)); // bow
  P.push(pc(GEO.box, PAL.woodDark, 0, -0.1, -L * 0.05, W * 0.9, 0.5, L * 0.7));          // keel shadow line
  P.push(pc(GEO.box, PAL.woodLight, 0, 1.42, -L * 0.03, W - 0.5, 0.12, L * 0.74));       // deck
  for (const s of [-1, 1]) P.push(pc(GEO.box, PAL.woodDark, s * (W / 2 - 0.12), 1.75, -L * 0.03, 0.22, 0.55, L * 0.72)); // rails
  P.push(pc(GEO.box, hull, 0, 2.0, -L * 0.34, W - 0.3, 1.3, L * 0.16));                  // stern cabin
  P.push(pc(GEO.box, PAL.gold, 0, 2.0, -L * 0.42 - 0.02, W * 0.5, 0.5, 0.1));
  P.push(pc(GEO.cylLo, PAL.woodDark, 0, 1.5, L * 0.5, 0.12, L * 0.25, 0.12, Math.PI / 2 - 0.3, 0, 0)); // bowsprit
  const mz = S.masts === 1 ? [0.05] : S.masts === 2 ? [0.18, -0.12] : [0.28, 0.02, -0.22];
  for (const m of mz) {
    const h = L * 0.62;
    P.push(pc(GEO.cylLo, PAL.woodDark, 0, 1.4 + h / 2, L * m, 0.2, h, 0.2));
    for (const [y, w, hh] of [[0.45, 1.05, 0.34], [0.8, 0.85, 0.22]] as const) {
      P.push(pc(GEO.box, sail, 0, 1.4 + h * y, L * m + 0.25, W * w * 1.25, h * hh, 0.14, 0, 0, 0, TEX.cloth));
      P.push(pc(GEO.box, stripe, 0, 1.4 + h * y, L * m + 0.33, W * w * 1.26, h * hh * 0.25, 0.06, 0, 0, 0, TEX.cloth));
      P.push(pc(GEO.cylLo, PAL.woodDark, 0, 1.4 + h * (y + hh / 2), L * m, 0.08, W * w * 1.35, 0.08, 0, 0, Math.PI / 2));
    }
    P.push(pc(GEO.box, stripe, 0.4, 1.4 + h + 0.35, L * m, 0.8, 0.45, 0.06));            // flag
  }
  for (let i = 0; i < S.cannons; i++) for (const s of [-1, 1]) {
    const z = -L * 0.2 + (i + 0.5) * (L * 0.5 / S.cannons);
    P.push(pc(GEO.cylLo, PAL.iron, s * (W / 2 + 0.2), 1.1, z, 0.2, 0.8, 0.2, 0, 0, Math.PI / 2, TEX.metal));
  }
  const g = mergeGeometries(P)!;
  P.forEach(p => p.dispose());
  g.computeBoundingSphere();
  modelCache.set(key, g);
  return g;
}

let nextId = 1;
export const ships: Ship[] = [];
export let player: Ship;

function makeShip(size: ShipSize, faction: FactionId, role: Role, x: number, z: number, a: number, level = 1): Ship {
  const F = FACTIONS[faction];
  const sail = role === 'player' ? 0xfff6e6 : faction === 'none' ? 0xf2e6cc : faction === 'navy' ? 0xffffff : 0xf2e6cc;
  const stripe = role === 'player' ? 0xe0303a : role === 'treasure' ? PAL.gold : F.color;
  const hull = role === 'player' ? 0x8a4a2a : faction === 'navy' ? 0x2a3a6a : role === 'treasure' ? 0x6a3a1a : PAL.wood;
  const obj = new THREE.Group();
  const m = new THREE.Mesh(shipGeo(size, sail, stripe, hull), vcMat);
  m.castShadow = true; m.receiveShadow = true;
  obj.add(m);
  scene.add(obj);
  const S = SPEC[size];
  const s: Ship = {
    id: nextId++, obj, size, len: S.len, w: S.w, deckY: 1.5, x, z, a, speed: 0, vmax: S.vmax, turn: 0.9,
    hp: Math.round(S.hp * (1 + (level - 1) * 0.3)), max: Math.round(S.hp * (1 + (level - 1) * 0.3)),
    team: role === 'trade' || role === 'treasure' ? 2 : role === 'player' ? 0 : 1, faction, name: pick(SHIP_NAMES), cargo: 0,
    role, dest: null, home: null, leader: null, cd: rand(1, 3), cannons: S.cannons, alive: true, sinking: 0, looted: false,
    crew: S.crew + Math.floor(level / 2), level, intel: false, aggro: false, tag: null, bar: null, bob: Math.random() * 6, captain: '',
    orbit: Math.random() < 0.5 ? 1 : -1, stuck: 0,
  };
  if (role !== 'player') {
    const t = document.createElement('div'); t.className = 'stag'; document.getElementById('tags')!.appendChild(t); s.tag = t;
    const b = document.createElement('div'); b.className = 'ubar ship'; b.innerHTML = '<i></i>'; document.getElementById('tags')!.appendChild(b); s.bar = b;
  }
  ships.push(s);
  return s;
}

export function initShips() {
  const g = islands.find(i => i.def.id === 'gilly')!;
  player = makeShip('brig', 'none', 'player', g.dock.mx, g.dock.mz, Math.PI / 2 - g.dock.a);
  player.name = 'Lucky Debt';
  applyPlayerShip();
  setDeckFn(deckY);
}
export function applyPlayerShip() {
  player.max = SHIP_HP[G.ship.lv[0]];
  player.hp = Math.min(G.ship.hp, player.max);
  player.cannons = SHIP_CANNONS[G.ship.lv[1]];
  player.vmax = SHIP_SPEED[G.ship.lv[2]];
  player.turn = 0.85 + G.ship.lv[2] * 0.12;
}

// a point on the deck, or null
function toLocal(s: Ship, x: number, z: number) {
  const dx = x - s.x, dz = z - s.z, c = Math.cos(s.a), sn = Math.sin(s.a);
  return { lx: dx * c - dz * sn, lz: dx * sn + dz * c };
}
export function toWorld(s: Ship, lx: number, lz: number) {
  const c = Math.cos(s.a), sn = Math.sin(s.a);
  return { x: s.x + lx * c + lz * sn, z: s.z - lx * sn + lz * c };
}
function deckY(s: Ship, x: number, z: number) {
  const { lx, lz } = toLocal(s, x, z);
  if (Math.abs(lx) < s.w / 2 - 0.55 && lz > -s.len * 0.36 && lz < s.len * 0.36) return s.obj.position.y + s.deckY;
  return null;
}

// ---------- hits ----------

function hull(s: Ship) {   // the ship as a fat line from stern to bow
  const fx = Math.sin(s.a), fz = Math.cos(s.a), h = s.len * 0.45;
  return { ax: s.x - fx * h, az: s.z - fz * h, bx: s.x + fx * h, bz: s.z + fz * h, r: s.w / 2 };
}
export function shipsInCircle(x: number, z: number, r: number, team: number) {
  return ships.filter(s => s.alive && s.team !== team && (team !== 0 || s.role !== 'player') && (() => {
    const h = hull(s); return segDist(x, z, h.ax, h.az, h.bx, h.bz).d < r + h.r;
  })());
}
export function shipsInLine(x: number, z: number, dx: number, dz: number, len: number, w: number, team: number) {
  return ships.filter(s => {
    if (!s.alive || s.team === team || (team === 0 && s.role === 'player')) return false;
    if (dist(x, z, s.x, s.z) > len + s.len) return false;
    // sample the hull line against the slash segment
    const h = hull(s);
    for (let i = 0; i <= 6; i++) {
      const px = h.ax + (h.bx - h.ax) * i / 6, pz = h.az + (h.bz - h.az) * i / 6;
      if (segDist(px, pz, x, z, x + dx * len, z + dz * len).d < w / 2 + h.r) return true;
    }
    return false;
  });
}

export function damageShip(s: Ship, dmg: number, x: number, z: number) {
  if (!s.alive) return;
  dmg = Math.round(dmg);
  s.hp -= dmg;
  burst(x, 1.5, z, PAL.woodLight, 6, { speed: 5, up: 5, size: 0.3, life: 0.7 });
  if (s.role === 'player') {
    G.ship.hp = Math.max(0, s.hp);
    cam.hurt = Math.min(1, cam.hurt + dmg / 80); shake(0.25);
    floatText(new THREE.Vector3(x, 3, z), '-' + dmg, 'hurt');
    if (s.hp <= 0) shipEvents.onPlayerSunk();
    return;
  }
  floatText(new THREE.Vector3(x, 3, z), String(dmg), '');
  sfx.wood();
  if (s.team === 2) { s.team = 1; s.aggro = true; shipEvents.onAttackNeutral(s); }
  s.aggro = true;
  // escorts join in
  for (const o of ships) if (o.leader === s || s.leader === o) { o.aggro = true; o.team = 1; }
  if (s.hp <= 0) sink(s, false);
}

export const shipEvents = {
  onPlayerSunk: () => {},
  onAttackNeutral: (_s: Ship) => {},
  onSunk: (_s: Ship, _cut: boolean) => {},
};

export function sink(s: Ship, cut: boolean, cx = 0, cz = 0, dx = 0, dz = 1) {
  if (!s.alive) return;
  s.alive = false; s.sinking = 0.001;
  s.tag?.remove(); s.bar?.remove(); s.tag = null; s.bar = null;
  G.stats.ships++;
  if (cut) {
    const n = new THREE.Vector3(-dz, 0, dx).normalize();
    const pt = new THREE.Vector3(cx, 1.5, cz);
    cutObject(s.obj, pt, n, { sink: true, push: 1.5 });
    cutLine(pt.setY(3), n, s.len * 1.3);
    sfx.bigcut(); shake(0.8);
  } else {
    fxBoom(s.x, 1.5, s.z, 1.5); sfx.crash(); shake(0.4);
  }
  fxSplash(s.x, s.z, 30, 1.8);
  fxSmoke(s.x, 2, s.z, 16, 2);
  // cargo floats up: about half of it if the ship was not boarded
  if (!s.looted && s.cargo) dropCoins(s.x, 1, s.z, Math.round(s.cargo * (cut ? 0.55 : 0.45)), 0.35);
  shipEvents.onSunk(s, cut);
}

export function cutShip(s: Ship, x: number, z: number, dx: number, dz: number) {
  // the cut line passes through the ship where the slash crossed it
  const t = segDist(s.x, s.z, x, z, x + dx * 200, z + dz * 200);
  const cx = x + dx * 200 * t.t, cz = z + dz * 200 * t.t;
  floatText(new THREE.Vector3(s.x, 5, s.z), 'SPLIT!', 'big');
  sink(s, true, cx, cz, dx, dz);
}

// ---------- spawning the traffic ----------

const hubIds = ISLANDS.filter(i => i.hub).map(i => i.id);
const ports = ISLANDS.filter(i => i.id !== 'crownhold').map(i => i.id);
const isl = (id: string) => islands.find(i => i.def.id === id)!;

function spawnAt(from: Island) { return { x: from.dock.mx + rand(-6, 6), z: from.dock.mz + rand(-6, 6), a: Math.PI / 2 - from.dock.a }; }

export function spawnTrader(near?: { x: number; z: number }) {
  const choices = ports.map(isl);
  let from = pick(choices);
  if (near) { // prefer ports not too close to the player so ships appear out of sight
    const far = choices.filter(c => dist(c.def.x, c.def.z, near.x, near.z) > 120);
    if (far.length) from = pick(far);
  }
  let to = pick(choices.filter(c => c !== from));
  const big = Math.random() < 0.35;
  const f: FactionId = from.def.faction === 'navy' ? 'none' : Math.random() < 0.5 ? 'none' : from.def.faction;
  const p = spawnAt(from);
  const s = makeShip(big ? 'brig' : 'sloop', f, 'trade', p.x, p.z, p.a, 1);
  s.cargo = Math.round((big ? rand(1500, 5200) : rand(400, 1600)) / 10) * 10;
  s.dest = to; s.home = from;
  s.vmax *= 0.8;
  return s;
}
export function spawnTreasure() {
  const from = isl('crownhold'), to = isl(pick(hubIds));
  const p = spawnAt(from);
  const s = makeShip('galleon', 'navy', 'treasure', p.x, p.z, p.a, 3);
  s.cargo = Math.round(rand(18000, 60000) / 100) * 100;
  s.name = 'Royal ' + pick(['Payroll', 'Purse', 'Sovereign', 'Bounty', 'Crown']);
  s.captain = 'Captain ' + pick(['Ashby', 'Morrow', 'Quint', 'Hale', 'Dunmore']);
  s.dest = to; s.home = from; s.vmax *= 0.7; s.crew += 3;
  for (const off of [-1, 1]) {
    const e = makeShip('brig', 'navy', 'escort', p.x + off * 10, p.z - 8, p.a, 3);
    e.leader = s; e.orbit = off; e.cargo = 400; e.team = 2;
  }
  return s;
}
export function spawnPatrol(home: Island) {
  const a = Math.random() * 6.28, r = home.def.r + 40;
  const s = makeShip(home.def.danger >= 3 ? 'brig' : 'sloop', home.def.faction, 'patrol', home.def.x + Math.cos(a) * r, home.def.z + Math.sin(a) * r, 0, home.def.danger);
  s.home = home; s.cargo = randi(3, 12) * 100;
  return s;
}
export function spawnHunter(level: number) {
  const a = Math.random() * 6.28;
  const s = makeShip(level >= 4 ? 'galleon' : 'brig', 'navy', 'hunt', player.x + Math.cos(a) * 160, player.z + Math.sin(a) * 160, a + Math.PI, 2 + level);
  s.aggro = true; s.cargo = 800 + level * 300;
  // make sure it is not inside an island
  for (const is of islands) if (is.inside(s.x, s.z) > -10) { s.x += 80; }
  return s;
}

export function removeShip(s: Ship) {
  scene.remove(s.obj);
  s.tag?.remove(); s.bar?.remove();
  const i = ships.indexOf(s); if (i >= 0) ships.splice(i, 1);
}

// ---------- update ----------

const scr = { x: 0, y: 0 };
export let frozen = false;           // during boarding the two ships stop
export function setFrozen(f: boolean) { frozen = f; }

function avoid(s: Ship, want: number) {
  // look ahead; if land is there, turn along the shore
  const ahead = 14 + s.len;
  for (const is of islands) {
    if (dist(s.x, s.z, is.def.x, is.def.z) > is.def.r * 1.4 + ahead + 10) continue;
    const ax = s.x + Math.sin(want) * ahead, az = s.z + Math.cos(want) * ahead;
    if (is.inside(ax, az) > -8) {
      const out = Math.atan2(s.x - is.def.x, s.z - is.def.z);
      const t1 = out + Math.PI / 2, t2 = out - Math.PI / 2;
      return Math.abs(angDiff(want, t1)) < Math.abs(angDiff(want, t2)) ? t1 : t2;
    }
  }
  return want;
}

function fireAt(s: Ship, t: Ship, n: number, dmg: number) {
  // pick the side facing the target
  const side = Math.sign(Math.sin(Math.atan2(t.x - s.x, t.z - s.z) - s.a)) || 1;
  const sideA = s.a + side * Math.PI / 2;
  const d = dist(s.x, s.z, t.x, t.z), tt = d / 30;
  const tx = t.x + Math.sin(t.a) * t.speed * tt, tz = t.z + Math.cos(t.a) * t.speed * tt;
  for (let i = 0; i < n; i++) {
    const off = (i - (n - 1) / 2) * (s.len * 0.5 / Math.max(1, n));
    const p = toWorld(s, side * (s.w / 2 + 0.5), off);
    const ex = tx + rand(-2.5, 2.5), ez = tz + rand(-2.5, 2.5);
    const dx = ex - p.x, dz = ez - p.z, dd = Math.hypot(dx, dz) || 1;
    const tm = dd / 30;
    setTimeout(() => {
      if (!s.alive) return;
      shoot({ kind: 'ball', x: p.x, y: 1.6, z: p.z, vx: dx / tm, vz: dz / tm, vy: 4.9 * tm - 0.3 / tm, g: 9.8, dmg, team: s.team === 0 ? 0 : 1, life: tm + 0.6, ground: -0.5, ships: true,
        onEnd: (x, _y, z) => { fxSplash(x, z, 8, 0.8); sfx.splash(); } });
      fxSmoke(p.x + Math.sin(sideA) * 1, 1.6, p.z + Math.cos(sideA) * 1, 4, 0.8);
      burst(p.x, 1.6, p.z, PAL.fireHot, 4, { speed: 4, up: 1, size: 0.3, life: 0.2 });
      sfx.cannon();
    }, i * 110);
  }
}

// player broadside: aims at the nearest ship that is not friendly
export function playerFire() {
  if (player.cd > 0) return false;
  player.cd = 1.7 - G.ship.lv[1] * 0.15;
  const tgt = ships.filter(s => s.alive && s !== player && dist(s.x, s.z, player.x, player.z) < 42)
    .sort((a, b) => dist(a.x, a.z, player.x, player.z) - dist(b.x, b.z, player.x, player.z))[0];
  const dmg = 26 + G.ship.lv[1] * 8;
  if (tgt) fireAt(player, tgt, player.cannons, dmg);
  else {
    // no target: fire both sides for show
    for (const side of [-1, 1]) {
      const fake = { x: player.x + Math.sin(player.a + side * 1.57) * 25, z: player.z + Math.cos(player.a + side * 1.57) * 25, a: 0, speed: 0 } as Ship;
      fireAt(player, fake, player.cannons, dmg);
    }
  }
  shake(0.25);
  return true;
}

export function updateShips(dt: number, t: number, steer: { x: number; z: number; mag: number } | null) {
  for (let i = ships.length - 1; i >= 0; i--) {
    const s = ships[i];
    s.bob += dt;
    if (!s.alive) {
      s.sinking += dt;
      s.obj.position.y -= dt * 0.8; s.obj.rotation.z += dt * 0.15;
      if (s.sinking > 6) removeShip(s);
      continue;
    }
    s.cd -= dt;
    if (s.role === 'player') {
      if (steer && !frozen) {
        if (steer.mag > 0.15) {
          const want = Math.atan2(steer.x, steer.z);
          s.a = turnTo(s.a, want, s.turn * dt * (0.6 + Math.min(1, s.speed / s.vmax) * 0.6));
          const align = Math.max(0, Math.cos(angDiff(s.a, want)));
          s.speed += (s.vmax * steer.mag * (0.35 + 0.65 * align) - s.speed) * dt * 0.9;
        } else s.speed *= Math.exp(-dt * 0.8);
      } else s.speed *= Math.exp(-dt * 3);
    } else if (!frozen || !s.aggro) shipAI(s, dt);
    else s.speed *= Math.exp(-dt * 3);

    let nx = s.x + Math.sin(s.a) * s.speed * dt, nz = s.z + Math.cos(s.a) * s.speed * dt;
    // islands: stop at the shore and get pushed out
    for (const is of islands) {
      if (dist(nx, nz, is.def.x, is.def.z) > is.def.r * 1.4 + s.len) continue;
      const bow = { x: nx + Math.sin(s.a) * s.len * 0.45, z: nz + Math.cos(s.a) * s.len * 0.45 };
      for (const p of [bow, { x: nx, z: nz }]) {
        const ins = is.inside(p.x, p.z);
        if (ins > -2.5) {
          const out = Math.atan2(nz - is.def.z, nx - is.def.x);
          nx += Math.cos(out) * (ins + 2.5) * 0.5; nz += Math.sin(out) * (ins + 2.5) * 0.5;
          s.speed *= 0.5; s.stuck += dt;
        }
      }
    }
    // the storm wall pushes everyone back
    const R = Math.hypot(nx, nz);
    if (R > WORLD_R - 18) {
      const k = (R - (WORLD_R - 18)) / R;
      nx -= nx * k; nz -= nz * k;
      if (s.role === 'player') { stormHit += dt; }
    }
    s.x = nx; s.z = nz;
    // ships do not overlap
    for (const o of ships) {
      if (o === s || !o.alive) continue;
      const d = dist(s.x, s.z, o.x, o.z), m = (s.w + o.w) * 0.6 + 1;
      if (d < m && d > 0.01) { const k = (m - d) / d * 0.5; s.x += (s.x - o.x) * k * 0.5; s.z += (s.z - o.z) * k * 0.5; }
    }
    s.obj.position.set(s.x, Math.sin(s.bob * 1.3) * 0.12 - 0.1, s.z);
    s.obj.rotation.set(Math.sin(s.bob * 0.9) * 0.03, s.a, Math.sin(s.bob * 1.1) * 0.04);
    // wake
    if (s.speed > 3 && Math.random() < s.speed / 25) {
      const p = toWorld(s, rand(-s.w / 2, s.w / 2), -s.len * 0.45);
      burst(p.x, 0.15, p.z, PAL.foam, 1, { speed: 0.5, up: 0.5, size: 0.4, life: 1.2, g: 0, drag: 3 });
    }
    // labels
    if (s.tag) {
      const vis = toScreen(new THREE.Vector3(s.x, 9, s.z), scr);
      const on = vis && scr.x > -60 && scr.x < innerWidth + 60 && scr.y > -40 && scr.y < innerHeight + 40;
      s.tag.style.display = on ? '' : 'none';
      if (on) {
        const txt = s.intel ? `${s.name}  $${fmt(s.cargo)}` : s.role === 'hunt' || s.role === 'escort' ? FACTIONS[s.faction].name : s.name;
        if (s.tag.textContent !== txt) s.tag.textContent = txt;
        s.tag.className = 'stag' + (s.intel ? ' intel' : '') + (s.team === 1 ? ' hostile' : '');
        s.tag.style.transform = `translate(${scr.x | 0}px,${scr.y | 0}px) translate(-50%,-100%)`;
      }
      if (s.bar) {
        const show = on && s.hp < s.max;
        s.bar.style.display = show ? '' : 'none';
        if (show) { s.bar.style.transform = `translate(${scr.x | 0}px,${(scr.y + 4) | 0}px) translate(-50%,0)`; (s.bar.firstChild as HTMLElement).style.width = (s.hp / s.max * 100) + '%'; }
      }
    }
    // despawn ships that wander far from the player (not the important ones)
    if (s.role !== 'player' && s.role !== 'treasure' && !s.intel && dist(s.x, s.z, player.x, player.z) > 520) removeShip(s);
  }
}
export let stormHit = 0;
export function takeStorm() { const v = stormHit; stormHit = 0; return v; }

function shipAI(s: Ship, dt: number) {
  const pd = dist(s.x, s.z, player.x, player.z);
  const hostileToPlayer = s.team === 1 && player.alive;
  let want = s.a, throttle = 0.6;

  if (s.role === 'patrol' && !s.aggro && hostileToPlayer && pd < 55 && G.mode !== 'land') s.aggro = true;
  if (s.role === 'escort' && s.leader && !s.leader.alive) { s.role = 'hunt'; s.aggro = true; s.team = 1; }
  if (s.role === 'escort' && s.leader?.aggro) { s.aggro = true; s.team = 1; }

  if (s.aggro && s.team === 1 && (s.role === 'trade' || s.role === 'treasure')) {
    // merchants run away from the player
    want = Math.atan2(s.x - player.x, s.z - player.z); throttle = 1.05;
    if (s.cd <= 0 && pd < 26) { s.cd = 4; fireAt(s, player, Math.max(1, s.cannons - 1), 14); }
    if (pd > 260) { s.aggro = false; }
  } else if (s.aggro && s.team === 1 && G.mode !== 'land') {
    // fight: circle the player at a broadside distance
    const to = Math.atan2(player.x - s.x, player.z - s.z);
    if (pd > 26) { want = to; throttle = 1; }
    else { want = to + s.orbit * Math.PI / 2 * (pd < 14 ? 1.3 : 1); throttle = 0.75; }
    if (s.cd <= 0 && pd < 32) {
      const side = Math.abs(Math.abs(angDiff(s.a, to)) - Math.PI / 2);
      if (side < 0.9) { s.cd = rand(2.6, 3.6); fireAt(s, player, s.cannons, 14 + s.level * 5); }
    }
    if (pd > 200 && s.role !== 'hunt') s.aggro = false;
  } else if (s.role === 'escort' && s.leader) {
    const p = toWorld(s.leader, s.orbit * 10, -6);
    want = Math.atan2(p.x - s.x, p.z - s.z);
    throttle = Math.min(1.2, dist(s.x, s.z, p.x, p.z) / 10);
    s.speed = Math.min(s.speed, s.leader.speed * 1.4 + 2);
  } else if (s.dest) {
    want = Math.atan2(s.dest.dock.mx - s.x, s.dest.dock.mz - s.z);
    if (dist(s.x, s.z, s.dest.dock.mx, s.dest.dock.mz) < 18) {
      // arrived: the ship docks and leaves the map, its escorts too
      for (const o of ships) if (o.leader === s) removeShip(o);
      removeShip(s);
      return;
    }
  } else if (s.home) {
    // patrol circle
    const out = Math.atan2(s.x - s.home.def.x, s.z - s.home.def.z);
    const r = dist(s.x, s.z, s.home.def.x, s.home.def.z), goal = s.home.def.r + 40;
    want = out + s.orbit * (Math.PI / 2 + (r - goal) * 0.03);
    throttle = 0.5;
  }
  want = avoid(s, want);
  s.a = turnTo(s.a, want, s.turn * dt);
  s.speed += (s.vmax * throttle - s.speed) * dt * 0.6;
}

export function nearestDock(maxD: number) {
  let best: Island | null = null, bd = maxD;
  for (const is of islands) { const d = dist(player.x, player.z, is.dock.mx, is.dock.mz); if (d < bd) { bd = d; best = is; } }
  return best;
}
export function boardable() {
  return ships.find(s => s.alive && s !== player && s.team !== 0 && s.hp < s.max * 0.45 && dist(s.x, s.z, player.x, player.z) < (s.len + player.len) / 2 + 9);
}

// plug ship hit tests into combat
hooks.shipsInCircle = shipsInCircle;
hooks.shipsInLine = shipsInLine;
hooks.damageShip = damageShip;
