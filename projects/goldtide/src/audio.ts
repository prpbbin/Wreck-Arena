// Sound: every effect is synthesized with Web Audio; the music is a small generated sea shanty;
// voices use the phone's English speech synthesis, with English and Russian subtitles on screen.
import type { Line } from './data';

export const SET = { vol: 0.8, music: 0.5, voice: true, subs: true, shake: true, quality: 'auto' as 'auto' | 'low' | 'medium' | 'high' };

let ctx: AudioContext | null = null, master: GainNode, sfxBus: GainNode, musBus: GainNode, noiseBuf: AudioBuffer;

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new AudioContext(); } catch (e) { return; }
  master = ctx.createGain(); master.connect(ctx.destination);
  sfxBus = ctx.createGain(); sfxBus.connect(master);
  musBus = ctx.createGain(); musBus.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  applyVolume();
}
export function applyVolume() {
  if (!ctx) return;
  master.gain.value = SET.vol;
  musBus.gain.value = SET.music * 0.35;
  sfxBus.gain.value = 0.9;
}

function env(g: GainNode, t: number, a: number, peak: number, dec: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
}
function tone(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, delay = 0, bus?: AudioNode) {
  if (!ctx) return;
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  env(g, t, 0.005, vol, dur);
  o.connect(g); g.connect(bus ?? sfxBus); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur: number, vol: number, ftype: BiquadFilterType, f0: number, f1: number, q = 1, delay = 0, bus?: AudioNode) {
  if (!ctx) return;
  const t = ctx.currentTime + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; f.type = ftype; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  env(g, t, 0.004, vol, dur);
  s.connect(f); f.connect(g); g.connect(bus ?? sfxBus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
}

let last: Record<string, number> = {};
// limit how often the same sound plays, so twenty hits do not turn into noise
function gate(name: string, gap: number) {
  if (!ctx) return false;
  const t = ctx.currentTime;
  if ((last[name] ?? -1) > t - gap) return false;
  last[name] = t; return true;
}

export const sfx = {
  swing() { if (gate('swing', 0.05)) noise(0.12, 0.25, 'bandpass', 2500, 900, 2); },
  slash() { if (!gate('slash', 0.05)) return; noise(0.25, 0.5, 'highpass', 6000, 1500, 0.7); tone('sine', 2400, 600, 0.2, 0.12); },
  cut() { if (!gate('cut', 0.04)) return; tone('triangle', 3200, 3000, 0.25, 0.15); noise(0.08, 0.4, 'highpass', 8000, 4000); tone('sine', 5200, 5100, 0.35, 0.05, 0.02); },
  bigcut() { noise(0.6, 0.6, 'bandpass', 5000, 300, 0.8); tone('sawtooth', 160, 40, 0.5, 0.2); tone('triangle', 2600, 2500, 0.6, 0.12, 0.05); },
  hit() { if (!gate('hit', 0.03)) return; tone('square', 180, 60, 0.12, 0.25); noise(0.08, 0.35, 'lowpass', 2000, 400); },
  hurt() { if (!gate('hurt', 0.1)) return; tone('sawtooth', 300, 90, 0.25, 0.25); noise(0.1, 0.3, 'lowpass', 1500, 300); },
  shot() { if (!gate('shot', 0.04)) return; noise(0.15, 0.6, 'bandpass', 2500, 500, 0.6); tone('square', 120, 50, 0.08, 0.3); },
  cannon() { if (!gate('cannon', 0.06)) return; noise(0.7, 0.8, 'lowpass', 900, 60, 0.5); tone('sine', 90, 30, 0.5, 0.6); },
  boom() { if (!gate('boom', 0.06)) return; noise(1.0, 0.9, 'lowpass', 1400, 50, 0.4); tone('sine', 70, 25, 0.8, 0.7); },
  splash() { if (gate('splash', 0.08)) noise(0.5, 0.35, 'lowpass', 2500, 300, 0.6); },
  wood() { if (!gate('wood', 0.05)) return; tone('square', 220, 110, 0.1, 0.18); noise(0.2, 0.35, 'bandpass', 900, 300, 2); },
  crash() { noise(0.9, 0.6, 'lowpass', 2500, 100, 0.5); tone('square', 110, 40, 0.4, 0.2); },
  coin() { if (!gate('coin', 0.05)) return; tone('square', 1320, 1320, 0.06, 0.08); tone('square', 1980, 1980, 0.12, 0.08, 0.06); },
  bigcoin() { [0, 0.08, 0.16, 0.24, 0.32].forEach((d, i) => tone('square', 990 * (1 + i * 0.25), 990 * (1 + i * 0.25), 0.1, 0.08, d)); },
  ui() { tone('square', 660, 660, 0.04, 0.08); },
  deny() { tone('square', 200, 150, 0.15, 0.12); },
  swap() { tone('triangle', 500, 1000, 0.12, 0.15); tone('triangle', 750, 1500, 0.12, 0.1, 0.05); },
  magic() { if (!gate('magic', 0.08)) return; tone('sine', 400, 1600, 0.4, 0.15); tone('triangle', 800, 2400, 0.3, 0.08, 0.05); },
  heal() { [0, 0.1, 0.2, 0.3].forEach((d, i) => tone('sine', 523 * (1 + i * 0.26), 523 * (1 + i * 0.26), 0.35, 0.1, d)); },
  water() { if (!gate('water', 0.1)) return; noise(0.5, 0.4, 'bandpass', 1200, 400, 0.8); },
  bell() { if (!ctx) return; [1, 2.41, 3.9, 5.4].forEach((m, i) => tone('sine', 130 * m, 130 * m * 0.995, 2.2 - i * 0.4, 0.25 / (i + 1))); },
  roar() { noise(1.2, 0.5, 'lowpass', 600, 100, 2); tone('sawtooth', 90, 60, 1.0, 0.25); },
  level() { [0, 0.09, 0.18, 0.3].forEach((d, i) => tone('square', [523, 659, 784, 1046][i], [523, 659, 784, 1046][i], 0.14, 0.1, d)); },
  dive() { noise(0.4, 0.4, 'lowpass', 3000, 200, 1); tone('sine', 600, 150, 0.4, 0.15); },
  fire() { if (gate('fire', 0.1)) noise(0.6, 0.35, 'lowpass', 1800, 300, 0.5); },
  step() { if (gate('step', 0.18)) noise(0.04, 0.06, 'lowpass', 800, 300); },
  sail() { if (gate('sail', 1.2)) noise(1.2, 0.08, 'lowpass', 500, 300, 0.3); },
  chain() { if (!gate('chain', 0.1)) return; for (let i = 0; i < 4; i++) tone('square', 1800 + i * 200, 1500, 0.04, 0.05, i * 0.04); },
};

// ---------- music: a short shanty in D minor, built from code ----------
const NOTE = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
// melody as MIDI notes (0 = rest), 8 steps per bar
const MEL = [62, 0, 65, 67, 69, 0, 69, 67, 65, 0, 67, 65, 62, 0, 60, 0, 62, 0, 65, 67, 69, 72, 70, 69, 67, 0, 65, 64, 62, 0, 0, 0,
  69, 0, 72, 0, 70, 69, 67, 0, 65, 0, 67, 69, 70, 0, 69, 67, 65, 0, 64, 62, 60, 0, 64, 0, 62, 0, 0, 0, 62, 0, 0, 0];
const BASS = [38, 38, 41, 41, 36, 36, 38, 38];   // one per bar
let musOn = false, step = 0, nextT = 0, fight = 0;
export function setFight(v: number) { fight = v; }
export function startMusic() { if (!ctx || musOn) return; musOn = true; nextT = ctx.currentTime + 0.1; step = 0; tick(); }
export function stopMusic() { musOn = false; }
function tick() {
  if (!ctx || !musOn) return;
  const bpm = 104 + fight * 26, st = 60 / bpm / 2;
  while (nextT < ctx.currentTime + 0.25) {
    const i = step % MEL.length, bar = Math.floor(step / 8) % BASS.length;
    const t = nextT - ctx.currentTime;
    const m = MEL[i];
    if (m) tone('square', NOTE(m), NOTE(m), st * 1.6, 0.05, t, musBus);
    if (m && i % 4 === 0) tone('triangle', NOTE(m + 12), NOTE(m + 12), st, 0.025, t, musBus);
    if (step % 4 === 0) tone('triangle', NOTE(BASS[bar]), NOTE(BASS[bar]), st * 3.5, 0.14, t, musBus);
    if (step % 4 === 2) tone('triangle', NOTE(BASS[bar] + 7), NOTE(BASS[bar] + 7), st * 1.5, 0.08, t, musBus);
    // percussion grows in a fight
    if (step % 4 === 0) tone('sine', 120, 40, 0.15, 0.12 + fight * 0.15, t, musBus);
    if (fight > 0.3 && step % 4 === 2) noise(0.08, 0.06 * fight, 'highpass', 3000, 2000, 1, t, musBus);
    if (step % 2 === 1) noise(0.03, 0.03, 'highpass', 8000, 6000, 1, t, musBus);
    nextT += st; step++;
  }
  setTimeout(tick, 80);
}

// ---------- voices and subtitles ----------
let voices: SpeechSynthesisVoice[] = [];
function pickVoices() { voices = (window.speechSynthesis?.getVoices() || []).filter(v => /^en/i.test(v.lang)); }
if (window.speechSynthesis) { pickVoices(); speechSynthesis.onvoiceschanged = pickVoices; }

let lastSay = 0, subTimer = 0;
export interface Speaker { name: string; pitch: number; rate: number; color?: number; }
export function say(line: Line, who: Speaker, opts: { force?: boolean; gap?: number } = {}) {
  const now = performance.now() / 1000;
  if (!opts.force && now - lastSay < (opts.gap ?? 4)) return;
  lastSay = now;
  const el = document.getElementById('sub');
  if (el && SET.subs) {
    el.innerHTML = '';
    const n = document.createElement('b'); n.textContent = who.name;
    if (who.color) n.style.color = '#' + who.color.toString(16).padStart(6, '0');
    const en = document.createElement('div'); en.className = 'en'; en.textContent = line[0];
    const ru = document.createElement('div'); ru.className = 'ru'; ru.textContent = line[1];
    el.append(n, en, ru);
    el.classList.add('on');
    clearTimeout(subTimer);
    subTimer = window.setTimeout(() => el.classList.remove('on'), 1600 + line[0].length * 60);
  }
  if (!SET.voice || !window.speechSynthesis) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(line[0]);
    u.lang = 'en-US';
    if (voices.length) {
      // a deeper voice for low pitch speakers when the phone offers a choice
      const male = voices.filter(v => /male|daniel|alex|fred|david|james|tom|arthur|guy/i.test(v.name) && !/female/i.test(v.name));
      const fem = voices.filter(v => /female|samantha|victoria|karen|zira|susan|moira|tessa|fiona/i.test(v.name));
      u.voice = (who.pitch < 1 ? male[0] : fem[0]) || voices[0];
    }
    u.pitch = Math.max(0.1, Math.min(2, who.pitch)); u.rate = who.rate; u.volume = Math.min(1, SET.vol + 0.1);
    speechSynthesis.speak(u);
  } catch (e) { /* speech is optional */ }
}
export const sayOne = (lines: Line[], who: Speaker, opts?: { force?: boolean; gap?: number }) => say(lines[(Math.random() * lines.length) | 0], who, opts);
