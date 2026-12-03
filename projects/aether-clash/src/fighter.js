// Fighter simulation: movement, jump, dash, punch combo, Aether, Charge, casting, buffs, statuses.
// Pure game logic with no Three.js, so the same code runs headless in the balance test.
// What abilities actually do lives in abilities.js.
import { CONFIG as C } from './config.js';

const A = C.AETHER;

// what a controller (keyboard, touch or bot) gives a fighter each tick
// mx, mz: wanted move direction in world space, length 0..1
// jump, dash, punch: pressed this tick; charge: held; ability: slot 0..2, 3 = ultimate, -1 = none
export function emptyInput() {
  return { mx: 0, mz: 0, jump: false, dash: false, punch: false, charge: false, ability: -1 };
}

export function createFighter(idx, name, loadout) {
  const f = { idx, name, loadout, usedReturn: false };
  resetFighter(f, 0, 0);
  return f;
}

// called at the start of every round
export function resetFighter(f, x, z) {
  Object.assign(f, {
    x, y: 0, z, vx: 0, vy: 0, vz: 0, yaw: 0,
    hp: C.HP_MAX, grounded: true,
    hitstun: 0, dash: 0, dashCd: 0, iframes: 0,
    attack: null, combo: 0, comboTimer: 0,
    out: false, flash: 0, last: emptyInput(),
    aether: A.START, fullT: 0, overflow: false, charging: false,
    cds: [0, 0, 0, 0], cast: null, castLock: 0,
    buffs: [],
    st: { stun: 0, slow: 0, slowAmt: 0, silence: 0, reshaped: 0, rule: null, timedBomb: null, nullify: 0, bomb: false,
      forced: 0, forcedX: 0, forcedZ: 0, pocket: 0, hypno: 0 },
    passiveT: 0,             // timer of the passive's "every N s" effect
    passiveReady: true,
    nextHit: null,           // { mult, stun, plant, t }
    rush: null, multi: null,
    stolen: null, lostSlot: -1, commands: 0,
    stats: { dealt: 0, taken: 0, abilities: 0 },
  });
  if (f.loadout) {
    const ph = f.loadout.passive?.params || {};
    f.passiveT = ph.autododgeEvery || ph.deflectEvery || ph.reflectEvery || 0;
  }
}

// the active ability in a slot (Chrollo's empty page shows the stolen one)
export function slotAbility(f, slot) {
  if (!f.loadout) return null;
  if (slot === 3) return f.loadout.ultimate;
  if (slot === f.lostSlot) return null;
  const a = f.loadout.slots[slot];
  if (a && a.effect === 'page') return f.stolen || a;
  return a;
}

// everything that changes speed, damage and so on, combined
export function mods(f) {
  const pm = f.loadout?.passive?.params?.mods || {};
  const m = { speed: pm.speed || 1, damage: pm.damage || 1, armor: pm.armor || 0, reach: pm.reach || 1,
    attackSpeed: pm.attackSpeed || 1, kbResist: pm.kbResist || 0 };
  for (const b of f.buffs) {
    const x = b.mods; if (!x) continue;
    if (x.speed) m.speed *= x.speed;
    if (x.damage) m.damage *= x.damage;
    if (x.armor) m.armor += x.armor;
    if (x.reach) m.reach *= x.reach;
    if (x.attackSpeed) m.attackSpeed *= x.attackSpeed;
    if (x.kbResist) m.kbResist += x.kbResist;
  }
  if (f.st.slow > 0) m.speed *= 1 - f.st.slowAmt;
  if (f.st.reshaped > 0) m.speed *= 0.65;
  const low = f.loadout?.passive?.params?.lowHp;
  if (low && f.hp < C.HP_MAX * low.below) m.damage *= low.damage;
  return m;
}

export const hasFlag = (f, flag) => f.buffs.some(b => b.flags && b.flags[flag]);

export function canAct(f) {
  return f.hitstun <= 0 && f.dash <= 0 && !f.out && !f.cast && f.castLock <= 0 && !f.rush && !f.multi &&
    f.st.forced <= 0 && f.st.pocket <= 0;
}

// hooks filled in by abilities.js, so the two files do not import each other in a circle
export const hooks = { tryCast: null, finishCast: null, nullified: null, strikeTick: null, rushTick: null };

// one tick. Hits are not applied here but pushed to `hits`: the match applies both fighters' hits
// together, otherwise the fighter updated first would always win a simultaneous punch.
export function stepFighter(m, f, opp, input, dt, events, hits) {
  f.last = input;
  const st = f.st;
  if (st.pocket > 0) return;                  // inside another dimension: not on the ring at all

  f.hitstun = Math.max(0, f.hitstun - dt);
  f.dashCd = Math.max(0, f.dashCd - dt);
  f.iframes = Math.max(0, f.iframes - dt);
  f.flash = Math.max(0, f.flash - dt);
  f.castLock = Math.max(0, f.castLock - dt);
  for (let i = 0; i < 4; i++) f.cds[i] = Math.max(0, f.cds[i] - dt);
  for (const k of ['stun', 'slow', 'silence', 'reshaped', 'nullify', 'forced', 'hypno']) if (st[k] > 0) st[k] = Math.max(0, st[k] - dt);
  if (f.comboTimer > 0) { f.comboTimer -= dt; if (f.comboTimer <= 0) f.combo = 0; }
  if (f.nextHit && (f.nextHit.t -= dt) <= 0) f.nextHit = null;
  updateBuffs(f, dt, events);
  updateAether(f, dt);

  // passive "every N s" effects recharge
  const pp = f.loadout?.passive?.params || {};
  const every = pp.autododgeEvery || pp.deflectEvery || pp.reflectEvery;
  if (every && !f.passiveReady && (f.passiveT -= dt) <= 0) f.passiveReady = true;
  if (pp.hpRegen && f.hp > 0) f.hp = Math.min(C.HP_MAX, f.hp + pp.hpRegen * dt);

  // face the opponent (lock-on); a hypnotized fighter faces the false image
  const tgt = st.hypno > 0 && m.decoy && m.decoy.owner !== f ? m.decoy : opp;
  const dx = tgt.x - f.x, dz = tgt.z - f.z;
  if (Math.hypot(dx, dz) > 0.01 && f.hitstun <= 0 && !f.rush) f.yaw = Math.atan2(dx, dz);
  const fx = Math.sin(f.yaw), fz = Math.cos(f.yaw);
  const md = mods(f);

  f.charging = false;
  if (f.rush) {
    hooks.rushTick(m, f, opp, dt, hits, events);
  } else if (f.multi) {
    hooks.strikeTick(m, f, opp, dt, hits, events);
  } else if (f.cast) {
    // wind-up: stand still; a hit during it cancels the cast (see abilities.js)
    f.cast.t += dt;
    f.vx *= 0.8; f.vz *= 0.8;
    if (f.cast.t >= f.cast.windup) hooks.finishCast(m, f, opp, events);
  } else if (st.forced > 0) {
    // ordered to walk somewhere: no control
    f.vx = st.forcedX * C.MOVE_SPEED * 0.8;
    f.vz = st.forcedZ * C.MOVE_SPEED * 0.8;
  } else if (f.dash > 0) {
    f.dash -= dt;
  } else if (f.attack) {
    updateAttack(m, f, opp, input, dt * md.attackSpeed, fx, fz, hits, md);
  } else if (canAct(f)) {
    let mx = input.mx, mz = input.mz;
    const ml = Math.hypot(mx, mz);
    if (ml > 1) { mx /= ml; mz /= ml; }

    // Charge: hold C on the ground without moving
    if (input.charge && f.grounded && ml < C.CHARGE_MOVE_EPS && !hasFlag(f, 'noAttack')) {
      f.charging = true;
      f.aether = Math.min(A.MAX, f.aether + A.CHARGE * dt);
      mx = mz = 0;
    }

    const speed = C.MOVE_SPEED * md.speed;
    const accel = (f.grounded ? C.GROUND_ACCEL : C.AIR_ACCEL) * dt * Math.max(1, md.speed);
    f.vx += clamp(mx * speed - f.vx, -accel, accel);
    f.vz += clamp(mz * speed - f.vz, -accel, accel);

    if (!f.charging) {
      if (input.jump && f.grounded) { f.vy = C.JUMP_SPEED; f.grounded = false; }
      if (input.dash && f.dashCd <= 0 && !hooks.nullified(m, f, events)) {
        // dash where you steer; with no direction held, dash backwards (a dodge)
        let ddx = mx, ddz = mz;
        if (Math.hypot(ddx, ddz) < 0.2) { ddx = -fx; ddz = -fz; }
        const l = Math.hypot(ddx, ddz);
        const sp = C.DASH_SPEED * Math.sqrt(md.speed);
        f.vx = (ddx / l) * sp; f.vz = (ddz / l) * sp;
        if (f.vy < 0) f.vy = 0;
        f.dash = C.DASH_TIME;
        f.dashCd = C.DASH_COOLDOWN * (f.loadout?.passive?.params?.dashCd || 1);
        f.iframes = C.DASH_IFRAMES;
        events.push({ type: 'dash', who: f });
      }
      if (input.ability >= 0) hooks.tryCast(m, f, opp, input.ability, events);
      else if (input.punch && !hasFlag(f, 'noAttack') && !hooks.nullified(m, f, events)) startAttack(f);
    }
  }

  // friction on the ground when not actively moving
  if (f.grounded && f.dash <= 0 && !f.rush) {
    const moving = canAct(f) && !f.attack && !f.charging && Math.hypot(input.mx, input.mz) > 0.1;
    const fr = (f.hitstun > 0 ? C.HITSTUN_FRICTION : moving || st.forced > 0 ? 0 : C.FRICTION) * dt;
    const sp = Math.hypot(f.vx, f.vz);
    if (sp > 0) { const k = Math.max(0, sp - fr * C.MOVE_SPEED) / sp; f.vx *= k; f.vz *= k; }
  }

  // gravity and position
  if ((f.dash <= 0 && !f.rush) || !f.grounded) f.vy -= C.GRAVITY * dt;
  f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;

  const r = Math.hypot(f.x, f.z);
  const onRing = r <= C.ARENA_RADIUS;
  if (onRing && f.y <= 0 && f.y > -0.6 && f.vy <= 0) { f.y = 0; f.vy = 0; f.grounded = true; }
  else if (f.y > 0 || !onRing) f.grounded = false;

  // Toon World: the edge of the ring is rubber and throws you back
  if (!onRing && f.y < -0.8 && hasFlag(f, 'rubber')) {
    f.vy = 15; f.vx = -f.x / r * 9; f.vz = -f.z / r * 9;
    events.push({ type: 'bounce', who: f });
  }

  if (f.y < C.FALL_LIMIT && !f.out) { f.out = true; events.push({ type: 'ringout', who: f }); }
}

function updateBuffs(f, dt, events) {
  for (const b of f.buffs) {
    b.t -= dt;
    if (b.dodgeEvery && b.dodgeT > 0) b.dodgeT -= dt;
    if (b.heal) f.hp = Math.min(C.HP_MAX, f.hp + b.heal * dt);
    if (b.hpDrain) f.hp = Math.max(1, f.hp - b.hpDrain * dt);
    if (b.aetherDrain) {
      f.aether -= b.aetherDrain * dt;
      if (f.aether <= 0) { f.aether = 0; b.t = 0; }
    }
  }
  const before = f.buffs.length;
  f.buffs = f.buffs.filter(b => b.t > 0);
  if (f.buffs.length !== before) events.push({ type: 'buffEnd', who: f });
}

function updateAether(f, dt) {
  const regen = A.REGEN + (f.loadout?.passive?.params?.aetherRegen || 0);
  f.aether = Math.min(A.MAX, f.aether + regen * dt);
  if (f.aether >= A.MAX) { f.fullT += dt; f.overflow = f.fullT >= A.OVERFLOW_AFTER; }
  else { f.fullT = 0; f.overflow = false; }
}

export function gainAether(f, n) { f.aether = clamp(f.aether + n, 0, A.MAX); }

function startAttack(f) {
  f.attack = { i: f.combo, t: 0, hit: false, queued: false };
  f.combo = (f.combo + 1) % C.PUNCH.length;
  f.comboTimer = 0;
}

function updateAttack(m, f, opp, input, dt, fx, fz, hits, md) {
  const a = f.attack, p = C.PUNCH[a.i];
  a.t += dt;
  if (input.punch && a.t > p.startup) a.queued = true;

  if (a.t < p.startup && f.grounded) { f.vx = fx * p.lunge; f.vz = fz * p.lunge; }

  if (!a.hit && a.t >= p.startup && a.t <= p.startup + p.active) {
    const range = p.range * md.reach + (opp.st.reshaped > 0 ? 0.35 : 0);
    // a punch hits the enemy, or one of the enemy's summons if that is closer
    const target = punchTarget(m, f, opp, range, p.arc, fx, fz);
    if (target) {
      a.hit = true;
      const d = Math.hypot(target.x - f.x, target.z - f.z) || 1;
      hits.push({ from: f, who: target, punch: true, ...punchHit(f, p, md), nx: (target.x - f.x) / d, nz: (target.z - f.z) / d });
    }
  }

  const end = p.startup + p.active + p.recovery;
  if (a.queued && f.combo !== 0 && a.t >= p.startup + p.active + (a.hit ? 0 : p.recovery * 0.6)) { startAttack(f); return; }
  if (a.t >= end) { f.attack = null; f.comboTimer = f.combo === 0 ? 0 : C.COMBO_WINDOW; }
}

// damage and effects of a punch, with every bonus applied
function punchHit(f, p, md) {
  let dmg = p.damage * md.damage * (f.overflow ? 1 + A.OVERFLOW_BONUS : 1);
  let stun = 0, plant = false;
  if (f.nextHit) { dmg *= f.nextHit.mult || 1; stun = f.nextHit.stun || 0; plant = !!f.nextHit.plant; f.nextHit = null; }
  for (const b of f.buffs) if (b.punchStun) stun = Math.max(stun, b.punchStun);
  return { damage: dmg, knockback: p.knockback * (md.reach > 1 ? 1.4 : 1), lift: p.lift, hitstun: p.hitstun,
    hitstop: p.hitstop, shake: p.shake, stun, plant, tags: ['melee'], heavy: p.lift > 0 };
}

function punchTarget(m, f, opp, range, arc, fx, fz) {
  const ok = t => {
    const dx = t.x - f.x, dz = t.z - f.z, d = Math.hypot(dx, dz);
    if (d > range + C.RADIUS || Math.abs((t.y || 0) - f.y) > C.AIR_HIT_RANGE_Y) return false;
    const ang = d > 0.001 ? Math.acos(clamp((dx * fx + dz * fz) / d, -1, 1)) * 180 / Math.PI : 0;
    return ang <= arc ? d : false;
  };
  let best = null, bestD = 1e9;
  if (!opp.out && opp.st.pocket <= 0) { const d = ok(opp); if (d !== false) { best = opp; bestD = d; } }
  for (const s of m.summons) {
    if (s.owner === f || s.hp <= 0) continue;
    const d = ok(s); if (d !== false && d < bestD - 0.3) { best = s; bestD = d; }
  }
  for (const p of m.projectiles) {
    if (p.owner === f || !p.destroyable) continue;
    const d = ok(p); if (d !== false && d < bestD) { best = p; bestD = d; }
  }
  return best;
}

// two bodies cannot stand inside each other
export function separate(a, b) {
  if (a.st.pocket > 0 || b.st.pocket > 0 || hasFlag(a, 'intangible') || hasFlag(b, 'intangible')) return;
  const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = C.RADIUS * 2;
  if (d >= min || Math.abs(a.y - b.y) > C.HEIGHT * 0.8) return;
  const nx = d > 0.0001 ? dx / d : 1, nz = d > 0.0001 ? dz / d : 0, push = (min - d) / 2;
  a.x -= nx * push; a.z -= nz * push;
  b.x += nx * push; b.z += nz * push;
}

export function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
