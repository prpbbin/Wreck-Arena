// Step-1 placeholder opponent: walks in, punches, sometimes dashes or jumps, avoids the edge.
// It only exists so step 1 can be played; the Utility AI replaces it in step 3.
import { CONFIG } from './config.js';
import { emptyInput } from './fighter.js';

const B = CONFIG.DUMMY_BOT;

export function createDummyBot() {
  return { think: 0, plan: emptyInput(), strafe: 1 };
}

export function dummyBotInput(bot, me, foe, dt, rand = Math.random) {
  bot.think -= dt;
  const input = emptyInput();
  if (bot.think > 0) {
    // between decisions keep walking the same way, buttons are pressed only on a decision tick
    input.mx = bot.plan.mx; input.mz = bot.plan.mz;
    return input;
  }
  bot.think = B.THINK_EVERY;

  const dx = foe.x - me.x, dz = foe.z - me.z, d = Math.hypot(dx, dz) || 1;
  let mx = dx / d, mz = dz / d;

  if (d < B.PUNCH_RANGE) {
    // in range: punch, and circle a little instead of walking into the foe
    input.punch = true;
    if (rand() < 0.1) bot.strafe = -bot.strafe;
    mx = -dz / d * bot.strafe * 0.5; mz = dx / d * bot.strafe * 0.5;
  } else if (rand() < B.DASH_CHANCE && d > 4) {
    input.dash = true;
  }
  if (rand() < B.JUMP_CHANCE) input.jump = true;

  // too close to the edge: head back to the center first
  const r = Math.hypot(me.x, me.z);
  if (r > CONFIG.ARENA_RADIUS - B.EDGE_SAFETY) {
    mx = -me.x / r; mz = -me.z / r;
    input.dash = false;
  }

  input.mx = mx; input.mz = mz;
  bot.plan = input;
  return input;
}
