// Everything that draws: renderer, arena, capsule fighters, camera, hit sparks.
// It reads the fighters' state and never changes it.
import * as THREE from 'three';
import { CONFIG } from './config.js';

const CAM = CONFIG.CAMERA;
const deg = Math.PI / 180;

export function createView(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: devicePixelRatio < 2, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0b0f24, 30, 90);
  const camera = new THREE.PerspectiveCamera(CAM.FOV, 1, 0.1, 200);

  scene.add(makeSky());
  scene.add(new THREE.HemisphereLight(0x9fb4ff, 0x1a1030, 0.9));
  const sun = new THREE.DirectionalLight(0xfff1dd, 2.2);
  sun.position.set(8, 16, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const s = sun.shadow.camera;
  s.left = s.bottom = -15; s.right = s.top = 15; s.near = 1; s.far = 40;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  scene.add(makeArena());

  const bodies = [makeFighterMesh(0x3d8bff), makeFighterMesh(0xff4a5a)];
  bodies.forEach(b => scene.add(b.group));

  const sparks = makeSparks(scene);

  // camera state
  const cam = { yaw: 0, pos: new THREE.Vector3(0, 6, 12), look: new THREE.Vector3(), shake: 0 };

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  // snap the camera behind the player, used at the start of each round
  function snapCamera(p, b) {
    cam.yaw = Math.atan2(p.x - b.x, p.z - b.z) + CAM.SIDE_ANGLE * deg;
    updateCamera(p, b, 1, true);
  }

  function updateCamera(p, b, dt, snap = false) {
    const gap = Math.hypot(p.x - b.x, p.z - b.z);
    // the camera stands on the player's side of the line between the fighters
    if (gap > 1.2) {
      const want = Math.atan2(p.x - b.x, p.z - b.z) + CAM.SIDE_ANGLE * deg;
      let d = want - cam.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));          // shortest way round
      cam.yaw += snap ? d : d * Math.min(1, CAM.YAW_SPEED * dt);
    }
    // narrow (portrait) screens need more distance to fit both fighters
    const narrow = Math.max(1, 1.4 / camera.aspect);
    const dist = Math.min(CAM.MAX_DIST, CAM.MIN_DIST + gap * CAM.DIST_PER_GAP) * narrow;
    const mid = new THREE.Vector3((p.x + b.x) / 2, Math.max(0, (p.y + b.y) / 2) + 1, (p.z + b.z) / 2);
    const want = new THREE.Vector3(
      mid.x + Math.sin(cam.yaw) * dist,
      mid.y + CAM.HEIGHT + dist * CAM.HEIGHT_PER_DIST,
      mid.z + Math.cos(cam.yaw) * dist);
    const k = snap ? 1 : Math.min(1, CAM.FOLLOW_SPEED * dt);
    cam.pos.lerp(want, k);
    cam.look.lerp(mid, k);

    camera.position.copy(cam.pos);
    if (cam.shake > 0.001) {
      camera.position.x += (Math.random() - 0.5) * cam.shake;
      camera.position.y += (Math.random() - 0.5) * cam.shake;
      cam.shake *= Math.exp(-CAM.SHAKE_DECAY * dt);
    }
    camera.lookAt(cam.look);
  }

  // forward and right on the ground as the camera sees them, for camera-relative movement
  function cameraAxes() {
    return { fx: -Math.sin(cam.yaw), fz: -Math.cos(cam.yaw), rx: Math.cos(cam.yaw), rz: -Math.sin(cam.yaw) };
  }

  function render(fighters, dt, time) {
    fighters.forEach((f, i) => syncFighter(bodies[i], f, time));
    sparks.update(dt);
    updateCamera(fighters[0], fighters[1], dt);
    renderer.render(scene, camera);
  }

  return {
    render, snapCamera, cameraAxes, renderer,
    shake: a => { cam.shake = Math.max(cam.shake, a); },
    spark: (x, y, z, heavy) => sparks.burst(x, y, z, heavy),
    // world point to screen pixels, for floating damage numbers
    toScreen(x, y, z) {
      const v = new THREE.Vector3(x, y, z).project(camera);
      return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, visible: v.z < 1 };
    },
  };
}

// ---------- arena ----------

function makeArena() {
  const g = new THREE.Group();
  const R = CONFIG.ARENA_RADIUS;

  // the floor's pattern is drawn once on a canvas
  const cv = document.createElement('canvas');
  cv.width = cv.height = 512;
  const x = cv.getContext('2d');
  const grd = x.createRadialGradient(256, 256, 20, 256, 256, 256);
  grd.addColorStop(0, '#3a3f66'); grd.addColorStop(1, '#1d2140');
  x.fillStyle = grd; x.fillRect(0, 0, 512, 512);
  x.strokeStyle = 'rgba(160,180,255,.18)'; x.lineWidth = 3;
  for (let r = 40; r < 256; r += 44) { x.beginPath(); x.arc(256, 256, r, 0, Math.PI * 2); x.stroke(); }
  x.lineWidth = 2;
  for (let a = 0; a < 12; a++) {
    const t = a / 12 * Math.PI * 2;
    x.beginPath(); x.moveTo(256 + Math.cos(t) * 40, 256 + Math.sin(t) * 40);
    x.lineTo(256 + Math.cos(t) * 250, 256 + Math.sin(t) * 250); x.stroke();
  }
  x.strokeStyle = 'rgba(120,220,255,.55)'; x.lineWidth = 6;
  x.beginPath(); x.arc(256, 256, 30, 0, Math.PI * 2); x.stroke();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const top = new THREE.Mesh(new THREE.CircleGeometry(R, 72), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
  top.rotation.x = -Math.PI / 2;
  top.receiveShadow = true;
  g.add(top);

  const side = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.7, 3, 72, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x23264a, roughness: 0.9 }));
  side.position.y = -1.5;
  g.add(side);
  const under = new THREE.Mesh(new THREE.ConeGeometry(R * 0.7, 6, 36), new THREE.MeshStandardMaterial({ color: 0x191b36, roughness: 1 }));
  under.position.y = -6; under.rotation.x = Math.PI;
  g.add(under);

  // the glowing edge shows where the ring ends
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.09, 8, 120), new THREE.MeshBasicMaterial({ color: 0x6fe0ff }));
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.02;
  g.add(rim);

  // floating rocks around and below for depth
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x2b2e55, roughness: 1, flatShading: true });
  const rockGeo = new THREE.IcosahedronGeometry(1, 0);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(rockGeo, rockMat);
    const a = rnd() * Math.PI * 2, d = R + 6 + rnd() * 40, sc = 0.6 + rnd() * 3;
    m.position.set(Math.cos(a) * d, -4 - rnd() * 18 + (d > 30 ? rnd() * 14 : 0), Math.sin(a) * d);
    m.scale.set(sc, sc * (0.6 + rnd()), sc);
    m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    g.add(m);
  }
  return g;
}

function makeSky() {
  const geo = new THREE.SphereGeometry(150, 24, 12);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 p;
      void main(){
        float h = normalize(p).y;
        vec3 top = vec3(0.07,0.09,0.25), mid = vec3(0.32,0.18,0.42), low = vec3(0.03,0.04,0.12);
        vec3 c = h > 0. ? mix(mid, top, smoothstep(0., .6, h)) : mix(mid, low, smoothstep(0., .4, -h));
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  return new THREE.Mesh(geo, mat);
}

// ---------- fighters ----------

function makeFighterMesh(color) {
  const group = new THREE.Group();
  group.rotation.order = 'YXZ';   // turn first, then lean in the fighter's own frame
  const R = CONFIG.RADIUS, H = CONFIG.HEIGHT;
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.1, emissive: 0xffffff, emissiveIntensity: 0 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(R, H - 2 * R, 6, 16), mat);
  body.position.y = H / 2;
  body.castShadow = true;
  group.add(body);

  // the visor shows which way the fighter faces
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.2), new THREE.MeshBasicMaterial({ color: 0xe8f6ff }));
  visor.position.set(0, H - 0.42, R - 0.04);
  group.add(visor);

  const fistMat = new THREE.MeshStandardMaterial({ color, roughness: 0.4 });
  const fists = [-1, 1].map(side => {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), fistMat);
    f.castShadow = true;
    f.userData.side = side;
    group.add(f);
    return f;
  });
  return { group, mat, fists };
}

function syncFighter(m, f, time) {
  m.group.visible = f.y > CONFIG.FALL_LIMIT - 2;
  m.group.position.set(f.x, f.y, f.z);
  m.group.rotation.y = f.yaw;
  m.mat.emissiveIntensity = f.flash > 0 ? 1.2 : 0;

  // lean into the movement, wobble in hitstun
  const fx = Math.sin(f.yaw), fz = Math.cos(f.yaw);
  const forward = f.vx * fx + f.vz * fz;
  m.group.rotation.x = Math.max(-0.35, Math.min(0.35, forward * 0.03)) + (f.hitstun > 0 ? -0.25 : 0);

  // fists: idle bob, and the punching hand shoots forward during the active frames
  const P = CONFIG.PUNCH;
  m.fists.forEach((fist, i) => {
    let reach = 0;
    if (f.attack) {
      const p = P[f.attack.i], t = f.attack.t;
      const hand = f.attack.i === 2 ? 1 : f.attack.i % 2;   // 0, 1, then the right hand for the finisher
      if (i === hand) {
        if (t < p.startup) reach = -0.15 * (t / p.startup);
        else if (t < p.startup + p.active) reach = 0.9;
        else reach = 0.9 * Math.max(0, 1 - (t - p.startup - p.active) / p.recovery);
      }
    }
    const bob = Math.sin(time * 6 + i) * 0.04;
    fist.position.set(fist.userData.side * 0.42 * (1 - reach * 0.6), 1.15 + bob + reach * 0.15, 0.3 + reach);
  });
}

// ---------- hit sparks ----------

function makeSparks(scene) {
  const N = 48;
  const geo = new THREE.OctahedronGeometry(0.07, 0);
  const mat = new THREE.MeshBasicMaterial({ color: 0xfff2b0 });
  const list = [];
  for (let i = 0; i < N; i++) {
    const m = new THREE.Mesh(geo, mat);
    m.visible = false;
    scene.add(m);
    list.push({ m, vx: 0, vy: 0, vz: 0, life: 0 });
  }
  let next = 0;
  return {
    burst(x, y, z, heavy) {
      const n = heavy ? 18 : 8;
      for (let i = 0; i < n; i++) {
        const s = list[next = (next + 1) % N];
        const sp = (heavy ? 9 : 5) * (0.5 + Math.random());
        const a = Math.random() * Math.PI * 2, b = (Math.random() - 0.3) * Math.PI;
        s.vx = Math.cos(a) * Math.cos(b) * sp; s.vy = Math.sin(b) * sp + 2; s.vz = Math.sin(a) * Math.cos(b) * sp;
        s.m.position.set(x, y, z);
        s.life = 0.35;
        s.m.visible = true;
      }
    },
    update(dt) {
      for (const s of list) {
        if (s.life <= 0) continue;
        s.life -= dt;
        s.vy -= 20 * dt;
        s.m.position.x += s.vx * dt; s.m.position.y += s.vy * dt; s.m.position.z += s.vz * dt;
        s.m.scale.setScalar(Math.max(0.01, s.life / 0.35) * 1.5);
        if (s.life <= 0) s.m.visible = false;
      }
    },
  };
}
