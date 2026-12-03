// Match rules: rounds (best of 3), the 99-second timer, KO, ring-out, time-out, hit-stop.
// Pure logic like fighter.js, so a headless bot-vs-bot run can use it unchanged.
import { CONFIG as C } from './config.js';
import { createFighter, resetFighter, stepFighter, applyHit, separate, emptyInput } from './fighter.js';

export function createMatch() {
  const m = {
    fighters: [createFighter('YOU', 0, 0), createFighter('BOT', 0, 0)],
    wins: [0, 0],
    round: 0,
    phase: 'intro',      // intro -> fight -> outro -> (next round intro | over)
    t: 0,                // time left in intro / outro
    clock: C.ROUND_TIME,
    hitstop: 0,
    roundResult: null,   // { winner: 0 | 1 | -1 (draw), how: 'ko' | 'ringout' | 'time' }
  };
  startRound(m);
  return m;
}

export function startRound(m) {
  m.round++;
  const d = C.START_DISTANCE / 2;
  resetFighter(m.fighters[0], 0, d);
  resetFighter(m.fighters[1], 0, -d);
  m.phase = 'intro';
  m.t = C.ROUND_INTRO;
  m.clock = C.ROUND_TIME;
  m.hitstop = 0;
  m.roundResult = null;
}

// one fixed simulation tick; inputs = [player input, bot input]
export function stepMatch(m, inputs, dt, events) {
  const [a, b] = m.fighters;

  if (m.hitstop > 0) { m.hitstop -= dt; return; }   // hit-stop: the whole fight freezes for a moment

  const live = m.phase === 'fight';
  const ia = live ? inputs[0] : emptyInput(), ib = live ? inputs[1] : emptyInput();
  const ev = [], hits = [];
  stepFighter(a, b, ia, dt, ev, hits);
  stepFighter(b, a, ib, dt, ev, hits);
  for (const h of hits) applyHit(h, ev);   // both punches land if both connected this tick (a trade)
  separate(a, b);
  for (const e of ev) {
    if (e.type === 'hit') m.hitstop = Math.max(m.hitstop, e.hitstop);
    events.push(e);
  }

  if (m.phase === 'intro') {
    m.t -= dt;
    if (m.t <= 0) { m.phase = 'fight'; events.push({ type: 'fight' }); }
  } else if (m.phase === 'fight') {
    m.clock = Math.max(0, m.clock - dt);
    const r = judge(m);
    if (r) endRound(m, r, events);
  } else if (m.phase === 'outro') {
    m.t -= dt;
    if (m.t <= 0) {
      if (Math.max(...m.wins) >= C.ROUNDS_TO_WIN || m.round >= C.MAX_ROUNDS) {
        m.phase = 'over';
        events.push({ type: 'over', winner: m.wins[0] === m.wins[1] ? -1 : m.wins[0] > m.wins[1] ? 0 : 1 });
      }
      else { startRound(m); events.push({ type: 'round', round: m.round }); }
    }
  }
}

// who won the round right now, or null if the fight goes on
function judge(m) {
  const [a, b] = m.fighters;
  if (a.out || b.out) return { winner: a.out && b.out ? -1 : a.out ? 1 : 0, how: 'ringout' };
  if (a.hp <= 0 || b.hp <= 0) return { winner: a.hp <= 0 && b.hp <= 0 ? -1 : a.hp <= 0 ? 1 : 0, how: 'ko' };
  if (m.clock <= 0) return { winner: a.hp === b.hp ? -1 : a.hp > b.hp ? 0 : 1, how: 'time' };
  return null;
}

function endRound(m, r, events) {
  m.roundResult = r;
  if (r.winner >= 0) m.wins[r.winner]++;
  m.phase = 'outro';
  m.t = C.ROUND_OUTRO;
  events.push({ type: 'roundEnd', ...r });
}
