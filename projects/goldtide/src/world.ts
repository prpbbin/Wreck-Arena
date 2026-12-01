// The sea and the islands: ground shapes, props (trees, houses, crates, ...), docks, camps,
// the animated water and the storm wall that closes the world.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { scene, vcToon, toon, GEO, flat } from './gfx';
import { PAL } from './palette';
import { ISLANDS, WORLD_R, FACTIONS, type IslandDef } from './data';
import { rng, dist } from './util';

export const GROUND_Y = 1.0;     // grass level
export const SAND_Y = 0.55;      // beach level
export const DECK_Y = 1.1;       // pier deck

// ---------- merged, vertex-colored geometry: one draw call per prop ----------

type Piece = THREE.BufferGeometry;
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
function piece(geo: THREE.BufferGeometry, color: number, x: number, y: number, z: number, sx: number, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0): Piece {
  const g = geo.clone();
  m4.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s3.set(sx, sy, sz));
  g.applyMatrix4(m4);
  const n = g.attributes.position.count, c = new THREE.Color(color), arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  if (!g.index) return g;
  return g.toNonIndexed();
}
function merged(pieces: Piece[]) {
  const g = mergeGeometries(pieces.map(p => { p.deleteAttribute('uv'); return p; }))!;
  pieces.forEach(p => p.dispose());
  g.computeBoundingSphere();
  return g;
}
const cache = new Map<string, THREE.BufferGeometry>();
function cached(key: string, make: () => THREE.BufferGeometry) {
  let g = cache.get(key);
  if (!g) { g = make(); cache.set(key, g); }
  return g;
}

// ---------- prop shapes ----------

function palmGeo(variant: number) {
  return cached('palm' + variant, () => {
    const r = rng(variant * 99 + 7), P: Piece[] = [];
    const lean = 0.15 + r() * 0.25, segs = 5;
    let x = 0, y = 0;
    for (let i = 0; i < segs; i++) {
      P.push(piece(GEO.cylLo, i % 2 ? PAL.woodLight : PAL.wood, x, y + 0.6, 0, 0.28 - i * 0.025, 1.25, 0.28 - i * 0.025, 0, 0, -lean * (i / segs)));
      x += Math.sin(lean * (i / segs)) * 1.2; y += 1.18;
    }
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + r();
      P.push(piece(GEO.sphereLo, i % 2 ? PAL.palm : PAL.grassDark, x + Math.cos(a) * 1.3, y - 0.2, Math.sin(a) * 1.3, 1.7, 0.25, 0.6, 0, -a, -0.35));
    }
    P.push(piece(GEO.sphereLo, 0x8a5a2a, x, y - 0.3, 0, 0.35));
    return merged(P);
  });
}
function pineGeo(variant: number, dark = false) {
  return cached('pine' + variant + dark, () => {
    const P: Piece[] = [], h = 1 + variant * 0.18;
    P.push(piece(GEO.cylLo, PAL.woodDark, 0, 0.8 * h, 0, 0.3, 1.6 * h, 0.3));
    for (let i = 0; i < 3; i++) P.push(piece(GEO.cone, i % 2 ? (dark ? PAL.pineDark : PAL.pine) : (dark ? 0x174a30 : PAL.pineDark),
      0, (1.6 + i * 1.25) * h, 0, (2.1 - i * 0.55) * h, 2.0 * h, (2.1 - i * 0.55) * h));
    return merged(P);
  });
}
function deadTreeGeo(variant: number) {
  return cached('dead' + variant, () => {
    const P: Piece[] = [], c = 0x5a4a42;
    P.push(piece(GEO.cylLo, c, 0, 1.5, 0, 0.25, 3, 0.25));
    P.push(piece(GEO.cylLo, c, 0.5, 2.6, 0, 0.12, 1.4, 0.12, 0, 0, -0.8));
    P.push(piece(GEO.cylLo, c, -0.4, 2.2, 0.2, 0.1, 1.1, 0.1, 0.3, 0, 0.9));
    if (variant % 2) P.push(piece(GEO.sphereLo, 0x6a8a4a, 0, 3.1, 0, 0.8, 0.5, 0.8));
    return merged(P);
  });
}
function rockGeo(variant: number, color: number = PAL.rock) {
  return cached('rock' + variant + color, () => merged([
    piece(GEO.dodeca, color, 0, 0.6, 0, 1.3, 1.0, 1.1, variant, variant * 2, 0),
    piece(GEO.dodeca, PAL.rockDark, 0.9, 0.35, 0.4, 0.6, 0.5, 0.6, 0, variant, 0),
  ]));
}
function crateGeo() {
  return cached('crate', () => merged([
    piece(GEO.box, PAL.woodLight, 0, 0.6, 0, 1.2, 1.2, 1.2),
    piece(GEO.box, PAL.woodDark, 0, 0.6, 0, 1.26, 0.18, 1.26),
    piece(GEO.box, PAL.woodDark, 0, 0.6, 0, 0.18, 1.26, 1.26),
  ]));
}
function barrelGeo() {
  return cached('barrel', () => merged([
    piece(GEO.cyl, PAL.wood, 0, 0.65, 0, 0.55, 1.3, 0.55),
    piece(GEO.cyl, PAL.iron, 0, 0.3, 0, 0.58, 0.1, 0.58),
    piece(GEO.cyl, PAL.iron, 0, 1.0, 0, 0.58, 0.1, 0.58),
  ]));
}
function houseGeo(w: number, d: number, h: number, roof: number, wall: number, variant: number) {
  return cached(`house${w}${d}${h}${roof}${wall}${variant}`, () => {
    const P: Piece[] = [];
    P.push(piece(GEO.box, wall, 0, h / 2, 0, w, h, d));
    P.push(piece(GEO.box, PAL.woodDark, 0, 0.15, 0, w + 0.2, 0.3, d + 0.2));
    // pyramid roof (4-sided cone turned 45 degrees)
    P.push(piece(GEO.cone4, roof, 0, h + 1.1, 0, Math.max(w, d) * 0.8, 2.2, Math.max(w, d) * 0.8, 0, Math.PI / 4, 0));
    P.push(piece(GEO.box, PAL.woodDark, 0, 0.9, d / 2 + 0.02, 1.1, 1.8, 0.1));          // door
    for (const sx of [-1, 1]) P.push(piece(GEO.box, 0x3a6ab0, sx * w * 0.3, h * 0.62, d / 2 + 0.02, 0.8, 0.7, 0.1));
    if (variant % 2) P.push(piece(GEO.box, PAL.rockDark, w * 0.25, h + 1.6, -d * 0.15, 0.5, 1.6, 0.5));   // chimney
    for (const sx of [-1, 1]) P.push(piece(GEO.box, PAL.woodDark, sx * w / 2, h / 2, d / 2, 0.2, h, 0.2));
    return merged(P);
  });
}
function towerGeo(color: number) {
  return cached('tower' + color, () => merged([
    piece(GEO.cyl, PAL.stone, 0, 3, 0, 1.8, 6, 1.8),
    piece(GEO.cyl, PAL.stone, 0, 6.3, 0, 2.2, 0.6, 2.2),
    piece(GEO.cone, color, 0, 7.8, 0, 2.3, 2.6, 2.3),
    piece(GEO.box, 0x222233, 0, 4.5, 1.75, 0.6, 1.0, 0.2),
  ]));
}
function wallGeo(len: number) {
  return cached('wall' + len, () => {
    const P: Piece[] = [piece(GEO.box, PAL.stone, 0, 1.6, 0, len, 3.2, 1.4)];
    for (let i = 0; i < len / 1.6; i++) P.push(piece(GEO.box, PAL.stone, -len / 2 + 0.6 + i * 1.6, 3.5, 0, 0.8, 0.7, 1.4));
    return merged(P);
  });
}
function tentGeo(color: number) {
  return cached('tent' + color, () => merged([
    piece(GEO.cone4, color, 0, 1.4, 0, 2.4, 2.8, 2.4, 0, Math.PI / 4, 0),
    piece(GEO.box, 0x2a1a12, 0, 0.8, 1.15, 0.8, 1.4, 0.1),
  ]));
}
function campfireGeo() {
  return cached('fire', () => merged([
    piece(GEO.box, PAL.woodDark, 0, 0.2, 0, 1.6, 0.25, 0.3, 0, 0.5, 0),
    piece(GEO.box, PAL.woodDark, 0, 0.2, 0, 1.6, 0.25, 0.3, 0, -0.6, 0),
    piece(GEO.cone, PAL.fire, 0, 0.75, 0, 0.5, 1.1, 0.5),
    piece(GEO.cone, PAL.fireHot, 0, 0.6, 0, 0.28, 0.7, 0.28),
  ]));
}
function cageGeo() {
  return cached('cage', () => {
    const P: Piece[] = [piece(GEO.box, PAL.woodDark, 0, 0.15, 0, 4, 0.3, 4), piece(GEO.box, PAL.woodDark, 0, 4.1, 0, 4, 0.3, 4)];
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      P.push(piece(GEO.cylLo, PAL.iron, Math.cos(a) * 1.8, 2.1, Math.sin(a) * 1.8, 0.09, 4, 0.09));
    }
    return merged(P);
  });
}
function chestGeo() {
  return cached('chest', () => merged([
    piece(GEO.box, PAL.wood, 0, 0.45, 0, 1.4, 0.9, 0.95),
    piece(GEO.cyl, PAL.woodLight, 0, 0.95, 0, 0.48, 1.4, 0.48, 0, 0, Math.PI / 2),
    piece(GEO.box, PAL.gold, 0, 0.6, 0.5, 0.3, 0.35, 0.1),
    piece(GEO.box, PAL.gold, -0.6, 0.6, 0, 0.1, 1.0, 1.0),
    piece(GEO.box, PAL.gold, 0.6, 0.6, 0, 0.1, 1.0, 1.0),
  ]));
}
function statueGeo() {
  return cached('statue', () => merged([
    piece(GEO.box, PAL.stone, 0, 0.8, 0, 3, 1.6, 3),
    piece(GEO.capsule, PAL.gold, 0, 3.1, 0, 1.4, 1.5, 1.0),
    piece(GEO.sphere, PAL.gold, 0, 5.0, 0, 0.75),
    piece(GEO.cone4, PAL.gold, 0, 5.9, 0, 0.6, 0.7, 0.6),
  ]));
}
function signGeo(color: number) {
  return cached('sign' + color, () => merged([
    piece(GEO.cylLo, PAL.woodDark, 0, 1.6, 0, 0.12, 3.2, 0.12),
    piece(GEO.box, color, 0, 2.8, 0, 2.2, 1.0, 0.2),
  ]));
}
function cauldronGeo() {
  return cached('cauldron', () => merged([
    piece(GEO.sphere, PAL.iron, 0, 0.8, 0, 1.1, 0.8, 1.1),
    piece(GEO.cyl, 0x6aff7a, 0, 1.35, 0, 0.9, 0.1, 0.9),
    piece(GEO.cone, PAL.fire, 0, 0.2, 0, 0.8, 0.4, 0.8),
  ]));
}
function bushGeo(c: number) {
  return cached('bush' + c, () => merged([
    piece(GEO.sphereLo, c, 0, 0.4, 0, 0.8, 0.6, 0.8), piece(GEO.sphereLo, c, 0.5, 0.3, 0.3, 0.5, 0.45, 0.5),
  ]));
}
function mountainGeo(r: number) {
  return cached('mtn' + r, () => merged([
    piece(GEO.cone, PAL.ash, 0, r * 0.55, 0, r, r * 1.1, r),
    piece(GEO.cone, 0x3a2e36, 0, r * 0.95, 0, r * 0.45, r * 0.4, r * 0.45),
    piece(GEO.cyl, PAL.lava, 0, r * 1.1, 0, r * 0.26, 0.4, r * 0.26),
  ]));
}
function palaceGeo() {
  return cached('palace', () => merged([
    piece(GEO.box, PAL.plaster, 0, 4, 0, 26, 8, 16),
    piece(GEO.box, PAL.gold, 0, 8.3, 0, 27, 0.6, 17),
    piece(GEO.cone4, PAL.roofBlue, 0, 11, 0, 17, 5, 12, 0, Math.PI / 4, 0),
    piece(GEO.cyl, PAL.gold, 0, 14, 0, 2.6, 4, 2.6), piece(GEO.sphere, PAL.gold, 0, 16.5, 0, 2.4),
    piece(GEO.box, 0xc81a3a, 0, 2.5, 8.05, 5, 5, 0.2),
    ...[-10, -5, 5, 10].map(x => piece(GEO.cyl, PAL.white, x, 4, 8.3, 0.7, 8, 0.7)),
    ...[-13, 13].map(x => piece(GEO.cyl, PAL.stone, x, 6, -8, 2.5, 12, 2.5)),
    ...[-13, 13].map(x => piece(GEO.cone, PAL.roofBlue, x, 13.5, -8, 3, 3, 3)),
  ]));
}
function pierGeo(len: number) {
  return cached('pier' + len, () => {
    const P: Piece[] = [piece(GEO.box, PAL.woodLight, 0, DECK_Y - 0.15, len / 2, 4, 0.3, len)];
    for (let i = 0; i <= len; i += 3.5) for (const sx of [-1.8, 1.8]) P.push(piece(GEO.cylLo, PAL.woodDark, sx, 0, i, 0.25, 2.4, 0.25));
    for (let i = 0; i < len; i += 1.2) P.push(piece(GEO.box, PAL.wood, 0, DECK_Y + 0.01, i + 0.3, 4.02, 0.04, 0.12));
    return merged(P);
  });
}

// ---------- props ----------

export type PropKind = 'palm' | 'pine' | 'dead' | 'rock' | 'crate' | 'barrel' | 'house' | 'tavern' | 'bank' | 'shipyard' | 'tower' | 'wall' |
  'tent' | 'fire' | 'cage' | 'chest' | 'statue' | 'sign' | 'cauldron' | 'mountain' | 'palace' | 'bush';

export interface Prop {
  kind: PropKind; obj: THREE.Mesh; x: number; z: number; r: number; h: number;
  alive: boolean; cuttable: boolean; solid: boolean; loot: number; island: Island; respawn: number; tag?: string;
}

// big things slow down Far Rend less if they are made of wood
export const PROP_TOUGH: Partial<Record<PropKind, number>> = { tower: 2, wall: 2, palace: 3, mountain: 99, rock: 1, statue: 2 };

export interface Spot { kind: 'tavern' | 'bank' | 'shipyard' | 'recruit' | 'boss' | 'dock' | 'dig'; x: number; z: number; r: number; id?: string; }
export interface Camp { x: number; z: number; cleared: number; active: boolean; size: number; tag?: string; }

export class Island {
  def: IslandDef; group = new THREE.Group(); props: Prop[] = []; camps: Camp[] = []; spots: Spot[] = [];
  dock = { x: 0, z: 0, a: 0, ex: 0, ez: 0, mx: 0, mz: 0, len: 16 };
  mtnR = 0;                     // volcano radius (no walking there)
  wallR = 0;                    // city wall ring (Crownhold)
  private k: number[];          // shape harmonics
  bossX = 0; bossZ = 0;

  constructor(def: IslandDef) {
    this.def = def;
    const r = rng(def.seed);
    this.k = [r() * 6, r() * 6, r() * 6, 0.1 + r() * 0.06, 0.05 + r() * 0.04, 0.03];
    build(this, r);
    scene.add(this.group);
  }

  // shore radius in direction a
  rAt(a: number) {
    const [p1, p2, p3, a1, a2, a3] = this.k;
    return this.def.r * (1 + a1 * Math.sin(3 * a + p1) + a2 * Math.sin(5 * a + p2) + a3 * Math.sin(9 * a + p3));
  }
  // how far inside the shore a point is (negative = in the water)
  inside(x: number, z: number) {
    const dx = x - this.def.x, dz = z - this.def.z;
    return this.rAt(Math.atan2(dz, dx)) - Math.hypot(dx, dz);
  }
  onPier(x: number, z: number) {
    const d = this.dock, cx = x - d.x, cz = z - d.z;
    const along = cx * Math.cos(d.a) + cz * Math.sin(d.a), across = -cx * Math.sin(d.a) + cz * Math.cos(d.a);
    return along > -3 && along < d.len && Math.abs(across) < 2;
  }
  // ground height, or null for water / mountain
  groundY(x: number, z: number): number | null {
    if (this.onPier(x, z)) return DECK_Y;
    const ins = this.inside(x, z);
    if (ins < 0.3) return null;
    if (this.mtnR && dist(x, z, this.def.x, this.def.z) < this.mtnR) return null;
    if (ins > 8) return GROUND_Y;
    if (ins > 6) return SAND_Y + (GROUND_Y - SAND_Y) * (ins - 6) / 2;
    return SAND_Y;
  }
  pos(a: number, frac: number) {   // point at angle a and fraction of the shore radius
    const rr = this.rAt(a) * frac;
    return { x: this.def.x + Math.cos(a) * rr, z: this.def.z + Math.sin(a) * rr };
  }
}

function groundColors(b: IslandDef['biome']) {
  switch (b) {
    case 'pine': return { top: PAL.grassDark, side: 0x2f7a32 };
    case 'rock': return { top: 0x8aa068, side: 0x6c7a52 };
    case 'volcano': return { top: 0x6a5a5e, side: 0x4a3e44 };
    case 'swamp': return { top: PAL.swamp, side: 0x3f6a3a };
    case 'city': return { top: 0xb8c8a0, side: 0x8aa070 };
    default: return { top: PAL.grass, side: PAL.grassDark };
  }
}

function shape(isl: Island, inset: number) {
  const s = new THREE.Shape(), N = 72;
  for (let i = 0; i <= N; i++) {
    const a = i / N * Math.PI * 2, rr = isl.rAt(a) - inset;
    const x = Math.cos(a) * rr, y = -Math.sin(a) * rr;   // shape y -> world -z after rotation
    i ? s.lineTo(x, y) : s.moveTo(x, y);
  }
  return s;
}

// shallow water and moving foam around the shore
const foamMat = new THREE.ShaderMaterial({
  uniforms: { time: { value: 0 }, shallow: { value: new THREE.Color(PAL.shallow) }, foam: { value: new THREE.Color(PAL.foam) } },
  transparent: true, depthWrite: false,
  vertexShader: 'varying vec2 vUv; varying vec3 wp; void main(){ vUv = uv; wp = (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(wp,1.0); }',
  fragmentShader: `
    uniform float time; uniform vec3 shallow, foam; varying vec2 vUv; varying vec3 wp;
    void main(){
      float t = vUv.y;                                   // 0 at the shore, 1 out at sea
      float a = (1.0 - t) * 0.85;
      a = floor(a * 4.0) / 4.0;                          // banded, pixel-art look
      vec3 c = shallow;
      float wave = 0.18 + 0.08 * sin(time * 1.6 + vUv.x * 40.0);
      if (abs(t - wave) < 0.045) { c = foam; a = 0.95; }
      if (t < 0.06) { c = foam; a = 0.9; }
      gl_FragColor = vec4(c, a);
    }`,
});

function foamRing(isl: Island) {
  const N = 96, W = 9, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const a = i / N * Math.PI * 2, rr = isl.rAt(a) - 0.5;
    for (const [d, t] of [[0, 0], [W, 1]] as const) {
      pos.push(Math.cos(a) * (rr + d), 0.06, Math.sin(a) * (rr + d));
      uv.push(i / N, t);
    }
    if (i < N) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, foamMat);
  m.renderOrder = -1;
  return m;
}

function build(isl: Island, r: () => number) {
  const d = isl.def, G = isl.group;
  G.position.set(d.x, 0, d.z);
  const col = groundColors(d.biome);

  // ground: sand slab and a grass slab on top of it
  const ex = (sh: THREE.Shape, depth: number) => {
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2);
    return g;
  };
  const sand = new THREE.Mesh(ex(shape(isl, 0), 2), toon(d.biome === 'volcano' ? 0x9a8a80 : PAL.sand));
  sand.position.y = SAND_Y - 2;
  const grass = new THREE.Mesh(ex(shape(isl, 7), 1), toon(col.top));
  grass.position.y = GROUND_Y - 1;
  G.add(sand, grass, foamRing(isl));

  // dock: faces the middle of the sea (Port Gilly faces south-east)
  const da = d.id === 'gilly' ? 0.6 : Math.atan2(-d.z, -d.x);
  const shore = isl.rAt(da);
  const dock = isl.dock;
  dock.a = da; dock.len = 16;
  dock.x = d.x + Math.cos(da) * (shore - 4); dock.z = d.z + Math.sin(da) * (shore - 4);
  dock.ex = dock.x + Math.cos(da) * (dock.len - 1); dock.ez = dock.z + Math.sin(da) * (dock.len - 1);
  // the ship moors beside the end of the pier
  dock.mx = dock.x + Math.cos(da) * (dock.len + 1) - Math.sin(da) * 9; dock.mz = dock.z + Math.sin(da) * (dock.len + 1) + Math.cos(da) * 9;
  const pier = new THREE.Mesh(pierGeo(dock.len), vcToon);
  pier.position.set(dock.x - d.x, 0, dock.z - d.z);
  pier.rotation.y = Math.PI / 2 - da;
  G.add(pier);
  isl.spots.push({ kind: 'dock', x: dock.ex, z: dock.ez, r: 4 });

  const taken: { x: number; z: number; r: number }[] = [];
  const free = (x: number, z: number, rr: number) => {
    if (isl.inside(x, z) < rr + 7.5) return false;
    if (isl.mtnR && dist(x, z, d.x, d.z) < isl.mtnR + rr + 1) return false;
    // keep the path from the pier clear
    const px = x - dock.x, pz = z - dock.z, al = -(px * Math.cos(da) + pz * Math.sin(da)), ac = Math.abs(-px * Math.sin(da) + pz * Math.cos(da));
    if (al > -2 && al < 22 && ac < 4 + rr) return false;
    for (const t of taken) if (dist(x, z, t.x, t.z) < t.r + rr) return false;
    return true;
  };
  const add = (kind: PropKind, geo: THREE.BufferGeometry, x: number, z: number, rr: number, h: number, opts: Partial<Prop> = {}, rotY = r() * 6.28, mat: THREE.Material = vcToon) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x - d.x, kind === 'palace' || kind === 'mountain' ? GROUND_Y - 0.3 : (isl.groundY(x, z) ?? GROUND_Y) - 0.05, z - d.z);
    m.rotation.y = rotY;
    G.add(m);
    const p: Prop = { kind, obj: m, x, z, r: rr, h, alive: true, cuttable: true, solid: true, loot: 0, island: isl, respawn: 0, ...opts };
    isl.props.push(p);
    taken.push({ x, z, r: rr });
    return p;
  };
  const tryPlace = (n: number, rr: number, fn: (x: number, z: number) => void, minF = 0.05, maxF = 0.95, aC?: number, aW = Math.PI) => {
    for (let i = 0, tries = 0; i < n && tries < n * 30; tries++) {
      const a = aC === undefined ? r() * 6.283 : aC + (r() * 2 - 1) * aW;
      const p = isl.pos(a, minF + r() * (maxF - minF));
      if (!free(p.x, p.z, rr)) continue;
      fn(p.x, p.z); i++;
    }
  };

  if (d.biome === 'volcano') {
    isl.mtnR = d.r * 0.34;
    add('mountain', mountainGeo(isl.mtnR), d.x, d.z, isl.mtnR, 20, { cuttable: false }, 0);
  }

  const fac = FACTIONS[d.faction];
  const roofs = d.faction === 'none' ? [PAL.roofRed, PAL.roofBlue, PAL.roofGreen, PAL.roofOrange, PAL.roofTeal] : [fac.color, fac.color, PAL.roofRed];
  const wall = d.biome === 'volcano' ? 0xd8c0a8 : d.biome === 'city' ? PAL.plaster : PAL.plaster;

  // hub buildings next to the pier
  if (d.hub) {
    const place = (kind: PropKind, off: number, frac: number, geo: THREE.BufferGeometry, rr: number, spot: Spot['kind'], signCol: number) => {
      const a = da + off, p = isl.pos(a, frac);
      const pr = add(kind, geo, p.x, p.z, rr, 6, { cuttable: true }, Math.PI / 2 - a);
      // door faces the pier
      const sx = p.x + Math.cos(a) * (rr + 1.6), sz = p.z + Math.sin(a) * (rr + 1.6);
      isl.spots.push({ kind: spot, x: sx, z: sz, r: 3.2 });
      add('sign', signGeo(signCol), sx + Math.cos(a + 1.57) * 2.5, sz + Math.sin(a + 1.57) * 2.5, 0.5, 3, { solid: false }, Math.PI / 2 - a);
      return pr;
    };
    place('tavern', 0.38, 0.55, houseGeo(9, 7, 4.5, PAL.roofRed, PAL.woodLight, 1), 4.6, 'tavern', PAL.roofRed);
    place('bank', -0.38, 0.55, houseGeo(8, 7, 5, PAL.gold, PAL.stone, 0), 4.4, 'bank', PAL.gold);
    const sa = da + 0.75, sp = isl.pos(sa, 0.8);
    add('shipyard', houseGeo(7, 6, 3.5, PAL.woodDark, PAL.wood, 1), sp.x, sp.z, 3.8, 5, { cuttable: true }, Math.PI / 2 - sa);
    isl.spots.push({ kind: 'shipyard', x: sp.x + Math.cos(sa) * 5.5, z: sp.z + Math.sin(sa) * 5.5, r: 3.2 });
  }

  // boss plaza: on the far side from the pier
  if (d.boss) {
    const a = da + Math.PI, p = isl.pos(a, d.biome === 'city' ? 0.0 : d.biome === 'volcano' ? 0.62 : 0.55);
    if (d.biome === 'city') { p.x = d.x; p.z = d.z - 0; }
    isl.bossX = p.x; isl.bossZ = p.z;
    isl.spots.push({ kind: 'boss', x: p.x, z: p.z, r: 26, id: d.boss });
    taken.push({ x: p.x, z: p.z, r: 15 });
    if (d.biome === 'city') {
      add('palace', palaceGeo(), d.x - Math.cos(da) * 26, d.z - Math.sin(da) * 26, 13, 16, { cuttable: true, tag: 'palace' }, Math.PI / 2 - da);
    } else {
      for (let i = 0; i < 6; i++) {
        const b = i / 6 * Math.PI * 2;
        add('tower', towerGeo(fac.color), p.x + Math.cos(b) * 16, p.z + Math.sin(b) * 16, 2, 8, { cuttable: true });
      }
    }
  }

  // Crownhold: a ring of city walls with a gate toward the pier
  if (d.biome === 'city') {
    isl.wallR = d.r * 0.5;
    const N = 28;
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2;
      if (Math.abs(Math.atan2(Math.sin(a - da), Math.cos(a - da))) < 0.16) continue;   // the gate
      const x = d.x + Math.cos(a) * isl.wallR, z = d.z + Math.sin(a) * isl.wallR;
      const seg = 2 * Math.PI * isl.wallR / N;
      const wm = add('wall', wallGeo(Math.round(seg)), x, z, seg / 2, 4, { cuttable: true }, Math.PI / 2 - a);
      wm.solid = true;
      if (i % 4 === 0) add('tower', towerGeo(PAL.roofBlue), x, z, 2, 8, { cuttable: true });
    }
    add('statue', statueGeo(), d.x + Math.cos(da) * 30, d.z + Math.sin(da) * 30, 2, 6, { cuttable: true, loot: 400 }, Math.PI / 2 - da);
  }

  // special places
  if (d.id === 'kettle') {
    const a = da + 1.2, p = isl.pos(a, 0.4);
    add('house', houseGeo(6, 5, 3.5, PAL.roofPurple, 0x8a7a5a, 1), p.x, p.z, 3.6, 5, {}, Math.PI / 2 - a);
    const c = isl.pos(a, 0.22);
    add('cauldron', cauldronGeo(), c.x, c.z, 1.2, 1.5, { cuttable: false });
    isl.spots.push({ kind: 'recruit', x: c.x + Math.cos(da) * 3, z: c.z + Math.sin(da) * 3, r: 3.5, id: 'brine' });
  }
  if (d.id === 'brinehook' || d.id === 'velvet') {
    const a = da - 0.9, p = isl.pos(a, 0.42);
    taken.push({ x: p.x, z: p.z, r: 5 });
    isl.spots.push({ kind: 'recruit', x: p.x, z: p.z, r: 4, id: d.id === 'brinehook' ? 'vex' : 'dora' });
  }

  // town houses around the pier
  tryPlace(d.houses, 4.2, (x, z) => {
    const a = Math.atan2(z - d.z, x - d.x);
    const w = 5 + Math.floor(r() * 3), dd = 4 + Math.floor(r() * 3), h = 3 + Math.floor(r() * 2);
    add('house', houseGeo(w, dd, h, roofs[Math.floor(r() * roofs.length)], wall, Math.floor(r() * 2)), x, z, Math.max(w, dd) * 0.55, h + 2,
      { loot: 20 }, Math.PI / 2 - a);
  }, d.biome === 'city' ? 0.12 : 0.25, d.biome === 'city' ? 0.92 : 0.85, da, d.hub || d.biome === 'city' ? Math.PI : 1.1);

  // camps away from the pier
  if (d.camps) {
    for (let i = 0, tries = 0; i < d.camps && tries < 200; tries++) {
      const a = da + Math.PI + (r() * 2 - 1) * 1.9, p = isl.pos(a, 0.35 + r() * 0.35);
      if (!free(p.x, p.z, 7)) continue;
      const camp: Camp = { x: p.x, z: p.z, cleared: 0, active: false, size: 3 + d.danger + Math.floor(r() * 2) };
      isl.camps.push(camp);
      taken.push({ x: p.x, z: p.z, r: 3 });
      add('fire', campfireGeo(), p.x, p.z, 0.9, 1, { cuttable: false, solid: false });
      for (let j = 0; j < 2; j++) {
        const b = a + 1.2 + j * 2.2;
        add('tent', tentGeo(fac.color), p.x + Math.cos(b) * 5, p.z + Math.sin(b) * 5, 1.8, 3, { loot: 15 });
      }
      for (let j = 0; j < 3; j++) {
        const b = r() * 6.28;
        const x = p.x + Math.cos(b) * 7.5, z = p.z + Math.sin(b) * 7.5;
        if (free(x, z, 0.8)) add(j % 2 ? 'barrel' : 'crate', j % 2 ? barrelGeo() : crateGeo(), x, z, 0.8, 1.3, { loot: 10 + Math.floor(r() * 20) });
      }
      i++;
    }
    // Bo's cage sits in the first camp of Mournwood
    if (d.recruit === 'bo' && isl.camps[0]) {
      const c = isl.camps[0], x = c.x + 3.5, z = c.z - 3.5;
      add('cage', cageGeo(), x, z, 2.1, 4.2, { tag: 'cage', loot: 0 }, 0);
      c.tag = 'cage';
      isl.spots.push({ kind: 'recruit', x, z, r: 4, id: 'bo' });
    }
  }

  // crates and barrels near houses
  tryPlace(Math.ceil(d.houses * 0.8) + 3, 0.8, (x, z) => {
    const c = r() < 0.5;
    add(c ? 'crate' : 'barrel', c ? crateGeo() : barrelGeo(), x, z, 0.8, 1.3, { loot: 8 + Math.floor(r() * 18) });
  }, 0.2, 0.9, da, 1.4);

  // trees by biome
  const tree = (x: number, z: number) => {
    const vv = Math.floor(r() * 3);
    switch (d.biome) {
      case 'palm': add('palm', palmGeo(vv), x, z, 0.7, 7); break;
      case 'pine': add('pine', pineGeo(vv, r() < 0.4), x, z, 0.9, 6); break;
      case 'city': add(r() < 0.5 ? 'palm' : 'pine', r() < 0.5 ? palmGeo(vv) : pineGeo(vv), x, z, 0.8, 6); break;
      case 'swamp': add('dead', deadTreeGeo(vv), x, z, 0.6, 3.5); break;
      default: r() < 0.6 ? add('dead', deadTreeGeo(vv), x, z, 0.6, 3.5) : add('pine', pineGeo(vv, true), x, z, 0.9, 6);
    }
  };
  tryPlace(d.trees, 1.4, tree, 0.05, 0.97);
  // rocks
  tryPlace(Math.ceil(d.r / 6) + (d.biome === 'rock' || d.biome === 'volcano' ? 8 : 0), 1.6, (x, z) => {
    add('rock', rockGeo(Math.floor(r() * 3), d.biome === 'volcano' ? 0x5a4e56 : PAL.rock), x, z, 1.5, 1.5, { loot: 0 });
  }, 0.1, 0.97);
  // bushes: decoration only, merged into one mesh per island
  const bushes: Piece[] = [];
  const bc = d.biome === 'swamp' ? 0x4a7a3a : d.biome === 'volcano' ? 0x7a5a4a : PAL.grassDark;
  for (let i = 0, t = 0; i < d.r * 0.8 && t < 500; t++) {
    const p = isl.pos(r() * 6.283, 0.1 + r() * 0.85);
    if (!free(p.x, p.z, 0.4)) continue;
    bushes.push(piece(GEO.sphereLo, i % 3 ? bc : 0xffd84a, p.x - d.x, GROUND_Y + 0.2, p.z - d.z, i % 3 ? 0.7 : 0.18, i % 3 ? 0.45 : 0.18, i % 3 ? 0.7 : 0.18));
    i++;
  }
  if (bushes.length) G.add(new THREE.Mesh(merged(bushes), vcToon));
}

// ---------- the sea ----------

export let islands: Island[] = [];
let water: THREE.Mesh, waterMat: THREE.ShaderMaterial, storm: THREE.Mesh, stormMat: THREE.ShaderMaterial;

export function buildWorld() {
  islands = ISLANDS.map(d => new Island(d));

  waterMat = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, deep: { value: new THREE.Color(PAL.seaDeep) }, sea: { value: new THREE.Color(PAL.sea) },
      light: { value: new THREE.Color(PAL.seaLight) }, R: { value: WORLD_R } },
    vertexShader: 'varying vec3 wp; void main(){ wp = (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(wp,1.0); }',
    fragmentShader: `
      uniform float time, R; uniform vec3 deep, sea, light; varying vec3 wp;
      void main(){
        vec2 p = floor(wp.xz * 2.0) / 2.0;              // half-unit cells, crisp at low res
        float w = sin(p.x * 0.13 + time * 0.9) + sin(p.y * 0.17 - time * 1.1) + sin((p.x + p.y) * 0.07 + time * 0.5);
        float w2 = sin(p.x * 0.6 + p.y * 0.25 + time * 2.0) * sin(p.y * 0.5 - time * 1.4);
        vec3 c = mix(sea, deep, smoothstep(-1.5, 1.5, -w) * 0.6);
        if (w > 1.9 && w2 > 0.55) c = light;
        float edge = smoothstep(R - 120.0, R, length(wp.xz));
        c = mix(c, deep * 0.6, edge);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  water = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), waterMat);
  water.renderOrder = -2;
  scene.add(water);

  // the storm wall that closes the sea
  stormMat = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, a: { value: new THREE.Color(PAL.storm) }, b: { value: new THREE.Color(PAL.stormLight) } },
    side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      uniform float time; uniform vec3 a, b; varying vec2 vUv;
      void main(){
        float s = sin(vUv.x * 300.0 + vUv.y * 8.0 - time * 3.0) + sin(vUv.x * 170.0 - vUv.y * 5.0 + time * 2.0);
        vec3 c = s > 1.1 ? b : a;
        gl_FragColor = vec4(c, 0.92 * smoothstep(0.0, 0.25, vUv.y));
      }`,
  });
  storm = new THREE.Mesh(new THREE.CylinderGeometry(WORLD_R + 20, WORLD_R + 20, 60, 160, 1, true), stormMat);
  storm.position.y = 25;
  scene.add(storm);

  // a few lonely rocks at sea, for a sense of speed
  const rr = rng(5);
  const pieces: Piece[] = [];
  for (let i = 0; i < 70; i++) {
    const a = rr() * 6.283, d = 60 + rr() * (WORLD_R - 90);
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (islands.some(is => dist(x, z, is.def.x, is.def.z) < is.def.r + 25)) continue;
    const s = 0.8 + rr() * 2;
    pieces.push(piece(GEO.dodeca, PAL.rock, x, s * 0.3, z, s, s * 0.8, s, rr(), rr(), 0));
  }
  const rocks = new THREE.Mesh(merged(pieces), vcToon);
  scene.add(rocks);
  seaRocks = pieces.length;
}
export let seaRocks = 0;

export function updateWorld(time: number, cx: number, cz: number, viewH: number) {
  waterMat.uniforms.time.value = time;
  stormMat.uniforms.time.value = time;
  foamMat.uniforms.time.value = time;
  water.position.set(Math.round(cx), 0, Math.round(cz));
  // only islands near the camera are drawn
  const reach = viewH * 1.6 + 30;
  for (const is of islands) {
    const vis = dist(cx, cz, is.def.x, is.def.z) < is.def.r + reach;
    is.group.visible = vis;
  }
}

export function islandAt(x: number, z: number, pad = 0): Island | null {
  for (const is of islands) if (dist(x, z, is.def.x, is.def.z) < is.def.r * 1.35 + pad + 20) {
    if (is.inside(x, z) > -pad || is.onPier(x, z)) return is;
  }
  return null;
}
export function nearestIsland(x: number, z: number) {
  let best = islands[0], bd = 1e9;
  for (const is of islands) { const d = dist(x, z, is.def.x, is.def.z) - is.def.r; if (d < bd) { bd = d; best = is; } }
  return { island: best, d: bd };
}

// props that can be hit along a segment, from every island near it
export function propsNear(x: number, z: number, rad: number) {
  const out: Prop[] = [];
  for (const is of islands) {
    if (dist(x, z, is.def.x, is.def.z) > is.def.r * 1.3 + rad) continue;
    for (const p of is.props) if (p.alive && Math.abs(p.x - x) < rad + p.r && Math.abs(p.z - z) < rad + p.r) out.push(p);
  }
  return out;
}

// prop builders reused elsewhere (treasure, loot)
export const SHAPES = { chest: chestGeo, crate: crateGeo, barrel: barrelGeo };
export { flat };
