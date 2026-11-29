// config.js — semua konstanta tuning MENARA GOYANG! di satu tempat.
// Ubah angka di sini saja kalau mau menyetel rasa game-nya.

export const TUNING = {
  // Dunia (piksel; 1 meter = 40 px)
  VIEW_W: 1280,
  VIEW_H: 720,
  PX_PER_M: 40,
  GROUND_Y: 620,
  GAP_LEFT: 560,
  GAP_RIGHT: 760,
  WATER_Y: 668,
  WALL_LEFT: 10,
  WALL_RIGHT: 1270,

  // Fisika
  FIXED_DT: 1 / 60,
  GRAVITY: 1500,
  AIR_DRAG: 0.995,
  CONSTRAINT_ITERATIONS: 30,
  // Kekakuan batang per iterasi: < 1 supaya rantai panjang tidak overshoot
  // (menara "jelly" yang memantul). 10 iterasi x 0,5 tetap kaku, tapi tenang.
  STICK_STIFFNESS: 1,
  GROUND_FRICTION: 0.82,
  WALL_BOUNCE: 0.35,
  WHEEL_DRIVE: 1500,
  WHEEL_MAX_SPEED: 620,

  // Material: [massa, ambang putus (kali panjang diam), warna]
  WOOD_BREAK: 1.18,
  STEEL_BREAK: 1.5,
  WOOD_MASS: 1,
  STEEL_MASS: 2.6,
  WHEEL_MASS: 1.6,
  WHEEL_R: 20,
  NODE_R: 6,

  // Pegas & tali
  SPRING_STIFFNESS: 0.22,
  SPRING_DAMPING: 0.92,

  // Gempa & angin
  QUAKE_SECONDS: 1.4,
  QUAKE_SHAKE_PX: 7,
  QUAKE_PUSH: 1200,
  WIND_MAX: 260,

  // Batas
  MAX_PARTICLES: 220,
  MAX_PARTS: 90,
  MIN_PLANK_LEN: 26,
  MAX_PLANK_LEN: 340,

  // Skor
  RECORD_POP_M: 0.5,
};

export const PART_DEFS = {
  plank: { key: '1', label: 'Papan Kayu', hint: 'Tarik dari satu titik ke titik lain', cost: 1 },
  beam: { key: '2', label: 'Balok Besi', hint: 'Berat, kuat, tapi bikin menara makin berat', cost: 2 },
  wheel: { key: '3', label: 'Roda', hint: 'Klik untuk pasang roda — dekat ujung papan jadi as roda', cost: 2 },
  spring: { key: '4', label: 'Pegas', hint: 'Tarik antar dua titik — mantul!', cost: 2 },
  rope: { key: '5', label: 'Tali Tambang', hint: 'Tarik antar dua titik — cuma bisa menarik', cost: 1 },
};
