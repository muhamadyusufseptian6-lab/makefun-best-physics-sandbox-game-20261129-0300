// world.js — isi dunia: bangun part, hapus part, skor, gempa, angin,
// serpihan visual, dan teks melayang. Fisikanya di physics.js.

import { TUNING as T, PART_DEFS } from './config.js';
import { makeParticle, makeStick, makeSpring, makeRope } from './physics.js';

let partId = 0;

export class World {
  constructor(seed) {
    this.seed = seed;
    this.particles = [];
    this.sticks = [];
    this.springs = [];
    this.ropes = [];
    this.parts = []; // {id, kind, nodes:[idx], links, label}
    this.debris = []; // serpihan visual {x,y,px,py,r,color,life}
    this.floaters = []; // teks melayang {x,y,text,life,color}
    this.splashes = []; // cipratan air {x,y,life}
    this.simTime = 0;
    this.stepCount = 0;
    this.quakeT = 0; // sisa detik gempa
    this.quakePhase = 0;
    this.windMode = 0; // 0 mati, 1 kanan, -1 kiri
    this.windStrength = 0;
    this.bestHeightM = 0;
    this.bestJumpM = 0;
    this.collapseCount = 0;
    this.ambrukShown = false;
    this.snappedTotal = 0;
    this.vehicleBestX = T.GAP_LEFT;
  }

  // ---- konstruksi part ----
  addParticle(x, y, r, invMass, opts) {
    this.particles.push(makeParticle(x, y, r, invMass, opts));
    return this.particles.length - 1;
  }

  // Papan / balok: dua simpul + satu batang. Kembalikan part-nya.
  addPlank(x1, y1, x2, y2, kind) {
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len < T.MIN_PLANK_LEN || len > T.MAX_PLANK_LEN) return null;
    if (this.parts.length >= T.MAX_PARTS) return null;
    const mass = kind === 'beam' ? T.STEEL_MASS : T.WOOD_MASS;
    const a = this.addParticle(x1, y1, T.NODE_R, 1 / mass, { kind });
    const b = this.addParticle(x2, y2, T.NODE_R, 1 / mass, { kind });
    const s = makeStick(a, b, len, kind === 'beam' ? 'steel' : 'wood');
    this.sticks.push(s);
    const part = { id: ++partId, kind, nodes: [a, b], links: [s], label: PART_DEFS[kind].label };
    this.parts.push(part);
    return part;
  }

  // Papan / balok antar dua simpul yang SUDAH ADA (untuk menara bersambung).
  addPlankBetween(a, b, kind) {
    const pa = this.particles[a];
    const pb = this.particles[b];
    if (!pa || !pb) return null;
    const len = Math.hypot(pb.x - pa.x, pb.y - pa.y);
    const s = makeStick(a, b, len, kind === 'beam' ? 'steel' : 'wood');
    this.sticks.push(s);
    const part = { id: ++partId, kind, nodes: [a, b], links: [s], label: PART_DEFS[kind].label };
    this.parts.push(part);
    return part;
  }

  // Pegas / tali antar dua simpul yang sudah ada (rest bisa dipaksa).
  addLinkBetween(a, b, kind, restOverride) {
    const pa = this.particles[a];
    const pb = this.particles[b];
    if (!pa || !pb) return null;
    const len = restOverride ?? Math.hypot(pb.x - pa.x, pb.y - pa.y);
    let link;
    if (kind === 'spring') {
      link = makeSpring(a, b, len);
      this.springs.push(link);
    } else {
      link = makeRope(a, b, len);
      this.ropes.push(link);
    }
    const part = { id: ++partId, kind, nodes: [a, b], links: [link], label: PART_DEFS[kind].label };
    this.parts.push(part);
    return part;
  }

  // Roda: satu partikel besar. Kalau dekat ujung papan/balok, pasang as roda.
  addWheel(x, y) {
    if (this.parts.length >= T.MAX_PARTS) return null;
    const w = this.addParticle(x, y, T.WHEEL_R, 1 / T.WHEEL_MASS, { wheel: true, kind: 'wheel' });
    const links = [];
    let best = null;
    let bestD = 30;
    for (const part of this.parts) {
      if (part.kind !== 'plank' && part.kind !== 'beam') continue;
      for (const n of part.nodes) {
        const p = this.particles[n];
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bestD) { bestD = d; best = n; }
      }
    }
    if (best !== null) {
      const p = this.particles[best];
      const rest = Math.max(10, Math.hypot(p.x - x, p.y - y));
      const axle = makeStick(best, w, rest, 'axle');
      this.sticks.push(axle);
      links.push(axle);
    }
    const part = { id: ++partId, kind: 'wheel', nodes: [w], links, label: 'Roda' };
    this.parts.push(part);
    return part;
  }

  // Pegas / tali: tarik antar dua titik bebas (atau ujung part yang ada).
  addConnector(x1, y1, x2, y2, kind) {
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len < 12 || len > 420) return null;
    if (this.parts.length >= T.MAX_PARTS) return null;
    const a = this.snapNode(x1, y1) ?? this.addParticle(x1, y1, 5, 1, { kind });
    const b = this.snapNode(x2, y2) ?? this.addParticle(x2, y2, 5, 1, { kind });
    let link;
    if (kind === 'spring') {
      link = makeSpring(a, b, len);
      this.springs.push(link);
    } else {
      link = makeRope(a, b, len);
      this.ropes.push(link);
    }
    const part = { id: ++partId, kind, nodes: [a, b], links: [link], label: PART_DEFS[kind].label };
    this.parts.push(part);
    return part;
  }

  // Cari simpul yang sudah ada dalam radius 14 px — biar pegas/tali nempel rapi.
  snapNode(x, y) {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (p.dead) continue;
      if (Math.hypot(p.x - x, p.y - y) < 14) return i;
    }
    return null;
  }

  removePart(part) {
    for (const link of part.links) {
      if (link.rest !== undefined && link.a !== undefined && link.b !== undefined) {
        // batang/pegas/tali: tandai putus, buang dari daftarnya
        const arr = this.sticks.includes(link) ? this.sticks
          : this.springs.includes(link) ? this.springs : this.ropes;
        const i = arr.indexOf(link);
        if (i >= 0) arr.splice(i, 1);
      }
    }
    for (const n of part.nodes) {
      const p = this.particles[n];
      if (p) p.dead = true;
    }
    const i = this.parts.indexOf(part);
    if (i >= 0) this.parts.splice(i, 1);
  }

  partAt(x, y) {
    let best = null;
    let bestD = 26;
    for (const part of this.parts) {
      for (const n of part.nodes) {
        const p = this.particles[n];
        if (!p || p.dead) continue;
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bestD) { bestD = d; best = part; }
      }
    }
    return best;
  }

  clear() {
    this.particles = [];
    this.sticks = [];
    this.springs = [];
    this.ropes = [];
    this.parts = [];
    this.debris = [];
    this.floaters = [];
    this.splashes = [];
    this.bestHeightM = 0;
    this.bestJumpM = 0;
    this.collapseCount = 0;
    this.ambrukShown = false;
    this.snappedTotal = 0;
    this.vehicleBestX = T.GAP_LEFT;
    this.quakeT = 0;
  }

  // ---- gempa & angin ----
  triggerQuake() {
    if (this.quakeT > 0) return false;
    this.quakeT = T.QUAKE_SECONDS;
    this.quakePhase = 0;
    this.addFloater(T.VIEW_W / 2, 180, 'GEMPA!!', '#ff5340');
    return true;
  }

  cycleWind() {
    this.windMode = this.windMode === 0 ? 1 : this.windMode === 1 ? -1 : 0;
    this.windStrength = this.windMode * T.WIND_MAX;
    return this.windMode;
  }

  windAccelAt() {
    if (this.windMode === 0) return 0;
    // Hembusan naik-turun pelan, deterministik dari waktu simulasi.
    const gust = 0.65 + 0.35 * Math.sin(this.simTime * 1.9 + 1.3);
    return this.windStrength * gust;
  }

  quakeAccelAt() {
    if (this.quakeT <= 0) return 0;
    this.quakePhase += T.FIXED_DT;
    // Goyangan pelan (±1,1 Hz): dorongan searah cukup lama untuk mengolengkan
    // menara, bukan getaran cepat yang cuma menggetarkan di tempat.
    return Math.sin(this.quakePhase * 7) * T.QUAKE_PUSH;
  }

  // Geser tanah saat gempa: kaki menara ikut tanah, puncak tertinggal.
  quakeBaseOffset() {
    if (this.quakeT <= 0) return 0;
    return Math.sin(this.quakePhase * 7) * 8;
  }

  // ---- skor ----
  // Tinggi menara = simpul hidup tertinggi di atas tanah, dalam meter.
  heightMeters() {
    let top = T.GROUND_Y;
    for (const p of this.particles) {
      if (p.dead || p.fixed) continue;
      if (p.y < top) top = p.y;
    }
    return Math.max(0, (T.GROUND_Y - top) / T.PX_PER_M);
  }

  // Lompatan = posisi x terjauh roda/partikel yang pernah melewati bibir jurang.
  jumpMeters() {
    return Math.max(0, (this.vehicleBestX - T.GAP_LEFT) / T.PX_PER_M);
  }

  updateScores() {
    const h = this.heightMeters();
    if (h > this.bestHeightM + T.RECORD_POP_M) {
      this.bestHeightM = h;
      this.addFloater(120, 120, `Rekor baru: ${h.toFixed(1).replace('.', ',')} m!`, '#ffb020');
      return 'height';
    }
    if (h > this.bestHeightM) this.bestHeightM = h;
    for (const p of this.particles) {
      if (!p.dead && p.x > this.vehicleBestX) this.vehicleBestX = p.x;
    }
    const j = this.jumpMeters();
    if (j > this.bestJumpM + T.RECORD_POP_M) {
      this.bestJumpM = j;
      this.addFloater(T.GAP_LEFT + 60, 300, `Lompat ${j.toFixed(1).replace('.', ',')} m!`, '#37d67a');
      return 'jump';
    }
    if (j > this.bestJumpM) this.bestJumpM = j;
    return null;
  }

  // ---- efek visual (bukan simulasi) ----
  addFloater(x, y, text, color) {
    this.floaters.push({ x, y, text, color: color || '#fff', life: 2.5 });
  }

  addDebris(x, y, color, n, rng) {
    for (let i = 0; i < n; i++) {
      const a = rng.range(0, Math.PI * 2);
      const sp = rng.range(40, 190);
      this.debris.push({
        x, y,
        px: x - Math.cos(a) * sp * T.FIXED_DT,
        py: y - Math.sin(a) * sp * T.FIXED_DT,
        r: rng.range(2, 5),
        color,
        life: rng.range(0.5, 1.1),
      });
    }
  }

  addDust(x, y, n, rng) {
    for (let i = 0; i < n; i++) {
      this.debris.push({
        x: x + rng.range(-8, 8), y: y + rng.range(-4, 4),
        px: x, py: y,
        r: rng.range(3, 7),
        color: '#cbb98f',
        life: rng.range(0.4, 0.9),
        dust: true,
      });
    }
  }

  tickEffects(dt, rng) {
    for (const d of this.debris) {
      const vx = (d.x - d.px) * 0.985;
      const vy = (d.y - d.py) * 0.985;
      d.px = d.x; d.py = d.y;
      d.x += vx;
      d.y += vy + (d.dust ? -30 : 900) * dt * dt;
      if (d.y > T.GROUND_Y - d.r && !d.dust) { d.y = T.GROUND_Y - d.r; d.py = d.y; }
      d.life -= dt;
    }
    this.debris = this.debris.filter((d) => d.life > 0);
    for (const f of this.floaters) {
      f.y -= 26 * dt;
      f.life -= dt;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
    for (const s of this.splashes) s.life -= dt;
    this.splashes = this.splashes.filter((s) => s.life > 0);
    if (this.quakeT > 0) this.quakeT -= dt;
  }

  // Bersihkan partikel yang mati/tenggelam dari daftar (part ikut hilang).
  sweepDead() {
    if (!this.particles.some((p) => p.dead)) return;
    const remap = new Map();
    const alive = [];
    this.particles.forEach((p, i) => {
      if (!p.dead) { remap.set(i, alive.length); alive.push(p); }
    });
    const keepLink = (l) => remap.has(l.a) && remap.has(l.b);
    this.sticks = this.sticks.filter(keepLink);
    this.springs = this.springs.filter(keepLink);
    this.ropes = this.ropes.filter(keepLink);
    for (const l of [...this.sticks, ...this.springs, ...this.ropes]) {
      l.a = remap.get(l.a);
      l.b = remap.get(l.b);
    }
    for (const part of this.parts) part.nodes = part.nodes.filter((n) => remap.has(n)).map((n) => remap.get(n));
    this.parts = this.parts.filter((part) => part.nodes.length > 0);
    this.particles = alive;
  }
}
