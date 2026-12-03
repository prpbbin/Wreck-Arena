// Power Budget, layer 3: automatic balance test.
// Every set plays every other set, bot against bot, headless and much faster than real time.
// Sets above 60% win rate get weaker (less damage, longer cooldowns), sets below 40% get stronger.
// Repeat until every set is inside 40-60% (or MAX_ITER rounds). The result is saved to src/data/balance.json
// and the final power scores are written into src/data/abilities.json.
//
// Why tune the abilities and not only the scores: a score is a label, changing it does not change
// who wins. So the test changes the ability numbers, and the score follows from them.
//
// Usage: node tools/balance-test.mjs [matchesPerPair] [maxIterations]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CONFIG } from '../src/config.js';

const B = CONFIG.BALANCE;
const here = fileURLToPath(import.meta.url);
const DATA = new URL('../src/data/', import.meta.url);

if (!isMainThread) {
  // worker: plays the pairs it is given with the given tuning
  const { applyTune } = await import('../src/data.js');
  const { runMatch } = await import('./sim.mjs');
  parentPort.on('message', ({ tune, jobs }) => {
    applyTune(tune);
    const out = jobs.map(([a, b, seed]) => {
      // half the games with swapped sides, so the side does not matter
      const swap = seed % 2 === 1;
      const r = runMatch(swap ? b : a, swap ? a : b, { seed, level: 'hard' });
      const w = r.winner === -1 ? -1 : (r.winner === 0) !== swap ? 0 : 1;
      return [a, b, w];
    });
    parentPort.postMessage(out);
  });
} else {
  const matches = +process.argv[2] || B.MATCHES;
  const maxIter = +process.argv[3] || B.MAX_ITER;
  const { SETS, RAW_ABILITIES, applyTune, ABILITIES } = await import('../src/data.js');
  const { abilityScore, calibrate } = await import('../src/power.js');

  const n = Math.max(1, availableParallelism());
  const workers = Array.from({ length: n }, () => new Worker(here));
  const run = (w, msg) => new Promise(res => { w.once('message', res); w.postMessage(msg); });

  async function tournament(tune) {
    const jobs = [];
    let seed = 1;
    for (let i = 0; i < SETS.length; i++) for (let j = i + 1; j < SETS.length; j++)
      for (let k = 0; k < matches; k++) jobs.push([SETS[i].id, SETS[j].id, seed++]);
    const chunks = workers.map((_, i) => jobs.filter((_, j) => j % n === i));
    const results = (await Promise.all(workers.map((w, i) => run(w, { tune, jobs: chunks[i] })))).flat();
    const score = {}, games = {}, pair = {};
    for (const [a, b, w] of results) {
      games[a] = (games[a] || 0) + 1; games[b] = (games[b] || 0) + 1;
      const sa = w === -1 ? 0.5 : w === 0 ? 1 : 0;           // a draw is half a win
      score[a] = (score[a] || 0) + sa; score[b] = (score[b] || 0) + 1 - sa;
      const key = a + '|' + b; pair[key] = (pair[key] || 0) + sa;
    }
    const rate = Object.fromEntries(SETS.map(s => [s.id, score[s.id] / games[s.id]]));
    return { rate, pair };
  }

  const balance = JSON.parse(readFileSync(new URL('balance.json', DATA)));
  const tune = { ...balance.tune };
  let res, iter = 0;
  const t0 = Date.now();
  for (; iter < maxIter; iter++) {
    res = await tournament(tune);
    const out = SETS.filter(s => res.rate[s.id] > B.HIGH || res.rate[s.id] < B.LOW);
    console.log(`\niteration ${iter + 1}: ${((Date.now() - t0) / 1000).toFixed(0)} s, ${out.length} sets outside ${B.LOW * 100}-${B.HIGH * 100}%`);
    printTable(SETS, res.rate, tune);
    if (!out.length) break;
    for (const s of out) {
      // the further outside, the bigger the step
      const k = res.rate[s.id] > B.HIGH ? 1 - B.STEP * (1 + (res.rate[s.id] - B.HIGH) * 4) : 1 + B.STEP * (1 + (B.LOW - res.rate[s.id]) * 4);
      for (const id of [...s.abilities, s.ultimate, s.passive]) tune[id] = +((tune[id] ?? 1) * k).toFixed(3);
    }
  }
  if (iter === maxIter) res = await tournament(tune), console.log('\nfinal check'), printTable(SETS, res.rate, tune);

  // save: tuning, final scores, win rates
  applyTune(tune, {});
  const calibration = calibrate(SETS, ABILITIES);
  applyTune(tune, calibration);
  const scores = Object.fromEntries(RAW_ABILITIES.map(a => [a.id, +abilityScore(ABILITIES[a.id]).toFixed(1)]));
  writeFileSync(new URL('balance.json', DATA), JSON.stringify({ note: balance.note, matchesPerPair: matches, iterations: iter + 1,
    date: new Date().toISOString().slice(0, 10), tune, calibration, scores, winRates: Object.fromEntries(Object.entries(res.rate).map(([k, v]) => [k, +v.toFixed(3)])) }, null, 1) + '\n');
  const raw = RAW_ABILITIES.map(a => ({ ...a, powerScore: scores[a.id] }));
  writeFileSync(new URL('abilities.json', DATA), '[\n' + raw.map(a => JSON.stringify(a)).join(',\n') + '\n]\n');
  console.log(`\nsaved src/data/balance.json and powerScore in abilities.json (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  for (const w of workers) w.terminate();
}

function printTable(SETS, rate, tune) {
  for (const s of [...SETS].sort((a, b) => rate[b.id] - rate[a.id])) {
    const r = rate[s.id], bar = '#'.repeat(Math.round(r * 40));
    const mark = r > B.HIGH ? ' HIGH' : r < B.LOW ? ' LOW' : '';
    console.log(`${s.id.padEnd(16)} ${(r * 100).toFixed(1).padStart(5)}%  x${(tune[s.ultimate] ?? 1).toFixed(2)}  ${bar}${mark}`);
  }
}
