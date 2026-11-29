// The "cheap camera" look: the whole frame is drawn into an off-screen image first,
// then one full-screen shader turns it into footage from an old body camera:
//   dirty crushed blacks, cold washed-out color, grain, scanlines, color fringing at the edges,
//   random interference (rows of the picture jump sideways), brightness dips,
//   and when you are hurt the view narrows into a dark tunnel and goes blurry.
import * as THREE from './three.min.js';

const frag = `
precision highp float;
uniform sampler2D tDiffuse;
uniform vec2 res;
uniform float time, exposure, hurt, low, glitch, dark, flick;
varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

vec3 aces(vec3 x) {           // filmic tone curve (Narkowicz fit)
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

vec3 sampleRGB(vec2 uv, float ca) {
  vec2 d = (uv - 0.5) * ca;
  return vec3(texture2D(tDiffuse, uv + d).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - d).b);
}

void main() {
  vec2 uv = vUv;
  // interference: bands of rows shift sideways, plus a slight vertical jitter
  float band = floor(uv.y * 48.0 + floor(time * 24.0) * 3.0);
  float on = step(1.0 - glitch * 0.45, hash(vec2(band, floor(time * 18.0))));
  uv.x += (hash(vec2(band, time)) - 0.5) * 0.08 * glitch * on;
  uv.y += (hash(vec2(floor(time * 30.0), 1.0)) - 0.5) * 0.004 * glitch;

  float r = length((vUv - 0.5) * vec2(res.x / res.y, 1.0));
  float ca = 0.003 + r * 0.008 + hurt * 0.025 + glitch * 0.02;
  vec3 c = sampleRGB(uv, ca);
  // blur when hurt: a few taps around the pixel
  float br = hurt * 0.006 + low * 0.003;
  if (br > 0.0005) {
    vec3 s = c;
    s += sampleRGB(uv + vec2(br, 0.0), ca); s += sampleRGB(uv - vec2(br, 0.0), ca);
    s += sampleRGB(uv + vec2(0.0, br), ca); s += sampleRGB(uv - vec2(0.0, br), ca);
    c = s / 5.0;
  }

  c = aces(c * exposure * (1.0 - flick));
  c = pow(c, vec3(1.0 / 2.2));

  // grade: washed-out, cold, dirty blacks
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(c, vec3(l), 0.38 + low * 0.3);
  c *= vec3(0.86, 0.97, 0.95);
  c = max(c - 0.015, 0.0) * 1.04;
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.35);           // a little more contrast

  // purple darkness (shaft) creeping in from the edges
  c = mix(c, vec3(0.16, 0.02, 0.3), dark * smoothstep(0.25, 0.85, r) * 0.9);

  // tunnel vision: the edges go black, more with damage and low health
  float tunnel = 1.05 - low * 0.32 - hurt * 0.3;
  c *= smoothstep(tunnel, tunnel - 0.7, r);
  c = mix(c, vec3(0.25, 0.0, 0.02), hurt * smoothstep(0.2, 0.7, r) * 0.6);

  // scanlines, grain, and a rolling brighter bar like an old sensor
  c += (hash(floor(vUv * res) + fract(time * 7.0) * 100.0) - 0.5) * (0.07 + glitch * 0.15);
  c *= 1.0 + 0.05 * smoothstep(0.0, 0.05, 0.05 - abs(fract(vUv.y * 0.5 - time * 0.07) - 0.5));
  // rare hard dropouts during strong interference: white noise rows
  c = mix(c, vec3(hash(vec2(vUv.y * 300.0, time))), on * glitch * 0.25 * step(0.85, hash(vec2(band, 7.0))));
  // ordered dithering and fewer color steps: the retro pixel palette look
  vec2 pp = floor(vUv * res);
  float bay = mod(pp.x, 2.0) * 2.0 + mod(pp.y, 2.0) * 3.0 - mod(pp.x, 2.0) * mod(pp.y, 2.0) * 4.0;   // 2x2 Bayer: 0,2,3,1
  c = floor(c * 28.0 + bay / 4.0 + 0.3) / 28.0;
  gl_FragColor = vec4(c, 1.0);
}`;

export class CamFx {
  constructor(renderer) {
    this.renderer = renderer;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: true, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter });
    this.mat = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: this.rt.texture }, res: { value: new THREE.Vector2(1, 1) }, time: { value: 0 },
        exposure: { value: 1 }, hurt: { value: 0 }, low: { value: 0 }, glitch: { value: 0 }, dark: { value: 0 }, flick: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: frag, depthTest: false, depthWrite: false,
    });
    this.scene = new THREE.Scene();
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); q.frustumCulled = false; this.scene.add(q);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.burst = 0; this.nextGlitch = 4; this.flickT = 0;
  }
  setSize(w, h) { this.rt.setSize(w, h); this.mat.uniforms.res.value.set(w, h); }

  // hurt: 0..1 fresh damage, low: 0..1 how close to death, near: 0..1 interference from monsters close by
  update(dt, time, { hurt = 0, low = 0, near = 0, dark = 0, exposure = 1 }) {
    const u = this.mat.uniforms;
    // random short bursts of interference, more often when something is near
    this.nextGlitch -= dt * (1 + near * 6);
    if (this.nextGlitch <= 0) { this.burst = 0.12 + Math.random() * 0.35; this.burstK = 0.3 + Math.random() * 0.7; this.nextGlitch = 5 + Math.random() * 12; }
    if (this.burst > 0) this.burst -= dt;
    const g = Math.max(this.burst > 0 ? this.burstK : 0, near * 0.35 * (0.5 + 0.5 * Math.sin(time * 23.0)), hurt * 0.8);
    // brightness dips, like the sensor losing power
    this.flickT -= dt;
    if (this.flickT <= 0) { this.flickT = 0.05 + Math.random() * 0.15; u.flick.value = Math.random() < 0.06 + near * 0.2 ? 0.35 + Math.random() * 0.4 : Math.random() * 0.04; }
    u.time.value = time; u.hurt.value = hurt; u.low.value = low; u.glitch.value = g; u.dark.value = dark; u.exposure.value = exposure;
  }
  pulse(k = 1) { this.burst = 0.25; this.burstK = k; }

  begin() { this.renderer.setRenderTarget(this.rt); this.renderer.clear(); }
  end() { this.renderer.setRenderTarget(null); this.renderer.render(this.scene, this.cam); }
}
