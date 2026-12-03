// All sounds are made in the browser with Web Audio: no sound files to download.
let ctx = null, master = null, noiseBuf = null, muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  // a compressor keeps many sounds at once from clipping
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp); comp.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

export function setMuted(v) { muted = v; if (master) master.gain.value = v ? 0 : 0.5; }
export const isMuted = () => muted;

function tone({ type = 'sine', f0 = 440, f1 = f0, dur = 0.2, vol = 0.3, at = 0, attack = 0.005 }) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + dur + 0.05);
}

function noise({ dur = 0.2, vol = 0.3, f0 = 2000, f1 = f0, q = 1, type = 'bandpass', at = 0 }) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + at;
  const src = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noiseBuf;
  flt.type = type; flt.Q.value = q;
  flt.frequency.setValueAtTime(f0, t);
  flt.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(flt); flt.connect(g); g.connect(master);
  src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
}

// one sound per game event
export const sfx = {
  punch(heavy) {
    noise({ dur: heavy ? 0.22 : 0.1, vol: heavy ? 0.6 : 0.4, f0: heavy ? 900 : 1600, f1: 200, q: 0.8 });
    tone({ type: 'sine', f0: heavy ? 140 : 190, f1: 45, dur: heavy ? 0.3 : 0.14, vol: heavy ? 0.7 : 0.45 });
  },
  whoosh() { noise({ dur: 0.18, vol: 0.18, f0: 600, f1: 3000, q: 2 }); },
  dash() { noise({ dur: 0.16, vol: 0.22, f0: 3000, f1: 500, q: 1.5 }); },
  jump() { tone({ type: 'triangle', f0: 220, f1: 440, dur: 0.12, vol: 0.12 }); },
  cast(color) {
    tone({ type: 'sawtooth', f0: 330, f1: 660, dur: 0.25, vol: 0.12 });
    tone({ type: 'sine', f0: 880, f1: 1320, dur: 0.3, vol: 0.1, at: 0.05 });
  },
  ult() {
    tone({ type: 'sawtooth', f0: 110, f1: 55, dur: 0.9, vol: 0.25 });
    tone({ type: 'sine', f0: 660, f1: 1760, dur: 0.6, vol: 0.18 });
    noise({ dur: 0.8, vol: 0.2, f0: 300, f1: 4000, q: 1 });
  },
  timestop() {
    tone({ type: 'sine', f0: 1200, f1: 60, dur: 1.1, vol: 0.4 });
    noise({ dur: 1.0, vol: 0.25, f0: 6000, f1: 100, q: 3 });
    tone({ type: 'triangle', f0: 2093, f1: 2093, dur: 1.5, vol: 0.12, at: 0.3 });
  },
  resume() { tone({ type: 'sine', f0: 80, f1: 900, dur: 0.4, vol: 0.3 }); },
  domain() {
    tone({ type: 'sine', f0: 55, f1: 55, dur: 2, vol: 0.35, attack: 0.3 });
    tone({ type: 'triangle', f0: 440, f1: 220, dur: 1.2, vol: 0.12 });
    noise({ dur: 1.2, vol: 0.18, f0: 200, f1: 2000, q: 4 });
  },
  explode() {
    noise({ dur: 0.7, vol: 0.7, f0: 1200, f1: 60, q: 0.5, type: 'lowpass' });
    tone({ type: 'sine', f0: 90, f1: 30, dur: 0.6, vol: 0.6 });
  },
  zap() { noise({ dur: 0.25, vol: 0.35, f0: 5000, f1: 1500, q: 6 }); tone({ type: 'square', f0: 1400, f1: 300, dur: 0.15, vol: 0.08 }); },
  shoot() { noise({ dur: 0.08, vol: 0.25, f0: 4000, f1: 800, q: 2 }); tone({ type: 'square', f0: 700, f1: 200, dur: 0.07, vol: 0.06 }); },
  clap() { noise({ dur: 0.09, vol: 0.7, f0: 1800, f1: 1200, q: 0.7 }); },
  blocked() { tone({ type: 'triangle', f0: 1800, f1: 1600, dur: 0.18, vol: 0.15 }); tone({ type: 'sine', f0: 2700, f1: 2500, dur: 0.2, vol: 0.08 }); },
  reflect() { tone({ type: 'square', f0: 900, f1: 1800, dur: 0.12, vol: 0.1 }); },
  command() { tone({ type: 'sawtooth', f0: 98, f1: 98, dur: 0.6, vol: 0.2 }); tone({ type: 'sawtooth', f0: 147, f1: 147, dur: 0.6, vol: 0.12 }); },
  rewind() { for (let i = 0; i < 6; i++) tone({ type: 'triangle', f0: 1200 - i * 150, f1: 1400 - i * 150, dur: 0.08, vol: 0.12, at: i * 0.06 }); },
  steal() { tone({ type: 'triangle', f0: 400, f1: 1200, dur: 0.2, vol: 0.18 }); tone({ type: 'triangle', f0: 600, f1: 1800, dur: 0.2, vol: 0.12, at: 0.1 }); },
  ringout() { tone({ type: 'sine', f0: 1400, f1: 120, dur: 1.0, vol: 0.25 }); },
  ko() { tone({ type: 'sine', f0: 110, f1: 40, dur: 1.4, vol: 0.6 }); noise({ dur: 1.2, vol: 0.3, f0: 500, f1: 60, q: 0.6, type: 'lowpass' }); },
  round() { tone({ type: 'triangle', f0: 523, f1: 523, dur: 0.15, vol: 0.18 }); tone({ type: 'triangle', f0: 784, f1: 784, dur: 0.3, vol: 0.18, at: 0.15 }); },
  fight() { tone({ type: 'sawtooth', f0: 220, f1: 440, dur: 0.35, vol: 0.2 }); noise({ dur: 0.3, vol: 0.2, f0: 800, f1: 3000, q: 1 }); },
  charge() { tone({ type: 'sine', f0: 200, f1: 260, dur: 0.25, vol: 0.06 }); },
  full() { tone({ type: 'sine', f0: 1046, f1: 1046, dur: 0.25, vol: 0.12 }); tone({ type: 'sine', f0: 1568, f1: 1568, dur: 0.3, vol: 0.1, at: 0.1 }); },
  ui() { tone({ type: 'triangle', f0: 880, f1: 990, dur: 0.06, vol: 0.08 }); },
  deny() { tone({ type: 'square', f0: 160, f1: 140, dur: 0.12, vol: 0.06 }); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone({ type: 'triangle', f0: f, f1: f, dur: 0.3, vol: 0.18, at: i * 0.12 })); },
  lose() { [392, 330, 262].forEach((f, i) => tone({ type: 'triangle', f0: f, f1: f * 0.97, dur: 0.4, vol: 0.16, at: i * 0.18 })); },
};
