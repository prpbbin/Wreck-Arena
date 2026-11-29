// Mode 2, "Шахта": an endless round brick shaft. You have only a sniper rifle, and its recoil is your engine:
// a shot pushes you the opposite way you aim, so shooting down throws you up.
// Killing a flying monster bursts it and launches you much higher; kills in a row grow the boost (combo).
// You can cling to the round wall for a moment and walk along it, then you slide off.
// Purple darkness rises from below and speeds up; touching it ends the run. Score = best height.
import * as THREE from './three.min.js';
import { sfxPlay, say, sayOne } from './audio.js';

const R = 7.5, SEG = 24, PR = 0.4, GRAV = 21, IMPULSE = 14, BOOST = 13, GRIP = 1.3;

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export class Shaft {
  constructor(G) {
    this.G = G; this.weapons = ['sniper'];
    this.maxH = 0; this.kills = 0; this.combo = 0; this.comboT = 0; this.bestCombo = 0;
    this.darkY = -8; this.elapsed = 0; this.segs = new Map(); this.beams = []; this.sconces = [];
    this.wallT = -1; this.wallCool = 0; this.flyers = []; this.corpses = [];
  }

  build(REC) {
    const G = this.G, M = G.M, sc = G.scene;
    this.rec = REC.shaftHeight || 0;
    G.exposure = 1.7;
    // 20 times the health of the house mode: here the danger is the darkness, not the bites
    G.player.hp = G.player.maxHp = 2000;
    sc.background = new THREE.Color(0x030205);
    sc.fog = new THREE.FogExp2(0x07040c, 0.022);
    sc.environment = G.ENV; sc.environmentIntensity = 0.15;
    sc.add(new THREE.HemisphereLight(0x504872, 0x300a40, 0.5));
    this.root = new THREE.Group(); sc.add(this.root);

    // shared geometry and materials for every segment of the shaft
    const tex = M.TEX.brick.clone(); tex.needsUpdate = true; tex.repeat.set(9, 3.2);
    this.wallMat = new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 2, roughness: 0.9, side: THREE.BackSide });
    this.wallGeo = new THREE.CylinderGeometry(R, R, SEG, 56, 1, true); this.wallGeo.userData.shared = true;
    this.bandGeo = new THREE.TorusGeometry(R - 0.05, 0.16, 6, 56); this.bandGeo.userData.shared = true;
    this.bandMat = new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.8, metalness: 0.3 });
    this.beamMat = new THREE.MeshStandardMaterial({ map: M.TEX.wood, color: 0x6a4a38, roughness: 0.85 });
    this.ironMat = M.MAT.metal;
    this.flameMat = new THREE.SpriteMaterial({ map: M.TEX.glow, color: 0xff9a40, blending: THREE.AdditiveBlending, depthWrite: false });

    // the floor at the very bottom
    const fl = new THREE.Mesh(new THREE.CircleGeometry(R, 48), new THREE.MeshStandardMaterial({ map: M.TEX.floor, roughness: 0.8 }));
    fl.rotation.x = -Math.PI / 2; this.root.add(fl);
    for (let i = 0; i < 4; i++) { const c = M.makeCandles(); const a = i * 1.6; c.position.set(Math.cos(a) * 5.5, 0, Math.sin(a) * 5.5); this.root.add(c); }
    for (let i = 0; i < 4; i++) G.decal(new THREE.Vector3((Math.random() - 0.5) * 9, 0.005, (Math.random() - 0.5) * 9), new THREE.Vector3(0, 1, 0), 1 + Math.random() * 1.5);

    // rising darkness: a swirling purple surface with a light under it
    this.darkMat = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 } }, transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `varying vec2 vUv; uniform float t;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
          return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        void main(){
          vec2 p = vUv - .5; float r = length(p), a = atan(p.y, p.x);
          vec2 q = vec2(a * 2.0 + t * .25 + r * 6.0, r * 8.0 - t * .6);
          float v = n(q * 2.0) * .6 + n(q * 5.0 + t * .3) * .4;
          vec3 c = mix(vec3(.02,.0,.05), vec3(.45,.12,.9), smoothstep(.45,.95,v));
          c += vec3(.6,.3,1.) * pow(smoothstep(.7,1.,v), 3.) * .8;
          gl_FragColor = vec4(c, .96);
        }`,
    });
    this.dark = new THREE.Mesh(new THREE.CircleGeometry(R - 0.02, 56), this.darkMat); this.dark.rotation.x = -Math.PI / 2;
    this.darkLight = new THREE.PointLight(0x9040ff, 25, 26, 1.4);
    this.root.add(this.dark, this.darkLight);
    // purple motes drifting up from the darkness
    this.motes = [];
    const mm = new THREE.SpriteMaterial({ map: M.TEX.glow, color: 0xb070ff, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.7 });
    for (let i = 0; i < 40; i++) { const s = new THREE.Sprite(mm); s.scale.setScalar(0.12 + Math.random() * 0.15); this.root.add(s); this.motes.push({ s, a: Math.random() * 6.28, r: Math.random() * (R - 0.5), y: Math.random() * 12, sp: 0.5 + Math.random() }); }

    // record marker: a faint ring of light on the wall at your best height
    if (this.rec > 5) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(R - 0.1, 0.05, 6, 64), new THREE.MeshBasicMaterial({ color: 0xffd24a }));
      ring.rotation.x = Math.PI / 2; ring.position.y = this.rec; this.root.add(ring);
      const lab = textSprite(`РЕКОРД ${Math.floor(this.rec)} м`); lab.position.set(0, this.rec + 0.6, -(R - 0.6)); this.root.add(lab);
    }

    this.lights = [];
    for (let i = 0; i < 3; i++) { const l = new THREE.PointLight(0xff8a40, 0, 14, 1.6); this.root.add(l); this.lights.push(l); }

    const p = G.player; p.pos.set(0, 0, 3); p.vel.set(0, 0, 0); p.yaw = 0; p.pitch = -0.2;
    this.ensureSegments();
    G.toast('Шахта', 'Стреляй вниз — отдача толкнёт вверх. Летуны подкидывают сильнее.', 4);
    setTimeout(() => say('Вверх. Только вверх. Тьма поднимается.', { force: true }), 500);
  }

  // ---------------- endless shaft: segments appear above and vanish below ----------------
  ensureSegments() {
    const p = this.G.player, k0 = Math.max(0, Math.floor((p.pos.y - 30) / SEG)), k1 = Math.floor((p.pos.y + 70) / SEG);
    for (const [k, g] of this.segs) if (k < k0 || k > k1) {
      this.root.remove(g); g.traverse(o => o.geometry && !o.geometry.userData.shared && o.geometry.dispose()); this.segs.delete(k);
      this.beams = this.beams.filter(b => b.k !== k); this.sconces = this.sconces.filter(s => s.k !== k);
    }
    for (let k = k0; k <= k1; k++) if (!this.segs.has(k)) this.makeSegment(k);
  }

  makeSegment(k) {
    const r = rng(k * 9973 + 17), g = new THREE.Group(), y0 = k * SEG;
    const wall = new THREE.Mesh(this.wallGeo, this.wallMat); wall.position.y = y0 + SEG / 2; wall.rotation.y = r() * 6; g.add(wall);
    const band = new THREE.Mesh(this.bandGeo, this.bandMat); band.rotation.x = Math.PI / 2; band.position.y = y0; g.add(band);
    // wall sconces with flames
    for (let i = 0; i < 3; i++) {
      const a = r() * Math.PI * 2, y = y0 + 3 + r() * (SEG - 6);
      const s = new THREE.Group(); s.position.set(Math.cos(a) * (R - 0.25), y, Math.sin(a) * (R - 0.25)); s.rotation.y = -a - Math.PI / 2;
      s.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.3, 0.16), this.ironMat));
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.08, 0.14, 8), this.ironMat); cup.position.set(0, 0.2, 0.1); s.add(cup);
      const fl = new THREE.Sprite(this.flameMat); fl.scale.set(0.5, 0.8, 1); fl.position.set(0, 0.45, 0.1); s.add(fl);
      g.add(s); this.sconces.push({ k, pos: s.position, fl, ph: r() * 10 });
    }
    // beams across the shaft: places to land and reload (none in the first few meters)
    const nb = k === 0 ? 1 : (r() < 0.75 ? 1 : 2);
    for (let i = 0; i < nb; i++) {
      const y = k === 0 ? 11 : y0 + 2 + r() * (SEG - 4), a = r() * Math.PI * 2, span = 0.9 + r() * 1.2;   // span = half angle of the chord
      const ax = Math.cos(a - span) * R, az = Math.sin(a - span) * R, bx = Math.cos(a + span) * R, bz = Math.sin(a + span) * R;
      const len = Math.hypot(bx - ax, bz - az);
      const beam = new THREE.Mesh(new THREE.BoxGeometry(len, 0.35, 0.55), this.beamMat);
      beam.position.set((ax + bx) / 2, y, (az + bz) / 2); beam.rotation.y = -Math.atan2(bz - az, bx - ax); g.add(beam);
      // a chain hanging from the middle
      if (r() < 0.6) for (let c = 0; c < 8; c++) {
        const link = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 4, 8), this.ironMat);
        link.position.set(beam.position.x, y - 0.25 - c * 0.11, beam.position.z); link.rotation.y = c % 2 ? Math.PI / 2 : 0; g.add(link);
      }
      this.beams.push({ k, y: y + 0.175, ax, az, bx, bz });
    }
    // scratched marks every 10 m, so climbing feels measurable
    for (let m = Math.ceil(y0 / 10) * 10; m < y0 + SEG; m += 10) if (m > 0) {
      const lab = textSprite(`${m} м`, '#8a7aa0'); const a = (m * 0.37) % 6.28; lab.position.set(Math.cos(a) * (R - 0.3), m, Math.sin(a) * (R - 0.3)); g.add(lab);
    }
    this.root.add(g); this.segs.set(k, g);
  }

  spawnFlyer(y) {
    const M = this.G.M, f = M.makeFlyer();
    const a = Math.random() * 6.28, rad = 1.5 + Math.random() * (R - 3);
    f.root.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad);
    this.root.add(f.root);
    this.flyers.push({ m: f, pos: f.root.position, a, rad, w: (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.35), baseY: y,
      t: Math.random() * 10, state: 'circle', cool: 4 + Math.random() * 5, bite: 0, dead: false });
  }

  // ---------------- per frame ----------------
  update(dt) {
    const G = this.G, p = G.player, inp = G.input;
    this.elapsed += dt;
    this.ensureSegments();

    // --- movement intention from the joystick, relative to the view
    const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
    let wx = (fx * inp.move.y + -fz * inp.move.x), wz = (fz * inp.move.y + fx * inp.move.x);
    if (!p.alive) wx = wz = 0;

    const rr = Math.hypot(p.pos.x, p.pos.z), n = rr > 0 ? { x: p.pos.x / rr, z: p.pos.z / rr } : { x: 0, z: 1 };
    const onWall = rr >= R - PR - 0.02 && !p.grounded && this.wallCool <= 0;

    if (p.grounded) {
      p.vel.x = THREE.MathUtils.damp(p.vel.x, wx * 5.2, 12, dt); p.vel.z = THREE.MathUtils.damp(p.vel.z, wz * 5.2, 12, dt);
      if (inp.jumpPressed) { p.vel.y = 7; p.grounded = false; }
    } else if (onWall) {
      // stuck on the curved wall: walk along it while sliding slowly down, then lose grip
      if (this.wallT < 0) { this.wallT = 0; this.combo = Math.max(0, this.combo); sfxPlay.land(); if (Math.random() < 0.3) say('Стена держит... недолго.', { gap: 15 }); }
      this.wallT += dt;
      const tx = -n.z, tz = n.x, along = wx * tx + wz * tz;           // tangent direction of the wall
      if (this.wallT < GRIP) {
        p.vel.x = THREE.MathUtils.damp(p.vel.x, tx * along * 4, 8, dt); p.vel.z = THREE.MathUtils.damp(p.vel.z, tz * along * 4, 8, dt);
        if (p.vel.y < -1.2) p.vel.y = THREE.MathUtils.damp(p.vel.y, -1.2, 10, dt);
        else p.vel.y -= GRAV * 0.35 * dt;
        p.moving = Math.abs(along);
        if (inp.jumpPressed) { p.vel.set(-n.x * 6.5 + tx * along * 3, 8, -n.z * 6.5 + tz * along * 3); this.detach(0.4); }
      } else { p.vel.x -= n.x * 3; p.vel.z -= n.z * 3; this.detach(0.7); }
    } else {
      // in the air: gentle control so you can steer under monsters
      const vh = p.vel.x * wx + p.vel.z * wz;
      if (vh < 4) { p.vel.x += wx * 9 * dt; p.vel.z += wz * 9 * dt; }
      p.vel.x *= 1 - 0.15 * dt; p.vel.z *= 1 - 0.15 * dt;
      p.vel.y -= GRAV * dt;
    }
    if (!onWall && this.wallT >= 0 && rr < R - PR - 0.1) this.wallT = -1;
    this.wallCool = Math.max(0, this.wallCool - dt);
    p.vel.y = Math.max(p.vel.y, -45);

    const prevY = p.pos.y;
    p.pos.addScaledVector(p.vel, dt);

    // round wall
    const r2 = Math.hypot(p.pos.x, p.pos.z);
    if (r2 > R - PR) {
      const nx = p.pos.x / r2, nz = p.pos.z / r2;
      p.pos.x = nx * (R - PR); p.pos.z = nz * (R - PR);
      const vr = p.vel.x * nx + p.vel.z * nz; if (vr > 0) { p.vel.x -= vr * nx; p.vel.z -= vr * nz; }
    }
    // floor and beams
    let ground = false;
    if (p.pos.y <= 0) { p.pos.y = 0; ground = true; }
    if (p.vel.y <= 0) for (const b of this.beams) {
      if (prevY >= b.y - 0.05 && p.pos.y <= b.y && segDist(p.pos.x, p.pos.z, b) < 0.45) { p.pos.y = b.y; ground = true; break; }
    }
    if (ground) {
      if (!p.grounded && p.vel.y < -7) { sfxPlay.land(); G.trauma = Math.min(1, G.trauma + 0.2); }
      p.vel.y = 0; p.grounded = true; this.wallT = -1; this.endCombo();
    } else p.grounded = false;
    if (p.grounded) {
      p.moving = Math.min(1, Math.hypot(p.vel.x, p.vel.z) / 5);
      this.stepT = (this.stepT || 0) + Math.hypot(p.vel.x, p.vel.z) * dt; if (this.stepT > 2.2) { this.stepT = 0; sfxPlay.step(); }
    } else if (!onWall) p.moving = 0;

    // camera tilts toward the wall while you hang on it
    let rollT = 0;
    if (onWall && this.wallT >= 0 && this.wallT < GRIP) { const side = -fx * n.z + fz * n.x; rollT = -Math.sign(side) * 0.13; }
    if (p.alive) p.roll = THREE.MathUtils.damp(p.roll, rollT, 6, dt);
    // rushing wind at speed
    const sp = p.vel.length(); this.windT = (this.windT || 0) - dt;
    if (sp > 14 && this.windT <= 0) { sfxPlay.wind(Math.min(0.35, sp / 80)); this.windT = 0.45; }

    if (p.pos.y > this.maxH) {
      if (this.maxH < this.rec && p.pos.y >= this.rec && this.rec > 5) { G.toast('Новый рекорд', '', 2); say('Выше, чем когда-либо.', { force: true }); }
      this.maxH = p.pos.y;
    }
    this.comboT -= dt; if (this.comboT <= 0) this.endCombo();

    this.updateDarkness(dt);
    this.updateFlyers(dt);
    this.updateLights(dt);

    G.info(`${Math.floor(p.pos.y)} м`, `максимум ${Math.floor(this.maxH)} м · рекорд ${Math.floor(Math.max(this.rec, this.maxH))} м`);
  }

  detach(cool) { this.wallT = -1; this.wallCool = cool; }
  endCombo() { if (this.combo > 0) this.combo = 0; }

  updateDarkness(dt) {
    const G = this.G, p = G.player;
    const gap = p.pos.y - this.darkY;
    // it gets faster with time, and much faster if you are far above it, so it always stays a threat
    const speed = 0.5 + this.elapsed * 0.012 + Math.max(0, gap - 30) * 0.07;
    this.darkY += speed * dt;
    this.dark.position.y = this.darkY; this.darkLight.position.y = this.darkY + 1.5;
    this.darkMat.uniforms.t.value = this.elapsed;
    for (const m of this.motes) {
      m.y += m.sp * dt; if (m.y > 14) { m.y = 0; m.a = Math.random() * 6.28; }
      m.a += dt * 0.2; m.s.position.set(Math.cos(m.a) * m.r, this.darkY + m.y, Math.sin(m.a) * m.r); m.s.material.opacity = 0.7 * (1 - m.y / 14);
    }
    const danger = THREE.MathUtils.clamp(1 - gap / 9, 0, 1);
    G.darkness = danger;
    G.interference = danger * 0.8;
    document.querySelector('#darkbar i').style.width = THREE.MathUtils.clamp(gap / 40 * 100, 0, 100) + '%';
    if (danger > 0.5 && p.alive) say('Она прямо подо мной!', { gap: 8 });
    if (gap < 0.3 && p.alive) { this.deathBy = 'dark'; G.damage(999); }
  }

  updateFlyers(dt) {
    const G = this.G, p = G.player;
    // keep the air above you populated; more monsters the higher you are
    const want = Math.min(14, 7 + Math.floor(this.maxH / 50));
    this.flyers = this.flyers.filter(f => {
      if (f.dead) return false;
      if (f.pos.y < this.darkY - 2 || f.pos.y < p.pos.y - 30) { this.root.remove(f.m.root); return false; }
      return true;
    });
    let guard = 0;
    while (this.flyers.length < want && guard++ < 20) this.spawnFlyer(Math.max(4, p.pos.y + 6 + Math.random() * 38));
    for (const f of this.flyers) {
      f.t += dt;
      const dx = p.pos.x - f.pos.x, dy = p.pos.y + 1.3 - f.pos.y, dz = p.pos.z - f.pos.z, d = Math.hypot(dx, dy, dz);
      if (f.state === 'circle') {
        f.a += f.w * dt;
        f.pos.x = Math.cos(f.a) * f.rad; f.pos.z = Math.sin(f.a) * f.rad;
        f.pos.y = f.baseY + Math.sin(f.t * 0.8) * 1.2;
        f.cool -= dt;
        // only one flyer attacks at a time
        if (d < 10 && f.cool <= 0 && p.alive && !this.flyers.some(o => o.state === 'dive')) { f.state = 'dive'; sfxPlay.screech(0.25); }
        f.m.root.rotation.y = Math.atan2(-Math.sin(f.a) * f.w, Math.cos(f.a) * f.w);
      } else if (f.state === 'dive') {
        const s = 6.5 * dt / (d || 1);
        f.pos.x += dx * s; f.pos.y += dy * s; f.pos.z += dz * s;
        f.m.root.rotation.y = Math.atan2(dx, dz);
        if (d < 1.0) {
          G.damage(12); G.bloodBurst(f.pos.clone(), new THREE.Vector3(0, -1, 0), 4, 0.5);
          p.vel.x += dx / d * 4; p.vel.z += dz / d * 4;
          f.state = 'back'; f.cool = 6 + Math.random() * 4;
        }
        if (d > 16) f.state = 'back';
      } else {
        // fly back to its orbit
        f.a = Math.atan2(f.pos.z, f.pos.x); f.rad = Math.min(R - 1.5, Math.max(1.5, Math.hypot(f.pos.x, f.pos.z)));
        f.baseY = f.pos.y + 2; f.state = 'circle';
      }
      const r = Math.hypot(f.pos.x, f.pos.z); if (r > R - 0.8) { f.pos.x *= (R - 0.8) / r; f.pos.z *= (R - 0.8) / r; }
      f.m.anim(f.t, f.state === 'dive' ? 1 : 0.4, f.state === 'dive' ? Math.min(1, 4 / (d + 0.1)) : 0);
    }
    for (let i = this.corpses.length - 1; i >= 0; i--) {
      const c = this.corpses[i]; c.t += dt; c.v.y -= GRAV * dt; c.root.position.addScaledVector(c.v, dt); c.model.die(c.t);
      if (c.t > 4) { this.root.remove(c.root); this.corpses.splice(i, 1); }
    }
  }

  updateLights(dt) {
    const p = this.G.player, t = this.G.time;
    for (const s of this.sconces) s.fl.scale.set(0.45 + Math.sin(t * 13 + s.ph) * 0.05, 0.75 + Math.sin(t * 9 + s.ph) * 0.1, 1);
    const near = this.sconces.slice().sort((a, b) => a.pos.distanceToSquared(p.pos) - b.pos.distanceToSquared(p.pos));
    this.lights.forEach((l, i) => {
      const s = near[i]; if (!s) { l.intensity = 0; return; }
      l.position.copy(s.pos); l.position.y += 0.5; l.position.multiplyScalar(1).setX(s.pos.x * 0.93).setZ(s.pos.z * 0.93);
      l.intensity = 18 + Math.sin(t * 11 + s.ph) * 3;
    });
  }

  // ---------------- weapon hooks ----------------
  hitscan(o, d, max) {
    let bt = max, best = null;
    for (const f of this.flyers) {
      if (f.dead) continue;
      const t = raySphere(o, d, f.pos.x, f.pos.y, f.pos.z, 0.75);      // generous: a sniper shot at a flying target on a phone
      if (t !== null && t < bt) { bt = t; best = { enemy: f, head: false, dist: t }; }
    }
    // round wall: solve |o + t d| = R in the horizontal plane, take the exit point
    const a = d.x * d.x + d.z * d.z;
    let wallT = max, normal = null;
    if (a > 1e-6) {
      const b = 2 * (o.x * d.x + o.z * d.z), c = o.x * o.x + o.z * o.z - R * R, disc = b * b - 4 * a * c;
      if (disc >= 0) { const t = (-b + Math.sqrt(disc)) / (2 * a); if (t > 0 && t < wallT) { wallT = t; const hx = o.x + d.x * t, hz = o.z + d.z * t; normal = new THREE.Vector3(-hx / R, 0, -hz / R); } }
    }
    if (d.y < 0) { const t = -o.y / d.y; if (t > 0 && t < wallT) { wallT = t; normal = new THREE.Vector3(0, 1, 0); } }
    if (best && bt < wallT) { best.point = o.clone().addScaledVector(d, bt); best.normal = d.clone().negate(); return best; }
    if (normal) return { dist: wallT, point: o.clone().addScaledVector(d, wallT), normal };
    return null;
  }

  damageEnemy(f, dmg, hit, dir) {
    const G = this.G, p = G.player;
    f.dead = true; this.kills++;
    sfxPlay.splat(); sfxPlay.screech(0.3);
    G.bloodBurst(hit.point, dir, 30, 1.4);
    this.root.remove(f.m.root);
    // the body keeps falling for a moment
    const body = G.M.makeFlyer(); body.root.position.copy(f.pos); this.root.add(body.root);
    this.corpses.push({ root: body.root, model: body, v: dir.clone().multiplyScalar(6).add(new THREE.Vector3(0, 2, 0)), t: 0 });
    // the burst launches you up
    this.combo++; this.bestCombo = Math.max(this.bestCombo, this.combo); this.comboT = 4;
    const boost = BOOST * (1 + 0.15 * Math.min(this.combo - 1, 8));
    p.vel.y = Math.max(p.vel.y, 0) + boost; p.grounded = false; this.detach(0.3);
    G.refill(1);
    sfxPlay.boost(this.combo);
    G.combo(this.combo > 1 ? `×${this.combo}  ВЗЛЁТ` : 'ВЗЛЁТ');
    Platform.haptic('heavy');
    if (this.combo >= 3) sayOne(['Отличный трамплин.', 'Спасибо за толчок.', 'Выше!', 'Ещё одного!'], { gap: 4 });
    else if (Math.random() < 0.3) sayOne(['Лопнул.', 'Попал.'], { gap: 6 });
    return true;
  }

  // the recoil is the engine: a push opposite to where you aim
  onFire(w, f, hits, kills) {
    const p = this.G.player;
    if (kills) {
      // the burst of the monster wins over the recoil: keep only a little sideways push
      p.vel.x -= f.x * IMPULSE * 0.3; p.vel.z -= f.z * IMPULSE * 0.3;
      if (this.wallT >= 0) this.detach(0.35);
      return;
    }
    if (-f.y > 0.3 && p.vel.y < 0) p.vel.y *= 0.25;     // shooting down also catches your fall
    p.vel.addScaledVector(f, -IMPULSE);
    if (p.vel.y > 0.5) { p.grounded = false; }
    if (this.wallT >= 0) this.detach(0.35);
  }

  groundAt(pt) { return pt.y > -1 && Math.hypot(pt.x, pt.z) < R ? 0 : -Infinity; }

  result(REC) {
    const h = Math.floor(this.maxH), newRecord = this.maxH > REC.shaftHeight;
    if (newRecord) REC.shaftHeight = this.maxH;
    return {
      title: this.deathBy === 'dark' ? 'Тьма догнала' : 'Сожран в шахте',
      sub: newRecord ? 'Новый рекорд высоты.' : `Рекорд: ${Math.floor(REC.shaftHeight)} м`, newRecord,
      stats: [['высота', h + ' м'], ['летунов сбито', this.kills], ['лучшая серия', '×' + this.bestCombo], ['рекорд', Math.floor(REC.shaftHeight) + ' м']],
    };
  }
  dispose() {}
}

function segDist(x, z, b) {
  const vx = b.bx - b.ax, vz = b.bz - b.az, l2 = vx * vx + vz * vz;
  const t = Math.max(0, Math.min(1, ((x - b.ax) * vx + (z - b.az) * vz) / l2));
  return Math.hypot(x - (b.ax + vx * t), z - (b.az + vz * t));
}
function raySphere(o, d, cx, cy, cz, r) {
  const ox = o.x - cx, oy = o.y - cy, oz = o.z - cz;
  const b = ox * d.x + oy * d.y + oz * d.z, c = ox * ox + oy * oy + oz * oz - r * r, h = b * b - c;
  if (h < 0) return null;
  const t = -b - Math.sqrt(h); return t > 0 ? t : null;
}
const _cw = new THREE.Vector3();
function camWorld(G) { return G.camera.getWorldPosition(_cw); }
function textSprite(text, color = '#ffd24a') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96;
  const g = c.getContext('2d'); g.font = '600 56px Oswald, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = color; g.globalAlpha = 0.85; g.fillText(text, 256, 50);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: true }));
  s.scale.set(2.4, 0.45, 1); return s;
}
