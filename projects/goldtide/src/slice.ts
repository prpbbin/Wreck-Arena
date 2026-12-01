// Cutting things in half. The object is copied twice; each copy gets clipping planes so it shows only
// one side of the cut. Then the halves fall apart (or sink, for ships) and disappear.
// Clipping planes are in world space, so every frame they are moved together with their half.
import * as THREE from 'three';
import { scene, copyShaderHooks } from './gfx';

interface Half {
  o: THREE.Object3D; local: THREE.Plane; plane: THREE.Plane; mats: THREE.Material[];
  axis: THREE.Vector3; spin: number; turned: number; maxTurn: number;
  vel: THREE.Vector3; t: number; sink: boolean; floor: number;
}
const halves: Half[] = [];
const UP = new THREE.Vector3(0, 1, 0);

export interface CutOpts { sink?: boolean; floor?: number; push?: number; }

// point and normal in world space. The original object is hidden, not removed.
export function cutObject(obj: THREE.Object3D, point: THREE.Vector3, normal: THREE.Vector3, opts: CutOpts = {}) {
  obj.updateMatrixWorld(true);
  const n = normal.clone().normalize();
  const worldPlane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, point);
  const vertical = Math.abs(n.y) < 0.5;

  for (const side of [1, -1]) {
    const o = obj.clone(true);
    // put the copy in the scene with the same world transform
    obj.matrixWorld.decompose(o.position, o.quaternion, o.scale);
    o.visible = true;
    const plane = worldPlane.clone();
    if (side < 0) plane.negate();
    const mats: THREE.Material[] = [];
    const swap = new Map<THREE.Material, THREE.Material>();
    o.traverse(c => {
      const m = c as THREE.Mesh;
      if (!m.isMesh) return;
      const src = m.material as THREE.Material;
      let mm = swap.get(src);
      if (!mm) {
        mm = src.clone();
        copyShaderHooks(src, mm);
        mm.clippingPlanes = [plane];
        mm.clipShadows = true;
        if (mm.side === THREE.FrontSide) mm.side = THREE.DoubleSide;
        swap.set(src, mm); mats.push(mm);
      }
      m.material = mm;
    });
    scene.add(o);
    o.updateMatrixWorld(true);
    const inv = o.matrixWorld.clone().invert();
    const local = plane.clone().applyMatrix4(inv);

    const sn = n.clone().multiplyScalar(side);
    const h: Half = {
      o, local, plane, mats, axis: new THREE.Vector3(), spin: 0, turned: 0, maxTurn: 0,
      vel: new THREE.Vector3(), t: 0, sink: !!opts.sink, floor: opts.floor ?? 0,
    };
    if (vertical || opts.sink) {
      // split sideways: each half tips away from the cut
      h.axis.crossVectors(UP, new THREE.Vector3(sn.x, 0, sn.z).normalize());
      h.spin = 1.2 + Math.random() * 0.6; h.maxTurn = opts.sink ? 0.9 : 1.45;
      h.vel.copy(sn).setY(0).multiplyScalar(opts.push ?? 1.2);
    } else if (sn.y > 0) {
      // the top part slides off along the cut and drops
      const slide = new THREE.Vector3(sn.x, 0, sn.z);
      if (slide.lengthSq() < 0.01) slide.set(Math.random() - 0.5, 0, Math.random() - 0.5);
      slide.normalize();
      h.vel.copy(slide).multiplyScalar(2.5 + (opts.push ?? 0)).setY(1.5);
      h.axis.crossVectors(UP, slide).normalize();
      h.spin = 1.8; h.maxTurn = 1.4;
    }
    halves.push(h);
  }
  obj.visible = false;
}

export function updateSlices(dt: number) {
  for (let i = halves.length - 1; i >= 0; i--) {
    const h = halves[i];
    h.t += dt;
    if (h.turned < h.maxTurn) {
      const d = Math.min(h.maxTurn - h.turned, h.spin * dt * (0.4 + h.turned * 1.6));
      h.o.rotateOnWorldAxis(h.axis, d);
      h.turned += d;
    }
    h.o.position.addScaledVector(h.vel, dt);
    h.vel.multiplyScalar(Math.exp(-dt * 2));
    if (h.vel.y !== 0 || h.o.position.y > h.floor) {
      h.vel.y -= 14 * dt;
      if (h.o.position.y < h.floor && h.t < 2) { h.o.position.y = h.floor; h.vel.y = 0; }
    }
    if (h.sink) h.o.position.y -= dt * (0.6 + h.t * 0.4);
    else if (h.t > 3) h.o.position.y -= dt * 1.5;     // sink into the ground and vanish
    h.o.updateMatrixWorld(true);
    h.plane.copy(h.local).applyMatrix4(h.o.matrixWorld);
    if (h.t > (h.sink ? 7 : 4.5)) {
      scene.remove(h.o);
      h.mats.forEach(m => m.dispose());
      halves.splice(i, 1);
    }
  }
}

export function clearSlices() {
  for (const h of halves) { scene.remove(h.o); h.mats.forEach(m => m.dispose()); }
  halves.length = 0;
}
