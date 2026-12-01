// Rendering: isometric orthographic camera, physically based light (sun with soft shadow maps,
// hemisphere fill, a small pool of point lights for fire, magic and shots), fog, and post effects:
// ambient occlusion (GTAO), bloom, color grading with vignette and grain, then ACES tone mapping.
// Three quality levels; the game steps down by itself when the frame rate stays low.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { FXAAPass } from 'three/examples/jsm/postprocessing/FXAAPass.js';
import { PAL } from './palette';
import { makeAtlas, NT } from './textures';

const YAW = Math.PI / 4;
const PITCH = THREE.MathUtils.degToRad(34);
const DIST = 300;

export let renderer: THREE.WebGLRenderer;
export const scene = new THREE.Scene();
export const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 900);

export const cam = {
  target: new THREE.Vector3(), goal: new THREE.Vector3(),
  viewH: 30, viewGoal: 30,
  shake: 0, flash: 0, hurt: 0, gold: 0, shakeOn: true,
};

const fwd = new THREE.Vector3(-Math.sin(YAW) * Math.cos(PITCH), -Math.sin(PITCH), -Math.cos(YAW) * Math.cos(PITCH));
const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
const up = new THREE.Vector3().crossVectors(right, fwd).normalize();
export const CAM_FWD_FLAT = new THREE.Vector2(fwd.x, fwd.z).normalize();
export const CAM_RIGHT_FLAT = new THREE.Vector2(right.x, right.z).normalize();

// ---------- quality ----------
export type Quality = 'low' | 'medium' | 'high';
// MSAA on the half-float post buffer washed the frame out, so edges are smoothed with FXAA instead
const QS: Record<Quality, { ratio: number; shadow: number; ao: number; bloomScale: number; fxaa: boolean; points: number }> = {
  low: { ratio: 1, shadow: 1024, ao: 0, bloomScale: 0.5, fxaa: false, points: 3 },
  medium: { ratio: 1.5, shadow: 1024, ao: 0.5, bloomScale: 0.5, fxaa: true, points: 4 },
  high: { ratio: 2, shadow: 2048, ao: 1, bloomScale: 1, fxaa: true, points: 4 },
};
export let quality: Quality = 'high';
export function autoQuality(): Quality {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const mobile = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
  if ((nav.deviceMemory && nav.deviceMemory <= 3) || (navigator.hardwareConcurrency || 8) <= 4) return 'low';
  return mobile ? 'medium' : 'high';
}

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(0xbfe6ff, 0x7a6a4a, 1.25);
const sun = new THREE.DirectionalLight(0xfff0d8, 2.7);
const SUN_DIR = new THREE.Vector3(-0.55, 1, 0.35).normalize();   // updated by the time of day
let points: THREE.PointLight[] = [];

export interface LightSrc { x: number; y: number; z: number; color: number; intensity: number; dist: number; flicker: number; on: boolean; }
const sources: LightSrc[] = [];
export function addLight(s: Omit<LightSrc, 'on'>) { const l = { ...s, on: true }; sources.push(l); return l; }
export function removeLight(l: LightSrc) { const i = sources.indexOf(l); if (i >= 0) sources.splice(i, 1); }
interface Flash { x: number; y: number; z: number; color: number; intensity: number; t: number; dur: number; dist: number; }
const flashes: Flash[] = [];
// a short burst of light at a hit, shot or explosion
export function flashLight(x: number, y: number, z: number, color: number, intensity = 30, dur = 0.15, dist = 12) {
  if (flashes.length >= 4) flashes.shift();
  flashes.push({ x, y, z, color, intensity, t: 0, dur, dist });
}

// ---------- moods: light and color grade per place ----------
export interface Mood { sun: number; sunI: number; sky: number; ground: number; hemiI: number; fog: number; contrast: number; sat: number; shadow: number; high: number; }
export const MOODS: Record<string, Mood> = {
  tropic: { sun: 0xfff0d8, sunI: 2.7, sky: 0xbfe6ff, ground: 0x7a6a4a, hemiI: 1.25, fog: 0x9ad8f0, contrast: 1.08, sat: 1.18, shadow: 0x2a3a6a, high: 0xfff2d8 },
  volcano: { sun: 0xffb070, sunI: 2.3, sky: 0xd08a6a, ground: 0x4a2a1a, hemiI: 1.0, fog: 0x8a5a4a, contrast: 1.15, sat: 1.1, shadow: 0x3a0a1a, high: 0xffd0a0 },
  drowned: { sun: 0xa0d0ff, sunI: 1.9, sky: 0x7ab0c0, ground: 0x2a3a40, hemiI: 1.1, fog: 0x5a8a96, contrast: 1.1, sat: 0.85, shadow: 0x0a2a3a, high: 0xd0f0ff },
  swamp: { sun: 0xd8f0a0, sunI: 2.0, sky: 0xa0c08a, ground: 0x3a4a2a, hemiI: 1.1, fog: 0x8aa07a, contrast: 1.05, sat: 0.95, shadow: 0x1a2a1a, high: 0xf0ffd0 },
  royal: { sun: 0xffe0a0, sunI: 2.8, sky: 0xd0e0ff, ground: 0x8a7a5a, hemiI: 1.2, fog: 0xc0d0e8, contrast: 1.08, sat: 1.12, shadow: 0x2a2a5a, high: 0xfff0c0 },
  storm: { sun: 0x9090c0, sunI: 1.2, sky: 0x5a5a7a, ground: 0x2a2a3a, hemiI: 0.9, fog: 0x4a4a66, contrast: 1.1, sat: 0.7, shadow: 0x0a0a2a, high: 0xc0c0e0 },
};
const mood = { ...MOODS.tropic };
let moodGoal: Mood = MOODS.tropic;
export function setMood(name: string) { moodGoal = MOODS[name] ?? MOODS.tropic; }
const ca = new THREE.Color(), cb = new THREE.Color();
function lerpHex(a: number, b: number, k: number) { return ca.setHex(a).lerp(cb.setHex(b), k).getHex(); }

// ---------- time of day ----------
// clock in hours (0..24). Day: the sun crosses the sky; night: a cold moon, and fires and lamps matter.
export const day = { clock: 9, light: 1 };
export const NIGHT = { value: 0 };     // 0 day .. 1 night, used by shaders (windows glow)
function sky() {
  const a = (day.clock - 6) / 12 * Math.PI;            // 0 at 6:00, PI at 18:00
  const elev = Math.sin(a);
  const light = smooth(-0.12, 0.3, elev);              // 1 in daylight
  day.light = light; NIGHT.value = 1 - light;
  // sun from east to west; the moon stays high so night shadows stay readable
  const az = a - Math.PI / 2;
  if (light > 0.02) SUN_DIR.set(Math.sin(az) * 0.8 - 0.3, Math.max(0.45, elev + 0.2), 0.5).normalize();
  else SUN_DIR.set(0.4, 1, -0.3).normalize();
  const dusk = Math.max(0, 1 - Math.abs(elev) * 3) * light;
  return { light, dusk };
}
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- post effects ----------
let composer: EffectComposer | null = null, bloom: UnrealBloomPass, grade: ShaderPass;
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null }, time: { value: 0 }, res: { value: new THREE.Vector2(1, 1) },
    contrast: { value: 1.08 }, saturation: { value: 1.15 },
    shadowTint: { value: new THREE.Color(0x2a3a6a) }, highTint: { value: new THREE.Color(0xfff2d8) },
    flash: { value: 0 }, hurt: { value: 0 }, gold: { value: 0 }, grain: { value: 0.035 }, vignette: { value: 0.4 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float time, contrast, saturation, flash, hurt, gold, grain, vignette; uniform vec2 res;
    uniform vec3 shadowTint, highTint; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      // grade in linear light: tint shadows and highlights, then saturation and contrast around mid gray
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      vec3 tint = mix(shadowTint / max(0.001, dot(shadowTint, vec3(0.333))), highTint / max(0.001, dot(highTint, vec3(0.333))), smoothstep(0.02, 0.5, l));
      c *= mix(vec3(1.0), tint, 0.25);
      c = mix(vec3(l), c, saturation);
      c = max(vec3(0.0), (c - 0.18) * contrast + 0.18);
      // vignette and the red / gold edges for damage and big loot
      vec2 d = vUv - 0.5; d.x *= res.x / res.y * 0.7;
      float v = smoothstep(0.35, 0.95, length(d));
      c *= 1.0 - v * vignette;
      c = mix(c, vec3(0.6, 0.02, 0.04), v * hurt);
      c = mix(c, vec3(1.2, 0.8, 0.15), v * gold * 0.7);
      c += flash * 0.5;
      // fine film grain, stronger in the light
      c += (hash(vUv * res + fract(time * 7.0) * 100.0) - 0.5) * grain * (0.25 + l);
      gl_FragColor = vec4(c, 1.0);
    }`,
};

export function initGfx(canvas: HTMLCanvasElement, q: Quality) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.localClippingEnabled = true;

  scene.fog = new THREE.Fog(MOODS.tropic.fog, DIST, DIST + 100);
  scene.background = new THREE.Color(MOODS.tropic.fog);
  sun.castShadow = true;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  scene.add(hemi, sun, sun.target);
  setQuality(q);
  addEventListener('resize', resize);
}

export function setQuality(q: Quality) {
  quality = q;
  const S = QS[q];
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, S.ratio));
  sun.shadow.mapSize.set(S.shadow, S.shadow);
  if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  // the point light pool has a fixed size, so shaders never recompile while playing
  for (const p of points) scene.remove(p);
  points = Array.from({ length: S.points }, () => { const p = new THREE.PointLight(0xffffff, 0, 12, 2); scene.add(p); return p; });
  buildComposer();
}

function buildComposer() {
  const S = QS[quality];
  composer?.dispose();
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType });
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  if (S.ao > 0) {
    const gtao = new GTAOPass(scene, camera, size.x, size.y);
    gtao.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.4, thickness: 2.5, scale: 1.2, samples: S.ao < 1 ? 8 : 12 });
    gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: S.ao < 1 ? 8 : 16 });
    gtao.blendIntensity = 0.9;
    // medium quality computes AO at half resolution
    const set = gtao.setSize.bind(gtao);
    gtao.setSize = (w: number, h: number) => set(Math.round(w * S.ao), Math.round(h * S.ao));
    composer.addPass(gtao);
  }
  bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.5, 0.45, 0.95);
  const bset = bloom.setSize.bind(bloom);
  bloom.setSize = (w: number, h: number) => bset(Math.round(w * S.bloomScale), Math.round(h * S.bloomScale));
  composer.addPass(bloom);
  grade = new ShaderPass(GradeShader);
  composer.addPass(grade);
  if (S.fxaa) composer.addPass(new FXAAPass());
  composer.addPass(new OutputPass());
  resize();
}

export function resize() {
  if (!composer) return;
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(w, h);
  const ds = renderer.getDrawingBufferSize(new THREE.Vector2());
  grade.uniforms.res.value.set(ds.x, ds.y);
}

export function updateCamera(dt: number) {
  const k = 1 - Math.exp(-dt * 6);
  cam.target.lerp(cam.goal, k);
  cam.viewH += (cam.viewGoal - cam.viewH) * (1 - Math.exp(-dt * 3));
  cam.shake = Math.max(0, cam.shake - dt * 2.2);
  cam.flash = Math.max(0, cam.flash - dt * 5);
  cam.hurt = Math.max(0, cam.hurt - dt * 1.4);
  cam.gold = Math.max(0, cam.gold - dt * 0.8);

  const aspect = innerWidth / innerHeight, hh = cam.viewH / 2;
  camera.left = -hh * aspect; camera.right = hh * aspect; camera.top = hh; camera.bottom = -hh;
  camera.updateProjectionMatrix();
  const t = cam.target.clone();
  if (cam.shakeOn && cam.shake > 0) {
    const s = cam.shake * cam.shake * 1.4;
    t.addScaledVector(right, (Math.random() - 0.5) * s).addScaledVector(up, (Math.random() - 0.5) * s);
  }
  camera.position.copy(t).addScaledVector(fwd, -DIST);
  camera.lookAt(t);

  // light and grade blend toward the mood of the place
  const m = 1 - Math.exp(-dt * 1.2);
  for (const key of ['sun', 'sky', 'ground', 'fog', 'shadow', 'high'] as const) mood[key] = lerpHex(mood[key], moodGoal[key], m);
  for (const key of ['sunI', 'hemiI', 'contrast', 'sat'] as const) mood[key] += (moodGoal[key] - mood[key]) * m;
  const { light, dusk } = sky();
  sun.color.setHex(mood.sun).lerp(ca.setHex(0xff8a4a), dusk * 0.6).lerp(cb.setHex(0x8aa8ff), 1 - light);
  sun.intensity = mood.sunI * light + 0.55 * (1 - light);
  hemi.color.setHex(mood.sky).lerp(ca.setHex(0x1a2a50), 1 - light);
  hemi.groundColor.setHex(mood.ground).lerp(ca.setHex(0x0a0a14), 1 - light);
  hemi.intensity = mood.hemiI * (0.3 + 0.7 * light);
  const fog = scene.fog as THREE.Fog;
  fog.color.setHex(mood.fog).lerp(ca.setHex(0xff9a6a), dusk * 0.35).lerp(cb.setHex(0x0b1226), 1 - light);
  (scene.background as THREE.Color).copy(fog.color);
  // fog starts near the middle of the screen and swallows the top edge
  fog.near = DIST + cam.viewH * 0.1; fog.far = DIST + cam.viewH * 2.6;

  // the sun's shadow box follows the view, snapped to whole shadow texels so edges do not crawl
  const S = QS[quality];
  const R = cam.viewH * 0.5 * Math.max(aspect, 1) * 1.2 + 6;
  const sc = sun.shadow.camera;
  sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 300;
  sc.updateProjectionMatrix();
  const texel = (2 * R) / S.shadow;
  const lz = SUN_DIR.clone().negate(), lx = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), lz).normalize(), ly = new THREE.Vector3().crossVectors(lz, lx);
  const g = cam.target;
  const px = Math.round(g.dot(lx) / texel) * texel, py = Math.round(g.dot(ly) / texel) * texel, pz = g.dot(lz);
  const snapped = new THREE.Vector3().addScaledVector(lx, px).addScaledVector(ly, py).addScaledVector(lz, pz);
  sun.target.position.copy(snapped);
  sun.position.copy(snapped).addScaledVector(SUN_DIR, 150);
}

export function shake(a: number) { cam.shake = Math.min(1.2, Math.max(cam.shake, a)); }

function updateLights(dt: number, time: number) {
  for (let i = flashes.length - 1; i >= 0; i--) { flashes[i].t += dt; if (flashes[i].t >= flashes[i].dur) flashes.splice(i, 1); }
  const n = points.length, nf = Math.min(flashes.length, Math.max(1, n - 3));
  // the light sources nearest to the view get the remaining lights
  const g = cam.target, reach = cam.viewH * 1.2 + 10;
  const near = sources.filter(s => s.on && Math.abs(s.x - g.x) < reach && Math.abs(s.z - g.z) < reach)
    .sort((a, b) => (a.x - g.x) ** 2 + (a.z - g.z) ** 2 - ((b.x - g.x) ** 2 + (b.z - g.z) ** 2));
  for (let i = 0; i < n; i++) {
    const p = points[i];
    if (i < nf) {
      const f = flashes[flashes.length - 1 - i], k = 1 - f.t / f.dur;
      p.position.set(f.x, f.y, f.z); p.color.setHex(f.color); p.intensity = f.intensity * k * k; p.distance = f.dist;
      continue;
    }
    const s = near[i - nf];
    if (!s) { p.intensity = 0; continue; }
    // flicker: two sines and a little noise
    const fl = 1 + s.flicker * (Math.sin(time * 11 + s.x) * 0.15 + Math.sin(time * 23 + s.z) * 0.1 + (Math.random() - 0.5) * 0.12);
    p.position.set(s.x, s.y, s.z); p.color.setHex(s.color); p.intensity = s.intensity * fl; p.distance = s.dist;
  }
}

export function render(time: number, dt = 0.016) {
  updateLights(dt, time);
  const u = grade.uniforms;
  u.time.value = time; u.flash.value = cam.flash; u.hurt.value = cam.hurt; u.gold.value = cam.gold;
  u.contrast.value = mood.contrast; u.saturation.value = mood.sat;
  (u.shadowTint.value as THREE.Color).setHex(mood.shadow).lerp(ca.setHex(0x0a1a5a), NIGHT.value); (u.highTint.value as THREE.Color).setHex(mood.high).lerp(cb.setHex(0xa0c0ff), NIGHT.value * 0.6);
  TIME.value = time;
  composer!.render(dt);
}

const tmp = new THREE.Vector3();
export function toScreen(p: THREE.Vector3, out: { x: number; y: number }) {
  tmp.copy(p).project(camera);
  out.x = (tmp.x * 0.5 + 0.5) * innerWidth;
  out.y = (-tmp.y * 0.5 + 0.5) * innerHeight;
  return tmp.z < 1;
}

// ---------- frame rate watch: step quality down when it stays low ----------
let fpsT = 0, fpsN = 0, lowWindows = 0;
export let lastFps = 60;
export function watchFps(dt: number, onDrop: (q: Quality) => void) {
  fpsT += dt; fpsN++;
  if (fpsT < 4) return;
  lastFps = fpsN / fpsT; fpsT = 0; fpsN = 0;
  lowWindows = lastFps < 50 ? lowWindows + 1 : 0;
  if (lowWindows >= 2 && quality !== 'low') {
    lowWindows = 0;
    const q: Quality = quality === 'high' ? 'medium' : 'low';
    setQuality(q); onDrop(q);
  }
}

// ---------- materials ----------

const atlas = makeAtlas();
export const TIME = { value: 0 };

// Shared world material: vertex colors times a pixel texture tile from the atlas, projected from
// world space along the dominant axis of the surface (triplanar without blending, so pixels stay crisp).
// The tile is chosen per vertex by the `tex` attribute.
function triplanar(m: THREE.MeshStandardMaterial) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uAtlas = { value: atlas };
    sh.uniforms.uNight = NIGHT;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float tex;\nflat varying float vTex;\nvarying vec3 vWP;\nvarying vec3 vWN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTex = tex;\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uAtlas;\nuniform float uNight;\nflat varying float vTex;\nvarying vec3 vWP;\nvarying vec3 vWN;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (abs(vTex - 12.0) < 0.5) totalEmissiveRadiance += vec3(1.0, 0.62, 0.25) * 2.2 * uNight * texd;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 an = abs(vWN);
        vec2 tuv = (an.x > an.y && an.x > an.z) ? vWP.zy : ((an.y > an.z) ? vWP.xz : vWP.xy);
        tuv = clamp(fract(tuv * 0.5), 0.5 / 32.0, 1.0 - 0.5 / 32.0);
        float texd = texture2D(uAtlas, vec2((vTex + tuv.x) / ${NT}.0, tuv.y)).r * 1.25;
        diffuseColor.rgb *= texd;`);
  };
  m.customProgramCacheKey = () => 'triplanar2';
  return m;
}
export const vcMat = triplanar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0 }));
// clones lose the shader hooks; the cut-in-half effect puts them back with this
export function copyShaderHooks(from: THREE.Material, to: THREE.Material) {
  to.onBeforeCompile = from.onBeforeCompile;
  to.customProgramCacheKey = from.customProgramCacheKey;
}

const matCache = new Map<string, THREE.MeshStandardMaterial>();
export function mat(color: number, o: { emissive?: number; ei?: number; rough?: number; metal?: number; side?: THREE.Side } = {}) {
  const key = [color, o.emissive ?? -1, o.ei ?? 1, o.rough ?? 0.7, o.metal ?? 0, o.side ?? 0].join(':');
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.7, metalness: o.metal ?? 0, side: o.side ?? THREE.FrontSide });
    if (o.emissive !== undefined) { m.emissive = new THREE.Color(o.emissive); m.emissiveIntensity = o.ei ?? 1; }
    matCache.set(key, m);
  }
  return m;
}
// a bright self-lit color that blooms (fire, magic, lava, eyes)
export const glow = (color: number, strength = 4) => mat(0x000000, { emissive: color, ei: strength });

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

// Outline: a slightly bigger dark copy drawn from the inside (BackSide), same thickness on every axis.
export function outline(mesh: THREE.Mesh, t = 0.03) {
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

export const GEO = {
  sphere: new THREE.SphereGeometry(1, 16, 12),
  sphereLo: new THREE.SphereGeometry(1, 8, 6),
  capsule: new THREE.CapsuleGeometry(0.5, 1, 4, 12),
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 14),
  cylLo: new THREE.CylinderGeometry(1, 1, 1, 7),
  cone: new THREE.ConeGeometry(1, 1, 12),
  cone4: new THREE.ConeGeometry(1, 1, 4),
  ico: new THREE.IcosahedronGeometry(1, 0),
  dodeca: new THREE.DodecahedronGeometry(1, 0),
  torus: new THREE.TorusGeometry(1, 0.25, 8, 18),
  plane: new THREE.PlaneGeometry(1, 1),
};

export function mesh(geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.scale.set(sx, sy, sz);
  return o;
}

// every mesh in this object casts and/or receives shadows (outlines excluded)
export function shadows(o: THREE.Object3D, cast = true, receive = true) {
  o.traverse(c => {
    const m = c as THREE.Mesh;
    if (!m.isMesh || m.name === 'outline') return;
    m.castShadow = cast; m.receiveShadow = receive;
  });
}
