// Everything that draws: renderer, bloom, arena, fighters (VRM or capsules), ability effects, camera.
// It reads the match state and never changes it.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CONFIG } from './config.js';
import { hasFlag } from './fighter.js';
import { loadCharacter } from './character.js';

const CAM = CONFIG.CAMERA;
const deg = Math.PI / 180;
const QUALITY = {
  low:    { ratio: 1,    shadows: false, shadowSize: 512,  bloom: false, aa: false },
  medium: { ratio: 1.25, shadows: true,  shadowSize: 1024, bloom: true,  aa: false },
  high:   { ratio: 1.75, shadows: true,  shadowSize: 2048, bloom: true,  aa: true },
};

export function createView(canvas, quality = 'medium') {
  let Q = QUALITY[quality] || QUALITY.medium;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: Q.aa, powerPreference: 'high-performance' });
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0b0f24, 35, 110);
  const camera = new THREE.PerspectiveCamera(CAM.FOV, 1, 0.1, 300);

  scene.add(makeSky());
  const hemi = new THREE.HemisphereLight(0xa8b8ff, 0x201238, 1.0);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1dd, 2.3);
  sun.position.set(9, 18, 7);
  const s = sun.shadow.camera;
  s.left = s.bottom = -16; s.right = s.top = 16; s.near = 1; s.far = 45;
  sun.shadow.bias = -0.0004;
  scene.add(sun);

  const arena = makeArena();
  scene.add(arena.group);

  // post-processing: bloom makes emissive effects glow
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.75, 0.55, 0.82);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  function applyQuality(q) {
    Q = QUALITY[q] || Q;
    renderer.setPixelRatio(Math.min(devicePixelRatio, Q.ratio));
    renderer.shadowMap.enabled = Q.shadows;
    sun.castShadow = Q.shadows;
    sun.shadow.mapSize.set(Q.shadowSize, Q.shadowSize);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    bloom.enabled = Q.bloom;
    scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
    resize();
  }

  const fighters = [makeFighterView(scene, 0x3d8bff), makeFighterView(scene, 0xff4a5a)];
  const fx = makeFx(scene);
  const ents = makeEntities(scene);

  const cam = { yaw: 0, pos: new THREE.Vector3(0, 6, 12), look: new THREE.Vector3(), shake: 0, zoom: 0 };

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    // the bloom works at half resolution: much cheaper on phones
    bloom.resolution.set(w / 2, h / 2);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  applyQuality(quality);

  function snapCamera(p, b) {
    cam.yaw = Math.atan2(p.x - b.x, p.z - b.z) + CAM.SIDE_ANGLE * deg;
    updateCamera(p, b, 1, true);
  }

  function updateCamera(p, b, dt, snap = false) {
    // a fighter in another dimension or fallen far is ignored by the camera
    const pv = p.st?.pocket > 0 ? b : p, bv = b.st?.pocket > 0 ? p : b;
    const py = Math.max(-3, pv.y), by = Math.max(-3, bv.y);
    const gap = Math.hypot(pv.x - bv.x, pv.z - bv.z);
    if (gap > 1.2) {
      const want = Math.atan2(pv.x - bv.x, pv.z - bv.z) + CAM.SIDE_ANGLE * deg;
      let d = want - cam.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      cam.yaw += snap ? d : d * Math.min(1, CAM.YAW_SPEED * dt);
    }
    const narrow = Math.max(1, 1.4 / camera.aspect);
    const dist = Math.min(CAM.MAX_DIST, CAM.MIN_DIST + gap * CAM.DIST_PER_GAP) * narrow * (1 - cam.zoom * 0.35);
    const mid = new THREE.Vector3((pv.x + bv.x) / 2, Math.max(0, (py + by) / 2) + 1, (pv.z + bv.z) / 2);
    const want = new THREE.Vector3(mid.x + Math.sin(cam.yaw) * dist, mid.y + CAM.HEIGHT + dist * CAM.HEIGHT_PER_DIST, mid.z + Math.cos(cam.yaw) * dist);
    const k = snap ? 1 : Math.min(1, CAM.FOLLOW_SPEED * dt);
    cam.pos.lerp(want, k);
    cam.look.lerp(mid, k);
    camera.position.copy(cam.pos);
    if (cam.shake > 0.001) {
      camera.position.x += (Math.random() - 0.5) * cam.shake;
      camera.position.y += (Math.random() - 0.5) * cam.shake;
      cam.shake *= Math.exp(-CAM.SHAKE_DECAY * dt);
    }
    cam.zoom = Math.max(0, cam.zoom - dt * 1.5);
    camera.lookAt(cam.look);
  }

  function cameraAxes() {
    return { fx: -Math.sin(cam.yaw), fz: -Math.cos(cam.yaw), rx: Math.cos(cam.yaw), rz: -Math.sin(cam.yaw) };
  }

  // the screen tint during stopped time and domains, as a CSS filter (cheap)
  let filter = '';
  function setFilter(f) { if (f !== filter) { filter = f; canvas.style.filter = f; } }

  function render(m, dt, time, info) {
    const [p, b] = m.fighters;
    const viewer = p;   // the player is the one who can be fooled by a hypnosis
    for (const f of m.fighters) fighters[f.idx].sync(f, m, dt, time, info, viewer);
    ents.sync(m, dt, time, viewer);
    arena.sync(m, time);
    fx.update(dt);
    updateCamera(p, b, dt);

    let f = '';
    if (m.timeStop) f = 'grayscale(0.9) contrast(1.25) brightness(0.9)';
    else if (m.areas.some(a => a.kind === 'domain')) f = 'saturate(1.3) contrast(1.1)';
    setFilter(f);

    if (bloom.enabled) composer.render(dt); else renderer.render(scene, camera);
  }

  // one-shot effects for match events
  function onEvent(e, m) {
    const col = e.ab?.params?.color || e.color || '#ffffff';
    switch (e.type) {
      case 'hit': fx.sparks(e.who.x, (e.who.y || 0) + 1.2, e.who.z, e.heavy ? 18 : 8, e.heavy ? '#fff2b0' : '#ffe8c0'); break;
      case 'impact': fx.sparks(e.x, e.y, e.z, 6, e.color); break;
      case 'strike': fx.arc(e.who, e.range, e.arc, e.color || '#ffffff'); break;
      case 'blast': fx.ring(e.x, 0.05, e.z, e.r, e.color || '#ffffff', 0.45); fx.sparks(e.x, 0.6, e.z, 10, e.color || '#fff'); break;
      case 'explode': fx.boom(e.x, e.y, e.z, e.r || 2, '#ff9a3a'); cam.shake = Math.max(cam.shake, 0.35); break;
      case 'teleport': fx.puff(e.from.x, 1, e.from.z, col); fx.puff(e.who.x, 1, e.who.z, col); break;
      case 'swap': fx.puff(e.who.x, 1, e.who.z, col); fx.puff(e.other.x, 1, e.other.z, col); break;
      case 'timestop': fx.wave(e.who.x, 1, e.who.z, 30, '#ffe66a', 1.2); cam.zoom = 1; break;
      case 'timeResume': fx.wave(m.fighters[0].x, 1, m.fighters[0].z, 4, '#ffffff', 0.3); break;
      case 'domain': fx.wave(e.who.x, 1, e.who.z, e.ab.params.radius, col, 0.6); cam.zoom = 1; break;
      case 'rewind': fx.wave(e.who.x, 1, e.who.z, 6, '#c87aff', 0.5); fx.puff(e.who.x, 1, e.who.z, '#c87aff'); break;
      case 'reflect': fx.ring(e.x, 1.1, e.z, 1.2, '#ffffff', 0.25, true); break;
      case 'deflect': case 'blocked': case 'phase': case 'dodge': case 'miss':
        fx.ring(e.who.x, 1.1, e.who.z, 0.9, '#8ad8ff', 0.2, true); break;
      case 'autododge': fx.puff(e.who.x, 1, e.who.z, '#ffffff'); break;
      case 'summon': fx.puff(e.who.x, 0.5, e.who.z, col); break;
      case 'pocket': fx.wave(e.victim.x, 1, e.victim.z, 2, '#ff8a3a', 0.4); break;
      case 'pocketOut': fx.puff(e.who.x, 2, e.who.z, '#ff8a3a'); break;
      case 'returnByDeath': fx.wave(e.who.x, 1, e.who.z, 30, '#4a2a8a', 1.0); break;
      case 'illusion': fx.puff(e.who.x, 1, e.who.z, '#9aff8a'); break;
      case 'slash': fx.slash(e.x, e.y, e.z); break;
      case 'charge': break;
      case 'ringout': cam.shake = Math.max(cam.shake, 0.3); break;
      case 'windup': fx.ring(e.who.x, 0.06, e.who.z, 1.3, col, e.ab.windup + 0.1); break;
    }
  }

  return {
    render, snapCamera, cameraAxes, renderer, onEvent, applyQuality,
    shake: a => { cam.shake = Math.max(cam.shake, a); },
    setColors(colors) { colors.forEach((c, i) => fighters[i].setColor(c)); },
    async loadModels(manifest, base, onProgress) {
      const urls = [manifest.player, manifest.bot];
      for (let i = 0; i < 2; i++) {
        try {
          const ch = await loadCharacter(base + urls[i], { tint: i === 1 ? manifest.botTint : null, clips: manifest.animations || {}, base });
          fighters[i].setCharacter(ch);
        } catch (e) { console.warn('model not loaded, capsules stay', e); }
        onProgress && onProgress((i + 1) / 2);
      }
      if (manifest.arena) await arena.loadModel(base + manifest.arena).catch(e => console.warn('arena not loaded', e));
    },
    toScreen(x, y, z) {
      const v = new THREE.Vector3(x, y, z).project(camera);
      return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, visible: v.z < 1 };
    },
  };
}

// ---------- shared helpers ----------

const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, toneMapped: false });

// ---------- sky and arena ----------

function makeSky() {
  const geo = new THREE.SphereGeometry(200, 32, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 p;
      float h(vec3 q){ return fract(sin(dot(q, vec3(12.9898,78.233,37.719))) * 43758.5453); }
      void main(){
        vec3 n = normalize(p); float y = n.y;
        vec3 top = vec3(0.05,0.07,0.2), mid = vec3(0.34,0.17,0.42), low = vec3(0.02,0.03,0.1);
        vec3 c = y > 0. ? mix(mid, top, smoothstep(0., .55, y)) : mix(mid, low, smoothstep(0., .35, -y));
        // a soft nebula band
        c += vec3(0.25,0.12,0.35) * smoothstep(0.35, 0., abs(y - 0.18 + 0.1*sin(n.x*3.))) * 0.35;
        // stars
        vec3 g = floor(n * 220.);
        float s = step(0.9965, h(g)) * smoothstep(0.05, 0.3, y);
        c += vec3(s);
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  return new THREE.Mesh(geo, mat);
}

function makeArena() {
  const g = new THREE.Group();
  const R = CONFIG.ARENA_RADIUS;

  const cv = document.createElement('canvas');
  cv.width = cv.height = 1024;
  const x = cv.getContext('2d');
  const grd = x.createRadialGradient(512, 512, 40, 512, 512, 512);
  grd.addColorStop(0, '#454a78'); grd.addColorStop(0.7, '#2a2e58'); grd.addColorStop(1, '#1b1e3e');
  x.fillStyle = grd; x.fillRect(0, 0, 1024, 1024);
  // stone tiles
  x.strokeStyle = 'rgba(10,12,30,.55)'; x.lineWidth = 3;
  for (let r = 90; r < 512; r += 70) {
    x.beginPath(); x.arc(512, 512, r, 0, Math.PI * 2); x.stroke();
    const n = Math.round(r / 22);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + r;
      x.beginPath(); x.moveTo(512 + Math.cos(a) * r, 512 + Math.sin(a) * r); x.lineTo(512 + Math.cos(a) * (r + 70), 512 + Math.sin(a) * (r + 70)); x.stroke();
    }
  }
  // glowing rune circle
  x.strokeStyle = 'rgba(111,224,255,.6)'; x.lineWidth = 5;
  x.beginPath(); x.arc(512, 512, 70, 0, Math.PI * 2); x.stroke();
  x.lineWidth = 2; x.strokeStyle = 'rgba(111,224,255,.3)';
  x.beginPath(); x.arc(512, 512, 330, 0, Math.PI * 2); x.stroke();
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    x.beginPath(); x.moveTo(512 + Math.cos(a) * 70, 512 + Math.sin(a) * 70); x.lineTo(512 + Math.cos(a + 1.05) * 330, 512 + Math.sin(a + 1.05) * 330); x.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;

  const top = new THREE.Mesh(new THREE.CircleGeometry(R, 96), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
  top.rotation.x = -Math.PI / 2; top.receiveShadow = true;
  g.add(top);
  const side = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.72, 3, 96, 1, true), new THREE.MeshStandardMaterial({ color: 0x252850, roughness: 0.9 }));
  side.position.y = -1.5; g.add(side);
  const under = new THREE.Mesh(new THREE.ConeGeometry(R * 0.72, 7, 40), new THREE.MeshStandardMaterial({ color: 0x191b36, roughness: 1, flatShading: true }));
  under.position.y = -6.5; under.rotation.x = Math.PI; g.add(under);
  const rimMat = glow(0x6fe0ff);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.08, 8, 160), rimMat);
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.03; g.add(rim);

  // pillars around the ring (outside it, only for the look)
  const pilMat = new THREE.MeshStandardMaterial({ color: 0x30345e, roughness: 0.8, flatShading: true });
  const capMat = glow(0x9a7aff);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + Math.PI / 8, d = R + 4.5;
    const h = 5 + (i % 3) * 1.6;
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, h, 6), pilMat);
    pil.position.set(Math.cos(a) * d, h / 2 - 4, Math.sin(a) * d);
    pil.rotation.z = (i % 2 ? 1 : -1) * 0.06;
    g.add(pil);
    const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), capMat);
    cap.position.set(pil.position.x, h - 3.3, pil.position.z);
    g.add(cap);
  }

  // floating rocks
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x2b2e55, roughness: 1, flatShading: true });
  const rockGeo = new THREE.IcosahedronGeometry(1, 0);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rocks = [];
  for (let i = 0; i < 30; i++) {
    const m = new THREE.Mesh(rockGeo, rockMat);
    const a = rnd() * Math.PI * 2, d = R + 9 + rnd() * 45, sc = 0.6 + rnd() * 3.2;
    m.position.set(Math.cos(a) * d, -5 - rnd() * 18 + (d > 30 ? rnd() * 16 : 0), Math.sin(a) * d);
    m.scale.set(sc, sc * (0.6 + rnd()), sc);
    m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    m.userData.bob = rnd() * 6;
    g.add(m); rocks.push(m);
  }

  // the four crystals of the match (bombs, frogs and swap targets)
  const crystalMat = new THREE.MeshStandardMaterial({ color: 0x7ab8ff, emissive: 0x2a5aff, emissiveIntensity: 0.8, roughness: 0.2, flatShading: true });
  const bombMat = new THREE.MeshStandardMaterial({ color: 0xff9a3a, emissive: 0xff5a1a, emissiveIntensity: 1.6, roughness: 0.2, flatShading: true });
  const crystals = [0, 1, 2, 3].map(() => {
    const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), crystalMat);
    c.scale.y = 1.7; c.castShadow = true; g.add(c); return c;
  });

  let model = null;
  return {
    group: g,
    sync(m, time) {
      crystals.forEach((c, i) => {
        const p = m.props[i];
        c.visible = !!p && p.alive;
        if (!p) return;
        c.position.set(p.x, 0.9 + Math.sin(time * 2 + i) * 0.12, p.z);
        c.rotation.y = time * 0.8 + i;
        c.material = p.bomb !== null && p.bomb !== undefined ? bombMat : crystalMat;
      });
      for (const r of rocks) r.position.y += Math.sin(time * 0.6 + r.userData.bob) * 0.002;
      rimMat.color.setHSL(0.53 + Math.sin(time * 0.7) * 0.03, 1, 0.65);
    },
    async loadModel(url) {
      const gl = await new GLTFLoader().loadAsync(url);
      model = gl.scene;
      const box = new THREE.Box3().setFromObject(model), size = box.getSize(new THREE.Vector3());
      const k = (R * 2) / Math.max(size.x, size.z);
      model.scale.setScalar(k);
      model.position.y = -box.max.y * k;
      model.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
      top.visible = side.visible = under.visible = false;
      g.add(model);
    },
  };
}

// ---------- fighters ----------

function makeFighterView(scene, color) {
  const group = new THREE.Group();
  group.rotation.order = 'YXZ';
  scene.add(group);
  const R = CONFIG.RADIUS, H = CONFIG.HEIGHT;

  // capsule body, shown until the VRM model has loaded
  const capMat = new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.1, emissive: 0xffffff, emissiveIntensity: 0 });
  const capsule = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(R, H - 2 * R, 6, 16), capMat);
  body.position.y = H / 2; body.castShadow = true;
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.2), new THREE.MeshBasicMaterial({ color: 0xe8f6ff }));
  visor.position.set(0, H - 0.42, R - 0.04);
  capsule.add(body, visor);
  group.add(capsule);

  // a colored ring under the feet in the set's color
  const auraMat = glow(color, 0.75);
  const aura = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.7, 32), auraMat);
  aura.rotation.x = -Math.PI / 2; aura.position.y = 0.04;
  scene.add(aura);

  // status visuals
  const barrier = new THREE.Mesh(new THREE.SphereGeometry(1.25, 24, 16), new THREE.MeshBasicMaterial({ color: 0x8ad8ff, transparent: true, opacity: 0.18, depthWrite: false, toneMapped: false }));
  const reflect = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.45, toneMapped: false }));
  const chargeAura = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 2.4, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x6fe0ff, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
  const stunStars = new THREE.Group();
  for (let i = 0; i < 3; i++) { const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), glow(0xffe66a)); stunStars.add(st); }
  const mark = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.05, 6, 20), glow(0xff8a3a));
  const chain = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.04, 6, 24), glow(0xffd84a));
  const castRing = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.3, 40), glow(0xffffff, 0.8));
  castRing.rotation.x = -Math.PI / 2;
  for (const o of [barrier, reflect, chargeAura, stunStars, mark, chain, castRing]) { o.visible = false; scene.add(o); }

  let ch = null, setColor = color;
  const fadeMats = [];

  return {
    setColor(c) { setColor = c; auraMat.color.set(c); },
    setCharacter(c) {
      ch = c; group.add(c.root); capsule.visible = false;
      c.root.traverse(o => { if (o.isMesh) for (const mm of [].concat(o.material)) { mm.userData.baseOpacity = mm.opacity; fadeMats.push(mm); } });
    },
    sync(f, m, dt, time, info, viewer) {
      // where to draw: a hypnotized viewer sees the false image instead of the real fighter
      let px = f.x, py = f.y, pz = f.z, yaw = f.yaw;
      let opacity = 1;
      const hiddenFromViewer = m.decoy && m.decoy.owner === f && viewer !== f && viewer.st.hypno > 0;
      if (hiddenFromViewer) { px = m.decoy.x; pz = m.decoy.z; yaw = m.decoy.yaw; }
      else if (m.decoy && m.decoy.owner === f) opacity = 0.45;   // your own hidden self
      if (hasFlag(f, 'intangible')) opacity = 0.3 + Math.sin(time * 20) * 0.1;
      if (f.st.pocket > 0) opacity = 0;

      group.visible = f.y > CONFIG.FALL_LIMIT - 4 && opacity > 0;
      group.position.set(px, py, pz);
      group.rotation.y = yaw;
      const fx = Math.sin(f.yaw), fz = Math.cos(f.yaw);
      group.rotation.x = Math.max(-0.3, Math.min(0.3, (f.vx * fx + f.vz * fz) * 0.02));
      const big = f.st.reshaped > 0 ? 1.25 : 1;
      group.scale.set(big, f.st.reshaped > 0 ? 0.85 : 1, big);

      capMat.emissiveIntensity = f.flash > 0 ? 1.2 : 0;
      if (ch) {
        ch.update(f, dt, { ko: f.hp <= 0, win: info.winner === f.idx });
        for (const mm of fadeMats) {
          const o = opacity * (mm.userData.baseOpacity ?? 1);
          mm.transparent = o < 0.999 || mm.userData.baseOpacity < 1; mm.opacity = o;
          if (mm.emissive) mm.emissive.setScalar(f.flash > 0 ? 0.6 : 0);
        }
      }

      aura.visible = group.visible && f.y > -1;
      aura.position.set(px, 0.04, pz);
      aura.material.opacity = f.overflow ? 0.6 + Math.sin(time * 12) * 0.35 : 0.55;
      aura.scale.setScalar(f.overflow ? 1.3 : 1);

      const at = (o, y = 1) => o.position.set(px, py + y, pz);
      barrier.visible = hasFlag(f, 'barrier') && group.visible; at(barrier);
      barrier.material.opacity = 0.14 + Math.sin(time * 6) * 0.05;
      reflect.visible = hasFlag(f, 'reflect') && group.visible; at(reflect); reflect.rotation.y = time * 2; reflect.rotation.x = time;
      chargeAura.visible = f.charging; at(chargeAura, 1.1); chargeAura.material.color.set(setColor);
      chargeAura.rotation.y = time * 3; chargeAura.scale.set(1, 1 + Math.sin(time * 18) * 0.06, 1);
      stunStars.visible = f.st.stun > 0 && f.hitstun > 0; at(stunStars, 2.05);
      stunStars.children.forEach((s, i) => { const a = time * 5 + i * 2.1; s.position.set(Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4); });
      mark.visible = f.st.bomb !== false || !!f.st.timedBomb; at(mark, 1.3); mark.rotation.x = Math.PI / 2; mark.rotation.z = time * 4;
      mark.material.color.set(f.st.timedBomb ? (Math.sin(time * (16 - f.st.timedBomb.t * 3)) > 0 ? 0xffd84a : 0xff2a2a) : 0xff8a3a);
      chain.visible = !!f.st.rule; at(chain, 1.1); chain.rotation.x = Math.PI / 2 + Math.sin(time * 3) * 0.3;
      castRing.visible = !!f.cast; at(castRing, 0.06);
      if (f.cast) { castRing.material.color.set(f.cast.ab.params.color || '#fff'); castRing.scale.setScalar(1 + (1 - f.cast.t / f.cast.windup) * 1.5); }
    },
  };
}

// ---------- projectiles, areas, summons, decoys ----------

function makeEntities(scene) {
  const live = new Map();   // entity -> mesh
  const geo = {
    knife: new THREE.ConeGeometry(0.07, 0.6, 4), bullet: new THREE.SphereGeometry(0.12, 8, 6), orb: new THREE.SphereGeometry(1, 20, 14),
    fire: new THREE.IcosahedronGeometry(1, 1), tank: new THREE.BoxGeometry(0.5, 0.35, 0.7), bird: new THREE.ConeGeometry(0.35, 0.9, 4),
    chain: new THREE.CylinderGeometry(0.06, 0.06, 1.2, 6), plasma: new THREE.SphereGeometry(1, 24, 16),
    dome: new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), disc: new THREE.CircleGeometry(1, 40),
    ring: new THREE.RingGeometry(0.92, 1, 48),
  };
  const make = {
    projectile(p) {
      const g = geo[p.shape] || geo.orb, mesh = new THREE.Mesh(g, glow(p.color));
      const r = p.shape === 'orb' || p.shape === 'fire' || p.shape === 'plasma' ? p.radius : 1;
      mesh.scale.setScalar(r);
      if (p.shape === 'knife' || p.shape === 'bird' || p.shape === 'chain') mesh.rotation.order = 'YXZ';
      return mesh;
    },
    area(a) {
      const col = a.color || '#ffffff', g = new THREE.Group();
      if (a.kind === 'blast') {
        const disc = new THREE.Mesh(geo.disc, glow(col, 0.28)); disc.rotation.x = -Math.PI / 2;
        const edge = new THREE.Mesh(geo.ring, glow(col, 0.9)); edge.rotation.x = -Math.PI / 2;
        g.add(disc, edge); g.scale.setScalar(a.radius); g.userData.disc = disc;
      } else if (a.kind === 'force') {
        const core = new THREE.Mesh(geo.orb, glow(col)); core.scale.setScalar(0.6);
        const halo = new THREE.Mesh(geo.orb, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.15, depthWrite: false, toneMapped: false }));
        halo.scale.setScalar(a.radius * 0.5); g.add(core, halo); g.userData.halo = halo;
      } else if (a.kind === 'domain' || a.kind === 'room') {
        const dome = new THREE.Mesh(geo.dome, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: a.kind === 'room' ? 0.08 : 0.16,
          side: THREE.DoubleSide, depthWrite: false, toneMapped: false, wireframe: a.kind === 'room' }));
        const edge = new THREE.Mesh(geo.ring, glow(col, 0.9)); edge.rotation.x = -Math.PI / 2; edge.position.y = 0.05;
        g.add(dome, edge); g.scale.setScalar(a.radius); g.userData.dome = dome;
      }
      return g;
    },
    summon(s) {
      const col = new THREE.Color(s.color || '#333');
      const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.6, emissive: 0xffffff, emissiveIntensity: 0, flatShading: true });
      const g = new THREE.Group();
      if (s.kind === 'dog') {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.9), mat); b.position.y = 0.45;
        const h = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.4), mat); h.position.set(0, 0.75, 0.5);
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.05, 0.05), glow(0xff3a3a)); eye.position.set(0, 0.8, 0.71);
        g.add(b, h, eye);
      } else if (s.kind === 'frog') {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), mat); b.scale.set(1, 0.7, 1.1); b.position.y = 0.38;
        const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), glow(0xffd84a)); e1.position.set(0.2, 0.7, 0.25);
        const e2 = e1.clone(); e2.position.x = -0.2; g.add(b, e1, e2);
      } else {
        const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.6, 1.6, 6, 12), mat); b.position.y = 1.4;
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.06, 6, 8), glow(0xffd84a)); halo.position.y = 3.1; halo.rotation.x = Math.PI / 2;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.25, 0.25), mat); arm.position.y = 2;
        g.add(b, halo, arm); g.userData.halo = halo;
      }
      g.traverse(o => { if (o.isMesh) o.castShadow = true; });
      g.userData.mat = mat;
      return g;
    },
  };

  const decoy = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 0.9, 6, 12), new THREE.MeshBasicMaterial({ color: 0x9aff8a, transparent: true, opacity: 0.3, toneMapped: false }));
  decoy.visible = false; scene.add(decoy);

  function track(list, kind, time, update) {
    for (const e of list) {
      let mesh = live.get(e);
      if (!mesh) { mesh = make[kind](e); scene.add(mesh); live.set(e, mesh); }
      mesh.userData.seen = time;
      update(e, mesh);
    }
  }

  return {
    sync(m, dt, time, viewer) {
      track(m.projectiles, 'projectile', time, (p, mesh) => {
        mesh.position.set(p.x, p.y, p.z);
        const yaw = Math.atan2(p.vx, p.vz);
        if (p.shape === 'knife' || p.shape === 'bird' || p.shape === 'chain') { mesh.rotation.y = yaw; mesh.rotation.x = Math.PI / 2; }
        else if (p.shape === 'tank') mesh.rotation.y = yaw;
        else if (p.shape === 'fire' || p.shape === 'plasma') { mesh.rotation.y = time * 4; mesh.scale.setScalar(p.radius * (1 + Math.sin(time * 25) * 0.08)); }
        if (p.shape === 'tank') mesh.position.y = 0.25;
      });
      track(m.areas, 'area', time, (a, g) => {
        g.position.set(a.x, 0, a.z);
        if (a.kind === 'blast') g.userData.disc.material.opacity = 0.15 + 0.25 * (1 - Math.max(0, a.t) / Math.max(0.01, a.p.delay || 1));
        if (a.kind === 'force') { g.position.y = 1.1; g.rotation.y = time * 6; g.userData.halo.scale.setScalar(a.radius * (0.4 + Math.sin(time * 10) * 0.05)); }
        if (a.kind === 'domain') g.userData.dome.material.opacity = 0.14 + Math.sin(time * 4) * 0.04;
        if (a.kind === 'room') g.rotation.y = time * 0.3;
      });
      track(m.summons, 'summon', time, (s, g) => {
        g.position.set(s.x, 0, s.z); g.rotation.y = s.yaw;
        g.userData.mat.emissiveIntensity = s.flash > 0 ? 1 : 0;
        if (g.userData.halo) g.userData.halo.rotation.z = (s.adapt?.length || 0) * Math.PI / 4 + time * 0.2;
        if (s.kind === 'dog') g.position.y = Math.abs(Math.sin(time * 12 + s.id)) * 0.1;
      });
      for (const [e, mesh] of live) if (mesh.userData.seen !== time) {
        scene.remove(mesh); live.delete(e);
        mesh.traverse(o => { if (o.material && o.material.dispose) o.material.dispose(); });
      }
      // the viewer's own decoy shows as a ghost; a decoy fooling the viewer is drawn as the real fighter (see fighter view)
      const d = m.decoy;
      decoy.visible = !!d && d.owner === viewer;
      if (d) { decoy.position.set(d.x, 0.9, d.z); }
    },
  };
}

// ---------- one-shot effects ----------

function makeFx(scene) {
  const items = [];
  const shared = {};   // spark materials are shared by color and never disposed
  const sharedGlow = c => shared[c] || (shared[c] = glow(c));
  const sparkGeo = new THREE.OctahedronGeometry(0.07, 0);
  const sphere = new THREE.SphereGeometry(1, 20, 12);
  const ringGeo = new THREE.RingGeometry(0.85, 1, 40);
  const add = (mesh, life, upd) => { scene.add(mesh); items.push({ mesh, life, max: life, upd }); };

  return {
    sparks(x, y, z, n, color) {
      const mat = sharedGlow(color || '#fff2b0');
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(sparkGeo, mat);
        m.position.set(x, y, z);
        const a = Math.random() * Math.PI * 2, b = (Math.random() - 0.3) * Math.PI, sp = 4 + Math.random() * 6;
        const v = new THREE.Vector3(Math.cos(a) * Math.cos(b) * sp, Math.sin(b) * sp + 2, Math.sin(a) * Math.cos(b) * sp);
        add(m, 0.35, (it, dt) => { v.y -= 20 * dt; m.position.addScaledVector(v, dt); m.scale.setScalar(1.5 * it.life / it.max); });
        items[items.length - 1].shared = true;
      }
    },
    ring(x, y, z, r, color, life, vertical = false) {
      const m = new THREE.Mesh(ringGeo, glow(color, 0.9));
      m.position.set(x, y, z);
      if (!vertical) m.rotation.x = -Math.PI / 2;
      add(m, life, it => { const k = 1 - it.life / it.max; m.scale.setScalar(r * (0.6 + k * 0.5)); m.material.opacity = 0.9 * (1 - k); if (vertical) m.lookAt(scene.position.x, y, scene.position.z); });
    },
    boom(x, y, z, r, color) {
      const m = new THREE.Mesh(sphere, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false }));
      m.position.set(x, y, z);
      add(m, 0.45, it => { const k = 1 - it.life / it.max; m.scale.setScalar(r * (0.3 + k)); m.material.opacity = 0.9 * (1 - k); });
    },
    wave(x, y, z, r, color, life) {
      const m = new THREE.Mesh(sphere, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, side: THREE.DoubleSide, toneMapped: false, depthWrite: false }));
      m.position.set(x, y, z);
      add(m, life, it => { const k = 1 - it.life / it.max; m.scale.setScalar(0.5 + r * k); m.material.opacity = 0.4 * (1 - k); });
    },
    puff(x, y, z, color) {
      for (let i = 0; i < 6; i++) {
        const m = new THREE.Mesh(sphere, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, toneMapped: false, depthWrite: false }));
        const a = i / 6 * Math.PI * 2;
        m.position.set(x + Math.cos(a) * 0.3, y + (i % 3) * 0.3 - 0.3, z + Math.sin(a) * 0.3);
        const v = new THREE.Vector3(Math.cos(a) * 1.5, 0.8, Math.sin(a) * 1.5);
        add(m, 0.4, (it, dt) => { m.position.addScaledVector(v, dt); const k = it.life / it.max; m.scale.setScalar(0.35 * (1.6 - k)); m.material.opacity = 0.6 * k; });
      }
    },
    arc(f, range, arc, color) {
      const g = new THREE.RingGeometry(Math.max(0.3, range * 0.55), range + 0.3, 24, 1, -arc * deg, arc * 2 * deg);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, side: THREE.DoubleSide, toneMapped: false, depthWrite: false }));
      m.position.set(f.x, f.y + 1.1, f.z);
      m.rotation.order = 'YXZ'; m.rotation.y = f.yaw; m.rotation.x = -Math.PI / 2;
      m.rotateZ(Math.PI / 2);
      add(m, 0.18, it => { m.material.opacity = 0.55 * it.life / it.max; });
      items[items.length - 1].dispose = g;
    },
    slash(x, y, z) {
      const g = new THREE.PlaneGeometry(1.6, 0.06);
      const m = new THREE.Mesh(g, glow('#ff4a4a', 0.9));
      m.position.set(x, y, z); m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      add(m, 0.15, it => { m.material.opacity = it.life / it.max; });
      items[items.length - 1].dispose = g;
    },
    update(dt) {
      for (const it of items) { it.life -= dt; it.upd(it, dt); }
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        if (it.life > 0) continue;
        scene.remove(it.mesh);
        if (!it.shared && it.mesh.material) it.mesh.material.dispose();
        if (it.dispose) it.dispose.dispose();
        items.splice(i, 1);
      }
    },
  };
}
