// Every tuning number of the game lives here. Units: meters, seconds, HP.
export const CONFIG = {
  // simulation runs at a fixed rate, independent of the screen refresh rate
  SIM_HZ: 60,

  // arena
  ARENA_RADIUS: 13,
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
  DAMAGE_SCALE: 0.6,       // every hit's damage is multiplied by this: one knob for the length of fights
  RADIUS: 0.45,
  HEIGHT: 1.8,

  // movement
  MOVE_SPEED: 7,
  GROUND_ACCEL: 60,
  AIR_ACCEL: 18,
  FRICTION: 14,            // how fast you stop on the ground when no key is held
  HITSTUN_FRICTION: 5,     // low friction while stunned, so knockback slides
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
      knockback: 7, lift: 5, hitstun: 0.6, hitstop: 0.12, shake: 0.22 },
  ],
  COMBO_WINDOW: 0.3,       // time after a punch ends in which the next J continues the combo
  AIR_HIT_RANGE_Y: 1.3,    // max height difference for a punch to connect

  // camera: always keeps both fighters in frame
  CAMERA: {
    FOV: 55,
    MIN_DIST: 5.2,
    DIST_PER_GAP: 0.7,     // extra distance per meter between the fighters
    MAX_DIST: 18,
    HEIGHT: 2.2,
    HEIGHT_PER_DIST: 0.2,
    SIDE_ANGLE: 34,        // degrees off the fighters' line, so they never overlap on screen
    YAW_SPEED: 3,          // how fast the camera swings around
    FOLLOW_SPEED: 7,
    SHAKE_DECAY: 9,
  },

  // Aether: one energy for every ability
  AETHER: {
    MAX: 100,
    START: 30,
    REGEN: 3,              // per second, always
    ON_HIT: 5,             // you hit the enemy
    ON_HURT: 3,            // you took damage
    CHARGE: 20,            // per second while holding C on the ground and standing still
    CHARGE_DAMAGE_TAKEN: 1.25, // charging leaves you open: hits hurt more
    OVERFLOW_AFTER: 5,     // seconds at 100 before Overflow starts
    OVERFLOW_BONUS: 0.1,   // +10% punch damage during Overflow
  },

  // abilities
  CAST_LOCK: 0.15,         // a short freeze after an instant ability, so casts cannot be chained in one frame
  PROJECTILE_HEIGHT: 1.1,
  CHARGE_MOVE_EPS: 0.15,   // holding a direction stops charging

  // Power budget, layer 1: score = (dmg*w + ctrl*w + mob*w + def*w + util*w) * (BASE_COOLDOWN / cooldown) * (BASE_COST / cost)
  POWER: {
    W_DMG: 0.55,
    W_CTRL: 4,
    W_MOB: 2.2,
    W_DEF: 2.6,
    W_UTIL: 2.4,
    BASE_COOLDOWN: 10,
    BASE_COST: 30,
    PASSIVE_FACTOR: 1,     // passives have no cooldown or cost
    BURST_DAMAGE: 18,      // an ability with this much damage counts as "burst"
    SET_BUDGET: 100,
    CALIBRATED_SET: 85,   // what every tested preset is worth after calibration (room of 15 for custom sets)
    // layer 2: dangerous combinations of tags in one set
    SYNERGY: { TIME_MELEE: 15, CONTROL_BURST: 12, STEAL_ANY: 5, DEFENSE_DEFENSE: 8 },
  },

  // Utility AI
  AI: {
    normal: { think: 0.16, reactMin: 0.2, reactMax: 0.25, mistake: 0.14, aggression: 0.9, abilityUse: 0.75, predict: 0.5 },
    hard:   { think: 0.11, reactMin: 0.17, reactMax: 0.22, mistake: 0.06, aggression: 1.0, abilityUse: 0.9, predict: 0.8 },
    insane: { think: 0.07, reactMin: 0.15, reactMax: 0.18, mistake: 0.02, aggression: 1.1, abilityUse: 1.0, predict: 1.0 },
    EDGE_DANGER: 3,        // meters from the edge where the bot gets careful
    NGRAM: 3,              // remembers sequences of this many actions
  },

  // balance test, layer 3
  BALANCE: { LOW: 0.4, HIGH: 0.6, STEP: 0.08, MAX_ITER: 6, MATCHES: 100, MAX_MATCH_TIME: 400 },
};
