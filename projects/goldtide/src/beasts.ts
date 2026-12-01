// How the beasts think. Each kind has its own animal behavior: territorial grazers that warn before
// they charge, armored crabs that turn their shell to you, wolf packs that circle and bite from behind,
// a thief ape, a tortoise that hides in its shell. All of them flee or regroup when badly hurt.
import * as THREE from 'three';
import { BEASTS, type BeastKind } from './creature';
import {
  units, hooks, makeUnit, damage, startAction, moveUnit, inCircle, inArc, inLine, later, faceTo, sees, inDanger, stealGold,
  groundAt, removeUnit, type Unit,
} from './combat';
import { warn, burst, ring, dropCoins, floatText, fxSplash } from './fx';
import { sfx } from './audio';
import { shake } from './gfx';
import { G, isNight } from './state';
import { PAL } from './palette';
import type { Island } from './world';
import { rand, dist, angDiff } from './util';

const SIZE: Record<BeastKind, number> = { boar: 1.25, crab: 1.15, wolf: 1.15, toad: 1.35, salamander: 1.2, ape: 1.1, tortoise: 1.4, hound: 1.15 };
export function spawnBeast(kind: BeastKind, x: number, z: number, island: Island, level: number, scale = SIZE[kind]) {
  const d = BEASTS[kind], k = 1 + (level - 1) * 0.3;
  const u = makeUnit({ beast: kind, beastScale: scale, x, z, team: 1, kind: 'grunt', hp: Math.round(d.hp * k * scale), speed: d.speed, dmg: d.dmg * (1 + (level - 1) * 0.2), faction: 'none', island, gold: Math.round(rand(d.gold[0], d.gold[1]) * k) });
  u.home = { x, z, r: kind === 'wolf' || kind === 'hound' ? 30 : 16 };
  u.ai = { state: 'idle' };
  return u;
}

// trophies: hides, tusks, shells. Sold on the spot for gold.
export function beastDied(u: Unit) {
  if (!u.beast) return;
  const d = BEASTS[u.beast];
  const t = Math.round(d.trophy * (1 + ((u.island?.def.danger ?? 1) - 1) * 0.3));
  floatText(new THREE.Vector3(u.x, u.y + 3, u.z), `${d.name} trophy +${t}`, 'gold');
  dropCoins(u.x, u.y + 1, u.z, t, u.y + 0.1);
  if (u.ai.stolen) { dropCoins(u.x, u.y + 1, u.z, Math.round(u.ai.stolen * 1.5), u.y + 0.1); floatText(new THREE.Vector3(u.x, u.y + 4, u.z), 'Your gold back, with interest!', 'gold big'); }
}

const packOf = (u: Unit) => units.filter(v => v !== u && !v.dead && v.beast === u.beast && v.ai.den === u.ai.den);

hooks.beastAI = (u: Unit, dt: number): number => {
  const P = hooks.player();
  const ai = u.ai, d = BEASTS[u.beast!];
  u.cd -= dt;
  ai.t = (ai.t ?? 0) - dt;
  const tgt = P && !P.dead && P.island === u.island && !P.ship && P.anim.swim < 0.5 ? P : null;
  const td = tgt ? dist(u.x, u.z, tgt.x, tgt.z) : 1e9;
  // noses: wolves and hounds smell you through bushes; the rest use their eyes
  const smell = (u.beast === 'wolf' || u.beast === 'hound') ? 6 : 2.5;
  const see = !!tgt && (sees(u, tgt) || td < smell);
  const go = (x: number, z: number, s: number) => { const a = Math.atan2(x - u.x, z - u.z); u.face += angDiff(u.face, a) * Math.min(1, dt * 8); moveUnit(u, Math.sin(u.face) * s * dt, Math.cos(u.face) * s * dt); };
  const away = (s: number) => tgt && go(u.x * 2 - tgt.x, u.z * 2 - tgt.z, s);
  if (u.act) return u.act === 'charge' ? 1.5 : 0;

  // step out of a warned attack, like any animal would jump away
  const dz = inDanger(u);
  if (dz && (ai.dodgeCd = (ai.dodgeCd ?? 0) - dt) <= 0 && u.beast !== 'tortoise' && u.beast !== 'toad') {
    ai.dodgeCd = 2.5;
    if (Math.random() < 0.55) { const a = Math.atan2(u.x - dz.x, u.z - dz.z) + (dz.kind === 'line' ? 1.57 : 0); u.vx += Math.sin(a) * 14; u.vz += Math.cos(a) * 14; return 1; }
  }

  // badly hurt animals run (the pack regroups and comes back; the boar gets angry instead)
  if (u.hp < u.max * 0.3 && u.beast !== 'boar' && u.beast !== 'tortoise' && !ai.rested && tgt) {
    ai.state = 'flee'; ai.fleeT = (ai.fleeT ?? 4) - dt;
    if (ai.fleeT > 0) { away(d.speed * 1.1); return 1.2; }
    ai.rested = true; u.hp = Math.min(u.max, u.hp + u.max * 0.25); ai.state = 'hunt';
  }

  // calm: graze, sniff around the den, lie down
  if (!see && ai.state !== 'hunt' && ai.state !== 'angry') {
    if (u.home && (!ai.wp || dist(u.x, u.z, ai.wp.x, ai.wp.z) < 1 || ai.t < 0)) {
      const a = Math.random() * 6.28, r = Math.random() * u.home.r * 0.6;
      ai.wp = { x: u.home.x + Math.cos(a) * r, z: u.home.z + Math.sin(a) * r }; ai.t = rand(3, 8);
      ai.rest = Math.random() < 0.4 ? rand(1.5, 4) : 0;
    }
    if (ai.rest > 0) { ai.rest -= dt; return 0; }
    if (ai.wp && groundAt(u, ai.wp.x, ai.wp.z) !== null) { go(ai.wp.x, ai.wp.z, d.speed * 0.3); return 0.3; }
    return 0;
  }
  if (!tgt) { ai.state = 'idle'; return 0; }
  // too far from home: give up and walk back (wolves follow you further)
  if (u.home && dist(u.x, u.z, u.home.x, u.home.z) > u.home.r + 26) { ai.state = 'idle'; ai.wp = { x: u.home.x, z: u.home.z }; return 0; }
  faceTo(u, tgt.x, tgt.z, dt, 6);

  switch (u.beast) {
    case 'boar': {
      // territorial: snort a warning first, then scrape the ground and charge in a straight line
      if (ai.state !== 'angry') {
        if (td < 9 || u.hp < u.max) { ai.state = 'angry'; sfx.roar(); startAction(u, 'howl', 0.6, 0.5); burst(u.x, u.y + 1.5, u.z, 0xffffff, 6, { speed: 2, up: 2, size: 0.3, life: 0.5 }); }
        return 0;
      }
      if (u.cd <= 0 && td < 16) {
        u.cd = rand(2.5, 3.5) * (u.hp < u.max * 0.4 ? 0.6 : 1);
        const a = Math.atan2(tgt.x - u.x, tgt.z - u.z); u.face = a;
        for (let i = 1; i <= 6; i++) warn(u.x + Math.sin(a) * i * 2.4, u.y, u.z + Math.cos(a) * i * 2.4, 1.1, 0.7, 0xff8a3a);
        startAction(u, 'scrape', 0.7, 0.99, () => {
          ai.charge = 0.75; ai.chargeA = a; ai.hit = false;
          startAction(u, 'charge', 0.75, 2);
        });
        return 0;
      }
      if (td > 3) { go(tgt.x, tgt.z, d.speed * 0.6); return 0.6; }
      if (u.cd <= 0.8) {
        startAction(u, 'bite', 0.5, 0.5, () => { for (const v of inArc(u.x, u.z, u.face, 2.8, 0.9, 1)) damage(v, u.dmg, { knock: 7, fromX: u.x, fromZ: u.z }); });
        u.cd = 1.4;
      }
      return 0;
    }
    case 'crab': {
      // keeps its armored front toward you and scuttles sideways; snaps when close
      if (u.cd <= 0 && td < 3) {
        u.cd = 1.2;
        startAction(u, 'snip', 0.5, 0.5, () => { sfx.hit(); for (const v of inArc(u.x, u.z, u.face, 2.6, 0.9, 1)) damage(v, u.dmg, { knock: 3, fromX: u.x, fromZ: u.z }); });
        return 0;
      }
      const side = Math.sin(performance.now() / 700 + u.id) > 0 ? 1 : -1;
      const a = u.face + side * Math.PI / 2;
      moveUnit(u, (Math.sin(a) * 0.8 + (td > 2.5 ? Math.sin(u.face) * 0.6 : 0)) * d.speed * dt, (Math.cos(a) * 0.8 + (td > 2.5 ? Math.cos(u.face) * 0.6 : 0)) * d.speed * dt);
      // hurt: dig into the sand, wait, burst out under you
      if (u.hp < u.max * 0.5 && !ai.dug) {
        ai.dug = true; u.inv = 2.5; u.anim.swim = 1;
        burst(u.x, u.y, u.z, PAL.sand, 16, { speed: 4, up: 4, size: 0.3, life: 0.6 });
        later(2.0, () => {
          if (u.dead || !tgt) return;
          u.x = tgt.x + rand(-1, 1); u.z = tgt.z + rand(-1, 1); u.anim.swim = 0;
          warn(u.x, u.y, u.z, 2, 0.4, 0xff8a3a);
          later(0.4, () => { burst(u.x, u.y, u.z, PAL.sand, 20, { speed: 6, up: 6, size: 0.35, life: 0.6 }); for (const v of inCircle(u.x, u.z, 2, 1)) damage(v, u.dmg * 1.5, { knock: 8, fromX: u.x, fromZ: u.z }); });
        });
      }
      return 0.8;
    }
    case 'wolf': case 'hound': {
      const pack = packOf(u);
      // the first to see you howls and the whole pack comes
      if (ai.state !== 'hunt') {
        ai.state = 'hunt';
        startAction(u, 'howl', 0.9, 0.5, () => { sfx.roar(); for (const w of pack) { w.ai.state = 'hunt'; w.alert = true; } });
        return 0;
      }
      // circle at a distance; the one behind your back (where you are not looking) lunges
      const myA = Math.atan2(u.x - tgt.x, u.z - tgt.z);
      const behind = Math.abs(angDiff(tgt.face, myA)) > 2.0;
      const lunger = [u, ...pack].filter(w => !w.dead && w.ai.lungeCd <= 0).sort((a, b) => {
        const ba = Math.abs(angDiff(tgt.face, Math.atan2(a.x - tgt.x, a.z - tgt.z))), bb = Math.abs(angDiff(tgt.face, Math.atan2(b.x - tgt.x, b.z - tgt.z)));
        return bb - ba;
      })[0];
      ai.lungeCd = (ai.lungeCd ?? rand(0, 2)) - dt;
      if ((lunger === u || pack.length === 0 || behind) && ai.lungeCd <= 0 && td < 8) {
        ai.lungeCd = rand(2.2, 3.5);
        const a = Math.atan2(tgt.x - u.x, tgt.z - u.z); u.face = a;
        startAction(u, 'bite', 0.45, 0.4, () => {
          u.vx = Math.sin(a) * Math.max(10, td * 3.2); u.vz = Math.cos(a) * Math.max(10, td * 3.2);
          later(0.14, () => { for (const v of inCircle(u.x, u.z, 1.8, 1)) damage(v, u.dmg * (behind ? 1.4 : 1), { knock: 4, fromX: u.x, fromZ: u.z }); });
        });
        return 0;
      }
      const ring = 6 + (u.id % 3);
      const na = myA + dt * (u.id % 2 ? 0.9 : -0.9);
      go(tgt.x + Math.sin(na) * ring, tgt.z + Math.cos(na) * ring, d.speed * 0.8);
      return 0.9;
    }
    case 'toad': {
      // sits still; pulls you in with its tongue, or jumps on you
      if (u.cd > 0) return 0;
      if (td < 12 && td > 4 && Math.random() < 0.6) {
        u.cd = 3;
        const a = Math.atan2(tgt.x - u.x, tgt.z - u.z); u.face = a;
        for (let i = 1; i <= 4; i++) warn(u.x + Math.sin(a) * i * 2.8, u.y, u.z + Math.cos(a) * i * 2.8, 1.0, 0.6, 0xff5a8a);
        startAction(u, 'tongue', 1.0, 0.6, () => {
          sfx.chain();
          const hit = inLine(u.x, u.z, Math.sin(a), Math.cos(a), 12, 1.8, 1)[0];
          if (hit) { damage(hit, u.dmg * 0.6, {}); hit.vx = -Math.sin(a) * (td - 2) * 6; hit.vz = -Math.cos(a) * (td - 2) * 6; hit.stun = 0.6; }
        });
      } else {
        u.cd = 4;
        const tx = tgt.x + (tgt.mvx ?? 0) * 0.8, tz = tgt.z + (tgt.mvz ?? 0) * 0.8;
        warn(tx, tgt.y, tz, 4, 0.9, 0x6aff6a);
        startAction(u, 'leap', 0.9, 0.95, () => {
          if (groundAt(u, tx, tz) !== null) { u.x = tx; u.z = tz; }
          fxSplash(u.x, u.z, 30, 1.5); shake(0.5); sfx.splash();
          ring(u.x, u.z, u.y, 4, 0.4, 0x6aff6a);
          for (const v of inCircle(u.x, u.z, 4, 1)) damage(v, u.dmg, { knock: 10, stun: 0.8, fromX: u.x, fromZ: u.z });
        });
        later(0.3, () => { if (!u.dead) { u.x += (tx - u.x) * 0.5; u.z += (tz - u.z) * 0.5; } });
      }
      return 0;
    }
    case 'salamander': {
      // keeps away from blades and breathes fire in a cone
      if (td < 5) { away(d.speed); return 1; }
      if (td > 10) { go(tgt.x, tgt.z, d.speed * 0.7); return 0.7; }
      if (u.cd <= 0) {
        u.cd = 3.2;
        const a = Math.atan2(tgt.x - u.x, tgt.z - u.z); u.face = a;
        for (let i = 1; i <= 4; i++) warn(u.x + Math.sin(a) * i * 2.2, u.y, u.z + Math.cos(a) * i * 2.2, 0.8 + i * 0.3, 0.6, 0xff6a1a);
        startAction(u, 'breathe', 1.4, 0.4, () => {
          sfx.fire();
          for (let i = 0; i < 10; i++) later(i * 0.07, () => {
            if (u.dead) return;
            const s = 2 + i * 0.9;
            burst(u.x + Math.sin(u.face) * s, u.y + 0.8, u.z + Math.cos(u.face) * s, i % 2 ? PAL.fire : PAL.fireHot, 4, { speed: 2, up: 2, size: 0.45, life: 0.5, glow: 3 });
            if (i % 3 === 0) for (const v of inArc(u.x, u.z, u.face, 10, 0.4, 1)) damage(v, u.dmg, {});
          });
        });
        return 0;
      }
      go(tgt.x + Math.cos(u.face) * 3, tgt.z - Math.sin(u.face) * 3, d.speed * 0.4);
      return 0.4;
    }
    case 'ape': {
      // goes for your purse; once it has your gold, it runs for good
      if (ai.stolen) {
        away(d.speed * 1.15);
        if (td > 45) { removeUnit(u); floatText(new THREE.Vector3(tgt.x, tgt.y + 3, tgt.z), 'The ape got away with your gold!', 'steal'); }
        return 1.2;
      }
      if (G.gold < 20) { away(d.speed * 0.5); return 0.5; }
      if (td > 2.2) { go(tgt.x, tgt.z, d.speed); return 1.2; }
      if (u.cd <= 0) {
        u.cd = 2;
        startAction(u, 'steal', 0.4, 0.5, () => {
          if (dist(u.x, u.z, tgt.x, tgt.z) > 2.6) return;
          const n = Math.min(800, Math.floor(G.gold * 0.06));
          if (n > 0) { stealGold(0.06, tgt); ai.stolen = (ai.stolen ?? 0) + n; sfx.coin(); }
        });
      }
      return 0;
    }
    case 'tortoise': {
      // peaceful until hit; hides in the shell, then spins out like a millstone
      if (u.hp >= u.max && ai.state !== 'angry') return 0;
      ai.state = 'angry';
      if (!ai.shellCd || (ai.shellCd -= dt) <= 0) {
        ai.shellCd = 9;
        u.inv = 2.6;
        startAction(u, 'shell', 2.4, 0.95, () => {
          const a = Math.atan2(tgt.x - u.x, tgt.z - u.z);
          startAction(u, 'spin', 1.6, 2);
          for (let i = 0; i < 10; i++) later(i * 0.15, () => {
            if (u.dead) return;
            moveUnit(u, Math.sin(a) * 2, Math.cos(a) * 2);
            for (const v of inCircle(u.x, u.z, u.r + 1.2, 1)) damage(v, u.dmg * 0.5, { knock: 12, fromX: u.x, fromZ: u.z });
            burst(u.x, u.y + 0.3, u.z, PAL.sandDark, 4, { speed: 4, up: 2, size: 0.3, life: 0.4 });
          });
        });
        return 0;
      }
      if (td > 3.5) { go(tgt.x, tgt.z, d.speed); return 0.6; }
      if (u.cd <= 0) {
        u.cd = 2.5;
        startAction(u, 'bite', 0.8, 0.6, () => { shake(0.3); for (const v of inArc(u.x, u.z, u.face, 4, 1, 1)) damage(v, u.dmg, { knock: 10, fromX: u.x, fromZ: u.z }); });
      }
      return 0;
    }
  }
  return 0;
};

// charging boars: run straight; hitting a tree or a rock stuns them
export function updateCharges(dt: number) {
  for (const u of units) {
    if (!u.beast || u.dead || !u.ai.charge) continue;
    u.ai.charge -= dt;
    const a = u.ai.chargeA, x0 = u.x, z0 = u.z, sp = 22;
    moveUnit(u, Math.sin(a) * sp * dt, Math.cos(a) * sp * dt);
    if (Math.random() < 0.6) burst(u.x, u.y + 0.2, u.z, PAL.sandDark, 2, { speed: 2, up: 2, size: 0.3, life: 0.4 });
    if (!u.ai.hit) for (const v of inCircle(u.x, u.z, u.r + 1, 1)) { u.ai.hit = true; damage(v, u.dmg * 1.6, { knock: 16, fromX: u.x, fromZ: u.z }); }
    const moved = Math.hypot(u.x - x0, u.z - z0);
    if (moved < sp * dt * 0.4) {
      // slammed into something
      u.ai.charge = 0; u.stun = 2; u.act = null;
      shake(0.4); sfx.crash(); ring(u.x, u.z, u.y, 2.5, 0.3, 0xffffff);
      floatText(new THREE.Vector3(u.x, u.y + 3, u.z), 'STUNNED', 'crit');
    }
    if (u.ai.charge <= 0) { u.ai.charge = 0; u.act = null; }
  }
}

// at night more wolves come out
export const nightBonus = () => (isNight() ? 2 : 0);
