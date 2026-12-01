// The crew: the player-controlled character on land and on decks, swapping between crew members,
// and every ability of all six (on land, and a sea version used from the ship).
import * as THREE from 'three';
import { scene, shake, cam, GEO, mat, CAM_FWD_FLAT, CAM_RIGHT_FLAT } from './gfx';
import { PAL } from './palette';
import { crewById } from './data';
import { G, activeCrew, crewMax, type CrewState } from './state';
import {
  units, makeUnit, removeUnit, addUnit, damage, startAction, moveUnit, inArc, inCircle, inLine, propsInArc, propsInLine, propsInCircle,
  cutPropAlong, cutPropTouch, breakProp, propTough, nearestEnemy, shoot, explode, later, hooks, lob, type Unit, groundAt, addDanger,
} from './combat';
import { propsNear } from './world';
import { ships, player as pship, shipsInLine, shipsInCircle, damageShip, cutShip, shipRank, toWorld, type Ship } from './ships';
import { blade, burst, ring, warn, fxSplash, fxMagic, fxHit, floatText } from './fx';
import { sfx, sayOne } from './audio';
import { input, take } from './input';
import type { Island } from './world';
import { dist, rand, angDiff } from './util';

export let P: Unit | null = null;
const crewUnits = new Map<string, Unit>();
hooks.player = () => P;

export function crewUnit(c: CrewState) {
  let u = crewUnits.get(c.id);
  if (!u) {
    const d = crewById(c.id);
    u = makeUnit({ look: d.look, x: 0, z: 0, team: 0, kind: 'crew', hp: crewMax(c), speed: d.speed, island: null });
    u.crewId = c.id;
    removeUnit(u);
    crewUnits.set(c.id, u);
  }
  u.max = crewMax(c); u.hp = c.hp; u.dead = c.ko; u.anim.ko = c.ko;
  return u;
}

// put the active crew member into the world at x,z
export function placePlayer(x: number, z: number, island: Island | null, ship: Ship | null, face = 0) {
  if (P) removeUnit(P);
  const c = activeCrew();
  P = crewUnit(c);
  P.x = x; P.z = z; P.island = island; P.ship = ship; P.face = face; P.vx = P.vz = 0;
  P.act = null; P.stun = 0; P.ai = {}; P.anim.swim = 0; P.inv = 0;
  P.y = groundAt(P, x, z) ?? 1;
  P.rig.root.position.set(P.x, P.y, P.z);
  addUnit(P);
}
export function hidePlayer() { if (P) removeUnit(P); }

const speaker = (id: string) => { const d = crewById(id); return { name: d.name, pitch: d.pitch, rate: d.rate, color: d.color }; };
export const crewSay = (id: string, kind: keyof ReturnType<typeof crewById>['lines'], force = false) =>
  sayOne(crewById(id).lines[kind], speaker(id), { force, gap: force ? 0 : 5 });

// ---------- swapping ----------
let swapCd = 0;
export function swapTo(i: number, forced = false) {
  if (i === G.active || !G.crew[i] || G.crew[i].ko) return false;
  if (!forced && swapCd > 0) return false;
  if (P && P.ai.dive) return false;
  swapCd = 0.8;
  const old = P;
  if (old) G.crew[G.active].hp = Math.max(0, old.hp);
  G.active = i;
  if (old) {
    placePlayer(old.x, old.z, old.island, old.ship ?? null, old.face);
    P!.inv = 0.6;
    ring(P!.x, P!.z, P!.y, 3, 0.4, crewById(G.crew[i].id).color);
    burst(P!.x, P!.y + 1.5, P!.z, crewById(G.crew[i].id).color, 14, { speed: 5, up: 3, size: 0.3, life: 0.5 });
  }
  sfx.swap();
  crewSay(G.crew[i].id, 'swap', true);
  return true;
}
export function swapNext() {
  for (let k = 1; k <= G.crew.length; k++) {
    const i = (G.active + k) % G.crew.length;
    if (!G.crew[i].ko) return swapTo(i);
  }
  return false;
}

// ---------- aiming ----------
function aimDir(u: Unit, range = 9) {
  const e = nearestEnemy(u.x, u.z, 0, range);
  if (e) return Math.atan2(e.x - u.x, e.z - u.z);
  return u.face;
}
const fwd = (a: number) => ({ dx: Math.sin(a), dz: Math.cos(a) });

// ---------- land abilities ----------

type SkillFn = (u: Unit, c: CrewState) => void;
const deck = () => G.mode === 'deck';

// Kai: a ship can be cut if his reach (or perfect precision) is at least the ship's size rank
const kaiCutRank = (c: CrewState) => Math.max(c.lv[0], c.lv[1] >= 3 ? 3 : 0);
const touchDmg = (c: CrewState) => 22 * (1 + 0.45 * (c.lv[1] - 1));

function farRend(x: number, z: number, y: number, a: number, len: number, w: number, dmg: number, rankOk: number, team = 0) {
  const { dx, dz } = fwd(a);
  blade(x + dx * 0.8, y, z + dz * 0.8, dx, dz, len, w, 0.2 + len / 160);
  blade(x + dx * 0.8, y + 0.4, z + dz * 0.8, dx, dz, len * 0.9, w * 0.7, 0.25 + len / 160, PAL.slashGlow);
  sfx.slash();
  let cuts = 0;
  for (const v of inLine(x, z, dx, dz, len, w, team)) { damage(v, dmg, { knock: 3, fromX: x, fromZ: z, crit: true }); }
  for (const p of propsInLine(x, z, dx, dz, len, w)) {
    const t = propTough(p);
    if (t >= 99 || t > rankOk) continue;
    if (cutPropAlong(p, dx, dz)) cuts++;
  }
  if (!deck()) for (const s of shipsInLine(x, z, dx, dz, len, w, team)) {
    if (s.role === 'player') continue;
    if (shipRank(s) <= rankOk) { cutShip(s, x, z, dx, dz); cuts += 3; }
    else damageShip(s, dmg * 3, s.x, s.z);
  }
  if (cuts) { later(0.08, () => sfx.cut()); shake(Math.min(0.9, 0.25 + cuts * 0.1)); }
}

const LAND: Record<string, [SkillFn, SkillFn, SkillFn]> = {
  kai: [
    (u, c) => {
      const k = (u.ai.combo = ((u.ai.combo ?? -1) + 1) % 3);
      startAction(u, ['touch', 'slash', 'slash2'][k], 0.34, 0.45, () => {
        sfx.swing();
        const hits = inArc(u.x, u.z, u.face, 2.7, 1.0, 0);
        for (const v of hits) damage(v, touchDmg(c) * (k === 2 ? 1.3 : 1), { knock: k === 2 ? 7 : 2, fromX: u.x, fromZ: u.z });
        if (hits.length) sfx.cut();
        // touching things cuts them: a hole, a clean diagonal cut
        for (const p of propsInArc(u.x, u.z, u.face, 2.6, 0.9)) {
          const t = propTough(p);
          if (t < 99 && t <= c.lv[1] + 1) cutPropTouch(p, Math.sin(u.face), Math.cos(u.face));
        }
      });
    },
    (u, c) => {
      u.face = aimDir(u, 16);
      { const reach = c.lv[0]; addDanger({ kind: 'line', x: u.x, z: u.z, dx: Math.sin(u.face), dz: Math.cos(u.face), len: [14, 24, 38][reach - 1], r: [1.8, 2.8, 4.4][reach - 1] / 2, t: 0.62, team: 0 }); }
      startAction(u, 'blade', 0.6, 0.62, () => {
        const reach = c.lv[0], prec = c.lv[1];
        const len = [14, 24, 38][reach - 1], w = [1.8, 2.8, 4.4][reach - 1];
        const dmg = touchDmg(c) * [1.0, 1.25, 1.6][reach - 1] * [0.7, 0.88, 1.1][prec - 1];
        farRend(u.x, u.z, u.y + 1.3, u.face, len, w, dmg, kaiCutRank(c));
      });
      crewSay('kai', 'skill');
    },
    (u, c) => {
      const lv = c.lv[2], n = [8, 12, 18][lv - 1], R = [7, 10, 14][lv - 1];
      const e = nearestEnemy(u.x, u.z, 0, 16);
      const cx = e ? e.x : u.x + Math.sin(u.face) * 8, cz = e ? e.z : u.z + Math.cos(u.face) * 8;
      startAction(u, 'dismantle', 1.5, 0.1);
      crewSay('kai', 'ult', true);
      warn(cx, u.y, cz, R, 0.4, 0xffffff);
      addDanger({ kind: 'circle', x: cx, z: cz, r: R, t: 1.4, team: 0 });
      for (let i = 0; i < n; i++) later(0.25 + i * (1.1 / n), () => {
        const a = Math.random() * Math.PI * 2, off = Math.random() * R * 0.7;
        const px = cx + Math.cos(a) * off, pz = cz + Math.sin(a) * off, b = Math.random() * Math.PI * 2;
        const L = R * 1.3;
        farRend(px - Math.sin(b) * L / 2, pz - Math.cos(b) * L / 2, u.y + rand(0.8, 2.2), b, L, 1.4, [18, 26, 36][lv - 1], lv, 0);
      });
      later(1.5, () => sfx.bigcut());
    },
  ],
  gill: [
    (u, c) => {
      const k = (u.ai.combo = ((u.ai.combo ?? -1) + 1) % 3);
      startAction(u, ['punch', 'punch2', 'kick'][k], 0.3, 0.45, () => {
        sfx.swing();
        const dmg = 13 * (1 + 0.4 * (c.lv[0] - 1));
        for (const v of inArc(u.x, u.z, u.face, 2.5, 1.1, 0)) {
          damage(v, dmg * (k === 2 ? 1.4 : 1), { knock: k === 2 ? 10 : 2, fromX: u.x, fromZ: u.z });
          if (c.lv[0] >= 3) { fxSplash(v.x, v.z, 6, 0.6); for (const w of inCircle(v.x, v.z, 1.8, 0)) if (w !== v) damage(w, 6); }
        }
      });
    },
    (u, c) => {
      u.face = aimDir(u, 14);
      startAction(u, 'cast', 0.7, 0.45, () => {
        const lv = c.lv[1], len = [10, 15, 21][lv - 1], dmg = [24, 36, 52][lv - 1];
        const { dx, dz } = fwd(u.face);
        sfx.water();
        for (let i = 0; i < len; i += 0.8) later(i * 0.012, () => {
          burst(u.x + dx * i, u.y + 1.3, u.z + dz * i, i % 2 ? PAL.foam : PAL.water, 3, { speed: 2, up: 2, size: 0.4, life: 0.4, g: 6 });
        });
        for (const v of inLine(u.x, u.z, dx, dz, len, 2, 0)) damage(v, dmg, { knock: 13, fromX: u.x, fromZ: u.z });
        if (!deck()) for (const s of shipsInLine(u.x, u.z, dx, dz, len, 2, 0)) damageShip(s, dmg * 1.2, s.x, s.z);
      });
      crewSay('gill', 'skill');
    },
    (u, c) => {
      const lv = c.lv[2];
      u.ai.dive = [2, 4, 7][lv - 1];
      u.inv = u.ai.dive + 0.2;
      sfx.dive(); fxSplash(u.x, u.z, 16, 1);
      crewSay('gill', 'ult', true);
    },
  ],
  dora: [
    (u, c) => {
      u.face = aimDir(u, 18);
      startAction(u, 'heavy', 0.5, 0.25, () => {
        const lv = c.lv[0], { dx, dz } = fwd(u.face);
        sfx.cannon(); shake(0.15);
        shoot({ kind: 'ball', x: u.x + dx * 1.4, y: u.y + 1.3, z: u.z + dz * 1.4, vx: dx * 26, vz: dz * 26, dmg: 0, team: 0, life: 0.75, r: 0.6, ships: !deck(),
          onEnd: (x, y, z) => explode(x, Math.max(y - 1, u.y), z, [2.2, 2.8, 3.4][lv - 1], [22, 30, 42][lv - 1], 0, { breaks: lv >= 3 }) });
      });
    },
    (u, c) => {
      const lv = c.lv[1], e = nearestEnemy(u.x, u.z, 0, 15);
      const tx = e ? e.x : u.x + Math.sin(u.face) * 9, tz = e ? e.z : u.z + Math.cos(u.face) * 9;
      u.face = Math.atan2(tx - u.x, tz - u.z);
      const R = [4, 5, 6][lv - 1], dmg = [50, 70, 95][lv - 1];
      const throwOne = (x: number, z: number) => { addDanger({ kind: 'circle', x, z, r: R, t: 1.3, team: 0 }); lob(u, x, z, 0.7, 'barrel', (bx, by, bz) => explode(bx, by, bz, R, dmg, 0, { breaks: true }), R); };
      throwOne(tx, tz);
      if (lv >= 3) later(0.35, () => throwOne(tx + rand(-3, 3), tz + rand(-3, 3)));
      crewSay('dora', 'skill');
    },
    (u, c) => {
      const lv = c.lv[2], n = [8, 12, 18][lv - 1];
      startAction(u, 'raise', 0.8, 0.5);
      crewSay('dora', 'ult', true);
      const foes = inCircle(u.x, u.z, 16, 0);
      for (let i = 0; i < n; i++) later(0.3 + i * 0.13, () => {
        const f = foes[i % Math.max(1, foes.length)];
        const a = Math.random() * 6.28, r = rand(2, 12);
        const x = f && i < foes.length * 2 ? f.x + rand(-1.5, 1.5) : u.x + Math.cos(a) * r, z = f && i < foes.length * 2 ? f.z + rand(-1.5, 1.5) : u.z + Math.sin(a) * r;
        const gy = (P && groundAt(P, x, z)) ?? u.y;
        warn(x, gy, z, 3, 0.6, 0xffa040);
        addDanger({ kind: 'circle', x, z, r: 3, t: 0.6, team: 0 });
        later(0.6, () => explode(x, gy, z, 3, 45, 0, { breaks: true }));
      });
    },
  ],
  vex: [
    (u, c) => {
      const lv = c.lv[0];
      const e = nearestEnemy(u.x, u.z, 0, 18);
      if (e) u.face = Math.atan2(e.x - u.x, e.z - u.z);
      startAction(u, 'shoot2', 0.22, 0.2, () => {
        const a = u.face + rand(-0.03, 0.03), { dx, dz } = fwd(a);
        sfx.shot();
        u.ai.hand = !u.ai.hand;
        const side = u.ai.hand ? 0.4 : -0.4;
        shoot({ kind: 'bullet', x: u.x + dx + Math.cos(a) * side, y: u.y + 1.4, z: u.z + dz - Math.sin(a) * side, vx: dx * 42, vz: dz * 42,
          dmg: [9, 12, 15][lv - 1], team: 0, life: 0.5, pierce: lv >= 3 ? 2 : 0, ships: !deck() });
        burst(u.x + dx * 1.3, u.y + 1.4, u.z + dz * 1.3, PAL.fireHot, 2, { speed: 2, up: 1, size: 0.2, life: 0.12 });
      });
    },
    (u, c) => {
      const e = nearestEnemy(u.x, u.z, 0, 20);
      if (e) u.face = Math.atan2(e.x - u.x, e.z - u.z);
      startAction(u, 'shoot', 0.4, 0.3, () => {
        const { dx, dz } = fwd(u.face);
        sfx.shot();
        shoot({ kind: 'bullet', x: u.x + dx, y: u.y + 1.4, z: u.z + dz, vx: dx * 36, vz: dz * 36, dmg: 24, team: 0, life: 0.8, bounce: [3, 5, 8][c.lv[1] - 1], r: 0.6 });
      });
      crewSay('vex', 'skill');
    },
    (u, c) => {
      const lv = c.lv[2], n = [5, 8, 12][lv - 1];
      const marks = units.filter(v => !v.dead && v.team === 1 && dist(u.x, u.z, v.x, v.z) < 24)
        .sort((a, b) => dist(u.x, u.z, a.x, a.z) - dist(u.x, u.z, b.x, b.z)).slice(0, n);
      crewSay('vex', 'ult', true);
      startAction(u, 'aim', 1.4, 0.9);
      for (const m of marks) { m.slow = 0.2; warn(m.x, m.y, m.z, 1, 0.9, 0xff3030); }
      cam.flash = 0.3;
      marks.forEach((m, i) => later(0.9 + i * 0.08, () => {
        m.slow = 1;
        if (m.dead) return;
        u.face = Math.atan2(m.x - u.x, m.z - u.z);
        sfx.shot();
        const d = dist(u.x, u.z, m.x, m.z);
        blade(u.x, u.y + 1.4, u.z, (m.x - u.x) / d, (m.z - u.z) / d, d, 0.25, 0.08, 0xffe080);
        damage(m, [60, 70, 90][lv - 1] * (lv >= 3 ? 2 : 1), { crit: true, knock: 4, fromX: u.x, fromZ: u.z });
      }));
      later(1.5, () => { for (const m of marks) m.slow = 1; });
    },
  ],
  brine: [
    (u, c) => {
      const lv = c.lv[0];
      const e = nearestEnemy(u.x, u.z, 0, 20);
      if (e) u.face = Math.atan2(e.x - u.x, e.z - u.z);
      startAction(u, 'cast', 0.45, 0.5, () => {
        const targets = inCircle(u.x, u.z, 20, 0).sort((a, b) => dist(u.x, u.z, a.x, a.z) - dist(u.x, u.z, b.x, b.z));
        const n = lv >= 3 ? 2 : 1;
        sfx.magic();
        for (let i = 0; i < n; i++) {
          const t = targets[i] ?? targets[0] ?? null, a = u.face + (i ? 0.5 : 0);
          shoot({ kind: 'bolt', x: u.x + Math.sin(a), y: u.y + 1.6, z: u.z + Math.cos(a), vx: Math.sin(a) * 16, vz: Math.cos(a) * 16, dmg: [16, 22, 30][lv - 1], team: 0, life: 1.6, homing: t, r: 0.6 });
        }
      });
    },
    (u, c) => {
      const lv = c.lv[1], pct = [0.2, 0.32, 0.45][lv - 1];
      startAction(u, 'raise', 0.8, 0.5, () => { healCrew(pct, lv >= 3); healFx(u); });
      for (const v of inCircle(u.x, u.z, 6, 0)) damage(v, 10, { knock: 12, fromX: u.x, fromZ: u.z });
      crewSay('brine', 'skill');
    },
    (u, c) => {
      const lv = c.lv[2], n = [3, 5, 8][lv - 1];
      startAction(u, 'raise', 1.0, 0.3);
      crewSay('brine', 'ult', true);
      const foes = inCircle(u.x, u.z, 17, 0);
      for (let i = 0; i < n; i++) {
        const f = foes[i];
        const a = Math.random() * 6.28, r = rand(3, 10);
        const x = f ? f.x : u.x + Math.cos(a) * r, z = f ? f.z : u.z + Math.sin(a) * r;
        const gy = groundAt(u, x, z) ?? u.y;
        later(0.2 + i * 0.12, () => {
          warn(x, gy, z, 2.6, 0.5, PAL.magic);
          addDanger({ kind: 'circle', x, z, r: 2.6, t: 0.5, team: 0 });
          later(0.5, () => tentacle(x, gy, z, 70, 0));
        });
      }
    },
  ],
  bo: [
    (u, c) => {
      const lv = c.lv[0], k = (u.ai.combo = ((u.ai.combo ?? -1) + 1) % 2);
      startAction(u, k ? 'slash2' : 'slash', 0.55, 0.5, () => {
        sfx.swing();
        for (const v of inArc(u.x, u.z, u.face, 3.9, 1.4, 0)) damage(v, [26, 36, 48][lv - 1], { knock: 11, fromX: u.x, fromZ: u.z });
        if (lv >= 3) for (const p of propsInArc(u.x, u.z, u.face, 3.6, 1.2)) if (propTough(p) < 2) breakProp(p);
        shake(0.15);
      });
    },
    (u, c) => {
      const lv = c.lv[1], len = [10, 14, 18][lv - 1];
      u.face = aimDir(u, len);
      startAction(u, 'hook', 0.6, 0.4, () => {
        const { dx, dz } = fwd(u.face);
        sfx.chain();
        blade(u.x, u.y + 1.3, u.z, dx, dz, len, 0.3, 0.15, 0x9a9aa8);
        const t = inLine(u.x, u.z, dx, dz, len, 1.8, 0)[0];
        if (t) {
          damage(t, 20, { stun: lv >= 3 ? 1.5 : 0.4 });
          if (t.kind !== 'boss') {
            const d = dist(u.x, u.z, t.x, t.z);
            t.vx = -dx * (d - 2) * 7; t.vz = -dz * (d - 2) * 7;
          }
        } else if (!deck()) {
          const s = shipsInLine(u.x, u.z, dx, dz, len + 10, 3, 0)[0];
          if (s) damageShip(s, 40, s.x, s.z);
        }
      });
      crewSay('bo', 'skill');
    },
    (u, c) => {
      const lv = c.lv[2], R = [6, 8, 11][lv - 1];
      crewSay('bo', 'ult', true);
      addDanger({ kind: 'circle', x: u.x, z: u.z, r: R, t: 0.62, team: 0 });
      startAction(u, 'slam', 0.9, 0.62, () => {
        shake(0.9); sfx.boom();
        ring(u.x, u.z, u.y, R, 0.5, 0xffe0a0);
        ring(u.x, u.z, u.y, R * 0.6, 0.35, 0xffffff);
        burst(u.x, u.y + 0.2, u.z, PAL.sandDark, 30, { speed: 10, up: 6, size: 0.4, life: 0.8 });
        for (const v of inCircle(u.x, u.z, R, 0)) damage(v, [50, 70, 95][lv - 1], { stun: [1.5, 2, 3][lv - 1], knock: 6, fromX: u.x, fromZ: u.z });
        if (lv >= 3) for (const p of propsInCircle(u.x, u.z, R * 0.5)) if (propTough(p) < 2) breakProp(p);
      });
    },
  ],
};

function healCrew(pct: number, revive: boolean) {
  for (const c of G.crew) {
    if (c.ko && !revive) continue;
    const m = crewMax(c);
    if (c.ko) { c.ko = false; c.hp = m * 0.3; }
    c.hp = Math.min(m, c.hp + m * pct);
  }
  if (P) { const c = activeCrew(); P.hp = Math.min(P.max, P.hp + P.max * pct); c.hp = P.hp; }
}
function healFx(u: { x: number; y: number; z: number }) {
  sfx.heal();
  ring(u.x, u.z, u.y, 6, 0.6, PAL.heal);
  fxMagic(u.x, u.y + 1, u.z, PAL.heal, 24);
}

// ---------- Kraken tentacles ----------
const tentacles: { g: THREE.Group; t: number; y: number }[] = [];
function tentacle(x: number, y: number, z: number, dmg: number, team: number) {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(GEO.sphere, mat(i % 2 ? 0x8a3ae0 : 0xb86aff));
    m.position.y = i * 0.9; m.scale.setScalar(0.8 - i * 0.12);
    g.add(m);
  }
  g.position.set(x, y - 4, z);
  scene.add(g);
  tentacles.push({ g, t: 0, y });
  sfx.water(); shake(0.3);
  burst(x, y + 0.2, z, PAL.rockDark, 12, { speed: 6, up: 6, size: 0.35, life: 0.6 });
  for (const v of inCircle(x, z, 2.6, team)) damage(v, dmg, { stun: 1, knock: 6, fromX: x, fromZ: z });
}

// ---------- sea versions of B and C, used from the ship ----------

function nearestShip(range: number) {
  return ships.filter(s => s.alive && s !== pship && dist(s.x, s.z, pship.x, pship.z) < range)
    .sort((a, b) => dist(a.x, a.z, pship.x, pship.z) - dist(b.x, b.z, pship.x, pship.z))[0] ?? null;
}
export function seaSkill(slot: 1 | 2): boolean {
  const c = activeCrew(), id = c.id, lv = c.lv[slot];
  const px = pship.x, pz = pship.z;
  const t = nearestShip(slot === 1 ? 40 : 46);
  const aim = t ? Math.atan2(t.x - px, t.z - pz) : pship.a;
  if (P) P.face = aim;
  switch (id + slot) {
    case 'kai1': {
      const reach = c.lv[0], len = [14, 24, 38][reach - 1] + 6;
      farRend(px, pz, 3, aim, len, [1.8, 2.8, 4.4][reach - 1], touchDmg(c) * 1.3, kaiCutRank(c));
      P && startAction(P, 'blade', 0.6, 0.6);
      crewSay('kai', 'skill');
      return true;
    }
    case 'kai2': {
      const cx = t ? t.x : px + Math.sin(aim) * 14, cz = t ? t.z : pz + Math.cos(aim) * 14, R = [7, 10, 14][lv - 1];
      P && startAction(P, 'dismantle', 1.5, 0.1);
      crewSay('kai', 'ult', true);
      for (let i = 0; i < [8, 12, 18][lv - 1]; i++) later(0.2 + i * 0.07, () => {
        const b = Math.random() * 6.28, L = R * 1.4;
        farRend(cx - Math.sin(b) * L / 2, cz - Math.cos(b) * L / 2, rand(1.5, 4), b, L, 1.4, 30, lv);
      });
      return true;
    }
    case 'gill1': if (!t) return false;
      sfx.water();
      for (let i = 0; i < 20; i++) later(i * 0.02, () => burst(px + (t.x - px) * i / 20, 2, pz + (t.z - pz) * i / 20, PAL.water, 3, { speed: 2, up: 2, size: 0.5, life: 0.4 }));
      later(0.4, () => damageShip(t, [60, 90, 130][lv - 1], t.x, t.z));
      crewSay('gill', 'skill'); return true;
    case 'gill2': if (!t) return false;
      sfx.dive(); fxSplash(px, pz, 20, 1.2); crewSay('gill', 'ult', true);
      if (P) P.anim.swim = 1;
      later(1.2, () => { if (t.alive) { fxSplash(t.x, t.z, 40, 2); sfx.boom(); damageShip(t, [150, 250, 420][lv - 1], t.x, t.z); } if (P) P.anim.swim = 0; });
      return true;
    case 'dora1': if (!t) return false;
      shoot({ kind: 'barrel', x: px, y: 3, z: pz, vx: (t.x - px) / 0.9, vz: (t.z - pz) / 0.9, vy: 4.4, g: 9.8, dmg: 0, team: 0, life: 0.9, ground: -1,
        onEnd: (x, _y, z) => explode(x, 1, z, [5, 6, 7][lv - 1], [80, 110, 150][lv - 1], 0) });
      crewSay('dora', 'skill'); return true;
    case 'dora2': {
      crewSay('dora', 'ult', true);
      const tg = ships.filter(s => s.alive && s !== pship && dist(s.x, s.z, px, pz) < 45);
      for (let i = 0; i < [8, 12, 18][lv - 1]; i++) later(0.2 + i * 0.12, () => {
        const s = tg[i % Math.max(1, tg.length)];
        const x = s ? s.x + rand(-4, 4) : px + rand(-20, 20), z = s ? s.z + rand(-4, 4) : pz + rand(-20, 20);
        warn(x, 0.2, z, 3, 0.5, 0xffa040);
        later(0.5, () => explode(x, 1, z, 3.5, 40, 0));
      });
      return true;
    }
    case 'vex1': {
      const tg = ships.filter(s => s.alive && s !== pship && s.team !== 0 && dist(s.x, s.z, px, pz) < 36).slice(0, [3, 5, 8][lv - 1]);
      if (!tg.length) return false;
      tg.forEach((s, i) => later(i * 0.12, () => { sfx.shot(); damageShip(s, 35, s.x, s.z); fxHit(s.x, 3, s.z); }));
      crewSay('vex', 'skill'); return true;
    }
    case 'vex2': {
      const tg = ships.filter(s => s.alive && s !== pship && s.team !== 0 && dist(s.x, s.z, px, pz) < 40);
      if (!tg.length) return false;
      crewSay('vex', 'ult', true); cam.flash = 0.3;
      tg.forEach((s, i) => { warn(s.x, 0.3, s.z, 2, 0.8, 0xff3030); later(0.8 + i * 0.1, () => { sfx.shot(); damageShip(s, [90, 120, 180][lv - 1], s.x, s.z); }); });
      return true;
    }
    case 'brine1': {
      healCrew([0.2, 0.32, 0.45][lv - 1], lv >= 3);
      pship.hp = Math.min(pship.max, pship.hp + pship.max * [0.2, 0.3, 0.4][lv - 1]); G.ship.hp = pship.hp;
      healFx({ x: px, y: 1.5, z: pz });
      floatText(new THREE.Vector3(px, 5, pz), 'REPAIRED', 'heal');
      crewSay('brine', 'skill'); return true;
    }
    case 'brine2': {
      const tg = ships.filter(s => s.alive && s !== pship && s.team !== 0 && dist(s.x, s.z, px, pz) < 45).slice(0, lv + 1);
      if (!tg.length) return false;
      crewSay('brine', 'ult', true);
      tg.forEach((s, i) => later(0.3 + i * 0.3, () => {
        warn(s.x, 0.3, s.z, 4, 0.5, PAL.magic);
        later(0.5, () => { tentacle(s.x + 3, -1, s.z, 0, 0); tentacle(s.x - 3, -1, s.z + 2, 0, 0); damageShip(s, [220, 300, 420][lv - 1], s.x, s.z); s.speed = 0; });
      }));
      return true;
    }
    case 'bo1': if (!t) return false;
      sfx.chain();
      blade(px, 2, pz, Math.sin(aim), Math.cos(aim), dist(px, pz, t.x, t.z), 0.4, 0.2, 0x9a9aa8);
      later(0.25, () => {
        damageShip(t, 50, t.x, t.z);
        // pull the ship alongside: perfect for boarding
        const d = dist(px, pz, t.x, t.z), k = Math.max(0, (d - 12) / d);
        t.x -= (t.x - px) * k; t.z -= (t.z - pz) * k; t.speed = 0;
      });
      crewSay('bo', 'skill'); return true;
    case 'bo2': if (!t) return false;
      crewSay('bo', 'ult', true);
      warn(t.x, 0.3, t.z, 4, 0.7);
      later(0.7, () => { explode(t.x, 1, t.z, 4, 0, 0); damageShip(t, [200, 300, 450][lv - 1], t.x, t.z); fxSplash(t.x, t.z, 40, 2); });
      return true;
  }
  return false;
}

// ---------- per-frame control ----------

export function cdMax(c: CrewState, slot: number) { return crewById(c.id).skills[slot].cd * (slot === 0 && c.id === 'vex' ? [1, 0.85, 0.7][c.lv[0] - 1] : 1); }

export function tickCooldowns(dt: number) {
  swapCd = Math.max(0, swapCd - dt);
  for (const c of G.crew) {
    for (let i = 0; i < 3; i++) c.cd[i] = Math.max(0, c.cd[i] - dt);
    // crew waiting on the bench slowly heal
    if (c !== activeCrew() && !c.ko) c.hp = Math.min(crewMax(c), c.hp + crewMax(c) * 0.02 * dt);
  }
  for (let i = tentacles.length - 1; i >= 0; i--) {
    const t = tentacles[i]; t.t += dt;
    const k = t.t < 0.2 ? t.t / 0.2 : t.t < 1 ? 1 : 1 - (t.t - 1) / 0.5;
    t.g.position.y = t.y - 4 + k * 4;
    t.g.rotation.z = Math.sin(t.t * 8) * 0.3;
    if (t.t > 1.5) { scene.remove(t.g); tentacles.splice(i, 1); }
  }
}

export function tryUse(slot: 0 | 1 | 2) {
  const c = activeCrew();
  if (!P || P.dead || c.cd[slot] > 0) return false;
  if (P.act && slot === 0) return false;
  if (P.act && P.actT < 0.7) return false;
  if (P.ai.dive) {
    if (slot !== 2 && slot !== 0) return false;
    P.ai.dive = 0.01;    // pressing again surfaces early
    return true;
  }
  if (P.hidden) { P.ai.ambushT = 0.9; }      // the first hits out of a bush are an ambush
  P.ai.revealT = 1.8;                         // and attacking gives your hiding place away for a moment
  LAND[c.id][slot](P, c);
  c.cd[slot] = cdMax(c, slot);
  return true;
}

// joystick to world direction (camera-relative)
export function stickWorld() {
  const x = CAM_RIGHT_FLAT.x * input.jx + CAM_FWD_FLAT.x * input.jy;
  const z = CAM_RIGHT_FLAT.y * input.jx + CAM_FWD_FLAT.y * input.jy;
  return { x, z, mag: Math.min(1, Math.hypot(input.jx, input.jy)) };
}

export function updatePlayerLand(dt: number) {
  if (!P) return;
  const c = activeCrew();
  if (P.dead) { c.hp = 0; return; }
  c.hp = P.hp;
  // hiding: inside a tall bush, not attacking
  P.ai.revealT = Math.max(0, (P.ai.revealT ?? 0) - dt);
  P.ai.ambushT = Math.max(0, (P.ai.ambushT ?? 0) - dt);
  const inBush = !P.ship && propsNear(P.x, P.z, 0.5).some(p => p.kind === 'hedge' && p.alive && Math.hypot(p.x - P!.x, p.z - P!.z) < p.r);
  P.hidden = inBush && P.ai.revealT <= 0 && !P.act;
  P.anim.sneak = inBush;
  const d = crewById(c.id);
  const st = stickWorld();
  let sp = d.speed;
  if (P.act) sp *= P.act === 'dismantle' || P.act === 'slam' ? 0 : 0.35;
  if (P.stun > 0) sp = 0;
  // Gill's dive
  if (P.ai.dive) {
    P.ai.dive -= dt;
    P.anim.swim = Math.min(1, P.anim.swim + dt * 6);
    sp *= 1.7;
    if (Math.random() < 0.5) fxSplash(P.x, P.z, 1, 0.5);
    if (c.lv[2] >= 3) P.hp = Math.min(P.max, P.hp + P.max * 0.06 * dt);
    if (P.ai.dive <= 0) {
      P.ai.dive = 0; P.inv = 0.3;
      const lv = c.lv[2], R = [5, 6.5, 8][lv - 1];
      fxSplash(P.x, P.z, 40, 1.6); sfx.splash(); shake(0.5);
      ring(P.x, P.z, P.y, R, 0.5, PAL.foam);
      for (const v of inCircle(P.x, P.z, R, 0)) damage(v, [30, 45, 65][lv - 1], { knock: 12, fromX: P.x, fromZ: P.z });
    }
  } else P.anim.swim = Math.max(0, P.anim.swim - dt * 4);

  if (st.mag > 0.1 && sp > 0) {
    const want = Math.atan2(st.x, st.z);
    if (!P.act) P.face = want;
    else P.face += angDiff(P.face, want) * Math.min(1, dt * 3);
    moveUnit(P, st.x * sp * dt, st.z * sp * dt);
    P.anim.speed = st.mag * (sp / d.speed);
    if (st.mag > 0.5) sfx.step();
  } else P.anim.speed = 0;

  // attack: hold A for repeated attacks; soft aim at the nearest enemy
  if (input.held.a || take('a')) {
    if (!P.act && c.cd[0] <= 0 && !P.ai.dive) {
      const e = nearestEnemy(P.x, P.z, 0, c.id === 'vex' || c.id === 'brine' || c.id === 'dora' ? 18 : 4.5);
      if (e) P.face = Math.atan2(e.x - P.x, e.z - P.z);
    }
    tryUse(0);
  }
  if (take('b')) { if (!tryUse(1)) sfx.deny(); }
  if (take('c')) { if (!tryUse(2)) sfx.deny(); }
}

export function updatePlayerShipRig(dt: number) {
  // the active crew member stands at the helm
  if (!P) return;
  const p = toWorld(pship, 0, -pship.len * 0.28);
  P.x = p.x; P.z = p.z; P.y = pship.obj.position.y + pship.deckY + 0.6;
  if (!P.act) P.face = pship.a;
  P.anim.speed = 0;
}
