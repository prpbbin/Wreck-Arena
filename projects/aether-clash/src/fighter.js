// Fighter simulation: movement, jump, dash, punch combo, hits, ring-out.
// Pure game logic with no Three.js, so the same code can later run headless
// (the balance test in step 6 runs bot against bot without a screen).
import { CONFIG as C } from './config.js';

// what a controller (keyboard, touch or bot) tells a fighter each tick
// mx, mz: wanted move direction in world space, length 0..1
// jump, dash, punch: true only on the tick the button was pressed
export function emptyInput() {
  return { mx: 0, mz: 0, jump: false, dash: false, punch: false };
}

export function createFighter(name, x, z) {
  return {
    name,
    x, y: 0, z,
    vx: 0, vy: 0, vz: 0,
    yaw: 0,                 // facing angle, 0 = +z
    hp: C.HP_MAX,
    grounded: true,
    hitstun: 0,
    dash: 0,                // time left in the current dash
    dashCd: 0,
    iframes: 0,
    attack: null,           // { i: combo index, t: time since start, hit: already connected, queued }
    combo: 0,               // index of the next punch in the combo
    comboTimer: 0,
    out: false,             // fell out of the ring
    flash: 0,               // for the hit flash on screen
    last: emptyInput(),     // the last input, useful for display and later for the bot's prediction
  };
}

export function resetFighter(f, x, z) {
  Object.assign(f, createFighter(f.name, x, z));
}

function len2(x, z) { return Math.hypot(x, z); }

// events produced this tick (dashes, ring-outs) are pushed to `events` for the screen and sound.
// Hits are not applied here but pushed to `hits`: the match applies both fighters' hits together,
// otherwise the fighter updated first would always win a simultaneous punch.
export function stepFighter(f, opp, input, dt, events, hits) {
  f.last = input;
  f.hitstun = Math.max(0, f.hitstun - dt);
  f.dashCd = Math.max(0, f.dashCd - dt);
  f.iframes = Math.max(0, f.iframes - dt);
  f.flash = Math.max(0, f.flash - dt);
  if (f.comboTimer > 0) { f.comboTimer -= dt; if (f.comboTimer <= 0) f.combo = 0; }

  // always face the opponent (lock-on)
  const dx = opp.x - f.x, dz = opp.z - f.z;
  if (len2(dx, dz) > 0.01 && f.hitstun <= 0) f.yaw = Math.atan2(dx, dz);
  const fx = Math.sin(f.yaw), fz = Math.cos(f.yaw);

  const canAct = f.hitstun <= 0 && f.dash <= 0 && !f.out;

  if (f.dash > 0) {
    f.dash -= dt;            // keep the dash velocity
  } else if (f.attack) {
    updateAttack(f, opp, input, dt, fx, fz, hits);
  } else if (canAct) {
    // move
    let mx = input.mx, mz = input.mz;
    const m = len2(mx, mz);
    if (m > 1) { mx /= m; mz /= m; }
    const accel = (f.grounded ? C.GROUND_ACCEL : C.AIR_ACCEL) * dt;
    f.vx += clamp(mx * C.MOVE_SPEED - f.vx, -accel, accel);
    f.vz += clamp(mz * C.MOVE_SPEED - f.vz, -accel, accel);

    if (input.jump && f.grounded) { f.vy = C.JUMP_SPEED; f.grounded = false; }

    if (input.dash && f.dashCd <= 0) {
      // dash where you are steering; with no direction held, dash backwards (a dodge)
      let ddx = mx, ddz = mz;
      if (len2(ddx, ddz) < 0.2) { ddx = -fx; ddz = -fz; }
      const l = len2(ddx, ddz);
      f.vx = (ddx / l) * C.DASH_SPEED;
      f.vz = (ddz / l) * C.DASH_SPEED;
      if (f.vy < 0) f.vy = 0;
      f.dash = C.DASH_TIME;
      f.dashCd = C.DASH_COOLDOWN;
      f.iframes = C.DASH_IFRAMES;
      events.push({ type: 'dash', who: f });
    }

    if (input.punch) startAttack(f);
  }

  // friction on the ground when not actively moving
  if (f.grounded && f.dash <= 0) {
    const fr = (f.hitstun > 0 ? C.HITSTUN_FRICTION : (canAct && !f.attack && len2(input.mx, input.mz) > 0.1 ? 0 : C.FRICTION)) * dt;
    const sp = len2(f.vx, f.vz);
    if (sp > 0) { const k = Math.max(0, sp - fr * C.MOVE_SPEED) / sp; f.vx *= k; f.vz *= k; }
  }

  // gravity and position
  if (f.dash <= 0 || !f.grounded) f.vy -= C.GRAVITY * dt;
  f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;

  // the ring floor exists only inside the arena radius
  const onRing = len2(f.x, f.z) <= C.ARENA_RADIUS;
  if (onRing && f.y <= 0 && f.y > -0.6 && f.vy <= 0) { f.y = 0; f.vy = 0; f.grounded = true; }
  else if (f.y > 0 || !onRing) f.grounded = false;

  if (f.y < C.FALL_LIMIT && !f.out) { f.out = true; events.push({ type: 'ringout', who: f }); }
}

function startAttack(f) {
  f.attack = { i: f.combo, t: 0, hit: false, queued: false };
  f.combo = (f.combo + 1) % C.PUNCH.length;
  f.comboTimer = 0;
}

function updateAttack(f, opp, input, dt, fx, fz, hits) {
  const a = f.attack, p = C.PUNCH[a.i];
  a.t += dt;
  if (input.punch && a.t > p.startup) a.queued = true;

  // a small step forward during startup
  if (a.t < p.startup && f.grounded) { f.vx = fx * p.lunge; f.vz = fz * p.lunge; }

  // active frames: check the hit once
  if (!a.hit && a.t >= p.startup && a.t <= p.startup + p.active) {
    const dx = opp.x - f.x, dz = opp.z - f.z, d = len2(dx, dz);
    const ang = d > 0.001 ? Math.acos(clamp((dx * fx + dz * fz) / d, -1, 1)) * 180 / Math.PI : 0;
    if (d <= p.range + C.RADIUS && ang <= p.arc && Math.abs(opp.y - f.y) <= C.AIR_HIT_RANGE_Y && !opp.out) {
      a.hit = true;
      hits.push({ from: f, who: opp, p, nx: dx / (d || 1), nz: dz / (d || 1) });
    }
  }

  const end = p.startup + p.active + p.recovery;
  // a queued J cancels the end of recovery into the next punch, but only after a hit or late in recovery
  if (a.queued && f.combo !== 0 && a.t >= p.startup + p.active + (a.hit ? 0 : p.recovery * 0.6)) {
    startAttack(f);
    return;
  }
  if (a.t >= end) {
    f.attack = null;
    f.comboTimer = f.combo === 0 ? 0 : C.COMBO_WINDOW;
  }
}

export function applyHit({ from, who: vic, p, nx, nz }, events) {
  if (vic.iframes > 0) { events.push({ type: 'dodge', who: vic }); return; }
  vic.hp = Math.max(0, vic.hp - p.damage);
  vic.vx = nx * p.knockback;
  vic.vz = nz * p.knockback;
  if (p.lift > 0) { vic.vy = p.lift; vic.grounded = false; }
  vic.hitstun = p.hitstun;
  vic.attack = null;        // getting hit cancels your own punch
  vic.dash = 0;
  vic.combo = 0;
  vic.flash = 0.12;
  events.push({ type: 'hit', from, who: vic, damage: p.damage, hitstop: p.hitstop, shake: p.shake, heavy: p.lift > 0 });
}

// two bodies cannot stand inside each other
export function separate(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, d = len2(dx, dz), min = C.RADIUS * 2;
  if (d >= min || Math.abs(a.y - b.y) > C.HEIGHT * 0.8) return;
  const nx = d > 0.0001 ? dx / d : 1, nz = d > 0.0001 ? dz / d : 0, push = (min - d) / 2;
  a.x -= nx * push; a.z -= nz * push;
  b.x += nx * push; b.z += nz * push;
}

export function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
