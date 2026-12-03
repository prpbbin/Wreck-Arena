// Set selection and the Set Editor (Power Budget layers 1 and 2 are shown live here).
// Custom sets are saved in localStorage (and Telegram's cloud when the game runs in Telegram),
// and can be exported and imported as JSON.
import { CONFIG } from './config.js';
import { SETS, ABILITIES, RAW_ABILITIES, credit, setById } from './data.js';
import { setScore, abilityScore } from './power.js';
import { sfx } from './audio.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = 'ac_custom_sets';
const FORMAT = 'aether-clash-sets';

let custom = [];
let cloud = null;

export async function initStore(cloudSave) {
  cloud = cloudSave;
  try { custom = JSON.parse(localStorage.getItem(LS) || '[]'); } catch { custom = []; }
  if (!custom.length && cloud) {
    try { const c = await cloud.get('sets'); if (Array.isArray(c)) custom = c; } catch {}
  }
  custom = custom.filter(s => validate(s).ok);
}

function persist() {
  localStorage.setItem(LS, JSON.stringify(custom));
  if (cloud) cloud.set('sets', custom).catch(() => {});
}

export const allSets = () => [...SETS, ...custom];
export const findSet = id => setById(id) || custom.find(s => s.id === id);
const abilitiesOf = s => [...s.abilities, s.ultimate, s.passive].map(id => ABILITIES[id]).filter(Boolean);

// is this a correct set under the budget?
export function validate(s) {
  if (!s || typeof s !== 'object') return { ok: false, error: 'это не сет' };
  if (!Array.isArray(s.abilities) || s.abilities.length !== 3) return { ok: false, error: 'нужно 3 способности' };
  const actives = s.abilities.map(id => ABILITIES[id]);
  if (actives.some(a => !a || a.type !== 'active')) return { ok: false, error: 'неизвестная или неподходящая способность' };
  if (new Set(s.abilities).size !== 3) return { ok: false, error: 'одна способность дважды' };
  if (ABILITIES[s.ultimate]?.type !== 'ultimate') return { ok: false, error: 'нужна ульта' };
  if (ABILITIES[s.passive]?.type !== 'passive') return { ok: false, error: 'нужна пассивка' };
  const sc = setScore(abilitiesOf(s));
  if (sc.over > 0) return { ok: false, error: `бюджет превышен на ${sc.over.toFixed(1)}`, score: sc };
  return { ok: true, score: sc };
}

// ---------- the selection screen ----------

const sel = { tab: 'preset', mine: null, opp: 'random', onFight: null, onBack: null };

export function openSelect({ mine, opp, onFight, onBack }) {
  Object.assign(sel, { mine: mine || SETS[9].id, opp: opp || 'random', onFight, onBack });
  if (!findSet(sel.mine)) sel.mine = SETS[9].id;
  sel.tab = custom.some(s => s.id === sel.mine) ? 'custom' : 'preset';
  $('#selectScr').classList.remove('hide');
  renderSelect();
}

function renderSelect() {
  document.querySelectorAll('#selTab button').forEach(b => b.classList.toggle('on', b.dataset.v === sel.tab));
  const list = $('#setList');
  let html = '';
  if (sel.tab === 'preset') {
    let grp = '';
    for (const s of SETS) {
      if (s.group !== grp) { grp = s.group; html += `<div class="grp">${esc(grp)}</div>`; }
      html += row(s);
    }
  } else {
    html += `<button class="btn small" id="newSet" style="width:100%;margin:2px 0 8px">+ Создать сет</button>`;
    if (!custom.length) html += `<p class="note">Сетов пока нет. Бери любые способности из всех 20 сетов и уложись в бюджет ${CONFIG.POWER.SET_BUDGET}.</p>`;
    for (const s of custom) html += row(s);
  }
  list.innerHTML = html;
  list.querySelectorAll('.setrow').forEach(b => b.onclick = () => { sel.mine = b.dataset.id; sfx.ui(); renderSelect(); });
  const nb = $('#newSet'); if (nb) nb.onclick = () => openEditor(null);

  const opp = $('#oppSel');
  opp.innerHTML = `<option value="random">Случайный сет</option>` + allSets().map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
  opp.value = findSet(sel.opp) ? sel.opp : 'random';
  opp.onchange = () => { sel.opp = opp.value; };
  renderDetail($('#setDetail'), findSet(sel.mine));
}

function row(s) {
  const src = s.source ? `${s.source.character}` : 'Свой сет';
  const sc = setScore(abilitiesOf(s)).total;
  return `<button class="setrow ${s.id === sel.mine ? 'on' : ''}" data-id="${esc(s.id)}" style="--c:${esc(s.color || '#6fe0ff')}">
    <i></i><div><b>${esc(s.name)}</b><span>${esc(src)}</span></div><em>${sc.toFixed(0)}</em></button>`;
}

function renderDetail(el, s) {
  if (!s) { el.innerHTML = ''; return; }
  const abs = abilitiesOf(s), sc = setScore(abs);
  const keys = ['K', 'L', 'I', 'U', 'P'];
  let h = `<h2 class="H" style="color:${esc(s.color || '#fff')}">${esc(s.name)}</h2>`;
  h += s.source ? `<div class="note">По мотивам: ${esc(s.source.character)} — ${esc(s.source.anime)} · оригинальная переработка механик</div>` : `<div class="note">Свой сет</div>`;
  abs.forEach((a, i) => { h += abilityCard(a, keys[i]); });
  h += budgetHtml(sc);
  if (!s.source) h += `<div class="bar2"><button class="btn ghost small" id="edEdit">Изменить</button><button class="btn ghost small" id="edDel">Удалить</button><button class="btn ghost small" id="edExp">Экспорт</button></div>`;
  el.innerHTML = h;
  if (!s.source) {
    $('#edEdit').onclick = () => openEditor(s);
    $('#edDel').onclick = () => { if (confirm(`Удалить «${s.name}»?`)) { custom = custom.filter(x => x.id !== s.id); persist(); sel.mine = SETS[9].id; sel.tab = 'preset'; renderSelect(); } };
    $('#edExp').onclick = () => openIO([s]);
  }
}

function abilityCard(a, key) {
  const kind = a.type === 'passive' ? 'пассивка' : a.type === 'ultimate' ? '100 Эфира · ульта' : `${a.aetherCost} Эфира · ${+a.cooldown.toFixed(1)} с`;
  return `<div class="abil"><kbd>${key}</kbd><div><b>${esc(a.name)}</b><div class="cr">${esc(credit(a))}</div>
    <p>${esc(a.desc)}</p>${a.counterplay ? `<p class="cp">Как противостоять: ${esc(a.counterplay)}</p>` : ''}
    <div class="tags">${a.tags.map(t => `<i>${esc(TAG_RU[t] || t)}</i>`).join('')}</div></div>
    <div class="meta">${kind}<br>очки ${abilityScore(a).toFixed(1)}</div></div>`;
}

function budgetHtml(sc) {
  const pct = Math.min(100, sc.total / sc.budget * 100);
  let h = `<div class="budget"><b>Бюджет силы</b>: ${sc.total.toFixed(1)} / ${sc.budget}
    <div class="meter ${sc.over > 0 ? 'over' : ''}"><i style="width:${pct}%"></i></div>
    <div class="note">способности ${sc.sum.toFixed(1)}${sc.penalties.map(p => ` · ${esc(p.why)} +${p.points}`).join('')}</div>`;
  if (sc.over > 0) {
    // say exactly what pushes the set over, the biggest parts first
    const parts = [...sc.items.map(x => ({ t: x.name, v: x.score })), ...sc.penalties.map(p => ({ t: 'штраф ' + p.why, v: p.points }))].sort((a, b) => b.v - a.v);
    h += `<div class="over">Бюджет превышен на ${sc.over.toFixed(1)}. Больше всего дают: ${parts.slice(0, 3).map(p => `${esc(p.t)} ${p.v.toFixed(1)}`).join(', ')}</div>`;
  }
  return h + '</div>';
}

export function initSelectButtons() {
  document.querySelectorAll('#selTab button').forEach(b => b.onclick = () => { sel.tab = b.dataset.v; sfx.ui(); renderSelect(); });
  $('#selBack').onclick = () => { $('#selectScr').classList.add('hide'); sel.onBack && sel.onBack(); };
  $('#fight').onclick = () => {
    const mine = findSet(sel.mine);
    const pool = allSets().filter(s => s.id !== sel.mine);
    const opp = sel.opp === 'random' ? pool[Math.floor(Math.random() * pool.length)] : findSet(sel.opp);
    $('#selectScr').classList.add('hide');
    sel.onFight && sel.onFight(mine, opp, sel.opp);
  };
  // editor
  $('#edBack').onclick = () => { $('#editorScr').classList.add('hide'); $('#selectScr').classList.remove('hide'); renderSelect(); };
  $('#edCreate').onclick = createFromEditor;
  $('#edIO').onclick = () => openIO(custom);
  $('#ioClose').onclick = () => { $('#ioScr').classList.add('hide'); if (!$('#selectScr').classList.contains('hide')) renderSelect(); };
  $('#ioCopy').onclick = () => { navigator.clipboard?.writeText($('#io').value).then(() => msg('Скопировано.'), () => msg('Выдели текст и скопируй его.')); };
  $('#ioFile').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([$('#io').value], { type: 'application/json' }));
    a.download = 'aether-clash-sets.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('#ioOpen').onchange = async e => { const f = e.target.files[0]; if (f) { $('#io').value = await f.text(); importJson(); } e.target.value = ''; };
  $('#ioImport').onclick = importJson;
}

// ---------- the editor ----------

const ed = { id: null, name: '', abilities: [null, null, null], ultimate: null, passive: null, slot: 0, tag: '' };
const SLOT_KEYS = ['K', 'L', 'I', 'U', 'P'];
const slotType = i => i < 3 ? 'active' : i === 3 ? 'ultimate' : 'passive';
const slotId = i => i < 3 ? ed.abilities[i] : i === 3 ? ed.ultimate : ed.passive;

function openEditor(s) {
  Object.assign(ed, s ? { id: s.id, name: s.name, abilities: [...s.abilities], ultimate: s.ultimate, passive: s.passive }
    : { id: null, name: 'Мой сет ' + (custom.length + 1), abilities: [null, null, null], ultimate: null, passive: null });
  ed.slot = 0; ed.tag = '';
  $('#edName').value = ed.name;
  $('#selectScr').classList.add('hide');
  $('#editorScr').classList.remove('hide');
  renderEditor();
}

function renderEditor() {
  const slots = $('#edSlots');
  let h = '<h3>Твой сет</h3>';
  for (let i = 0; i < 5; i++) {
    const a = ABILITIES[slotId(i)];
    h += `<button class="slot ${i === ed.slot ? 'on' : ''}" data-i="${i}"><kbd>${SLOT_KEYS[i]}</kbd><div>${a
      ? `<b>${esc(a.name)}</b><span>${esc(a.source.character)} · очки ${abilityScore(a).toFixed(1)}</span>`
      : `<b style="color:var(--mute)">выбери: ${TYPE_RU[slotType(i)]}</b>`}</div></button>`;
  }
  const chosen = [...ed.abilities, ed.ultimate, ed.passive].filter(Boolean).map(id => ABILITIES[id]);
  const sc = setScore(chosen);
  h += budgetHtml(sc);
  if (ed.abilities.includes('chr_page') && !ed.abilities.some(id => ABILITIES[id]?.params?.steal)) h += `<p class="note" style="color:var(--gold)">Пустая страница работает только вместе с Охотником за навыками.</p>`;
  slots.innerHTML = h;
  slots.querySelectorAll('.slot').forEach(b => b.onclick = () => { ed.slot = +b.dataset.i; sfx.ui(); renderEditor(); });

  const complete = ed.abilities.every(Boolean) && ed.ultimate && ed.passive;
  const v = complete ? validate({ abilities: ed.abilities, ultimate: ed.ultimate, passive: ed.passive }) : { ok: false };
  $('#edCreate').disabled = !v.ok;
  $('#edCreate').textContent = ed.id ? 'СОХРАНИТЬ' : 'СОЗДАТЬ';
  $('#edCreate').title = v.ok ? '' : complete ? v.error : 'Заполни все пять слотов';

  // the picker for the current slot
  const type = slotType(ed.slot);
  const tags = ['', ...CONFIG_TAGS];
  let p = `<h3>Выбери ${TYPE_RU[type]} для ${SLOT_KEYS[ed.slot]}</h3><div class="tags" style="margin-bottom:6px">` +
    tags.map(t => `<button class="chip ${ed.tag === t ? 'gold' : ''}" data-t="${t}">${t ? TAG_RU[t] : 'все'}</button>`).join('') + '</div>';
  for (const raw of RAW_ABILITIES) {
    const a = ABILITIES[raw.id];
    if (a.type !== type || (ed.tag && !a.tags.includes(ed.tag))) continue;
    const used = ed.slot < 3 && ed.abilities.includes(a.id) && ed.abilities[ed.slot] !== a.id;
    if (used) continue;
    const meta = type === 'passive' ? '' : type === 'ultimate' ? '100 Эф' : `${a.aetherCost} Эф · ${+a.cooldown.toFixed(1)} с`;
    p += `<button class="pick ${slotId(ed.slot) === a.id ? 'on' : ''}" data-id="${a.id}"><em>${meta} · ${abilityScore(a).toFixed(1)}</em>
      <b>${esc(a.name)}</b><span>${esc(credit(a))}</span><span>${esc(a.desc)}</span><div class="tags">${a.tags.map(t => `<i>${TAG_RU[t] || t}</i>`).join('')}</div></button>`;
  }
  const picker = $('#edPicker');
  const scroll = picker.scrollTop;
  picker.innerHTML = p;
  picker.scrollTop = scroll;
  picker.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { ed.tag = b.dataset.t; renderEditor(); });
  picker.querySelectorAll('.pick').forEach(b => b.onclick = () => {
    const id = b.dataset.id;
    if (ed.slot < 3) ed.abilities[ed.slot] = id; else if (ed.slot === 3) ed.ultimate = id; else ed.passive = id;
    sfx.ui();
    // move on to the next empty slot
    const next = [0, 1, 2, 3, 4].find(i => !slotId(i));
    if (next !== undefined) { ed.slot = next; picker.scrollTop = 0; }
    renderEditor();
  });
}
// tag names as the player sees them (the data keeps the English ids)
export const TAG_RU = { time: 'время', space: 'пространство', mind: 'разум', rule: 'правило', soul: 'душа', projectile: 'снаряд',
  melee: 'ближний бой', summon: 'призыв', buff: 'усиление', defense: 'защита', mobility: 'мобильность', steal: 'кража', control: 'контроль' };
const TYPE_RU = { active: 'способность', ultimate: 'ульту', passive: 'пассивку' };
const CONFIG_TAGS = ['time', 'space', 'mind', 'rule', 'soul', 'projectile', 'melee', 'summon', 'buff', 'defense', 'mobility', 'steal'];

function createFromEditor() {
  const name = ($('#edName').value || 'Мой сет').trim().slice(0, 28);
  const s = { id: ed.id || 'c_' + Date.now().toString(36), name, abilities: [...ed.abilities], ultimate: ed.ultimate, passive: ed.passive,
    color: ABILITIES[ed.ultimate]?.params?.color || '#6fe0ff', custom: true };
  const v = validate(s);
  if (!v.ok) { sfx.deny(); return; }
  const i = custom.findIndex(x => x.id === s.id);
  if (i >= 0) custom[i] = s; else custom.push(s);
  persist();
  sfx.full();
  sel.mine = s.id; sel.tab = 'custom';
  $('#editorScr').classList.add('hide');
  $('#selectScr').classList.remove('hide');
  renderSelect();
}

// ---------- import / export ----------

function openIO(sets) {
  $('#io').value = JSON.stringify({ format: FORMAT, version: 1, sets: sets.map(({ id, name, abilities, ultimate, passive, color }) => ({ id, name, abilities, ultimate, passive, color })) }, null, 1);
  msg('');
  $('#ioScr').classList.remove('hide');
}
function msg(t) { $('#ioMsg').textContent = t; }

function importJson() {
  let data;
  try { data = JSON.parse($('#io').value); } catch { msg('Это не JSON.'); sfx.deny(); return; }
  const list = Array.isArray(data) ? data : Array.isArray(data.sets) ? data.sets : [data];
  let ok = 0; const bad = [];
  for (const s of list) {
    const v = validate(s);
    if (!v.ok) { bad.push(`${s?.name || '?'}: ${v.error}`); continue; }
    const clean = { id: typeof s.id === 'string' && /^c_[\w-]{1,30}$/.test(s.id) ? s.id : 'c_' + Date.now().toString(36) + ok,
      name: String(s.name || 'Импорт').slice(0, 28), abilities: s.abilities, ultimate: s.ultimate, passive: s.passive,
      color: /^#[0-9a-f]{3,8}$/i.test(s.color || '') ? s.color : '#6fe0ff', custom: true };
    const i = custom.findIndex(x => x.id === clean.id);
    if (i >= 0) custom[i] = clean; else custom.push(clean);
    ok++;
  }
  persist();
  msg(`Импортировано: ${ok}.` + (bad.length ? ' Пропущено: ' + bad.join('; ') : ''));
  if (ok) { sfx.full(); if (!$('#editorScr').classList.contains('hide')) renderEditor(); }
}
