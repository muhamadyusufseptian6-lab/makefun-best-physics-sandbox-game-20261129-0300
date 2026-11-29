// physics.js — inti fisika Verlet: partikel + constraint (batang, pegas, tali).
// Satu langkah fixed-step: integrasi -> constraint -> tabrakan.
// Semua deterministik: tanpa Math.random, tanpa wall clock.

import { TUNING as T } from './config.js';

// Satu titik massa. px/py = posisi langkah sebelumnya (Verlet).
// Simpul tetap (fixed) menyimpan baseX: saat gempa, tanah bergerak dan
// simpul tetap ikut bergeser — menara di atasnya tertinggal dan tertekuk.
export function makeParticle(x, y, r, invMass, opts = {}) {
  const p = {
    x, y, px: x, py: y, r,
    invMass,
    fixed: !!opts.fixed,
    wheel: !!opts.wheel,
    dead: false,
    grounded: false,
    kind: opts.kind || 'node',
  };
  if (p.fixed) p.baseX = x;
  return p;
}

export function makeStick(a, b, rest, material) {
  return {
    a, b, rest,
    material, // 'wood' | 'steel' | 'axle'
    broken: false,
  };
}

export function makeSpring(a, b, rest) {
  return { a, b, rest };
}

export function makeRope(a, b, rest) {
  return { a, b, rest };
}

// Gaya luar per partikel untuk satu langkah (gravitasi + angin + gempa).
// env: { windAccel, quakeAccel, simTime, rng } — rng hanya untuk debu visual, bukan gerak.
export function integrate(particles, dt, env) {
  const g = T.GRAVITY * dt * dt;
  const w = env.windAccel * dt * dt;
  const q = env.quakeAccel * dt * dt;
  const qo = env.quakeOffset || 0;
  for (const p of particles) {
    // Simpul tetap menempel di tanah: saat gempa, tanah bergeser dan mereka ikut.
    if (p.fixed && p.baseX !== undefined) {
      p.x = p.baseX + qo;
      p.px = p.x;
      continue;
    }
    if (p.fixed || p.dead) continue;
    let vx = (p.x - p.px) * T.AIR_DRAG;
    let vy = (p.y - p.py) * T.AIR_DRAG;
    // Batas kecepatan per langkah: cegah ledakan Verlet saat batang putus
    // atau tabrakan dalam — simulasi tetap adil saat kacau.
    const MAXV = 26;
    if (vx > MAXV) vx = MAXV; else if (vx < -MAXV) vx = -MAXV;
    if (vy > MAXV) vy = MAXV; else if (vy < -MAXV) vy = -MAXV;
    p.px = p.x;
    p.py = p.y;
    // Roda kena angin lebih sedikit (berat, nempel tanah); simpul ringan kena penuh.
    const windK = p.wheel ? 0.35 : 1;
    // Gempa mengguncang makin keras makin tinggi — seperti bangunan sungguhan:
    // puncak menara tercambuk, kaki menara relatif diam.
    const quakeK = 1 + ((T.GROUND_Y - p.y) / T.GROUND_Y) * 1.6;
    p.x += vx + w * windK + q * quakeK;
    p.y += vy + g;
  }
}

// Dorong roda yang digerakkan pemain (tombol kanan/kiri).
export function driveWheels(particles, dir, dt) {
  if (dir === 0) return;
  for (const p of particles) {
    if (!p.wheel || p.dead) continue;
    const vx = p.x - p.px;
    if (dir > 0 && vx < T.WHEEL_MAX_SPEED * dt) {
      p.x += T.WHEEL_DRIVE * dt * dt;
    } else if (dir < 0 && vx > -T.WHEEL_MAX_SPEED * dt) {
      p.x -= T.WHEEL_DRIVE * dt * dt;
    }
  }
}

function solveStick(particles, s, events) {
  const pa = particles[s.a];
  const pb = particles[s.b];
  if (!pa || !pb || pa.dead || pb.dead) return;
  let dx = pb.x - pa.x;
  let dy = pb.y - pa.y;
  const dist = Math.hypot(dx, dy) || 0.0001;
  const strain = dist / s.rest;
  // Batang putus kalau ketarik terlalu jauh — bunyi KRAK + serpihan.
  const limit = s.material === 'steel' ? T.STEEL_BREAK : T.WOOD_BREAK;
  if (strain > limit && s.material !== 'axle') {
    s.broken = true;
    events.push({ type: 'snap', x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2, material: s.material });
    return;
  }
  const diff = (dist - s.rest) / dist;
  const wa = pa.invMass;
  const wb = pb.invMass;
  const sum = wa + wb;
  if (sum === 0) return;
  const ka = (wa / sum) * T.STICK_STIFFNESS;
  const kb = (wb / sum) * T.STICK_STIFFNESS;
  dx *= diff;
  dy *= diff;
  if (!pa.fixed) { pa.x += dx * ka; pa.y += dy * ka; }
  if (!pb.fixed) { pb.x -= dx * kb; pb.y -= dy * kb; }
}

function solveSpring(particles, s) {
  const pa = particles[s.a];
  const pb = particles[s.b];
  if (!pa || !pb || pa.dead || pb.dead) return;
  const dx = pb.x - pa.x;
  const dy = pb.y - pa.y;
  const dist = Math.hypot(dx, dy) || 0.0001;
  // Pegas Hooke sebagai constraint lunak: tarik sebagian ke panjang diam.
  const k = T.SPRING_STIFFNESS;
  const f = ((dist - s.rest) / dist) * k;
  const wa = pa.invMass;
  const wb = pb.invMass;
  const sum = wa + wb;
  if (sum === 0) return;
  const ka = wa / sum;
  const kb = wb / sum;
  // Redaman: kurangi kecepatan relatif sepanjang pegas.
  const rvx = (pb.x - pb.px) - (pa.x - pa.px);
  const rvy = (pb.y - pb.py) - (pa.y - pa.py);
  const nx = dx / dist;
  const ny = dy / dist;
  const rel = (rvx * nx + rvy * ny) * (1 - T.SPRING_DAMPING) * 0.5;
  if (!pa.fixed) {
    pa.x += dx * f * ka + nx * rel * ka;
    pa.y += dy * f * ka + ny * rel * ka;
  }
  if (!pb.fixed) {
    pb.x -= dx * f * kb + nx * rel * kb;
    pb.y -= dy * f * kb + ny * rel * kb;
  }
}

function solveRope(particles, r) {
  const pa = particles[r.a];
  const pb = particles[r.b];
  if (!pa || !pb || pa.dead || pb.dead) return;
  const dx = pb.x - pa.x;
  const dy = pb.y - pa.y;
  const dist = Math.hypot(dx, dy) || 0.0001;
  // Tali cuma menarik kalau kepanjangan; kalau kendor, diam saja.
  if (dist <= r.rest) return;
  const diff = (dist - r.rest) / dist;
  const wa = pa.invMass;
  const wb = pb.invMass;
  const sum = wa + wb;
  if (sum === 0) return;
  const ka = wa / sum;
  const kb = wb / sum;
  if (!pa.fixed) { pa.x += dx * diff * ka; pa.y += dy * diff * ka; }
  if (!pb.fixed) { pb.x -= dx * diff * kb; pb.y -= dy * diff * kb; }
}

export function solveConstraints(world, events) {
  const { particles, sticks, springs, ropes } = world;
  for (let i = 0; i < T.CONSTRAINT_ITERATIONS; i++) {
    for (const s of sticks) {
      if (!s.broken) solveStick(particles, s, events);
    }
    for (const s of springs) solveSpring(particles, s);
    for (const r of ropes) solveRope(particles, r);
  }
  // Buang batang yang putus supaya tidak dihitung lagi.
  if (sticks.some((s) => s.broken)) {
    world.sticks = sticks.filter((s) => !s.broken);
  }
}

// Tabrakan: tanah (dua sisi jurang), dinding, air jurang, dan antar-partikel.
export function collide(world, events) {
  const { particles } = world;
  for (const p of particles) {
    if (p.dead || p.fixed) continue;
    p.grounded = false;
    const onGround = p.x < T.GAP_LEFT || p.x > T.GAP_RIGHT;
    if (onGround && p.y + p.r > T.GROUND_Y) {
      const impact = p.y - p.py;
      p.y = T.GROUND_Y - p.r;
      // Gesekan tanah: rem kecepatan horizontal.
      p.px = p.x - (p.x - p.px) * T.GROUND_FRICTION;
      p.grounded = true;
      if (impact > 9) {
        events.push({ type: 'thud', x: p.x, y: p.y, hard: impact > 16 });
      }
    }
    if (p.x - p.r < T.WALL_LEFT) {
      p.x = T.WALL_LEFT + p.r;
      p.px = p.x + (p.x - p.px) * T.WALL_BOUNCE;
    }
    if (p.x + p.r > T.WALL_RIGHT) {
      p.x = T.WALL_RIGHT - p.r;
      p.px = p.x + (p.x - p.px) * T.WALL_BOUNCE;
    }
    // Jatuh ke air di jurang: ciprat, lalu tenggelam.
    if (!onGround && p.y - p.r > T.WATER_Y && !p.dead) {
      p.dead = true;
      events.push({ type: 'splash', x: p.x, y: T.WATER_Y });
    }
    if (p.y > T.VIEW_H + 80) p.dead = true;
  }
  // Partikel vs partikel (n kecil, O(n^2) masih murah).
  for (let i = 0; i < particles.length; i++) {
    const a = particles[i];
    if (a.dead) continue;
    for (let j = i + 1; j < particles.length; j++) {
      const b = particles[j];
      if (b.dead) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const min = a.r + b.r;
      const d2 = dx * dx + dy * dy;
      if (d2 >= min * min || d2 === 0) continue;
      const dist = Math.sqrt(d2);
      const push = (min - dist) / dist;
      const wa = a.invMass;
      const wb = b.invMass;
      const sum = wa + wb;
      if (sum === 0) continue;
      const ka = wa / sum;
      const kb = wb / sum;
      if (!a.fixed) { a.x -= dx * push * ka; a.y -= dy * push * ka; }
      if (!b.fixed) { b.x += dx * push * kb; b.y += dy * push * kb; }
    }
  }
  // Partikel vs batang (kapsul): papan/balok jadi permukaan padat — roda bisa
  // menanjak, papan bisa jadi lantai. Simpul yang terikat langsung ke batang
  // itu dilewati (biar tidak saling dorong dengan ikatannya sendiri).
  const linked = new Map();
  const linkPair = (u, v) => {
    if (!linked.has(u)) linked.set(u, new Set());
    if (!linked.has(v)) linked.set(v, new Set());
    linked.get(u).add(v);
    linked.get(v).add(u);
  };
  for (const s of world.sticks) linkPair(s.a, s.b);
  for (const s of world.springs) linkPair(s.a, s.b);
  for (const s of world.ropes) linkPair(s.a, s.b);
  for (const s of world.sticks) {
    if (s.material === 'axle') continue;
    const a = particles[s.a];
    const b = particles[s.b];
    if (!a || !b || a.dead || b.dead) continue;
    const rad = s.material === 'steel' ? 7 : 9;
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const len2 = abx * abx + aby * aby || 0.0001;
    for (let pi = 0; pi < particles.length; pi++) {
      const p = particles[pi];
      if (p.dead || p.fixed) continue;
      if (pi === s.a || pi === s.b) continue;
      if (linked.get(s.a)?.has(pi) || linked.get(s.b)?.has(pi)) continue;
      let t = ((p.x - a.x) * abx + (p.y - a.y) * aby) / len2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const cx = a.x + abx * t;
      const cy = a.y + aby * t;
      const dx = p.x - cx;
      const dy = p.y - cy;
      const dist = Math.hypot(dx, dy) || 0.0001;
      const min = p.r + rad;
      if (dist >= min) continue;
      const nx = dx / dist;
      const ny = dy / dist;
      // Dorong keluar sepanjang normal.
      p.x += nx * (min - dist);
      p.y += ny * (min - dist);
      // Kecepatan: buang komponen yang menembus, redam sedikit yang menyinggung.
      let vx = p.x - p.px;
      let vy = p.y - p.py;
      const vn = vx * nx + vy * ny;
      if (vn < 0) { vx -= vn * nx; vy -= vn * ny; }
      vx *= 0.98;
      vy *= 0.98;
      p.px = p.x - vx;
      p.py = p.y - vy;
      p.grounded = true;
    }
  }
}

// Satu langkah penuh. events terisi bunyi/teks yang harus dimainkan render/audio.
export function stepWorld(world, dt, env) {
  const events = [];
  integrate(world.particles, dt, env);
  driveWheels(world.particles, env.driveDir, dt);
  solveConstraints(world, events);
  collide(world, events);
  return events;
}
