// What abilities do. Every ability in the JSON has an "effect"; each effect is one function here.
// Tags decide how abilities meet each other (see dealDamage and the projectile update):
//   reflect  turns back attacks tagged "projectile"
//   barrier  (Infinity) stops everything except "space", "soul" and "rule"
//   intangible (phase) lets everything through except "space"
//   adaptation (the General) ignores a tag after the first hit of it
//   steal    takes any active ability of the enemy
//   time     fighters with a time ability move through half of a time stop
//   mind     fighters with a mind ability resist mind effects (half as long)
// Pure logic, no Three.js.
import { CONFIG as C } from './config.js';
import { hooks, slotAbility, mods, hasFlag, gainAether, clamp } from './fighter.js';

const A = C.AETHER;
const R = () => C.ARENA_RADIUS;

const hasTag = (f, tag) => {
  const l = f.loadout; if (!l) return false;
  return [...l.slots, l.ultimate, l.passive].some(a => a && a.tags.includes(tag));
};
const mindResist = f => (f.loadout?.passive?.params?.mindResist ? 0.5 : 1) * (hasTag(f, 'mind') ? 0.75 : 1);

export function abilityCost(f, ab) {
  if (ab.type === 'ultimate') return A.MAX;
  return ab.aetherCost * (f.loadout?.passive?.params?.costMult || 1);
}

// can this ability be used right now? Returns a reason when not (shown in the UI, used by the bot)
export function castBlock(m, f, opp, slot) {
  const ab = slotAbility(f, slot);
  if (!ab) return 'stolen';
  if (ab.effect === 'page') return 'empty';
  if (f.cds[slot] > 0) return 'cooldown';
  if (f.st.silence > 0) return 'silenced';
  if (hasFlag(f, 'noAttack')) return 'busy';
  if (f.aether + 1e-6 < abilityCost(f, ab)) return 'aether';
  const p = ab.params;
  if (ab.effect === 'swap' && p.requiresRoom && !roomOf(m, f)) return 'no room';
  if (ab.effect === 'command' && p.perRound && f.commands >= p.perRound) return 'used';
  if (p.steal && f.stolen) return 'used';
  if (ab.effect === 'detonate' && !(opp.st.bomb === f.idx) && !m.props.some(x => x.bomb === f.idx)) return 'no bomb';
  return null;
}

hooks.tryCast = function tryCast(m, f, opp, slot, events) {
  if (castBlock(m, f, opp, slot)) return false;
  const ab = slotAbility(f, slot);
  // Judgment Chain: using an ability under the rule is punished, and the ability is lost
  if (f.st.rule) {
    const r = f.st.rule; f.st.rule = null;
    events.push({ type: 'ruleBroken', who: f });
    m.hits.push({ from: m.fighters[r.by], who: f, damage: r.penalty, stun: r.stun, tags: ['rule'], nx: 0, nz: 0, unblockable: true });
    f.cds[slot] = ab.cooldown * 0.5;
    return false;
  }
  if (nullified(m, f, events)) return false;
  f.aether = ab.type === 'ultimate' ? 0 : f.aether - abilityCost(f, ab);
  f.cds[slot] = ab.cooldown;
  f.stats.abilities++;
  f.attack = null;
  events.push({ type: 'cast', who: f, ab, slot });
  if (ab.windup > 0) {
    f.cast = { slot, ab, t: 0, windup: ab.windup };
    events.push({ type: 'windup', who: f, ab });
  } else {
    execute(m, f, opp, ab, events);
    f.castLock = Math.max(f.castLock, C.CAST_LOCK);
  }
  return true;
};

hooks.finishCast = function (m, f, opp, events) {
  const ab = f.cast.ab;
  f.cast = null;
  execute(m, f, opp, ab, events);
  f.castLock = C.CAST_LOCK;
};

// Zero Return: the next action is cancelled
export function nullified(m, f, events) {
  if (f.st.nullify <= 0) return false;
  f.st.nullify = 0;
  f.aether = Math.max(0, f.aether - 30);
  f.hitstun = Math.max(f.hitstun, 0.8);
  f.st.stun = 0.8;
  events.push({ type: 'nullified', who: f });
  return true;
}
hooks.nullified = nullified;

function execute(m, f, opp, ab, events) {
  const fn = EFFECTS[ab.effect];
  if (fn) fn(m, f, opp, ab, ab.params, events);
  events.push({ type: 'effect', who: f, ab });
}

const dirTo = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1; return { x: dx / d, z: dz / d, d }; };
const clampToRing = (o, margin = 0.6) => {
  const r = Math.hypot(o.x, o.z), max = R() - margin;
  if (r > max) { o.x *= max / r; o.z *= max / r; }
};
function roomOf(m, f) { return m.areas.find(a => a.kind === 'room' && a.owner === f); }
const inRadius = (o, x, z, r) => Math.hypot(o.x - x, o.z - z) <= r;

// one strike in front of the fighter (also used by teleports and multi-hit rushes)
function strikeCheck(m, f, opp, p, tags, events, extra = {}) {
  const md = mods(f);
  const range = p.range * (p.range < 4 ? md.reach : 1);
  const fx = Math.sin(f.yaw), fz = Math.cos(f.yaw);
  events.push({ type: 'strike', who: f, range, arc: p.arc, color: p.color });
  const targets = [opp, ...m.summons.filter(s => s.owner !== f && s.hp > 0)];
  for (const t of targets) {
    if (t === opp && (opp.out || opp.st.pocket > 0)) continue;
    const dx = t.x - f.x, dz = t.z - f.z, d = Math.hypot(dx, dz);
    if (d > range + C.RADIUS + (t.st?.reshaped > 0 ? 0.35 : 0) || Math.abs((t.y || 0) - f.y) > 1.6) continue;
    const ang = d > 0.001 ? Math.acos(clamp((dx * fx + dz * fz) / d, -1, 1)) * 180 / Math.PI : 0;
    if (ang > (p.arc || 60)) continue;
    let damage = (p.damage || 0) * md.damage;
    if (p.bonusVsHp && t.hp) damage += t.hp * p.bonusVsHp;
    if (f.nextHit?.mult && t === opp) { damage *= f.nextHit.mult; f.nextHit = null; }
    m.hits.push({ from: f, who: t, damage, knockback: extra.knockback ?? p.knockback ?? 3, lift: p.lift || 0, stun: p.stun || 0,
      pull: p.pull || 0, apply: p.apply, steal: p.steal, tags, nx: dx / (d || 1), nz: dz / (d || 1),
      hitstop: damage >= 15 ? 0.12 : 0.07, shake: damage >= 15 ? 0.25 : 0.1, heavy: (p.lift || 0) > 0 || damage >= 15 });
    if (t === opp) break;   // hitting the fighter ends the check (summons in front block it otherwise)
  }
}

const EFFECTS = {
  projectile(m, f, opp, ab, p) {
    const base = Math.atan2(opp.x - f.x, opp.z - f.z);
    const n = p.count || 1;
    for (let i = 0; i < n; i++) {
      const a = base + (n > 1 ? (i / (n - 1) - 0.5) * (p.spread || 0) * Math.PI / 180 : 0);
      spawnProjectile(m, f, f.x + Math.sin(a) * 0.6, f.z + Math.cos(a) * 0.6, a, p, ab);
    }
  },

  strike(m, f, opp, ab, p, events) {
    if (p.hits > 1) { f.multi = { ab, left: p.hits, t: 0 }; return; }
    strikeCheck(m, f, opp, p, ab.tags, events);
  },

  area(m, f, opp, ab, p, events) {
    const at = p.at === 'target' ? { x: opp.x, z: opp.z } : { x: f.x, z: f.z };
    const a = { kind: 'blast', owner: f, ab, x: at.x, z: at.z, radius: p.radius, t: p.delay || 0, p, tags: ab.tags, color: p.color };
    if (!p.delay) areaHit(m, a, events); else m.areas.push(a);
  },

  force(m, f, opp, ab, p) {
    const fx = Math.sin(f.yaw), fz = Math.cos(f.yaw);
    m.areas.push({ kind: 'force', owner: f, ab, x: f.x + fx * p.offset, z: f.z + fz * p.offset, radius: p.radius, t: ab.duration,
      strength: p.strength, damage: p.damage, done: false, tags: ab.tags, color: p.color });
  },

  buff(m, f, opp, ab, p, events) {
    const flags = {};
    for (const k of ['barrier', 'reflect', 'intangible', 'noAttack', 'rubber', 'erase']) if (p[k]) flags[k] = true;
    if (p.erase) { flags.intangible = true; flags.noAttack = true; }
    f.buffs.push({ ab, t: ab.duration, mods: p.mods, flags, heal: p.heal ? p.heal / ab.duration : 0,
      hpDrain: p.hpDrain || 0, aetherDrain: p.aetherDrain || 0, punchStun: p.punchStun || 0,
      dodgeEvery: p.autododgeEvery || 0, dodgeT: 0 });
    if (p.hpCost) f.hp = Math.max(1, f.hp - p.hpCost);
    if (p.nextHit) f.nextHit = { ...p.nextHit, t: (p.erase ? ab.duration : 0) + p.nextHit.window };
    if (p.resetCooldowns) for (let i = 0; i < 3; i++) f.cds[i] = 0;
    if (p.primeProps) for (const x of m.props) if (x.alive && inRadius(x, f.x, f.z, p.primeProps)) { x.bomb = f.idx; events.push({ type: 'prime', prop: x }); }
  },

  teleport(m, f, opp, ab, p, events) {
    const from = { x: f.x, z: f.z };
    const d = dirTo(f, opp);
    if (p.mode === 'behind' || p.mode === 'side') {
      if (d.d > (p.range || 99) || opp.out) { events.push({ type: 'fizzle', who: f, ab }); return; }
      const oy = p.mode === 'behind' ? opp.yaw + Math.PI : opp.yaw + Math.PI / 2 * (m.rng() < 0.5 ? 1 : -1);
      f.x = opp.x + Math.sin(oy) * p.distance; f.z = opp.z + Math.cos(oy) * p.distance;
    } else if (p.mode === 'back') {
      f.x -= d.x * p.distance; f.z -= d.z * p.distance;
    } else {
      // "input": where the fighter steers, forward if nothing is held
      let ix = f.last.mx, iz = f.last.mz;
      if (Math.hypot(ix, iz) < 0.2) { ix = d.x; iz = d.z; }
      const l = Math.hypot(ix, iz);
      f.x += ix / l * p.distance; f.z += iz / l * p.distance;
    }
    clampToRing(f, 1);
    f.y = Math.max(0, f.y); f.vx = f.vz = 0;
    f.iframes = Math.max(f.iframes, p.iframes || 0.15);
    f.yaw = Math.atan2(opp.x - f.x, opp.z - f.z);
    events.push({ type: 'teleport', who: f, from, ab });
    if (p.strike) strikeCheck(m, f, opp, p.strike, ab.tags, events);
  },

  rush(m, f, opp, ab, p) {
    const d = dirTo(f, opp);
    f.rush = { ab, p, t: p.distance / p.speed, dx: d.x, dz: d.z, hit: false };
    f.iframes = Math.max(f.iframes, 0.1);
    if (p.hpCost) f.hp = Math.max(1, f.hp - p.hpCost);
  },

  swap(m, f, opp, ab, p, events) {
    let other = opp;
    const room = roomOf(m, f);
    if (p.requiresRoom && room && !inRadius(opp, room.x, room.z, room.radius)) {
      // the enemy is outside the room: swap with the nearest crystal instead
      other = m.props.filter(x => x.alive).sort((a, b) => Math.hypot(a.x - f.x, a.z - f.z) - Math.hypot(b.x - f.x, b.z - f.z))[0];
      if (!other) return;
    }
    const fx = f.x, fz = f.z;
    f.x = other.x; f.z = other.z; other.x = fx; other.z = fz;
    f.vx = f.vz = 0;
    if (other === opp) { opp.vx = opp.vz = 0; opp.hitstun = Math.max(opp.hitstun, p.stun || 0); opp.attack = null; }
    events.push({ type: 'swap', who: f, other, ab });
  },

  timestop(m, f, opp, ab, p, events) {
    m.timeStop = { by: f, t: ab.duration, victimT: ab.duration * (hasTag(opp, 'time') ? 0.5 : 1) };
    opp.attack = null; opp.cast = null;
    // a ring of knives around the enemy that waits for time to start again
    for (let i = 0; i < (p.knives || 0); i++) {
      const a = i / p.knives * Math.PI * 2 + 0.2;
      const x = opp.x + Math.sin(a) * 3.2, z = opp.z + Math.cos(a) * 3.2;
      const pr = spawnProjectile(m, f, x, z, a + Math.PI, { damage: p.knifeDamage, speed: 18, radius: 0.3, knockback: 1, life: 1.2, shape: 'knife', color: '#ffd84a' }, ab);
      pr.y = opp.y + 1.1;
    }
    events.push({ type: 'timestop', who: f, ab });
  },

  rewind(m, f, opp, ab, p, events) {
    const snap = snapshotAgo(m, p.seconds);
    if (snap) {
      const s = snap.f[f.idx];
      Object.assign(f, { x: s.x, y: Math.max(0, s.y), z: s.z, hp: Math.max(f.hp, s.hp), vx: 0, vy: 0, vz: 0 });
      f.out = false; clampToRing(f);
    }
    if (opp.st.bomb === f.idx) {
      m.hits.push({ from: f, who: opp, damage: p.bombDamage, knockback: 8, lift: 4, tags: ['rule'], nx: dirTo(f, opp).x, nz: dirTo(f, opp).z, unblockable: true, heavy: true, hitstop: 0.12, shake: 0.3 });
    }
    events.push({ type: 'rewind', who: f, ab });
  },

  summon(m, f, opp, ab, p, events) {
    const d = dirTo(f, opp);
    for (let i = 0; i < (p.count || 1); i++) {
      let x = f.x + d.x * 1.6 + (i - (p.count - 1) / 2) * 1.2 * d.z, z = f.z + d.z * 1.6 - (i - (p.count - 1) / 2) * 1.2 * d.x;
      if (p.kind === 'frog') {
        // a crystal on the ring comes alive, if one is close
        const prop = m.props.find(q => q.alive && Math.hypot(q.x - f.x, q.z - f.z) < 5);
        if (prop) { x = prop.x; z = prop.z; prop.alive = false; events.push({ type: 'propLife', prop }); }
      }
      const s = { isSummon: true, owner: f, kind: p.kind, ab, x, y: 0, z, vx: 0, vz: 0, hp: p.hp, maxHp: p.hp, damage: p.damage, speed: p.speed,
        range: p.range || 1.2, attackEvery: p.attackEvery || 1, at: 0.5, reflect: p.reflect || 0, adapt: p.adapt ? [] : null,
        t: ab.duration, yaw: 0, color: p.color, flash: 0, id: m.nextId++ };
      clampToRing(s, 1);
      m.summons.push(s);
    }
    events.push({ type: 'summon', who: f, ab });
  },

  command(m, f, opp, ab, p, events) {
    const d = dirTo(f, opp);
    // eye contact: the enemy must be looking roughly at the caster and not mid-dash
    const look = Math.sin(opp.yaw) * -d.x + Math.cos(opp.yaw) * -d.z;
    const sees = !p.eyeContact || (look > Math.cos(70 * Math.PI / 180) && opp.iframes <= 0);
    f.commands++;
    if (d.d > p.range || !sees || opp.out || hasFlag(opp, 'intangible')) { events.push({ type: 'commandFail', who: f }); return; }
    const k = mindResist(opp);
    const r = Math.hypot(opp.x, opp.z);
    if (p.forced && r > R() - 5) {
      opp.st.forced = p.forced * k;
      opp.st.forcedX = opp.x / r; opp.st.forcedZ = opp.z / r;
      opp.attack = null; opp.cast = null;
      events.push({ type: 'command', who: f, word: 'GO TO THE EDGE' });
    } else {
      opp.hitstun = Math.max(opp.hitstun, p.stun * k); opp.st.stun = p.stun * k;
      opp.attack = null; opp.cast = null;
      events.push({ type: 'command', who: f, word: p.eyeContact ? 'STOP' : 'KNEEL' });
    }
    if (p.aetherDrain) gainAether(opp, -p.aetherDrain);
  },

  illusion(m, f, opp, ab, p, events) {
    const side = m.rng() < 0.5 ? 1 : -1, d = dirTo(f, opp);
    m.decoy = { owner: f, x: f.x + d.z * 2.5 * side, y: 0, z: f.z - d.x * 2.5 * side, t: ab.duration, yaw: f.yaw, ab };
    opp.st.hypno = ab.duration * mindResist(opp);
    f.buffs.push({ ab, t: ab.duration, mods: p.mods, flags: { hidden: true } });
    f.nextHit = { mult: p.firstHitMult, t: ab.duration };
    f.iframes = Math.max(f.iframes, 0.2);
    events.push({ type: 'illusion', who: f, ab });
  },

  detonate(m, f, opp, ab, p, events) {
    if (opp.st.bomb === f.idx) {
      opp.st.bomb = false;
      const d = dirTo(f, opp);
      m.hits.push({ from: f, who: opp, damage: p.damage * mods(f).damage, knockback: p.knockback, lift: p.lift, tags: ab.tags, nx: d.x, nz: d.z, heavy: true, hitstop: 0.12, shake: 0.35 });
      events.push({ type: 'explode', x: opp.x, y: opp.y + 1, z: opp.z, r: 2 });
    }
    for (const x of m.props) {
      if (x.bomb !== f.idx) continue;
      x.bomb = null;
      events.push({ type: 'explode', x: x.x, y: 0.6, z: x.z, r: p.radius });
      if (inRadius(opp, x.x, x.z, p.radius)) {
        const d = dirTo(x, opp);
        m.hits.push({ from: f, who: opp, damage: p.damage * 0.8, knockback: p.knockback, lift: p.lift, tags: ab.tags, nx: d.x, nz: d.z, heavy: true, hitstop: 0.1, shake: 0.3 });
      }
    }
  },

  domain(m, f, opp, ab, p, events) {
    const a = { kind: 'domain', owner: f, ab, x: f.x, z: f.z, radius: p.radius, t: ab.duration, p, tick: 0, tags: ab.tags, color: p.color };
    m.areas.push(a);
    events.push({ type: 'domain', who: f, ab });
    // sure hit: whoever is inside when the dome closes is caught
    if (inRadius(opp, a.x, a.z, p.radius) && !opp.out) {
      const d = dirTo(f, opp);
      m.hits.push({ from: f, who: opp, damage: (p.damage || 0) * mods(f).damage, stun: p.stun || 0, apply: p.apply, tags: ab.tags,
        knockback: 0, nx: d.x, nz: d.z, sureHit: true, heavy: true, hitstop: 0.15, shake: 0.4 });
    }
  },

  room(m, f, opp, ab, p, events) {
    m.areas = m.areas.filter(a => !(a.kind === 'room' && a.owner === f));
    m.areas.push({ kind: 'room', owner: f, ab, x: f.x, z: f.z, radius: p.radius, t: ab.duration, tags: ab.tags, color: p.color });
    events.push({ type: 'room', who: f, ab });
  },

  pocket(m, f, opp, ab, p, events) {
    if (Math.hypot(opp.x - f.x, opp.z - f.z) > p.range || opp.out || hasFlag(opp, 'intangible') && !ab.tags.includes('space')) {
      events.push({ type: 'fizzle', who: f, ab }); return;
    }
    opp.st.pocket = ab.duration; opp.pocketBy = f; opp.pocketDmg = p.damage;
    opp.attack = null; opp.cast = null; opp.vx = opp.vy = opp.vz = 0;
    events.push({ type: 'pocket', who: f, victim: opp });
  },

  page() {},
};

function spawnProjectile(m, f, x, z, angle, p, ab) {
  const pr = { isProjectile: true, owner: f, ab, x, y: f.y + C.PROJECTILE_HEIGHT, z, vx: Math.sin(angle) * p.speed, vz: Math.cos(angle) * p.speed,
    speed: p.speed, radius: p.radius, damage: p.damage * mods(f).damage, knockback: p.knockback || 2, lift: p.lift || 0, stun: p.stun || 0,
    homing: p.homing || 0, life: p.life || 1.5, apply: p.apply, destroyable: !!p.destroyable, shape: p.shape || 'orb',
    color: p.color || '#ffffff', tags: ab.tags, hang: !!(m.timeStop && m.timeStop.by === f), id: m.nextId++ };
  m.projectiles.push(pr);
  return pr;
}

// multi-hit strikes (barrages) run over several ticks
hooks.strikeTick = function (m, f, opp, dt, hits, events) {
  const mu = f.multi, p = mu.ab.params;
  mu.t -= dt;
  f.vx *= 0.7; f.vz *= 0.7;
  if (mu.t > 0) return;
  mu.left--;
  mu.t = p.interval;
  strikeCheck(m, f, opp, p, mu.ab.tags, events, { knockback: mu.left === 0 ? p.lastKnockback : p.knockback });
  if (mu.left <= 0) f.multi = null;
};

hooks.rushTick = function (m, f, opp, dt, hits, events) {
  const r = f.rush, p = r.p;
  r.t -= dt;
  f.vx = r.dx * p.speed; f.vz = r.dz * p.speed;
  if (!r.hit && !opp.out && opp.st.pocket <= 0 && Math.hypot(opp.x - f.x, opp.z - f.z) < 1.3 && Math.abs(opp.y - f.y) < 1.5) {
    r.hit = true;
    m.hits.push({ from: f, who: opp, damage: p.damage * mods(f).damage, knockback: p.knockback, lift: p.lift || 0, stun: p.stun || 0,
      tags: r.ab.tags, nx: r.dx, nz: r.dz, ignoreBarrier: r.ab.tags.includes('space'), heavy: p.damage >= 15, hitstop: p.damage >= 15 ? 0.14 : 0.08, shake: p.damage >= 15 ? 0.35 : 0.15 });
  }
  if (r.t <= 0) {
    f.rush = null;
    f.vx *= 0.25; f.vz *= 0.25;
    if (p.selfSlow) { f.st.slow = p.selfSlow; f.st.slowAmt = 0.4; }
  }
};

// ---------- the world: projectiles, areas, summons, time stop, statuses ----------

export function updateWorld(m, dt, events) {
  const ts = m.timeStop;
  if (ts) {
    ts.t -= dt; ts.victimT -= dt;
    if (ts.t <= 0) { m.timeStop = null; for (const p of m.projectiles) p.hang = false; events.push({ type: 'timeResume' }); }
  }
  const frozen = o => ts && ts.victimT > 0 && o !== ts.by && (o.owner ? o.owner !== ts.by : true);

  // projectiles
  for (const p of m.projectiles) {
    if (p.hang || frozen(p)) continue;
    const enemy = m.fighters[1 - p.owner.idx];
    if (p.homing && !enemy.out) {
      const want = Math.atan2(enemy.x - p.x, enemy.z - p.z), cur = Math.atan2(p.vx, p.vz);
      let d = want - cur; d = Math.atan2(Math.sin(d), Math.cos(d));
      const a = cur + clamp(d, -p.homing * dt, p.homing * dt);
      p.vx = Math.sin(a) * p.speed; p.vz = Math.cos(a) * p.speed;
    }
    p.x += p.vx * dt; p.z += p.vz * dt; p.life -= dt;
    if (p.life <= 0 || Math.hypot(p.x, p.z) > R() + 10) { p.dead = true; continue; }
    // hit an enemy summon
    for (const s of m.summons) {
      if (s.owner === p.owner || s.hp <= 0 || Math.hypot(s.x - p.x, s.z - p.z) > p.radius + 0.6) continue;
      m.hits.push({ from: p.owner, who: s, damage: p.damage, knockback: p.knockback, tags: p.tags, nx: p.vx / p.speed, nz: p.vz / p.speed });
      p.dead = true; break;
    }
    if (p.dead || enemy.out || enemy.st.pocket > 0) continue;
    if (Math.hypot(enemy.x - p.x, enemy.z - p.z) > p.radius + C.RADIUS || Math.abs(enemy.y + 1 - p.y) > 1.3) continue;
    if (p.tags.includes('projectile') && reflects(enemy)) {
      // turned back: it now belongs to the fighter who reflected it
      p.owner = enemy; p.vx = -p.vx; p.vz = -p.vz; p.life = Math.max(p.life, 1); p.homing = 0;
      events.push({ type: 'reflect', who: enemy, x: p.x, z: p.z });
      continue;
    }
    if (enemy.loadout?.passive?.params?.deflectEvery && enemy.passiveReady) {
      enemy.passiveReady = false; enemy.passiveT = enemy.loadout.passive.params.deflectEvery;
      p.dead = true; events.push({ type: 'deflect', who: enemy, x: p.x, z: p.z });
      continue;
    }
    p.dead = true;
    m.hits.push({ from: p.owner, who: enemy, damage: p.damage, knockback: p.knockback, lift: p.lift, stun: p.stun, apply: p.apply,
      tags: p.tags, nx: p.vx / p.speed, nz: p.vz / p.speed, heavy: p.damage >= 14, hitstop: p.damage >= 14 ? 0.1 : 0.05, shake: p.damage >= 14 ? 0.25 : 0.08 });
    events.push({ type: 'impact', x: p.x, y: p.y, z: p.z, color: p.color });
  }
  m.projectiles = m.projectiles.filter(p => !p.dead);

  // areas: delayed blasts, pulling orbs, domains, rooms
  for (const a of m.areas) {
    if (frozen(a)) continue;
    const enemy = m.fighters[1 - a.owner.idx];
    a.t -= dt;
    if (a.kind === 'blast' && a.t <= 0) { areaHit(m, a, events); a.dead = true; continue; }
    if (a.kind === 'force' && !enemy.out && enemy.st.pocket <= 0 && !hasFlag(enemy, 'intangible')) {
      const dx = a.x - enemy.x, dz = a.z - enemy.z, d = Math.hypot(dx, dz);
      if (d < a.radius && d > 0.3) {
        const k = (1 - d / a.radius) * -a.strength;
        enemy.vx += dx / d * k * dt * 6; enemy.vz += dz / d * k * dt * 6;
      }
      if (!a.done && d < 1.2) {
        a.done = true;
        m.hits.push({ from: a.owner, who: enemy, damage: a.damage * mods(a.owner).damage, knockback: 0, stun: 0.4, tags: a.tags, nx: 0, nz: 0, hitstop: 0.08, shake: 0.2 });
      }
    }
    if (a.kind === 'domain' && a.p.tickDamage) {
      a.tick -= dt;
      if (a.tick <= 0) {
        a.tick = a.p.interval;
        if (inRadius(enemy, a.x, a.z, a.radius) && !enemy.out && enemy.st.pocket <= 0) {
          const d = dirTo(a, enemy);
          m.hits.push({ from: a.owner, who: enemy, damage: a.p.tickDamage * mods(a.owner).damage, knockback: 1.2, tags: a.tags, nx: d.x, nz: d.z, hitstop: 0.02, shake: 0.06, sureHit: true });
          events.push({ type: 'slash', x: enemy.x, y: enemy.y + 1, z: enemy.z });
        }
      }
    }
    if (a.t <= 0) a.dead = true;
  }
  m.areas = m.areas.filter(a => !a.dead);

  // summons
  for (const s of m.summons) {
    if (frozen(s)) continue;
    s.t -= dt; s.flash = Math.max(0, s.flash - dt);
    const enemy = m.fighters[1 - s.owner.idx];
    if (s.t <= 0 || s.hp <= 0) { s.dead = true; events.push({ type: 'summonGone', s }); continue; }
    // knocked summons slide; off the ring they are gone
    s.x += s.vx * dt; s.z += s.vz * dt; s.vx *= 0.9; s.vz *= 0.9;
    if (Math.hypot(s.x, s.z) > R()) { s.hp = 0; continue; }
    const d = dirTo(s, enemy);
    if (s.reflect) { s.yaw = Math.atan2(d.x, d.z); continue; }   // the frog only stands guard
    s.yaw = Math.atan2(d.x, d.z);
    if (enemy.out || enemy.st.pocket > 0) continue;
    if (d.d > s.range) { s.x += d.x * s.speed * dt; s.z += d.z * s.speed * dt; }
    s.at -= dt;
    if (s.at <= 0 && d.d <= s.range + C.RADIUS) {
      s.at = s.attackEvery;
      m.hits.push({ from: s.owner, who: enemy, damage: s.damage * mods(s.owner).damage, knockback: s.kind === 'general' ? 6 : 2.5, lift: s.kind === 'general' ? 3 : 0,
        tags: ['summon', 'melee'], nx: d.x, nz: d.z, hitstop: 0.05, shake: 0.1, bySummon: true });
      events.push({ type: 'summonAttack', s });
    }
  }
  m.summons = m.summons.filter(s => !s.dead);

  // decoy of the hypnosis
  if (m.decoy) {
    const dc = m.decoy;
    dc.t -= dt;
    const enemy = m.fighters[1 - dc.owner.idx];
    dc.yaw = Math.atan2(enemy.x - dc.x, enemy.z - dc.z);
    if (dc.t <= 0 || enemy.st.hypno <= 0) { m.decoy = null; enemy.st.hypno = 0; }
  }

  // statuses that act over time
  for (const f of m.fighters) {
    const opp = m.fighters[1 - f.idx];
    const tb = f.st.timedBomb;
    if (tb && !frozen(f)) {
      tb.t -= dt;
      if (tb.t <= 0) {
        f.st.timedBomb = null;
        m.hits.push({ from: opp, who: f, damage: tb.damage, knockback: 6, lift: 4, tags: ['rule'], nx: 0, nz: 0, unblockable: true, heavy: true, hitstop: 0.12, shake: 0.4 });
        events.push({ type: 'explode', x: f.x, y: f.y + 1, z: f.z, r: 2 });
      }
    }
    if (f.st.pocket > 0) {
      f.st.pocket -= dt;
      if (f.st.pocket <= 0) {
        // dropped back near the edge, far from the one who sent you away
        f.st.pocket = 0;
        const by = f.pocketBy || opp, a = Math.atan2(-by.x, -by.z) + (m.rng() - 0.5);
        f.x = Math.sin(a) * (R() - 1.2); f.z = Math.cos(a) * (R() - 1.2); f.y = 2; f.vy = 0;
        m.hits.push({ from: by, who: f, damage: f.pocketDmg || 10, knockback: 3, tags: ['space'], nx: -Math.sin(a), nz: -Math.cos(a), unblockable: true, heavy: true, hitstop: 0.1, shake: 0.3 });
        events.push({ type: 'pocketOut', who: f });
      }
    }
  }
}

function reflects(f) {
  if (hasFlag(f, 'reflect')) return true;
  const pe = f.loadout?.passive?.params?.reflectEvery;
  if (pe && f.passiveReady) { f.passiveReady = false; f.passiveT = pe; return true; }
  return false;
}

function areaHit(m, a, events) {
  const enemy = m.fighters[1 - a.owner.idx], p = a.p;
  events.push({ type: 'blast', x: a.x, z: a.z, r: a.radius, color: a.color, ab: a.ab });
  const targets = [enemy, ...m.summons.filter(s => s.owner !== a.owner)];
  for (const t of targets) {
    if (t === enemy && (enemy.out || enemy.st.pocket > 0)) continue;
    if (!inRadius(t, a.x, a.z, a.radius + C.RADIUS) || (t.y || 0) > 2.5) continue;
    const d = dirTo(a, t);
    m.hits.push({ from: a.owner, who: t, damage: (p.damage || 0) * mods(a.owner).damage, knockback: p.knockback ?? 3, lift: p.lift || 0, stun: p.stun || 0,
      apply: p.apply, tags: a.tags, nx: d.d > 0.2 ? d.x : Math.sin(t.yaw || 0), nz: d.d > 0.2 ? d.z : Math.cos(t.yaw || 0),
      heavy: (p.damage || 0) >= 15, hitstop: 0.09, shake: 0.2 });
  }
}

// ---------- damage ----------

// h: { from, who, damage, knockback, lift, stun, pull, tags, nx, nz, apply, steal, plant, punch, unblockable, ... }
export function dealDamage(m, h, events) {
  const att = h.from, vic = h.who;
  if (vic.isSummon) return summonDamage(m, h, events);
  if (vic.isProjectile) { vic.dead = true; events.push({ type: 'impact', x: vic.x, y: vic.y, z: vic.z, color: vic.color }); return; }
  if (vic.out || vic.st.pocket > 0) return;
  const tags = h.tags || [];
  const pierce = tags.includes('space') || tags.includes('soul') || tags.includes('rule');

  if (!h.unblockable && !h.sureHit) {
    if (hasFlag(vic, 'erase')) { events.push({ type: 'miss', who: vic }); return; }
    if (hasFlag(vic, 'intangible') && !tags.includes('space')) { events.push({ type: 'phase', who: vic }); return; }
    if (vic.iframes > 0) { events.push({ type: 'dodge', who: vic }); return; }
    if (hasFlag(vic, 'barrier') && !pierce && !h.ignoreBarrier) {
      events.push({ type: 'blocked', who: vic });
      if (h.punch) { att.vx = -h.nx * 4; att.vz = -h.nz * 4; }
      return;
    }
    if (hasFlag(vic, 'reflect') && (h.punch || tags.includes('melee')) && !pierce && !tags.includes('mind') && !h.bySummon) {
      // melee into a reflect field: the attacker is thrown back and takes part of the hit
      events.push({ type: 'reflect', who: vic, x: vic.x, z: vic.z });
      att.vx = -h.nx * 9; att.vz = -h.nz * 9; att.vy = 4; att.grounded = false; att.hitstun = Math.max(att.hitstun, 0.4);
      att.hp = Math.max(0, att.hp - h.damage * 0.3);
      return;
    }
    if (autododge(vic, att, events)) return;
    const pc = vic.loadout?.passive?.params?.phaseChance;
    if (pc && m.rng() < pc) { events.push({ type: 'phase', who: vic }); return; }
  }

  // how much it hurts
  const vm = mods(vic);
  let dmg = (h.damage || 0) * C.DAMAGE_SCALE;
  let armor = vm.armor;
  const av = vic.loadout?.passive?.params?.armorVs;
  if (av) for (const t of tags) if (av[t]) armor += av[t];
  dmg *= Math.max(0.2, 1 - armor);
  if (vic.st.reshaped > 0) dmg *= 1.15;
  if (vic.charging) dmg *= A.CHARGE_DAMAGE_TAKEN;
  dmg = Math.round(dmg * 10) / 10;

  vic.hp = Math.max(0, vic.hp - dmg);
  vic.flash = 0.12;
  if (dmg > 0) {
    att.stats.dealt += dmg; vic.stats.taken += dmg;
    gainAether(att, A.ON_HIT + (att.loadout?.passive?.params?.aetherOnHit || 0));
    gainAether(vic, A.ON_HURT);
    const ls = att.loadout?.passive?.params?.lifesteal;
    if (ls && h.punch) att.hp = Math.min(C.HP_MAX, att.hp + dmg * ls);
  }

  // knockback, pull and stun
  const kb = (h.knockback || 0) * (1 - vm.kbResist);
  vic.vx = h.nx * kb - h.nx * (h.pull || 0);
  vic.vz = h.nz * kb - h.nz * (h.pull || 0);
  if (h.lift) { vic.vy = h.lift * (1 - vm.kbResist * 0.5); vic.grounded = false; }
  const stun = Math.max(h.hitstun || (dmg > 0 ? 0.3 : 0), h.stun || 0);
  vic.hitstun = Math.max(vic.hitstun, stun);
  if (h.stun) vic.st.stun = h.stun;
  if (vic.cast) { events.push({ type: 'interrupted', who: vic, ab: vic.cast.ab }); vic.cast = null; }
  vic.attack = null; vic.dash = 0; vic.combo = 0; vic.rush = null; vic.multi = null; vic.charging = false;

  // statuses carried by the hit
  const ap = h.apply;
  if (ap) {
    const k = tags.includes('mind') ? mindResist(vic) : 1;
    if (ap.slow) { vic.st.slow = ap.slow.t * k; vic.st.slowAmt = ap.slow.amt; }
    if (ap.silence) vic.st.silence = ap.silence * k;
    if (ap.reshaped) vic.st.reshaped = ap.reshaped;
    if (ap.rule) vic.st.rule = { ...ap.rule, by: att.idx };
    if (ap.timedBomb) vic.st.timedBomb = { ...ap.timedBomb, by: att.idx, dealt: 0 };
    if (ap.nullify) vic.st.nullify = ap.nullify;
  }
  if (h.plant) { vic.st.bomb = att.idx; events.push({ type: 'plant', who: vic }); }
  if (h.steal && !att.stolen) steal(m, att, vic, events);

  // Sun and Moon stamps are defused by hitting the one who stamped you
  const tb = att.st.timedBomb;
  if (tb && tb.by === vic.idx) { tb.dealt += dmg; if (tb.dealt >= tb.defuse) { att.st.timedBomb = null; events.push({ type: 'defused', who: att }); } }

  // hypnosis ends when the real one strikes or is struck
  if (m.decoy && (m.decoy.owner === att || m.decoy.owner === vic)) {
    const owner = m.decoy.owner;
    m.decoy = null;
    m.fighters[1 - owner.idx].st.hypno = 0;
    owner.buffs = owner.buffs.filter(b => !(b.flags && b.flags.hidden));
    events.push({ type: 'illusionBreak', who: owner });
  }

  events.push({ type: 'hit', from: att, who: vic, damage: dmg, hitstop: h.hitstop ?? 0.06, shake: h.shake ?? 0.06, heavy: !!h.heavy, tags });
}

function autododge(vic, att, events) {
  const pe = vic.loadout?.passive?.params?.autododgeEvery;
  let ok = false;
  if (pe && vic.passiveReady) { vic.passiveReady = false; vic.passiveT = pe; ok = true; }
  if (!ok) for (const b of vic.buffs) if (b.dodgeEvery && b.dodgeT <= 0) { b.dodgeT = b.dodgeEvery; ok = true; break; }
  if (!ok) return false;
  // sidestep around the attacker
  const d = dirTo(att, vic), s = (vic.idx ? 1 : -1);
  vic.x += d.z * 1.6 * s; vic.z += -d.x * 1.6 * s;
  clampToRing(vic, 0.8);
  vic.iframes = 0.25;
  events.push({ type: 'autododge', who: vic });
  return true;
}


function steal(m, att, vic, events) {
  const options = [0, 1, 2].filter(i => i !== vic.lostSlot && slotAbility(vic, i) && slotAbility(vic, i).effect !== 'page');
  if (!options.length) return;
  const slot = options[Math.floor(m.rng() * options.length)];
  att.stolen = slotAbility(vic, slot);
  vic.lostSlot = slot;
  const page = att.loadout.slots.findIndex(a => a.effect === 'page');
  if (page >= 0) att.cds[page] = 0;
  events.push({ type: 'steal', who: att, from: vic, ab: att.stolen });
}

function summonDamage(m, h, events) {
  const s = h.who, att = h.from, tags = h.tags || ['melee'];
  if (s.adapt) {
    if (tags.some(t => s.adapt.includes(t))) { events.push({ type: 'adapted', s, tags }); return; }
    for (const t of tags) if (!s.adapt.includes(t)) s.adapt.push(t);
    events.push({ type: 'adapt', s, tags });
  }
  s.hp -= h.damage || 0;
  s.flash = 0.12;
  s.vx += (h.nx || 0) * (h.knockback || 0) * 0.8; s.vz += (h.nz || 0) * (h.knockback || 0) * 0.8;
  // the living frog sends the damage back
  if (s.reflect && !h.reflected && att !== s.owner) {
    const d = dirTo(s, att);
    m.hits.push({ from: s.owner, who: att, damage: (h.damage || 0) * s.reflect, knockback: 4, tags: ['soul'], nx: d.x, nz: d.z, reflected: true, hitstop: 0.06, shake: 0.12 });
    events.push({ type: 'reflect', who: s.owner, x: s.x, z: s.z });
  }
  events.push({ type: 'summonHit', s, damage: h.damage });
}

// ---------- history for rewinds ----------

export function recordHistory(m) {
  m.history.push({ t: m.time, clock: m.clock, f: m.fighters.map(f => ({ x: f.x, y: f.y, z: f.z, hp: f.hp, aether: f.aether })) });
  while (m.history.length && m.time - m.history[0].t > 12) m.history.shift();
}

export function snapshotAgo(m, secs) {
  for (let i = m.history.length - 1; i >= 0; i--) if (m.time - m.history[i].t >= secs) return m.history[i];
  return m.history[0] || null;
}

export { hasTag, mindResist };
