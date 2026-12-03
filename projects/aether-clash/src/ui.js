// In-fight HUD: HP, Aether, status chips, ability buttons, call-outs with the source credit, damage numbers.
import { CONFIG } from './config.js';
import { slotAbility, hasFlag } from './fighter.js';
import { castBlock, abilityCost } from './abilities.js';
import { credit } from './data.js';

const $ = s => document.querySelector(s);
const KEYS = ['K', 'L', 'I', 'U'];
// why an ability can't be used now, as shown under its button
const BLOCK_RU = { stolen: 'украдено', empty: 'пусто', silenced: 'немота', busy: 'занят', aether: 'мало Эф',
  'no room': 'нет Комнаты', used: 'использовано', 'no bomb': 'нет бомбы' };

let abar = [], touch = [], lastLabels = [];

export function initHud(m, isTouch) {
  const [p, b] = m.fighters;
  $('#set0').textContent = p.loadout.name;
  $('#set1').textContent = b.loadout.name;
  // desktop ability bar
  const bar = $('#abar');
  bar.innerHTML = '';
  abar = [];
  if (!isTouch) {
    for (let i = 0; i < 4; i++) {
      const el = document.createElement('button');
      el.className = 'ab' + (i === 3 ? ' ult' : '');
      el.innerHTML = `<kbd>${KEYS[i]}</kbd><b></b><small></small>`;
      el.addEventListener('pointerdown', e => { e.preventDefault(); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Key' + KEYS[i] })); });
      bar.append(el);
      abar.push(el);
    }
    const hint = document.createElement('div');
    hint.className = 'note';
    hint.style.cssText = 'align-self:center;max-width:150px;line-height:1.3;text-align:left';
    hint.innerHTML = 'J удар · Space прыжок<br>Shift рывок · C заряд';
    bar.append(hint);
  }
  // on desktop the touch controls are removed from the page, so these are null
  touch = isTouch ? [0, 1, 2, 3].map(i => $('#bA' + i)) : [];
  lastLabels = [];
  for (const el of [...abar, ...touch]) el.style.setProperty('--c', p.loadout.color);
}

export function updateHud(m) {
  const [p, b] = m.fighters;
  m.fighters.forEach((f, i) => {
    const w = (f.hp / CONFIG.HP_MAX) * 100 + '%';
    $('#hp' + i).style.width = w;
    $('#lag' + i).style.width = w;
    $('#ae' + i).style.width = f.aether + '%';
    const aeb = $('#aeb' + i);
    aeb.classList.toggle('full', f.aether >= CONFIG.AETHER.MAX);
    aeb.classList.toggle('over', f.overflow);
    $('#pips' + i).querySelectorAll('i').forEach((x, n) => x.classList.toggle('on', m.wins[i] > n));
    chips(f, m, i);
  });
  const c = Math.ceil(m.clock);
  $('#clock').textContent = c;
  $('#clock').classList.toggle('low', c <= 10);
  $('#roundNo').textContent = 'РАУНД ' + m.round;

  // ability buttons: name, cooldown sweep, can it be used
  for (let i = 0; i < 4; i++) {
    const ab = slotAbility(p, i);
    const block = ab ? castBlock(m, p, b, i) : 'stolen';
    const cdFrac = ab && ab.cooldown ? p.cds[i] / ab.cooldown : 0;
    const label = ab ? (ab.effect === 'page' && !p.stolen ? 'Пустая страница' : ab.name) : 'УКРАДЕНО';
    for (const el of [abar[i], touch[i]]) {
      if (!el) continue;
      el.style.setProperty('--cd', cdFrac.toFixed(3));
      el.classList.toggle('no', !!block && block !== 'cooldown');
      el.classList.toggle('ready', !block);
    }
    if (lastLabels[i] !== label + block) {
      lastLabels[i] = label + block;
      const cost = ab ? (ab.type === 'ultimate' ? '100' : Math.round(abilityCost(p, ab))) : '';
      const why = BLOCK_RU[block] || block;
      if (abar[i]) { abar[i].querySelector('b').textContent = label; abar[i].querySelector('small').textContent = ab ? `${cost} Эф · ${block && block !== 'cooldown' ? why : +ab.cooldown.toFixed(1) + ' с'}` : ''; }
      if (touch[i]) {
        // the full name, smaller when it is long, so it fits the round button
        const sp = touch[i].querySelector('span');
        sp.textContent = i === 3 ? 'УЛЬТ' : label;
        sp.style.fontSize = i === 3 || label.length <= 10 ? '' : label.length <= 16 ? '9px' : '8px';
      }
    }
  }
}

function chips(f, m, i) {
  const st = f.st, out = [];
  const add = (t, cls) => out.push(`<span class="chip ${cls}">${t}</span>`);
  if (f.overflow) add('Переполнение +10%', 'gold');
  if (f.charging) add('Заряд', 'good');
  if (st.stun > 0 && f.hitstun > 0) add('Оглушён', 'bad');
  if (st.slow > 0) add('Замедлен', 'bad');
  if (st.silence > 0) add('Немота', 'bad');
  if (st.reshaped > 0) add('Перекроен', 'bad');
  if (st.rule) add('Правило: без способностей', 'bad');
  if (st.bomb !== false) add('Бомба', 'bad');
  if (st.timedBomb) add('Печати ' + st.timedBomb.t.toFixed(1), 'bad');
  if (st.nullify > 0) add('Следующее действие: ноль', 'bad');
  if (st.hypno > 0) add('Гипноз', 'bad');
  if (st.forced > 0) add('Подчинён', 'bad');
  if (hasFlag(f, 'barrier')) add('Бесконечность', 'good');
  if (hasFlag(f, 'reflect')) add('Отражение', 'good');
  if (hasFlag(f, 'erase')) add('Время пропущено', 'good');
  else if (hasFlag(f, 'intangible')) add('В фазе', 'good');
  if (hasFlag(f, 'rubber')) add('Мультяшный мир', 'good');
  if (f.stolen) add('Украдено: ' + f.stolen.name, 'good');
  if (f.loadout?.passive?.params?.returnByDeath && !f.usedReturn) add('Возврат готов', 'good');
  const html = out.join('');
  const el = $('#chips' + i);
  if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; }
}

// "Still Frame / Inspired by: DIO — JoJo's ..." next to the caster's bar
const callTimers = [0, 0];
export function callout(f, ab) {
  if (ab.type === 'ultimate') return ultBanner(ab);
  const el = $('#call' + f.idx);
  el.style.setProperty('--c', ab.params.color || '#fff');
  el.querySelector('b').textContent = ab.name;
  el.querySelector('span').textContent = credit(ab);
  el.classList.add('on');
  clearTimeout(callTimers[f.idx]);
  callTimers[f.idx] = setTimeout(() => el.classList.remove('on'), 1800);
}

let ultTimer = 0;
export function ultBanner(ab) {
  const el = $('#ult');
  el.style.setProperty('--c', ab.params.color || '#fff');
  el.querySelector('b').textContent = ab.name;
  el.querySelector('span').textContent = credit(ab);
  el.classList.add('on');
  clearTimeout(ultTimer);
  ultTimer = setTimeout(() => el.classList.remove('on'), 1600);
}

let bannerTimer = 0;
export function banner(text, sub, secs) {
  const el = $('#banner');
  el.innerHTML = '';
  el.append(text);
  if (sub) { const s = document.createElement('small'); s.textContent = sub; el.append(s); }
  el.classList.add('on');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => el.classList.remove('on'), secs * 1000);
}

// floating numbers and words over the fighters
const floats = [];
export function float(view, x, y, z, text, cls = '') {
  if (floats.length > 24) floats.shift().el.remove();
  const el = document.createElement('div');
  el.className = 'ft ' + cls;
  el.textContent = text;
  $('#floats').append(el);
  floats.push({ el, x, y, z, t: 0, dx: (Math.random() - 0.5) * 30 });
}

export function updateFloats(view, dt) {
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i];
    f.t += dt;
    if (f.t > 0.9) { f.el.remove(); floats.splice(i, 1); continue; }
    const s = view.toScreen(f.x, f.y + f.t * 0.8, f.z);
    f.el.style.transform = `translate(${s.x + f.dx * f.t - 20}px, ${s.y}px) scale(${1 + Math.max(0, 0.25 - f.t)})`;
    f.el.style.opacity = s.visible ? String(Math.min(1, (0.9 - f.t) * 3)) : '0';
  }
}

export function clearFloats() { for (const f of floats) f.el.remove(); floats.length = 0; }
