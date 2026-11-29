// HOLLOW: the shared core of the game.
// It owns the renderer, the camera, the player's look, the weapons, blood and other effects, the HUD and the menus.
// Each mode (purge.js, shaft.js) builds its own world, moves the player and the monsters,
// and answers one question for the weapons: "what does this ray hit?" (hitscan).
import * as THREE from './three.min.js';
import * as M from './models.js';
import { input, initInput, consume, releaseAll } from './input.js';
import { unlockAudio, audioSettings, sfxPlay, ambience, stopAmbience, say } from './audio.js';
import { Purge } from './purge.js';
import { Shaft } from './shaft.js';
import { CamFx } from './camfx.js';

const $ = id => document.getElementById(id);
const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;

// ---------------- settings and records ----------------
const SET = Object.assign({ sens: 1, vol: 0.8, voice: true, shake: true }, JSON.parse(localStorage.getItem('hollow_set') || '{}'));
let REC = Object.assign({ purgeFloor: 0, purgeKills: 0, shaftHeight: 0 }, JSON.parse(localStorage.getItem('hollow_rec') || '{}'));
let cloud = null;
function saveSet() { localStorage.setItem('hollow_set', JSON.stringify(SET)); audioSettings({ volume: SET.vol, voice: SET.voice }); }
function saveRec() {
  localStorage.setItem('hollow_rec', JSON.stringify(REC));
  if (cloud) cloud.set('rec', REC).catch(() => {});
}

// ---------------- renderer ----------------
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
// tone mapping happens in the camera shader (camfx.js), the scene renders into an HDR image first
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.autoClear = false;
// The game draws at a low resolution (LOW_H pixels tall) and the browser blows it up without smoothing,
// so every pixel of the world, the monsters and the guns is a real, visible pixel.
const LOW_H = 240;
let LW = 427, LH = LOW_H;
function resize() {
  LH = LOW_H; LW = Math.round(LOW_H * innerWidth / innerHeight);
  renderer.setPixelRatio(1);
  renderer.setSize(LW, LH, false);
  fx.setSize(LW, LH);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  viewCam.aspect = camera.aspect; viewCam.updateProjectionMatrix();
}
M.makeTextures(); M.makeMaterials();
const ENV = M.makeEnv(renderer);
const fx = new CamFx(renderer);

const camera = new THREE.PerspectiveCamera(72, 1, 0.05, 400);
camera.rotation.order = 'YXZ';
// weapon layer: the gun and hands in their own small scene, drawn over the world (never clips into walls)
const viewScene = new THREE.Scene(), viewCam = new THREE.PerspectiveCamera(58, 1, 0.01, 10);
viewScene.environment = ENV; viewScene.environmentIntensity = 0.5;
viewScene.add(new THREE.HemisphereLight(0xa898b8, 0x302838, 2.4));
const viewKey = new THREE.DirectionalLight(0xfff1dc, 2.6); viewKey.position.set(1, 2, 1); viewScene.add(viewKey);
const viewFill = new THREE.PointLight(0xffb060, 0, 3, 2); viewFill.position.set(0, 0.1, -0.7); viewScene.add(viewFill);
const viewRoot = new THREE.Group(); viewScene.add(viewRoot);
addEventListener('resize', resize); resize();


// ---------------- the shared game object every mode receives ----------------
const G = {
  THREE, M, renderer, camera, scene: null, input, ENV,
  player: { pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, pitch: 0, roll: 0, hp: 100, maxHp: 100, alive: true, eye: 1.6, moving: 0, grounded: true },
  time: 0, recoil: { p: 0, y: 0 }, trauma: 0, fovTarget: 72, scoped: false,
  flashlight: null,
};

// ---------------- weapons ----------------
const WEAPONS = {
  shotgun: { name: 'Дробовик', make: M.makeShotgun, mag: 6, reserve: 24, maxReserve: 60, pellets: 9, spread: 0.06, dmg: 13,
    rate: 0.85, reload: 2.0, kick: 0.07, snd: 'shotgun', range: 45, anim: 'pump' },
  pistol: { name: 'Пистолет', make: M.makePistol, mag: 12, reserve: Infinity, pellets: 1, spread: 0.014, dmg: 26,
    rate: 0.2, reload: 1.15, kick: 0.028, snd: 'pistol', range: 70, anim: 'slide' },
  sniper: { name: 'Винтовка', make: M.makeSniper, mag: 5, reserve: Infinity, pellets: 1, spread: 0.03, adsSpread: 0, dmg: 999,
    rate: 0.7, reload: 1.5, kick: 0.13, snd: 'sniper', range: 260, anim: 'bolt' },
};
let arsenal = [], cur = null, switchT = 0;
function makeArsenal(ids) {
  viewRoot.clear(); arsenal = ids.map(id => {
    const def = WEAPONS[id], model = def.make();
    model.root.visible = false; viewRoot.add(model.root);
    return { id, def, model, ammo: def.mag, reserve: def.reserve, cool: 0, reloading: 0, kick: 0, ads: 0, aiming: false, anim: 0 };
  });
  cur = arsenal[0]; cur.model.root.visible = true; switchT = 0.4;
}
G.weapon = () => cur;
G.addAmmo = (id, n) => { const w = arsenal.find(a => a.id === id); if (!w || w.reserve === Infinity) return false;
  if (w.reserve >= w.def.maxReserve) return false; w.reserve = Math.min(w.def.maxReserve, w.reserve + n); return true; };
G.refill = n => { cur.ammo = Math.min(cur.def.mag, cur.ammo + n); };

function startReload(w) {
  if (w.reloading > 0 || w.ammo >= w.def.mag || w.reserve <= 0) return;
  w.reloading = w.def.reload; w.aiming = false; sfxPlay.reload();
  if (Math.random() < 0.3) say('Перезаряжаю.', { gap: 12 });
}

const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
function fire(w) {
  if (w.cool > 0 || w.reloading > 0 || switchT > 0) return;
  if (w.ammo <= 0) { sfxPlay.empty(); startReload(w); w.cool = 0.3; return; }
  w.ammo--; w.cool = w.def.rate; w.kick = 1; w.anim = 1;
  sfxPlay[w.def.snd]();
  Platform.haptic(w.id === 'pistol' ? 'light' : 'heavy');
  // aim with this frame's look, not the one from the last rendered frame
  const pl = G.player;
  camera.position.set(pl.pos.x, pl.pos.y + pl.eye, pl.pos.z);
  camera.rotation.set(pl.pitch + G.recoil.p, pl.yaw + G.recoil.y, pl.roll); camera.updateMatrixWorld();
  camera.getWorldPosition(_o); camera.getWorldDirection(_f);
  _r.set(1, 0, 0).applyQuaternion(camera.quaternion); _u.set(0, 1, 0).applyQuaternion(camera.quaternion);
  const spread = w.ads > 0.8 && w.def.adsSpread !== undefined ? w.def.adsSpread : w.def.spread;
  let anyHit = false, kills = 0;
  const hits = [];
  for (let i = 0; i < w.def.pellets; i++) {
    const a = Math.random() * Math.PI * 2, r = spread * Math.sqrt(Math.random());
    _d.copy(_f).addScaledVector(_r, Math.cos(a) * r).addScaledVector(_u, Math.sin(a) * r).normalize();
    const h = G.mode.hitscan(_o, _d, w.def.range);
    if (!h) continue;
    hits.push(h);
    if (h.enemy) {
      anyHit = true;
      const falloff = w.id === 'shotgun' ? THREE.MathUtils.clamp(1.4 - h.dist / 14, 0.25, 1) : 1;
      const killed = G.mode.damageEnemy(h.enemy, w.def.dmg * falloff * (h.head ? 1.8 : 1), h, _d);
      bloodBurst(h.point, _d, w.id === 'shotgun' ? 4 : 10, h.head ? 1.4 : 1);
      if (killed) kills++;
    } else if (h.point) {
      puff(h.point, h.normal);
    }
    if (w.id === 'sniper') tracer(_o, h.point || _o.clone().addScaledVector(_d, w.def.range));
  }
  if (w.id === 'sniper' && !hits.length) tracer(_o, _o.clone().addScaledVector(_f, 120));
  if (anyHit) { sfxPlay.hit(hits.some(h => h.head)); hitMarker(); }
  // recoil: part of it moves your aim for good, the rest is a visual kick that springs back
  const k = w.def.kick * (w.ads > 0.8 ? 0.7 : 1);
  G.player.pitch += k * 0.35; G.recoil.p += k; G.recoil.y += (Math.random() - 0.5) * k * 0.6;
  G.trauma = Math.min(1, G.trauma + (w.id === 'pistol' ? 0.12 : 0.35));
  muzzle(w);
  G.mode.onFire && G.mode.onFire(w, _f.clone(), hits, kills);
  if (w.ammo === 0) setTimeout(() => startReload(w), 350);
}

let flashT = 0;
function muzzle(w) {
  const f = w.model.flash; f.visible = true; f.rotation.z = Math.random() * 6; flashT = 0.06;
  if (G.flashlight) G.flashlight.userData.burst = 0.07;
}

// view model: hip or aimed position, walk bob, sway behind the look, kick, reload dip, weapon swap
const sway = new THREE.Vector2();
function updateWeapon(dt) {
  const w = cur; if (!w) return;
  w.cool = Math.max(0, w.cool - dt);
  if (w.reloading > 0) { w.reloading -= dt; if (w.reloading <= 0) { const n = Math.min(w.def.mag - w.ammo, w.reserve); w.ammo += n; if (w.reserve !== Infinity) w.reserve -= n; } }
  if (switchT > 0) switchT = Math.max(0, switchT - dt);
  w.ads = THREE.MathUtils.damp(w.ads, w.aiming ? 1 : 0, 14, dt);
  w.kick = THREE.MathUtils.damp(w.kick, 0, 10, dt);
  w.anim = Math.max(0, w.anim - dt * 1.6);
  if (flashT > 0) { flashT -= dt; if (flashT <= 0) w.model.flash.visible = false; }
  viewFill.intensity = flashT > 0 ? 6 : 0;
  sway.x = THREE.MathUtils.damp(sway.x, THREE.MathUtils.clamp(-input.look.x * 0.0015, -0.06, 0.06), 8, dt);
  sway.y = THREE.MathUtils.damp(sway.y, THREE.MathUtils.clamp(input.look.y * 0.0015, -0.06, 0.06), 8, dt);
  const r = w.model.root, hip = w.model.hip, ads = w.model.ads || hip, a = w.ads;
  const bob = G.player.moving * (1 - a * 0.9), t = G.time * 9;
  const rl = w.reloading > 0 ? Math.sin(Math.min(1, 1 - w.reloading / w.def.reload) * Math.PI) : 0;
  const sw = switchT > 0 ? switchT / 0.4 : 0;
  r.position.set(
    THREE.MathUtils.lerp(hip.x, ads.x, a) + Math.cos(t / 2) * 0.012 * bob + sway.x,
    THREE.MathUtils.lerp(hip.y, ads.y, a) - Math.abs(Math.sin(t / 2)) * 0.012 * bob + sway.y - rl * 0.12 - sw * 0.35,
    THREE.MathUtils.lerp(hip.z, ads.z, a) + w.kick * (w.id === 'sniper' ? 0.12 : 0.08));
  r.rotation.set(w.kick * 0.18 + rl * 0.5 + sw * 0.8, sway.x * 2, rl * 0.6 + sway.x * 1.5);
  // pump, slide and bolt move after each shot
  const ph = Math.sin(Math.min(1, (1 - w.anim) * 1.6) * Math.PI);
  if (w.model.pump) w.model.pump.position.z = -0.36 + (w.anim > 0 && w.anim < 0.7 ? ph * 0.09 : 0);
  if (w.model.slide) w.model.slide.position.z = -0.08 + (w.anim > 0.75 ? 0.04 : 0);
  if (w.model.bolt) { const b = w.anim > 0 && w.anim < 0.75 ? ph : 0; w.model.bolt.rotation.z = b * 1.2; w.model.bolt.position.z = 0.06 + b * 0.07; }
  // through the scope the rifle disappears and the screen becomes the lens
  const scoped = w.id === 'sniper' && a > 0.92;
  G.scoped = scoped;
  r.visible = !scoped;
  $('scope').classList.toggle('on', scoped);
  $('cross').style.opacity = a > 0.3 ? 0 : 1;
  G.fovTarget = w.id === 'sniper' ? THREE.MathUtils.lerp(72, 20, Math.max(0, (a - 0.6) / 0.4)) : 72 - a * 8;
}

// ---------------- effects: blood, dust, tracers, decals ----------------
const BLOOD_N = 420;
let bloodMesh, blood = [], decals = [], decalI = 0, puffs = [], tracers = [];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
function initFx(scene) {
  bloodMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), M.MAT.blood, BLOOD_N);
  bloodMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); bloodMesh.frustumCulled = false; bloodMesh.count = 0;
  scene.add(bloodMesh); blood = []; decals = []; decalI = 0; puffs = []; tracers = [];
  for (let i = 0; i < 70; i++) {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), M.MAT.bloodDecal); d.visible = false; scene.add(d); decals.push(d);
  }
  const pm = new THREE.SpriteMaterial({ map: M.TEX.glow, color: 0x8a8070, transparent: true, depthWrite: false, opacity: 0.6 });
  for (let i = 0; i < 24; i++) { const s = new THREE.Sprite(pm.clone()); s.visible = false; scene.add(s); puffs.push({ s, t: 0 }); }
  const tm = new THREE.LineBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.8 });
  for (let i = 0; i < 6; i++) { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), tm.clone()); l.visible = false; l.frustumCulled = false; scene.add(l); tracers.push({ l, t: 0 }); }
}
function bloodBurst(p, dir, n, power = 1) {
  for (let i = 0; i < n; i++) {
    if (blood.length >= BLOOD_N) blood.shift();
    blood.push({ p: p.clone(), v: new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 3.5, (Math.random() - 0.5) * 4).addScaledVector(dir, 3 + Math.random() * 3).multiplyScalar(power),
      life: 1.2 + Math.random() * 0.8, s: 0.025 + Math.random() * 0.045 });
  }
}
G.bloodBurst = bloodBurst;
G.clearDecals = () => decals.forEach(d => { d.visible = false; });
G.decal = function (p, n, size) {
  const d = decals[decalI++ % decals.length];
  d.position.copy(p).addScaledVector(n, 0.01);
  d.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
  d.rotateZ(Math.random() * 6.28); d.scale.setScalar(size); d.visible = true;
};
function puff(p, n) {
  const f = puffs.find(x => x.t <= 0) || puffs[0];
  f.s.position.copy(p).addScaledVector(n || _u.set(0, 1, 0), 0.05); f.t = 0.5; f.s.visible = true;
}
function tracer(a, b) {
  const t = tracers.find(x => x.t <= 0) || tracers[0];
  const pa = t.l.geometry.attributes.position;
  pa.setXYZ(0, a.x, a.y - 0.12, a.z); pa.setXYZ(1, b.x, b.y, b.z); pa.needsUpdate = true;
  t.t = 0.25; t.l.visible = true;
}
function updateFx(dt) {
  let n = 0;
  for (let i = blood.length - 1; i >= 0; i--) {
    const b = blood[i]; b.life -= dt;
    b.v.y -= 14 * dt; b.p.addScaledVector(b.v, dt);
    const gy = G.mode.groundAt ? G.mode.groundAt(b.p) : -Infinity;
    if (b.p.y < gy) { if (Math.random() < 0.12) G.decal(new THREE.Vector3(b.p.x, gy, b.p.z), _u.set(0, 1, 0), 0.25 + Math.random() * 0.4); blood.splice(i, 1); continue; }
    if (b.life <= 0) { blood.splice(i, 1); continue; }
    _m.compose(b.p, _q.identity(), _s.setScalar(b.s * Math.min(1, b.life * 2))); bloodMesh.setMatrixAt(n++, _m);
  }
  bloodMesh.count = n; bloodMesh.instanceMatrix.needsUpdate = true;
  for (const f of puffs) if (f.t > 0) { f.t -= dt; f.s.scale.setScalar(0.2 + (0.5 - f.t) * 1.2); f.s.material.opacity = f.t * 1.2; if (f.t <= 0) f.s.visible = false; }
  for (const t of tracers) if (t.t > 0) { t.t -= dt; t.l.material.opacity = t.t * 3; if (t.t <= 0) t.l.visible = false; }
}

// ---------------- HUD helpers ----------------
let toastT = 0, comboT = 0, hurtV = 0;
G.info = (big, small) => { $('info').querySelector('.big').textContent = big; $('info').querySelector('.small').textContent = small; };
G.toast = (title, sub = '', dur = 2.5) => {
  const el = $('toast'); el.textContent = title;
  if (sub) { const s = document.createElement('small'); s.textContent = sub; el.appendChild(s); }
  el.classList.add('on'); toastT = dur;
};
G.combo = text => { const el = $('combo'); el.textContent = text; el.classList.add('on'); comboT = 1.2; };
function hitMarker() { const h = $('hitm'); h.classList.remove('on'); void h.offsetWidth; h.classList.add('on'); setTimeout(() => h.classList.remove('on'), 60); }
G.damage = function (n, from) {
  const p = G.player; if (!p.alive) return;
  p.hp = Math.max(0, p.hp - n); hurtV = Math.min(1, hurtV + n / p.maxHp * 4); fx.pulse(Math.min(0.9, 0.2 + n / p.maxHp * 8));
  G.trauma = Math.min(1, G.trauma + n / p.maxHp * 2.5);
  sfxPlay.hurt(); Platform.haptic('heavy');
  if (p.hp > 0 && p.hp < p.maxHp * 0.35) say('Кровь... моя. Надо держаться.', { gap: 20 });
  if (p.hp <= 0) die();
};
G.heal = n => { const p = G.player; if (p.hp >= p.maxHp) return false; p.hp = Math.min(p.maxHp, p.hp + n); return true; };
G.setButtons = list => { for (const [id, k] of [['bAim', 'aim'], ['bSwap', 'swap'], ['bJump', 'jump'], ['bReload', 'reload']]) $(id).classList.toggle('hide', !list.includes(k)); };

function updateHud(dt) {
  const p = G.player, w = cur;
  $('hp').querySelector('i').style.width = (p.hp / p.maxHp * 100) + '%';
  const am = $('ammo');
  am.querySelector('.w').textContent = w.def.name;
  am.querySelector('b').textContent = w.ammo;
  am.querySelector('span').textContent = w.reserve === Infinity ? '/ ∞' : '/ ' + w.reserve;
  am.querySelector('.rl').textContent = w.reloading > 0 ? 'ПЕРЕЗАРЯДКА' : (w.ammo === 0 ? 'ПУСТО' : '');
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('on'); }
  if (comboT > 0) { comboT -= dt; if (comboT <= 0) $('combo').classList.remove('on'); }
  hurtV = Math.max(0, hurtV - dt * 0.8);
  const rt = G.time | 0; $('rec').textContent = 'REC  ' + [rt / 3600 | 0, (rt / 60 | 0) % 60, rt % 60].map(v => String(v).padStart(2, '0')).join(':');
  if (p.hp < p.maxHp * 0.3 && p.alive) { G.hbT = (G.hbT || 0) - dt; if (G.hbT <= 0) { G.hbT = 0.9; sfxPlay.heartbeat(); } }
}

// ---------------- game flow ----------------
let state = 'boot', modeId = null;
function show(id, on) { $(id).classList.toggle('hide', !on); }

function disposeScene(s) {
  s.traverse(o => { if (o.geometry && !o.userData.shared) o.geometry.dispose(); });
}

function startMode(id) {
  unlockAudio();
  if (G.scene) { G.mode.dispose && G.mode.dispose(); disposeScene(G.scene); }
  modeId = id;
  const scene = new THREE.Scene(); G.scene = scene;
  scene.add(camera);
  const fl = new THREE.SpotLight(0xe8f0ff, 16, 28, 0.48, 0.7, 1.0);
  fl.position.set(0.25, -0.15, 0); fl.target.position.set(0, 0, -1); camera.add(fl); camera.add(fl.target);
  G.flashlight = fl;
  const p = G.player;
  p.hp = p.maxHp = 100; p.alive = true; p.vel.set(0, 0, 0); p.yaw = 0; p.pitch = 0; p.roll = 0;
  G.recoil.p = G.recoil.y = 0; G.trauma = 0; G.time = 0; G.interference = 0; G.darkness = 0; G.exposure = 1.5; hurtV = 0;
  initFx(scene);
  G.mode = id === 'purge' ? new Purge(G) : new Shaft(G);
  makeArsenal(G.mode.weapons);
  G.mode.build(REC);
  show('menu', false); show('over', false); show('pause', false);
  show('hud', true); show('ctl', true);
  $('darkbar').classList.toggle('hide', id !== 'shaft');
  G.setButtons(id === 'purge' ? ['swap', 'jump', 'reload'] : ['aim', 'jump', 'reload']);
  ambience(id);
  state = 'play'; input.enabled = true;
  Platform.back(pause);
}

function pause() {
  if (state !== 'play') return;
  state = 'pause'; input.enabled = false; releaseAll(); show('pause', true);
  Platform.back(resume);
}
function resume() { show('pause', false); show('settings', false); state = 'play'; input.enabled = true; Platform.back(pause); }

function die() {
  const p = G.player; p.alive = false; input.enabled = false; releaseAll();
  say('Не... сейчас...', { force: true });
  state = 'dying';
  setTimeout(gameOver, 1600);
}
function gameOver() {
  state = 'over';
  const r = G.mode.result(REC);
  if (r.newRecord) saveRec();
  $('overT').textContent = r.title; $('overS').textContent = r.sub;
  const st = $('overStats'); st.textContent = '';
  for (const [label, val] of r.stats) { const d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'); b.textContent = val; s.textContent = label; d.append(b, s); st.appendChild(d); }
  show('over', true); $('scope').classList.remove('on');
  Platform.back(toMenu);
}
G.win = gameOver;

function toMenu() {
  state = 'menu'; input.enabled = false; releaseAll(); stopAmbience();
  ['hud', 'ctl', 'pause', 'over', 'settings'].forEach(i => show(i, false));
  $('scope').classList.remove('on');
  $('recPurge').textContent = REC.purgeFloor ? `Рекорд: этаж ${REC.purgeFloor} · ${REC.purgeKills} убийств` : 'Рекорда пока нет';
  $('recShaft').textContent = REC.shaftHeight ? `Рекорд: ${Math.floor(REC.shaftHeight)} м` : 'Рекорда пока нет';
  show('menu', true);
  Platform.back(() => Platform.home());
}

// ---------------- main loop ----------------
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  // rAF timestamps can come slightly before the last performance.now(), so clamp at 0 too
  let dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
  // drop resolution once if the phone cannot keep up
  if (!G.scene) return;
  if (state === 'play' || state === 'dying') {
    G.time += dt;
    const p = G.player, w = cur;
    if (state === 'play') {
      const fovK = camera.fov / 72;
      p.yaw -= input.look.x * 0.0042 * SET.sens * fovK;
      p.pitch = THREE.MathUtils.clamp(p.pitch - input.look.y * 0.0042 * SET.sens * fovK, -1.5, 1.5);
      if (input.aimPressed && G.mode.weapons.includes('sniper')) w.aiming = !w.aiming && w.reloading <= 0;
      if (input.swapPressed && arsenal.length > 1) {
        w.model.root.visible = false; w.aiming = false; w.reloading = 0;
        cur = arsenal[(arsenal.indexOf(w) + 1) % arsenal.length]; cur.model.root.visible = true; switchT = 0.4; sfxPlay.reload();
      }
      if (input.reloadPressed) startReload(cur);
      if (input.firePressed || (input.fire && cur.id === 'pistol' && cur.cool <= 0)) fire(cur);
    }
    G.mode.update(dt);
    updateWeapon(dt); updateFx(dt); updateHud(dt);
    // camera: position from the mode, rotation from look + recoil + scope sway + shake
    G.recoil.p = THREE.MathUtils.damp(G.recoil.p, 0, 9, dt); G.recoil.y = THREE.MathUtils.damp(G.recoil.y, 0, 9, dt);
    G.trauma = Math.max(0, G.trauma - dt * 1.6);
    const sh = SET.shake ? G.trauma * G.trauma : 0;
    const swayK = G.scoped ? 1 : 0;
    camera.position.set(p.pos.x, p.pos.y + p.eye, p.pos.z);
    camera.rotation.set(
      p.pitch + G.recoil.p + Math.sin(G.time * 1.1) * 0.006 * swayK + (Math.random() - 0.5) * 0.05 * sh,
      p.yaw + G.recoil.y + Math.sin(G.time * 0.7) * 0.008 * swayK + (Math.random() - 0.5) * 0.05 * sh,
      p.roll + (Math.random() - 0.5) * 0.03 * sh);
    if (state === 'dying') { p.roll = THREE.MathUtils.damp(p.roll, 1.2, 3, dt); p.eye = THREE.MathUtils.damp(p.eye, 0.3, 3, dt); }
    camera.fov = THREE.MathUtils.damp(camera.fov, G.fovTarget, 16, dt); camera.updateProjectionMatrix();
    if (G.flashlight) {
      const fl = G.flashlight; fl.userData.burst = Math.max(0, (fl.userData.burst || 0) - dt);
      fl.intensity = 16 * (G.flashFlicker || 1) + (fl.userData.burst > 0 ? 30 : 0);
    }
    consume();
  }
  const p = G.player;
  fx.update(dt, G.time, { hurt: Math.min(1, hurtV), low: p.alive ? THREE.MathUtils.clamp(1 - p.hp / (p.maxHp * 0.45), 0, 1) : 1,
    near: G.interference || 0, dark: G.darkness || 0, exposure: G.exposure || 1.15 });
  fx.begin();
  renderer.render(G.scene, camera);
  if (state === 'play' || state === 'pause') { renderer.clearDepth(); renderer.render(viewScene, viewCam); }
  fx.end();
}

// ---------------- UI wiring ----------------
function bindSettings() {
  $('sSens').value = SET.sens; $('sVol').value = SET.vol;
  $('sVoice').classList.toggle('on', SET.voice); $('sShake').classList.toggle('on', SET.shake);
  $('sSens').oninput = e => { SET.sens = +e.target.value; saveSet(); };
  $('sVol').oninput = e => { SET.vol = +e.target.value; saveSet(); };
  $('sVoice').onclick = () => { SET.voice = !SET.voice; $('sVoice').classList.toggle('on', SET.voice); saveSet(); if (SET.voice) { unlockAudio(); say('Я здесь.', { force: true }); } };
  $('sShake').onclick = () => { SET.shake = !SET.shake; $('sShake').classList.toggle('on', SET.shake); saveSet(); };
}
document.querySelectorAll('.mode').forEach(b => b.addEventListener('click', () => { sfxPlay.ui(); startMode(b.dataset.mode); }));
$('bSettings').onclick = () => { unlockAudio(); show('settings', true); };
$('bSetDone').onclick = () => show('settings', false);
$('bLibrary').onclick = () => Platform.home();
$('bPause').addEventListener('click', pause);
$('bPause').addEventListener('touchstart', e => { e.stopPropagation(); }, { passive: true });
$('bResume').onclick = resume;
$('bRestart').onclick = () => startMode(modeId);
$('bPauseSet').onclick = () => show('settings', true);
$('bToMenu').onclick = toMenu;
$('bAgain').onclick = () => startMode(modeId);
$('bOverMenu').onclick = toMenu;
addEventListener('keydown', e => { if (e.code === 'Escape' || e.code === 'KeyP') state === 'play' ? pause() : state === 'pause' && resume(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

(async () => {
  const me = await Platform.boot({ quiet: true });
  if (!me) { $('loading').remove(); return; }
  $('rotate').classList.add('need');
  initInput($('ctl'));
  bindSettings(); saveSet();
  cloud = Platform.cloud('hollow');
  try { const r = await cloud.get('rec'); if (r) for (const k in REC) REC[k] = Math.max(REC[k] || 0, r[k] || 0); } catch (e) {}
  $('loading').remove();
  toMenu();
  requestAnimationFrame(frame);
  if (window.__autostart) startMode(window.__autostart);
})();

window.__G = G;   // handy for debugging from the console
