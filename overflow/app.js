/* Before the game: find the real screen and its covered edges, and show how to install it when opened in a browser tab. */
if (navigator.standalone) document.documentElement.classList.add('home');
const readInsets = () => {
  const s = getComputedStyle(document.getElementById('probe')), v = k => parseFloat(s['padding' + k]) || 0;
  const tall = innerHeight > innerWidth;
  let t = v('Top'), b = v('Bottom') * 0.6;
  window.FULLH = 0;
  if (tall && navigator.standalone) {
    // see the style of html.home in index.html; if iOS still reports a short screen, the picture is drawn over the gap anyway
    const H = Math.max(screen.width, screen.height), gap = H - innerHeight;
    if (gap > 15 && gap < 100) { window.FULLH = H; t = Math.max(t, gap); b = Math.max(b, gap * 0.8); }
    // phones with a notch or an island: never trust a zero
    if (H >= 812 && screen.width < 500) { t = Math.max(t, 50); b = Math.max(b, 20); }
  }
  // held upright the game lies on its side: the top of the phone is its left edge
  const n = tall ? { t, r: 0, b, l: 0 } : { t: 0, r: v('Right') * 0.6, b: 0, l: v('Left') };
  const changed = JSON.stringify(n) !== JSON.stringify(window.INS);
  window.INS = n;
  return changed;
};
readInsets();
addEventListener('resize', readInsets);
// iOS may tell the right numbers only a moment after the start
for (const ms of [50, 150, 400, 1200, 3000]) setTimeout(() => { if (readInsets() && typeof size === 'function') size(); }, ms);
const installed = navigator.standalone === true || matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches;
if (!installed && /iPhone|iPad|Android/.test(navigator.userAgent)) document.getElementById('inst').hidden = false;
document.getElementById('here').onclick = () => { document.getElementById('inst').hidden = true; };
