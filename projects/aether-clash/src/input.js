// Player input from the keyboard and from touch buttons.
// Keys are read by e.code (the physical key), so WASD works in any keyboard layout.
// "Pressed" buttons are remembered until the simulation reads them, so a short tap is never lost.

const held = new Set();      // keyboard keys down right now
const pressed = new Set();   // actions pressed since the last read

const KEY_ACTION = { Space: 'jump', ShiftLeft: 'dash', ShiftRight: 'dash', KeyJ: 'punch' };

export const stick = { x: 0, y: 0 };   // touch joystick: x right, y forward, length 0..1

export function initInput(ctl) {
  addEventListener('keydown', e => {
    if (e.repeat) return;
    held.add(e.code);
    const a = KEY_ACTION[e.code];
    if (a) { pressed.add(a); e.preventDefault(); }
  });
  addEventListener('keyup', e => held.delete(e.code));
  addEventListener('blur', () => held.clear());

  if (ctl) initTouch(ctl);
}

// returns the move wish relative to the camera (forward / right) and the pressed buttons
export function readInput() {
  let fwd = 0, right = 0;
  if (held.has('KeyW')) fwd += 1;
  if (held.has('KeyS')) fwd -= 1;
  if (held.has('KeyD')) right += 1;
  if (held.has('KeyA')) right -= 1;
  if (stick.x || stick.y) { fwd = stick.y; right = stick.x; }
  const out = { fwd, right, jump: pressed.has('jump'), dash: pressed.has('dash'), punch: pressed.has('punch') };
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
    stick.x = dx / R; stick.y = -dy / R;
  });
  const end = e => {
    if (e.pointerId !== id) return;
    id = null; stick.x = stick.y = 0;
    base.classList.remove('on');
    knob.style.transform = '';
  };
  zone.addEventListener('pointerup', end);
  zone.addEventListener('pointercancel', end);

  for (const b of ctl.querySelectorAll('[data-b]')) {
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      pressed.add(b.dataset.b);
      b.classList.add('down');
    });
    const up = () => b.classList.remove('down');
    b.addEventListener('pointerup', up);
    b.addEventListener('pointerleave', up);
    b.addEventListener('pointercancel', up);
  }
}
