// Procedural characters. One function, createCharacter(look), builds anyone in the game from
// spheres and capsules: a real joint hierarchy (hips -> torso -> head, shoulder -> elbow -> hand,
// thigh -> knee -> foot) that is posed every frame by code (sine waves and easing, no animation files).
import * as THREE from 'three';
import { GEO, mat, outline, mesh, flat, glow } from './gfx';
import { PAL } from './palette';

export type HairStyle = 'spiky' | 'messy' | 'bald' | 'long' | 'bun' | 'mohawk' | 'slick' | 'fins' | 'wild';
export type HatStyle = 'none' | 'tricorn' | 'bandana' | 'bicorne' | 'top' | 'hood' | 'cap' | 'crown' | 'goggles' | 'helm';
export type Weapon = 'none' | 'cutlass' | 'musket' | 'pistols' | 'anchor' | 'cannon' | 'staff' | 'bell' | 'bomb' | 'blade' | 'fan';
export type Extra = 'sash' | 'cape' | 'beard' | 'scarf' | 'coat' | 'belly' | 'gills' | 'tail' | 'epaulets' | 'shawl' | 'eyepatch' | 'skirt';

// everyone is drawn a bit bigger than the world, arcade style
export const CHAR_SCALE = 1.3;

export interface Look {
  skin: number; shirt: number; pants: number; shoes: number;
  hair: number; hairStyle: HairStyle;
  hat?: HatStyle; hatColor?: number;
  height?: number; width?: number;
  brows?: number; browTilt?: number;      // positive = angry
  extras?: Extra[]; extraColor?: number;
  weapon?: Weapon; weaponColor?: number;
  scale?: number;
  iris?: number;
  eyeGlow?: number;                       // glowing eyes (bosses, the drowned)
}

export interface Pose {
  bob: number; crouch: number; lean: number; twist: number; tilt: number; headX: number; headY: number;
  lSw: number; lOut: number; lTw: number; lEl: number;
  rSw: number; rOut: number; rTw: number; rEl: number;
  lLeg: number; lKnee: number; rLeg: number; rKnee: number;
  spin: number; air: number;
}
const ZERO: Pose = {
  bob: 0, crouch: 0, lean: 0, twist: 0, tilt: 0, headX: 0, headY: 0,
  lSw: 0, lOut: 0.12, lTw: 0, lEl: 0.25, rSw: 0, rOut: 0.12, rTw: 0, rEl: 0.25,
  lLeg: 0, lKnee: 0, rLeg: 0, rKnee: 0, spin: 0, air: 0,
};
const KEYS = Object.keys(ZERO) as (keyof Pose)[];

export interface Rig {
  root: THREE.Group; body: THREE.Group; hips: THREE.Object3D; torso: THREE.Object3D; head: THREE.Object3D;
  shL: THREE.Object3D; elL: THREE.Object3D; handL: THREE.Object3D;
  shR: THREE.Object3D; elR: THREE.Object3D; handR: THREE.Object3D;
  thL: THREE.Object3D; knL: THREE.Object3D; thR: THREE.Object3D; knR: THREE.Object3D;
  weapon: THREE.Object3D | null;
  legLen: number; height: number;
  cur: Pose; phase: number;
  meshes: THREE.Mesh[]; mats: THREE.Material[]; flashed: boolean;
}

// what the code driving a character tells the animator each frame
export interface Anim {
  speed: number;            // 0..1 of run speed
  action: string | null;    // name of the action pose
  actT: number;             // 0..1 progress of the action
  hurt: number;             // seconds left of the hurt flinch
  ko: boolean;
  swim: number;             // 0..1 sunk into water/ground (diving)
  carry?: boolean;
  sneak?: boolean;          // crouched, hiding
}

const white = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.05, 1.0, 0.95) });

function part(parent: THREE.Object3D, geo: THREE.BufferGeometry, color: number, x: number, y: number, z: number,
  sx: number, sy: number, sz: number, ol = true, list?: THREE.Mesh[]) {
  const m = mesh(geo, mat(color, { rough: 0.75 }), x, y, z, sx, sy, sz);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  if (ol) outline(m, 0.028);
  list?.push(m);
  return m;
}

export function createCharacter(L: Look): Rig {
  const h = L.height ?? 1, w = L.width ?? 1, S = (L.scale ?? 1) * CHAR_SCALE;
  const ex = new Set(L.extras ?? []);
  const meshes: THREE.Mesh[] = [];
  const P = (parent: THREE.Object3D, geo: THREE.BufferGeometry, c: number, x: number, y: number, z: number, sx: number, sy = sx, sz = sx, ol = true) =>
    part(parent, geo, c, x, y, z, sx, sy, sz, ol, meshes);

  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  body.scale.setScalar(S);

  const legLen = 0.72 * h;
  const torsoLen = 0.82 * h;
  const tw = 0.56 * w * (ex.has('belly') ? 1.25 : 1);

  const hips = new THREE.Object3D(); hips.position.y = legLen; body.add(hips);
  P(hips, GEO.sphere, L.pants, 0, 0.02, 0, tw * 0.5, 0.2, 0.26);
  P(hips, GEO.cyl, 0x3a2414, 0, 0.12, 0, tw * 0.52, 0.09, 0.28, false);
  P(hips, GEO.box, PAL.gold, 0, 0.12, 0.27, 0.12, 0.09, 0.04, false);

  const torso = new THREE.Object3D(); torso.position.y = 0.04; hips.add(torso);
  P(torso, GEO.capsule, L.shirt, 0, torsoLen * 0.48, 0, tw, torsoLen * 0.48, ex.has('belly') ? 0.62 : 0.42);
  if (ex.has('sash')) P(torso, GEO.cyl, L.extraColor ?? PAL.roofRed, 0, 0.16, 0, tw * 0.52, 0.12, 0.23, false);
  if (ex.has('coat')) {
    P(torso, GEO.box, L.extraColor ?? L.shirt, 0, torsoLen * 0.25, -0.16, tw * 1.05, torsoLen * 0.75, 0.12);
  }
  if (ex.has('cape')) P(torso, GEO.box, L.extraColor ?? PAL.roofRed, 0, torsoLen * 0.35, -0.26, tw * 1.15, torsoLen * 1.05, 0.06);
  if (ex.has('shawl')) P(torso, GEO.sphere, L.extraColor ?? PAL.velvet, 0, torsoLen * 0.82, 0, tw * 0.62, 0.16, 0.3);
  if (ex.has('scarf')) P(torso, GEO.torus, L.extraColor ?? PAL.roofRed, 0, torsoLen * 0.9, 0, 0.2, 0.2, 0.2, false).rotation.x = Math.PI / 2;
  if (ex.has('skirt')) P(hips, GEO.cone, L.extraColor ?? L.pants, 0, -0.2, 0, tw * 0.62, 0.7, 0.42);
  if (ex.has('tail')) P(hips, GEO.cone, L.skin, 0, -0.05, -0.3, 0.12, 0.5, 0.12).rotation.x = -2.2;
  if (ex.has('epaulets')) {
    P(torso, GEO.sphere, PAL.gold, tw * 0.5, torsoLen * 0.88, 0, 0.16, 0.06, 0.14, false);
    P(torso, GEO.sphere, PAL.gold, -tw * 0.5, torsoLen * 0.88, 0, 0.16, 0.06, 0.14, false);
  }

  // head: big, about a third of the height
  const head = new THREE.Object3D(); head.position.y = torsoLen * 0.94; torso.add(head);
  const hr = 0.42;
  P(head, GEO.sphere, L.skin, 0, hr * 0.92, 0, hr, hr * 0.95, hr * 0.92);
  // face: only eyes and brows
  const eyeMat = L.eyeGlow ? glow(L.eyeGlow, 6) : flat(PAL.eye);
  for (const s of [-1, 1]) {
    if (L.eyeGlow) head.add(mesh(GEO.sphereLo, eyeMat, s * 0.15, hr * 0.98, hr * 0.84, 0.08, 0.11, 0.04));
    else {
      head.add(mesh(GEO.sphereLo, flat(0xd8d8d8), s * 0.155, hr * 0.97, hr * 0.8, 0.1, 0.13, 0.05));
      head.add(mesh(GEO.sphereLo, flat(L.iris ?? 0x2a1a12), s * 0.15, hr * 0.95, hr * 0.84, 0.065, 0.1, 0.04));
      head.add(mesh(GEO.sphereLo, flat(0xe0e0e0), s * 0.13, hr * 1.02, hr * 0.875, 0.022, 0.026, 0.012));
    }
    if (!ex.has('eyepatch') || s > 0) {
      const b = mesh(GEO.box, flat(L.brows ?? PAL.black), s * 0.15, hr * 1.25, hr * 0.8, 0.16, 0.04, 0.04);
      b.rotation.z = -s * (L.browTilt ?? 0.25);
      head.add(b);
    }
    if (ex.has('eyepatch') && s < 0) {
      head.add(mesh(GEO.box, flat(PAL.black), s * 0.14, hr * 1.0, hr * 0.86, 0.15, 0.16, 0.04));
      const band = mesh(GEO.torus, flat(PAL.black), 0, hr * 1.05, 0, hr * 0.95, hr * 0.95, hr * 0.95);
      band.rotation.x = Math.PI / 2 - 0.25; head.add(band);
    }
  }
  if (ex.has('beard')) P(head, GEO.sphere, L.hair, 0, hr * 0.42, hr * 0.42, hr * 0.7, hr * 0.55, hr * 0.5);
  if (ex.has('gills')) for (const s of [-1, 1]) for (let i = 0; i < 3; i++)
    head.add(mesh(GEO.box, flat(0x1d7a6a), s * hr * 0.9, hr * (0.6 + i * 0.13), -0.02, 0.02, 0.04, 0.2));

  hair(head, L, hr, P);
  hat(head, L, hr, P);

  // arms: shoulder -> elbow -> hand, hands are big
  const armLen = 0.36 * h;
  const mkArm = (s: number) => {
    const sh = new THREE.Object3D(); sh.position.set(s * (tw * 0.5 + 0.08), torsoLen * 0.78, 0); torso.add(sh);
    P(sh, GEO.capsule, ex.has('coat') ? (L.extraColor ?? L.shirt) : L.shirt, 0, -armLen * 0.5, 0, 0.24, armLen * 0.5, 0.24);
    const el = new THREE.Object3D(); el.position.y = -armLen; sh.add(el);
    P(el, GEO.capsule, L.skin, 0, -armLen * 0.45, 0, 0.2, armLen * 0.45, 0.2);
    const hand = new THREE.Object3D(); hand.position.y = -armLen * 0.95; el.add(hand);
    P(hand, GEO.sphere, L.skin, 0, -0.07, 0, 0.16, 0.18, 0.15);
    P(hand, GEO.capsule, L.skin, s * -0.1, -0.02, 0.09, 0.08, 0.07, 0.08, false).rotation.z = s * 0.6;
    return { sh, el, hand };
  };
  const A = mkArm(1), B = mkArm(-1);   // A = left (+x), B = right (-x)

  // legs: thigh -> knee -> foot, feet are big
  const seg = legLen * 0.5;
  const mkLeg = (s: number) => {
    const th = new THREE.Object3D(); th.position.set(s * tw * 0.22, 0, 0); hips.add(th);
    P(th, GEO.capsule, L.pants, 0, -seg * 0.5, 0, 0.27, seg * 0.55, 0.27);
    const kn = new THREE.Object3D(); kn.position.y = -seg; th.add(kn);
    P(kn, GEO.capsule, L.pants, 0, -seg * 0.45, 0, 0.23, seg * 0.5, 0.23);
    P(kn, GEO.sphere, L.shoes, 0, -seg * 0.92, 0.07, 0.17, 0.12, 0.27);
    P(kn, GEO.cyl, L.shoes, 0, -seg * 0.72, 0, 0.15, 0.3, 0.15, false);
    P(kn, GEO.cyl, 0x4a3020, 0, -seg * 0.56, 0, 0.165, 0.06, 0.165, false);
    return { th, kn };
  };
  const LL = mkLeg(1), RL = mkLeg(-1);

  const weapon = makeWeapon(L, B.hand, A.hand, P);

  const rig: Rig = {
    root, body, hips, torso, head, shL: A.sh, elL: A.el, handL: A.hand, shR: B.sh, elR: B.el, handR: B.hand,
    thL: LL.th, knL: LL.kn, thR: RL.th, knR: RL.kn, weapon, legLen, height: (legLen + torsoLen + hr * 2) * S,
    cur: { ...ZERO }, phase: Math.random() * 6, meshes, mats: meshes.map(m => m.material as THREE.Material), flashed: false,
  };
  applyPose(rig, rig.cur);
  return rig;
}

type PFn = (parent: THREE.Object3D, geo: THREE.BufferGeometry, c: number, x: number, y: number, z: number, sx: number, sy?: number, sz?: number, ol?: boolean) => THREE.Mesh;

function hair(head: THREE.Object3D, L: Look, hr: number, P: PFn) {
  const c = L.hair, y = hr * 0.92;
  switch (L.hairStyle) {
    case 'spiky': {
      P(head, GEO.sphere, c, 0, y + 0.08, -0.04, hr * 1.02, hr * 0.8, hr * 1.0);
      const spikes: [number, number, number, number][] = [[0, 0.5, -0.1, 0], [0.22, 0.42, -0.05, -0.6], [-0.22, 0.42, -0.05, 0.6],
        [0.12, 0.38, 0.22, -0.3], [-0.12, 0.38, 0.22, 0.3], [0, 0.3, -0.35, 0]];
      for (const [x, yy, z, rz] of spikes) {
        const s = P(head, GEO.cone, c, x, y + yy, z, 0.13, 0.36, 0.13);
        s.rotation.set(z > 0.1 ? 0.6 : z < -0.2 ? -0.9 : 0, 0, rz);
      }
      break;
    }
    case 'messy':
      P(head, GEO.sphere, c, 0, y + 0.1, -0.04, hr * 1.06, hr * 0.82, hr * 1.04);
      for (let i = 0; i < 5; i++) P(head, GEO.sphere, c, Math.cos(i * 1.3) * 0.25, y + 0.3, Math.sin(i * 1.3) * 0.2 - 0.05, 0.16);
      break;
    case 'wild':
      P(head, GEO.sphere, c, 0, y + 0.12, -0.08, hr * 1.25, hr * 0.95, hr * 1.2);
      for (let i = 0; i < 6; i++) P(head, GEO.sphere, c, Math.cos(i) * 0.4, y + 0.1 + (i % 2) * 0.15, Math.sin(i) * 0.3 - 0.15, 0.2);
      break;
    case 'long':
      P(head, GEO.sphere, c, 0, y + 0.08, -0.04, hr * 1.04, hr * 0.84, hr * 1.02);
      P(head, GEO.capsule, c, 0, y - 0.35, -0.22, hr * 1.6, 0.45, 0.4);
      break;
    case 'bun':
      P(head, GEO.sphere, c, 0, y + 0.08, -0.04, hr * 1.03, hr * 0.82, hr * 1.0);
      P(head, GEO.sphere, c, 0, y + 0.42, -0.18, 0.2);
      break;
    case 'mohawk':
      for (let i = 0; i < 4; i++) P(head, GEO.cone, c, 0, y + 0.42, 0.25 - i * 0.18, 0.08, 0.32, 0.1);
      break;
    case 'slick':
      P(head, GEO.sphere, c, 0, y + 0.1, -0.07, hr * 1.03, hr * 0.78, hr * 1.0);
      break;
    case 'fins':
      P(head, GEO.cone, c, 0, y + 0.5, -0.05, 0.06, 0.4, 0.3).rotation.x = -0.3;
      for (const s of [-1, 1]) {
        const f = P(head, GEO.cone, c, s * hr * 0.95, y + 0.05, -0.05, 0.05, 0.3, 0.2);
        f.rotation.z = -s * 1.2;
      }
      break;
    case 'bald': break;
  }
}

function hat(head: THREE.Object3D, L: Look, hr: number, P: PFn) {
  const c = L.hatColor ?? PAL.black, y = hr * 0.92;
  switch (L.hat ?? 'none') {
    case 'tricorn': {
      const brim = P(head, GEO.cylLo, c, 0, y + 0.3, 0, hr * 1.45, 0.08, hr * 1.45); brim.rotation.y = Math.PI / 6;
      P(head, GEO.sphere, c, 0, y + 0.35, 0, hr * 0.85, hr * 0.55, hr * 0.85);
      break;
    }
    case 'bicorne':
      P(head, GEO.sphere, c, 0, y + 0.42, 0, hr * 1.7, hr * 0.62, hr * 0.5);
      P(head, GEO.sphere, PAL.gold, 0, y + 0.5, hr * 0.25, 0.09);
      break;
    case 'bandana':
      P(head, GEO.sphere, c, 0, y + 0.12, -0.03, hr * 1.04, hr * 0.78, hr * 1.02);
      P(head, GEO.cone, c, 0, y + 0.0, -hr * 1.05, 0.1, 0.3, 0.08).rotation.x = -1.9;
      break;
    case 'top':
      P(head, GEO.cylLo, c, 0, y + 0.32, 0, hr * 1.2, 0.06, hr * 1.2);
      P(head, GEO.cyl, c, 0, y + 0.62, 0, hr * 0.72, 0.6, hr * 0.72);
      P(head, GEO.cyl, PAL.gold, 0, y + 0.4, 0, hr * 0.74, 0.08, hr * 0.74, false);
      break;
    case 'hood':
      P(head, GEO.sphere, c, 0, y + 0.08, -0.08, hr * 1.18, hr * 1.12, hr * 1.12);
      break;
    case 'cap':
      P(head, GEO.cyl, c, 0, y + 0.34, 0, hr * 0.95, 0.25, hr * 0.95);
      P(head, GEO.cylLo, PAL.black, 0, y + 0.24, hr * 0.5, hr * 0.7, 0.05, hr * 0.6);
      break;
    case 'crown':
      for (let i = 0; i < 5; i++) {
        const a = i / 5 * Math.PI * 2;
        P(head, GEO.cone4, PAL.gold, Math.sin(a) * hr * 0.6, y + 0.5, Math.cos(a) * hr * 0.6, 0.1, 0.32, 0.1, false);
      }
      P(head, GEO.cyl, PAL.gold, 0, y + 0.36, 0, hr * 0.72, 0.14, hr * 0.72);
      break;
    case 'goggles':
      P(head, GEO.torus, PAL.black, 0, y + 0.2, 0, hr * 0.98, hr * 0.98, hr * 0.98, false).rotation.x = Math.PI / 2 - 0.15;
      for (const s of [-1, 1]) P(head, GEO.cyl, 0xffc06a, s * 0.15, y + 0.32, hr * 0.78, 0.12, 0.08, 0.12).rotation.x = 1.2;
      break;
    case 'helm':
      P(head, GEO.sphere, c, 0, y + 0.15, 0, hr * 1.08, hr * 0.85, hr * 1.06);
      P(head, GEO.cone, c, 0, y + 0.6, 0, 0.08, 0.3, 0.08);
      break;
  }
}

function makeWeapon(L: Look, hand: THREE.Object3D, handL: THREE.Object3D, P: PFn): THREE.Object3D | null {
  const wpn = L.weapon ?? 'none';
  if (wpn === 'none' || wpn === 'blade') return null;
  const g = new THREE.Group(); hand.add(g);
  const c = L.weaponColor ?? PAL.iron;
  switch (wpn) {
    case 'cutlass':
      P(g, GEO.box, 0xdde6f0, 0, -0.55, 0.12, 0.08, 0.8, 0.14);
      P(g, GEO.torus, PAL.gold, 0, -0.12, 0.05, 0.12, 0.12, 0.12, false);
      g.rotation.x = -1.2;
      break;
    case 'musket':
      P(g, GEO.cyl, PAL.woodDark, 0, -0.1, 0.4, 0.07, 1.5, 0.07).rotation.x = Math.PI / 2;
      P(g, GEO.box, PAL.wood, 0, -0.1, -0.25, 0.12, 0.2, 0.35);
      break;
    case 'pistols': {
      const p1 = P(g, GEO.box, c, 0, -0.08, 0.2, 0.08, 0.1, 0.4); p1.rotation.x = 0;
      const g2 = new THREE.Group(); handL.add(g2);
      P(g2, GEO.box, c, 0, -0.08, 0.2, 0.08, 0.1, 0.4);
      break;
    }
    case 'anchor':
      P(g, GEO.cyl, c, 0, -0.7, 0, 0.09, 1.4, 0.09);
      P(g, GEO.torus, c, 0, -1.4, 0, 0.42, 0.42, 0.42).rotation.y = Math.PI / 2;
      P(g, GEO.box, c, 0, -0.25, 0, 0.6, 0.1, 0.1);
      g.rotation.x = -0.4;
      break;
    case 'cannon':
      P(g, GEO.cyl, c, 0, -0.1, 0.35, 0.18, 0.9, 0.18).rotation.x = Math.PI / 2;
      P(g, GEO.torus, PAL.gold, 0, -0.1, 0.78, 0.18, 0.18, 0.18, false);
      break;
    case 'staff':
      P(g, GEO.cyl, PAL.woodDark, 0, -0.2, 0, 0.06, 2.2, 0.06);
      P(g, GEO.sphere, L.weaponColor ?? PAL.magic, 0, 0.95, 0, 0.18);
      break;
    case 'bell':
      P(g, GEO.cone, L.weaponColor ?? PAL.goldDark, 0, -0.9, 0, 0.75, 1.1, 0.75);
      P(g, GEO.cyl, PAL.woodDark, 0, -0.2, 0, 0.06, 0.6, 0.06);
      break;
    case 'bomb':
      P(g, GEO.sphere, PAL.black, 0, -0.2, 0.1, 0.26);
      break;
    case 'fan':
      P(g, GEO.cylLo, L.weaponColor ?? PAL.gold, 0, -0.1, 0.35, 0.45, 0.03, 0.45).rotation.z = Math.PI / 2;
      break;
  }
  return g;
}

// ---------- posing ----------

function applyPose(r: Rig, p: Pose) {
  r.hips.position.y = r.legLen + p.bob - p.crouch + p.air;
  r.hips.rotation.y = p.spin;
  r.torso.rotation.set(p.lean, p.twist, p.tilt);
  r.head.rotation.set(p.headX, p.headY, 0);
  r.shL.rotation.set(-p.lSw, p.lTw, p.lOut);
  r.elL.rotation.x = -p.lEl;
  r.shR.rotation.set(-p.rSw, -p.rTw, -p.rOut);
  r.elR.rotation.x = -p.rEl;
  r.thL.rotation.x = -p.lLeg; r.knL.rotation.x = p.lKnee;
  r.thR.rotation.x = -p.rLeg; r.knR.rotation.x = p.rKnee;
}

const ease = (t: number) => t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
const back = (t: number) => { const c = 1.7; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
// windup in [0,a], strike in [a,b], recover in [b,1]; returns -1..0 during windup, 0..1 strike, then back to 0
function phase3(t: number, a: number, b: number) {
  if (t < a) return -ease(t / a);
  if (t < b) return -1 + 2 * back((t - a) / (b - a));
  return 1 - ease((t - b) / (1 - b));
}

// Action poses. k is 0..1 progress. They write on top of the walk/idle pose.
const ACTIONS: Record<string, (p: Pose, k: number) => void> = {
  // horizontal sweep with the right hand
  slash(p, k) {
    const s = phase3(k, 0.3, 0.55);
    p.rSw = 1.4; p.rOut = 0.3; p.rEl = 0.2;
    p.twist = s * 1.1; p.rTw = s * 0.9; p.lean = 0.15; p.lSw = -0.3; p.lOut = 0.6;
  },
  slash2(p, k) {
    const s = phase3(k, 0.3, 0.55);
    p.rSw = 1.6; p.rOut = 0.2; p.rEl = 0.1; p.twist = -s * 1.1; p.rTw = -s * 0.9; p.lean = 0.2; p.lOut = 0.5;
  },
  overhead(p, k) {
    const s = phase3(k, 0.35, 0.55);
    p.rSw = 1.2 - s * 1.6; p.lSw = 1.2 - s * 1.6; p.rEl = 0.3; p.lEl = 0.3; p.lean = s * 0.5; p.crouch = Math.max(0, s) * 0.25;
  },
  // Kai's hand-blade: left hand grips the right wrist, right hand flat and straight, then a sweep
  blade(p, k) {
    const s = phase3(k, 0.4, 0.6);
    p.rSw = 1.5; p.rEl = 0.05; p.rOut = 0.1;
    p.lSw = 1.25; p.lEl = 1.0; p.lTw = -0.4; p.lOut = -0.45;
    p.twist = s * 1.0; p.lean = 0.1 + Math.max(0, s) * 0.2; p.headY = -s * 0.3;
    p.rLeg = 0.3; p.lLeg = -0.3; p.lKnee = 0.3; p.crouch = 0.08;
  },
  // big two-sided cross cut for the ultimate
  dismantle(p, k) {
    const s = Math.sin(k * Math.PI * 5);
    p.rSw = 1.5 + s * 0.3; p.rEl = 0.05; p.lSw = 1.25; p.lEl = 1.0; p.lOut = -0.45; p.lTw = -0.4;
    p.twist = s * 1.1; p.crouch = 0.15; p.lean = 0.25; p.rLeg = 0.35; p.lLeg = -0.35; p.lKnee = 0.4; p.rKnee = 0.2;
  },
  // touching cut: a quick jab with the flat hand
  touch(p, k) {
    const s = phase3(k, 0.25, 0.45);
    p.rSw = 1.3 + s * 0.3; p.rEl = 0.4 - s * 0.4; p.lean = 0.1 + s * 0.2; p.twist = -s * 0.4;
    p.lSw = 0.4; p.lEl = 1.3; p.rLeg = 0.2; p.lLeg = -0.2;
  },
  punch(p, k) {
    const s = phase3(k, 0.2, 0.4);
    p.rSw = 1.4; p.rEl = 1.2 - Math.max(0, s) * 1.2; p.twist = -s * 0.6; p.lSw = 0.6; p.lEl = 1.6; p.lean = 0.15 + s * 0.1;
  },
  punch2(p, k) {
    const s = phase3(k, 0.2, 0.4);
    p.lSw = 1.4; p.lEl = 1.2 - Math.max(0, s) * 1.2; p.twist = s * 0.6; p.rSw = 0.6; p.rEl = 1.6; p.lean = 0.15 + s * 0.1;
  },
  kick(p, k) {
    const s = phase3(k, 0.25, 0.5);
    p.rLeg = 0.3 + Math.max(0, s) * 1.3; p.rKnee = 0.8 - Math.max(0, s) * 0.8; p.lean = -0.2; p.lOut = 0.8; p.rOut = 0.8;
  },
  shoot(p, k) {
    p.rSw = 1.5; p.rEl = 0; p.headY = 0; p.lean = 0.05;
    p.rSw += k < 0.2 ? 0 : Math.max(0, 0.5 - (k - 0.2) * 2) * 0.8;  // recoil kick
  },
  shoot2(p, k) {
    const a = Math.sin(k * Math.PI * 4);
    p.rSw = 1.5 + Math.max(0, a) * 0.4; p.lSw = 1.5 + Math.max(0, -a) * 0.4; p.rEl = 0; p.lEl = 0; p.lOut = -0.1; p.rOut = -0.1;
  },
  aim(p) { p.rSw = 1.5; p.lSw = 1.45; p.lEl = 0.4; p.lOut = -0.4; p.rEl = 0.1; p.lean = 0.1; },
  heavy(p, k) {   // two-handed cannon
    p.rSw = 1.4; p.lSw = 1.3; p.lEl = 0.5; p.lOut = -0.5; p.rEl = 0.1;
    p.lean = k < 0.3 ? 0.1 : -0.25 * Math.max(0, 1 - (k - 0.3) * 2); p.crouch = 0.1;
  },
  throw(p, k) {
    const s = phase3(k, 0.4, 0.6);
    p.rSw = -s * 2.2 + 0.4; p.rEl = 0.6; p.lean = s * 0.35; p.lSw = 0.8; p.twist = -s * 0.4; p.lLeg = 0.3; p.rLeg = -0.3;
  },
  cast(p, k) {
    const s = phase3(k, 0.45, 0.6);
    p.rSw = 1.0 + s * 0.8; p.lSw = 1.0 + s * 0.8; p.rOut = 0.5 - s * 0.3; p.lOut = 0.5 - s * 0.3; p.rEl = 0.3; p.lEl = 0.3;
    p.lean = s * 0.2; p.headX = -0.2;
  },
  raise(p, k) {    // both arms up (heal, summon)
    const s = Math.sin(Math.min(1, k * 1.5) * Math.PI / 2);
    p.rSw = 2.6 * s; p.lSw = 2.6 * s; p.rOut = 0.4; p.lOut = 0.4; p.rEl = 0.1; p.lEl = 0.1; p.headX = -0.4 * s; p.lean = -0.15;
  },
  slam(p, k) {
    const up = k < 0.45, t = up ? k / 0.45 : (k - 0.45) / 0.55;
    if (up) { p.air = Math.sin(t * Math.PI / 2) * 1.4; p.rSw = 2.8 * t; p.lSw = 2.8 * t; p.lean = -0.2; p.lKnee = 1; p.rKnee = 1; p.lLeg = 0.6; p.rLeg = 0.6; }
    else { p.air = Math.max(0, 1.4 * (1 - t * 4)); p.rSw = 0.9; p.lSw = 0.9; p.crouch = 0.35 * (1 - t); p.lean = 0.5 * (1 - t); p.lKnee = 1 - t; p.rKnee = 1 - t; }
  },
  spin(p, k) {
    p.spin = ease(k) * Math.PI * 2; p.rSw = 1.4; p.rOut = 1.2; p.lOut = 1.2; p.lSw = 0.5; p.crouch = 0.1;
  },
  ring(p, k) {   // the Bellman swings his bell down
    const s = phase3(k, 0.4, 0.6);
    p.rSw = 2.0 - s * 1.5; p.lSw = 2.0 - s * 1.5; p.lean = Math.max(0, s) * 0.5; p.crouch = Math.max(0, s) * 0.2;
  },
  dash(p) { p.lean = 0.6; p.rSw = -0.8; p.lSw = -0.8; p.rLeg = 0.8; p.lLeg = -0.6; p.rKnee = 0.4; p.lKnee = 0.9; },
  jump(p, k) { p.air = Math.sin(k * Math.PI) * 1.5; p.lKnee = 1; p.rKnee = 0.6; p.lLeg = 0.6; p.rLeg = 0.2; p.rSw = 2.4; p.lSw = 2.4; },
  cheer(p, k) { p.rSw = 2.8; p.rEl = 0.2 + Math.sin(k * 20) * 0.3; p.lSw = 0.2; p.bob = Math.abs(Math.sin(k * 10)) * 0.15; },
  hook(p, k) {
    const s = phase3(k, 0.3, 0.5);
    p.rSw = 1.6; p.rEl = 0.1; p.twist = -s * 0.5; p.lean = 0.2 - Math.max(0, -s) * 0.3; p.lSw = 0.6;
  },
};

export function hasAction(name: string) { return !!ACTIONS[name]; }

const target: Pose = { ...ZERO };

export function animate(r: Rig, a: Anim, dt: number, time: number) {
  Object.assign(target, ZERO);
  const sp = Math.min(1, a.speed);

  // walk/run cycle: stride and bounce grow with speed
  r.phase += dt * (5 + sp * 8);
  const ph = r.phase, s = Math.sin(ph), c = Math.cos(ph);
  if (sp > 0.05) {
    const st = 0.95 * sp;
    target.lLeg = s * st; target.rLeg = -s * st;
    target.lKnee = Math.max(0, -c) * 1.2 * sp + 0.1; target.rKnee = Math.max(0, c) * 1.2 * sp + 0.1;
    target.lSw = -s * 0.9 * sp; target.rSw = s * 0.9 * sp;
    target.lEl = 0.5 + sp * 0.6; target.rEl = 0.5 + sp * 0.6;
    target.bob = Math.abs(c) * 0.12 * sp;
    target.lean = 0.18 * sp;
    target.twist = s * 0.15 * sp;
  } else {
    // idle: breathing
    const b = Math.sin(time * 2.2 + r.phase);
    target.bob = b * 0.02; target.lOut = 0.14 + b * 0.03; target.rOut = 0.14 + b * 0.03; target.headX = b * 0.03;
  }

  if (a.action && ACTIONS[a.action]) {
    const keep = { lLeg: target.lLeg, rLeg: target.rLeg, lKnee: target.lKnee, rKnee: target.rKnee, bob: target.bob };
    ACTIONS[a.action](target, Math.min(1, Math.max(0, a.actT)));
    // keep the legs running while attacking on the move
    if (sp > 0.2 && !['slam', 'jump', 'kick', 'dash', 'spin'].includes(a.action)) Object.assign(target, keep);
  }

  if (a.hurt > 0) {
    const f = Math.min(1, a.hurt * 4);
    target.lean -= 0.5 * f; target.headX -= 0.4 * f; target.lOut += 0.5 * f; target.rOut += 0.5 * f;
  }
  if (a.ko) {
    Object.assign(target, ZERO);
    target.lSw = 2.6; target.rSw = 2.6; target.lOut = 0.6; target.rOut = 0.6;
  }
  if (a.sneak) { target.crouch += 0.45; target.lean += 0.35; target.lKnee += 0.6; target.rKnee += 0.6; target.lLeg += 0.3; target.rLeg += 0.3; }
  if (a.carry) { target.rSw = 2.6; target.lSw = 2.6; target.rEl = 0.4; target.lEl = 0.4; }

  // smooth toward the target pose; fast so actions feel snappy
  const k = 1 - Math.exp(-dt * (a.action ? 26 : 14));
  for (const key of KEYS) r.cur[key] += (target[key] - r.cur[key]) * k;
  applyPose(r, r.cur);

  // knocked out: lie down
  const koGoal = a.ko ? -Math.PI / 2 : 0;
  r.body.rotation.x += (koGoal - r.body.rotation.x) * (1 - Math.exp(-dt * 8));
  r.body.position.y = a.ko ? 0.35 : 0;
  r.body.position.y -= a.swim * r.height * 0.85;

  // hit flash: everything white for a moment
  const fl = a.hurt > 0.12;
  if (fl !== r.flashed) {
    r.flashed = fl;
    r.meshes.forEach((m, i) => (m.material = fl ? white : r.mats[i]));
  }
}

// Death: the body burns away in noisy patches with a glowing edge. Returns the progress uniform (0..1).
export function dissolve(r: { meshes: THREE.Mesh[]; mats: THREE.Material[] }) {
  const u = { value: 0 };
  const done = new Map<THREE.Material, THREE.Material>();
  r.meshes.forEach((m, i) => {
    const src = r.mats[i];
    let d = done.get(src);
    if (!d) {
      d = src.clone();
      d.onBeforeCompile = sh => {
        sh.uniforms.uDis = u;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPD;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPD = position;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
          uniform float uDis; varying vec3 vPD;
          float dhash(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`)
          .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          float dn = dhash(floor(vPD * 7.0));
          if (dn < uDis) discard;`)
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (dn < uDis + 0.1) totalEmissiveRadiance += vec3(4.0, 1.4, 0.3);');
      };
      d.customProgramCacheKey = () => 'dissolve1';
      done.set(src, d);
    }
    m.material = d;
    r.mats[i] = d;
    m.children.forEach(c => { if (c.name === 'outline') c.visible = false; });
  });
  return u;
}
