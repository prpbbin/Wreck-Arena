// Utility AI. Every "think" tick it scores each possible action and takes the best one.
// What it knows: both HP and Aether, both sets and all cooldowns, distance, the edge, projectiles and areas.
// Human-like: it sees the enemy with a 150-250 ms delay and sometimes makes a mistake.
// Prediction: an n-gram model remembers the enemy's sequences of actions and guesses the next one.
import { CONFIG as C } from './config.js';
import { emptyInput, slotAbility, hasFlag } from './fighter.js';
import { castBlock, hasTag } from './abilities.js';

const AI = C.AI;

export function createAI(level = 'normal', rng = Math.random) {
  return { cfg: AI[level] || AI.normal, level, rng, think: 0, plan: emptyInput(), holdCharge: false,
    seen: [], ngram: new Map(), tokens: [], moveTok: '', moveT: 0, strafe: 1, react: 0.2, lastFoeHp: 100, why: '' };
}

// ---------- n-gram prediction ----------

// turn what the enemy did this tick into action tokens: P punch, D dash, J jump, A0..A3 abilities, C charge, F/B/S moving in/out/around
function observe(ai, me, foe, dt) {
  const i = foe.last, toks = [];
  if (i.punch) toks.push('P');
  if (i.dash) toks.push('D');
  if (i.jump) toks.push('J');
  if (i.ability >= 0) toks.push('A' + i.ability);
  if (foe.charging && !ai.wasCharging) toks.push('C');
  ai.wasCharging = foe.charging;
  // movement relative to the bot, sampled a few times per second
  ai.moveT -= dt;
  if (ai.moveT <= 0) {
    ai.moveT = 0.4;
    const dx = me.x - foe.x, dz = me.z - foe.z, d = Math.hypot(dx, dz) || 1;
    const along = (foe.vx * dx + foe.vz * dz) / d, sp = Math.hypot(foe.vx, foe.vz);
    const tok = sp < 1 ? '' : along > 2 ? 'F' : along < -2 ? 'B' : 'S';
    if (tok && tok !== ai.moveTok) toks.push(tok);
    ai.moveTok = tok;
  }
  for (const t of toks) learn(ai, t);
}

function learn(ai, tok) {
  const n = AI.NGRAM - 1, hist = ai.tokens;
  if (hist.length >= n) {
    const key = hist.slice(-n).join(',');
    let row = ai.ngram.get(key);
    if (!row) ai.ngram.set(key, row = {});
    row[tok] = (row[tok] || 0) + 1;
  }
  hist.push(tok);
  if (hist.length > 50) hist.shift();
}

export function predict(ai) {
  const n = AI.NGRAM - 1;
  if (ai.tokens.length < n) return null;
  const row = ai.ngram.get(ai.tokens.slice(-n).join(','));
  if (!row) return null;
  let best = null, total = 0;
  for (const [k, v] of Object.entries(row)) { total += v; if (!best || v > row[best]) best = k; }
  return total >= 3 ? { token: best, p: row[best] / total } : null;
}

// ---------- perception with reaction delay ----------

function perceive(ai, m, foe) {
  ai.seen.push({ t: m.time, x: foe.x, y: foe.y, z: foe.z, vx: foe.vx, vz: foe.vz, attack: foe.attack ? foe.attack.t : -1,
    cast: foe.cast ? foe.cast.ab : null, dash: foe.dash > 0 });
  while (ai.seen.length > 2 && m.time - ai.seen[1].t >= ai.react) ai.seen.shift();
  return ai.seen[0];
}

// ---------- the decision ----------

export function aiInput(ai, m, me, foe, dt) {
  observe(ai, me, foe, dt);
  const seen = perceive(ai, m, foe);
  ai.think -= dt;
  const input = emptyInput();
  if (ai.think > 0) {
    input.mx = ai.plan.mx; input.mz = ai.plan.mz; input.charge = ai.holdCharge;
    return input;
  }
  const cfg = ai.cfg;
  ai.think = cfg.think;
  ai.react = cfg.reactMin + ai.rng() * (cfg.reactMax - cfg.reactMin);

  // where the bot thinks the enemy is (a hypnotized bot chases the false image)
  const tgt = me.st.hypno > 0 && m.decoy && m.decoy.owner === foe ? m.decoy : seen;
  const dx = tgt.x - me.x, dz = tgt.z - me.z, d = Math.hypot(dx, dz) || 0.01;
  const ux = dx / d, uz = dz / d;
  const myR = Math.hypot(me.x, me.z), foeR = Math.hypot(tgt.x, tgt.z), R = C.ARENA_RADIUS;

  const ctx = { m, me, foe, d, ux, uz, myR, foeR, seen, danger: 0, threat: 0 };
  ctx.threat = threatOf(m, foe, d);
  ctx.danger = dangerNow(m, me, foe, seen, d);
  ctx.foeFrozen = m.timeStop && m.timeStop.by === me;
  const pred = predict(ai);
  ctx.pred = pred;

  // candidate actions with their utility
  const acts = [];
  const add = (name, score, fn) => acts.push({ name, score, fn });
  const hpAdv = (me.hp - foe.hp) / 100;
  const foeUlt = foe.aether >= C.AETHER.MAX;
  const foeEmpty = foe.aether < 15;
  const aggr = cfg.aggression * (1 + hpAdv * 0.6 + (foeEmpty ? 0.3 : 0) - (foeUlt ? 0.3 : 0)) - ctx.threat * 0.5;

  // movement
  add('approach', d > 1.6 ? 0.45 + 0.35 * aggr : 0, () => move(input, approachDir(me, tgt)));
  add('retreat', 0.2 + ctx.threat * 0.8 + (me.hp < 30 ? 0.3 : 0) - (d > 8 ? 0.6 : 0), () => move(input, away(me, tgt)));
  add('strafe', 0.3 + (d > 2 && d < 6 ? 0.15 : 0), () => { if (ai.rng() < 0.15) ai.strafe = -ai.strafe; move(input, { x: -uz * ai.strafe, z: ux * ai.strafe }); });

  // punches
  if (d < 1.8 && !hasFlag(foe, 'intangible') && !hasFlag(foe, 'barrier') && !hasFlag(foe, 'erase')) {
    let s = 0.9 * aggr + (ctx.foeFrozen ? 0.6 : 0);
    if (hasFlag(foe, 'reflect')) s -= 0.8;
    if (m.summons.some(x => x.owner === foe && x.reflect && Math.hypot(x.x - me.x, x.z - me.z) < 2)) s -= 0.4;
    add('punch', s, () => { input.punch = true; move(input, { x: ux * 0.3, z: uz * 0.3 }); });
  }

  // dodge what is coming
  if (ctx.danger > 0 && me.dashCd <= 0) {
    add('dodge', 0.7 + ctx.danger, () => { input.dash = true; move(input, dodgeDir(me, foe, m)); });
  }
  if (ctx.danger > 0) add('escape', 0.5 + ctx.danger * 0.6, () => move(input, dodgeDir(me, foe, m)));

  // the n-gram guess: get out before a predicted punch or ability, step in before a predicted dash
  if (pred && ai.rng() < cfg.predict) {
    if (pred.token === 'P' && d < 2.6 && pred.p > 0.4) add('preDodge', 0.75 + pred.p * 0.4, () => move(input, away(me, tgt)));
    if (pred.token[0] === 'A' && d < 7 && pred.p > 0.4 && me.dashCd <= 0) add('preDash', 0.6 + pred.p * 0.4, () => { input.dash = true; move(input, dodgeDir(me, foe, m)); });
    if (pred.token === 'B' && d < 5) add('chase', 0.6, () => move(input, approachDir(me, tgt)));
  }

  // Charge when far and safe
  if (d > 7 && ctx.threat < 0.4 && ctx.danger === 0 && me.aether < 85) {
    add('charge', 0.5 + (1 - me.aether / 100) * 0.4 + (foe.aether < 40 ? 0.15 : 0) - (d < 9 ? 0.2 : 0), () => { input.charge = true; ai.holdCharge = true; });
  }

  // abilities
  if (!me.st.rule) {
    for (let slot = 0; slot < 4; slot++) {
      if (castBlock(m, me, foe, slot)) continue;
      const ab = slotAbility(me, slot);
      let u = abilityUtility(ab, ctx) * cfg.abilityUse * (slot === 3 ? 1.25 : 1);
      // do not start a wind-up into a punch that is already coming
      if (ab.windup > 0.1 && seen.attack >= 0 && d < 2.6) u *= 0.3;
      if (u > 0) add('ab' + slot, u, () => { input.ability = slot; });
    }
  }

  // stay away from the edge
  const edge = R - myR;
  if (edge < AI.EDGE_DANGER) add('center', 1.2 * (1 - edge / AI.EDGE_DANGER) + 0.3, () => move(input, { x: -me.x / myR, z: -me.z / myR }));

  // a timed bomb on you: hit the bomber to defuse it
  if (me.st.timedBomb) add('defuse', 1.1, () => { if (d < 1.8) input.punch = true; move(input, { x: ux, z: uz }); });

  acts.sort((a, b) => b.score - a.score);
  let pick = acts[0];
  if (ai.rng() < cfg.mistake && acts.length > 1) pick = acts[1 + Math.floor(ai.rng() * (acts.length - 1))];
  ai.holdCharge = false;
  pick.fn();
  ai.why = pick.name;

  // never walk or dash off the ring by accident
  if (edge < 1.5 && input.mx * me.x + input.mz * me.z > 0) move(input, { x: -me.x / myR, z: -me.z / myR });
  if (input.dash && Math.hypot(me.x + input.mx * 3.8, me.z + input.mz * 3.8) > R - 1.2) move(input, { x: -me.x / myR, z: -me.z / myR });

  ai.plan = input;
  return input;
}

function move(input, v) { const l = Math.hypot(v.x, v.z) || 1; input.mx = v.x / l; input.mz = v.z / l; }

// walk in from the center side, so knockback pushes the enemy toward the edge
function approachDir(me, t) {
  const r = Math.hypot(t.x, t.z) || 1;
  const gx = t.x - t.x / r * 1.2, gz = t.z - t.z / r * 1.2;
  return { x: gx - me.x, z: gz - me.z };
}
function away(me, t) {
  let x = me.x - t.x, z = me.z - t.z;
  const r = Math.hypot(me.x, me.z);
  if (r > C.ARENA_RADIUS - 5) { x -= me.x / r * 1.5; z -= me.z / r * 1.5; }
  return { x, z };
}
// sideways from the threat, leaning to the center
function dodgeDir(me, foe, m) {
  const dx = me.x - foe.x, dz = me.z - foe.z, d = Math.hypot(dx, dz) || 1;
  const r = Math.hypot(me.x, me.z) || 1;
  const s = (me.x * -dz + me.z * dx) > 0 ? -1 : 1;
  let x = -dz / d * s + dx / d * 0.5 - me.x / r * 0.6, z = dx / d * s + dz / d * 0.5 - me.z / r * 0.6;
  // inside an enemy domain or blast zone: run out of it
  for (const a of m.areas) {
    if (a.owner === me || (a.kind !== 'domain' && a.kind !== 'blast' && a.kind !== 'force')) continue;
    const ax = me.x - a.x, az = me.z - a.z, ad = Math.hypot(ax, az);
    if (ad < a.radius + 1) { x = ax / (ad || 1) - me.x / r * 0.3; z = az / (ad || 1) - me.z / r * 0.3; }
  }
  return { x, z };
}

// how dangerous the enemy's ready abilities are at this distance (the bot knows the set and cooldowns)
function threatOf(m, foe, d) {
  let t = 0;
  for (let slot = 0; slot < 4; slot++) {
    if (castBlock(m, foe, m.fighters[1 - foe.idx], slot)) continue;
    const ab = slotAbility(foe, slot);
    const reach = abilityReach(ab);
    if (d > reach + 2) continue;
    t += (ab.power.control * 0.25 + ab.power.damage / 60) * (slot === 3 ? 1.4 : 1);
  }
  return Math.min(1.2, t);
}

function abilityReach(ab) {
  const p = ab.params;
  switch (ab.effect) {
    case 'projectile': return (p.speed || 10) * (p.life || 1);
    case 'strike': return p.range || 2;
    case 'area': return p.at === 'target' ? 14 : p.radius;
    case 'domain': return p.radius;
    case 'timestop': return 7;
    case 'teleport': return p.range || 6;
    case 'rush': return p.distance;
    case 'command': return p.range;
    case 'pocket': return p.range;
    case 'force': return (p.offset || 0) + p.radius;
    default: return 4;
  }
}

// is something about to hit the bot right now?
function dangerNow(m, me, foe, seen, d) {
  let danger = 0;
  // an enemy punch winding up within reach
  if (seen.attack >= 0 && seen.attack < 0.08 && d < 2.2) danger = Math.max(danger, 0.5);
  // an enemy wind-up
  if (seen.cast) {
    const reach = abilityReach(seen.cast);
    if (d < reach + 1) danger = Math.max(danger, seen.cast.type === 'ultimate' ? 1 : 0.7);
  }
  // incoming projectiles
  for (const p of m.projectiles) {
    if (p.owner === me) continue;
    const rx = me.x - p.x, rz = me.z - p.z, dist = Math.hypot(rx, rz);
    if (dist > 6) continue;
    const closing = (p.vx * rx + p.vz * rz) / (dist || 1);
    if (closing > p.speed * 0.7) danger = Math.max(danger, 0.6 + p.damage / 40);
  }
  // standing in an enemy area
  for (const a of m.areas) {
    if (a.owner === me) continue;
    if ((a.kind === 'blast' || a.kind === 'domain' || a.kind === 'force') && Math.hypot(me.x - a.x, me.z - a.z) < a.radius + 0.8) danger = Math.max(danger, 0.9);
  }
  return danger;
}

// how useful one ability is right now
function abilityUtility(ab, c) {
  const { m, me, foe, d, foeR } = c;
  const p = ab.params, R = C.ARENA_RADIUS;
  const foeShield = hasFlag(foe, 'barrier') && !ab.tags.some(t => t === 'space' || t === 'soul' || t === 'rule');
  const foeGhost = (hasFlag(foe, 'intangible') && !ab.tags.includes('space')) || hasFlag(foe, 'erase');
  const offensive = !['buff', 'room', 'rewind', 'page'].includes(ab.effect);
  if (offensive && (foeShield || foeGhost)) return 0;
  const dmg = (ab.power.damage || 0) / 30;
  switch (ab.effect) {
    case 'projectile':
      if (hasFlag(foe, 'reflect')) return 0;
      return d > 2.5 && d < abilityReach(ab) * 0.85 ? 0.55 + dmg : 0;
    case 'strike':
      if (d > (p.range || 2) + 0.4) return 0;
      if (p.steal) return 1.1;
      return 0.65 + dmg + (p.pull ? 0.1 : 0) + (foeR > R - 3 && p.knockback > 6 ? 0.3 : 0);
    case 'area':
      if (p.at === 'target') return d < 14 ? 0.55 + dmg : 0;
      return d < p.radius ? 0.7 + dmg + (foeR > R - 3 && (p.knockback || 0) > 6 ? 0.4 : 0) : 0;
    case 'force': return d < (p.offset + p.radius * 0.7) ? 0.6 + dmg : 0;
    case 'buff': {
      const active = me.buffs.some(b => b.ab === ab);
      if (active) return 0;
      if (p.barrier || p.reflect || p.intangible || p.erase) return c.danger > 0 || (foe.aether >= 100 && d < 8) ? 0.95 + c.danger * 0.3 : 0;
      if (p.heal) return me.hp < 65 && d > 3.5 ? 0.75 + (65 - me.hp) / 100 : 0;
      if (p.rubber) return 0.9;
      if (p.autododgeEvery && !p.mods) return d < 5 ? 0.5 : 0;
      if (p.nextHit) return d < 3 ? 0.65 : 0;
      return d < 7 ? 0.6 + (ab.type === 'ultimate' ? 0.3 : 0) : 0;
    }
    case 'teleport':
      if (p.mode === 'behind' || p.mode === 'side') return d < (p.range || 99) && d > 3 ? (p.strike ? 1.1 : 0.45) : 0;
      return c.danger > 0.4 && d < 4 ? 0.8 : 0;
    case 'rush': return d > 1.5 && d < p.distance ? 0.65 + dmg + (foeR > R - 4 ? 0.2 : 0) : 0;
    case 'swap':
      if (c.myR > R - 3 && foeR < c.myR - 3) return 0.9;     // I am at the edge, the enemy is not: trade places
      return c.danger > 0.5 ? 0.5 : 0;
    case 'timestop': return d < 6 ? 1.05 : 0;
    case 'rewind': {
      const old = m.history.find(h => m.time - h.t <= p.seconds);
      return old && old.f[me.idx].hp - me.hp > 15 ? 0.95 : 0;
    }
    case 'summon': return d < 14 ? (ab.type === 'ultimate' ? 0.95 : 0.6) : 0;
    case 'command':
      if (d > p.range) return 0;
      if (p.eyeContact && foe.iframes > 0) return 0;
      return foeR > R - 5 ? 1.15 : 0.6;
    case 'illusion': return d < 8 ? 0.6 + (ab.type === 'ultimate' ? 0.3 : 0) : 0;
    case 'detonate': return 1.1;
    case 'domain': return d < p.radius * 0.8 ? (foe.dashCd > 0 ? 1.2 : 0.85) : 0;
    case 'room': return d < 7 && !m.areas.some(a => a.kind === 'room' && a.owner === me) ? 0.6 : 0;
    case 'pocket': return d < p.range ? 0.95 : 0;
    case 'page': return me.stolen ? abilityUtility(me.stolen, c) : 0;
    default: return 0;
  }
}

export { hasTag };
