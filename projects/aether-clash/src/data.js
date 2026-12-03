// Loads the ability and set JSON and applies the balance-test tuning to it.
import RAW from './data/abilities.json' with { type: 'json' };
import SETS_RAW from './data/sets.json' with { type: 'json' };
import BALANCE from './data/balance.json' with { type: 'json' };

export const SETS = SETS_RAW;
export const RAW_ABILITIES = RAW;
export const ABILITIES = {};   // id -> ability with tuning applied
export let TUNE = {};

// keys inside params that are damage or healing, so tuning scales them
const DAMAGE_KEYS = ['damage', 'knifeDamage', 'tickDamage', 'heal', 'bombDamage', 'hp'];

function scaleDamage(obj, k) {
  if (!obj || typeof obj !== 'object') return;
  for (const key of Object.keys(obj)) {
    if (DAMAGE_KEYS.includes(key) && typeof obj[key] === 'number') obj[key] = +(obj[key] * k).toFixed(2);
    else if (typeof obj[key] === 'object') scaleDamage(obj[key], k);
  }
}

// k > 1 makes an ability stronger: more damage, a shorter cooldown
let CALIB = {};
export function applyTune(tune, calib = CALIB) {
  CALIB = calib || {};
  TUNE = tune || {};
  for (const a of RAW) {
    const k = TUNE[a.id] ?? 1;
    const t = structuredClone(a);
    if (k !== 1) {
      scaleDamage(t.params, k);
      t.power.damage *= k;
      if (t.cooldown > 0) t.cooldown = +(t.cooldown / Math.sqrt(k)).toFixed(2);
    }
    t.tune = k;
    t.calib = CALIB[a.id] ?? 1;
    ABILITIES[a.id] = t;
  }
}
applyTune(BALANCE.tune, BALANCE.calibration);

export const BALANCE_DATA = BALANCE;

// a set as the fight uses it: three actives, an ultimate and a passive
export function loadoutOf(set) {
  return {
    id: set.id, name: set.name, color: set.color || '#6fe0ff',
    slots: set.abilities.map(id => ABILITIES[id]),
    ultimate: ABILITIES[set.ultimate],
    passive: ABILITIES[set.passive],
  };
}

export function setById(id) { return SETS.find(s => s.id === id); }

export function credit(a) { return `Inspired by: ${a.source.character} — ${a.source.anime}`; }
