// Player input from the keyboard and from touch buttons.
// Keys are read by e.code (the physical key), so the controls work in any keyboard layout.
// "Pressed" buttons are remembered until the simulation reads them, so a short tap is never lost.

const held = new Set();      // keys down right now
const pressed = new Set();   // actions pressed since the last read
const touchHeld = new Set(); // touch buttons held (Charge)

const KEY_ACTION = { Space: 'jump', ShiftLeft: 'dash', ShiftRight: 'dash', KeyJ: 'punch', KeyK: 'a0', KeyL: 'a1', KeyI: 'a2', KeyU: 'a3' };
const GAME_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', ...Object.keys(KEY_ACTION)]);

export const stick = { x: 0, y: 0 };
export let onPause = null;
export function setPauseHandler(fn) { onPause = fn; }

export function initInput(ctl) {
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.code === 'Escape' || e.code === 'KeyP') { onPause && onPause(); return; }
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (e.repeat) return;
    held.add(e.code);
    const a = KEY_ACTION[e.code];
    if (a) pressed.add(a);
  });
  addEventListener('keyup', e => held.delete(e.code));
  addEventListener('blur', () => { held.clear(); touchHeld.clear(); });
  if (ctl) initTouch(ctl);
}

export function clearInput() { pressed.clear(); }

// move wish relative to the camera (forward / right) and the buttons
export function readInput() {
  let fwd = 0, right = 0;
  if (held.has('KeyW')) fwd += 1;
  if (held.has('KeyS')) fwd -= 1;
  if (held.has('KeyD')) right += 1;
  if (held.has('KeyA')) right -= 1;
  if (stick.x || stick.y) { fwd = stick.y; right = stick.x; }
  let ability = -1;
  for (let i = 0; i < 4; i++) if (pressed.has('a' + i)) { ability = i; break; }
  const out = { fwd, right, jump: pressed.has('jump'), dash: pressed.has('dash'), punch: pressed.has('punch'), ability,
    charge: held.has('KeyC') || touchHeld.has('charge') };
  pressed.clear();
  return out;
}

function initTouch(ctl) {
  const zone = ctl.querySelector('#stickZone'), base = ctl.querySelector('#stick'), knob = base.querySelector('i');
  const R = 50;
  let id = null, ox = 0, oy = 0;
  zone.addEventListener('pointerdown', e => {
    if (id !== null) return;
    id = e.pointerId; ox = e.clientX; oy = e.clientY;
    base.style.left = ox + 'px'; base.style.top = oy + 'px';
    base.classList.add('on');
    zone.setPointerCapture(id);
  });
  zone.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    let dx = e.clientX - ox, dy = e.clientY - oy;
    const d = Math.hypot(dx, dy);
    if (d > R) { dx *= R / d; dy *= R / d; }
    knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    // a small dead zone, so a resting thumb does not drift
    const k = d < 8 ? 0 : 1;
    stick.x = dx / R * k; stick.y = -dy / R * k;
  });
  const end = e => {
    if (e.pointerId !== id) return;
    id = null; stick.x = stick.y = 0;
    base.classList.remove('on'); knob.style.transform = '';
  };
  zone.addEventListener('pointerup', end);
  zone.addEventListener('pointercancel', end);

  for (const b of ctl.querySelectorAll('[data-b]')) {
    const act = b.dataset.b, hold = !!b.dataset.hold;
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      b.setPointerCapture?.(e.pointerId);
      if (hold) touchHeld.add(act); else pressed.add(act);
      b.classList.add('down');
    });
    const up = () => { b.classList.remove('down'); if (hold) touchHeld.delete(act); };
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('lostpointercapture', up);
  }
}
