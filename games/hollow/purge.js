// Mode 1, "Зачистка": a rotten house built from a random grid of rooms and corridors.
// Kill every monster on the floor, then a door down opens; each floor has more and nastier monsters.
//
// The world is a grid of 3 m cells. Collision, line of sight, bullets and monster pathfinding
// all work on that grid, which keeps the math simple and fast on a phone.
import * as THREE from './three.min.js';
import { sfxPlay, say, sayOne } from './audio.js';

const CELL = 3, WALL_H = 3.4, N = 28, PR = 0.35;

const TYPES = {
  crawler: { hp: 45, speed: 4.4, dmg: 11, reach: 1.4, rate: 0.85, pitch: 1.5 },
  hollow:  { hp: 140, speed: 2.1, dmg: 24, reach: 2.1, rate: 1.4, pitch: 0.7 },
  spitter: { hp: 85, speed: 1.6, dmg: 13, reach: 15, rate: 2.3, pitch: 1.0, ranged: true },
  flyer:   { hp: 35, speed: 3.6, dmg: 9, reach: 1.3, rate: 1.0, pitch: 1.8, fly: 1.9 },
};
const KILL_LINES = ['Минус один.', 'Лежать.', 'Фиолетовая. Как всегда.', 'Ещё один.', 'Не вставай.', 'Тихо теперь.'];

export class Purge {
  constructor(G) { this.G = G; this.weapons = ['shotgun', 'pistol']; this.floor = 1; this.kills = 0; this.totalTime = 0; }

  build() { this.makeFloor(); }

  // ---------------- level generation ----------------
  makeFloor() {
    const G = this.G, M = G.M;
    if (this.root) { G.scene.remove(this.root); this.root.traverse(o => o.geometry && !o.userData.shared && o.geometry.dispose()); }
    G.clearDecals();
    const root = this.root = new THREE.Group(); G.scene.add(root);
    G.scene.fog = new THREE.FogExp2(0x050308, 0.045);
    G.scene.background = new THREE.Color(0x020103);
    G.scene.environment = G.ENV; G.scene.environmentIntensity = 0.12;
    root.add(new THREE.HemisphereLight(0x4a4258, 0x100a0c, 0.8));

    // carve rooms, then join each room to the nearest earlier one with an L-shaped corridor
    const grid = this.grid = new Uint8Array(N * N);
    const rooms = this.rooms = [];
    const nRooms = Math.min(11, 6 + this.floor);
    for (let t = 0; t < 400 && rooms.length < nRooms; t++) {
      const w = 3 + (Math.random() * 4 | 0), h = 3 + (Math.random() * 4 | 0);
      const x = 1 + (Math.random() * (N - w - 2) | 0), y = 1 + (Math.random() * (N - h - 2) | 0);
      if (rooms.some(r => x < r.x + r.w + 1 && x + w + 1 > r.x && y < r.y + r.h + 1 && y + h + 1 > r.y)) continue;
      rooms.push({ x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1) });
    }
    for (const r of rooms) for (let i = r.x; i < r.x + r.w; i++) for (let j = r.y; j < r.y + r.h; j++) grid[j * N + i] = 1;
    for (let i = 1; i < rooms.length; i++) {
      let best = rooms[0], bd = 1e9;
      for (let j = 0; j < i; j++) { const d = Math.abs(rooms[j].cx - rooms[i].cx) + Math.abs(rooms[j].cy - rooms[i].cy); if (d < bd) { bd = d; best = rooms[j]; } }
      this.corridor(rooms[i].cx, rooms[i].cy, best.cx, best.cy);
    }
    // one extra loop so the house is not a pure tree
    if (rooms.length > 4) this.corridor(rooms[rooms.length - 1].cx, rooms[rooms.length - 1].cy, rooms[1].cx, rooms[1].cy);

    // walls: every empty cell touching a floor cell becomes a block
    const wallCells = [], floorCells = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      if (grid[j * N + i]) { floorCells.push([i, j]); continue; }
      let near = false;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) if (this.isFloor(i + di, j + dj)) near = true;
      if (near) wallCells.push([i, j]);
    }
    const tWall = M.TEX.wall.clone(); tWall.needsUpdate = true; tWall.repeat.set(1, 1);
    const wallMat = new THREE.MeshStandardMaterial({ map: M.TEX.wall, bumpMap: M.TEX.wall, bumpScale: 1.5, roughness: 0.85 });
    const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(CELL, WALL_H, CELL), wallMat, wallCells.length);
    const m = new THREE.Matrix4();
    wallCells.forEach(([i, j], k) => { m.makeTranslation(i * CELL + CELL / 2, WALL_H / 2, j * CELL + CELL / 2); walls.setMatrixAt(k, m); });
    root.add(walls);
    const floorMat = new THREE.MeshStandardMaterial({ map: M.TEX.floor, bumpMap: M.TEX.floor, bumpScale: 1, roughness: 0.7 });
    const ceilMat = new THREE.MeshStandardMaterial({ map: M.TEX.ceiling, roughness: 0.95 });
    const fg = new THREE.PlaneGeometry(CELL, CELL); fg.rotateX(-Math.PI / 2);
    const cg = new THREE.PlaneGeometry(CELL, CELL); cg.rotateX(Math.PI / 2);
    const floors = new THREE.InstancedMesh(fg, floorMat, floorCells.length), ceils = new THREE.InstancedMesh(cg, ceilMat, floorCells.length);
    floorCells.forEach(([i, j], k) => {
      m.makeTranslation(i * CELL + CELL / 2, 0, j * CELL + CELL / 2); floors.setMatrixAt(k, m);
      m.makeTranslation(i * CELL + CELL / 2, WALL_H, j * CELL + CELL / 2); ceils.setMatrixAt(k, m);
    });
    root.add(floors, ceils);
    // skirting boards: a thin dark strip along the bottom of every wall face
    // (gives the rooms a real, built look for almost no cost)
    const skirtMat = new THREE.MeshStandardMaterial({ map: M.TEX.wood, color: 0x3a2a20, roughness: 0.7 });
    const skirts = [];
    for (const [i, j] of floorCells) for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!this.isFloor(i + di, j + dj)) skirts.push([i, j, di, dj]);
    const sk = new THREE.InstancedMesh(new THREE.BoxGeometry(CELL, 0.16, 0.05), skirtMat, skirts.length);
    const q = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1), pos = new THREE.Vector3();
    skirts.forEach(([i, j, di, dj], k) => {
      pos.set(i * CELL + CELL / 2 + di * (CELL / 2 - 0.025), 0.08, j * CELL + CELL / 2 + dj * (CELL / 2 - 0.025));
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), di ? Math.PI / 2 : 0); m.compose(pos, q, s1); sk.setMatrixAt(k, m);
    });
    root.add(sk);

    // lamps: one per room, some dead, a small pool of real lights follows the nearest ones
    this.lamps = [];
    for (const r of rooms) {
      const l = M.makeLamp(); l.position.set(r.cx * CELL + CELL / 2, WALL_H, r.cy * CELL + CELL / 2); root.add(l);
      const dead = Math.random() < 0.25;
      if (dead) { l.userData.bulb.material = new THREE.MeshStandardMaterial({ color: 0x222018 }); l.userData.halo.visible = false; }
      this.lamps.push({ obj: l, dead, ph: Math.random() * 10, flick: Math.random() < 0.4 });
    }
    this.lights = [];
    for (let i = 0; i < 4; i++) { const pl = new THREE.PointLight(0xff9a50, 0, 11, 1.7); root.add(pl); this.lights.push(pl); }
    this.lightT = 0;

    // props and old stains
    for (const r of rooms) {
      for (let k = 0; k < 2; k++) if (Math.random() < 0.6) {
        const c = M.makeCrate(); const cx = (Math.random() < 0.5 ? r.x : r.x + r.w - 1), cy = r.y + (Math.random() * r.h | 0);
        c.position.set(cx * CELL + CELL / 2 + (Math.random() - 0.5), 0, cy * CELL + CELL / 2 + (Math.random() - 0.5)); c.rotation.y = Math.random();
        root.add(c);
      }
      if (Math.random() < 0.5) { const cd = M.makeCandles(); cd.position.set((r.x + Math.random() * r.w) * CELL, 0, (r.y + Math.random() * r.h) * CELL); root.add(cd); }
      for (let k = 0; k < 2; k++) G.decal(new THREE.Vector3((r.x + Math.random() * r.w) * CELL, 0.005, (r.y + Math.random() * r.h) * CELL), new THREE.Vector3(0, 1, 0), 0.6 + Math.random() * 1.4);
    }

    // player in the first room, exit in the room farthest from it by walking distance
    const start = rooms[0];
    const p = G.player; p.pos.set(start.cx * CELL + CELL / 2, 0, start.cy * CELL + CELL / 2); p.vel.set(0, 0, 0);
    this.flow = new Int16Array(N * N); this.computeFlow(start.cx, start.cy);
    let far = rooms[1] || start; for (const r of rooms) if (this.flow[r.cy * N + r.cx] > this.flow[far.cy * N + far.cx]) far = r;
    p.yaw = Math.atan2(-(far.cx - start.cx), -(far.cy - start.cy));
    this.exitRoom = far; this.exit = null; this.exitOpen = false;

    // monsters
    this.enemies = [];
    const count = 6 + this.floor * 3;
    const pool = this.floor === 1 ? ['crawler', 'crawler', 'hollow'] : this.floor === 2 ? ['crawler', 'crawler', 'hollow', 'spitter', 'flyer'] : ['crawler', 'hollow', 'hollow', 'spitter', 'flyer', 'flyer'];
    for (let k = 0; k < count; k++) {
      const r = rooms[1 + (Math.random() * (rooms.length - 1) | 0)] || start;
      if (r === start) continue;
      this.spawn(pool[Math.random() * pool.length | 0], (r.x + 0.5 + Math.random() * (r.w - 1)) * CELL, (r.y + 0.5 + Math.random() * (r.h - 1)) * CELL);
    }
    // pickups
    this.pickups = [];
    for (const r of rooms.slice(1)) {
      if (Math.random() < 0.55) this.addPickup(Math.random() < 0.5 ? 'med' : 'ammo', (r.x + Math.random() * r.w) * CELL, (r.y + Math.random() * r.h) * CELL);
    }
    this.corpses = [];
    this.projectiles = [];
    G.toast(`Этаж ${this.floor}`, 'Убей всех. Потом ищи дверь вниз.', 3);
    if (this.floor === 1) setTimeout(() => say('Опять этот дом. Ладно. Зачищу каждый этаж.', { force: true }), 600);
    else sayOne(['Ниже. Ещё ниже.', 'Здесь пахнет хуже.', 'Слышу их. Они знают, что я пришёл.'], { force: true });
  }

  corridor(x0, y0, x1, y1) {
    const wide = Math.random() < 0.3;
    const dig = (x, y) => { this.grid[y * N + x] = 1; if (wide && y + 1 < N - 1) this.grid[(y + 1) * N + x] = 1; };
    let x = x0, y = y0;
    const horizFirst = Math.random() < 0.5;
    const stepX = () => { while (x !== x1) { x += Math.sign(x1 - x); dig(x, y); } };
    const stepY = () => { while (y !== y1) { y += Math.sign(y1 - y); dig(x, y); } };
    if (horizFirst) { stepX(); stepY(); } else { stepY(); stepX(); }
  }
  isFloor(i, j) { return i >= 0 && j >= 0 && i < N && j < N && this.grid[j * N + i] === 1; }
  wallAt(x, z) { return !this.isFloor(Math.floor(x / CELL), Math.floor(z / CELL)); }

  // breadth-first distances from the player's cell; monsters walk downhill on it
  computeFlow(pi, pj) {
    const f = this.flow; f.fill(-1);
    const q = [pj * N + pi]; f[q[0]] = 0;
    for (let h = 0; h < q.length; h++) {
      const c = q[h], i = c % N, j = (c / N) | 0;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ni = i + di, nj = j + dj;
        if (this.isFloor(ni, nj) && f[nj * N + ni] < 0) { f[nj * N + ni] = f[c] + 1; q.push(nj * N + ni); }
      }
    }
  }

  // push a circle out of wall cells (used for the player and every monster)
  collide(p, r) {
    const ci = Math.floor(p.x / CELL), cj = Math.floor(p.z / CELL);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const i = ci + di, j = cj + dj;
      if (this.isFloor(i, j)) continue;
      const nx = THREE.MathUtils.clamp(p.x, i * CELL, i * CELL + CELL), nz = THREE.MathUtils.clamp(p.z, j * CELL, j * CELL + CELL);
      const dx = p.x - nx, dz = p.z - nz, d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        const d = Math.sqrt(d2) || 0.0001;
        p.x = nx + dx / d * r; p.z = nz + dz / d * r;
      }
    }
  }

  lineOfSight(a, b) {
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), n = Math.ceil(d / 0.5);
    for (let k = 1; k < n; k++) if (this.wallAt(a.x + dx * k / n, a.z + dz * k / n)) return false;
    return true;
  }

  spawn(type, x, z) {
    const G = this.G, M = G.M, T = TYPES[type];
    const model = type === 'crawler' ? M.makeCrawler() : type === 'hollow' ? M.makeHollow() : type === 'spitter' ? M.makeSpitter() : M.makeFlyer();
    model.root.position.set(x, T.fly || 0, z); model.root.rotation.y = Math.random() * 6;
    this.root.add(model.root);
    const hpK = 1 + (this.floor - 1) * 0.12;
    this.enemies.push({ type, T, model, pos: model.root.position, hp: T.hp * hpK, maxHp: T.hp * hpK, state: 'idle', cool: 1 + Math.random(),
      attack: 0, speed: 0, wander: Math.random() * 6, growlT: 2 + Math.random() * 6, t: Math.random() * 10, hitT: 0, dead: false });
  }

  addPickup(kind, x, z) {
    const M = this.G.M, o = kind === 'med' ? M.makeMedkit() : M.makeAmmo();
    o.position.set(x, 0.1, z); this.root.add(o);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.TEX.glow, color: kind === 'med' ? 0xff5050 : 0xffd080, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.35 }));
    glow.scale.setScalar(1.1); glow.position.y = 0.2; o.add(glow);
    this.pickups.push({ kind, o });
  }

  // ---------------- per frame ----------------
  update(dt) {
    const G = this.G, p = G.player, inp = G.input;
    this.totalTime += dt;
    // movement relative to where you look
    if (p.alive) {
      const sp = 5.2, fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
      const mx = inp.move.x, my = inp.move.y;
      const tx = (fx * my + -fz * mx) * sp, tz = (fz * my + fx * mx) * sp;
      p.vel.x = THREE.MathUtils.damp(p.vel.x, tx, 12, dt); p.vel.z = THREE.MathUtils.damp(p.vel.z, tz, 12, dt);
      if (inp.jumpPressed && p.grounded) { p.vel.y = 6.2; p.grounded = false; }
    } else { p.vel.x *= 0.9; p.vel.z *= 0.9; }
    p.vel.y -= 20 * dt;
    p.pos.addScaledVector(p.vel, dt);
    if (p.pos.y <= 0) { if (!p.grounded && p.vel.y < -6) sfxPlay.land(); p.pos.y = 0; p.vel.y = 0; p.grounded = true; }
    if (p.pos.y > WALL_H - 1.8) { p.pos.y = WALL_H - 1.8; p.vel.y = Math.min(0, p.vel.y); }
    this.collide(p.pos, PR);
    const hs = Math.hypot(p.vel.x, p.vel.z);
    p.moving = p.grounded ? Math.min(1, hs / 5) : 0;
    this.stepT = (this.stepT || 0) + hs * dt; if (this.stepT > 2.2 && p.grounded) { this.stepT = 0; sfxPlay.step(); }

    // flow field refresh
    this.flowT = (this.flowT || 0) - dt;
    if (this.flowT <= 0) { this.flowT = 0.35; this.computeFlow(Math.floor(p.pos.x / CELL), Math.floor(p.pos.z / CELL)); }

    this.updateLights(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);

    // pickups spin and get collected
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const k = this.pickups[i]; k.o.rotation.y += dt * 1.5; k.o.position.y = 0.1 + Math.sin(G.time * 3 + i) * 0.05;
      if (k.o.position.distanceTo(_v.set(p.pos.x, 0.1, p.pos.z)) < 1.1) {
        const ok = k.kind === 'med' ? G.heal(35) : G.addAmmo('shotgun', 12);
        if (ok) { sfxPlay.pickup(); G.toast(k.kind === 'med' ? '+35 здоровья' : '+12 патронов', '', 1.2); this.root.remove(k.o); this.pickups.splice(i, 1); }
      }
    }
    // exit door
    if (this.exitOpen) {
      this.exit.rotation.y += dt * 0.3;
      this.exit.children[0].material.opacity = 0.65 + Math.sin(G.time * 3) * 0.2;
      if (Math.hypot(p.pos.x - this.exit.position.x, p.pos.z - this.exit.position.z) < 1.3) { sfxPlay.door(); this.floor++; G.heal(25); this.makeFloor(); }
    }
    const left = this.enemies.filter(e => !e.dead).length;
    G.info(left ? `${left}` : 'ДВЕРЬ', left ? `этаж ${this.floor} · осталось` : `этаж ${this.floor} · иди вниз`);
  }

  updateLights(dt) {
    const G = this.G, p = G.player;
    for (const l of this.lamps) {
      l.obj.rotation.z = Math.sin(G.time * 0.8 + l.ph) * 0.04;
      if (l.dead) continue;
      const on = !l.flick || Math.sin(G.time * 13 + l.ph) + Math.sin(G.time * 5.3 + l.ph * 2) > -1.2;
      l.on = on; l.obj.userData.halo.visible = on;
      l.obj.userData.bulb.material.color.setHex(on ? 0xffc27a : 0x302a20);
    }
    this.lightT -= dt;
    if (this.lightT <= 0) {
      this.lightT = 0.25;
      const live = this.lamps.filter(l => !l.dead).sort((a, b) => a.obj.position.distanceToSquared(p.pos) - b.obj.position.distanceToSquared(p.pos));
      this.lights.forEach((pl, i) => { pl.userData.lamp = live[i] || null; });
    }
    for (const pl of this.lights) {
      const l = pl.userData.lamp;
      if (!l) { pl.intensity = 0; continue; }
      pl.position.copy(l.obj.position); pl.position.y -= 1.0;
      pl.intensity = l.on ? 24 : 0;
    }
  }

  updateEnemies(dt) {
    const G = this.G, p = G.player;
    let nearest = 99;
    for (const e of this.enemies) {
      e.t += dt;
      if (e.dead) continue;
      if (e.state === 'chase') nearest = Math.min(nearest, e.pos.distanceTo(p.pos));
      const T = e.T, pos = e.pos;
      const dx = p.pos.x - pos.x, dz = p.pos.z - pos.z, dist = Math.hypot(dx, dz);
      // notice the player: seen within 16 m, or anything closer than 4 m
      if (e.state === 'idle' && p.alive && (dist < 4 || (dist < 16 && this.lineOfSight(pos, p.pos)))) { e.state = 'chase'; sfxPlay.growl(T.pitch, 0.3); }
      let tx = 0, tz = 0, want = 0;
      if (e.state === 'chase' && p.alive) {
        const see = dist < 22 && this.lineOfSight(pos, p.pos);
        if (see) { tx = dx / dist; tz = dz / dist; }
        else {
          // walk downhill on the distance field toward the player
          const i = Math.floor(pos.x / CELL), j = Math.floor(pos.z / CELL);
          let best = this.flow[j * N + i], bi = i, bj = j;
          for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = this.flow[(j + dj) * N + i + di]; if (this.isFloor(i + di, j + dj) && v >= 0 && (best < 0 || v < best)) { best = v; bi = i + di; bj = j + dj; } }
          const gx = bi * CELL + CELL / 2 - pos.x, gz = bj * CELL + CELL / 2 - pos.z, gl = Math.hypot(gx, gz) || 1;
          tx = gx / gl; tz = gz / gl;
        }
        want = T.speed;
        if (T.ranged) { if (see && dist < 9) want = -T.speed * 0.6; else if (see && dist < 13) want = 0; }
        else if (dist < T.reach * 0.8) want = 0;
        if (e.type === 'hollow' && dist < 6 && see) want = 3.4;           // it lunges when you are close
        e.cool -= dt;
        if (e.cool <= 0 && see && dist < T.reach) {
          e.cool = T.rate; e.attack = 1;
          if (T.ranged) this.spit(e); else setTimeout(() => { if (!e.dead && p.alive && Math.hypot(p.pos.x - pos.x, p.pos.z - pos.z) < T.reach + 0.4) G.damage(T.dmg); }, 220);
          sfxPlay.growl(T.pitch * 1.2, 0.35);
        }
      } else {
        // idle wandering
        e.wander += (Math.random() - 0.5) * dt * 2; tx = Math.sin(e.wander); tz = Math.cos(e.wander); want = T.speed * 0.25;
      }
      e.growlT -= dt;
      if (e.growlT <= 0) { e.growlT = 3 + Math.random() * 6; if (dist < 18) (e.type === 'flyer' ? sfxPlay.screech(0.15) : sfxPlay.growl(T.pitch, 0.18)); }
      // separation so they do not stack into one
      for (const o of this.enemies) if (o !== e && !o.dead) { const ox = pos.x - o.pos.x, oz = pos.z - o.pos.z, d = Math.hypot(ox, oz); if (d < 1 && d > 0) { tx += ox / d * 0.8; tz += oz / d * 0.8; } }
      const tl = Math.hypot(tx, tz) || 1;
      e.speed = THREE.MathUtils.damp(e.speed, Math.abs(want), 6, dt);
      const dir = Math.sign(want) || 1;
      pos.x += tx / tl * e.speed * dir * dt; pos.z += tz / tl * e.speed * dir * dt;
      this.collide(pos, e.type === 'hollow' ? 0.45 : 0.5);
      if (T.fly) pos.y = T.fly + Math.sin(e.t * 2) * 0.25;
      // face the player when chasing, else the walking direction
      const face = e.state === 'chase' ? Math.atan2(dx, dz) : Math.atan2(tx, tz);
      let dy = face - e.model.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      e.model.root.rotation.y += dy * Math.min(1, dt * 6);
      e.attack = Math.max(0, e.attack - dt * 2.5);
      e.hitT = Math.max(0, e.hitT - dt);
      e.model.anim(e.t, Math.min(1, e.speed / T.speed), e.attack, e.hitT > 0);
    }
    // the camera picks up interference when something hunting you is close
    G.interference = THREE.MathUtils.clamp(1 - (nearest - 2) / 8, 0, 1);
    // dead bodies collapse and slowly sink
    for (const c of this.corpses) {
      c.t += dt;
      c.model.die(c.t);
      if (c.fly) c.root.position.y = Math.max(0.7, c.root.position.y - dt * 6);
    }
  }

  spit(e) {
    const G = this.G, M = G.M, p = G.player;
    sfxPlay.spit();
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), M.MAT.mouthGlow);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.TEX.glow, color: 0xa35cff, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.scale.setScalar(0.9); s.add(glow);
    s.position.copy(e.pos); s.position.y = 0.9;
    const target = new THREE.Vector3(p.pos.x, p.pos.y + 1.2, p.pos.z);
    const v = target.sub(s.position).normalize().multiplyScalar(11);
    this.root.add(s); this.projectiles.push({ s, v, life: 3, dmg: e.T.dmg });
  }
  updateProjectiles(dt) {
    const G = this.G, p = G.player;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const b = this.projectiles[i]; b.life -= dt;
      b.v.y -= 3 * dt; b.s.position.addScaledVector(b.v, dt);
      const hitP = Math.hypot(b.s.position.x - p.pos.x, b.s.position.z - p.pos.z) < 0.6 && b.s.position.y > p.pos.y && b.s.position.y < p.pos.y + 1.9;
      if (hitP) G.damage(b.dmg);
      if (hitP || b.life <= 0 || b.s.position.y < 0 || this.wallAt(b.s.position.x, b.s.position.z)) {
        G.bloodBurst(b.s.position, new THREE.Vector3(0, 1, 0), 8, 0.6); sfxPlay.splat();
        this.root.remove(b.s); b.s.geometry.dispose(); this.projectiles.splice(i, 1);
      }
    }
  }

  // ---------------- weapons ask this ----------------
  hitscan(o, d, max) {
    // walls, floor and ceiling by marching the ray in small steps
    let wallT = max, normal = new THREE.Vector3();
    const step = 0.08;
    for (let t = 0.1; t < max; t += step) {
      const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
      if (y <= 0 || y >= WALL_H || this.wallAt(x, z)) {
        wallT = t;
        if (y <= 0) normal.set(0, 1, 0); else if (y >= WALL_H) normal.set(0, -1, 0);
        else { const px = o.x + d.x * (t - step), pz = o.z + d.z * (t - step);
          normal.set(Math.floor(x / CELL) !== Math.floor(px / CELL) ? -Math.sign(d.x) : 0, 0, Math.floor(z / CELL) !== Math.floor(pz / CELL) ? -Math.sign(d.z) : 0).normalize(); }
        break;
      }
    }
    let best = null, bt = wallT;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const m = e.model, base = e.pos;
      // body sphere at mid height, head sphere at the head
      const rot = m.root.rotation.y;
      const hx = base.x + Math.sin(rot) * (m.headZ || 0), hz = base.z + Math.cos(rot) * (m.headZ || 0);
      for (const [cx, cy, cz, r, head] of [[base.x, base.y + (e.T.fly ? 0 : m.height * 0.45), base.z, m.hitR, false], [hx, base.y + m.headY, hz, 0.24, true]]) {
        const t = raySphere(o, d, cx, cy, cz, r);
        if (t !== null && t < bt) { bt = t; best = { enemy: e, head: head && e.type !== 'spitter', dist: t }; }
      }
    }
    if (best) { best.point = o.clone().addScaledVector(d, bt); best.normal = d.clone().negate(); return best; }
    if (wallT < max) return { dist: wallT, point: o.clone().addScaledVector(d, wallT), normal };
    return null;
  }

  damageEnemy(e, dmg, hit, dir) {
    const G = this.G;
    e.hp -= dmg; e.hitT = 0.15; e.state = 'chase';
    e.pos.x += dir.x * 0.08; e.pos.z += dir.z * 0.08;
    // wounds leave purple on the wall behind
    if (Math.random() < 0.5) {
      const h = this.hitscan(hit.point.clone().addScaledVector(dir, 0.6), dir, 4);
      if (h && !h.enemy && h.point) G.decal(h.point, h.normal, 0.5 + Math.random() * 0.7);
    }
    if (e.hp > 0) return false;
    e.dead = true; this.kills++;
    sfxPlay.splat(); sfxPlay.growl(e.T.pitch * 0.8, 0.25);
    G.bloodBurst(hit.point, dir, 26, 1.2);
    G.decal(new THREE.Vector3(e.pos.x, 0.005, e.pos.z), new THREE.Vector3(0, 1, 0), 1.6 + Math.random());
    this.corpses.push({ root: e.model.root, model: e.model, t: 0, fly: !!e.T.fly });
    if (Math.random() < 0.25) this.addPickup(Math.random() < 0.5 ? 'ammo' : 'med', e.pos.x, e.pos.z);
    if (Math.random() < 0.45) sayOne(KILL_LINES);
    const left = this.enemies.filter(x => !x.dead).length;
    if (!left) this.openExit();
    return true;
  }

  openExit() {
    const G = this.G, M = G.M, r = this.exitRoom;
    const g = new THREE.Group();
    // a glowing purple hatch in the floor
    const ring = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: 0x7a2cff, transparent: true, opacity: 0.8 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; g.add(ring);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.06, 8, 40), G.M.MAT.metal); rim.rotation.x = Math.PI / 2; rim.position.y = 0.03; g.add(rim);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.TEX.glow, color: 0xa35cff, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.6 }));
    glow.scale.set(3, 3, 1); glow.position.y = 0.8; g.add(glow);
    const l = new THREE.PointLight(0xa35cff, 12, 9, 1.6); l.position.y = 1; g.add(l);
    g.position.set(r.cx * CELL + CELL / 2, 0, r.cy * CELL + CELL / 2);
    this.root.add(g); this.exit = g; this.exitOpen = true;
    sfxPlay.door();
    G.toast('Этаж чист', 'Фиолетовый люк открылся. Найди его.', 3.5);
    say('Этаж чист. Иду ниже.', { force: true });
  }

  groundAt() { return 0; }

  result(REC) {
    const newRecord = this.floor > REC.purgeFloor || (this.floor === REC.purgeFloor && this.kills > REC.purgeKills);
    if (newRecord) { REC.purgeFloor = this.floor; REC.purgeKills = this.kills; }
    return {
      title: 'Дом забрал тебя', sub: newRecord ? 'Новый рекорд.' : `Рекорд: этаж ${REC.purgeFloor}`, newRecord,
      stats: [['этаж', this.floor], ['убийств', this.kills], ['время', fmtTime(this.totalTime)], ['рекорд', `этаж ${REC.purgeFloor}`]],
    };
  }
  dispose() {}
}

const _v = new THREE.Vector3();
function raySphere(o, d, cx, cy, cz, r) {
  const ox = o.x - cx, oy = o.y - cy, oz = o.z - cz;
  const b = ox * d.x + oy * d.y + oz * d.z, c = ox * ox + oy * oy + oz * oz - r * r, h = b * b - c;
  if (h < 0) return null;
  const t = -b - Math.sqrt(h);
  return t > 0 ? t : null;
}
function fmtTime(s) { const m = Math.floor(s / 60); return m + ':' + String(Math.floor(s % 60)).padStart(2, '0'); }
