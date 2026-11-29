// Pixel art painted from code, the same way Wreck Arena draws its cars.
// A sprite is a small grid of "materials" (flesh, bone, gum...). Shapes are stamped onto the grid,
// then render() turns it into colors: every material has a 5-step color ramp, pixels facing the
// top-left light get a lighter step, pixels facing away get a darker one, a little noise adds grit,
// and a 1-pixel dark outline is drawn around everything. Glowing pixels (eyes, mouths) also go
// to a second canvas used as the emissive map, so they shine in the dark.

export const RAMPS = {
  flesh:  ['#1c1519', '#4b3f47', '#7a6f77', '#a59aa0', '#cfc6c6'],
  pale:   ['#221c1e', '#5f5658', '#958b8a', '#bdb3ae', '#e2dad2'],
  bone:   ['#2a2418', '#6e6450', '#a89c80', '#d0c6a8', '#ece4cc'],
  gum:    ['#140208', '#3a0718', '#5e1230', '#84244a', '#a8406a'],
  hide:   ['#0c080e', '#221a28', '#3a2e44', '#56486a', '#74688c'],
  membr:  ['#1a0a18', '#3e1838', '#622a58', '#8a4478', '#a8649a'],
  eyew:   ['#2a2622', '#8a8478', '#d0cabc', '#ece8dc', '#ffffff'],
  blood:  ['#12021e', '#3a0866', '#6418b0', '#8a34e8', '#b070ff'],
  metal:  ['#0a0b0d', '#262a30', '#454b55', '#6e7581', '#a4abb6'],
  wood:   ['#140a04', '#3a2210', '#5c3a1c', '#80562e', '#a07444'],
  glove:  ['#060505', '#1a1716', '#2c2826', '#423c38', '#5a524c'],
  sleeve: ['#08090a', '#1c211a', '#2e3628', '#434e3a', '#5a684c'],
  brass:  ['#2a1a04', '#6a4810', '#a87a20', '#d8a83a', '#f4d27a'],
  shell:  ['#2a0404', '#5a0c0c', '#8a1a16', '#b02c24', '#d04a3a'],
};
const GLOW = { purple: '#c27bff', yellow: '#ffe28a', red: '#ff4a4a', white: '#ffffff', flash: '#fff0b0', flash2: '#ffb040' };
const OUTLINE = '#07050a';

const hash = (x, y, s = 0) => { const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); };

export class Pix {
  constructor(w, h, seed = 1) {
    this.w = w; this.h = h; this.seed = seed;
    this.m = new Array(w * h).fill(null);     // material name or null
    this.d = new Int8Array(w * h);            // extra darken/lighten steps
    this.glow = new Array(w * h).fill(null);  // glow color name
    this.noise = new Set(['flesh', 'pale', 'hide', 'wood', 'membr']);
  }
  in(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  put(x, y, mat) { x = Math.round(x); y = Math.round(y); if (!this.in(x, y)) return; const i = y * this.w + x; this.m[i] = mat; this.d[i] = 0; this.glow[i] = null; }
  ell(cx, cy, rx, ry, mat) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x - cx) / (rx + 0.35), dy = (y - cy) / (ry + 0.35);
      if (dx * dx + dy * dy <= 1) this.put(x, y, mat);
    }
  }
  rect(x, y, w, h, mat) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(x + i, y + j, mat); }
  // a limb: a tapered stroke from one point to another
  line(x0, y0, x1, y1, r0, r1, mat) {
    const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
    for (let k = 0; k <= n; k++) { const t = k / n; this.ell(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r0 + (r1 - r0) * t, r0 + (r1 - r0) * t, mat); }
  }
  // shading detail: darken (negative) or lighten existing pixels without changing the material
  tone(x, y, k) { x = Math.round(x); y = Math.round(y); if (this.in(x, y) && this.m[y * this.w + x]) this.d[y * this.w + x] += k; }
  toneLine(x0, y0, x1, y1, k) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) + 1; for (let i = 0; i <= n; i++) this.tone(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, k); }
  lit(x, y, col) { x = Math.round(x); y = Math.round(y); if (!this.in(x, y)) return; const i = y * this.w + x; this.m[i] = '_glow'; this.glow[i] = col; }
  litEll(cx, cy, rx, ry, col) { for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) { const dx = (x - cx) / (rx + 0.35), dy = (y - cy) / (ry + 0.35); if (dx * dx + dy * dy <= 1) this.lit(x, y, col); } }

  // draw into ctx at (ox, oy); emissive goes to ectx
  render(ctx, ectx, ox = 0, oy = 0, { outline = true } = {}) {
    const { w, h, m } = this, filled = (x, y) => this.in(x, y) && m[y * w + x] !== null;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, mat = m[i];
      if (mat === null) {
        if (outline && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1))) { ctx.fillStyle = OUTLINE; ctx.fillRect(ox + x, oy + y, 1, 1); }
        continue;
      }
      if (mat === '_glow') {
        ctx.fillStyle = GLOW[this.glow[i]] || this.glow[i]; ctx.fillRect(ox + x, oy + y, 1, 1);
        if (ectx) { ectx.fillStyle = GLOW[this.glow[i]] || this.glow[i]; ectx.fillRect(ox + x, oy + y, 1, 1); }
        continue;
      }
      let lvl = 2 + this.d[i];
      if (!filled(x - 1, y) || !filled(x, y - 1)) lvl++;
      if (!filled(x - 1, y - 1) && !filled(x - 2, y - 2)) lvl++;
      if (!filled(x + 1, y) || !filled(x, y + 1)) lvl--;
      if (!filled(x + 2, y + 1) && !filled(x + 1, y + 2)) lvl--;
      if (this.noise.has(mat)) { const r = hash(x, y, this.seed); if (r < 0.13) lvl--; else if (r > 0.95) lvl++; }
      const ramp = RAMPS[mat];
      ctx.fillStyle = ramp[Math.max(0, Math.min(4, lvl))]; ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}

// ---------- sprite sheets ----------
// A sheet is one canvas with all animation frames side by side, plus an emissive twin.
export function sheet(fw, fh, frames) {
  const c = document.createElement('canvas'), e = document.createElement('canvas');
  c.width = e.width = fw * frames.length; c.height = e.height = fh;
  const g = c.getContext('2d'), ge = e.getContext('2d');
  g.imageSmoothingEnabled = ge.imageSmoothingEnabled = false;
  frames.forEach((f, i) => {
    if (f instanceof Pix) f.render(g, ge, i * fw, 0);
    else f(g, ge, i * fw);                  // a frame can also be a custom draw function
  });
  return { canvas: c, emissive: e, fw, fh, n: frames.length };
}

// death frames made from a standing frame: it buckles, sinks and spreads into a purple pile
export function deathFrames(src, fw, fh, seed) {
  const out = [];
  for (let k = 1; k <= 4; k++) out.push((g, ge, ox) => {
    const sq = [0.78, 0.5, 0.28, 0.16][k - 1], wide = [1.05, 1.2, 1.4, 1.55][k - 1];
    const dw = Math.round(fw * wide), dh = Math.max(2, Math.round(fh * sq));
    g.save(); g.beginPath(); g.rect(ox, 0, fw, fh); g.clip();
    g.drawImage(src, 0, 0, fw, fh, ox + Math.round((fw - dw) / 2), fh - dh - 1, dw, dh);
    // pool of purple blood growing under the body
    const pw = Math.round(fw * (0.3 + k * 0.17)), py = fh - 2;
    for (let x = -pw / 2; x < pw / 2; x++) for (let y = -2; y <= 1; y++) {
      if ((x * x) / (pw * pw / 4) + (y * y) / 4 > 1) continue;
      g.fillStyle = RAMPS.blood[(hash(x, y, seed) * 3 | 0) + 1]; g.fillRect(ox + Math.round(fw / 2 + x), py + y, 1, 1);
    }
    // splashes
    for (let s = 0; s < 6 + k * 4; s++) {
      const x = fw / 2 + (hash(s, k, seed) - 0.5) * fw * 0.9, y = fh - 2 - hash(k, s, seed) * fh * (0.5 - k * 0.1);
      g.fillStyle = RAMPS.blood[3 + (s % 2)]; g.fillRect(ox + Math.round(x), Math.round(y), 1, 1 + (s % 3 === 0 ? 1 : 0));
    }
    g.restore();
  });
  return out;
}

// =====================================================================
// MONSTERS. Each painter draws one frame; p = walk phase (0..3), a = attack (0 or 1).
// Sizes are in pixels; one pixel is about 3 cm in the world.
// =====================================================================

// Пустой (Hollow): 2.5 m of starved body, faceless egg head split by a glowing vertical mouth,
// arms hanging below the knees with long claws.
export function paintHollow(p, a, seed = 3) {
  const W = 40, H = 82, P = new Pix(W, H, seed), cx = 20;
  const bob = p % 2 ? 1 : 0, sw = [0, 1, 0, -1][p];          // body bob and sway
  const hx = cx + sw + (a ? 0 : [0, 1, 0, -1][p]), hy = 9 + bob;
  // legs: thin, knobbly knees; walking moves one foot up
  const lift = [[0, 3], [0, 0], [3, 0], [0, 0]][p];
  for (const [s, k] of [[-1, 0], [1, 1]]) {
    const fx = cx + s * 4, fy = H - 2 - lift[k];
    P.line(cx + s * 3, 46 + bob, fx + s, 63 - lift[k] * 0.5, 2.2, 1.6, 'flesh');
    P.line(fx + s, 63 - lift[k] * 0.5, fx, fy, 1.6, 1.2, 'flesh');
    P.ell(fx + s, 63 - lift[k] * 0.5, 2.3, 2, 'flesh');      // knee
    P.rect(fx - 2, fy, 5, 2, 'flesh');                      // foot
  }
  // pelvis and torso
  P.ell(cx + sw * 0.5, 45 + bob, 5.5, 3.5, 'flesh');
  P.line(cx + sw * 0.5, 44 + bob, cx + sw, 28 + bob, 3.6, 5.2, 'flesh');
  P.ell(cx + sw, 26 + bob, 6.5, 6, 'flesh');               // chest
  // ribs pressing through the skin
  for (let r = 0; r < 5; r++) { const y = 24 + r * 3 + bob; P.toneLine(cx + sw - 5 + r * 0.3, y, cx + sw - 1, y + 1, -1); P.toneLine(cx + sw + 1, y + 1, cx + sw + 5 - r * 0.3, y, -1); }
  P.toneLine(cx + sw, 22 + bob, cx + sw, 40 + bob, -1);    // sternum shadow
  // neck and head
  P.line(cx + sw, 21 + bob, hx, hy + 9, 1.8, 1.5, 'flesh');
  P.ell(hx, hy, 5, 8.5, 'pale');
  P.toneLine(hx - 3, hy - 6, hx - 4, hy + 4, 1);
  // the mouth: a vertical slit, wider when attacking, teeth on both lips
  const mh = a ? 7 : 5, mw = a ? 1.6 : 0.6;
  P.litEll(hx, hy + 1, mw, mh, 'purple');
  for (let t = -mh + 1; t < mh; t += 2) { P.put(hx - mw - 1, hy + 1 + t, 'bone'); P.put(hx + mw + 1, hy + 1 + t, 'bone'); }
  // arms: shoulders, very long forearms, claws
  for (const s of [-1, 1]) {
    const shx = cx + sw + s * 7, shy = 21 + bob;
    let ex, ey, hx2, hy2;
    if (a) { ex = shx + s * 7; ey = shy - 8; hx2 = shx + s * 6; hy2 = shy - 20; }
    else { const swing = [1, 0, -1, 0][(p + (s > 0 ? 2 : 0)) % 4]; ex = shx + s * 2; ey = shy + 18; hx2 = shx + s * 3 + swing; hy2 = shy + 38; }
    P.ell(shx, shy, 3, 2.5, 'flesh');
    P.line(shx, shy, ex, ey, 2, 1.6, 'flesh');
    P.line(ex, ey, hx2, hy2, 1.6, 1.2, 'flesh');
    P.ell(ex, ey, 1.8, 1.8, 'flesh');
    const dir = a ? -1 : 1;
    for (let f = -1; f <= 1; f++) P.line(hx2, hy2, hx2 + f * 2 + s * 0.5, hy2 + dir * 7, 0.7, 0.3, f ? 'bone' : 'flesh');
  }
  return P;
}

// Ползун (Crawler): a low body on four human limbs bent outward like a spider, a split jaw, yellow eyes.
export function paintCrawler(p, a, seed = 5) {
  const W = 64, H = 34, P = new Pix(W, H, seed), cx = 32, cy = 17 + (p % 2);
  // four limbs: elbow up and out, hand on the floor
  const up = [[0, 2], [1, 1], [2, 0], [1, 1]][p];
  for (const [s, k, front] of [[-1, 0, 1], [1, 1, 1], [-1, 1, 0], [1, 0, 0]]) {
    const ex = cx + s * (front ? 15 : 21), ey = 5 + up[k] + (front ? 0 : 3);
    const fx = cx + s * (front ? 20 : 27), fy = H - 2 - (up[k] > 1 ? 2 : 0);
    P.line(cx + s * 6, cy - 1, ex, ey, 2.6, 2, 'flesh');
    P.line(ex, ey, fx, fy, 2, 1.3, 'flesh');
    P.ell(ex, ey, 2.4, 2.2, 'flesh');
    for (let f = -1; f <= 1; f++) P.line(fx, fy, fx + f * 1.5 + s, fy + 1, 0.6, 0.3, 'bone');
  }
  // body behind the head, then the head
  P.ell(cx, cy - 3, 10, 6, 'flesh');
  for (let v = -3; v <= 3; v++) P.put(cx + v * 2, cy - 9, 'bone');         // spine ridge
  P.ell(cx, cy + 1, 8, 7, 'pale');
  // jaw: opens down when attacking
  const jo = a ? 5 : 2;
  P.ell(cx, cy + 4 + jo * 0.5, 6, 2 + jo * 0.6, 'gum');
  for (let t = -5; t <= 5; t += 2) { P.put(cx + t, cy + 3, 'bone'); P.put(cx + t + 1, cy + 5 + jo, 'bone'); }
  P.litEll(cx, cy + 4 + jo * 0.4, 2, 0.6 + jo * 0.25, 'purple');
  // cluster of eyes
  for (const [x, y] of [[-4, -3], [4, -3], [-2, -5], [2, -5], [0, -2], [-6, -1], [6, -1]]) P.lit(cx + x, cy + y, 'yellow');
  return P;
}

// Плевун (Spitter): a swollen sac with many eyes and a tube mouth that glows before it spits.
export function paintSpitter(p, a, seed = 7) {
  const W = 52, H = 50, P = new Pix(W, H, seed), cx = 26;
  const squash = [0, 1, 2, 1][p], cy = 22 + squash, rx = 18 + squash * 0.6 + a * 2, ry = 16 - squash * 0.6 + a * 2;
  for (const s of [-1, 1]) for (const k of [0, 1]) {
    const lx = cx + s * (6 + k * 8);
    P.line(lx, cy + ry - 4, lx + s * 2, H - 3, 2.4, 2, 'flesh');
    for (let f = -1; f <= 1; f++) P.put(lx + s * 2 + f, H - 2, 'bone');
  }
  P.ell(cx, cy, rx, ry, 'flesh');
  // veins and pustules
  for (let v = 0; v < 7; v++) { const ang = v * 0.9 + seed, len = 10 + (v % 3) * 3; P.toneLine(cx + Math.cos(ang) * 4, cy + Math.sin(ang) * 4, cx + Math.cos(ang) * len, cy + Math.sin(ang) * len, -1); }
  for (const [x, y] of [[-12, -6], [11, -9], [-14, 5], [13, 6], [-5, -12], [8, 10]]) { P.ell(cx + x, cy + y, 1.6, 1.6, 'blood'); P.lit(cx + x, cy + y, 'purple'); }
  // eyes
  for (const [x, y, r] of [[-7, -7, 3], [6, -8, 2.5], [0, -12, 2], [-12, -1, 2], [12, -1, 2.2]]) {
    P.ell(cx + x, cy + y, r, r, 'eyew'); P.lit(cx + x, cy + y, 'purple'); P.put(cx + x, cy + y + 1, null);
  }
  // tube mouth
  const mr = a ? 6 : 4.5;
  P.ell(cx, cy + 5, mr + 1.5, mr + 1, 'gum');
  P.litEll(cx, cy + 5, mr - 1, mr - 1.5, a ? 'white' : 'purple');
  for (let t = 0; t < 10; t++) { const ang = t / 10 * Math.PI * 2; P.put(cx + Math.cos(ang) * (mr + 0.5), cy + 5 + Math.sin(ang) * (mr - 0.2), 'bone'); }
  return P;
}

// Летун (Flyer): a heavy head with one huge eye, a jaw hanging under it, bat wings, tentacles.
// p is the wing beat (0 up, 1 mid, 2 down, 3 mid).
export function paintFlyer(p, a, seed = 9) {
  const W = 64, H = 50, P = new Pix(W, H, seed), cx = 32, cy = 18;
  const tipY = [-12, -2, 9, -2][p], midY = [-6, 0, 5, 0][p];
  for (const s of [-1, 1]) {
    const pts = [[cx + s * 8, cy - 2], [cx + s * 18, cy + midY - 4], [cx + s * 30, cy + tipY]];
    // membrane: filled fan between finger bones
    for (let f = 0; f < 4; f++) {
      const ex = cx + s * (16 + f * 4), ey = cy + tipY * (1 - f * 0.18) + f * 4 + 2;
      const n = 20;
      for (let k = 0; k <= n; k++) { const t = k / n; P.line(pts[1][0], pts[1][1], pts[1][0] + (ex - pts[1][0]) * t, pts[1][1] + (ey - pts[1][1]) * t + 3, 1.4, 0.8, 'membr'); }
    }
    P.line(...pts[0], ...pts[1], 1.4, 1.1, 'bone');
    P.line(...pts[1], ...pts[2], 1.1, 0.5, 'bone');
    for (let f = 1; f < 4; f++) P.line(...pts[1], cx + s * (16 + f * 4), cy + tipY * (1 - f * 0.18) + f * 4 + 2, 0.7, 0.4, 'bone');
  }
  // tentacles
  for (let t = 0; t < 5; t++) {
    let x = cx - 6 + t * 3, y = cy + 10;
    for (let k = 0; k < 8; k++) { const nx = x + Math.sin(p * 1.5 + t + k * 0.8) * 1.2, ny = y + 3; P.line(x, y, nx, ny, 1.4 - k * 0.15, 1.3 - k * 0.15, k % 2 ? 'hide' : 'flesh'); x = nx; y = ny; }
  }
  // head
  P.ell(cx, cy, 11, 10, 'hide');
  // jaw
  const jo = a ? 4 : 1;
  P.ell(cx, cy + 8 + jo * 0.5, 8, 3 + jo * 0.5, 'gum');
  for (let t = -7; t <= 7; t += 2) { P.put(cx + t, cy + 6, 'bone'); P.put(cx + t + 1, cy + 10 + jo, 'bone'); }
  // the eye
  P.ell(cx, cy - 1, 6, 5.5, 'eyew');
  P.litEll(cx, cy - 1, 3, 3, a ? 'red' : 'purple');
  P.ell(cx, cy - 1, 1.2, 1.4, 'hide'); P.m[(cy - 1) * W + cx] = 'hide';
  P.put(cx - 2, cy - 3, 'eyew'); P.tone(cx - 2, cy - 3, 2);
  for (let v = 0; v < 6; v++) { const ang = v * 1.05; P.toneLine(cx + Math.cos(ang) * 6, cy - 1 + Math.sin(ang) * 5.5, cx + Math.cos(ang) * 8, cy - 1 + Math.sin(ang) * 7.5, -2); }
  return P;
}

// =====================================================================
// WEAPONS, seen from behind the player's hands, Doom-style. Frames: idle, fire, and action frames.
// =====================================================================
function flash(P, x, y, r) {
  for (let k = 0; k < 14; k++) { const ang = k / 14 * Math.PI * 2, len = r * (k % 2 ? 0.55 : 1), n = Math.ceil(len);
    for (let j = 0; j <= n; j++) P.lit(x + Math.cos(ang) * len * j / n, y + Math.sin(ang) * len * 0.8 * j / n, j < n * 0.5 ? 'flash' : 'flash2'); }
  P.litEll(x, y, r * 0.75, r * 0.6, 'flash2'); P.litEll(x, y, r * 0.45, r * 0.38, 'flash');
  for (let k = 0; k < 10; k++) { const ang = k / 10 * Math.PI * 2 + 0.3, len = r * (k % 2 ? 0.8 : 1.25); P.lit(x + Math.cos(ang) * len, y + Math.sin(ang) * len * 0.8, 'flash2'); }
}
// a gloved hand: palm, four finger bumps along one side, a thumb. s = which way the fingers curl (-1 left, 1 right)
function hand(P, x, y, s, wrap = 6) {
  P.ell(x, y, 5.5, 4.5, 'glove');
  for (let f = 0; f < 4; f++) { const fy = y - 3 + f * 2.2; P.line(x + s * 3, fy, x + s * (3 + wrap), fy, 1.5, 1.3, 'glove'); P.tone(x + s * (2 + wrap), fy - 1, 1); }
  P.line(x - s * 2, y - 3, x - s * 1, y - 7, 1.6, 1.3, 'glove');
  P.toneLine(x - s * 4, y + 2, x + s * 4, y + 3, -1);
}
function sleeve(P, x0, y0, x1, y1, r0, r1) {
  P.line(x0, y0, x1, y1, r0, r1, 'sleeve');
  P.toneLine(x0 - r0 * 0.4, y0, x1 - r1 * 0.4, y1, 1);
  P.line(x1, y1, x1 + (x1 - x0) * 0.06, y1 + (y1 - y0) * 0.06, r1 * 0.9, r1 * 0.85, 'glove');   // cuff
}

// pump shotgun: f = 0 idle, 1 fire, 2 pump pulled back, 3 pump half way
export function paintShotgun(f) {
  const W = 100, H = 104, P = new Pix(W, H, 11), cx = 50;
  const pump = f === 2 ? 9 : f === 3 ? 4 : 0;
  // receiver: widest at the bottom (closest), narrowing away
  P.line(cx, H + 4, cx, 62, 14, 8, 'metal');
  P.rect(cx + 4, 70, 4, 9, 'metal'); for (let y = 70; y < 79; y++) for (let x = cx + 4; x < cx + 8; x++) P.tone(x, y, -2);   // ejection port
  P.toneLine(cx - 10, 96, cx - 6, 64, 2);
  // magazine tube under the barrel, barrel on top
  P.line(cx, 64, cx, 24, 3.6, 2.4, 'metal'); for (let y = 24; y < 64; y++) P.tone(cx, y, -1);
  P.line(cx, 62, cx, 10, 2.8, 1.7, 'metal');
  for (let y = 12; y < 60; y++) P.tone(cx - 1, y, 2);
  P.put(cx, 9, null); P.put(cx, 10, null);              // the muzzle opening
  P.put(cx, 7, 'brass'); P.put(cx, 8, 'brass');         // bead sight
  // wooden pump with grooves
  const py = 44 + pump;
  P.line(cx, py + 9, cx, py - 7, 7.5, 6.2, 'wood');
  for (let g = -6; g <= 8; g += 2) P.toneLine(cx - 7, py + g, cx + 7, py + g, -1);
  // arms
  sleeve(P, cx - 52, H + 6, cx - 14, py + 10, 9, 6.5);
  hand(P, cx - 9, py + 4, 1, 9);
  sleeve(P, cx + 50, H + 8, cx + 20, 92, 10, 7);
  hand(P, cx + 15, 88, -1, 7);
  if (f === 1) flash(P, cx, 4, 12);
  return P;
}

// pistol held in both hands: f = 0 idle, 1 fire (slide back)
export function paintPistol(f) {
  const W = 72, H = 84, P = new Pix(W, H, 13), cx = 36;
  const back = f === 1 ? 4 : 0;
  sleeve(P, cx + 36, H + 6, cx + 10, 66, 9, 6.5);
  sleeve(P, cx - 36, H + 6, cx - 10, 68, 9, 6.5);
  // frame and slide seen from behind, top of the slide narrows
  P.line(cx, 70 + back, cx, 34 + back, 6.5, 5, 'metal');
  for (let g = 0; g < 5; g++) P.toneLine(cx - 5, 60 + back + g * 2, cx + 5, 60 + back + g * 2, -1);   // serrations
  P.toneLine(cx - 5, 36 + back, cx - 5, 68 + back, 2);
  P.rect(cx - 5, 31 + back, 3, 3, 'metal'); P.rect(cx + 3, 31 + back, 3, 3, 'metal');                  // rear sight
  P.rect(cx - 1, 27 + back, 2, 3, 'metal'); P.lit(cx, 27 + back, '#e8e2c0');                            // front sight dot
  hand(P, cx + 7, 72, -1, 6);
  hand(P, cx - 7, 74, 1, 6);
  if (f === 1) flash(P, cx, 18, 10);
  return P;
}

// bolt-action sniper rifle, the scope's big rear lens closest to you. f = 0 idle, 1 fire, 2 bolt up, 3 bolt back
export function paintSniper(f) {
  const W = 112, H = 112, P = new Pix(W, H, 17), cx = 58;
  P.line(cx, H + 4, cx, 74, 15, 10, 'metal');                 // stock and receiver
  P.line(cx, 76, cx, 8, 2.8, 1.6, 'metal');                   // long barrel
  for (let y = 10; y < 74; y++) P.tone(cx - 1, y, 2);
  P.rect(cx - 3, 4, 7, 6, 'metal'); for (let x = cx - 3; x < cx + 4; x++) P.tone(x, 6, -2), P.tone(x, 8, -2);   // muzzle brake
  // scope above the barrel: front bell far away, tube, rear eyepiece close
  P.line(cx, 70, cx, 40, 4.2, 3.4, 'metal');
  P.ell(cx, 38, 5.2, 3.6, 'metal'); P.litEll(cx, 38, 2.4, 1.4, '#3a5a78');
  P.rect(cx + 4, 52, 4, 5, 'metal'); P.rect(cx - 2, 48, 4, 3, 'metal');           // turrets
  P.ell(cx, 74, 8, 6, 'metal'); P.litEll(cx, 74, 4.6, 3.4, '#28405a'); P.lit(cx - 2, 72, '#9ac0e0'); P.lit(cx - 1, 72, '#6a90b0');
  // bolt handle on the right
  const bx = f === 2 ? cx + 17 : f === 3 ? cx + 19 : cx + 15, by = f === 2 ? 74 : f === 3 ? 82 : 80;
  P.line(cx + 10, 82, bx, by, 1.4, 1.2, 'metal'); P.ell(bx + 1, by, 2.4, 2.4, 'metal');
  sleeve(P, cx - 56, H + 6, cx - 14, 58, 9, 6.5);
  hand(P, cx - 9, 54, 1, 8);
  sleeve(P, cx + 54, H + 8, cx + 24, 98, 10, 7);
  hand(P, cx + 18, 94, -1, 7);
  if (f === 1) flash(P, cx, 2, 12);
  return P;
}
