// Match rules: rounds (best of 3), the 99-second timer, KO, ring-out, time-out, hit-stop,
// plus the shared world (projectiles, areas, summons, crystals) and the history used by rewinds.
// Pure logic, so a headless bot-vs-bot run uses it unchanged.
import { CONFIG as C } from './config.js';
import { createFighter, resetFighter, stepFighter, separate, emptyInput } from './fighter.js';
import { updateWorld, dealDamage, recordHistory, snapshotAgo } from './abilities.js';

// small seeded random generator, so a match can be replayed exactly
export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// loadouts: [player's, bot's] (see loadoutOf in data.js)
export function createMatch(loadouts, seed = (Math.random() * 1e9) | 0) {
  const m = {
    fighters: [createFighter(0, 'YOU', loadouts[0]), createFighter(1, 'BOT', loadouts[1])],
    wins: [0, 0], round: 0,
    phase: 'intro',      // intro -> fight -> outro -> (next round intro | over)
    t: 0, clock: C.ROUND_TIME, time: 0, hitstop: 0,
    roundResult: null, rng: makeRng(seed), nextId: 1,
    projectiles: [], areas: [], summons: [], props: [], decoy: null, timeStop: null,
    history: [], histT: 0, hits: [],
  };
  startRound(m);
  return m;
}

export function startRound(m) {
  m.round++;
  const d = C.START_DISTANCE / 2;
  resetFighter(m.fighters[0], 0, d);
  resetFighter(m.fighters[1], 0, -d);
  m.phase = 'intro'; m.t = C.ROUND_INTRO; m.clock = C.ROUND_TIME; m.hitstop = 0; m.roundResult = null;
  m.projectiles = []; m.areas = []; m.summons = []; m.decoy = null; m.timeStop = null; m.history = [];
  // four crystals on the ring: they can become bombs, frogs or swap targets
  m.props = [0, 1, 2, 3].map(i => {
    const a = Math.PI / 4 + i * Math.PI / 2;
    return { id: 'prop' + i, x: Math.sin(a) * 7.5, z: Math.cos(a) * 7.5, alive: true, bomb: null };
  });
}

// one fixed simulation tick; inputs = [player input, bot input]
export function stepMatch(m, inputs, dt, events) {
  if (m.hitstop > 0) { m.hitstop -= dt; return; }   // hit-stop: the whole fight freezes for a moment
  m.time += dt;

  const live = m.phase === 'fight';
  const ev = [];
  m.hits = [];
  const ts = m.timeStop;
  for (const f of m.fighters) {
    const opp = m.fighters[1 - f.idx];
    if (ts && ts.victimT > 0 && f !== ts.by) continue;      // frozen in stopped time
    stepFighter(m, f, opp, live ? inputs[f.idx] : emptyInput(), dt, ev, m.hits);
  }
  updateWorld(m, dt, ev);
  // both fighters' hits of this tick land together (a trade when both connect);
  // hits caused by other hits (reflections) are appended and handled in the same loop
  for (let i = 0; i < m.hits.length; i++) dealDamage(m, m.hits[i], ev);
  separate(m.fighters[0], m.fighters[1]);

  m.histT -= dt;
  if (m.histT <= 0) { m.histT = 0.1; recordHistory(m); }

  for (const e of ev) {
    if (e.type === 'hit') m.hitstop = Math.max(m.hitstop, e.hitstop || 0);
    events.push(e);
  }

  if (m.phase === 'intro') {
    m.t -= dt;
    if (m.t <= 0) { m.phase = 'fight'; events.push({ type: 'fight' }); }
  } else if (m.phase === 'fight') {
    m.clock = Math.max(0, m.clock - dt);
    for (const f of m.fighters) if ((f.hp <= 0 || f.out) && tryReturnByDeath(m, f, events)) return;
    const r = judge(m);
    if (r) endRound(m, r, events);
  } else if (m.phase === 'outro') {
    m.t -= dt;
    if (m.t <= 0) {
      if (Math.max(...m.wins) >= C.ROUNDS_TO_WIN || m.round >= C.MAX_ROUNDS) {
        m.phase = 'over';
        events.push({ type: 'over', winner: m.wins[0] === m.wins[1] ? -1 : m.wins[0] > m.wins[1] ? 0 : 1 });
      } else { startRound(m); events.push({ type: 'round', round: m.round }); }
    }
  }
}

// Return by Death: once per match, a lost round sends both fighters 10 s back instead
function tryReturnByDeath(m, f, events) {
  const secs = f.loadout?.passive?.params?.returnByDeath;
  if (!secs || f.usedReturn) return false;
  const snap = snapshotAgo(m, secs);
  if (!snap) return false;
  f.usedReturn = true;
  m.fighters.forEach((x, i) => {
    const s = snap.f[i];
    Object.assign(x, { x: s.x, y: Math.max(0, s.y), z: s.z, hp: Math.max(1, s.hp), aether: s.aether, vx: 0, vy: 0, vz: 0,
      out: false, hitstun: 0, attack: null, cast: null, rush: null, multi: null, dash: 0 });
    x.st.pocket = 0; x.st.timedBomb = null;
    const r = Math.hypot(x.x, x.z);
    if (r > C.ARENA_RADIUS - 1) { x.x *= (C.ARENA_RADIUS - 1) / r; x.z *= (C.ARENA_RADIUS - 1) / r; }
  });
  f.aether = Math.min(C.AETHER.MAX, f.aether + 50);
  m.clock = Math.min(C.ROUND_TIME, snap.clock);
  m.projectiles = []; m.areas = []; m.summons = []; m.decoy = null; m.timeStop = null;
  m.history = m.history.filter(h => h.t <= snap.t);
  events.push({ type: 'returnByDeath', who: f });
  return true;
}

// who won the round right now, or null if the fight goes on
function judge(m) {
  const [a, b] = m.fighters;
  if (a.out || b.out) return { winner: a.out && b.out ? -1 : a.out ? 1 : 0, how: 'ringout' };
  if (a.hp <= 0 || b.hp <= 0) return { winner: a.hp <= 0 && b.hp <= 0 ? -1 : a.hp <= 0 ? 1 : 0, how: 'ko' };
  if (m.clock <= 0) return { winner: Math.abs(a.hp - b.hp) < 0.5 ? -1 : a.hp > b.hp ? 0 : 1, how: 'time' };
  return null;
}

function endRound(m, r, events) {
  m.roundResult = r;
  if (r.winner >= 0) m.wins[r.winner]++;
  m.phase = 'outro';
  m.t = C.ROUND_OUTRO;
  m.timeStop = null;
  events.push({ type: 'roundEnd', ...r });
}
