/* Before the game: keep it out from under the notch, and show how to install it when opened in a browser tab. */
const readInsets = () => {
  const s = getComputedStyle(document.getElementById('probe')), v = k => parseFloat(s['padding' + k]) || 0;
  const tall = innerHeight > innerWidth;
  // held upright the game lies on its side: the top of the phone is its left edge
  window.INS = tall ? { t: v('Top'), r: 0, b: v('Bottom') * 0.5, l: 0 } : { t: 0, r: v('Right') * 0.6, b: 0, l: v('Left') };
};
readInsets();
addEventListener('resize', readInsets);
const installed = navigator.standalone === true || matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches;
if (!installed && /iPhone|iPad|Android/.test(navigator.userAgent)) document.getElementById('inst').hidden = false;
document.getElementById('here').onclick = () => { document.getElementById('inst').hidden = true; };
