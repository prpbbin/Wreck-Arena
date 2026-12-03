// Connects the pieces: Telegram boot, input, fixed-step simulation, view and HUD.
import { CONFIG } from './config.js';
import { createMatch, stepMatch } from './match.js';
import { createDummyBot, dummyBotInput } from './dummyBot.js';
import { initInput, readInput } from './input.js';
import { createView } from './view.js';

const $ = s => document.querySelector(s);
const STEP = 1 / CONFIG.SIM_HZ;
const isTouch = matchMedia('(pointer:coarse)').matches;
const P = window.Platform;

let view, match, bot, running = false, acc = 0, last = 0, time = 0;

async function boot() {
  const local = /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname) || location.protocol === 'file:';
  if (P && !local) {
    const me = await P.boot({ quiet: true });
    if (!me) return;
    P.back(() => P.home());
  }
  view = createView($('#gl'));
  initInput(isTouch ? $('#ctl') : null);
  if (!isTouch) $('#ctl').remove();
  else $('#keys').remove();

  match = createMatch();
  bot = createDummyBot();
  view.snapCamera(match.fighters[0], match.fighters[1]);

  $('#go').onclick = startMatch;
  $('#again').onclick = startMatch;
  $('#lib').onclick = () => (P && P.tg ? P.home() : location.reload());
  if (new URLSearchParams(location.search).has('auto')) startMatch();
  else $('#start').classList.remove('hide');

  requestAnimationFrame(frame);
}

function startMatch() {
  match = createMatch();
  bot = createDummyBot();
  view.snapCamera(match.fighters[0], match.fighters[1]);
  $('#start').classList.add('hide');
  $('#over').classList.add('hide');
  $('#hud').classList.remove('hide');
  if (isTouch) $('#ctl').classList.remove('hide');
  running = true;
  banner(`ROUND ${match.round}`, '', CONFIG.ROUND_INTRO * 0.6);
  window.__match = match;   // handy for testing from the console
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000 || 0);
  last = now;
  time += dt;
  fpsMeter(dt);

  if (running) {
    acc += dt;
    while (acc >= STEP) {
      acc -= STEP;
      tick();
    }
  }
  view.render(match.fighters, dt, time);
  if (running) hud();
}

function tick() {
  const [me, foe] = match.fighters;

  // turn the camera-relative wish (forward / right) into a world direction
  const k = readInput(), ax = view.cameraAxes();
  const pin = {
    mx: k.fwd * ax.fx + k.right * ax.rx,
    mz: k.fwd * ax.fz + k.right * ax.rz,
    jump: k.jump, dash: k.dash, punch: k.punch,
  };
  const bin = dummyBotInput(bot, foe, me, STEP);

  const events = [];
  stepMatch(match, [pin, bin], STEP, events);
  for (const e of events) onEvent(e);
}

function onEvent(e) {
  if (e.type === 'hit') {
    view.shake(e.shake);
    view.spark(e.who.x, e.who.y + 1.2, e.who.z, e.heavy);
    if (P && P.tg && e.who === match.fighters[0]) P.haptic(e.heavy ? 'heavy' : 'light');
  } else if (e.type === 'fight') {
    banner('FIGHT', '', 0.7);
  } else if (e.type === 'roundEnd') {
    const how = { ko: 'K.O.', ringout: 'RING OUT', time: 'TIME' }[e.how];
    const who = e.winner === -1 ? 'DRAW' : e.winner === 0 ? 'YOU TAKE THE ROUND' : 'BOT TAKES THE ROUND';
    banner(how, who, CONFIG.ROUND_OUTRO - 0.3);
    if (e.how !== 'time') view.shake(0.35);
  } else if (e.type === 'round') {
    view.snapCamera(match.fighters[0], match.fighters[1]);
    banner(`ROUND ${e.round}`, '', CONFIG.ROUND_INTRO * 0.6);
  } else if (e.type === 'over') {
    running = false;
    $('#hud').classList.add('hide');
    $('#ctl')?.classList.add('hide');
    $('#overTitle').textContent = e.winner === 0 ? 'YOU WIN' : e.winner === 1 ? 'YOU LOSE' : 'DRAW';
    $('#overSub').textContent = `Rounds ${match.wins[0]} : ${match.wins[1]}`;
    $('#over').classList.remove('hide');
  }
}

// ---------- HUD ----------

let bannerTimer = 0;
function banner(text, sub, secs) {
  const el = $('#banner');
  el.innerHTML = '';
  el.append(text);
  if (sub) { const s = document.createElement('small'); s.textContent = sub; el.append(s); }
  el.classList.add('on');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => el.classList.remove('on'), secs * 1000);
}

function hud() {
  match.fighters.forEach((f, i) => {
    const w = (f.hp / CONFIG.HP_MAX) * 100 + '%';
    $('#hp' + i).style.width = w;
    $('#lag' + i).style.width = w;     // the white bar follows later, showing the damage just taken
    $('#pips' + i).querySelectorAll('i').forEach((p, n) => p.classList.toggle('on', match.wins[i] > n));
  });
  const c = Math.ceil(match.clock);
  $('#clock').textContent = c;
  $('#clock').classList.toggle('low', c <= 10);
  $('#roundNo').textContent = 'ROUND ' + match.round;
}

let fpsT = 0, fpsN = 0;
function fpsMeter(dt) {
  fpsT += dt; fpsN++;
  if (fpsT >= 1) { $('#fps').textContent = Math.round(fpsN / fpsT) + ' fps'; fpsT = fpsN = 0; }
}

boot();
