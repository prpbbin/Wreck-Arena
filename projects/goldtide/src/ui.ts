// Interface over the canvas: HUD (crew, gold, ledger rank, wanted level, minimap, boss bar), the action
// buttons, and the panels (tavern, bank, shipyard, crew, ledger, map, settings, title, ending).
import * as THREE from 'three';
import { renderer, setQuality, autoQuality, quality, lastFps } from './gfx';
import { createCharacter, animate } from './character';
import { CREW, ISLANDS, FACTIONS, LEDGER, crewById, bossById, TAVERN_LINES, WORLD_R } from './data';
import { G, crewMax, rank, ledgerRows, worth, SHIP_HP, SHIP_COST, SKILL_COST, save, recruit, isNight } from './state';
import { islands } from './world';
import { ships, player as pship, applyPlayerShip } from './ships';
import { P, swapTo, cdMax, crewSay } from './skills';
import { activeBoss } from './bosses';
import { refreshJobs, takeJob, activeJobs, objective, buyMap, rumor, here, checkRank } from './missions';
import { SET, sfx, applyVolume, say, unlockAudio } from './audio';
import { fmt, dist, pick } from './util';
import { css } from './palette';

const $ = (id: string) => document.getElementById(id)!;
export const ui = { panel: '' as string, paused: false, onTitle: (_k: 'new' | 'continue') => {}, onQuit: () => {}, onResume: () => {} };

// ---------- portraits: each crew face rendered once into a small image ----------
const portraits: Record<string, string> = {};
export function makePortraits() {
  const S = 64, rt = new THREE.WebGLRenderTarget(S, S);
  const sc = new THREE.Scene();
  sc.add(new THREE.AmbientLight(0xffffff, 0.8));
  const l = new THREE.DirectionalLight(0xffffff, 0.7); l.position.set(-2, 3, 4); sc.add(l);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  const px = new Uint8Array(S * S * 4), c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d')!;
  for (const d of CREW) {
    const r = createCharacter({ ...d.look, weapon: 'none' });
    animate(r, { speed: 0, action: null, actT: 0, hurt: 0, ko: false, swim: 0 }, 0.016, 0);
    sc.add(r.root); r.root.updateMatrixWorld(true);
    const hp = new THREE.Vector3(); r.head.getWorldPosition(hp);
    const s = d.look.scale ?? 1;
    cam.position.set(hp.x + 0.6 * s, hp.y + 0.8 * s, hp.z + 3.2 * s); cam.lookAt(hp.x, hp.y + 0.45 * s, hp.z);
    renderer.setRenderTarget(rt); renderer.setClearColor(new THREE.Color(d.color).convertSRGBToLinear(), 1); renderer.clear(); renderer.render(sc, cam);
    renderer.readRenderTargetPixels(rt, 0, 0, S, S, px);
    const img = g.createImageData(S, S);
    for (let y = 0; y < S; y++) img.data.set(px.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4);
    // the target holds linear light; convert to sRGB for the <img>
    for (let i = 0; i < img.data.length; i += 4) for (let k = 0; k < 3; k++) {
      const lin = img.data[i + k] / 255;
      img.data[i + k] = Math.round(255 * (lin <= 0.0031308 ? lin * 12.92 : 1.055 * Math.pow(lin, 1 / 2.4) - 0.055));
    }
    g.putImageData(img, 0, 0);
    portraits[d.id] = c.toDataURL();
    sc.remove(r.root);
  }
  renderer.setRenderTarget(null);
  renderer.setClearColor(0x000000, 1);
  rt.dispose();
}

// ---------- toasts ----------
let toastT = 0;
export function toast(text: string, sec = 2.5) {
  const el = $('toast');
  el.textContent = text; el.classList.add('on');
  toastT = sec;
}

// ---------- HUD ----------
let hudT = 0, crewSig = '';
export function updateHUD(dt: number) {
  toastT -= dt; if (toastT <= 0) $('toast').classList.remove('on');
  hudT -= dt;
  const inGame = G.mode !== 'title';
  $('hud').classList.toggle('hide', !inGame); $('ctl').classList.toggle('hide', !inGame);
  if (!inGame) return;
  // cooldown rings every frame
  const c = G.crew[G.active];
  ['a', 'b', 'c'].forEach((k, i) => {
    const el = $('b' + k.toUpperCase());
    const cd = c ? c.cd[i] / cdMax(c, i) : 0;
    el.style.setProperty('--cd', String(Math.max(0, Math.min(1, cd))));
  });
  if (hudT > 0) return;
  hudT = 0.1;

  // crew bar
  const sig = G.crew.map(c => c.id + c.ko).join() + G.active;
  if (sig !== crewSig) {
    crewSig = sig;
    $('crew').innerHTML = G.crew.map((c, i) => `<button class="cm ${i === G.active ? 'on' : ''} ${c.ko ? 'ko' : ''}" data-i="${i}">
      <img src="${portraits[c.id] ?? ''}" alt=""><b><i></i></b></button>`).join('');
    $('crew').querySelectorAll<HTMLElement>('.cm').forEach(b => {
      const go = (e: Event) => { e.preventDefault(); e.stopPropagation(); swapTo(+b.dataset.i!); };
      b.addEventListener('touchstart', go, { passive: false }); b.addEventListener('mousedown', go);
    });
  }
  $('crew').querySelectorAll<HTMLElement>('.cm i').forEach((el, i) => {
    const cs = G.crew[i]; if (!cs) return;
    const hp = i === G.active && P ? P.hp : cs.hp;
    el.style.width = Math.max(0, hp / crewMax(cs) * 100) + '%';
  });
  const d = crewById(c.id);
  $('who').textContent = `${d.name} · ${d.title}`;
  $('lblB').textContent = G.mode === 'sea' ? seaName(c.id, 1) : d.skills[1].name;
  $('lblC').textContent = G.mode === 'sea' ? seaName(c.id, 2) : d.skills[2].name;
  $('bA').dataset.t = G.mode === 'sea' ? 'FIRE' : 'ATK';

  $('gold').textContent = fmt(G.gold);
  const hh = Math.floor(G.clock), mm = Math.floor((G.clock - hh) * 60 / 10) * 10;
  $('clock').textContent = `Day ${G.day} · ${hh % 12 || 12}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'AM' : 'PM'}`;
  $('clock').classList.toggle('night', isNight());
  $('bankv').textContent = G.bank ? 'bank ' + fmt(G.bank) : '';
  $('rank').textContent = '#' + rank();
  $('stars').innerHTML = Array.from({ length: 5 }, (_, i) => `<i class="${i < Math.floor(G.heat) ? 'on' : ''}"></i>`).join('');
  $('obj').textContent = objective();
  $('hiddenTag').classList.toggle('hide', !(P && P.hidden));

  // ship hp at sea
  const atSea = G.mode === 'sea';
  $('shipbar').classList.toggle('hide', !atSea);
  if (atSea) ($('shipbar').querySelector('i') as HTMLElement).style.width = (pship.hp / pship.max * 100) + '%';

  // boss bar
  const b = activeBoss && !activeBoss.dead ? activeBoss : null;
  $('boss').classList.toggle('hide', !b);
  if (b) {
    $('bossName').textContent = b.name ?? '';
    ($('boss').querySelector('i') as HTMLElement).style.width = (b.hp / b.max * 100) + '%';
  }
  drawMini();
}
const SEA_NAMES: Record<string, [string, string]> = {
  kai: ['Far Rend', 'Dismantle'], gill: ['Water Jet', 'Torpedo Dive'], dora: ['Barrel Lob', 'Mortar Rain'],
  vex: ['Ricochet', 'Dead Eye'], brine: ['Tide + Repair', 'Kraken'], bo: ['Chain Pull', 'Anchor Drop'],
};
const seaName = (id: string, slot: 1 | 2) => SEA_NAMES[id][slot - 1];

export function setAction(label: string | null) {
  const el = $('bACT');
  el.classList.toggle('hide', !label);
  if (label && el.textContent !== label) el.textContent = label;
}

// ---------- minimap and map ----------
function drawSea(g: CanvasRenderingContext2D, cx: number, cz: number, scale: number, W: number, H: number, labels: boolean) {
  g.fillStyle = '#1d6fc4'; g.fillRect(0, 0, W, H);
  const tx = (x: number) => W / 2 + (x - cx) * scale, tz = (z: number) => H / 2 + (z - cz) * scale;
  // storm wall
  g.strokeStyle = '#2b2f4a'; g.lineWidth = Math.max(3, 30 * scale);
  g.beginPath(); g.arc(tx(0), tz(0), WORLD_R * scale + g.lineWidth / 2, 0, Math.PI * 2); g.stroke();
  for (const is of islands) {
    g.fillStyle = '#f7d78a';
    g.beginPath();
    for (let i = 0; i <= 36; i++) {
      const a = i / 36 * Math.PI * 2, r = is.rAt(a);
      const x = tx(is.def.x + Math.cos(a) * r), y = tz(is.def.z + Math.sin(a) * r);
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.fill();
    g.fillStyle = is.def.biome === 'volcano' ? '#6a5a5e' : is.def.biome === 'city' ? '#b8c8a0' : '#4fae3a';
    g.beginPath(); g.arc(tx(is.def.x), tz(is.def.z), Math.max(1, (is.def.r - 8) * scale), 0, Math.PI * 2); g.fill();
    if (is.def.faction !== 'none') { g.fillStyle = css(FACTIONS[is.def.faction].color); g.fillRect(tx(is.def.x) - 3, tz(is.def.z) - 3, 6, 6); }
    if (labels) {
      g.font = '10px "Press Start 2P", monospace'; g.textAlign = 'center';
      g.fillStyle = '#000'; g.fillText(is.def.name, tx(is.def.x) + 1, tz(is.def.z) - is.def.r * scale - 5);
      g.fillStyle = '#fff'; g.fillText(is.def.name, tx(is.def.x), tz(is.def.z) - is.def.r * scale - 6);
      const tags: string[] = [];
      if (is.def.hub) tags.push('TAVERN');
      if (is.def.boss && !G.fallen.includes(is.def.boss)) tags.push('BOSS');
      if (is.def.recruit && !G.crew.some(c => c.id === is.def.recruit)) tags.push('RECRUIT');
      if (activeJobs().some(j => j.island === is.def.id)) tags.push('TARGET');
      if (G.maps.some(m => m.island === is.def.id)) tags.push('TREASURE');
      g.font = '8px "Press Start 2P", monospace';
      tags.forEach((t, i) => {
        g.fillStyle = t === 'BOSS' ? '#ff4a4a' : t === 'TARGET' ? '#ffd84a' : t === 'TREASURE' ? '#ffc83a' : t === 'RECRUIT' ? '#6affa0' : '#fff';
        g.fillText(t, tx(is.def.x), tz(is.def.z) + 4 + i * 11);
      });
    }
  }
  for (const s of ships) {
    if (!s.alive || s === pship) continue;
    g.fillStyle = s.intel ? '#ffd84a' : s.team === 1 ? '#ff4a4a' : s.role === 'treasure' ? '#ffd84a' : '#ffffff';
    const sz = s.intel || s.role === 'treasure' ? 5 : 3;
    g.fillRect(tx(s.x) - sz / 2, tz(s.z) - sz / 2, sz, sz);
  }
  // the player: a triangle pointing where the ship goes
  const px = G.mode === 'sea' || !P ? pship.x : P.x, pz = G.mode === 'sea' || !P ? pship.z : P.z;
  const a = G.mode === 'sea' ? pship.a : (P?.face ?? 0);
  g.save(); g.translate(tx(px), tz(pz)); g.rotate(-a + Math.PI);
  g.fillStyle = '#ff3030'; g.strokeStyle = '#000'; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 5); g.lineTo(-5, 5); g.closePath(); g.fill(); g.stroke();
  g.restore();
}
function drawMini() {
  const c = $('mini') as HTMLCanvasElement, g = c.getContext('2d')!;
  const px = G.mode === 'sea' || !P ? pship.x : P.x, pz = G.mode === 'sea' || !P ? pship.z : P.z;
  drawSea(g, px, pz, c.width / 320, c.width, c.height, false);
}
function drawMap() {
  const c = $('map') as HTMLCanvasElement;
  const W = c.clientWidth, H = c.clientHeight;
  c.width = W; c.height = H;
  drawSea(c.getContext('2d')!, 0, -30, Math.min(W, H) / (WORLD_R * 2.15), W, H, true);
}

// ---------- panels ----------

const PANEL = () => $('panel');
export function openPanel(name: string, tab?: string) {
  ui.panel = name; ui.paused = true;
  sfx.ui();
  const p = PANEL();
  p.classList.remove('hide');
  p.dataset.name = name;
  render(name, tab);
}
export function closePanel() {
  ui.panel = ''; ui.paused = false;
  PANEL().classList.add('hide');
  save();
  ui.onResume();
}

function btn(label: string, act: string, cls = '', dis = false) { return `<button class="pill ${cls}" data-act="${act}" ${dis ? 'disabled' : ''}>${label}</button>`; }
let curTab = 'jobs';

function render(name: string, tab?: string) {
  const p = PANEL();
  let h = '';
  switch (name) {
    case 'pause':
      h = `<div class="card"><h3 class="H">Paused</h3>
        <div class="sub">${objective()}</div>
        <div class="btns">${btn('Resume', 'close', 'main')}${btn('Map', 'map')}${btn('Gold Ledger', 'ledger')}${btn('Crew', 'crew')}${btn('Settings', 'settings')}${btn('Save and quit', 'quit')}</div></div>`;
      break;
    case 'map':
      h = `<div class="card wide mapcard"><h3 class="H">Sea Chart</h3><canvas id="map"></canvas>
        <div class="legend"><span class="lg t">TAVERN</span><span class="lg b">BOSS</span><span class="lg r">RECRUIT</span><span class="lg j">TARGET</span><span class="lg g">TREASURE</span></div>
        <div class="btns row">${btn('Close', 'close', 'main')}</div></div>`;
      break;
    case 'ledger': {
      const rows = ledgerRows();
      h = `<div class="card"><h3 class="H">The Gold Ledger</h3><div class="sub">The richest people of the sea. Climb to the top.</div>
        <div class="ledger">${rows.map((r, i) => `<div class="lr ${r.me ? 'me' : ''}"><b>#${i + 1}</b><span>${r.name}</span><em>${fmt(r.fortune)}</em></div>`).join('')}</div>
        <div class="sub small">Fallen: ${G.fallen.map(f => LEDGER.find(l => l.id === f)?.name ?? f).join(', ') || 'nobody yet'}</div>
        <div class="btns">${btn('Close', 'close', 'main')}</div></div>`;
      break;
    }
    case 'crew': case 'training': {
      const train = name === 'training';
      h = `<div class="card wide"><h3 class="H">${train ? 'Training' : 'Crew'}</h3>
        <div class="sub">${train ? 'Spend gold to grow your crew. Every level costs more. Gold you spend does not count on the Ledger.' : 'Upgrades are bought in a tavern.'}</div>
        <div class="crewlist">${G.crew.map(cs => {
          const d = crewById(cs.id);
          return `<div class="crewcard" style="--c:${css(d.color)}"><div class="ch"><img src="${portraits[cs.id]}" alt=""><div><b>${d.name}</b><span>${d.title} · ${d.role}</span>
            <span>HP ${Math.round(cs.hp)} / ${crewMax(cs)}${cs.ko ? ' · knocked out' : ''}</span></div></div>
            ${d.skills.map((sk, i) => `<div class="sk"><b>${['A', 'B', 'C'][i]} · ${sk.name}</b><p>${sk.desc}</p></div>`).join('')}
            ${d.tracks.map((t, i) => {
              const lv = cs.lv[i], cost = SKILL_COST[lv + 1];
              return `<div class="tr"><span><b>${t}</b> ${'■'.repeat(lv)}${'□'.repeat(3 - lv)}<i>${d.trackDesc[i]}</i></span>
                ${train && lv < 3 ? btn(fmt(cost), `up:${cs.id}:${i}`, G.gold >= cost ? 'main' : '', G.gold < cost) : ''}</div>`;
            }).join('')}</div>`;
        }).join('')}</div>
        <div class="btns row">${train ? btn('Back', 'tavern') : ''}${btn('Close', 'close', 'main')}</div></div>`;
      break;
    }
    case 'tavern': {
      curTab = tab ?? (curTab || 'jobs');
      refreshJobs();
      const line = pick(TAVERN_LINES);
      const tabs = ['jobs', 'intel', 'maps', 'rest'];
      let body = '';
      if (curTab === 'jobs') {
        const list = G.jobs.filter(j => !j.done && !j.failed);
        body = list.map(j => {
          const is = ISLANDS.find(i => i.id === j.island)!;
          const kind = j.type === 'bounty' ? 'WANTED' : j.type === 'contract' ? 'CONTRACT' : 'LEDGER RIVAL';
          return `<div class="job ${j.type}"><div><b>${kind}</b><span>${j.name}</span><em>${is.name} · danger ${'!'.repeat(is.danger)}</em>
            ${j.type === 'contract' ? '<em>The target runs for a boat when alarmed. Raises your wanted level.</em>' : ''}</div>
            <div class="rw">${fmt(j.reward)}</div>${j.taken ? '<div class="tk">TAKEN</div>' : btn('Take', 'take:' + j.id, 'main')}</div>`;
        }).join('');
      } else if (curTab === 'intel') {
        const list = ships.filter(s => s.alive && (s.role === 'trade' || s.role === 'treasure'));
        body = `<div class="sub small">Buy word on a ship: its cargo, and a mark on your chart.</div>` + (list.map(s => {
          const price = Math.max(100, Math.round(s.cargo * 0.06 / 10) * 10);
          return `<div class="job intel"><div><b>${s.role === 'treasure' ? 'ROYAL GALLEON' : s.size.toUpperCase()}</b><span>${s.name}</span>
            <em>${s.faction === 'none' ? 'Free merchant' : FACTIONS[s.faction].name} · to ${s.dest?.def.name ?? '?'}${s.role === 'treasure' ? ' · 2 navy escorts' : ''}</em></div>
            <div class="rw">${s.intel ? fmt(s.cargo) : '???'}</div>${s.intel ? '<div class="tk">MARKED</div>' : btn(fmt(price), 'intel:' + s.id, G.gold >= price ? 'main' : '', G.gold < price)}</div>`;
        }).join('') || '<div class="sub">No ships at sea right now.</div>');
      } else if (curTab === 'maps') {
        body = `<div class="sub">A treasure map shows a buried chest on some island: 1,500 to 9,000 gold. Dig at the red X.</div>
          ${btn('Buy a treasure map · 700', 'buymap', G.gold >= 700 ? 'main' : '', G.gold < 700)}
          <div class="sub small">Your maps: ${G.maps.map(m => ISLANDS.find(i => i.id === m.island)!.name).join(', ') || 'none'}</div>
          <div class="sub small rumor">"${rumor()}"</div>`;
      } else {
        const ko = G.crew.filter(c => c.ko).length, bribe = Math.ceil(G.heat) * 900;
        body = `<div class="sub">Rest heals the whole crew and wakes up those knocked out. Sleep also skips the night until morning.</div>${btn('Rest · free', 'rest', 'main')}${btn(isNight() ? 'Sleep until morning · 50' : 'Sleep until next morning · 50', 'sleep', isNight() ? 'main' : '', G.gold < 50)}
          <div class="sub">Wanted level: ${Math.floor(G.heat)} / 5. Pay the harbor master to forget your face.</div>${btn('Bribe · ' + fmt(bribe), 'bribe', '', G.heat < 1 || G.gold < bribe)}
          ${btn('Training', 'training', 'main')}`;
        void ko;
      }
      h = `<div class="card wide"><h3 class="H">Tavern · ${here?.def.name ?? ''}</h3><div class="sub quote">"${line[0]}"</div>
        <div class="tabs">${tabs.map(t => `<button class="tab ${t === curTab ? 'on' : ''}" data-act="tab:${t}">${{ jobs: 'Jobs', intel: 'Ship intel', maps: 'Maps', rest: 'Rest & train' }[t]}</button>`).join('')}</div>
        <div class="tabbody">${body}</div><div class="btns row">${btn('Leave', 'close', 'main')}</div></div>`;
      break;
    }
    case 'bank':
      h = `<div class="card"><h3 class="H">Bank of Gold</h3>
        <div class="sub">Gold in the bank is safe. If your crew falls, you lose 30% of the gold you carry.</div>
        <div class="stats"><div><b>${fmt(G.gold)}</b><span>carried</span></div><div><b>${fmt(G.bank)}</b><span>in the bank</span></div></div>
        <div class="btns">${btn('Deposit all', 'dep:all', 'main', !G.gold)}${btn('Deposit half', 'dep:half', '', G.gold < 2)}${btn('Withdraw 1,000', 'wd:1000', '', G.bank < 1)}${btn('Withdraw all', 'wd:all', '', !G.bank)}${btn('Leave', 'close')}</div></div>`;
      break;
    case 'shipyard': {
      const rep = Math.ceil((pship.max - pship.hp) * 1.5);
      const names = ['Hull', 'Cannons', 'Sails'], desc = ['More hit points', 'More cannons per side, more damage', 'Faster, turns better'];
      h = `<div class="card"><h3 class="H">Shipyard</h3><div class="sub">The ${pship.name}: hull ${Math.round(pship.hp)} / ${pship.max}</div>
        <div class="btns">${btn('Repair · ' + fmt(rep), 'repair', rep ? 'main' : '', !rep || G.gold < rep)}</div>
        ${names.map((n, i) => {
          const lv = G.ship.lv[i], cost = SHIP_COST[lv + 1];
          return `<div class="tr"><span><b>${n}</b> ${'■'.repeat(lv)}${'□'.repeat(4 - lv)}<i>${desc[i]}</i></span>${lv < 4 ? btn(fmt(cost), 'ship:' + i, G.gold >= cost ? 'main' : '', G.gold < cost) : ''}</div>`;
        }).join('')}
        <div class="btns row">${btn('Leave', 'close', 'main')}</div></div>`;
      break;
    }
    case 'settings':
      h = `<div class="card"><h3 class="H">Settings</h3>
        <div class="set">Volume<input type="range" id="sVol" min="0" max="1" step="0.05" value="${SET.vol}"></div>
        <div class="set">Music<input type="range" id="sMus" min="0" max="1" step="0.05" value="${SET.music}"></div>
        <div class="set">Voices<div class="tog ${SET.voice ? 'on' : ''}" data-act="tog:voice"></div></div>
        <div class="set">Subtitles<div class="tog ${SET.subs ? 'on' : ''}" data-act="tog:subs"></div></div>
        <div class="set">Screen shake<div class="tog ${SET.shake ? 'on' : ''}" data-act="tog:shake"></div></div>
        <div class="set">Graphics<div class="seg">${(['auto', 'low', 'medium', 'high'] as const).map(q => `<button class="${SET.quality === q ? 'on' : ''}" data-act="q:${q}">${q}</button>`).join('')}</div></div>
        <div class="sub small">Now: ${quality} · ${Math.round(lastFps)} fps</div>
        <div class="sub small">Keyboard: WASD move, J or Space attack, K skill, L ultimate, E action, Q swap crew, M map, Esc pause.</div>
        <div class="btns">${btn('Done', G.mode === 'title' ? 'close' : 'pause', 'main')}</div></div>`;
      break;
    case 'ending':
      h = `<div class="card"><h3 class="H gold">King of Gold</h3>
        <div class="sub">Your name sits at the top of the Gold Ledger. Every tavern on every island drinks to you tonight, and every one of them would stab you for your purse.</div>
        <div class="stats"><div><b>${fmt(worth())}</b><span>fortune</span></div><div><b>${G.stats.kills}</b><span>enemies</span></div>
        <div><b>${G.stats.ships}</b><span>ships sunk</span></div><div><b>${G.stats.cuts}</b><span>things cut</span></div>
        <div><b>${G.stats.bounties}</b><span>heads</span></div><div><b>${Math.round(G.playTime / 60)} min</b><span>at sea</span></div></div>
        <div class="sub small">The sea is still yours to rob. Keep going.</div>
        <div class="btns">${btn('Keep sailing', 'close', 'main')}</div></div>`;
      break;
  }
  p.innerHTML = h;
  if (name === 'map') requestAnimationFrame(drawMap);
  const vol = p.querySelector<HTMLInputElement>('#sVol'), mus = p.querySelector<HTMLInputElement>('#sMus');
  if (vol) vol.oninput = () => { SET.vol = +vol.value; applyVolume(); saveSettings(); };
  if (mus) mus.oninput = () => { SET.music = +mus.value; applyVolume(); saveSettings(); };
  p.querySelectorAll<HTMLElement>('[data-act]').forEach(b => b.addEventListener('click', () => act(b.dataset.act!)));
}

function act(a: string) {
  const [k, x, y] = a.split(':');
  sfx.ui();
  switch (k) {
    case 'close': if (G.mode === 'title') { PANEL().classList.add('hide'); ui.panel = ''; } else closePanel(); return;
    case 'pause': return openPanel('pause');
    case 'map': case 'ledger': case 'crew': case 'settings': case 'training': case 'tavern': return openPanel(k);
    case 'quit': PANEL().classList.add('hide'); ui.panel = ''; ui.paused = false; save(); ui.onQuit(); return;
    case 'tab': return render('tavern', x);
    case 'take': { const j = G.jobs.find(j => j.id === x); if (j) takeJob(j); return render('tavern', 'jobs'); }
    case 'intel': {
      const s = ships.find(s => s.id === +x); if (!s) return;
      const price = Math.max(100, Math.round(s.cargo * 0.06 / 10) * 10);
      if (G.gold < price) return sfx.deny();
      G.gold -= price; s.intel = true; sfx.coin();
      return render('tavern', 'intel');
    }
    case 'buymap': {
      if (G.gold < 700) return sfx.deny();
      const n = buyMap(); if (!n) return;
      G.gold -= 700; toast('Treasure map: ' + n); return render('tavern', 'maps');
    }
    case 'rest':
      for (const c of G.crew) { c.ko = false; c.hp = crewMax(c); }
      if (P) { P.hp = P.max; P.dead = false; P.anim.ko = false; }
      sfx.heal(); toast('The crew is rested.'); return render('tavern', 'rest');
    case 'sleep': {
      if (G.gold < 50) return sfx.deny();
      G.gold -= 50;
      if (G.clock > 7) G.day++;
      G.clock = 7;
      for (const c of G.crew) { c.ko = false; c.hp = crewMax(c); }
      if (P) { P.hp = P.max; P.dead = false; P.anim.ko = false; }
      sfx.heal();
      const f = document.getElementById('fade')!;
      f.classList.add('on'); setTimeout(() => f.classList.remove('on'), 900);
      toast(`Good morning. Day ${G.day}.`); return render('tavern', 'rest');
    }
    case 'bribe': {
      const b = Math.ceil(G.heat) * 900;
      if (G.gold < b) return sfx.deny();
      G.gold -= b; G.heat = 0; toast('Nobody remembers your face now.'); return render('tavern', 'rest');
    }
    case 'up': {
      const cs = G.crew.find(c => c.id === x)!, i = +y, lv = cs.lv[i], cost = SKILL_COST[lv + 1];
      if (lv >= 3 || G.gold < cost) return sfx.deny();
      G.gold -= cost; cs.lv[i] = (lv + 1) as 1 | 2 | 3;
      cs.hp = crewMax(cs);
      if (P && P.crewId === cs.id) { P.max = crewMax(cs); P.hp = P.max; }
      sfx.level(); crewSay(cs.id, 'gold', true);
      return render('training');
    }
    case 'dep': { const n = x === 'all' ? G.gold : Math.floor(G.gold / 2); G.gold -= n; G.bank += n; sfx.bigcoin(); return render('bank'); }
    case 'wd': { const n = x === 'all' ? G.bank : Math.min(1000, G.bank); G.bank -= n; G.gold += n; sfx.coin(); return render('bank'); }
    case 'repair': {
      const rep = Math.ceil((pship.max - pship.hp) * 1.5);
      if (G.gold < rep) return sfx.deny();
      G.gold -= rep; pship.hp = pship.max; G.ship.hp = pship.max; sfx.wood(); return render('shipyard');
    }
    case 'ship': {
      const i = +x, lv = G.ship.lv[i], cost = SHIP_COST[lv + 1];
      if (lv >= 4 || G.gold < cost) return sfx.deny();
      G.gold -= cost; G.ship.lv[i] = lv + 1;
      if (i === 0) G.ship.hp = SHIP_HP[lv + 1];
      applyPlayerShip(); sfx.level(); return render('shipyard');
    }
    case 'q': {
      SET.quality = x as typeof SET.quality; saveSettings();
      setQuality(SET.quality === 'auto' ? autoQuality() : SET.quality);
      return render('settings');
    }
    case 'tog': {
      const key = x as 'voice' | 'subs' | 'shake';
      SET[key] = !SET[key]; saveSettings();
      if (key === 'voice' && SET.voice) say(['Aye, captain.', 'Есть, капитан.'], { name: 'Crew', pitch: 1, rate: 1 }, { force: true });
      return render('settings');
    }
  }
  checkRank();
}

// ---------- settings saved locally ----------
export function loadSettings() {
  try { Object.assign(SET, JSON.parse(localStorage.getItem('goldtide_set') || '{}')); } catch (e) { /* ignore */ }
}
function saveSettings() { try { localStorage.setItem('goldtide_set', JSON.stringify(SET)); } catch (e) { /* ignore */ } }

// ---------- title ----------
export function showTitle(hasSave: boolean) {
  G.mode = 'title';
  const t = $('title');
  t.classList.remove('hide');
  $('tContinue').classList.toggle('hide', !hasSave);
}
export function initUI() {
  $('tNew').onclick = () => { unlockAudio(); $('title').classList.add('hide'); ui.onTitle('new'); };
  $('tContinue').onclick = () => { unlockAudio(); $('title').classList.add('hide'); ui.onTitle('continue'); };
  $('tSettings').onclick = () => { unlockAudio(); openPanel('settings'); };
  $('tLibrary').onclick = () => { (window as any).Platform?.home?.(); };
  const pause = (e: Event) => { e.preventDefault(); e.stopPropagation(); if (!ui.panel) openPanel('pause'); };
  $('bPause').addEventListener('click', pause);
  $('bMap').addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); if (!ui.panel) openPanel('map'); });
  $('mini').addEventListener('click', () => { if (!ui.panel) openPanel('map'); });
}
export { recruit, bossById, dist };
