// shots.js — scene deterministik: demo awal saat game dibuka, dan empat scene
// screenshot (?shot=menara|ambruk|lompat|bangun). Semua dibangun dari kode
// yang sama dengan permainan biasa — bukan gambar tempelan.

import { TUNING as T } from './config.js';

const G = T.GROUND_Y;

// Menara silang: tiap tingkat dua papan diagonal bersilangan (kaku tapi goyang).
// Tingkat saling berbagi simpul — menaranya satu kesatuan, bukan tumpukan lepas.
// pinBase: kaki dipatok ke tanah (menara demo/sampul) atau berdiri bebas
// (menara yang bisa roboh — kaki bebas bergeser saat gempa).
export function buildCrossTower(world, cx, levels, levelH, halfW, pinBase = true) {
  const G = T.GROUND_Y;
  // Kaki menara dipatok ke tanah — menaranya berdiri, bukan tumpukan lepas.
  const baseMass = pinBase ? 0 : 1;
  let left = world.addParticle(cx - halfW, G, T.NODE_R, baseMass, { fixed: pinBase, kind: 'plank' });
  let right = world.addParticle(cx + halfW, G, T.NODE_R, baseMass, { fixed: pinBase, kind: 'plank' });
  // Fondasi: balok datar di tanah.
  world.addPlankBetween(left, right, 'beam');
  let topLeft = left;
  let topRight = right;
  for (let i = 0; i < levels; i++) {
    const y = G - (i + 1) * levelH;
    const sway = i % 2 === 0 ? 1 : -1;
    const nl = world.addParticle(cx - halfW - sway * 6, y, T.NODE_R, 1, { kind: 'plank' });
    const nr = world.addParticle(cx + halfW + sway * 6, y, T.NODE_R, 1, { kind: 'plank' });
    world.addPlankBetween(topLeft, nr, 'plank');
    world.addPlankBetween(topRight, nl, 'plank');
    // Palang horizontal di TIAP tingkat + tiang vertikal di kedua sisi: tanpa
    // vertikal, silang-X saja adalah mekanisme gunting yang bisa melipat tanpa
    // meregangkan batang sama sekali (titik silang bukan sendi).
    world.addPlankBetween(nl, nr, 'plank');
    world.addPlankBetween(topLeft, nl, 'plank');
    world.addPlankBetween(topRight, nr, 'plank');
    topLeft = nl;
    topRight = nr;
  }
  return { topLeft, topRight, topY: G - levels * levelH };
}

// Kendaraan: sasis papan + dua roda (as otomatis nempel ke ujung sasis).
// Kembalikan {chassis, wheels} supaya pemanggil bisa menyetel kecepatan awal.
export function buildVehicle(world, x, y, len) {
  const chassis = world.addPlank(x, y, x + len, y, 'beam');
  if (!chassis) return null;
  const w1 = world.addWheel(x + 14, y + 26);
  const w2 = world.addWheel(x + len - 14, y + 26);
  return { chassis, wheels: [w1, w2] };
}

// Demo awal saat game dibuka tanpa ?shot= : menara kecil + mobil parkir.
export function buildDemoScene(world) {
  const tower = buildCrossTower(world, 280, 4, 46, 62);
  buildVehicle(world, 400, G - 46, 96);
  // Tali penahan dari puncak menara ke patok tanah.
  const anchor = world.addParticle(120, G, 5, 0, { fixed: true, kind: 'anchor' });
  world.addLinkBetween(anchor, tower.topLeft, 'rope');
}

// ---- scene screenshot ----
export const SHOTS = {
  // Sampul: menara tinggi bergoyang + mobil parkir, angin sepoi.
  menara: {
    steps: 180,
    build(world) {
      buildCrossTower(world, 280, 8, 46, 62);
      buildVehicle(world, 420, G - 46, 96);
      world.windMode = 1;
      world.windStrength = T.WIND_MAX * 0.1;
    },
  },
  // Menara roboh di tengah gempa: lebih tinggi + lebih ramping dari sampul,
  // dan kakinya BERDIRI BEBAS (tidak dipatok) — gempa menggoyang kakinya
  // sampai menara oleng dan ambruk.
  ambruk: {
    steps: 120,
    quakeAtStep: 30,
    build(world) {
      buildCrossTower(world, 280, 10, 46, 55, false);
      buildVehicle(world, 430, G - 46, 96);
    },
  },
  // Mobil melayang di atas jurang — dipanggung di tengah lompatan dengan
  // kecepatan awal hasil luncuran dari tanjakan (fisika yang sama, momen beku).
  lompat: {
    steps: 14,
    build(world) {
      // Tanjakan dipatok — tempat mobil meluncur.
      const r1 = world.addParticle(440, G, T.NODE_R, 0, { fixed: true, kind: 'beam' });
      const r2 = world.addParticle(560, G - 60, T.NODE_R, 0, { fixed: true, kind: 'beam' });
      world.addPlankBetween(r1, r2, 'beam');
      const v = buildVehicle(world, 620, G - 150, 96);
      // Kecepatan awal: melaju 520 px/detik, sedikit naik — roda ikut berputar.
      const vx = 520;
      const vy = -60;
      for (const part of [v.chassis, ...v.wheels]) {
        for (const n of part.nodes) {
          const p = world.particles[n];
          p.px = p.x - vx * T.FIXED_DT;
          p.py = p.y - vy * T.FIXED_DT;
        }
      }
    },
  },
  // Lagi bangun: menara setengah jadi + garis hantu papan yang ditarik.
  bangun: {
    steps: 90,
    ghost: { kind: 'plank', x1: 218, y1: G - 3 * 46, x2: 342, y2: G - 4 * 46 },
    build(world) {
      buildCrossTower(world, 280, 3, 46, 62);
      buildVehicle(world, 430, G - 46, 96);
      // Papan cadangan tergeletak di tanah.
      world.addPlank(120, G - 8, 210, G - 8, 'plank');
      world.addPlank(130, G - 22, 200, G - 22, 'beam');
    },
  },
};
