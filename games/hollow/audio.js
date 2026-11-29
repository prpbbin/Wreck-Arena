// All sound is synthesized with the Web Audio API, so the game ships no audio files.
// The voice of the main character uses the browser's speech synthesis (Russian voice if there is one);
// every line is also shown as a subtitle, because some phones have no speech voices at all.

let ctx = null, master = null, sfx = null, amb = null, noiseBuf = null, verb = null;
const S = { volume: 0.8, voice: true };

export function audioSettings(v) { Object.assign(S, v); if (master) master.gain.value = S.volume; }

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = S.volume; master.connect(ctx.destination);
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
  comp.connect(master);
  sfx = ctx.createGain(); sfx.connect(comp);
  amb = ctx.createGain(); amb.gain.value = 0; amb.connect(comp);
  // white noise, reused by every noisy sound
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // a cheap reverb: decaying noise as an impulse response, gives the rooms their echo
  const len = ctx.sampleRate * 2.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const ch = ir.getChannelData(c);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  }
  verb = ctx.createConvolver(); verb.buffer = ir;
  const vg = ctx.createGain(); vg.gain.value = 0.35; verb.connect(vg); vg.connect(comp);
}

const now = () => ctx.currentTime;

function out(gainNode, wet = 0.3) {
  gainNode.connect(sfx);
  if (wet > 0) { const w = ctx.createGain(); w.gain.value = wet; gainNode.connect(w); w.connect(verb); }
}

function noise(t, dur, { type = 'lowpass', f = 1200, f2 = null, q = 0.7, vol = 0.5, attack = 0.002, wet = 0.3 } = {}) {
  const src = ctx.createBufferSource(); src.buffer = noiseBuf;
  src.playbackRate.value = 0.8 + Math.random() * 0.4;
  const flt = ctx.createBiquadFilter(); flt.type = type; flt.frequency.setValueAtTime(f, t); flt.Q.value = q;
  if (f2) flt.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(flt); flt.connect(g); out(g, wet);
  src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.05);
}

function tone(t, dur, { type = 'sine', f = 100, f2 = null, vol = 0.4, attack = 0.005, wet = 0.2, detune = 0 } = {}) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune;
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); out(g, wet); o.start(t); o.stop(t + dur + 0.05);
}

export const sfxPlay = {
  shotgun() { if (!ctx) return; const t = now();
    noise(t, 0.5, { f: 3500, f2: 200, vol: 0.9, wet: 0.5 });
    tone(t, 0.25, { type: 'triangle', f: 120, f2: 35, vol: 0.9 });
    noise(t + 0.38, 0.08, { type: 'bandpass', f: 2200, q: 4, vol: 0.25, wet: 0.1 });   // pump
    noise(t + 0.52, 0.07, { type: 'bandpass', f: 1600, q: 4, vol: 0.25, wet: 0.1 });
  },
  pistol() { if (!ctx) return; const t = now();
    noise(t, 0.22, { type: 'highpass', f: 900, vol: 0.6, wet: 0.45 });
    tone(t, 0.12, { type: 'square', f: 220, f2: 60, vol: 0.25 });
  },
  sniper() { if (!ctx) return; const t = now();
    noise(t, 1.4, { f: 6000, f2: 120, vol: 1, wet: 0.8 });
    tone(t, 0.5, { type: 'sawtooth', f: 90, f2: 25, vol: 0.7 });
    tone(t, 0.08, { type: 'square', f: 1800, f2: 400, vol: 0.12 });
    noise(t + 0.45, 0.09, { type: 'bandpass', f: 2600, q: 6, vol: 0.3, wet: 0.1 });   // bolt back
    noise(t + 0.62, 0.08, { type: 'bandpass', f: 1900, q: 6, vol: 0.3, wet: 0.1 });   // bolt forward
  },
  empty() { if (!ctx) return; noise(now(), 0.05, { type: 'bandpass', f: 3000, q: 8, vol: 0.3, wet: 0 }); },
  reload() { if (!ctx) return; const t = now();
    noise(t, 0.06, { type: 'bandpass', f: 1400, q: 5, vol: 0.3, wet: 0.05 });
    noise(t + 0.35, 0.06, { type: 'bandpass', f: 2400, q: 5, vol: 0.3, wet: 0.05 });
    noise(t + 0.7, 0.08, { type: 'bandpass', f: 1800, q: 5, vol: 0.35, wet: 0.05 });
  },
  // wet meat sound when a bullet lands
  hit(head) { if (!ctx) return; const t = now();
    noise(t, 0.18, { type: 'lowpass', f: 900, f2: 200, vol: 0.55, wet: 0.15 });
    if (head) tone(t, 0.1, { type: 'sine', f: 1400, f2: 700, vol: 0.12, wet: 0 });
  },
  splat() { if (!ctx) return; const t = now();
    noise(t, 0.4, { type: 'lowpass', f: 700, f2: 90, vol: 0.7, wet: 0.3 });
    noise(t + 0.05, 0.25, { type: 'bandpass', f: 400, q: 2, vol: 0.4, wet: 0.2 });
  },
  // monster voices: a sawtooth through a formant filter, a bit of wobble
  growl(pitch = 1, vol = 0.35) { if (!ctx) return; const t = now(), dur = 0.6 + Math.random() * 0.6;
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(70 * pitch, t); o.frequency.linearRampToValueAtTime(48 * pitch, t + dur);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 18 + Math.random() * 10;
    const lg = ctx.createGain(); lg.gain.value = 14 * pitch; lfo.connect(lg); lg.connect(o.frequency);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 500 * pitch; f.Q.value = 3;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); out(g, 0.5);
    o.start(t); lfo.start(t); o.stop(t + dur); lfo.stop(t + dur);
    noise(t, dur * 0.8, { type: 'bandpass', f: 900 * pitch, q: 2, vol: vol * 0.4, attack: 0.1, wet: 0.4 });
  },
  screech(vol = 0.25) { if (!ctx) return; const t = now(), f0 = 900 + Math.random() * 500;
    tone(t, 0.5, { type: 'sawtooth', f: f0, f2: f0 * 0.5, vol: vol * 0.4, attack: 0.03, wet: 0.5 });
    tone(t, 0.5, { type: 'square', f: f0 * 1.02, f2: f0 * 0.6, vol: vol * 0.2, attack: 0.03, wet: 0.5 });
    noise(t, 0.4, { type: 'highpass', f: 2500, vol: vol * 0.5, attack: 0.03, wet: 0.5 });
  },
  spit() { if (!ctx) return; const t = now();
    noise(t, 0.3, { type: 'bandpass', f: 600, f2: 1800, q: 3, vol: 0.5, wet: 0.2 }); },
  hurt() { if (!ctx) return; const t = now();
    tone(t, 0.25, { type: 'sine', f: 160, f2: 60, vol: 0.6, wet: 0.05 });
    noise(t, 0.2, { f: 500, vol: 0.4, wet: 0.05 });
  },
  step() { if (!ctx) return; noise(now(), 0.09, { f: 300 + Math.random() * 120, vol: 0.18, wet: 0.15 }); },
  land() { if (!ctx) return; const t = now(); noise(t, 0.2, { f: 220, vol: 0.5, wet: 0.2 }); tone(t, 0.15, { f: 70, f2: 40, vol: 0.4 }); },
  pickup() { if (!ctx) return; const t = now();
    tone(t, 0.18, { type: 'triangle', f: 440, vol: 0.2, wet: 0.3 }); tone(t + 0.08, 0.25, { type: 'triangle', f: 660, vol: 0.2, wet: 0.3 }); },
  wind(vol = 0.3) { if (!ctx) return; noise(now(), 0.6, { type: 'bandpass', f: 600, f2: 1400, q: 1, vol, attack: 0.05, wet: 0 }); },
  boost(level) { if (!ctx) return; const t = now(), f = 300 * Math.pow(1.122, level);
    tone(t, 0.3, { type: 'triangle', f, f2: f * 2, vol: 0.18, wet: 0.4 }); },
  door() { if (!ctx) return; const t = now();
    tone(t, 1.6, { type: 'sawtooth', f: 55, f2: 40, vol: 0.3, attack: 0.3, wet: 0.7 });
    noise(t, 1.4, { type: 'bandpass', f: 300, q: 4, vol: 0.3, attack: 0.3, wet: 0.7 }); },
  heartbeat() { if (!ctx) return; const t = now();
    tone(t, 0.12, { f: 55, f2: 40, vol: 0.5, wet: 0 }); tone(t + 0.2, 0.12, { f: 50, f2: 38, vol: 0.4, wet: 0 }); },
  ui() { if (!ctx) return; tone(now(), 0.08, { type: 'triangle', f: 520, f2: 380, vol: 0.12, wet: 0.1 }); },
};

// ---------- ambience: a low drone, wind and random far-away knocks ----------
let ambNodes = [], ambTimer = 0;
export function ambience(kind) {
  if (!ctx) return;
  stopAmbience();
  const t = now();
  const base = kind === 'shaft' ? 41 : 36;
  for (const [f, type, v] of [[base, 'sawtooth', 0.06], [base * 1.007, 'sawtooth', 0.06], [base * 1.5, 'sine', 0.05]]) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = f;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180;
    const g = ctx.createGain(); g.gain.value = v;
    o.connect(lp); lp.connect(g); g.connect(amb); o.start(); ambNodes.push(o);
  }
  const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = kind === 'shaft' ? 500 : 300; bp.Q.value = 0.6;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
  const lg = ctx.createGain(); lg.gain.value = 250; lfo.connect(lg); lg.connect(bp.frequency);
  const ng = ctx.createGain(); ng.gain.value = kind === 'shaft' ? 0.12 : 0.06;
  n.connect(bp); bp.connect(ng); ng.connect(amb); n.start(); lfo.start(); ambNodes.push(n, lfo);
  amb.gain.cancelScheduledValues(t); amb.gain.setValueAtTime(0, t); amb.gain.linearRampToValueAtTime(1, t + 3);
  clearInterval(ambTimer);
  ambTimer = setInterval(() => {
    if (!ctx || ctx.state !== 'running') return;
    const r = Math.random(), t2 = now();
    if (r < 0.35) for (let i = 0; i < 2 + (Math.random() * 3 | 0); i++)       // knocking somewhere in the walls
      noise(t2 + i * 0.32, 0.12, { f: 160, vol: 0.12, wet: 0.9 });
    else if (r < 0.55) tone(t2, 3, { type: 'sine', f: 600 + Math.random() * 300, f2: 400, vol: 0.02, attack: 1, wet: 1 });
    else if (r < 0.7) sfxPlay.growl(0.6 + Math.random() * 0.3, 0.06);
  }, 6000);
}
export function stopAmbience() {
  clearInterval(ambTimer);
  for (const n of ambNodes) try { n.stop(); } catch (e) {}
  ambNodes = [];
}

// ---------- the character's voice ----------
let voice = null, lastSay = 0, subEl = null, subTimer = 0;
function pickVoice() {
  const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
  const ru = vs.filter(v => /^ru/i.test(v.lang));
  // prefer a male voice when the name says so
  voice = ru.find(v => /yuri|maxim|dmitr|pavel|male|муж/i.test(v.name)) || ru[0] || null;
}
if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

export function say(text, { force = false, gap = 5 } = {}) {
  const t = performance.now() / 1000;
  if (!force && t - lastSay < gap) return;
  lastSay = t;
  subEl = subEl || document.getElementById('sub');
  if (subEl) {
    subEl.textContent = text; subEl.classList.add('on');
    clearTimeout(subTimer); subTimer = setTimeout(() => subEl.classList.remove('on'), 1200 + text.length * 70);
  }
  if (!S.voice || !window.speechSynthesis) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ru-RU'; if (voice) u.voice = voice;
    u.rate = 0.92; u.pitch = 0.55; u.volume = Math.min(1, S.volume + 0.1);
    speechSynthesis.speak(u);
  } catch (e) {}
}
export function sayOne(list, opts) { say(list[Math.random() * list.length | 0], opts); }
