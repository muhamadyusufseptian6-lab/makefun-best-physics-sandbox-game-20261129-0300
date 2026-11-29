// rng.js — satu-satunya sumber keacakan di game ini.
// Semua yang acak (awan, serpihan, goyangan angin) lewat RNG ber-seed,
// jadi seed yang sama + langkah yang sama = permainan yang sama.
// TIDAK PERNAH pakai Math.random() di dalam simulasi.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// RNG kecil untuk kebutuhan sekali jalan (mis. posisi awan saat boot).
// Tetap deterministik selama seed-nya sama.
export function makeRng(seed) {
  const next = mulberry32(seed);
  return {
    next,
    range(min, max) {
      return min + (max - min) * next();
    },
    int(min, max) {
      return Math.floor(min + (max - min + 1) * next());
    },
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
  };
}
