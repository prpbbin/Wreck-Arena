// Rendering: an isometric orthographic camera, a tiny render target (240 px tall) scaled up
// without smoothing, and one post pass for film grain, vignette, hit flash and hurt tint.
// Also the shared toon materials, the character outline and the blob shadow.
import * as THREE from 'three';
import { PAL } from './palette';

// Colors are written straight from palette.ts; no sRGB conversion anywhere.
THREE.ColorManagement.enabled = false;

export const FRAME_H = 240;          // height of the low-res frame in pixels
const YAW = Math.PI / 4;             // 45 degrees around the vertical axis
const PITCH = THREE.MathUtils.degToRad(34);
const DIST = 300;

export let renderer: THREE.WebGLRenderer;
export const scene = new THREE.Scene();
export const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 900);
let rt: THREE.WebGLRenderTarget;
let post: { scene: THREE.Scene; cam: THREE.OrthographicCamera; mat: THREE.ShaderMaterial };

export const cam = {
  target: new THREE.Vector3(),     // what the camera looks at (smoothed)
  goal: new THREE.Vector3(),       // where it wants to look
  viewH: 30,                       // world units visible vertically
  viewGoal: 30,
  shake: 0,
  flash: 0,                        // white flash 0..1
  hurt: 0,                         // red edges 0..1
  gold: 0,                         // golden edges 0..1 (big loot)
  shakeOn: true,
};

// camera basis, fixed for the whole game
const fwd = new THREE.Vector3(-Math.sin(YAW) * Math.cos(PITCH), -Math.sin(PITCH), -Math.cos(YAW) * Math.cos(PITCH));
const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
const up = new THREE.Vector3().crossVectors(right, fwd).normalize();
export const CAM_FWD_FLAT = new THREE.Vector2(fwd.x, fwd.z).normalize();   // "up" on the joystick in world x,z
export const CAM_RIGHT_FLAT = new THREE.Vector2(right.x, right.z).normalize();

export function initGfx(canvas: HTMLCanvasElement) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setPixelRatio(1);
  renderer.localClippingEnabled = true;   // used by the cut-in-half effect

  scene.background = new THREE.Color(PAL.sea);
  const amb = new THREE.AmbientLight(0xffffff, 0.78);
  const sun = new THREE.DirectionalLight(0xfff4e0, 0.62);
  sun.position.set(-40, 80, 30);
  scene.add(amb, sun, sun.target);

  rt = new THREE.WebGLRenderTarget(16, 16, {
    minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true,
  });

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      tex: { value: rt.texture }, res: { value: new THREE.Vector2(1, 1) }, time: { value: 0 },
      flash: { value: 0 }, hurt: { value: 0 }, gold: { value: 0 },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D tex; uniform vec2 res; uniform float time, flash, hurt, gold;
      varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec3 c = texture2D(tex, vUv).rgb;
        // grain: one value per low-res pixel, changes 12 times a second
        vec2 px = floor(vUv * res);
        float g = hash(px + floor(time * 12.0) * 17.0) - 0.5;
        c += g * 0.035;
        // vignette
        vec2 d = vUv - 0.5; d.x *= res.x / res.y * 0.75;
        float v = smoothstep(0.45, 1.0, length(d));
        c *= 1.0 - v * 0.28;
        c = mix(c, vec3(0.75, 0.05, 0.1), v * hurt * 0.9);
        c = mix(c, vec3(1.0, 0.8, 0.2), v * gold * 0.7);
        c = mix(c, vec3(1.0), flash * 0.6);
        gl_FragColor = vec4(c, 1.0);
      }`,
    depthTest: false, depthWrite: false,
  });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  q.frustumCulled = false;
  const ps = new THREE.Scene(); ps.add(q);
  post = { scene: ps, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), mat };
  resize();
  addEventListener('resize', resize);
}

export function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  const fh = FRAME_H, fw = Math.round(fh * (w / h));
  rt.setSize(fw, fh);
  post.mat.uniforms.res.value.set(fw, fh);
}

export function frameSize() { return { w: rt.width, h: rt.height }; }

// the camera keeps its distance and direction; only the point it looks at moves
export function updateCamera(dt: number) {
  const k = 1 - Math.exp(-dt * 6);
  cam.target.lerp(cam.goal, k);
  cam.viewH += (cam.viewGoal - cam.viewH) * (1 - Math.exp(-dt * 3));
  cam.shake = Math.max(0, cam.shake - dt * 2.2);
  cam.flash = Math.max(0, cam.flash - dt * 5);
  cam.hurt = Math.max(0, cam.hurt - dt * 1.4);
  cam.gold = Math.max(0, cam.gold - dt * 0.8);

  const aspect = rt.width / rt.height;
  const hh = cam.viewH / 2;
  camera.left = -hh * aspect; camera.right = hh * aspect; camera.top = hh; camera.bottom = -hh;
  camera.updateProjectionMatrix();

  // snap to whole low-res pixels, so the pixelated world does not shimmer while the camera moves
  const pix = cam.viewH / rt.height;
  const t = cam.target.clone();
  if (cam.shakeOn && cam.shake > 0) {
    const s = cam.shake * cam.shake * 1.6;
    t.addScaledVector(right, (Math.random() - 0.5) * s).addScaledVector(up, (Math.random() - 0.5) * s);
  }
  const r = Math.round(t.dot(right) / pix) * pix, u = Math.round(t.dot(up) / pix) * pix, f = t.dot(fwd);
  const snapped = new THREE.Vector3().addScaledVector(right, r).addScaledVector(up, u).addScaledVector(fwd, f);
  camera.position.copy(snapped).addScaledVector(fwd, -DIST);
  camera.lookAt(snapped);
}

export function shake(a: number) { cam.shake = Math.min(1.2, Math.max(cam.shake, a)); }

export function render(time: number) {
  renderer.setRenderTarget(rt);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  const u = post.mat.uniforms;
  u.time.value = time; u.flash.value = cam.flash; u.hurt.value = cam.hurt; u.gold.value = cam.gold;
  renderer.render(post.scene, post.cam);
}

// world point -> CSS pixels on screen (for name tags and floating numbers)
const tmp = new THREE.Vector3();
export function toScreen(p: THREE.Vector3, out: { x: number; y: number }) {
  tmp.copy(p).project(camera);
  out.x = (tmp.x * 0.5 + 0.5) * innerWidth;
  out.y = (-tmp.y * 0.5 + 0.5) * innerHeight;
  return tmp.z < 1;
}

// ---------- shared materials ----------

// three light steps: shadow, mid, lit
const gradientMap = (() => {
  const t = new THREE.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
})();

// one toon material for all merged props that carry their colors per vertex
export const vcToon = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap });

const toonCache = new Map<string, THREE.MeshToonMaterial>();
export function toon(color: number, opts: { emissive?: number; side?: THREE.Side } = {}) {
  const key = color + ':' + (opts.emissive ?? 0) + ':' + (opts.side ?? 0);
  let m = toonCache.get(key);
  if (!m) {
    m = new THREE.MeshToonMaterial({ color, gradientMap, side: opts.side ?? THREE.FrontSide });
    if (opts.emissive) { m.emissive = new THREE.Color(opts.emissive); m.emissiveIntensity = 1; }
    toonCache.set(key, m);
  }
  return m;
}

const basicCache = new Map<string, THREE.MeshBasicMaterial>();
export function flat(color: number, opacity = 1) {
  const key = color + ':' + opacity;
  let m = basicCache.get(key);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
    basicCache.set(key, m);
  }
  return m;
}

export const outlineMat = new THREE.MeshBasicMaterial({ color: PAL.outline, side: THREE.BackSide });

// Outline: a slightly bigger black copy of the mesh, drawn from the inside (BackSide).
// The copy grows by the same world thickness t on every axis, whatever the mesh's own scale.
export function outline(mesh: THREE.Mesh, t = 0.045) {
  const g = mesh.geometry;
  if (!g.boundingBox) g.computeBoundingBox();
  const b = g.boundingBox!, s = mesh.scale;
  const hx = (b.max.x - b.min.x) / 2 * s.x, hy = (b.max.y - b.min.y) / 2 * s.y, hz = (b.max.z - b.min.z) / 2 * s.z;
  const o = new THREE.Mesh(g, outlineMat);
  o.scale.set(1 + t / Math.max(hx, 0.01), 1 + t / Math.max(hy, 0.01), 1 + t / Math.max(hz, 0.01));
  o.name = 'outline';
  mesh.add(o);
  return o;
}

// Blob shadow: a soft dark ellipse on the ground under an object.
const shadowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.65, 'rgba(0,0,0,0.4)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  return t;
})();
const shadowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
export function blobShadow(rx: number, rz = rx) {
  const m = new THREE.Mesh(shadowGeo, shadowMat);
  m.scale.set(rx * 2, 1, rz * 2);
  m.renderOrder = 1;
  return m;
}

// shared unit geometries; meshes scale them to size
export const GEO = {
  sphere: new THREE.SphereGeometry(1, 10, 8),
  sphereLo: new THREE.SphereGeometry(1, 7, 5),
  capsule: new THREE.CapsuleGeometry(0.5, 1, 3, 8),   // total height 2, radius 0.5
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 10),
  cylLo: new THREE.CylinderGeometry(1, 1, 1, 6),
  cone: new THREE.ConeGeometry(1, 1, 10),
  cone4: new THREE.ConeGeometry(1, 1, 4),
  ico: new THREE.IcosahedronGeometry(1, 0),
  dodeca: new THREE.DodecahedronGeometry(1, 0),
  torus: new THREE.TorusGeometry(1, 0.25, 6, 14),
  plane: new THREE.PlaneGeometry(1, 1),
};

export function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  return m;
}
