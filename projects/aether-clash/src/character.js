// A fighter's body on screen: a VRM model with animation.
// Animation: a Mixamo clip if the manifest names one for that state (retargeted with the official
// three-vrm loadMixamoAnimation), otherwise a procedural pose on the VRM's humanoid bones.
// States: idle, run, jump, punch, hit, cast, charge, death, plus dash, stun and win (procedural only).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { loadMixamoAnimation } from './mixamo/loadMixamoAnimation.js';

const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'leftUpperArm', 'leftLowerArm', 'rightUpperArm', 'rightLowerArm',
  'leftUpperLeg', 'leftLowerLeg', 'rightUpperLeg', 'rightLowerLeg', 'leftFoot', 'rightFoot', 'leftHand', 'rightHand'];

export async function loadCharacter(url, { tint = null, height = 1.75, clips = {}, base = '', hair = null } = {}) {
  const loader = new GLTFLoader();
  loader.register(p => new VRMLoaderPlugin(p));
  const gltf = await loader.loadAsync(url);
  const vrm = gltf.userData.vrm;
  VRMUtils.removeUnnecessaryVertices(gltf.scene);
  VRMUtils.combineSkeletons?.(gltf.scene);
  VRMUtils.rotateVRM0(vrm);
  const v0 = vrm.meta?.metaVersion === '0';

  vrm.scene.traverse(o => {
    o.frustumCulled = false;
    if (o.isMesh) {
      o.castShadow = true;
      if (tint) for (const m of [].concat(o.material)) {
        if (m.color) m.color.multiply(new THREE.Color(tint));
        if (m.shadeColorFactor) m.shadeColorFactor.multiply(new THREE.Color(tint));
      }
    }
  });

  // scale to the fighter's height
  vrm.scene.updateMatrixWorld(true);
  const head = vrm.humanoid.getNormalizedBoneNode('head');
  const hy = head ? head.getWorldPosition(new THREE.Vector3()).y + 0.12 : 1.6;
  const scale = height / hy;
  vrm.scene.scale.setScalar(scale);

  const root = new THREE.Group();
  root.add(vrm.scene);

  const bone = {};
  for (const b of BONES) bone[b] = vrm.humanoid.getNormalizedBoneNode(b);
  const rest = {};
  for (const b of BONES) if (bone[b]) rest[b] = bone[b].quaternion.clone();
  const hipsY = bone.hips ? bone.hips.position.y : 0.9;

  // Mixamo clips, if given
  const mixer = new THREE.AnimationMixer(vrm.scene);
  const actions = {};
  for (const [state, file] of Object.entries(clips)) {
    if (!file) continue;
    try {
      const clip = await loadMixamoAnimation(base + file, vrm);
      actions[state] = mixer.clipAction(clip);
      if (state === 'punch' || state === 'hit' || state === 'cast' || state === 'death' || state === 'jump') {
        actions[state].setLoop(THREE.LoopOnce); actions[state].clampWhenFinished = true;
      }
    } catch (e) { console.warn('animation not loaded:', file, e); }
  }

  const raw = { head: vrm.humanoid.getRawBoneNode('head'), chest: vrm.humanoid.getRawBoneNode('upperChest') || vrm.humanoid.getRawBoneNode('chest') };
  const longHair = hair && raw.head ? new LongHair(raw, hair, root) : null;
  return new Character({ vrm, root, bone, rest, hipsY, mixer, actions, v0, scale, hair: longHair });
}

const tmpE = new THREE.Euler(), tmpQ = new THREE.Quaternion();

class Character {
  constructor(o) {
    Object.assign(this, o);
    this.state = 'idle'; this.stateT = 0; this.phase = 0; this.current = null;
    this.pose = {};   // smoothed target euler per bone
    this.fallT = 0;
  }

  // f: the fighter (state from the simulation), info: extra flags from the view
  update(f, dt, info) {
    const st = this.pick(f, info);
    if (st !== this.state) { this.state = st; this.stateT = 0; }
    this.stateT += dt;
    const sp = Math.hypot(f.vx, f.vz);
    this.phase += dt * (4 + sp * 1.4);

    // a Mixamo clip for this state?
    const act = this.actions[st] || (st === 'dash' || st === 'stun' ? null : null);
    if (act) {
      if (this.current !== act) {
        act.reset().play();
        if (this.current) this.current.crossFadeTo(act, 0.15, false);
        this.current = act;
      }
      this.mixer.update(dt);
    } else {
      if (this.current) { this.current.fadeOut(0.15); this.current = null; }
      this.mixer.update(dt);
      this.procedural(f, st, dt, sp, info);
    }

    // knocked out: fall on the back
    const down = st === 'death';
    this.fallT = Math.max(0, Math.min(1, this.fallT + (down ? dt * 3 : -dt * 4)));
    this.root.rotation.x = -this.fallT * Math.PI / 2 * 0.92;
    this.root.position.y = this.fallT * 0.25;
    this.vrm.update(dt);
    if (this.hair) { this.root.updateMatrixWorld(true); this.hair.update(dt); }
  }

  pick(f, info) {
    if (f.hp <= 0 || info.ko) return 'death';
    if (info.win) return 'win';
    if (f.hitstun > 0 && f.st.stun > 0) return 'stun';
    if (f.hitstun > 0) return 'hit';
    if (f.cast || f.multi) return 'cast';
    if (f.charging) return 'charge';
    if (f.attack) return 'punch';
    if (f.dash > 0 || f.rush) return 'dash';
    if (!f.grounded) return 'jump';
    if (Math.hypot(f.vx, f.vz) > 1.2) return 'run';
    return 'idle';
  }

  // target rotations (radians) per bone; mirrored for the right side; VRM 0.x flips x and z
  procedural(f, st, dt, sp, info) {
    const t = this.stateT, ph = this.phase, P = {};
    const set = (b, x = 0, y = 0, z = 0) => { P[b] = [x, y, z]; };
    const arms = (ux, uy, uz, lx, ly, lz) => {
      set('leftUpperArm', ux, -uy, -uz); set('rightUpperArm', ux, uy, uz);
      set('leftLowerArm', lx, -ly, -lz); set('rightLowerArm', lx, ly, lz);
    };
    let hipsDy = 0;
    const breathe = Math.sin(ph * 0.5) * 0.03;

    // guard: fists up in front
    arms(0, 0.7, 1.05, 0, 2.0, 0);
    set('spine', 0.08 + breathe, 0, 0); set('chest', 0.05, 0, 0); set('head', -0.05, 0, 0);
    set('leftUpperLeg', -0.15, 0, -0.06); set('rightUpperLeg', 0.1, 0, 0.06);
    set('leftLowerLeg', 0.25, 0, 0); set('rightLowerLeg', 0.2, 0, 0);
    hipsDy = -0.04 + breathe * 0.3;

    if (st === 'run') {
      const s = Math.sin(ph), k = Math.min(1, sp / 7);
      set('leftUpperLeg', -s * 0.8 * k, 0, -0.04); set('rightUpperLeg', s * 0.8 * k, 0, 0.04);
      set('leftLowerLeg', (0.3 + Math.max(0, s) * 1.1) * k + 0.1, 0, 0); set('rightLowerLeg', (0.3 + Math.max(0, -s) * 1.1) * k + 0.1, 0, 0);
      set('spine', 0.18 * k + 0.08, -s * 0.12, 0);
      set('leftUpperArm', 0, -0.7 - s * 0.5, -1.15); set('rightUpperArm', 0, 0.7 - s * 0.5, 1.15);
      hipsDy = -Math.abs(Math.cos(ph)) * 0.05 * k;
    } else if (st === 'jump') {
      set('leftUpperLeg', -0.9, 0, -0.05); set('rightUpperLeg', -0.3, 0, 0.05);
      set('leftLowerLeg', 1.4, 0, 0); set('rightLowerLeg', 0.8, 0, 0);
      arms(0, 0.3, 0.6, 0, 1.6, 0);
    } else if (st === 'punch') {
      const i = f.attack ? f.attack.i : 0, right = i !== 1;
      const ext = Math.min(1, t / 0.08);
      const side = right ? 'right' : 'left', s = right ? 1 : -1;
      P[side + 'UpperArm'] = [0, s * (0.7 + ext * 0.85), s * (1.05 - ext * 0.95)];
      P[side + 'LowerArm'] = [0, s * (2.0 - ext * 1.9), 0];
      set('chest', 0.05, s * 0.45 * ext, 0); set('spine', 0.15, s * 0.2 * ext, 0);
      if (i === 2) { set('leftUpperLeg', -0.5, 0, 0); set('leftLowerLeg', 0.6, 0, 0); }
    } else if (st === 'hit') {
      arms(0, -0.2, 0.7, 0, 0.6, 0);
      set('spine', -0.35, 0, 0.1); set('head', -0.35, 0, 0); set('chest', -0.15, 0, 0);
    } else if (st === 'stun') {
      arms(0, 0, 1.3, 0, 0.2, 0);
      set('head', 0.3, Math.sin(ph * 2) * 0.4, Math.cos(ph * 2) * 0.2); set('spine', 0.2, 0, Math.sin(ph) * 0.1);
      set('leftLowerLeg', 0.5, 0, 0); set('rightLowerLeg', 0.5, 0, 0); hipsDy = -0.1;
    } else if (st === 'cast') {
      arms(0, 1.35, 0.15, 0, 0.15, 0);
      set('spine', 0.12, 0, 0); set('head', 0, 0, 0);
      set('leftUpperLeg', -0.45, 0, -0.1); set('rightUpperLeg', 0.3, 0, 0.1); set('leftLowerLeg', 0.5, 0, 0);
    } else if (st === 'charge') {
      arms(0, 0.25, 0.85, 0, 0.5, 0);
      set('spine', -0.12, 0, 0); set('head', -0.3, 0, 0);
      set('leftUpperLeg', -0.35, 0, -0.25); set('rightUpperLeg', -0.35, 0, 0.25);
      set('leftLowerLeg', 0.7, 0, 0); set('rightLowerLeg', 0.7, 0, 0);
      hipsDy = -0.14 + Math.sin(ph * 3) * 0.01;
    } else if (st === 'dash') {
      arms(0, -0.7, 1.0, 0, 0.3, 0);
      set('spine', 0.55, 0, 0); set('head', -0.3, 0, 0);
      set('leftUpperLeg', -0.6, 0, 0); set('rightUpperLeg', 0.5, 0, 0); set('rightLowerLeg', 0.9, 0, 0);
    } else if (st === 'win') {
      set('rightUpperArm', 0, 0.2, -1.25); set('rightLowerArm', 0, 0.3, 0);
      set('leftUpperArm', 0, -0.4, -1.1); set('leftLowerArm', 0, -1.6, 0);
      set('spine', -0.1, 0, 0); set('head', -0.15, 0, 0);
    } else if (st === 'death') {
      arms(0, 0, 0.3, 0, 0, 0);
      set('head', -0.3, 0.5, 0);
    }

    // smooth toward the target pose and write it to the bones
    const k = Math.min(1, dt * (st === 'punch' || st === 'hit' ? 30 : 14));
    for (const b of BONES) {
      const node = this.bone[b]; if (!node) continue;
      const tgt = P[b] || [0, 0, 0];
      const cur = this.pose[b] || (this.pose[b] = [0, 0, 0]);
      for (let a = 0; a < 3; a++) cur[a] += (tgt[a] - cur[a]) * k;
      const sx = this.v0 ? -1 : 1;
      tmpE.set(cur[0] * sx, cur[1], cur[2] * sx);
      tmpQ.setFromEuler(tmpE);
      node.quaternion.copy(this.rest[b]).multiply(tmpQ);
    }
    if (this.bone.hips) this.bone.hips.position.y = this.hipsY + hipsDy;
  }

  dispose() { VRMUtils.deepDispose(this.vrm.scene); }
}

// ---------- long hair ----------
// Several strands hang from the back of the head. Each strand is a chain of points moved by
// Verlet integration: new = pos + (pos - prev) * damping + gravity * dt^2,
// then the constraints are applied a few times: fixed segment length, outside the head, behind the back.
// The strands live in world space, so they trail behind when the fighter runs or dashes.
const _v = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);

class LongHair {
  constructor(raw, { color = '#202030', length = 0.62, strands = 7 } = {}, frame) {
    // directions come from the character's root: raw VRM0 bones are turned 180 degrees, so they can't be trusted
    this.raw = raw; this.frame = frame;
    this.group = new THREE.Group();
    this.N = 8; this.L = length / this.N;
    const steps = new THREE.DataTexture(new Uint8Array([110, 190, 255]), 3, 1, THREE.RedFormat);
    steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true;
    const mat = new THREE.MeshToonMaterial({ color, gradientMap: steps });
    const ink = new THREE.MeshBasicMaterial({ color: 0x120c18, side: THREE.BackSide });
    this.strands = [];
    for (let s = 0; s < strands; s++) {
      const t = strands === 1 ? 0 : s / (strands - 1) * 2 - 1;       // -1 .. 1 across the back of the head
      const st = { off: new THREE.Vector3(t * 0.085, 0.09 - Math.abs(t) * 0.05, -0.06 + Math.abs(t) * 0.01),
        len: this.L * (1 - Math.abs(t) * 0.25), p: [], o: [], seg: [] };
      for (let i = 0; i <= this.N; i++) { st.p.push(new THREE.Vector3()); st.o.push(new THREE.Vector3()); }
      for (let i = 0; i < this.N; i++) {
        const k = 1 - i / this.N;                                         // taper to a point
        const g = new THREE.CylinderGeometry(0.036 * (k - 0.6 / this.N) + 0.005, 0.036 * k + 0.005, 1, 6, 1);
        const m = new THREE.Mesh(g, mat);
        m.scale.set(1.5, 1, 0.8);
        const o = new THREE.Mesh(g, ink); o.scale.set(1.25, 1.0, 1.3); m.add(o);
        m.castShadow = true;
        this.group.add(m); st.seg.push(m);
      }
      this.strands.push(st);
    }
    this.ready = false;
  }

  update(dt) {
    dt = Math.min(dt, 1 / 30);
    const head = this.raw.head, chest = this.raw.chest || head;
    this.frame.getWorldQuaternion(_q);
    const headPos = head.getWorldPosition(new THREE.Vector3());
    const back = new THREE.Vector3(0, 0, -1).applyQuaternion(_q);
    back.y = 0; back.normalize();
    const chestPos = chest.getWorldPosition(new THREE.Vector3());
    const headC = headPos.clone().add(new THREE.Vector3(0, 0.08, 0));
    for (const st of this.strands) {
      const root = _a.copy(st.off).applyQuaternion(_q).add(headPos);
      if (this.ready && st.p[0].distanceToSquared(root) > 1) this.ready = false;   // teleport or swap
      if (!this.ready) {
        for (let i = 0; i <= this.N; i++) { st.p[i].copy(root).addScaledVector(back, 0.05).y -= i * st.len; st.o[i].copy(st.p[i]); }
      }
      st.p[0].copy(root); st.o[0].copy(root);
      for (let i = 1; i <= this.N; i++) {
        const p = st.p[i], o = st.o[i];
        _v.subVectors(p, o).multiplyScalar(0.82);   // air drag
        o.copy(p);
        p.add(_v); p.y -= 22 * dt * dt;              // heavier than real gravity: hair falls back fast, as in anime
        p.addScaledVector(back, 0.6 * dt * dt);        // a light breeze from the front keeps it off the body
      }
      for (let it = 0; it < 3; it++) {
        for (let i = 1; i <= this.N; i++) {
          const p = st.p[i], q = st.p[i - 1];
          _v.subVectors(p, q); const d = _v.length() || 1e-6;
          p.copy(q).addScaledVector(_v, st.len / d);
          // outside the head sphere
          _v.subVectors(p, headC); const hd = _v.length();
          if (hd < 0.14) p.copy(headC).addScaledVector(_v, 0.14 / (hd || 1e-6));
          // behind the back and the shoulders
          _v.subVectors(p, chestPos); const behind = _v.dot(back);
          if (behind < 0.11 && p.y < headPos.y + 0.05) p.addScaledVector(back, 0.11 - behind);
        }
      }
      for (let i = 0; i < this.N; i++) {
        const a = st.p[i], b = st.p[i + 1], m = st.seg[i];
        m.position.addVectors(a, b).multiplyScalar(0.5);
        _v.subVectors(b, a); const len = _v.length();
        m.quaternion.setFromUnitVectors(UP, _v.divideScalar(len || 1));
        m.scale.y = len * 1.15;
      }
    }
    this.ready = true;
  }

  reset() { this.ready = false; }
}
