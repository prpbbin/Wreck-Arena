// The work of a pirate: enemy camps, bounties, contracts, the Gold Ledger rivals, recruiting the crew,
// treasure maps, the wanted level, sea traffic, and what the action button does where you stand.
import * as THREE from 'three';
import { ISLANDS, FIRST, LAST, EPITHET, CLIENT_LINES, LEDGER, crewById, bossById, FACTIONS, RUMORS, type Line } from './data';
import { G, recruit, rank, worth, crewMax, type Job } from './state';
import { units, hooks, spawnEnemy, makeUnit, removeUnit, clearUnits, time, type Unit, enemyLook } from './combat';
import { islands, type Island, type Prop, SHAPES } from './world';
import { spawnBoss, bossDefeated, activeBoss, clearBoss } from './bosses';
import { spawnBeast, beastDied, nightBonus } from './beasts';
import { BEASTS, type BeastKind } from './creature';
import { ships, player as pship, spawnTrader, spawnPatrol, spawnHunter, spawnTreasure, type Ship, shipEvents } from './ships';
import { P, crewSay } from './skills';
import { dropCoins, floatText, fxMagic, ring, burst } from './fx';
import { sfx, say } from './audio';
import { scene, cam, vcMat, shake, flat, GEO } from './gfx';
import { PAL } from './palette';
import { rand, randi, pick, dist, fmt } from './util';
import { toast, openPanel } from './ui';

export let here: Island | null = null;       // island the player is walking on

// ---------- jobs ----------

const jobIslands = () => ISLANDS.filter(i => i.camps > 0 && !i.hub);
const nameOf = () => `${pick(FIRST)} ${pick(LAST)} "${pick(EPITHET)}"`;

export function refreshJobs(force = false) {
  if (!force && G.playTime - G.jobsT < 300 && G.jobs.length) return;
  G.jobsT = G.playTime;
  G.jobs = G.jobs.filter(j => j.taken && !j.done && !j.failed);
  const has = (t: Job['type']) => G.jobs.filter(j => j.type === t).length;
  while (has('bounty') < 5) {
    const is = pick(jobIslands());
    G.jobs.push({ id: 'b' + Math.random().toString(36).slice(2, 8), type: 'bounty', name: nameOf(), island: is.id, faction: is.faction,
      reward: Math.round((500 + is.danger * 750) * rand(0.8, 1.35) / 50) * 50, taken: false, done: false });
  }
  while (has('contract') < 3) {
    const is = pick(ISLANDS.filter(i => i.houses > 1 && !i.hub && i.id !== 'kettle'));
    G.jobs.push({ id: 'c' + Math.random().toString(36).slice(2, 8), type: 'contract', name: `${pick(['Merchant', 'Banker', 'Judge', 'Officer', 'Smuggler'])} ${pick(LAST)}`,
      island: is.id, faction: is.faction, client: String(randi(0, CLIENT_LINES.length - 1)),
      reward: Math.round(is.danger * 1500 * rand(0.9, 1.4) / 50) * 50, taken: false, done: false });
  }
  // Ledger rivals who are not bosses: always on the board until beaten
  const LRIV: Record<string, string> = { hask: 'crownhold', pell: 'gallows', abbot: 'bones', sally: 'saltmarrow', tobbin: 'coral' };
  for (const r of LEDGER) {
    if (r.boss || G.fallen.includes(r.id) || G.jobs.some(j => j.rival === r.id)) continue;
    const is = ISLANDS.find(i => i.id === LRIV[r.id])!;
    G.jobs.push({ id: 'l' + r.id, type: 'ledger', name: r.name, island: is.id, faction: is.faction, reward: Math.round(r.fortune * 0.3), taken: false, done: false, rival: r.id });
  }
}
export function takeJob(j: Job) {
  if (G.jobs.filter(x => x.taken && !x.done && !x.failed).length >= 4) { toast('You can hold 4 jobs at once.'); sfx.deny(); return false; }
  j.taken = true; sfx.ui();
  if (j.type === 'contract') say(CLIENT_LINES[+(j.client ?? 0)], { name: 'Client', pitch: 0.7, rate: 0.9 }, { force: true });
  return true;
}
export const activeJobs = () => G.jobs.filter(j => j.taken && !j.done && !j.failed);

function payJob(j: Job, u: Unit) {
  j.done = true;
  addGold(j.reward, new THREE.Vector3(u.x, u.y + 3, u.z), true);
  if (j.type === 'bounty') { G.stats.bounties++; toast(`Head claimed: ${j.name}. +${fmt(j.reward)} gold`); }
  if (j.type === 'contract') { G.stats.contracts++; addHeat(0.6); toast(`Contract done: ${j.name}. +${fmt(j.reward)} gold`); }
  if (j.type === 'ledger' && j.rival) {
    G.fallen.push(j.rival);
    toast(`${j.name} falls off the Gold Ledger! +${fmt(j.reward)} gold`, 4);
  }
  crewSay(G.crew[G.active].id, 'gold', true);
}

// ---------- gold, heat, ledger ----------

let lastRank = 99;
export function addGold(n: number, at?: THREE.Vector3, big = false) {
  n = Math.round(n);
  if (n <= 0) return;
  G.gold += n; G.stats.earned += n;
  if (at) floatText(at, '+' + fmt(n), big ? 'gold big' : 'gold');
  if (big) { sfx.bigcoin(); cam.gold = 1; } else sfx.coin();
  checkRank();
}
export function checkRank() {
  const r = rank();
  if (r < lastRank && lastRank !== 99) {
    toast(`You climbed to #${r} on the Gold Ledger!`, 4);
    sfx.level();
    if (r === 1 && !G.ended) { G.ended = true; later(2.5, () => openPanel('ending')); }
  }
  lastRank = r;
}
export function resetRank() { lastRank = 99; checkRank(); }
import { later } from './combat';

export function addHeat(v: number) {
  const before = Math.floor(G.heat);
  G.heat = Math.min(5, G.heat + v); G.heatT = 0;
  if (Math.floor(G.heat) > before && Math.floor(G.heat) >= 2) toast('Wanted level up. The Admiralty sends hunters.');
}

// ---------- island life: camps, targets, recruits, townsfolk, bosses ----------

const islandUnits: Unit[] = [];
const xMarks: THREE.Object3D[] = [];

export function enterIsland(is: Island) {
  here = is;
  if (is.def.hub) G.lastHub = is.def.id;
  for (const c of is.camps) c.active = false;
  for (const dn of is.dens) dn.active = false;
  // recruit candidates waiting at their spots
  for (const s of is.spots) {
    if (s.kind !== 'recruit' || G.crew.some(c => c.id === s.id)) continue;
    const d = crewById(s.id!);
    const u = makeUnit({ look: d.look, x: s.x, z: s.z, team: 2, kind: 'npc', hp: 1, speed: 0, island: is, name: d.name + ' (' + d.title + ')' });
    u.face = is.dock.a; u.home = { x: s.x, z: s.z, r: 0 };
    islandUnits.push(u);
  }
  // townsfolk walk around hubs and towns
  const folks = is.def.hub ? 9 : Math.min(4, Math.floor(is.def.houses / 3));
  for (let i = 0; i < folks; i++) {
    const a = is.dock.a + rand(-1, 1), p = is.pos(a, rand(0.3, 0.7));
    if (is.groundY(p.x, p.z) === null) continue;
    const look = enemyLook('none', 'cutlass', Math.random());
    look.weapon = 'none'; look.hat = Math.random() < 0.3 ? 'cap' : 'none'; look.shirt = pick([0xf2e6cc, 0x6aa0e0, 0xe07a6a, 0x8ad07a, 0xe0c06a]);
    const u = makeUnit({ look, x: p.x, z: p.z, team: 2, kind: 'npc', hp: 1, speed: 2, island: is });
    u.home = { x: p.x, z: p.z, r: 12 };
    islandUnits.push(u);
  }
  // treasure map marks
  for (const m of G.maps) if (m.island === is.def.id) {
    const g = new THREE.Group();
    for (const r of [0.8, -0.8]) { const b = new THREE.Mesh(GEO.box, flat(0xe0303a)); b.scale.set(2.2, 0.08, 0.45); b.rotation.y = r; g.add(b); }
    g.position.set(m.x, (is.groundY(m.x, m.z) ?? 1) + 0.06, m.z);
    scene.add(g); xMarks.push(g);
  }
}
export function leaveIsland() {
  clearUnits(u => u === P);
  islandUnits.length = 0;
  for (const m of xMarks) scene.remove(m);
  xMarks.length = 0;
  if (here) { for (const c of here.camps) c.active = false; for (const dn of here.dens) dn.active = false; }
  clearBoss();
  here = null;
}

function campKinds(danger: number) {
  const k: ('cutlass' | 'musket' | 'bomber' | 'brute' | 'officer')[] = ['cutlass', 'cutlass', 'musket'];
  if (danger >= 2) k.push('bomber', 'musket');
  if (danger >= 3) k.push('brute', 'officer');
  if (danger >= 4) k.push('brute', 'officer', 'musket');
  return k;
}

export function updateIsland(dt: number) {
  if (!here || !P) return;
  const is = here, lvl = is.def.danger;
  // camps wake up when you come close
  for (const c of is.camps) {
    if (c.active || (c.cleared && G.playTime - c.cleared < 240)) continue;
    if (dist(P.x, P.z, c.x, c.z) > 34) continue;
    c.active = true;
    const kinds = campKinds(lvl);
    for (let i = 0; i < c.size; i++) {
      const a = (i / c.size) * Math.PI * 2, x = c.x + Math.cos(a) * 4.5, z = c.z + Math.sin(a) * 4.5;
      if (is.groundY(x, z) === null) continue;
      const u = spawnEnemy(pick(kinds), is.def.faction === 'none' ? 'gulls' : is.def.faction, x, z, is, lvl);
      u.camp = c; u.home = { x: c.x, z: c.z, r: 26 };
    }
    // job targets hide in camps
    for (const j of activeJobs()) {
      if (j.island !== is.def.id || j.type === 'contract' || units.some(u => u.job === j.id)) continue;
      const u = spawnEnemy('officer', is.def.faction === 'none' ? 'gulls' : is.def.faction, c.x + 1, c.z + 1, is, lvl + 1,
        { name: j.type === 'ledger' ? j.name : j.name, hpMul: j.type === 'ledger' ? 4 : 2.5 });
      u.job = j.id; u.camp = c; u.home = { x: c.x, z: c.z, r: 26 }; u.gold = 0;
      if (j.type === 'ledger') { u.rig.root.scale.setScalar(1.15); u.dmg *= 1.3; }
    }
  }
  // contract targets walk in town with two guards, and run for the pier when they see you
  for (const j of activeJobs()) {
    if (j.type !== 'contract' || j.island !== is.def.id || units.some(u => u.job === j.id)) continue;
    const a = is.dock.a + Math.PI + rand(-1, 1), p = is.pos(a, 0.45);
    if (is.groundY(p.x, p.z) === null) continue;
    const look = enemyLook(is.def.faction === 'none' ? 'velvet' : is.def.faction, 'officer');
    look.hat = 'top'; look.extras = ['coat', 'belly']; look.extraColor = 0x4a2a6a; look.weapon = 'none';
    const vip = makeUnit({ look, x: p.x, z: p.z, team: 1, kind: 'elite', hp: 140 + lvl * 50, speed: 6.5, faction: is.def.faction, island: is, name: j.name + ' (contract)' });
    vip.job = j.id; vip.ai = { vip: true }; vip.home = null;
    vip.def = undefined;
    for (let i = 0; i < 2; i++) {
      const g = spawnEnemy(i ? 'musket' : 'officer', is.def.faction === 'none' ? 'velvet' : is.def.faction, p.x + rand(-3, 3), p.z + rand(-3, 3), is, lvl);
      g.home = { x: p.x, z: p.z, r: 30 };
    }
  }
  for (const u of units) if (u.ai.vip && !u.dead) vipAI(u, dt);
  // beasts come out of their dens when you get close
  for (const dn of is.dens) {
    if (dn.active || (dn.cleared && G.playTime - dn.cleared < 200)) continue;
    if (dist(P.x, P.z, dn.x, dn.z) > 38) continue;
    dn.active = true;
    const def = BEASTS[dn.kind as BeastKind];
    const night = dn.kind === 'wolf' || dn.kind === 'hound' ? nightBonus() : 0;
    const n = randi(def.group[0], def.group[1]) + night;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, x = dn.x + Math.cos(a) * 3, z = dn.z + Math.sin(a) * 3;
      if (is.groundY(x, z) === null) continue;
      const b = spawnBeast(dn.kind as BeastKind, x, z, is, lvl);
      b.ai.den = dn.id;
    }
  }
  for (const dn of is.dens) {
    if (!dn.active || units.some(u => u.ai.den === dn.id && !u.dead)) continue;
    dn.active = false; dn.cleared = G.playTime;
  }
  // camp cleared?
  for (const c of is.camps) {
    if (!c.active) continue;
    if (units.some(u => u.camp === c && !u.dead)) continue;
    c.active = false; c.cleared = G.playTime;
    dropCoins(c.x, 1.2, c.z, 30 * lvl + randi(0, 40), 1.1);
    toast('Camp cleared.');
  }
  // boss lair
  const bs = is.spots.find(s => s.kind === 'boss');
  if (bs && !activeBoss && !G.fallen.includes(bs.id!) && dist(P.x, P.z, bs.x, bs.z) < bs.r) {
    spawnBoss(bs.id!, is, bs.x, bs.z);
    for (let i = 0; i < 3 + lvl; i++) {
      const a = Math.random() * 6.28, x = bs.x + Math.cos(a) * 9, z = bs.z + Math.sin(a) * 9;
      if (is.groundY(x, z) !== null) { const e = spawnEnemy(pick(campKinds(lvl)), FACTIONS[bossById(bs.id!).faction].id, x, z, is, lvl); e.home = { x: bs.x, z: bs.z, r: 30 }; }
    }
  }
  if (activeBoss && !activeBoss.dead && dist(P.x, P.z, activeBoss.x, activeBoss.z) > 70) {
    // walked away: the boss goes back home and heals
    removeUnit(activeBoss); clearBoss();
    toast('The boss lost sight of you.');
  }
}

function vipAI(u: Unit, dt: number) {
  if (!P || !u.island) return;
  if (!u.ai.run && (u.alert || dist(u.x, u.z, P.x, P.z) < 14)) {
    u.ai.run = true;
    say(['Help! Pirates! Get me to my boat!', 'Помогите! Пираты! К моей лодке!'], { name: u.name ?? 'VIP', pitch: 1.3, rate: 1.3 }, { force: true });
    toast('The target runs for the pier. Catch them!');
  }
  if (u.ai.run) {
    const d = u.island.dock;
    u.face = Math.atan2(d.ex - u.x, d.ez - u.z);
    const x0 = u.x, z0 = u.z;
    u.x += Math.sin(u.face) * u.speed * dt * u.slow; u.z += Math.cos(u.face) * u.speed * dt * u.slow;
    if (u.island.groundY(u.x, u.z) === null) { u.x = x0; u.z = z0; u.face += 1; }
    u.y = u.island.groundY(u.x, u.z) ?? u.y;
    u.anim.speed = 1;
    if (dist(u.x, u.z, d.ex, d.ez) < 3) {
      const j = G.jobs.find(j => j.id === u.job);
      if (j) j.failed = true;
      toast('The target escaped by boat. Contract failed.', 3);
      sfx.deny();
      removeUnit(u);
    }
  }
}

// ---------- kills and props ----------

hooks.onKill = (u: Unit) => {
  if (u.beast) beastDied(u);
  if (u.job) {
    const j = G.jobs.find(j => j.id === u.job);
    if (j && !j.done) payJob(j, u);
  }
  if (u.kind === 'boss' && u.bossId) {
    if (u.bossId === 'vexduel') {
      // Vex does not die: he laughs and joins
      u.dead = false; u.hp = 1; u.team = 2; u.anim.ko = false; u.kind = 'npc';
      recruit('vex');
      say(['Ha! Fine. You win. I am in.', 'Ха! Ладно. Твоя взяла. Я с вами.'], { name: 'Vex Calloway', pitch: 0.95, rate: 0.95, color: 0x3a8aff }, { force: true });
      toast('Vex Calloway joined the crew!', 4); sfx.level();
      clearBoss();
      later(2, () => removeUnit(u));
      return;
    }
    const b = bossById(u.bossId);
    bossDefeated(u);
    G.fallen.push(b.id);
    const prize = Math.round(b.fortune * 0.25);
    dropCoins(u.x, u.y + 1, u.z, Math.round(prize * 0.1), u.y + 0.1);
    addGold(prize * 0.9, new THREE.Vector3(u.x, u.y + 4, u.z), true);
    toast(`${b.name} has fallen! You take ${fmt(prize)} gold from the treasury.`, 5);
    // the gang loses its grip: kill everyone left around
    for (const v of units) if (v.team === 1 && !v.dead && v.faction === b.faction) v.hp = Math.min(v.hp, 1);
  }
  if (u.faction === 'navy') addHeat(0.15);
};

hooks.onPropCut = (p: Prop) => {
  if (p.tag === 'cage' && !G.crew.some(c => c.id === 'bo')) {
    recruit('bo');
    const npc = units.find(u => u.team === 2 && u.name?.startsWith('Bo Tusk'));
    say(['Free! Bo is free! Bo goes with you.', 'Свободен! Бо свободен! Бо идёт с вами.'], { name: 'Bo Tusk', pitch: 0.5, rate: 0.85, color: 0x9a9aa8 }, { force: true });
    toast('Bo Tusk joined the crew!', 4); sfx.level();
    if (npc) { fxMagic(npc.x, npc.y + 1, npc.z, 0xffffff, 20); later(1.5, () => removeUnit(npc)); }
  }
  if (here?.def.hub && (p.kind === 'house' || p.kind === 'tavern' || p.kind === 'bank')) addHeat(0.3);
};

// ---------- sea: traffic, heists, sinking ----------

let trafficT = 0, treasureT = 60, hunterT = 0;
export function updateTraffic(dt: number) {
  trafficT -= dt; treasureT -= dt; hunterT -= dt;
  const traders = ships.filter(s => s.role === 'trade' && s.alive).length;
  if (trafficT <= 0) {
    trafficT = 5;
    if (traders < 7) spawnTrader({ x: pship.x, z: pship.z });
    // gang patrols near their islands
    for (const is of islands) {
      if (is.def.faction === 'none' || is.def.faction === 'navy' || G.fallen.includes(is.def.boss ?? '-')) continue;
      if (dist(is.def.x, is.def.z, pship.x, pship.z) > 260) continue;
      if (ships.some(s => s.role === 'patrol' && s.home === is && s.alive)) continue;
      if (ships.filter(s => s.role === 'patrol' && s.alive).length >= 3) break;
      spawnPatrol(is);
    }
  }
  if (treasureT <= 0) {
    treasureT = 260;
    if (!ships.some(s => s.role === 'treasure' && s.alive)) { spawnTreasure(); toast('Rumor: a royal treasure galleon left Crownhold.', 4); }
  }
  // wanted level: the Admiralty sends hunters
  const want = Math.max(0, Math.floor(G.heat) - 1);
  const hunters = ships.filter(s => s.role === 'hunt' && s.alive).length;
  if (hunterT <= 0 && hunters < Math.min(3, want) && G.mode === 'sea') { hunterT = 25; spawnHunter(Math.floor(G.heat)); toast('Navy hunters on your trail!'); }
  // heat cools down
  G.heatT += dt;
  if (G.heatT > 60 && G.heat > 0) { G.heat = Math.max(0, G.heat - dt / 45); }
}

shipEvents.onAttackNeutral = (s: Ship) => { addHeat(s.faction === 'navy' ? 1 : 0.5); };
shipEvents.onSunk = (s: Ship, cut: boolean) => {
  if (s.faction === 'navy') addHeat(0.6);
  if (cut) crewSay('kai', 'kill', true);
};

// ---------- treasure maps ----------
export function buyMap() {
  const cands = islands.filter(i => !i.def.hub && i.def.id !== 'crownhold');
  const is = pick(cands);
  for (let k = 0; k < 60; k++) {
    const p = is.pos(Math.random() * 6.28, rand(0.2, 0.8));
    if (is.groundY(p.x, p.z) === null) continue;
    if (is.props.some(pr => dist(pr.x, pr.z, p.x, p.z) < pr.r + 1.5)) continue;
    const value = Math.round(rand(1500, 5000) * (1 + is.def.danger * 0.4) / 50) * 50;
    G.maps.push({ island: is.def.id, x: p.x, z: p.z, value });
    return is.def.name;
  }
  return null;
}

// ---------- the action button ----------
export interface Ctx { label: string; fn: () => void; }
export function landContext(): Ctx | null {
  if (!P || !here || P.dead) return null;
  const is = here;
  for (const m of G.maps) if (m.island === is.def.id && dist(P.x, P.z, m.x, m.z) < 2.5) {
    return { label: 'DIG', fn: () => {
      G.maps.splice(G.maps.indexOf(m), 1);
      const ch = new THREE.Mesh(SHAPES.chest(), vcMat);
      ch.position.set(m.x, (is.groundY(m.x, m.z) ?? 1) - 1, m.z); scene.add(ch);
      burst(m.x, 1, m.z, PAL.sandDark, 20, { speed: 5, up: 6, size: 0.4, life: 0.8 });
      sfx.wood();
      later(0.5, () => { ch.position.y += 1; dropCoins(m.x, 2, m.z, Math.round(m.value * 0.3), 1.1); addGold(m.value * 0.7, new THREE.Vector3(m.x, 4, m.z), true); toast(`Treasure! ${fmt(m.value)} gold`); });
      later(8, () => scene.remove(ch));
      const xm = xMarks.find(x => dist(x.position.x, x.position.z, m.x, m.z) < 0.5); if (xm) scene.remove(xm);
    } };
  }
  for (const s of is.spots) {
    if (dist(P.x, P.z, s.x, s.z) > s.r) continue;
    switch (s.kind) {
      case 'dock': return { label: 'SET SAIL', fn: () => events.sail() };
      case 'tavern': return { label: 'TAVERN', fn: () => openPanel('tavern') };
      case 'bank': return { label: 'BANK', fn: () => openPanel('bank') };
      case 'shipyard': return { label: 'SHIPYARD', fn: () => openPanel('shipyard') };
      case 'recruit': {
        if (G.crew.some(c => c.id === s.id)) break;
        const d = crewById(s.id!);
        if (d.recruit.how === 'pay') return { label: `HIRE ${fmt(d.recruit.cost!)}`, fn: () => hirePaid(s.id!) };
        if (d.recruit.how === 'duel') return { label: 'DUEL', fn: () => startDuel(s.x, s.z) };
        if (d.recruit.how === 'free') return { label: 'CUT THE CAGE', fn: () => toast('Hit the cage to break it.') };
      }
    }
  }
  return null;
}
function hirePaid(id: string) {
  const d = crewById(id);
  if (G.gold < d.recruit.cost!) { toast(`${d.name} wants ${fmt(d.recruit.cost!)} gold. You have ${fmt(G.gold)}.`); sfx.deny(); say(d.lines.swap[0], { name: d.name, pitch: d.pitch, rate: d.rate }, { force: true }); return; }
  G.gold -= d.recruit.cost!;
  recruit(id);
  const npc = units.find(u => u.team === 2 && u.name?.startsWith(d.name));
  if (npc) { fxMagic(npc.x, npc.y + 1, npc.z, d.color, 20); later(1, () => removeUnit(npc)); }
  toast(`${d.name} joined the crew!`, 4); sfx.level();
  say(d.lines.swap[0], { name: d.name, pitch: d.pitch, rate: d.rate, color: d.color }, { force: true });
}
function startDuel(x: number, z: number) {
  if (activeBoss || !here) return;
  const npc = units.find(u => u.team === 2 && u.name?.startsWith('Vex'));
  if (npc) removeUnit(npc);
  spawnBoss('vexduel', here, x, z);
}

// main.ts fills these in
export const events = { sail: () => {}, wipe: () => {} };

// ---------- guidance: one line telling what to do next ----------
export function objective(): string {
  const jobs = activeJobs();
  if (G.stats.bounties + G.stats.contracts === 0 && !jobs.length) return 'Find work at the tavern in Port Gilly';
  if (jobs.length) {
    const j = jobs[0], is = ISLANDS.find(i => i.id === j.island)!;
    return `${j.type === 'contract' ? 'Contract' : j.type === 'ledger' ? 'Ledger rival' : 'Bounty'}: ${j.name} on ${is.name}`;
  }
  const notHired = ['dora', 'vex', 'brine', 'bo'].filter(id => !G.crew.some(c => c.id === id));
  if (notHired.length && G.stats.bounties >= 1) {
    const d = crewById(notHired[0]);
    const is = ISLANDS.find(i => i.recruit === d.id)!;
    return `Recruit ${d.name} on ${is.name}`;
  }
  const rows = LEDGER.filter(r => !G.fallen.includes(r.id) && r.fortune > worth()).sort((a, b) => a.fortune - b.fortune);
  if (rows[0]) return `Next on the Ledger: ${rows[0].name} (${fmt(rows[0].fortune)})`;
  return 'You are the richest pirate of the sea';
}

export const rumor = () => pick(RUMORS);
export { fmt };
