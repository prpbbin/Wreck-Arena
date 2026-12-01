// Fighting on land and on decks: units (crew, enemies, bosses, townsfolk), movement with collisions,
// actions with a hit moment, projectiles, damage, cutting and breaking props, and the enemy AI.
import * as THREE from 'three';
import { scene, cam, shake, mat, GEO, flat, toScreen, flashLight, glow } from './gfx';
import { createCharacter, animate, dissolve, type Rig, type Anim, type Look } from './character';
import { createBeast, animateBeast, BEASTS, type Beast, type BeastKind } from './creature';
import { ENEMIES, FACTIONS, GRUNT_LINES, type EnemyDef, type FactionId } from './data';
import { type Island, type Prop, type Camp, propsNear, PROP_TOUGH } from './world';
import { cutObject } from './slice';
import { burst, fxHit, fxWood, fxBoom, dropCoins, floatText, cutLine, ring, fxSmoke, fxMagic, fxSplash, warn } from './fx';
import { sfx, say } from './audio';
import { G } from './state';
import { PAL } from './palette';
import { pick, rand, dist, angDiff, turnTo, segDist, clamp } from './util';
import type { Ship } from './ships';

export interface Unit {
  id: number; rig: Rig | Beast; anim: Anim; beast?: BeastKind;
  x: number; y: number; z: number; vx: number; vz: number; face: number;
  r: number; hp: number; max: number; team: 0 | 1 | 2;
  kind: 'crew' | 'grunt' | 'elite' | 'boss' | 'npc';
  def?: EnemyDef; crewId?: string; bossId?: string;
  faction: FactionId; speed: number; dmg: number;
  cd: number; act: string | null; actT: number; actDur: number; hitAt: number; actHit: boolean; onHit?: () => void;
  stun: number; inv: number; dead: boolean; deadT: number;
  home: { x: number; z: number; r: number } | null; camp?: Camp; island: Island | null; ship?: Ship | null;
  name?: string; job?: string; tag?: HTMLDivElement; bar?: HTMLDivElement; gold: number;
  ai: Record<string, any>; slow: number; alert: boolean; added: boolean;
  hidden?: boolean; mvx?: number; mvz?: number; px?: number; pz?: number;   // hiding in a bush; measured velocity
}

let nextId = 1;
export const units: Unit[] = [];
export let time = 0;
export function setTime(t: number) { time = t; }

// other modules plug in here (missions, bosses, ui) without import cycles
export const hooks = {
  onKill: (_u: Unit) => {},
  onPropCut: (_p: Prop) => {},
  onCrewHurt: (_dmg: number) => {},
  bossAI: (_u: Unit, _dt: number) => {},
  beastAI: (_u: Unit, _dt: number) => 0 as number,
  shipsInLine: (_x: number, _z: number, _dx: number, _dz: number, _len: number, _w: number, _team: number): Ship[] => [],
  shipsInCircle: (_x: number, _z: number, _r: number, _team: number): Ship[] => [],
  damageShip: (_s: Ship, _d: number, _x: number, _z: number) => {},
  player: () => null as Unit | null,
};

const tagLayer = () => document.getElementById('tags')!;

export function makeUnit(o: { look?: Look; beast?: BeastKind; beastScale?: number; x: number; z: number; team: 0 | 1 | 2; kind: Unit['kind']; hp: number; speed: number; dmg?: number;
  faction?: FactionId; def?: EnemyDef; name?: string; island: Island | null; ship?: Ship | null; r?: number; gold?: number }): Unit {
  const rig = o.beast ? createBeast(o.beast, o.beastScale ?? 1) : createCharacter(o.look!);
  const u: Unit = {
    id: nextId++, rig, anim: { speed: 0, action: null, actT: 0, hurt: 0, ko: false, swim: 0 }, beast: o.beast,
    x: o.x, y: 1, z: o.z, vx: 0, vz: 0, face: Math.random() * 6.28, r: o.r ?? (o.beast ? BEASTS[o.beast].r * (o.beastScale ?? 1) : 0.6 * (o.look!.width ?? 1) * (o.look!.scale ?? 1)),
    hp: o.hp, max: o.hp, team: o.team, kind: o.kind, def: o.def, faction: o.faction ?? 'none', speed: o.speed, dmg: o.dmg ?? 10,
    cd: rand(0.5, 1.5), act: null, actT: 0, actDur: 1, hitAt: 0.5, actHit: false,
    stun: 0, inv: 0, dead: false, deadT: 0, home: null, island: o.island, ship: o.ship ?? null,
    name: o.name, gold: o.gold ?? 0, ai: {}, slow: 1, alert: false, added: false,
  };
  u.y = groundAt(u, u.x, u.z) ?? 1;
  addUnit(u);
  if (o.name) {
    const t = document.createElement('div');
    t.className = 'tag ' + (o.kind === 'boss' ? 'boss' : o.team === 2 ? 'npc' : 'elite');
    t.textContent = o.name;
    tagLayer().appendChild(t); u.tag = t;
  }
  if (o.team === 1) {
    const b = document.createElement('div'); b.className = 'ubar'; b.innerHTML = '<i></i>';
    tagLayer().appendChild(b); u.bar = b; b.style.display = 'none';
  }
  return u;
}
export function addUnit(u: Unit) {
  if (!u.added) { scene.add(u.rig.root); units.push(u); u.added = true; }
}
export function removeUnit(u: Unit) {
  scene.remove(u.rig.root);
  const i = units.indexOf(u); if (i >= 0) units.splice(i, 1);
  u.added = false;
  u.tag?.remove(); u.bar?.remove(); u.tag = undefined; u.bar = undefined;
}
export function clearUnits(keep?: (u: Unit) => boolean) {
  for (const u of [...units]) if (!keep || !keep(u)) removeUnit(u);
}

export function enemyLook(f: FactionId, kind: EnemyDef['kind'], seed = Math.random()): Look {
  const F = FACTIONS[f];
  const skins = [PAL.skin1, PAL.skin2, PAL.skin3, PAL.skin4];
  const hairs = [0x2a1a12, 0x6a3a1a, 0xd8a040, 0x1a1a1a, 0x8a8a8a];
  const styles: Look['hairStyle'][] = ['messy', 'bald', 'slick', 'mohawk', 'long'];
  const s = (n: number) => Math.floor((seed * 997 * (n + 1)) % 1 * 1000);
  const e = ENEMIES[kind];
  return {
    skin: f === 'choir' ? 0x8ab8b0 : skins[s(1) % 4], shirt: kind === 'officer' ? F.color : F.shirt, pants: F.pants, shoes: 0x1a1a1a,
    hair: hairs[s(2) % hairs.length], hairStyle: styles[s(3) % styles.length],
    hat: kind === 'officer' ? (f === 'navy' ? 'bicorne' : 'tricorn') : F.hat, hatColor: kind === 'officer' ? (f === 'navy' ? 0x1a1a2a : F.color) : F.hatColor,
    extras: kind === 'brute' ? ['belly', 'beard'] : kind === 'officer' ? ['coat'] : s(4) % 3 === 0 ? ['sash'] : [],
    extraColor: kind === 'officer' ? (f === 'navy' ? 0x1a2a6a : 0x2a1a1a) : F.color,
    weapon: e.weapon, height: e.height, width: e.width, browTilt: 0.35,
  };
}

export function spawnEnemy(kind: EnemyDef['kind'], f: FactionId, x: number, z: number, island: Island | null, level: number, opts: { ship?: Ship | null; name?: string; hpMul?: number } = {}) {
  const d = ENEMIES[kind], k = 1 + (level - 1) * 0.35;
  const u = makeUnit({
    look: enemyLook(f, kind), x, z, team: 1, kind: opts.name ? 'elite' : 'grunt', hp: Math.round(d.hp * k * (opts.hpMul ?? 1)), speed: d.speed,
    dmg: d.dmg * (1 + (level - 1) * 0.25), faction: f, def: d, island, ship: opts.ship, name: opts.name,
    gold: Math.round(rand(d.gold[0], d.gold[1]) * (1 + (level - 1) * 0.6)),
  });
  u.home = { x, z, r: 30 };
  return u;
}

// ---------- ground and movement ----------

export function groundAt(u: Unit, x: number, z: number): number | null {
  if (u.ship) return shipDeckY(u.ship, x, z);
  if (!u.island) return 1;
  return u.island.groundY(x, z);
}
// set by ships.ts
export let shipDeckY: (s: Ship, x: number, z: number) => number | null = () => null;
export function setDeckFn(f: typeof shipDeckY) { shipDeckY = f; }

function solidProps(u: Unit) {
  if (u.ship || !u.island) return [] as Prop[];
  return propsNear(u.x, u.z, 4).filter(p => p.solid && p.alive);
}

export function moveUnit(u: Unit, dx: number, dz: number) {
  let nx = u.x + dx, nz = u.z + dz;
  if (groundAt(u, nx, nz) === null) {
    if (groundAt(u, nx, u.z) !== null) nz = u.z;
    else if (groundAt(u, u.x, nz) !== null) nx = u.x;
    else { nx = u.x; nz = u.z; }
  }
  for (const p of solidProps(u)) {
    const ddx = nx - p.x, ddz = nz - p.z, d = Math.hypot(ddx, ddz), min = p.r + u.r;
    if (d < min && d > 0.001) {
      const px = p.x + ddx / d * min, pz = p.z + ddz / d * min;
      if (groundAt(u, px, pz) !== null) { nx = px; nz = pz; }
    }
  }
  u.x = nx; u.z = nz;
  const gy = groundAt(u, u.x, u.z);
  if (gy !== null) u.y += (gy - u.y) * 0.5;
}

// ---------- actions ----------

export function startAction(u: Unit, name: string, dur: number, hitAt: number, onHit?: () => void) {
  u.act = name; u.actT = 0; u.actDur = dur; u.hitAt = hitAt; u.actHit = false; u.onHit = onHit;
}

// ---------- damage ----------

export interface HitOpts { knock?: number; stun?: number; fromX?: number; fromZ?: number; cut?: boolean; color?: string; crit?: boolean; }

export function damage(u: Unit, dmg: number, o: HitOpts = {}) {
  if (u.dead || u.inv > 0 || u.team === 2) return false;
  const plr = hooks.player();
  if (u.team === 1 && plr && (plr.ai.ambushT ?? 0) > 0) { dmg *= 2; o.crit = true; floatText(new THREE.Vector3(u.x, u.y + u.rig.height + 1.2, u.z), 'AMBUSH!', 'big'); plr.ai.ambushT = 0.15; }
  // the crab's shell blocks hits from the front
  if (u.beast === 'crab' && o.fromX !== undefined && Math.abs(angDiff(u.face, Math.atan2(o.fromX - u.x, (o.fromZ ?? u.z) - u.z))) < 0.9) {
    dmg *= 0.3; floatText(new THREE.Vector3(u.x, u.y + 2.5, u.z), 'BLOCKED', 'steal');
  }
  dmg = Math.max(1, Math.round(dmg));
  u.hp -= dmg;
  u.anim.hurt = 0.25;
  const p = new THREE.Vector3(u.x, u.y + u.rig.height, u.z);
  if (u.team === 0) {
    cam.hurt = Math.min(1, cam.hurt + dmg / 40); shake(0.3); sfx.hurt();
    hooks.onCrewHurt(dmg);
    floatText(p, '-' + dmg, 'hurt');
  } else {
    sfx.hit(); fxHit(u.x, u.y + 1.2, u.z);
    floatText(p, String(dmg), o.crit ? 'crit' : '');
    const pl = hooks.player();
    if (pl && u.kind !== 'boss') { u.ai.lk = { x: pl.x, z: pl.z }; u.ai.lost = 0; if (!u.alert) { u.alert = true; u.ai.state = 'fight'; } noise(u.x, u.z, 12, pl.x, pl.z); }
  }
  if (o.knock && u.kind !== 'boss') {
    const dx = u.x - (o.fromX ?? u.x), dz = u.z - (o.fromZ ?? u.z), d = Math.hypot(dx, dz) || 1;
    u.vx += dx / d * o.knock; u.vz += dz / d * o.knock;
  }
  if (o.stun) u.stun = Math.max(u.stun, u.kind === 'boss' ? o.stun * 0.25 : o.stun);
  if (u.hp <= 0) {
    u.hp = 0;
    if (u.team === 0) { u.dead = true; u.anim.ko = true; }
    else kill(u);
  }
  return true;
}

function kill(u: Unit) {
  u.dead = true; u.deadT = 0; u.anim.ko = true; u.act = null;
  u.tag?.remove(); u.bar?.remove(); u.tag = undefined; u.bar = undefined;
  if (u.gold) dropCoins(u.x, u.y, u.z, u.gold, u.y + 0.1);
  G.stats.kills++;
  hooks.onKill(u);
}

// ---------- props ----------

const UP = new THREE.Vector3(0, 1, 0);
export function cutProp(p: Prop, point: THREE.Vector3, normal: THREE.Vector3) {
  if (!p.alive || !p.cuttable) return false;
  p.alive = false; p.respawn = time + 200;
  cutObject(p.obj, point, normal, { floor: p.obj.position.y });
  cutLine(point, normal, Math.max(2.5, p.r * 2.4));
  fxWood(p.x, point.y, p.z);
  if (p.loot) dropCoins(p.x, point.y, p.z, p.loot, p.obj.position.y + 0.1);
  G.stats.cuts++;
  if (p.r > 3) { sfx.crash(); shake(0.35); fxSmoke(p.x, 2, p.z, 14, 1.6); } else sfx.wood();
  hooks.onPropCut(p);
  return true;
}
// vertical cut along a line direction (Far Rend): the thing splits into left and right halves
export function cutPropAlong(p: Prop, dx: number, dz: number) {
  const n = new THREE.Vector3(-dz, 0, dx).normalize();
  // the line passes through the prop's center; nudge so halves are not perfectly equal
  const pt = new THREE.Vector3(p.x + n.x * rand(-0.2, 0.2), p.obj.position.y + p.h * 0.5, p.z + n.z * rand(-0.2, 0.2));
  return cutProp(p, pt, n);
}
// a diagonal cut where the hand touched: the top slides off
export function cutPropTouch(p: Prop, fx: number, fz: number) {
  const side = new THREE.Vector3(-fz, 0, fx).multiplyScalar(Math.random() < 0.5 ? 1 : -1);
  const n = side.multiplyScalar(0.55).add(UP).normalize();
  const pt = new THREE.Vector3(p.x, p.obj.position.y + Math.min(p.h * 0.45, 1.6), p.z);
  return cutProp(p, pt, n);
}
export function breakProp(p: Prop) {
  if (!p.alive || !p.cuttable) return false;
  const a = Math.random() * 6.28;
  const n = new THREE.Vector3(Math.cos(a), rand(0.3, 1), Math.sin(a)).normalize();
  const ok = cutProp(p, new THREE.Vector3(p.x, p.obj.position.y + p.h * 0.4, p.z), n);
  if (ok) burst(p.x, 1.5, p.z, PAL.woodDark, 10, { speed: 7, up: 7, size: 0.35, life: 1 });
  return ok;
}
export function propTough(p: Prop) { return PROP_TOUGH[p.kind] ?? 0; }

// ---------- area queries ----------

export function enemiesOf(team: number) { return units.filter(u => !u.dead && u.team !== team && u.team !== 2 && u.added); }

export function inArc(x: number, z: number, face: number, range: number, half: number, team: number) {
  return enemiesOf(team).filter(u => {
    const d = dist(x, z, u.x, u.z);
    if (d > range + u.r) return false;
    return d < u.r + 0.6 || Math.abs(angDiff(face, Math.atan2(u.x - x, u.z - z))) < half;
  });
}
export function inCircle(x: number, z: number, r: number, team: number) {
  return enemiesOf(team).filter(u => dist(x, z, u.x, u.z) < r + u.r);
}
export function inLine(x: number, z: number, dx: number, dz: number, len: number, w: number, team: number) {
  return enemiesOf(team).map(u => ({ u, s: segDist(u.x, u.z, x, z, x + dx * len, z + dz * len) }))
    .filter(o => o.s.d < w / 2 + o.u.r).sort((a, b) => a.s.t - b.s.t).map(o => o.u);
}
export function propsInLine(x: number, z: number, dx: number, dz: number, len: number, w: number) {
  const mx = x + dx * len / 2, mz = z + dz * len / 2;
  return propsNear(mx, mz, len / 2 + 4).filter(p => segDist(p.x, p.z, x, z, x + dx * len, z + dz * len).d < w / 2 + p.r * 0.8);
}
export function propsInArc(x: number, z: number, face: number, range: number, half: number) {
  return propsNear(x, z, range + 3).filter(p => {
    const d = dist(x, z, p.x, p.z);
    return d < range + p.r && (d < p.r + 0.5 || Math.abs(angDiff(face, Math.atan2(p.x - x, p.z - z))) < half);
  });
}
export function propsInCircle(x: number, z: number, r: number) {
  return propsNear(x, z, r + 3).filter(p => dist(x, z, p.x, p.z) < r + p.r * 0.7);
}
export function nearestEnemy(x: number, z: number, team: number, range: number) {
  let best: Unit | null = null, bd = range;
  for (const u of enemiesOf(team)) { const d = dist(x, z, u.x, u.z); if (d < bd) { bd = d; best = u; } }
  return best;
}

// ---------- projectiles ----------

export interface Proj {
  x: number; y: number; z: number; vx: number; vy: number; vz: number; g: number; r: number; dmg: number; team: number;
  life: number; mesh: THREE.Mesh; kind: string; homing: Unit | null; pierce: number; hit: Set<number>;
  ground: number; onEnd?: (x: number, y: number, z: number) => void; knock: number; stun: number; ships: boolean; bounce: number; trail?: number;
  steal?: number;
}
export const projs: Proj[] = [];
const projLook: Record<string, () => THREE.Mesh> = {
  bullet: () => new THREE.Mesh(GEO.sphereLo, flat(0x2a2a2a)),
  ball: () => new THREE.Mesh(GEO.sphereLo, flat(0x1a1a22)),
  bomb: () => new THREE.Mesh(GEO.sphereLo, flat(0x1a1a1a)),
  bolt: () => new THREE.Mesh(GEO.sphereLo, glow(0x8aff6a, 5)),
  fire: () => new THREE.Mesh(GEO.sphereLo, glow(PAL.fire, 5)),
  coin: () => new THREE.Mesh(GEO.cylLo, mat(PAL.gold, { metal: 0.9, rough: 0.3, emissive: 0x6a4a00 })),
  water: () => new THREE.Mesh(GEO.sphereLo, mat(PAL.water, { rough: 0.1 })),
  barrel: () => new THREE.Mesh(GEO.cyl, mat(PAL.wood)),
  gold: () => new THREE.Mesh(GEO.box, mat(PAL.gold, { metal: 0.9, rough: 0.3 })),
};
const PSIZE: Record<string, number> = { bullet: 0.14, ball: 0.4, bomb: 0.35, bolt: 0.3, fire: 0.45, coin: 0.3, water: 0.35, barrel: 0.5, gold: 0.7 };
const pool: Record<string, THREE.Mesh[]> = {};

export function shoot(o: Partial<Proj> & { x: number; y: number; z: number; vx: number; vz: number; dmg: number; team: number; kind: string }) {
  const list = pool[o.kind] ?? (pool[o.kind] = []);
  const mesh = list.pop() ?? projLook[o.kind]();
  const s = PSIZE[o.kind];
  if (o.kind === 'coin') mesh.scale.set(s, 0.06, s); else if (o.kind === 'barrel') mesh.scale.set(0.45, 0.9, 0.45); else mesh.scale.setScalar(s);
  mesh.position.set(o.x, o.y, o.z);
  scene.add(mesh);
  if (o.team === 0 && o.kind === 'bullet') { const pl = hooks.player(); if (pl) noise(o.x, o.z, 18, pl.x, pl.z); }
  if (o.kind === 'bullet' || o.kind === 'ball') flashLight(o.x, o.y, o.z, 0xffc070, o.kind === 'ball' ? 40 : 15, 0.08, 8);
  const p: Proj = { vy: 0, g: 0, r: 0.4, life: 2, homing: null, pierce: 0, hit: new Set(), ground: -5, knock: 0, stun: 0, ships: false, bounce: 0, ...o, mesh };
  projs.push(p);
  return p;
}
function endProj(i: number) {
  const p = projs[i];
  scene.remove(p.mesh);
  (pool[p.kind] ??= []).push(p.mesh);
  projs.splice(i, 1);
}

export function updateProjs(dt: number) {
  for (let i = projs.length - 1; i >= 0; i--) {
    const p = projs[i];
    p.life -= dt;
    if (p.homing && !p.homing.dead) {
      const dx = p.homing.x - p.x, dz = p.homing.z - p.z, d = Math.hypot(dx, dz) || 1;
      const sp = Math.hypot(p.vx, p.vz);
      p.vx += (dx / d * sp - p.vx) * Math.min(1, dt * 6); p.vz += (dz / d * sp - p.vz) * Math.min(1, dt * 6);
      p.y += ((p.homing.y + 1.2) - p.y) * Math.min(1, dt * 5);
    }
    p.vy -= p.g * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    p.mesh.position.set(p.x, p.y, p.z);
    if (p.kind === 'coin' || p.kind === 'barrel') p.mesh.rotation.x += dt * 12;
    if (p.kind === 'fire' && Math.random() < 0.5) burst(p.x, p.y, p.z, PAL.fireHot, 1, { speed: 0.5, up: 1, size: 0.3, life: 0.3, g: -2 });
    if (p.kind === 'bolt' && Math.random() < 0.6) burst(p.x, p.y, p.z, 0x8aff6a, 1, { speed: 0.3, up: 0.5, size: 0.18, life: 0.3, g: 0 });
    if (p.kind === 'water' && Math.random() < 0.6) burst(p.x, p.y, p.z, PAL.foam, 1, { speed: 1, up: 1, size: 0.25, life: 0.3 });

    let end = p.life <= 0 || p.y < p.ground;
    if (!end && !p.g) {
      // flying straight: hit units
      for (const u of enemiesOf(p.team)) {
        if (p.hit.has(u.id) || u.inv > 0) continue;
        if (Math.abs(u.y + 1 - p.y) > 2.2 * u.rig.root.scale.y + 1) continue;
        if (dist(p.x, p.z, u.x, u.z) < p.r + u.r) {
          p.hit.add(u.id);
          if (p.dmg > 0) damage(u, p.dmg, { knock: p.knock, stun: p.stun, fromX: p.x - p.vx, fromZ: p.z - p.vz });
          if (p.steal && u.team === 0) stealGold(p.steal, u);
          if (p.bounce > 0) {
            const nxt = enemiesOf(p.team).filter(v => !p.hit.has(v.id) && dist(v.x, v.z, u.x, u.z) < 13)
              .sort((a, b) => dist(a.x, a.z, u.x, u.z) - dist(b.x, b.z, u.x, u.z))[0];
            if (nxt) {
              p.bounce--; p.life = 1;
              const dx = nxt.x - p.x, dz = nxt.z - p.z, d = Math.hypot(dx, dz) || 1, sp = Math.hypot(p.vx, p.vz);
              p.vx = dx / d * sp; p.vz = dz / d * sp; sfx.shot();
              break;
            }
          }
          if (p.pierce-- <= 0) { end = true; break; }
        }
      }
      if (!end && p.ships) {
        const s = hooks.shipsInCircle(p.x, p.z, p.r + 0.5, p.team)[0];
        if (s) { if (p.dmg > 0) hooks.damageShip(s, p.dmg, p.x, p.z); end = true; }
      }
    }
    if (!end && p.g && p.y < 0.4 && p.ground < 0) {
      // a lobbed shot that hits the sea
      end = true;
    }
    if (end) {
      if (p.onEnd) p.onEnd(p.x, Math.max(p.y, 0), p.z);
      endProj(i);
    }
  }
}

export function clearProjs() { for (let i = projs.length - 1; i >= 0; i--) endProj(i); }

// explosion: damages units of the other team, breaks props, hurts ships
export function explode(x: number, y: number, z: number, r: number, dmg: number, team: number, o: { breaks?: boolean; ships?: boolean; stun?: number; knock?: number } = {}) {
  fxBoom(x, y + 0.3, z, Math.max(0.7, r / 3));
  if (team === 0) { const pl = hooks.player(); noise(x, z, 22, pl?.x ?? x, pl?.z ?? z); }
  sfx.boom(); shake(Math.min(0.7, r / 8));
  for (const u of inCircle(x, z, r, team)) damage(u, dmg, { knock: o.knock ?? 8, fromX: x, fromZ: z, stun: o.stun });
  if (o.breaks) for (const p of propsInCircle(x, z, r * 0.7)) if (propTough(p) < 2) breakProp(p);
  if (o.ships !== false) for (const s of hooks.shipsInCircle(x, z, r, team)) hooks.damageShip(s, dmg * 1.5, x, z);
}

export function stealGold(pct: number, u: Unit) {
  const n = Math.floor(G.gold * pct);
  if (n <= 0) return;
  G.gold -= n;
  floatText(new THREE.Vector3(u.x, u.y + 3, u.z), '-' + n + ' gold', 'steal');
  sfx.coin();
}

function animRig(u: Unit, dt: number, t: number) {
  if ((u.rig as Beast).isBeast) animateBeast(u.rig as Beast, u.anim, dt, t);
  else animate(u.rig as Rig, u.anim, dt, t);
}

// ---------- delayed effects (paused together with the game) ----------
const timers: { t: number; fn: () => void }[] = [];
export function later(t: number, fn: () => void) { timers.push({ t, fn }); }
export function updateTimers(dt: number) {
  for (let i = timers.length - 1; i >= 0; i--) {
    const tm = timers[i]; tm.t -= dt;
    if (tm.t <= 0) { timers.splice(i, 1); tm.fn(); }
  }
}
export function clearTimers() { timers.length = 0; }

// ---------- update every unit ----------

const scr = { x: 0, y: 0 };

export function updateUnits(dt: number, t: number) {
  const pl = hooks.player();
  for (let i = dangers.length - 1; i >= 0; i--) { dangers[i].t -= dt; if (dangers[i].t <= 0) dangers.splice(i, 1); }
  for (const u of units) {
    if (dt > 0 && u.px !== undefined) { u.mvx = (u.x - u.px) / dt; u.mvz = (u.z - u.pz!) / dt; }
    u.px = u.x; u.pz = u.z;
  }
  for (const u of units) {
    const udt = dt * u.slow;
    u.inv = Math.max(0, u.inv - dt);
    u.anim.hurt = Math.max(0, u.anim.hurt - dt);
    if (u.dead) {
      u.deadT += dt;
      u.anim.speed = 0; u.anim.action = null;
      animRig(u, dt, t);
      if (u.team === 1 && u.deadT > 0.9) {
        // burn away
        if (!u.ai.dis) u.ai.dis = dissolve(u.rig);
        u.ai.dis.value = Math.min(1, (u.deadT - 0.9) / 1.1);
        if (u.deadT > 2.1) removeUnit(u);
      }
      continue;
    }
    // actions advance; the hit happens once at hitAt
    if (u.act) {
      u.actT += udt / u.actDur;
      if (!u.actHit && u.actT >= u.hitAt) { u.actHit = true; u.onHit?.(); }
      if (u.actT >= 1) u.act = null;
    }
    if (u.stun > 0) { u.stun -= udt; u.act = null; if (Math.random() < 0.2) burst(u.x, u.y + u.rig.height + 0.3, u.z, 0xffe14a, 1, { speed: 1, up: 1, size: 0.15, life: 0.4, g: 0 }); }

    let mv = 0;
    if (u.team === 1 && u.stun <= 0) {
      if (u.kind === 'boss') hooks.bossAI(u, udt);
      else if (u.beast) mv = hooks.beastAI(u, udt);
      else mv = u.def ? enemyAI(u, udt, pl) : u.anim.speed;
    } else if (u.team === 2) mv = npcAI(u, udt);
    else mv = Math.hypot(u.vx, u.vz) > 0.1 ? 0 : 0;

    // knockback slides
    if (Math.abs(u.vx) + Math.abs(u.vz) > 0.01) {
      moveUnit(u, u.vx * dt, u.vz * dt);
      const k = Math.exp(-dt * 7); u.vx *= k; u.vz *= k;
    }
    if (u.team !== 0) u.anim.speed = mv;
    u.anim.action = u.act; u.anim.actT = u.actT;
    animRig(u, udt, t);
    u.rig.root.position.set(u.x, u.y, u.z);
    u.rig.root.rotation.y = u.face;
  }
  // push units apart
  for (let i = 0; i < units.length; i++) {
    const a = units[i]; if (a.dead) continue;
    for (let j = i + 1; j < units.length; j++) {
      const b = units[j]; if (b.dead || a.ship !== b.ship) continue;
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), m = a.r + b.r;
      if (d < m && d > 0.001) {
        const push = (m - d) / 2, px = dx / d * push, pz = dz / d * push;
        const wa = a.kind === 'boss' ? 0.1 : 1, wb = b.kind === 'boss' ? 0.1 : 1;
        moveUnit(a, -px * wa, -pz * wa); moveUnit(b, px * wb, pz * wb);
      }
    }
  }
  // name tags and health bars follow heads
  for (const u of units) {
    if (!u.tag && !u.bar) continue;
    const vis = toScreen(new THREE.Vector3(u.x, u.y + u.rig.height + 0.7, u.z), scr);
    const off = scr.x < -50 || scr.y < -50 || scr.x > innerWidth + 50 || scr.y > innerHeight + 50 || !vis || !u.rig.root.visible;
    if (u.tag) { u.tag.style.display = off ? 'none' : ''; u.tag.style.transform = `translate(${scr.x | 0}px,${(scr.y - 14) | 0}px) translate(-50%,-100%)`; }
    if (u.bar) {
      const show = !off && u.hp < u.max && u.kind !== 'boss';
      u.bar.style.display = show ? '' : 'none';
      if (show) {
        u.bar.style.transform = `translate(${scr.x | 0}px,${(scr.y - 6) | 0}px) translate(-50%,-100%)`;
        (u.bar.firstChild as HTMLElement).style.width = (u.hp / u.max * 100) + '%';
      }
    }
  }
}

// ---------- what enemies know: danger zones, noises, sight ----------

// Areas about to be hit (a Far Rend wind-up, a falling barrel...). Smart enemies step out of them.
export interface Danger { kind: 'line' | 'circle'; x: number; z: number; dx: number; dz: number; len: number; r: number; t: number; team: number; }
export const dangers: Danger[] = [];
export function addDanger(d: Omit<Danger, 'dx' | 'dz' | 'len'> & Partial<Danger>) { dangers.push({ dx: 0, dz: 1, len: 0, ...d }); }
export function inDanger(u: Unit) {
  for (const d of dangers) {
    if (d.team === u.team) continue;
    if (d.kind === 'circle' && dist(u.x, u.z, d.x, d.z) < d.r + u.r) return d;
    if (d.kind === 'line' && segDist(u.x, u.z, d.x, d.z, d.x + d.dx * d.len, d.z + d.dz * d.len).d < d.r + u.r) return d;
  }
  return null;
}
// a loud sound: enemies around turn to look where it came from
export function noise(x: number, z: number, r: number, fromX = x, fromZ = z) {
  for (const u of units) {
    if (u.team !== 1 || u.dead || u.kind === 'boss') continue;
    if (dist(u.x, u.z, x, z) > r) continue;
    u.ai.lk = { x: fromX, z: fromZ }; u.ai.heard = time;
    if (!u.alert) { u.ai.state = 'search'; u.ai.searchT = 6; }
  }
}
const isNightNow = () => G.clock < 5.5 || G.clock > 20;
// can this enemy see the player? Sight is a cone in front, shorter at night; bushes hide you.
export function sees(u: Unit, pl: Unit) {
  const d = dist(u.x, u.z, pl.x, pl.z);
  if (pl.hidden) return d < 2.2 || (u.alert && d < 3.5);
  const range = (isNightNow() ? 11 : 17) * (u.alert ? 1.4 : 1);
  if (d > range) return false;
  if (d < 4.5) return true;                       // too close not to notice (hearing)
  const ang = Math.abs(angDiff(u.face, Math.atan2(pl.x - u.x, pl.z - u.z)));
  return ang < (u.alert ? 1.8 : 1.15);            // ~130 degrees calm, wider once alarmed
}

function faceTo(u: Unit, x: number, z: number, dt: number, rate = 10) {
  u.face = turnTo(u.face, Math.atan2(x - u.x, z - u.z), rate * dt);
}

function alarm(u: Unit, pl: Unit) {
  u.alert = true; u.ai.state = 'fight';
  if (Math.random() < 0.35) say(pick(GRUNT_LINES), { name: FACTIONS[u.faction].name, pitch: 0.8 + Math.random() * 0.4, rate: 1.1 }, { gap: 6 });
  // shout to friends nearby; they come running a moment later
  later(0.4, () => {
    for (const v of units) if (v !== u && v.team === 1 && !v.dead && !v.alert && v.kind !== 'boss' && dist(u.x, u.z, v.x, v.z) < 16) {
      v.ai.lk = { x: pl.x, z: pl.z }; v.alert = true; v.ai.state = 'fight';
    }
  });
}

// melee fighters share "attack tokens": three may attack at once, the rest circle and wait their turn
function meleeSlots(pl: Unit) {
  return units.filter(v => v.team === 1 && !v.dead && v.alert && v.def && (v.def.kind === 'cutlass' || v.def.kind === 'officer' || v.def.kind === 'brute') && v.ship === pl.ship)
    .sort((a, b) => dist(a.x, a.z, pl.x, pl.z) - dist(b.x, b.z, pl.x, pl.z));
}

function enemyAI(u: Unit, dt: number, pl: Unit | null): number {
  const d = u.def!, ai = u.ai;
  u.cd -= dt;
  ai.dodgeCd = (ai.dodgeCd ?? rand(0, 1)) - dt;
  if (ai.buffT) ai.buffT -= dt;
  const tgt = pl && !pl.dead && pl.ship === u.ship && (u.ship || pl.island === u.island) && pl.anim.swim < 0.5 ? pl : null;
  const td = tgt ? dist(u.x, u.z, tgt.x, tgt.z) : 1e9;
  const see = !!tgt && sees(u, tgt);
  if (see) { ai.lk = { x: tgt.x, z: tgt.z }; ai.lost = 0; if (!u.alert) alarm(u, tgt); }
  else if (u.alert) ai.lost = (ai.lost ?? 0) + dt;

  const fwd = (s: number) => moveUnit(u, Math.sin(u.face) * s * dt, Math.cos(u.face) * s * dt);
  const goTo = (x: number, z: number, s: number) => {
    const a = Math.atan2(x - u.x, z - u.z);
    moveUnit(u, Math.sin(a) * s * dt, Math.cos(a) * s * dt);
  };

  // dodge: step sideways out of a telegraphed attack. Officers and gunners are the best at it.
  const skill = d.kind === 'officer' ? 0.85 : d.kind === 'musket' ? 0.6 : d.kind === 'brute' ? 0.15 : 0.45;
  const dz = u.alert ? inDanger(u) : null;
  if (dz && ai.dodgeCd <= 0 && !u.act) {
    ai.dodgeCd = 2.2;
    if (Math.random() < skill * (u.kind === 'elite' ? 1.2 : 1)) {
      let ax: number, az: number;
      if (dz.kind === 'line') { ax = -dz.dz; az = dz.dx; const side = (u.x - dz.x) * ax + (u.z - dz.z) * az; if (side < 0) { ax = -ax; az = -az; } }
      else { ax = u.x - dz.x; az = u.z - dz.z; const l = Math.hypot(ax, az) || 1; ax /= l; az /= l; }
      u.vx += ax * 16; u.vz += az * 16;
      burst(u.x, u.y + 0.2, u.z, 0xd8c8a0, 6, { speed: 3, up: 2, size: 0.25, life: 0.4 });
      return 1;
    }
  }
  if (u.act) return 0;

  // badly hurt: fall back to friends, drink a little rum (heals once), then come back
  if (u.alert && u.hp < u.max * 0.3 && !ai.healed && d.kind !== 'brute') {
    ai.state = 'retreat';
    const friend = units.find(v => v !== u && v.team === 1 && !v.dead && v.alert && dist(v.x, v.z, u.x, u.z) < 20);
    const ax = friend ? friend.x : u.x * 2 - (tgt?.x ?? u.x), az = friend ? friend.z : u.z * 2 - (tgt?.z ?? u.z);
    if (td > 9 || (ai.retreatT = (ai.retreatT ?? 0) + dt) > 3) {
      ai.healed = true; u.hp = Math.min(u.max, u.hp + u.max * 0.3);
      startAction(u, 'cheer', 0.8, 0.5);
      burst(u.x, u.y + 2, u.z, PAL.heal, 8, { speed: 1.5, up: 2, size: 0.2, life: 0.6, g: -2, glow: 2 });
      return 0;
    }
    faceTo(u, ax, az, dt, 8);
    goTo(ax, az, u.speed * 1.1);
    return 1;
  }

  // leash: they do not chase you across the whole island
  if (u.home && dist(u.x, u.z, u.home.x, u.home.z) > u.home.r + 24) { u.alert = false; ai.state = 'home'; }

  if (!u.alert || !tgt || (ai.lost ?? 0) > 1.2) {
    // lost sight: go where you were last seen, look around, then give up
    if (ai.lk && (u.alert || ai.state === 'search')) {
      const dl = dist(u.x, u.z, ai.lk.x, ai.lk.z);
      if (dl > 1.5) { faceTo(u, ai.lk.x, ai.lk.z, dt, 6); fwd(u.speed * 0.75); return 0.75; }
      ai.searchT = (ai.searchT ?? 5) - dt;
      u.face += Math.sin(time * 2 + u.id) * dt * 2.5;
      if (ai.searchT <= 0) { ai.lk = null; u.alert = false; ai.state = 'home'; ai.searchT = 5; ai.lost = 0; }
      return 0;
    }
    // calm: walk a little patrol around the post
    if (u.home) {
      if (!ai.wp || dist(u.x, u.z, ai.wp.x, ai.wp.z) < 1.2 || (ai.wpT = (ai.wpT ?? 0) - dt) < 0) {
        const a = Math.random() * 6.28, r = Math.random() * Math.min(10, u.home.r * 0.5);
        ai.wp = { x: u.home.x + Math.cos(a) * r, z: u.home.z + Math.sin(a) * r }; ai.wpT = rand(4, 9);
      }
      if (ai.pause > 0) { ai.pause -= dt; return 0; }
      faceTo(u, ai.wp.x, ai.wp.z, dt, 4);
      fwd(u.speed * 0.35);
      if (Math.random() < dt * 0.3) ai.pause = rand(1, 3);
      return 0.35;
    }
    return 0;
  }

  // in a fight: lead moving targets, surround, keep distance by role
  const leadT = d.kind === 'musket' ? td / 30 : d.kind === 'bomber' ? 0.9 : 0;
  const px = tgt.x + (tgt.mvx ?? 0) * leadT, pz = tgt.z + (tgt.mvz ?? 0) * leadT;
  faceTo(u, tgt.x, tgt.z, dt);
  const dmgMul = ai.buffT > 0 ? 1.3 : 1;

  switch (d.kind) {
    case 'cutlass': case 'officer': case 'brute': {
      const order = meleeSlots(tgt), idx = order.indexOf(u), n = order.length;
      const myTurn = idx >= 0 && idx < 3;
      // officers rally the others now and then
      if (d.kind === 'officer' && (ai.rallyCd = (ai.rallyCd ?? 3) - dt) <= 0) {
        ai.rallyCd = 9;
        startAction(u, 'cheer', 0.7, 0.4, () => {
          say(['Surround them! Cut them down!', 'Окружай! Руби!'], { name: FACTIONS[u.faction].name + ' officer', pitch: 0.75, rate: 1.1 }, { gap: 8 });
          for (const v of units) if (v.team === 1 && !v.dead && dist(v.x, v.z, u.x, u.z) < 14) { v.ai.buffT = 5; burst(v.x, v.y + 2.5, v.z, 0xff5a3a, 3, { speed: 1, up: 2, size: 0.2, life: 0.5, glow: 2 }); }
        });
        return 0;
      }
      // brutes charge from mid range (warned by a line on the ground)
      if (d.kind === 'brute' && td > 5 && td < 11 && (ai.chargeCd = (ai.chargeCd ?? 2) - dt) <= 0) {
        ai.chargeCd = 6;
        const a = Math.atan2(tgt.x - u.x, tgt.z - u.z);
        u.face = a;
        for (let i = 1; i <= 5; i++) warn(u.x + Math.sin(a) * i * 2.2, u.y, u.z + Math.cos(a) * i * 2.2, 1.2, 0.6);
        startAction(u, 'overhead', 0.6, 0.99, () => {
          u.vx = Math.sin(a) * 26; u.vz = Math.cos(a) * 26;
          later(0.15, () => { for (const v of inCircle(u.x, u.z, 2.4, u.team)) damage(v, u.dmg * 1.4, { knock: 14, fromX: u.x, fromZ: u.z }); shake(0.3); });
        });
        return 0;
      }
      if (myTurn) {
        // spread around the target instead of stacking up in one spot
        const base = Math.atan2(u.x - tgt.x, u.z - tgt.z);
        const slotA = n > 1 ? base + (idx - (Math.min(n, 3) - 1) / 2) * 0.9 : base;
        const want = d.range * 0.85;
        const sx = tgt.x + Math.sin(slotA) * want, sz = tgt.z + Math.cos(slotA) * want;
        if (td > d.range + 0.3) { goTo(sx, sz, u.speed); return 1; }
        if (u.cd <= 0) {
          u.cd = d.cd * rand(0.8, 1.25);
          const heavy = d.kind === 'brute';
          // sometimes a feint: wind up, stop, attack a beat later
          const feint = d.kind === 'officer' && Math.random() < 0.25;
          startAction(u, heavy ? 'overhead' : Math.random() < 0.5 ? 'slash' : 'slash2', (heavy ? 1.0 : 0.6) + (feint ? 0.3 : 0), heavy ? 0.5 : feint ? 0.7 : 0.5, () => {
            sfx.swing();
            for (const v of inArc(u.x, u.z, u.face, d.range + 0.6, 1.0, u.team)) damage(v, u.dmg * dmgMul, { knock: heavy ? 10 : 4, fromX: u.x, fromZ: u.z });
            if (heavy) { ring(u.x + Math.sin(u.face) * 2, u.z + Math.cos(u.face) * 2, u.y, 3, 0.3, 0xffffff); shake(0.2); }
          });
        } else moveUnit(u, Math.cos(u.face) * Math.sin(time * 1.3 + u.id) * 2.5 * dt, -Math.sin(u.face) * Math.sin(time * 1.3 + u.id) * 2.5 * dt);
        return 0.2;
      }
      // waiting: circle at a safe distance, ready to step in
      const ang = Math.atan2(u.x - tgt.x, u.z - tgt.z) + dt * 0.6 * (u.id % 2 ? 1 : -1);
      goTo(tgt.x + Math.sin(ang) * 5.5, tgt.z + Math.cos(ang) * 5.5, u.speed * 0.6);
      return 0.6;
    }
    case 'musket': {
      // keep a good range, and move to the side so the crew is not in the line of fire
      if (td < 5 && u.cd <= 0) {
        u.cd = 1.2;
        startAction(u, 'slash', 0.5, 0.5, () => { for (const v of inArc(u.x, u.z, u.face, 2.5, 1, u.team)) damage(v, u.dmg * 0.6, { knock: 9, fromX: u.x, fromZ: u.z }); });
        return 0;
      }
      if (td > d.range) { goTo(tgt.x, tgt.z, u.speed); return 1; }
      if (td < 8) { goTo(u.x * 2 - tgt.x, u.z * 2 - tgt.z, u.speed * 0.9); return 0.9; }
      if (u.cd <= 0) {
        u.cd = d.cd * rand(0.9, 1.3);
        startAction(u, 'aim', 1.0, 0.8, () => {
          sfx.shot();
          // aim where the target will be when the bullet arrives
          const a = Math.atan2(px - u.x, pz - u.z) + rand(-0.04, 0.04);
          shoot({ kind: 'bullet', x: u.x + Math.sin(a), y: u.y + 1.4, z: u.z + Math.cos(a), vx: Math.sin(a) * 30, vz: Math.cos(a) * 30, dmg: u.dmg * dmgMul, team: u.team, life: 1 });
          fxSmoke(u.x + Math.sin(a) * 1.8, u.y + 1.4, u.z + Math.cos(a) * 1.8, 3, 0.5);
        });
        return 0;
      }
      const side = (u.id % 2 ? 1 : -1);
      const fa = Math.atan2(u.x - tgt.x, u.z - tgt.z) + side * 0.5 * dt * 2;
      goTo(tgt.x + Math.sin(fa) * 11, tgt.z + Math.cos(fa) * 11, u.speed * 0.5);
      return 0.5;
    }
    case 'bomber': {
      if (td > d.range) { goTo(tgt.x, tgt.z, u.speed); return 1; }
      if (td < 6) { goTo(u.x * 2 - tgt.x, u.z * 2 - tgt.z, u.speed); return 1; }
      if (u.cd <= 0) {
        // do not blow up your own friends
        const friendly = units.some(v => v !== u && v.team === 1 && !v.dead && dist(v.x, v.z, px, pz) < 3);
        if (friendly) { u.cd = 0.5; return 0; }
        u.cd = d.cd * rand(0.9, 1.3);
        lob(u, px, pz, 0.9, 'bomb', (x, y, z) => explode(x, y, z, 2.6, u.dmg * dmgMul, u.team, { ships: false }));
      }
      return 0;
    }
  }
  return 0;
}

// throw something in an arc that lands at tx,tz after `time` seconds (shows a warning circle)
export function lob(u: Unit, tx: number, tz: number, tm: number, kind: string, onLand: (x: number, y: number, z: number) => void, warnR = 2.6) {
  startAction(u, 'throw', 0.6, 0.55, () => {
    const sx = u.x, sz = u.z, sy = u.y + 2;
    const gy = groundAt(u, tx, tz) ?? (u.ship ? u.y : 0.2);
    const g = 22, vy = ((gy - sy) + 0.5 * g * tm * tm) / tm;
    if (u.team === 1) warn(tx, gy, tz, warnR, tm);
    shoot({ kind, x: sx, y: sy, z: sz, vx: (tx - sx) / tm, vz: (tz - sz) / tm, vy, g, dmg: 0, team: u.team, life: tm, ground: gy - 1, onEnd: (x, _y, z) => onLand(x, gy, z) });
  });
}

function npcAI(u: Unit, dt: number) {
  const a = u.ai;
  a.t = (a.t ?? rand(1, 4)) - dt;
  if (a.t <= 0) {
    a.t = rand(2, 6);
    a.walk = Math.random() < 0.6;
    if (a.walk && u.home) {
      const ang = Math.random() * 6.28, r = Math.random() * u.home.r;
      a.tx = u.home.x + Math.cos(ang) * r; a.tz = u.home.z + Math.sin(ang) * r;
    }
  }
  if (a.walk && a.tx !== undefined) {
    if (dist(u.x, u.z, a.tx, a.tz) < 1) { a.walk = false; return 0; }
    faceTo(u, a.tx, a.tz, dt, 5);
    const x0 = u.x, z0 = u.z;
    moveUnit(u, Math.sin(u.face) * 2.2 * dt, Math.cos(u.face) * 2.2 * dt);
    if (Math.abs(u.x - x0) + Math.abs(u.z - z0) < 0.001) a.walk = false;
    return 0.3;
  }
  return 0;
}

export { faceTo, fxMagic, fxSplash, clamp };
