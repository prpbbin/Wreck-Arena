// Mutated beasts of the islands, built from primitives like the people: a body, a head with a jaw,
// legs with knees, a tail chain, and the anime extras (tusks, spikes, extra glowing eyes, shells, claws).
// They are animated by code: walk cycles, lunges, howls, charges, curling into a shell.
import * as THREE from 'three';
import { GEO, mat, glow, outline, mesh } from './gfx';
import { PAL } from './palette';
import type { Anim } from './character';

export type BeastKind = 'boar' | 'crab' | 'wolf' | 'toad' | 'salamander' | 'ape' | 'tortoise' | 'hound';

export interface BeastDef {
  kind: BeastKind; name: string; hp: number; dmg: number; speed: number; trophy: number; gold: [number, number];
  group: [number, number]; behavior: 'charger' | 'armored' | 'pack' | 'ambusher' | 'breather' | 'thief' | 'tank';
  r: number; about: string;
}
export const BEASTS: Record<BeastKind, BeastDef> = {
  boar: { kind: 'boar', name: 'Tuskhog', hp: 110, dmg: 16, speed: 7.5, trophy: 60, gold: [5, 15], group: [2, 3], behavior: 'charger', r: 1.0,
    about: 'Four tusks, three eyes, one bad temper. Charges in a straight line, and is stunned when it hits a tree.' },
  crab: { kind: 'crab', name: 'Razor Crab', hp: 70, dmg: 12, speed: 5.5, trophy: 40, gold: [3, 10], group: [2, 4], behavior: 'armored', r: 0.9,
    about: 'Its shell blocks hits from the front. Hit it from the side or behind. Digs into the sand when hurt.' },
  wolf: { kind: 'wolf', name: 'Shade Wolf', hp: 60, dmg: 11, speed: 10, trophy: 50, gold: [4, 12], group: [3, 5], behavior: 'pack', r: 0.8,
    about: 'Hunts in packs, mostly at night. Circles you and bites from behind. Smells you even in a bush.' },
  toad: { kind: 'toad', name: 'Bog Maw', hp: 190, dmg: 20, speed: 5, trophy: 120, gold: [10, 25], group: [1, 1], behavior: 'ambusher', r: 1.5,
    about: 'Its tongue pulls you into its mouth. It leaps and lands with a splash that knocks everyone down.' },
  salamander: { kind: 'salamander', name: 'Cinderback', hp: 90, dmg: 9, speed: 7, trophy: 80, gold: [8, 18], group: [1, 2], behavior: 'breather', r: 1.0,
    about: 'Breathes fire from a distance and keeps away from blades.' },
  ape: { kind: 'ape', name: 'Goldgrab Ape', hp: 80, dmg: 6, speed: 11, trophy: 30, gold: [0, 0], group: [1, 1], behavior: 'thief', r: 0.9,
    about: 'Steals gold right out of your purse and runs. Catch it to get the gold back, with interest.' },
  tortoise: { kind: 'tortoise', name: 'Ironshell', hp: 360, dmg: 24, speed: 3.2, trophy: 400, gold: [40, 80], group: [1, 1], behavior: 'tank', r: 1.9,
    about: 'Peaceful until you hit it. Hides in its shell, then spins like a millstone.' },
  hound: { kind: 'hound', name: 'Drownhound', hp: 75, dmg: 13, speed: 9, trophy: 55, gold: [6, 14], group: [2, 3], behavior: 'pack', r: 0.85,
    about: 'A dog with a fish head and gills. Comes out of the surf to hunt.' },
};

export interface Beast {
  isBeast: true; kind: BeastKind; root: THREE.Group; body: THREE.Group; torso: THREE.Object3D; head: THREE.Object3D; jaw: THREE.Object3D | null;
  legs: { hip: THREE.Object3D; knee: THREE.Object3D; side: number; front: boolean }[]; tail: THREE.Object3D[];
  claws: THREE.Object3D[]; shell: THREE.Object3D | null;
  meshes: THREE.Mesh[]; mats: THREE.Material[]; flashed: boolean; height: number; phase: number; cur: Record<string, number>;
}

type P = (parent: THREE.Object3D, geo: THREE.BufferGeometry, c: number | THREE.Material, x: number, y: number, z: number, sx: number, sy?: number, sz?: number, ol?: boolean) => THREE.Mesh;

export function createBeast(kind: BeastKind, scale = 1): Beast {
  const meshes: THREE.Mesh[] = [];
  const part: P = (parent, geo, c, x, y, z, sx, sy = sx, sz = sx, ol = true) => {
    const m = mesh(geo, typeof c === 'number' ? mat(c, { rough: 0.8 }) : c, x, y, z, sx, sy, sz);
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m); meshes.push(m);
    if (ol) outline(m, 0.03);
    return m;
  };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  body.scale.setScalar(scale * 1.3);
  const torso = new THREE.Object3D(), head = new THREE.Object3D();
  body.add(torso);
  const legs: Beast['legs'] = [], tail: THREE.Object3D[] = [], claws: THREE.Object3D[] = [];
  let jaw: THREE.Object3D | null = null, shell: THREE.Object3D | null = null, height = 1.5;

  const eyes = (n: number, color: number, r: number, y: number, z: number, spread: number) => {
    for (let i = 0; i < n; i++) {
      const x = n === 1 ? 0 : (i / (n - 1) - 0.5) * spread * 2;
      const e = mesh(GEO.sphereLo, glow(color, 6), x, y + (n === 3 && i === 1 ? r * 1.6 : 0), z, r, r, r * 0.6);
      head.add(e);
    }
  };
  const leg = (x: number, y: number, z: number, side: number, front: boolean, len: number, w: number, c: number, foot: number) => {
    const hip = new THREE.Object3D(); hip.position.set(x, y, z); torso.add(hip);
    part(hip, GEO.capsule, c, 0, -len * 0.25, 0, w, len * 0.3, w);
    const knee = new THREE.Object3D(); knee.position.y = -len * 0.5; hip.add(knee);
    part(knee, GEO.capsule, c, 0, -len * 0.25, 0, w * 0.8, len * 0.3, w * 0.8);
    part(knee, GEO.sphere, foot, 0, -len * 0.5, 0.05, w * 0.6, w * 0.4, w * 0.75);
    legs.push({ hip, knee, side, front });
  };
  const tailChain = (n: number, len: number, w: number, c: number, y: number, z: number, tip?: number) => {
    let parent: THREE.Object3D = torso, py = y, pz = z;
    for (let i = 0; i < n; i++) {
      const t = new THREE.Object3D(); t.position.set(0, py, pz); parent.add(t);
      part(t, GEO.capsule, i === n - 1 && tip ? tip : c, 0, 0, -len / 2, w * (1 - i / n * 0.6), w * (1 - i / n * 0.6), len * 0.55, i < 2);
      tail.push(t); parent = t; py = 0; pz = -len;
    }
  };

  switch (kind) {
    case 'boar': {
      torso.position.y = 1.15;
      part(torso, GEO.sphere, 0x7a4a2a, 0, 0, 0, 0.85, 0.75, 1.25);
      part(torso, GEO.sphere, 0x9a6a4a, 0, -0.25, 0.1, 0.7, 0.5, 1.0, false);
      for (let i = 0; i < 6; i++) part(torso, GEO.cone, 0xff4a8a, 0, 0.6 + Math.sin(i) * 0.05, 0.7 - i * 0.28, 0.12, 0.5 - i * 0.04, 0.12).rotation.x = -0.4;
      head.position.set(0, 0.1, 1.15); torso.add(head);
      part(head, GEO.sphere, 0x6a3a22, 0, 0, 0.2, 0.6, 0.55, 0.65);
      part(head, GEO.cyl, 0xd88a8a, 0, -0.1, 0.8, 0.3, 0.25, 0.3).rotation.x = Math.PI / 2;
      for (const s of [-1, 1]) for (const k of [0, 1]) {
        const t = part(head, GEO.cone, 0xfff4dc, s * (0.3 + k * 0.12), -0.2 - k * 0.1, 0.6, 0.08, 0.6 - k * 0.15, 0.08);
        t.rotation.set(-0.6, 0, s * (0.8 + k * 0.3));
      }
      for (const s of [-1, 1]) part(head, GEO.cone, 0x6a3a22, s * 0.4, 0.5, 0.0, 0.15, 0.4, 0.1).rotation.z = -s * 0.4;
      eyes(3, 0xff2a2a, 0.08, 0.2, 0.68, 0.22);
      for (const [x, z, f] of [[-0.45, 0.6, true], [0.45, 0.6, true], [-0.45, -0.7, false], [0.45, -0.7, false]] as const) leg(x, -0.35, z, Math.sign(x), f, 0.95, 0.28, 0x6a3a22, 0x2a1a12);
      tailChain(2, 0.35, 0.1, 0x6a3a22, 0.2, -1.2);
      height = 2.0;
      break;
    }
    case 'crab': {
      torso.position.y = 0.8;
      shell = part(torso, GEO.sphere, 0xe0402a, 0, 0, 0, 1.0, 0.45, 0.8);
      part(torso, GEO.sphere, 0xffb080, 0, -0.2, 0, 0.85, 0.25, 0.65, false);
      for (let i = 0; i < 5; i++) part(torso, GEO.cone, 0xff7a5a, -0.6 + i * 0.3, 0.38, 0.1, 0.09, 0.35, 0.09);
      head.position.set(0, 0.25, 0.7); torso.add(head);
      for (const s of [-1, 1]) {
        part(head, GEO.cylLo, 0xe0402a, s * 0.25, 0.25, 0, 0.05, 0.5, 0.05);
        head.add(mesh(GEO.sphereLo, glow(0xfff06a, 5), s * 0.25, 0.55, 0, 0.11));
      }
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) leg(s * 0.85, -0.05, 0.35 - i * 0.35, s, i === 0, 0.9, 0.12, 0xc8302a, 0xc8302a);
      for (const s of [-1, 1]) legs.filter(l => l.side === s).forEach(l => { l.hip.rotation.z = s * 1.0; });
      for (const s of [-1, 1]) {
        const c = new THREE.Object3D(); c.position.set(s * 0.7, 0.05, 0.75); torso.add(c);
        const big = s > 0 ? 1.6 : 1;
        part(c, GEO.capsule, 0xe0402a, 0, 0, 0.35, 0.18, 0.18, 0.5);
        part(c, GEO.sphere, 0xff5a3a, 0, 0, 0.85 * big, 0.3 * big, 0.22 * big, 0.45 * big);
        part(c, GEO.cone, 0xfff0d8, 0.08, 0.05, 1.25 * big, 0.08 * big, 0.5 * big, 0.08 * big).rotation.x = Math.PI / 2;
        claws.push(c);
      }
      height = 1.4;
      break;
    }
    case 'wolf': case 'hound': {
      const fish = kind === 'hound';
      const c = fish ? 0x3a7a8a : 0x3a3a5a, belly = fish ? 0x8ad0c0 : 0x6a6a8a;
      torso.position.y = 1.05;
      part(torso, GEO.capsule, c, 0, 0, 0, 0.6, 0.55, 1.4).rotation.x = Math.PI / 2;
      part(torso, GEO.sphere, belly, 0, -0.2, 0.2, 0.45, 0.35, 0.8, false);
      if (!fish) for (let i = 0; i < 5; i++) part(torso, GEO.cone, 0x8a5aff, 0, 0.35, 0.6 - i * 0.3, 0.07, 0.35, 0.07, false).rotation.x = -0.5;
      else for (let i = 0; i < 3; i++) part(torso, GEO.cone, 0x2a5a6a, 0, 0.3, 0.3 - i * 0.35, 0.05, 0.4, 0.35, false);
      head.position.set(0, 0.3, 0.85); torso.add(head);
      part(head, GEO.sphere, c, 0, 0, 0.15, 0.4, 0.38, 0.45);
      part(head, GEO.capsule, c, 0, -0.05, 0.6, 0.3, 0.2, 0.45).rotation.x = Math.PI / 2;
      jaw = new THREE.Object3D(); jaw.position.set(0, -0.15, 0.3); head.add(jaw);
      part(jaw, GEO.capsule, belly, 0, -0.05, 0.3, 0.22, 0.12, 0.35).rotation.x = Math.PI / 2;
      for (const s of [-1, 1]) part(jaw, GEO.cone, 0xffffff, s * 0.1, 0.05, 0.5, 0.03, 0.12, 0.03, false).rotation.x = Math.PI;
      if (!fish) for (const s of [-1, 1]) part(head, GEO.cone, c, s * 0.22, 0.4, 0, 0.12, 0.35, 0.08).rotation.z = -s * 0.3;
      else for (const s of [-1, 1]) for (let i = 0; i < 3; i++) head.add(mesh(GEO.box, mat(0x1d5a5a), s * 0.4, -0.05 + i * 0.1, -0.05, 0.02, 0.05, 0.2));
      eyes(fish ? 2 : 4, fish ? 0x6affff : 0x8aaaff, 0.06, 0.12, 0.5, fish ? 0.28 : 0.2);
      for (const [x, z, f] of [[-0.3, 0.45, true], [0.3, 0.45, true], [-0.3, -0.5, false], [0.3, -0.5, false]] as const) leg(x, -0.3, z, Math.sign(x), f, 0.9, 0.17, c, belly);
      tailChain(3, 0.4, 0.14, c, 0.1, -0.7, fish ? 0x6affff : 0x8a5aff);
      if (!fish) { const t2 = tail[0].clone(); t2.rotation.y = 0.5; torso.add(t2); }   // two tails
      height = 1.7;
      break;
    }
    case 'toad': {
      torso.position.y = 1.2;
      part(torso, GEO.sphere, 0x5a8a3a, 0, 0, 0, 1.5, 1.1, 1.4);
      part(torso, GEO.sphere, 0xd8d08a, 0, -0.35, 0.35, 1.2, 0.8, 1.1, false);
      for (let i = 0; i < 10; i++) { const a = i * 2.4; part(torso, GEO.sphereLo, 0x3a6a2a, Math.cos(a) * 1.1, 0.6 + Math.sin(i) * 0.2, Math.sin(a) * 0.9 - 0.2, 0.22, 0.15, 0.22, false); }
      head.position.set(0, 0.35, 1.0); torso.add(head);
      jaw = new THREE.Object3D(); jaw.position.set(0, -0.3, 0); head.add(jaw);
      part(jaw, GEO.sphere, 0xd8d08a, 0, 0, 0.3, 1.1, 0.25, 0.6);
      part(jaw, GEO.sphere, 0xe0507a, 0, 0.05, 0.4, 0.8, 0.1, 0.4, false);
      for (const s of [-1, 1]) {
        part(head, GEO.sphere, 0x5a8a3a, s * 0.65, 0.45, -0.1, 0.38);
        head.add(mesh(GEO.sphereLo, glow(0xffd84a, 4), s * 0.68, 0.55, 0.2, 0.18, 0.2, 0.1));
      }
      for (const [x, z, f, L] of [[-0.9, 0.7, true, 1.0], [0.9, 0.7, true, 1.0], [-1.1, -0.6, false, 1.4], [1.1, -0.6, false, 1.4]] as const) leg(x, -0.5, z, Math.sign(x), f, L, 0.35, 0x4a7a32, 0x4a7a32);
      height = 2.4;
      break;
    }
    case 'salamander': {
      torso.position.y = 0.65;
      part(torso, GEO.capsule, 0x3a2a2a, 0, 0, 0, 0.6, 0.45, 1.6).rotation.x = Math.PI / 2;
      for (let i = 0; i < 6; i++) part(torso, GEO.sphereLo, glow(0xff5a1a, 3), 0, 0.28, 0.65 - i * 0.25, 0.14, 0.1, 0.12, false);
      head.position.set(0, 0.15, 0.95); torso.add(head);
      part(head, GEO.sphere, 0x3a2a2a, 0, 0, 0.25, 0.42, 0.25, 0.55);
      jaw = new THREE.Object3D(); jaw.position.set(0, -0.1, 0.1); head.add(jaw);
      part(jaw, GEO.sphere, 0x5a3a2a, 0, -0.05, 0.25, 0.35, 0.12, 0.45);
      for (const s of [-1, 1]) part(head, GEO.cone, 0xff8a2a, s * 0.3, 0.2, -0.1, 0.08, 0.5, 0.08).rotation.x = -1.2;
      eyes(2, 0xffe06a, 0.07, 0.15, 0.45, 0.22);
      for (const [x, z, f] of [[-0.5, 0.45, true], [0.5, 0.45, true], [-0.5, -0.5, false], [0.5, -0.5, false]] as const) leg(x, 0, z, Math.sign(x), f, 0.6, 0.16, 0x3a2a2a, 0x2a1a1a);
      legs.forEach(l => { l.hip.rotation.z = l.side * 0.9; });
      tailChain(4, 0.45, 0.22, 0x3a2a2a, 0, -0.85, 0xff5a1a);
      height = 1.1;
      break;
    }
    case 'ape': {
      torso.position.y = 1.4;
      part(torso, GEO.sphere, 0x9a6a3a, 0, 0, 0, 0.7, 0.75, 0.6);
      part(torso, GEO.sphere, 0xe8c8a0, 0, -0.05, 0.25, 0.45, 0.55, 0.4, false);
      part(torso, GEO.box, 0xe0303a, 0, 0.4, -0.1, 0.9, 0.18, 0.7, false);   // a stolen red scarf
      head.position.set(0, 0.8, 0.1); torso.add(head);
      part(head, GEO.sphere, 0x9a6a3a, 0, 0.15, 0, 0.45);
      part(head, GEO.sphere, 0xe8c8a0, 0, 0.05, 0.3, 0.3, 0.25, 0.2, false);
      for (const s of [-1, 1]) part(head, GEO.sphere, 0xe8c8a0, s * 0.45, 0.2, 0, 0.15, 0.18, 0.08);
      part(head, GEO.cyl, PAL.gold, 0, 0.55, 0, 0.25, 0.25, 0.25);           // a stolen crown
      eyes(2, 0xffd84a, 0.07, 0.2, 0.36, 0.13);
      for (const [x, z, f, L] of [[-0.6, 0.15, true, 1.4], [0.6, 0.15, true, 1.4], [-0.35, -0.2, false, 0.9], [0.35, -0.2, false, 0.9]] as const) leg(x, f ? 0.4 : -0.5, z, Math.sign(x), f, L, 0.2, 0x9a6a3a, 0x5a3a1a);
      tailChain(4, 0.35, 0.08, 0x9a6a3a, -0.4, -0.5);
      height = 2.2;
      break;
    }
    case 'tortoise': {
      torso.position.y = 1.1;
      shell = new THREE.Object3D(); torso.add(shell);
      part(shell, GEO.sphere, 0x5a6a7a, 0, 0.3, 0, 1.9, 1.3, 2.1);
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; part(shell, GEO.cone, 0xa0b0c0, Math.cos(a) * 1.1, 1.2, Math.sin(a) * 1.2, 0.3, 0.7, 0.3); }
      part(shell, GEO.cone, 0xc0d0e0, 0, 1.75, 0, 0.4, 0.9, 0.4);
      part(torso, GEO.cyl, 0x8a9a7a, 0, -0.35, 0, 1.8, 0.3, 2.0, false);
      head.position.set(0, 0, 1.9); torso.add(head);
      part(head, GEO.sphere, 0x6a8a5a, 0, 0, 0.2, 0.5, 0.45, 0.6);
      part(head, GEO.cone, 0xd0c0a0, 0, 0.1, 0.75, 0.15, 0.3, 0.15).rotation.x = Math.PI / 2;
      eyes(2, 0xff8a2a, 0.07, 0.15, 0.55, 0.25);
      for (const [x, z, f] of [[-1.3, 1.1, true], [1.3, 1.1, true], [-1.3, -1.1, false], [1.3, -1.1, false]] as const) leg(x, -0.3, z, Math.sign(x), f, 0.85, 0.42, 0x6a8a5a, 0x4a5a3a);
      tailChain(1, 0.4, 0.2, 0x6a8a5a, -0.2, -2.0);
      height = 3.2;
      break;
    }
  }
  const b: Beast = {
    isBeast: true, kind, root, body, torso, head, jaw, legs, tail, claws, shell, meshes, mats: meshes.map(m => m.material as THREE.Material),
    flashed: false, height: height * scale * 1.3, phase: Math.random() * 6, cur: { lunge: 0, jaw: 0, headUp: 0, crouch: 0, hide: 0, spin: 0, air: 0 },
  };
  return b;
}

const white = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.05, 1, 0.95) });

// Action names a beast understands: bite, charge, scrape, howl, breathe, snip, tongue, leap, shell, spin, steal
export function animateBeast(b: Beast, a: Anim, dt: number, time: number) {
  const sp = Math.min(1.5, a.speed), k = Math.min(1, Math.max(0, a.actT));
  b.phase += dt * (4 + sp * 9);
  const s = Math.sin(b.phase), c = Math.cos(b.phase);
  const goal = { lunge: 0, jaw: 0, headUp: 0, crouch: 0, hide: 0, spin: 0, air: 0 };
  switch (a.action) {
    case 'bite': goal.lunge = Math.sin(k * Math.PI) * 0.7; goal.jaw = k < 0.5 ? k * 2 : 2 - k * 2; break;
    case 'charge': goal.lunge = 0.2; goal.headUp = -0.4; break;
    case 'scrape': goal.headUp = -0.5; goal.crouch = 0.15; break;
    case 'howl': goal.headUp = 1.0; goal.jaw = 0.8; break;
    case 'breathe': goal.jaw = 1; goal.lunge = 0.2; goal.headUp = -0.1; break;
    case 'snip': goal.lunge = Math.sin(k * Math.PI) * 0.4; break;
    case 'tongue': goal.jaw = 1; goal.lunge = 0.3; break;
    case 'leap': goal.air = Math.sin(k * Math.PI) * 3; goal.crouch = k < 0.2 ? 0.3 : 0; break;
    case 'shell': goal.hide = 1; break;
    case 'spin': goal.hide = 1; goal.spin = k * Math.PI * 8; break;
    case 'steal': goal.lunge = Math.sin(k * Math.PI) * 0.6; break;
  }
  if (a.ko) goal.hide = 0;
  const rate = 1 - Math.exp(-dt * 14);
  for (const key in goal) b.cur[key] += ((goal as any)[key] - b.cur[key]) * (key === 'spin' ? 1 : rate);
  const C = b.cur;

  // legs: diagonal pairs move together; crabs scuttle sideways
  const walk = sp > 0.05 ? 1 : 0;
  b.legs.forEach((l, i) => {
    const ph = (l.front ? 0 : Math.PI) + (l.side > 0 ? 0 : Math.PI);
    const sw = Math.sin(b.phase + ph) * 0.7 * Math.min(1, sp) * walk;
    if (b.kind === 'crab') { l.knee.rotation.z = -l.side * (0.9 + sw * 0.5); l.hip.rotation.x = sw * 0.3; }
    else { l.hip.rotation.x = -sw; l.knee.rotation.x = Math.max(0, Math.cos(b.phase + ph)) * 0.8 * Math.min(1, sp) * walk; }
    l.hip.visible = C.hide < 0.5;
    void i;
  });
  b.torso.position.y = (b.torso.userData.y0 ??= b.torso.position.y) - C.crouch + Math.abs(c) * 0.08 * Math.min(1, sp) + C.air - C.hide * 0.5;
  b.torso.rotation.x = Math.sin(b.phase * 2) * 0.03 * sp - C.headUp * 0.15;
  b.torso.rotation.y = C.spin;
  b.head.position.z = (b.head.userData.z0 ??= b.head.position.z) + C.lunge;
  b.head.rotation.x = -C.headUp * 0.8 + Math.sin(time * 1.7 + b.phase) * 0.04;
  b.head.visible = C.hide < 0.5;
  if (b.jaw) b.jaw.rotation.x = C.jaw * 0.6;
  b.tail.forEach((t, i) => { t.rotation.y = Math.sin(time * 4 + i * 0.8) * 0.25 * (1 + sp); t.rotation.x = 0.15; });
  b.claws.forEach((cl, i) => { cl.rotation.y = (i ? -1 : 1) * (0.3 + Math.sin(time * 3 + i) * 0.1) - (a.action === 'snip' ? Math.sin(k * Math.PI) * 0.6 * (i ? -1 : 1) : 0); });
  // knocked out: on its back
  b.body.rotation.z += ((a.ko ? Math.PI * 0.95 : 0) - b.body.rotation.z) * (1 - Math.exp(-dt * 6));
  b.body.position.y = a.ko ? 0.8 : 0;
  b.body.position.y -= a.swim * b.height * 0.9;
  if (a.hurt > 0) b.body.position.x = Math.sin(time * 60) * 0.05;
  const fl = a.hurt > 0.12;
  if (fl !== b.flashed) { b.flashed = fl; b.meshes.forEach((m, i) => (m.material = fl ? white : b.mats[i])); }
}
