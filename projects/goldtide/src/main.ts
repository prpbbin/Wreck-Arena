// GOLDTIDE: boot, the game modes (on land, at sea, boarding a deck) and the frame loop.
import * as THREE from 'three';
import { initGfx, cam, updateCamera, render, scene, vcMat, CAM_FWD_FLAT, autoQuality, setMood, watchFps, day, type Quality } from './gfx';
import { buildWorld, updateWorld, islands, nearestIsland, type Island } from './world';
import { initFx, updateFx, updateCoins, clearFx, floatText, ambient, fxFire } from './fx';
import { updateSlices, clearSlices } from './slice';
import { initInput, input, take } from './input';
import { G, newGame, load, save, setCloud, hasAnySave, crewMax, activeCrew, rank, DAY_SECONDS } from './state';
import { updateUnits, updateProjs, updateTimers, setTime, clearUnits, clearProjs, clearTimers, units, spawnEnemy, type Unit } from './combat';
import { initShips, player as pship, updateShips, playerFire, nearestDock, boardable, setFrozen, sink, applyPlayerShip, takeStorm, toWorld, shipEvents, type Ship, removeShip, ships } from './ships';
import { P, placePlayer, updatePlayerLand, updatePlayerShipRig, tickCooldowns, swapNext, swapTo, seaSkill, stickWorld, crewSay } from './skills';
import { updateBossFx, activeBoss, clearBoss } from './bosses';
import { updateCharges } from './beasts';
import { enterIsland, leaveIsland, updateIsland, updateTraffic, landContext, events, refreshJobs, addGold, addHeat, resetRank, here } from './missions';
import { initUI, ui, updateHUD, setAction, openPanel, toast, makePortraits, showTitle, loadSettings } from './ui';
import { SET, startMusic, setFight, unlockAudio, sfx, say } from './audio';
import { SHAPES } from './world';
import { rand, pick, dist, fmt } from './util';

declare global { interface Window { Platform?: any; __G?: any; } }

const canvas = document.getElementById('gl') as HTMLCanvasElement;
let deckShip: Ship | null = null, deckChest: THREE.Mesh | null = null, deckDone = false;
const isl = (id: string) => islands.find(i => i.def.id === id)!;

// ---------- modes ----------

function landAt(is: Island) {
  leaveIsland();
  clearProjs();
  G.mode = 'land';
  setFrozen(false);
  // the ship waits beside the pier
  pship.x = is.dock.mx; pship.z = is.dock.mz; pship.a = Math.PI / 2 - is.dock.a; pship.speed = 0;
  const d = is.dock;
  placePlayer(d.x + Math.cos(d.a) * 7, d.z + Math.sin(d.a) * 7, is, null, Math.atan2(-Math.cos(d.a), -Math.sin(d.a)));
  enterIsland(is);
  cam.viewGoal = 24;
  toast(is.def.name + (is.def.faction !== 'none' ? ' · ' + is.def.about : ''), 3.5);
}

function setSail() {
  leaveIsland();
  G.mode = 'sea';
  placePlayer(pship.x, pship.z, null, null, pship.a);
  cam.viewGoal = 46;
  sfx.sail();
}

function board(s: Ship) {
  G.mode = 'deck';
  deckShip = s; deckDone = false;
  setFrozen(true);
  s.speed = 0; pship.speed = 0;
  // the two ships side by side
  const p = toWorld(s, 0, -s.len * 0.25);
  placePlayer(p.x, p.z, null, s, s.a);
  const lvl = Math.max(1, s.level);
  const f = s.faction === 'none' ? 'gulls' : s.faction;
  for (let i = 0; i < s.crew; i++) {
    const q = toWorld(s, rand(-s.w / 2 + 1, s.w / 2 - 1), rand(-s.len * 0.1, s.len * 0.33));
    const e = spawnEnemy(pick(['cutlass', 'cutlass', 'musket', lvl > 1 ? 'bomber' : 'cutlass', lvl > 2 ? 'brute' : 'cutlass'] as const), f, q.x, q.z, null, lvl, { ship: s });
    e.alert = true; e.home = null;
  }
  if (s.role === 'treasure' || s.cargo > 3000) {
    const q = toWorld(s, 0, s.len * 0.3);
    const cpt = spawnEnemy('officer', f, q.x, q.z, null, lvl + 1, { ship: s, name: s.captain || 'Captain of the ' + s.name, hpMul: 3 });
    cpt.alert = true; cpt.home = null;
  }
  cam.viewGoal = 22;
  crewSay(activeCrew().id, 'swap', true);
  toast('Boarding the ' + s.name + '! Beat the crew, take the chest.', 3);
}

function leaveDeck() {
  const s = deckShip;
  deckShip = null;
  if (deckChest) { scene.remove(deckChest); deckChest = null; }
  clearUnits(u => u === P);
  setFrozen(false);
  if (s && s.alive) { s.looted = true; sink(s, false); }
  setSail();
}

function updateDeck() {
  if (!deckShip || !P) return;
  const foes = units.filter(u => u.team === 1 && !u.dead).length;
  if (!foes && !deckChest && !deckDone) {
    deckDone = true;
    const s = deckShip;
    const p = toWorld(s, 0, 0);
    deckChest = new THREE.Mesh(SHAPES.chest(), vcMat);
    deckChest.position.set(p.x, s.obj.position.y + s.deckY, p.z);
    deckChest.rotation.y = s.a;
    scene.add(deckChest);
    toast('The deck is yours. Open the chest!');
  }
}

function deckContext() {
  if (!deckChest || !P || !deckShip) return null;
  if (dist(P.x, P.z, deckChest.position.x, deckChest.position.z) > 3) return null;
  return {
    label: 'OPEN CHEST', fn: () => {
      const s = deckShip!;
      const v = s.cargo;
      addGold(v, new THREE.Vector3(deckChest!.position.x, deckChest!.position.y + 3, deckChest!.position.z), true);
      G.stats.heists++;
      toast(`Heist done: ${fmt(v)} gold from the ${s.name}`, 3.5);
      if (s.role === 'treasure') addHeat(2); else if (s.faction === 'navy' || s.role === 'trade') addHeat(0.5);
      s.looted = true; s.cargo = 0;
      crewSay(activeCrew().id, 'gold', true);
      scene.remove(deckChest!); deckChest = null;
      setTimeout(() => { if (G.mode === 'deck') leaveDeck(); }, 1200);
    },
  };
}

// all crew knocked out, or the ship sunk
function wipe(why: string) {
  const lost = Math.floor(G.gold * 0.3);
  G.gold -= lost;
  for (const c of G.crew) { c.ko = false; c.hp = crewMax(c) * 0.5; }
  G.ship.hp = Math.max(G.ship.hp, pship.max * 0.5); pship.hp = G.ship.hp;
  G.heat = Math.max(0, G.heat - 1);
  if (deckShip) { deckShip = null; if (deckChest) scene.remove(deckChest); deckChest = null; }
  clearUnits(); clearProjs(); clearTimers(); clearBoss();
  G.active = 0;
  landAt(isl(G.lastHub));
  toast(`${why} You lost ${fmt(lost)} gold. Bank your gold to keep it safe.`, 5);
  sfx.deny();
  save();
}
events.sail = setSail;
shipEvents.onPlayerSunk = () => setTimeout(() => wipe('Your ship sank.'), 600);

// ---------- frame ----------

let last = performance.now(), t = 0, saveT = 0, koT = 0, titleA = 0;
const goal = new THREE.Vector3();

function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now; t += dt;
  setTime(t);

  if (G.mode === 'title') {
    day.clock = 17.6;   // golden hour behind the title
    titleA += dt * 0.05;
    const g = isl('gilly');
    cam.goal.set(g.def.x + Math.cos(titleA) * 40, 0, g.def.z + Math.sin(titleA) * 40);
    cam.viewGoal = 50;
    updateShips(dt, t, null);
    updateTraffic(dt);
  } else if (!ui.paused) step(dt);

  atmosphere(dt);
  updateSlices(dt);
  updateFx(dt);
  updateCamera(dt);
  updateWorld(t, cam.target.x, cam.target.z, cam.viewH);
  render(t, dt);
  updateHUD(dt);
  requestAnimationFrame(frame);
}

function step(dt: number) {
  G.playTime += dt;
  G.clock += dt * 24 / DAY_SECONDS;
  if (G.clock >= 24) { G.clock -= 24; G.day++; }
  day.clock = G.clock;
  updateTimers(dt);
  tickCooldowns(dt);
  const mode = G.mode;

  if (take('swap')) swapNext();
  if (take('map')) openPanel('map');

  let steer: { x: number; z: number; mag: number } | null = null;
  if (mode === 'land' || mode === 'deck') updatePlayerLand(dt);
  else if (mode === 'sea') {
    steer = stickWorld();
    if (input.held.a || take('a')) playerFire();
    if (take('b')) { const c = activeCrew(); if (c.cd[1] <= 0 && seaSkill(1)) c.cd[1] = 6; else sfx.deny(); }
    if (take('c')) { const c = activeCrew(); if (c.cd[2] <= 0 && seaSkill(2)) c.cd[2] = 16; else sfx.deny(); }
    updatePlayerShipRig(dt);
    const storm = takeStorm();
    if (storm > 0) { pship.hp -= storm * 25; G.ship.hp = pship.hp; cam.hurt = 0.6; if (Math.random() < 0.05) toast('The Maelstrom! Turn back!'); if (pship.hp <= 0) shipEvents.onPlayerSunk(); }
  }

  updateUnits(dt, t);
  updateCharges(dt);
  updateProjs(dt);
  updateBossFx(dt);
  updateShips(dt, t, steer);
  if (mode === 'land') updateIsland(dt);
  if (mode === 'deck') updateDeck();
  updateTraffic(dt);

  // gold pickup
  const cx = mode === 'sea' ? pship.x : P?.x ?? 0, cz = mode === 'sea' ? pship.z : P?.z ?? 0, cy = mode === 'sea' ? 1 : P?.y ?? 1;
  const got = updateCoins(dt, cx, cy, cz, mode === 'sea' ? 14 : 5);
  if (got) addGold(got);

  // knocked out: switch to the next crew member, or everyone is down
  if (P && P.dead && mode !== 'sea') {
    const c = activeCrew();
    if (!c.ko) { c.ko = true; c.hp = 0; crewSay(c.id, 'ko', true); koT = 0.8; }
    koT -= dt;
    if (koT <= 0) {
      const next = G.crew.findIndex(x => !x.ko);
      if (next >= 0) swapTo(next, true);
      else { wipe('Your whole crew was knocked out.'); return; }
    }
  }

  // action button
  let ctx: { label: string; fn: () => void } | null = null;
  if (mode === 'land') ctx = landContext();
  else if (mode === 'deck') ctx = deckContext();
  else if (mode === 'sea') {
    const b = boardable();
    if (b) ctx = { label: 'BOARD', fn: () => board(b) };
    else {
      const d = nearestDock(28);
      if (d) ctx = { label: 'LAND · ' + d.def.name, fn: () => landAt(d) };
    }
  }
  setAction(ctx?.label ?? null);
  if (take('act') && ctx) ctx.fn();

  // camera follows the player or the ship (looking a bit ahead at sea)
  if (mode === 'sea') goal.set(pship.x + Math.sin(pship.a) * pship.speed * 0.5, 0, pship.z + Math.cos(pship.a) * pship.speed * 0.5);
  else if (P) goal.set(P.x, P.y, P.z);
  cam.goal.copy(goal);

  // music gets busier in a fight
  const fight = units.some(u => u.team === 1 && !u.dead && u.alert) || ships.some(s => s.alive && s.aggro && s.team === 1 && dist(s.x, s.z, pship.x, pship.z) < 60);
  setFight(fight ? 1 : 0);

  saveT += dt;
  if (saveT > 30) { saveT = 0; save(); }
}

// light mood, floating motes and embers from the place around the camera
const MOOD_OF: Record<string, string> = { ashjaw: 'volcano', bones: 'volcano', hollowtide: 'drowned', gallows: 'drowned', kettle: 'swamp', crownhold: 'royal' };
let moodT = 0;
function atmosphere(dt: number) {
  const x = cam.target.x, z = cam.target.z;
  moodT -= dt;
  const near = nearestIsland(x, z);
  if (moodT <= 0) {
    moodT = 0.5;
    const R = Math.hypot(x, z);
    setMood(R > 690 ? 'storm' : near.d < 70 ? (MOOD_OF[near.island.def.id] ?? 'tropic') : 'tropic');
  }
  const kind = near.d < 40 && MOOD_OF[near.island.def.id] === 'volcano' ? 'volcano' : G.mode === 'sea' ? 'sea' : 'land';
  ambient(dt, x, z, kind, cam.viewH);
  if (near.d < cam.viewH) for (const f of near.island.fires) {
    if (Math.abs(f.x - x) < cam.viewH && Math.abs(f.z - z) < cam.viewH && Math.random() < dt * 8) fxFire(f.x, f.y + 0.6, f.z);
  }
  if (G.mode !== 'title') watchFps(dt, q => toast('Graphics set to ' + q.toUpperCase() + ' to keep the game smooth.'));
}

// ---------- boot ----------

async function boot() {
  loadSettings();
  const local = /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname) || location.protocol === 'file:';
  if (window.Platform && !local) {
    const me = await window.Platform.boot({ quiet: true });
    if (!me) { document.getElementById('loading')?.remove(); return; }
    setCloud(window.Platform.cloud('goldtide'));
    window.Platform.back(() => {
      if (G.mode === 'title') window.Platform.home();
      else if (ui.panel) { if (ui.panel === 'pause') { ui.paused = false; document.getElementById('panel')!.classList.add('hide'); ui.panel = ''; } else openPanel('pause'); }
      else openPanel('pause');
    });
  }
  initGfx(canvas, SET.quality === 'auto' ? autoQuality() : SET.quality);
  buildWorld();
  initFx();
  initShips();
  initInput(document.getElementById('ctl')!);
  initUI();
  makePortraits();
  ui.onTitle = async (k) => {
    if (k === 'continue' && await load()) { /* loaded */ } else newGame();
    applyPlayerShip();
    pship.hp = G.ship.hp || pship.max;
    refreshJobs(true);
    G.mode = 'land';
    landAt(isl(G.lastHub));
    resetRank();
    startMusic();
    if (k === 'new') {
      setTimeout(() => say(['Gold. That is all that matters out here. Let us get rich.', 'Золото. Только оно здесь и важно. Давай разбогатеем.'],
        { name: 'Kai Mori', pitch: 0.8, rate: 1, color: 0xff4a4a }, { force: true }), 800);
      setTimeout(() => toast('Move with the left stick. Hit the tavern sign to find work.', 5), 4000);
    }
  };
  ui.onQuit = () => { clearUnits(); leaveIsland(); clearProjs(); clearTimers(); G.mode = 'title'; showTitle(true); };
  ui.onResume = () => {};
  addEventListener('keydown', e => {
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (G.mode === 'title') return;
      if (ui.panel) { document.getElementById('panel')!.classList.add('hide'); ui.panel = ''; ui.paused = false; } else openPanel('pause');
    }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode !== 'title' && !ui.panel) { openPanel('pause'); save(); } });
  addEventListener('pointerdown', () => unlockAudio(), { once: true });

  // keep the save across reloads in local testing too
  const saved = await hasAnySave();
  document.getElementById('loading')?.remove();
  showTitle(saved);
  requestAnimationFrame(frame);
  window.__G = { G, units, ships, pship, islands, landAt, setSail, board, P: () => P, openPanel, addGold, spawnEnemy, cam };
  const q = new URLSearchParams(location.search);
  if (q.get('auto')) { ui.onTitle('new'); document.getElementById('title')!.classList.add('hide'); }
}
boot();

void floatText; void rank; void CAM_FWD_FLAT; void clearFx; void clearSlices; void removeShip; void activeBoss;
