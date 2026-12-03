// Every tuning number of the game lives here. Units: meters, seconds, HP.
export const CONFIG = {
  // simulation runs at a fixed rate, independent of the screen refresh rate
  SIM_HZ: 60,

  // arena
  ARENA_RADIUS: 12,
  FALL_LIMIT: -6,          // a fighter whose feet drop below this height is out of the ring
  START_DISTANCE: 6,

  // rounds
  ROUND_TIME: 99,
  ROUNDS_TO_WIN: 2,        // best of 3
  MAX_ROUNDS: 5,           // drawn rounds give no point; after this many rounds the match ends anyway
  ROUND_INTRO: 1.8,        // "ROUND 1" ... "FIGHT"
  ROUND_OUTRO: 2.6,        // pause after a KO before the next round

  // fighter body
  HP_MAX: 100,
  RADIUS: 0.45,
  HEIGHT: 1.8,

  // movement
  MOVE_SPEED: 7,
  GROUND_ACCEL: 60,
  AIR_ACCEL: 18,
  FRICTION: 14,            // how fast you stop on the ground when no key is held
  HITSTUN_FRICTION: 3,     // low friction while stunned, so knockback slides
  GRAVITY: 30,
  JUMP_SPEED: 11,

  // dash (Shift)
  DASH_SPEED: 21,
  DASH_TIME: 0.16,
  DASH_COOLDOWN: 0.7,
  DASH_IFRAMES: 0.12,      // the first part of a dash ignores hits

  // punch combo (J): three hits; the third one launches
  PUNCH: [
    { damage: 4, startup: 0.07, active: 0.08, recovery: 0.16, range: 1.45, arc: 75, lunge: 3,
      knockback: 2.5, lift: 0, hitstun: 0.32, hitstop: 0.06, shake: 0.06 },
    { damage: 4, startup: 0.07, active: 0.08, recovery: 0.16, range: 1.45, arc: 75, lunge: 3,
      knockback: 2.5, lift: 0, hitstun: 0.32, hitstop: 0.06, shake: 0.06 },
    { damage: 8, startup: 0.12, active: 0.1, recovery: 0.32, range: 1.6, arc: 75, lunge: 4,
      knockback: 11, lift: 6, hitstun: 0.6, hitstop: 0.12, shake: 0.22 },
  ],
  COMBO_WINDOW: 0.3,       // time after a punch ends in which the next J continues the combo
  AIR_HIT_RANGE_Y: 1.3,    // max height difference for a punch to connect

  // camera: always keeps both fighters in frame
  CAMERA: {
    FOV: 55,
    MIN_DIST: 8,
    DIST_PER_GAP: 0.85,    // extra distance per meter between the fighters
    MAX_DIST: 22,
    HEIGHT: 3.4,
    HEIGHT_PER_DIST: 0.22,
    SIDE_ANGLE: 34,        // degrees off the fighters' line, so they never overlap on screen
    YAW_SPEED: 3,          // how fast the camera swings around
    FOLLOW_SPEED: 7,
    SHAKE_DECAY: 9,
  },

  // step-1 placeholder bot (replaced by the Utility AI in step 3)
  DUMMY_BOT: {
    THINK_EVERY: 0.18,
    PUNCH_RANGE: 1.6,
    EDGE_SAFETY: 2.5,      // keeps this far from the edge
    DASH_CHANCE: 0.15,
    JUMP_CHANCE: 0.04,
  },
};
