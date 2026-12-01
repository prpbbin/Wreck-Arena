// Bosses: each has its own attack patterns with clear warnings on the ground, a second phase at half
// health, lines of their own, and a share of their fortune when they fall. Also Vex's duel.
import * as THREE from 'three';
import { bossById, crewById, FACTIONS, type BossDef, type Line } from './data';
import { makeUnit, hooks, startAction, moveUnit, damage, inCircle, shoot, explode, later, spawnEnemy, units, faceTo, type Unit, groundAt, inDanger } from './combat';
import { warn, ring, burst, blade, fxSplash, fxBoom, fxMagic } from './fx';
import { sfx, say, sayOne } from './audio';
import { PAL } from './palette';
import { shake, cam } from './gfx';
import type { Island } from './world';
import { rand, dist, pick } from './util';

export let activeBoss: Unit | null = null;
export function clearBoss() { activeBoss = null; waves.length = 0; }

const speaker = (b: BossDef) => ({ name: b.name, pitch: b.pitch, rate: b.rate, color: FACTIONS[b.faction].color });

export function spawnBoss(id: string, island: Island, x: number, z: number) {
  if (id === 'vexduel') return spawnVexDuel(island, x, z);
  const b = bossById(id);
  const u = makeUnit({ look: b.look, x, z, team: 1, kind: 'boss', hp: b.hp, speed: 4.5, dmg: 20, faction: b.faction, name: b.name + ', ' + b.title, island, r: 1.1 });
  u.bossId = id; u.home = { x, z, r: 40 };
  u.ai = { t: 2.2, phase: 1, n: 0 };
  activeBoss = u;
  say(pick(b.intro), speaker(b), { force: true });
  sfx.roar(); shake(0.4);
  return u;
}

function spawnVexDuel(island: Island, x: number, z: number) {
  const d = crewById('vex');
  const u = makeUnit({ look: d.look, x, z, team: 1, kind: 'boss', hp: 700, speed: 7, dmg: 10, faction: 'none', name: 'Vex Calloway, Two-Shot', island });
  u.bossId = 'vexduel'; u.home = { x, z, r: 30 };
  u.ai = { t: 1.5, phase: 1, n: 0 };
  activeBoss = u;
  say(['A duel? Fine. Do not blink.', 'Дуэль? Ладно. Не моргай.'], { name: d.name, pitch: d.pitch, rate: d.rate, color: d.color }, { force: true });
  return u;
}

// expanding ring waves: hurt the player when the ring passes them
interface Wave { x: number; z: number; y: number; t: number; dur: number; max: number; dmg: number; w: number; hit: boolean; }
const waves: Wave[] = [];
function wave(x: number, z: number, y: number, max: number, dur: number, dmg: number, color: number) {
  ring(x, z, y, max, dur, color, 0.5);
  waves.push({ x, z, y, t: 0, dur, max, dmg, w: 1.1, hit: false });
}
export function updateBossFx(dt: number) {
  const P = hooks.player();
  for (let i = waves.length - 1; i >= 0; i--) {
    const w = waves[i]; w.t += dt;
    const k = w.t / w.dur;
    if (k >= 1) { waves.splice(i, 1); continue; }
    const r = 0.5 + (w.max - 0.5) * (1 - (1 - k) ** 2);
    if (P && !w.hit && !P.dead && P.inv <= 0 && !P.ai.dive) {
      const d = dist(w.x, w.z, P.x, P.z);
      if (Math.abs(d - r) < w.w + P.r) { w.hit = true; damage(P, w.dmg, { knock: 8, fromX: w.x, fromZ: w.z }); }
    }
  }
}

// a warned circle that hurts after a delay
function aoe(u: Unit, x: number, z: number, r: number, dmg: number, delay: number, color: number, fx: 'fire' | 'boom' | 'gold' | 'water' | 'gull' | 'bell', steal = 0) {
  const y = groundAt(u, x, z) ?? u.y;
  warn(x, y, z, r, delay, color);
  later(delay, () => {
    if (u.dead && fx !== 'boom') return;
    switch (fx) {
      case 'fire': burst(x, y + 0.2, z, PAL.fire, 18, { speed: 4, up: 12, size: 0.6, life: 0.7, g: 4 }); burst(x, y, z, PAL.fireHot, 10, { speed: 3, up: 9, size: 0.4, life: 0.5 }); sfx.fire(); break;
      case 'boom': fxBoom(x, y, z, r / 3); sfx.boom(); break;
      case 'gold': burst(x, y + 3, z, PAL.gold, 12, { speed: 4, up: 2, size: 0.5, life: 0.6 }); sfx.bigcoin(); break;
      case 'water': fxSplash(x, z, 20, 1.2); sfx.splash(); break;
      case 'gull': burst(x, y + 1, z, 0xffffff, 14, { speed: 6, up: 6, size: 0.35, life: 0.5 }); sfx.hit(); break;
      case 'bell': ring(x, z, y, r, 0.3, 0xd8c070); sfx.bell(); break;
    }
    shake(Math.min(0.5, r / 10));
    for (const v of inCircle(x, z, r, 1)) {
      damage(v, dmg, { knock: 7, fromX: x, fromZ: z });
      if (steal) stealFrom(steal, v);
    }
  });
}
import { stealGold } from './combat';
function stealFrom(pct: number, v: Unit) { stealGold(pct, v); }

// aim where the player will be: bosses read your movement
function leadAngle(u: Unit, speed: number) {
  const P = hooks.player();
  if (!P) return u.face;
  const t = dist(u.x, u.z, P.x, P.z) / speed;
  return Math.atan2(P.x + (P.mvx ?? 0) * t * 0.8 - u.x, P.z + (P.mvz ?? 0) * t * 0.8 - u.z);
}
function bullet(u: Unit, a: number, speed: number, dmg: number, kind = 'bullet', steal = 0) {
  shoot({ kind, x: u.x + Math.sin(a) * 1.2, y: u.y + 1.6, z: u.z + Math.cos(a) * 1.2, vx: Math.sin(a) * speed, vz: Math.cos(a) * speed, dmg, team: 1, life: 1.6, r: 0.5, steal });
}

function summon(u: Unit, n: number, kinds: ('cutlass' | 'musket' | 'bomber' | 'brute')[]) {
  const alive = units.filter(v => v.team === 1 && !v.dead && v.kind !== 'boss').length;
  for (let i = 0; i < Math.min(n, 7 - alive); i++) {
    const a = Math.random() * 6.28, x = u.x + Math.cos(a) * 4, z = u.z + Math.sin(a) * 4;
    if (groundAt(u, x, z) === null) continue;
    const e = spawnEnemy(pick(kinds), u.faction, x, z, u.island, u.island?.def.danger ?? 3, { ship: u.ship });
    e.alert = true; e.home = { x: u.x, z: u.z, r: 30 };
    burst(x, e.y + 1, z, FACTIONS[u.faction].color, 12, { speed: 4, up: 4, size: 0.3, life: 0.5 });
  }
}

function bossTalk(u: Unit) {
  if (!u.bossId || u.bossId === 'vexduel') return;
  const b = bossById(u.bossId);
  if (Math.random() < 0.25) sayOne(b.taunts, speaker(b), { gap: 9 });
}

hooks.bossAI = (u: Unit, dt: number) => {
  const P = hooks.player();
  if (!P || P.dead) return;
  const ai = u.ai, d = dist(u.x, u.z, P.x, P.z);
  // phase two at half health
  if (ai.phase === 1 && u.hp < u.max * 0.5) {
    ai.phase = 2; ai.t = 0.6;
    if (u.bossId !== 'vexduel') { const b = bossById(u.bossId!); say(b.phase, speaker(b), { force: true }); }
    sfx.roar(); shake(0.6); cam.flash = 0.4;
    ring(u.x, u.z, u.y, 8, 0.6, 0xffffff);
  }
  if (u.bossId === 'orsino' && ai.phase === 2 && u.hp < u.max * 0.25) { ai.phase = 3; say(['Enough! Everything I have!', 'Хватит! Всё, что у меня есть!'], speaker(bossById('orsino')), { force: true }); }
  const fast = ai.phase === 3 ? 0.6 : ai.phase === 2 ? 0.8 : 1;
  if (!u.act) faceTo(u, P.x, P.z, dt, 4);
  ai.t -= dt;
  // read the player: standing still, keeping away, hugging close
  const moving = Math.hypot(P.mvx ?? 0, P.mvz ?? 0) > 0.8;
  ai.still = moving ? 0 : (ai.still ?? 0) + dt;
  ai.far = d > 13 ? (ai.far ?? 0) + dt : 0;
  ai.near = d < 4 ? (ai.near ?? 0) + dt : 0;
  ai.dodgeCd = (ai.dodgeCd ?? 0) - dt;
  // a boss sees a Far Rend coming and rolls out of the line
  const dz = !u.act && !ai.dash ? inDanger(u) : null;
  if (dz && ai.dodgeCd <= 0 && u.bossId !== 'bellman') {
    ai.dodgeCd = ai.phase > 1 ? 2.2 : 3.5;
    let ax = dz.kind === 'line' ? -dz.dz : u.x - dz.x, az = dz.kind === 'line' ? dz.dx : u.z - dz.z;
    if (dz.kind === 'line' && (u.x - dz.x) * ax + (u.z - dz.z) * az < 0) { ax = -ax; az = -az; }
    const l = Math.hypot(ax, az) || 1;
    u.face = Math.atan2(ax / l, az / l);
    ai.dash = 0.32; ai.dashSpeed = 20; ai.dashDmg = 0; ai.dashHit = true; u.act = 'dash'; u.actT = 0; u.actDur = 0.32; u.inv = 0.3;
    burst(u.x, u.y + 0.3, u.z, 0xd8c8a0, 10, { speed: 4, up: 2, size: 0.3, life: 0.5 });
    if (Math.random() < 0.5 && u.bossId !== 'vexduel') say(['Too slow!', 'Слишком медленно!'], speaker(bossById(u.bossId!)), { gap: 6 });
    return;
  }
  // standing still is punished
  if (ai.still > 1.8 && !u.act && ai.t > 0.4) {
    ai.still = 0;
    aoe(u, P.x, P.z, 2.6, 18, 0.7, 0xffffff, u.bossId === 'cinder' ? 'fire' : u.bossId === 'coin' ? 'gold' : 'boom');
  }
  if (u.act || ai.dash) {
    if (ai.dash) {
      ai.dash -= dt;
      moveUnit(u, Math.sin(u.face) * ai.dashSpeed * dt, Math.cos(u.face) * ai.dashSpeed * dt);
      if (ai.trail && Math.random() < 0.7) burst(u.x, u.y + 0.3, u.z, PAL.fire, 2, { speed: 1, up: 3, size: 0.5, life: 0.5, g: -2 });
      if (!ai.dashHit && d < 2.5) { ai.dashHit = true; damage(P, ai.dashDmg, { knock: 10, fromX: u.x, fromZ: u.z }); }
      if (ai.dash <= 0) ai.dash = 0;
      u.anim.speed = 1;
    }
    return;
  }
  // walk toward a comfortable distance
  const want = u.bossId === 'rook' || u.bossId === 'coin' || u.bossId === 'vexduel' ? 10 : u.bossId === 'orsino' ? 7 : 3;
  if (d > want + 1.5) { moveUnit(u, Math.sin(u.face) * u.speed * dt, Math.cos(u.face) * u.speed * dt); u.anim.speed = 0.8; }
  else if (d < want - 3) { moveUnit(u, -Math.sin(u.face) * u.speed * dt, -Math.cos(u.face) * u.speed * dt); u.anim.speed = 0.6; }
  else u.anim.speed = 0;
  if (ai.t > 0) return;
  ai.n++;
  bossTalk(u);
  ai.prefer = ai.far > 3 ? 'close' : ai.near > 3 ? 'push' : '';
  const a = Math.atan2(P.x - u.x, P.z - u.z);
  const dash = (dmg: number, speed: number, dur: number, trail = false) => {
    warn(P.x, P.y, P.z, 2, 0.5, 0xffffff);
    startAction(u, 'slash', 0.5, 0.9);
    later(0.4, () => { u.face = Math.atan2(P.x - u.x, P.z - u.z); ai.dash = dur; ai.dashSpeed = speed; ai.dashDmg = dmg; ai.dashHit = false; ai.trail = trail; u.act = 'dash'; u.actT = 0; u.actDur = dur; sfx.swing(); });
  };

  switch (u.bossId) {
    case 'rook': {
      const pat = ai.phase === 2 && ai.n % 4 === 0 ? 'gulls' : ai.prefer === 'push' ? 'dash' : P.hidden ? 'gulls' : pick(['snipe', 'spread', 'dash', 'snipe']);
      if (pat === 'snipe') {
        startAction(u, 'aim', 1.2, 0.85, () => {
          sfx.shot(); bullet(u, leadAngle(u, 50), 50, 30);
        });
        blade(u.x, u.y + 1.6, u.z, Math.sin(a), Math.cos(a), 30, 0.2, 0.9, 0xff2020);
        ai.t = 1.8 * fast;
      } else if (pat === 'spread') {
        startAction(u, 'aim', 0.7, 0.6, () => { sfx.shot(); const la = leadAngle(u, 26); for (let i = -2; i <= 2; i++) bullet(u, la + i * 0.16, 26, 12); });
        ai.t = 1.6 * fast;
      } else if (pat === 'dash') { dash(22, 22, 0.45); ai.t = 2 * fast; }
      else {
        startAction(u, 'raise', 1, 0.3);
        for (let i = 0; i < 7; i++) later(i * 0.18, () => aoe(u, P.x + rand(-4, 4), P.z + rand(-4, 4), 2.2, 16, 0.9, 0xffffff, 'gull'));
        ai.t = 3;
      }
      break;
    }
    case 'cinder': {
      const pat = ai.phase === 2 && ai.n % 3 === 0 ? 'meteor' : ai.prefer === 'close' ? 'dash' : ai.prefer === 'push' ? 'ringwave' : pick(['pillars', 'dash', 'ringwave']);
      if (pat === 'pillars') {
        startAction(u, 'cast', 0.9, 0.4);
        const n = ai.phase === 2 ? 7 : 4;
        for (let i = 0; i < n; i++) later(i * 0.15, () => aoe(u, P.x + (i ? rand(-5, 5) : 0), P.z + (i ? rand(-5, 5) : 0), 2.3, 24, 1.0, 0xff6a1a, 'fire'));
        ai.t = 2.4 * fast;
      } else if (pat === 'dash') { dash(24, 20, 0.6, true); ai.t = 2.2 * fast; }
      else if (pat === 'ringwave') {
        startAction(u, 'slam', 0.9, 0.62, () => { wave(u.x, u.z, u.y, 16, 1.4, 20, PAL.fire); sfx.fire(); shake(0.5); });
        ai.t = 2.6 * fast;
      } else {
        startAction(u, 'raise', 1.6, 0.3);
        aoe(u, P.x, P.z, 6, 45, 1.6, 0xff3010, 'boom');
        ai.t = 3;
      }
      break;
    }
    case 'bellman': {
      const pat = ai.n % 5 === 0 ? 'summon' : ai.phase === 2 && ai.n % 3 === 0 ? 'tide' : ai.prefer === 'close' ? 'tide' : ai.prefer === 'push' ? 'toll' : pick(['toll', 'slam', 'toll']);
      if (pat === 'toll') {
        startAction(u, 'ring', 1.0, 0.6, () => {
          for (let i = 0; i < (ai.phase === 2 ? 4 : 3); i++) later(i * 0.55, () => { wave(u.x, u.z, u.y, 18, 1.6, 18, 0xd8c070); sfx.bell(); shake(0.3); });
        });
        ai.t = 3.4 * fast;
      } else if (pat === 'slam') {
        const fx = u.x + Math.sin(a) * 3.5, fz = u.z + Math.cos(a) * 3.5;
        startAction(u, 'ring', 1.2, 0.8);
        aoe(u, fx, fz, 5.5, 36, 0.95, 0x40e0d0, 'bell');
        ai.t = 2.4 * fast;
      } else if (pat === 'summon') {
        startAction(u, 'raise', 1, 0.5, () => summon(u, 3, ['cutlass', 'cutlass', 'musket']));
        ai.t = 2.5;
      } else {
        startAction(u, 'cast', 1, 0.3);
        for (let k = -1; k <= 1; k++) for (let i = 1; i <= 7; i++) {
          const b = a + k * 0.5;
          later(i * 0.1, () => aoe(u, u.x + Math.sin(b) * i * 2.4, u.z + Math.cos(b) * i * 2.4, 1.6, 22, 0.8, 0x40c0ff, 'water'));
        }
        ai.t = 2.8;
      }
      break;
    }
    case 'coin': {
      const pat = ai.phase === 2 && ai.n % 4 === 0 ? 'jackpot' : ai.prefer === 'close' ? 'spikes' : ai.prefer === 'push' ? 'jackpot' : pick(['fan', 'spikes', 'rain']);
      if (pat === 'fan') {
        startAction(u, 'slash', 0.6, 0.55, () => { sfx.coin(); for (let i = -4; i <= 4; i++) bullet(u, a + i * 0.13, 20, 10, 'coin', 0.01); });
        ai.t = 1.5 * fast;
      } else if (pat === 'spikes') {
        startAction(u, 'cast', 0.8, 0.3);
        for (let i = 1; i <= 9; i++) later(i * 0.08, () => aoe(u, u.x + Math.sin(a) * i * 2.2, u.z + Math.cos(a) * i * 2.2, 1.5, 22, 0.7, 0xffc83a, 'gold'));
        ai.t = 2 * fast;
      } else if (pat === 'rain') {
        startAction(u, 'raise', 1, 0.3);
        for (let i = 0; i < 9; i++) later(i * 0.12, () => aoe(u, P.x + rand(-6, 6), P.z + rand(-6, 6), 2, 25, 1.0, 0xffc83a, 'gold', 0.01));
        ai.t = 2.6 * fast;
      } else {
        startAction(u, 'spin', 2.0, 0.1);
        for (let i = 0; i < 30; i++) later(i * 0.065, () => { bullet(u, i * 0.55, 16, 10, 'coin', 0.01); if (i % 3 === 0) sfx.coin(); });
        ai.t = 3;
      }
      break;
    }
    case 'orsino': {
      const pats = ai.phase === 1 ? ['cannon', 'blade', 'cannon', 'call'] : ['cannon', 'blade', 'treasury', 'shock', 'call'];
      const pat = ai.prefer === 'close' ? 'blade' : ai.prefer === 'push' && ai.phase > 1 ? 'shock' : pats[ai.n % pats.length];
      if (pat === 'cannon') {
        startAction(u, 'heavy', 1.2, 0.3);
        for (let i = 0; i < 3; i++) later(0.3 + i * 0.3, () => {
          const tx = P.x + rand(-2, 2), tz = P.z + rand(-2, 2);
          sfx.cannon();
          aoe(u, tx, tz, 3, 30, 0.8, 0xffa020, 'boom');
        });
        ai.t = 2.4 * fast;
      } else if (pat === 'blade') { dash(30, 26, 0.5); ai.t = 2 * fast; }
      else if (pat === 'call') {
        startAction(u, 'raise', 1, 0.4, () => summon(u, 3, ['musket', 'cutlass', 'cutlass']));
        say(['Guards!', 'Стража!'], speaker(bossById('orsino')), { gap: 3 });
        ai.t = 2.5;
      } else if (pat === 'treasury') {
        startAction(u, 'raise', 1.2, 0.3);
        for (let i = 0; i < 12; i++) later(i * 0.1, () => aoe(u, P.x + rand(-7, 7), P.z + rand(-7, 7), 2.4, 30, 1.0, 0xffc83a, 'gold'));
        ai.t = 2.8 * fast;
      } else {
        startAction(u, 'slam', 0.9, 0.62, () => { wave(u.x, u.z, u.y, 18, 1.3, 25, PAL.gold); wave(u.x, u.z, u.y, 10, 0.9, 25, 0xffffff); shake(0.6); sfx.boom(); });
        ai.t = 2.6 * fast;
      }
      break;
    }
    case 'vexduel': {
      const pat = pick(['burst', 'burst', 'roll', 'ricochet']);
      if (pat === 'burst') {
        startAction(u, 'shoot2', 0.8, 0.1);
        for (let i = 0; i < 4; i++) later(0.1 + i * 0.15, () => { sfx.shot(); bullet(u, leadAngle(u, 34) + rand(-0.06, 0.06), 34, 8); });
        ai.t = 1.4;
      } else if (pat === 'roll') {
        u.face = a + (Math.random() < 0.5 ? 1.5 : -1.5);
        ai.dash = 0.35; ai.dashSpeed = 18; ai.dashDmg = 0; ai.dashHit = true; u.act = 'dash'; u.actT = 0; u.actDur = 0.35; u.inv = 0.35;
        ai.t = 0.6;
      } else {
        startAction(u, 'aim', 0.9, 0.7, () => { sfx.shot(); for (let i = -1; i <= 1; i++) bullet(u, a + i * 0.35, 30, 12); });
        ai.t = 1.6;
      }
      break;
    }
  }
};

export function bossDefeated(u: Unit) {
  if (u.bossId === 'vexduel') return;
  const b = bossById(u.bossId!);
  say(b.defeat, speaker(b), { force: true });
  cam.flash = 0.8; shake(1);
  fxBoom(u.x, u.y + 1, u.z, 2);
  fxMagic(u.x, u.y + 2, u.z, PAL.gold, 40);
  activeBoss = null;
}
export { THREE };
