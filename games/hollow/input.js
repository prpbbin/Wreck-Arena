// Touch and desktop controls, reduced to one shared state the modes read every frame.
//
// Phone: a joystick appears wherever the left thumb lands; dragging anywhere on the right half turns the camera.
// The fire button also turns the camera while held, so you can shoot and aim with one thumb.
// Desktop (for testing): WASD, mouse look after a click, left mouse fire, right mouse scope, Space jump, R reload, Q swap.

export const input = {
  move: { x: 0, y: 0 },
  look: { x: 0, y: 0 },          // accumulated pixels since the last frame
  fire: false, firePressed: false,
  jumpPressed: false, aimPressed: false, reloadPressed: false, swapPressed: false,
  sens: 1, enabled: false,
};

const touches = new Map();      // touch id -> role
let stickEl, knobEl, stickOrigin = null;
const STICK_R = 56;

export function consume() {
  input.look.x = input.look.y = 0;
  input.firePressed = input.jumpPressed = input.aimPressed = input.reloadPressed = input.swapPressed = false;
}

function setStick(t) {
  const dx = t.clientX - stickOrigin.x, dy = t.clientY - stickOrigin.y;
  const len = Math.hypot(dx, dy), k = len > STICK_R ? STICK_R / len : 1;
  input.move.x = (dx * k) / STICK_R; input.move.y = (-dy * k) / STICK_R;
  knobEl.style.transform = `translate(${dx * k}px,${dy * k}px)`;
}

export function initInput(root) {
  stickEl = document.getElementById('stick'); knobEl = stickEl.querySelector('i');

  root.addEventListener('touchstart', e => {
    if (!input.enabled) return;
    for (const t of e.changedTouches) {
      const btn = t.target.closest && t.target.closest('[data-btn]');
      if (btn) {
        const b = btn.dataset.btn;
        touches.set(t.identifier, { role: b === 'fire' ? 'fire' : 'btn', x: t.clientX, y: t.clientY });
        btn.classList.add('down');
        if (b === 'fire') { input.fire = true; input.firePressed = true; }
        if (b === 'jump') input.jumpPressed = true;
        if (b === 'aim') input.aimPressed = true;
        if (b === 'reload') input.reloadPressed = true;
        if (b === 'swap') input.swapPressed = true;
        continue;
      }
      if (t.clientX < innerWidth * 0.42 && !stickOrigin) {
        stickOrigin = { x: t.clientX, y: t.clientY };
        stickEl.style.left = t.clientX + 'px'; stickEl.style.top = t.clientY + 'px';
        stickEl.classList.add('on');
        touches.set(t.identifier, { role: 'stick' });
      } else touches.set(t.identifier, { role: 'look', x: t.clientX, y: t.clientY });
    }
    e.preventDefault();
  }, { passive: false });

  root.addEventListener('touchmove', e => {
    if (!input.enabled) return;
    for (const t of e.changedTouches) {
      const r = touches.get(t.identifier);
      if (!r) continue;
      if (r.role === 'stick') setStick(t);
      else if (r.role === 'look' || r.role === 'fire') {
        input.look.x += (t.clientX - r.x) * 1.0; input.look.y += (t.clientY - r.y) * 1.0;
        r.x = t.clientX; r.y = t.clientY;
      }
    }
    e.preventDefault();
  }, { passive: false });

  const end = e => {
    for (const t of e.changedTouches) {
      const r = touches.get(t.identifier);
      if (!r) continue;
      if (r.role === 'stick') { stickOrigin = null; input.move.x = input.move.y = 0; stickEl.classList.remove('on'); knobEl.style.transform = ''; }
      if (r.role === 'fire') input.fire = false;
      touches.delete(t.identifier);
    }
    document.querySelectorAll('[data-btn].down').forEach(b => {
      // a button stays pressed only while some touch still sits on it
      let held = false;
      for (const t of e.touches) if (t.target.closest && t.target.closest('[data-btn]') === b) held = true;
      if (!held) b.classList.remove('down');
    });
  };
  root.addEventListener('touchend', end); root.addEventListener('touchcancel', end);

  // ---------- desktop ----------
  const keys = new Set();
  const updMove = () => {
    input.move.x = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    input.move.y = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
  };
  addEventListener('keydown', e => {
    if (!input.enabled || e.repeat) return;
    keys.add(e.code); updMove();
    if (e.code === 'Space') input.jumpPressed = true;
    if (e.code === 'KeyR') input.reloadPressed = true;
    if (e.code === 'KeyQ' || e.code === 'Digit1' || e.code === 'Digit2') input.swapPressed = true;
    if (e.code === 'KeyF') input.aimPressed = true;
  });
  addEventListener('keyup', e => { keys.delete(e.code); updMove(); });
  root.addEventListener('mousedown', e => {
    if (!input.enabled || e.target.closest('[data-btn]')) return;
    if (document.pointerLockElement !== root) { root.requestPointerLock && root.requestPointerLock(); return; }
    if (e.button === 0) { input.fire = true; input.firePressed = true; }
    if (e.button === 2) input.aimPressed = true;
  });
  addEventListener('mouseup', e => { if (e.button === 0) input.fire = false; });
  root.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('mousemove', e => {
    if (!input.enabled || document.pointerLockElement !== root) return;
    input.look.x += e.movementX * 0.5; input.look.y += e.movementY * 0.5;
  });
}

export function releaseAll() {
  touches.clear(); stickOrigin = null;
  input.move.x = input.move.y = 0; input.fire = false;
  if (stickEl) stickEl.classList.remove('on');
  document.querySelectorAll('[data-btn].down').forEach(b => b.classList.remove('down'));
  if (document.pointerLockElement) document.exitPointerLock();
}
