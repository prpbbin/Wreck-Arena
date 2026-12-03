// Power Budget: layer 1 (score of one ability) and layer 2 (synergy penalties of a set).
import { CONFIG } from './config.js';

const P = CONFIG.POWER;

// score = (damage*w + control*w + mobility*w + defense*w + utility*w) * (BASE_COOLDOWN / cooldown) * (BASE_COST / cost)
export function abilityScore(a) {
  const p = a.power;
  const base = p.damage * P.W_DMG + p.control * P.W_CTRL + p.mobility * P.W_MOB + p.defense * P.W_DEF + p.utility * P.W_UTIL;
  if (a.type === 'passive') return base * P.PASSIVE_FACTOR;
  const cd = a.cooldown > 0 ? P.BASE_COOLDOWN / a.cooldown : 1;
  const cost = a.aetherCost > 0 ? P.BASE_COST / a.aetherCost : 1;
  return base * cd * cost;
}

const isControl = a => a.power.control > 0.5 || a.tags.includes('control');
const isBurst = a => a.power.damage >= P.BURST_DAMAGE;

// abilities: the 5 abilities of a set (3 actives, ultimate, passive)
export function setScore(abilities) {
  const items = abilities.map(a => ({ id: a.id, name: a.name, score: abilityScore(a) }));
  const sum = items.reduce((s, x) => s + x.score, 0);
  const has = tag => abilities.some(a => a.tags.includes(tag));
  const penalties = [];
  if (has('time') && has('melee')) penalties.push({ why: 'time + melee', points: P.SYNERGY.TIME_MELEE });
  if (abilities.some(isControl) && abilities.some(isBurst)) penalties.push({ why: 'control + burst', points: P.SYNERGY.CONTROL_BURST });
  const steals = abilities.filter(a => a.tags.includes('steal') && a.effect !== 'page').length;
  if (steals) penalties.push({ why: 'steal', points: P.SYNERGY.STEAL_ANY * steals });
  const defs = abilities.filter(a => a.tags.includes('defense')).length;
  if (defs >= 2) penalties.push({ why: `defense x${defs}`, points: P.SYNERGY.DEFENSE_DEFENSE * (defs - 1) });
  const pen = penalties.reduce((s, x) => s + x.points, 0);
  const total = sum + pen;
  return { items, sum, penalties, total, budget: P.SET_BUDGET, over: Math.max(0, total - P.SET_BUDGET) };
}
