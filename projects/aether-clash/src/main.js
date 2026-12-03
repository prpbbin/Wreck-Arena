// Connects the pieces: Telegram boot, settings, menus, input, fixed-step simulation, bot, view, HUD and sound.
import { CONFIG } from './config.js';
import { createMatch, stepMatch } from './match.js';
import { loadoutOf } from './data.js';
import { createAI, aiInput } from './ai.js';
import { castBlock } from './abilities.js';
import { initInput, readInput, clearInput, setPauseHandler } from './input.js';
import { createView } from './view.js';
import { initAudio, sfx, setMuted, isMuted } from './audio.js';
import { initHud, updateHud, callout, banner, float, updateFloats, clearFloats } from './ui.js';
import { initStore, openSelect, initSelectButtons, findSet, TAG_RU } from './editor.js';

const LEVEL_RU = { normal: 'нормально', hard: 'сложно', insane: 'безумно' };

const $ = s => document.querySelector(s);
const STEP = 1 / CONFIG.SIM_HZ;
const isTouch = matchMedia('(pointer:coarse)').matches;
document.body.classList.toggle('touch', isTouch);
const P = window.Platform;
const params = new URLSearchParams(location.search);

const settings = Object.assign({ diff: 'normal', quality: 'auto', muted: false, mine: 'limitless', opp: 'random' },
  JSON.parse(localStorage.getItem('ac_settings') || '{}'));
const saveSettings = () => localStorage.setItem('ac_settings', JSON.stringify(settings));

let view, match = null, ai = null, mode = 'menu', acc = 0, last = 0, time = 0, lastSets = null, winner = -1, chargeT = 0, wasFull = false;

async function boot() {
  const local = /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname) || location.protocol === 'file:';
  let cloud = null;
  if (P && !local) {
    const me = await P.boot({ quiet: true });
    if (!me) { $('#loading').remove(); return; }
    cloud = P.cloud('aether-clash');
    P.back(onBack);
  }
  setMuted(settings.muted);
  const q = settings.quality === 'auto' ? (isTouch ? 'medium' : 'high') : settings.quality;
  view = createView($('#gl'), q);
  initInput(isTouch ? $('#ctl') : null);
  setPauseHandler(() => mode === 'fight' ? pause() : mode === 'pause' ? resume() : null);
  if (!isTouch) $('#ctl').remove();
  await initStore(cloud);
  initMenus();

  // a quiet arena behind the menus while the models load
  match = createMatch([loadoutOf(findSet(settings.mine)), loadoutOf(findSet('still_world'))], 1);
  view.setColors(match.fighters.map(f => f.loadout.color));
  view.snapCamera(match.fighters[0], match.fighters[1]);
  requestAnimationFrame(frame);

  const base = './assets/';
  try {
    const manifest = await (await fetch(base + 'manifest.json')).json();
    await view.loadModels(manifest, base, k => { $('#loadBar').style.width = (5 + k * 95) + '%'; $('#loadTxt').textContent = 'Загрузка бойцов… ' + Math.round(k * 100) + '%'; });
  } catch (e) { console.warn('assets', e); }
  $('#loading').remove();

  if (params.has('auto')) {
    const mine = findSet(params.get('p') || settings.mine), opp = findSet(params.get('b') || 'still_world');
    startMatch(mine, opp);
  } else showMenu();
}

// ---------- menus ----------

function initMenus() {
  const seg = (id, key, after) => {
    const el = $(id);
    const sync = () => el.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === settings[key]));
    el.querySelectorAll('button').forEach(b => b.onclick = () => { settings[key] = b.dataset.v; saveSettings(); sync(); sfx.ui(); after && after(); });
    sync();
  };
  seg('#diff', 'diff');
  seg('#qual', 'quality', () => view.applyQuality(settings.quality === 'auto' ? (isTouch ? 'medium' : 'high') : settings.quality));
  const mute = $('#mute');
  const syncMute = () => mute.textContent = 'Звук: ' + (isMuted() ? 'выкл' : 'вкл');
  mute.onclick = () => { initAudio(); settings.muted = !isMuted(); setMuted(settings.muted); saveSettings(); syncMute(); };
  syncMute();
  $('#play').onclick = () => { initAudio(); sfx.ui(); showSelect(); };
  $('#menuLib').onclick = () => (P && P.tg ? P.home() : location.reload());
  initSelectButtons();
  $('#bPause').onclick = pause;
  $('#resume').onclick = resume;
  $('#pauseSets').onclick = () => { hideAll(); showSelect(); };
  $('#pauseMenu').onclick = () => { hideAll(); showMenu(); };
  $('#again').onclick = () => lastSets && startMatch(...lastSets);
  $('#overSets').onclick = () => { hideAll(); showSelect(); };
  $('#overMenu').onclick = () => { hideAll(); showMenu(); };
}

function hideAll() {
  for (const id of ['#menuScr', '#selectScr', '#editorScr', '#ioScr', '#pauseScr', '#overScr', '#hud', '#ctl']) $(id)?.classList.add('hide');
}

function showMenu() { hideAll(); mode = 'menu'; $('#menuScr').classList.remove('hide'); }

function showSelect() {
  hideAll(); mode = 'menu';
  openSelect({
    mine: settings.mine, opp: settings.opp,
    onBack: showMenu,
    onFight: (mine, opp, oppChoice) => { settings.mine = mine.id; settings.opp = oppChoice; saveSettings(); startMatch(mine, opp); },
  });
}

function onBack() {
  if (mode === 'fight') pause();
  else if (mode === 'pause') resume();
  else if (!$('#ioScr').classList.contains('hide')) $('#ioScr').classList.add('hide');
  else if (!$('#editorScr').classList.contains('hide')) $('#edBack').click();
  else if (!$('#selectScr').classList.contains('hide')) $('#selBack').click();
  else P.home();
}

function pause() {
  if (mode !== 'fight') return;
  mode = 'pause';
  $('#pauseScr').classList.remove('hide');
}
function resume() {
  if (mode !== 'pause') return;
  mode = 'fight'; acc = 0; clearInput();
  $('#pauseScr').classList.add('hide');
}

// ---------- the fight ----------

function startMatch(mine, opp) {
  initAudio();
  lastSets = [mine, opp];
  match = createMatch([loadoutOf(mine), loadoutOf(opp)]);
  ai = createAI(params.get('level') || settings.diff, match.rng);
  winner = -1;
  view.setColors(match.fighters.map(f => f.loadout.color));
  view.snapCamera(match.fighters[0], match.fighters[1]);
  hideAll(); clearFloats(); clearInput();
  $('#hud').classList.remove('hide');
  if (isTouch) $('#ctl').classList.remove('hide');
  initHud(match, isTouch);
  mode = 'fight'; acc = 0;
  banner(`РАУНД ${match.round}`, `${mine.name}  против  ${opp.name}`, CONFIG.ROUND_INTRO * 0.7);
  sfx.round();
  window.__match = match; window.__ai = ai;
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000 || 0);
  last = now; time += dt;
  fpsMeter(dt);

  if (mode === 'fight' && match) {
    acc += dt;
    let steps = 0;
    while (acc >= STEP && steps++ < 8) { acc -= STEP; tick(); }
    if (steps >= 8) acc = 0;
  }
  if (match) {
    view.render(match, dt, time, { winner: match.phase === 'outro' || match.phase === 'over' ? (match.roundResult?.winner ?? winner) : -1 });
    if (mode === 'fight' || mode === 'pause' || mode === 'over') { updateHud(match); updateFloats(view, dt); }
  }
}

const BUFFER_TIME = 0.25;
const BUFFER_END = new Set(['cast', 'windup', 'ruleBroken', 'nullified']);
let buffered = null;

function tick() {
  const [me, foe] = match.fighters;
  const k = readInput(), ax = view.cameraAxes();
  // input buffer: an ability pressed while the fighter can't act (hit, dash, punch) is kept for a short time
  if (k.ability >= 0) buffered = { slot: k.ability, t: BUFFER_TIME };
  else if (buffered && (buffered.t -= STEP) <= 0) buffered = null;
  const ability = buffered ? buffered.slot : -1;
  const pin = { mx: k.fwd * ax.fx + k.right * ax.rx, mz: k.fwd * ax.fz + k.right * ax.rz,
    jump: k.jump, dash: k.dash, punch: k.punch, ability, charge: k.charge };
  const bin = aiInput(ai, match, foe, me, STEP);
  const events = [];
  stepMatch(match, [pin, bin], STEP, events);
  // the press is used up when it did something, or when the ability itself is not available (cooldown, Aether...)
  if (buffered && (events.some(e => e.who === me && BUFFER_END.has(e.type)) || castBlock(match, me, foe, buffered.slot))) buffered = null;
  for (const e of events) onEvent(e);

  // Charge hum and the "full" chime
  if (me.charging && (chargeT -= STEP) <= 0) { chargeT = 0.25; sfx.charge(); }
  const full = me.aether >= CONFIG.AETHER.MAX;
  if (full && !wasFull) sfx.full();
  wasFull = full;
}

const SAY = { blocked: 'БЛОК', phase: 'СКВОЗЬ', dodge: 'УКЛОН', autododge: 'ПРЕДВИДЕНИЕ', miss: 'ПРОМАХ', deflect: 'ОТБИТО',
  nullified: 'НОЛЬ', interrupted: 'СОРВАНО', defused: 'ОБЕЗВРЕЖЕНО', plant: 'БОМБА', ruleBroken: 'ПРАВИЛО НАРУШЕНО', commandFail: 'НЕТ КОНТАКТА ГЛАЗ', fizzle: 'МИМО' };

function onEvent(e) {
  view.onEvent(e, match);
  const who = e.who;
  const over = (f, text, cls) => f && f.x !== undefined && float(view, f.x, (f.y || 0) + 2.2, f.z, text, cls);
  switch (e.type) {
    case 'hit':
      sfx.punch(e.heavy);
      if (e.damage > 0) over(who, Math.round(e.damage * 10) / 10, e.heavy ? 'big' : who.idx === 0 ? 'hurt' : '');
      view.shake(e.shake || 0.06);
      if (P && P.tg && who.idx === 0) P.haptic(e.heavy ? 'heavy' : 'light');
      break;
    case 'cast': callout(who, e.ab); e.ab.type === 'ultimate' ? sfx.ult() : sfx.cast(); break;
    case 'effect': if (e.ab.effect === 'projectile') sfx.shoot(); break;
    case 'strike': sfx.whoosh(); break;
    case 'dash': sfx.dash(); break;
    case 'timestop': sfx.timestop(); break;
    case 'timeResume': sfx.resume(); break;
    case 'domain': sfx.domain(); break;
    case 'explode': sfx.explode(); break;
    case 'blast': sfx.zap(); break;
    case 'swap': sfx.clap(); break;
    case 'reflect': sfx.reflect(); break;
    case 'blocked': sfx.blocked(); over(who, SAY.blocked, 'info'); break;
    case 'command': sfx.command(); over(match.fighters[1 - who.idx], e.word, 'big'); break;
    case 'rewind': sfx.rewind(); over(who, 'ПЕРЕМОТКА', 'info'); break;
    case 'steal': sfx.steal(); over(who, 'УКРАДЕНО: ' + e.ab.name.toUpperCase(), 'info'); break;
    case 'adapt': over(e.s, 'АДАПТАЦИЯ: ' + e.tags.map(t => TAG_RU[t] || t).join(', '), 'info'); break;
    case 'adapted': over(e.s, 'НЕУЯЗВИМ', 'info'); break;
    case 'returnByDeath': sfx.rewind(); banner('ВОЗВРАЩЕНИЕ СМЕРТЬЮ', 'оба бойца возвращаются на 10 секунд назад', 1.6); break;
    case 'pocket': sfx.domain(); break;
    case 'ringout': sfx.ringout(); break;
    case 'fight': sfx.fight(); banner('В БОЙ', '', 0.7); break;
    case 'roundEnd': {
      sfx.ko();
      const how = { ko: 'НОКАУТ', ringout: 'ЗА РИНГОМ', time: 'ВРЕМЯ' }[e.how];
      const w = e.winner === -1 ? 'НИЧЬЯ' : e.winner === 0 ? 'РАУНД ЗА ТОБОЙ' : 'РАУНД ЗА БОТОМ';
      banner(how, w, CONFIG.ROUND_OUTRO - 0.3);
      break;
    }
    case 'round': view.snapCamera(match.fighters[0], match.fighters[1]); clearFloats(); banner(`РАУНД ${e.round}`, '', CONFIG.ROUND_INTRO * 0.6); sfx.round(); break;
    case 'over': {
      winner = e.winner;
      mode = 'over';
      e.winner === 0 ? sfx.win() : sfx.lose();
      $('#ctl')?.classList.add('hide');
      setTimeout(() => {
        $('#hud').classList.add('hide');
        $('#overTitle').textContent = e.winner === 0 ? 'ПОБЕДА' : e.winner === 1 ? 'ПОРАЖЕНИЕ' : 'НИЧЬЯ';
        const [a, b] = match.fighters;
        $('#overSub').textContent = `${a.loadout.name} против ${b.loadout.name} · раунды ${match.wins[0]} : ${match.wins[1]} · бот: ${LEVEL_RU[ai.level] || ai.level}`;
        $('#overScr').classList.remove('hide');
      }, 600);
      break;
    }
    default: if (SAY[e.type]) over(who, SAY[e.type], 'info');
  }
}

// ---------- frame rate: steps graphics down on slow phones ----------

let fpsT = 0, fpsN = 0, slow = 0;
function fpsMeter(dt) {
  fpsT += dt; fpsN++;
  if (fpsT < 1) return;
  const fps = fpsN / fpsT;
  const el = $('#fps'); if (el) el.textContent = Math.round(fps) + ' fps';
  fpsT = fpsN = 0;
  if (settings.quality !== 'auto' || mode !== 'fight') return;
  slow = fps < 45 ? slow + 1 : 0;
  if (slow >= 3) {
    slow = 0;
    const cur = view.quality || (isTouch ? 'medium' : 'high');
    const next = cur === 'high' ? 'medium' : cur === 'medium' ? 'low' : null;
    if (next) { view.quality = next; view.applyQuality(next); }
  }
}

boot();
