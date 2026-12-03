// Headless bot-vs-bot match: no screen, as fast as the CPU allows.
import { CONFIG } from '../src/config.js';
import { createMatch, stepMatch, makeRng } from '../src/match.js';
import { createAI, aiInput } from '../src/ai.js';
import { loadoutOf, setById } from '../src/data.js';

const DT = 1 / CONFIG.SIM_HZ;

// returns { winner: 0 | 1 | -1, wins, time, rounds, how, stats }
export function runMatch(setA, setB, { seed = 1, level = 'hard', maxTime = CONFIG.BALANCE.MAX_MATCH_TIME, log = null } = {}) {
  const a = typeof setA === 'string' ? setById(setA) : setA, b = typeof setB === 'string' ? setById(setB) : setB;
  const m = createMatch([loadoutOf(a), loadoutOf(b)], seed);
  const rng = makeRng(seed * 7 + 3);
  const ais = [createAI(level, rng), createAI(level, rng)];
  const how = [];
  let winner = -1, abilityUses = {};
  while (m.phase !== 'over' && m.time < maxTime) {
    const ev = [];
    const [f0, f1] = m.fighters;
    stepMatch(m, [aiInput(ais[0], m, f0, f1, DT), aiInput(ais[1], m, f1, f0, DT)], DT, ev);
    for (const e of ev) {
      if (e.type === 'roundEnd') how.push(e.how);
      if (e.type === 'over') winner = e.winner;
      if (e.type === 'cast') abilityUses[e.ab.id] = (abilityUses[e.ab.id] || 0) + 1;
      if (log && e.type !== 'hit' && e.type !== 'dash' && e.type !== 'strike' && e.type !== 'effect') log(m.time.toFixed(2), e.type, e.who?.name || '', e.ab?.id || e.word || '');
    }
  }
  if (m.phase !== 'over') winner = m.wins[0] === m.wins[1] ? -1 : m.wins[0] > m.wins[1] ? 0 : 1;
  return { winner, wins: m.wins, time: m.time, rounds: m.round, how, abilityUses, stats: m.fighters.map(f => f.stats) };
}
