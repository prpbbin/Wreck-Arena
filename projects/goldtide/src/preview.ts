// Temporary preview scene: shows the world, the crew and the bosses without game logic.
import * as THREE from 'three';
import { initGfx, scene, cam, updateCamera, render, setQuality, day } from './gfx';
import { createBeast, animateBeast } from './creature';
import { buildWorld, updateWorld, islands } from './world';
import { createCharacter, animate, type Anim } from './character';
import { CREW, BOSSES } from './data';
import { enemyLook } from './combat';
import { initShips, player, spawnTrader, spawnTreasure, updateShips, ships } from './ships';
import { initFx, updateFx } from './fx';
import { cutObject, updateSlices } from './slice';

initGfx(document.getElementById('gl') as HTMLCanvasElement, (new URLSearchParams(location.search).get('q') as any) || 'high');
buildWorld(); initFx(); initShips();
const q = new URLSearchParams(location.search);
const view = q.get('v') || 'crew';
const g = islands.find(i => i.def.id === 'gilly')!;
const rigs: { r: ReturnType<typeof createCharacter>; a: Anim }[] = [];
const beasts: ReturnType<typeof createBeast>[] = [];
const place = (look: any, x: number, z: number, face: number, action: string | null = null) => {
  const r = createCharacter(look); r.root.position.set(x, 1, z); r.root.rotation.y = face; scene.add(r.root);
  rigs.push({ r, a: { speed: 0, action, actT: 0.5, hurt: 0, ko: false, swim: 0 } });
};
const cx = g.dock.x + Math.cos(g.dock.a) * 8, cz = g.dock.z + Math.sin(g.dock.a) * 8;
if (view === 'crew') {
  CREW.forEach((c, i) => place(c.look, cx + (i - 2.5) * 2.6 * 0.7, cz - (i - 2.5) * 2.6 * 0.7, 0.75, i === 0 ? 'blade' : null));
  cam.goal.set(cx, 1.5, cz); cam.viewH = cam.viewGoal = 11;
} else if (view === 'bosses') {
  BOSSES.forEach((b, i) => place(b.look, cx + (i - 2) * 3.6, cz - (i - 2) * 3.6, 0.75));
  (['gulls', 'velvet', 'ember', 'choir', 'navy'] as const).forEach((f, i) => place(enemyLook(f, (['cutlass', 'musket', 'bomber', 'brute', 'officer'] as const)[i]), cx + 5 + (i - 2) * 2.2, cz + 5 - (i - 2) * 2.2, 0.75));
  cam.goal.set(cx + 2, 2, cz + 2); cam.viewH = cam.viewGoal = 20;
} else if (view === 'town') {
  CREW.slice(0, 2).forEach((c, i) => place(c.look, g.dock.ex - 2 + i * 2, g.dock.ez - 2, 0.6, null));
  cam.goal.set(g.def.x + 8, 1, g.def.z + 8); cam.viewH = cam.viewGoal = 60;
} else if (view === 'sea') {
  const t = spawnTrader(); t.x = player.x + 22; t.z = player.z + 10;
  const tr = spawnTreasure();
  for (const s of ships) if (s !== player && s !== t) { s.x = player.x - 30 + Math.random() * 20; s.z = player.z + 25 + Math.random() * 10; }
  cam.goal.set(player.x - 8, 0, player.z + 14); cam.viewH = cam.viewGoal = 40;
} else if (view === 'beasts') {
  const kinds = ['boar', 'crab', 'wolf', 'toad', 'salamander', 'ape', 'tortoise', 'hound'] as const;
  kinds.forEach((k, i) => {
    const b = createBeast(k); const row = i < 4 ? 0 : 1, col = i % 4;
    b.root.position.set(cx + (col - 1.5) * 4.2 * 0.7 + row * 3.5, 1, cz - (col - 1.5) * 4.2 * 0.7 + row * 3.5); b.root.rotation.y = 0.75; scene.add(b.root);
    beasts.push(b);
  });
  cam.goal.set(cx + 1.5, 1.5, cz + 1.5); cam.viewH = cam.viewGoal = 17;
} else if (view === 'night') {
  day.clock = 22;
  CREW.slice(0, 2).forEach((c, i) => place(c.look, g.dock.x - Math.cos(g.dock.a) * (10 + i * 2), g.dock.z - Math.sin(g.dock.a) * (10 + i * 2), 0.6, null));
  cam.goal.set(g.dock.x - Math.cos(g.dock.a) * 18, 1, g.dock.z - Math.sin(g.dock.a) * 18); cam.viewH = cam.viewGoal = 34;
} else if (view === 'cut') {
  const ps = g.props.filter(p => p.kind === 'palm' || p.kind === 'house').sort((a, b) => Math.hypot(a.x - g.def.x, a.z - g.def.z) - Math.hypot(b.x - g.def.x, b.z - g.def.z)).slice(0, 6);
  (window as any).cutList = ps;
  cam.goal.set(ps[0].x, 1, ps[0].z); cam.viewH = cam.viewGoal = 26;
  place(CREW[0].look, ps[0].x - 6, ps[0].z + 6, 2.3, 'blade');
}
cam.target.copy(cam.goal);
let t = 0, last = performance.now(), cutDone = false;
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
  beasts.forEach((b, i) => animateBeast(b, { speed: i % 3 === 0 ? 0.6 : 0, action: i === 2 ? 'howl' : null, actT: 0.5, hurt: 0, ko: false, swim: 0 }, dt, t));
  for (const { r, a } of rigs) { if (a.action) a.actT = (t * 0.7) % 1; animate(r, a, dt, t); }
  if (view === 'cut' && t > 0.5 && !cutDone) {
    cutDone = true;
    (window as any).cutList.forEach((p: any, i: number) => {
      const n = i % 2 ? new THREE.Vector3(1, 0, -1) : new THREE.Vector3(0.5, 1, 0.3);
      cutObject(p.obj, new THREE.Vector3(p.x, p.obj.position.y + 1.6, p.z), n); p.alive = false;
    });
  }
  updateSlices(dt); updateFx(dt);
  updateShips(dt, t, null);
  updateCamera(dt); updateWorld(t, cam.target.x, cam.target.z, cam.viewH); render(t, dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
(window as any).ready = true;
(window as any).dbg = { scene, cam, day };
