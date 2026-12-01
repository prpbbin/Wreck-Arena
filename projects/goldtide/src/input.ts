// Controls: a floating joystick under the left thumb, action buttons on the right, and the keyboard
// for testing on a computer. The game reads `input` every frame.

export type Btn = 'a' | 'b' | 'c' | 'act' | 'swap' | 'map';
export const input = {
  jx: 0, jy: 0,                 // joystick, screen space, -1..1 (jy up = +1)
  held: { a: false, b: false, c: false, act: false, swap: false, map: false } as Record<Btn, boolean>,
  pressed: new Set<Btn>(),      // pressed since the last frame
  enabled: true,
};
export function take(b: Btn) { const p = input.pressed.has(b); input.pressed.delete(b); return p; }
function down(b: Btn) { if (!input.held[b]) input.pressed.add(b); input.held[b] = true; }
function up(b: Btn) { input.held[b] = false; }

const keys = new Set<string>();
const KEYMAP: Record<string, Btn> = { KeyJ: 'a', Space: 'a', KeyK: 'b', KeyL: 'c', KeyE: 'act', KeyF: 'act', KeyQ: 'swap', Tab: 'swap', KeyM: 'map' };

export function initInput(root: HTMLElement) {
  addEventListener('keydown', e => {
    if (e.repeat) return;
    keys.add(e.code);
    const b = KEYMAP[e.code];
    if (b) { down(b); e.preventDefault(); }
    keyStick();
  });
  addEventListener('keyup', e => {
    keys.delete(e.code);
    const b = KEYMAP[e.code];
    if (b) up(b);
    keyStick();
  });
  addEventListener('blur', () => { keys.clear(); keyStick(); (Object.keys(input.held) as Btn[]).forEach(up); });

  // joystick: appears where the left thumb lands
  const zone = root.querySelector<HTMLElement>('#stickZone')!;
  const base = root.querySelector<HTMLElement>('#stick')!;
  const knob = base.querySelector<HTMLElement>('i')!;
  let sid: number | null = null, sx = 0, sy = 0;
  const R = 50;
  zone.addEventListener('touchstart', e => {
    e.preventDefault();
    if (sid !== null) return;
    const t = e.changedTouches[0];
    sid = t.identifier; sx = t.clientX; sy = t.clientY;
    base.style.left = sx + 'px'; base.style.top = sy + 'px'; base.classList.add('on');
    knob.style.transform = 'translate(-50%,-50%)';
  }, { passive: false });
  zone.addEventListener('touchmove', e => {
    e.preventDefault();
    for (const t of Array.from(e.changedTouches)) if (t.identifier === sid) {
      let dx = t.clientX - sx, dy = t.clientY - sy;
      const d = Math.hypot(dx, dy);
      if (d > R) { dx *= R / d; dy *= R / d; }
      input.jx = dx / R; input.jy = -dy / R;
      knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    }
  }, { passive: false });
  const end = (e: TouchEvent) => {
    for (const t of Array.from(e.changedTouches)) if (t.identifier === sid) {
      sid = null; input.jx = 0; input.jy = 0; base.classList.remove('on');
    }
  };
  zone.addEventListener('touchend', end); zone.addEventListener('touchcancel', end);

  // buttons
  root.querySelectorAll<HTMLElement>('[data-b]').forEach(el => {
    const b = el.dataset.b as Btn;
    const on = (e: Event) => { e.preventDefault(); e.stopPropagation(); down(b); el.classList.add('down'); };
    const off = (e: Event) => { e.preventDefault(); up(b); el.classList.remove('down'); };
    el.addEventListener('touchstart', on, { passive: false });
    el.addEventListener('touchend', off); el.addEventListener('touchcancel', off);
    el.addEventListener('mousedown', on); el.addEventListener('mouseup', off); el.addEventListener('mouseleave', off);
  });
}

function keyStick() {
  let x = 0, y = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
  if (keys.has('KeyW') || keys.has('ArrowUp')) y += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) y -= 1;
  const d = Math.hypot(x, y) || 1;
  input.jx = x / d; input.jy = y / d;
}
