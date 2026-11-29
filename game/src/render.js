// render.js — semua gambar: latar pre-render sekali, lalu part, efek, dan
// pratinjau drag tiap frame. Tanpa gambar eksternal — semua digambar kode.

import { TUNING as T } from './config.js';

// Latar statis digambar sekali ke offscreen canvas (langit, warung, tanah, air).
export function buildBackground(rng) {
  const c = document.createElement('canvas');
  c.width = T.VIEW_W;
  c.height = T.VIEW_H;
  const g = c.getContext('2d');

  // Langit sore.
  const sky = g.createLinearGradient(0, 0, 0, T.GROUND_Y);
  sky.addColorStop(0, '#7ec8f2');
  sky.addColorStop(0.55, '#bfe6f7');
  sky.addColorStop(1, '#ffe9b8');
  g.fillStyle = sky;
  g.fillRect(0, 0, T.VIEW_W, T.GROUND_Y + 2);

  // Matahari + awan.
  g.fillStyle = '#fff3c4';
  g.beginPath(); g.arc(1120, 110, 46, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffe27a';
  g.beginPath(); g.arc(1120, 110, 34, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.92)';
  for (let i = 0; i < 7; i++) {
    const cx = rng.range(40, 1240);
    const cy = rng.range(50, 240);
    const s = rng.range(0.7, 1.5);
    g.beginPath();
    g.ellipse(cx, cy, 52 * s, 16 * s, 0, 0, Math.PI * 2);
    g.ellipse(cx + 30 * s, cy + 6, 38 * s, 13 * s, 0, 0, Math.PI * 2);
    g.fill();
  }

  // Bukit jauh.
  g.fillStyle = '#8fbf7f';
  g.beginPath();
  g.moveTo(0, T.GROUND_Y);
  for (let x = 0; x <= T.VIEW_W; x += 80) {
    g.lineTo(x, T.GROUND_Y - 60 - Math.sin(x * 0.008 + 1) * 34);
  }
  g.lineTo(T.VIEW_W, T.GROUND_Y);
  g.closePath(); g.fill();
  g.fillStyle = '#79ab6b';
  g.beginPath();
  g.moveTo(0, T.GROUND_Y);
  for (let x = 0; x <= T.VIEW_W; x += 80) {
    g.lineTo(x, T.GROUND_Y - 26 - Math.sin(x * 0.011 + 4) * 18);
  }
  g.lineTo(T.VIEW_W, T.GROUND_Y);
  g.closePath(); g.fill();

  // Warung Pak Slamet di kiri: dinding, atap, papan nama.
  g.fillStyle = '#f7ead0';
  g.fillRect(28, 470, 190, 150);
  g.fillStyle = '#c65b3c';
  g.beginPath();
  g.moveTo(14, 474); g.lineTo(232, 474); g.lineTo(214, 440); g.lineTo(32, 440); g.closePath(); g.fill();
  g.fillStyle = '#8a4b2d';
  g.fillRect(28, 470, 190, 10);
  g.fillStyle = '#5a3a22';
  g.fillRect(96, 540, 54, 80);
  g.fillStyle = '#2e4a2e';
  g.fillRect(36, 486, 176, 44);
  g.fillStyle = '#ffe9a8';
  g.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  g.textAlign = 'center';
  g.fillText('WARUNG PAK SLAMET', 124, 506);
  g.font = '12px "Trebuchet MS", Verdana, sans-serif';
  g.fillText('KOPI • MENARA • JURANG', 124, 524);
  // Bendera kecil di atap warung.
  g.strokeStyle = '#5a3a22'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(124, 440); g.lineTo(124, 408); g.stroke();
  g.fillStyle = '#e23b2e';
  g.beginPath(); g.moveTo(124, 408); g.lineTo(152, 416); g.lineTo(124, 424); g.closePath(); g.fill();

  // Tanah: dua sisi jurang + rumput.
  g.fillStyle = '#7a5230';
  g.fillRect(0, T.GROUND_Y, T.GAP_LEFT, T.VIEW_H - T.GROUND_Y);
  g.fillRect(T.GAP_RIGHT, T.GROUND_Y, T.VIEW_W - T.GAP_RIGHT, T.VIEW_H - T.GROUND_Y);
  g.fillStyle = '#5da24a';
  g.fillRect(0, T.GROUND_Y, T.GAP_LEFT, 12);
  g.fillRect(T.GAP_RIGHT, T.GROUND_Y, T.VIEW_W - T.GAP_RIGHT, 12);
  // Tebing jurang.
  g.fillStyle = '#6b4526';
  g.fillRect(T.GAP_LEFT - 8, T.GROUND_Y, 8, T.VIEW_H - T.GROUND_Y);
  g.fillRect(T.GAP_RIGHT, T.GROUND_Y, 8, T.VIEW_H - T.GROUND_Y);
  // Air di dasar jurang.
  const water = g.createLinearGradient(0, T.WATER_Y, 0, T.VIEW_H);
  water.addColorStop(0, '#3fa7c4');
  water.addColorStop(1, '#1d6f8e');
  g.fillStyle = water;
  g.fillRect(T.GAP_LEFT, T.WATER_Y, T.GAP_RIGHT - T.GAP_LEFT, T.VIEW_H - T.WATER_Y);
  g.strokeStyle = 'rgba(255,255,255,0.55)';
  g.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const wy = T.WATER_Y + 10 + i * 8;
    g.beginPath();
    for (let x = T.GAP_LEFT + 6; x < T.GAP_RIGHT - 6; x += 14) {
      g.lineTo(x, wy + Math.sin(x * 0.12 + i * 2) * 2);
    }
    g.stroke();
  }
  // Papan "JURANG 5 METER — LOMPAT AJA DULU".
  g.fillStyle = '#5a3a22';
  g.fillRect(T.GAP_LEFT + 62, T.GROUND_Y - 58, 6, 58);
  g.fillRect(T.GAP_LEFT + 132, T.GROUND_Y - 58, 6, 58);
  g.fillStyle = '#fff2cf';
  g.fillRect(T.GAP_LEFT + 44, T.GROUND_Y - 92, 112, 38);
  g.strokeStyle = '#5a3a22'; g.lineWidth = 2;
  g.strokeRect(T.GAP_LEFT + 44, T.GROUND_Y - 92, 112, 38);
  g.fillStyle = '#7a2d16';
  g.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  g.fillText('JURANG 5 METER', T.GAP_LEFT + 100, T.GROUND_Y - 76);
  g.font = '11px "Trebuchet MS", Verdana, sans-serif';
  g.fillText('LOMPAT AJA DULU', T.GAP_LEFT + 100, T.GROUND_Y - 61);

  // Penggaris tinggi di kiri (meter).
  g.fillStyle = 'rgba(255,255,255,0.75)';
  g.fillRect(8, 90, 26, T.GROUND_Y - 90);
  g.strokeStyle = '#4a3220'; g.lineWidth = 1;
  g.strokeRect(8, 90, 26, T.GROUND_Y - 90);
  g.fillStyle = '#4a3220';
  g.font = 'bold 10px Verdana, sans-serif';
  g.textAlign = 'left';
  for (let m = 0; m <= 12; m++) {
    const y = T.GROUND_Y - m * T.PX_PER_M;
    if (y < 92) break;
    g.fillRect(8, y, m % 2 === 0 ? 12 : 7, 1);
    if (m % 2 === 0) g.fillText(`${m}m`, 36, y + 3);
  }
  return c;
}

// ---- gambar part ----
function drawPlank(g, ax, ay, bx, by, kind) {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const w = kind === 'beam' ? 7 : 9;
  g.beginPath();
  g.moveTo(ax + nx * w, ay + ny * w);
  g.lineTo(bx + nx * w, by + ny * w);
  g.lineTo(bx - nx * w, by - ny * w);
  g.lineTo(ax - nx * w, ay - ny * w);
  g.closePath();
  if (kind === 'beam') {
    g.fillStyle = '#5d6b7a';
    g.fill();
    g.strokeStyle = '#33404e';
    g.lineWidth = 2;
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.35)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
    // Baut di ujung.
    g.fillStyle = '#2c3844';
    g.beginPath(); g.arc(ax, ay, 3, 0, Math.PI * 2); g.arc(bx, by, 3, 0, Math.PI * 2); g.fill();
  } else {
    g.fillStyle = '#c98f4e';
    g.fill();
    g.strokeStyle = '#8a5a28';
    g.lineWidth = 2;
    g.stroke();
    // Serat kayu.
    g.strokeStyle = 'rgba(122,74,32,0.55)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(ax + nx * 3, ay + ny * 3);
    g.lineTo(bx + nx * 3, by + ny * 3);
    g.moveTo(ax - nx * 3, ay - ny * 3);
    g.lineTo(bx - nx * 3, by - ny * 3);
    g.stroke();
  }
}

function drawWheel(g, p, angle) {
  g.save();
  g.translate(p.x, p.y);
  g.fillStyle = '#2b2f36';
  g.beginPath(); g.arc(0, 0, p.r, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#17191d'; g.lineWidth = 3; g.stroke();
  g.rotate(angle);
  g.strokeStyle = '#d8dee6'; g.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.cos((i * Math.PI) / 2) * (p.r - 4), Math.sin((i * Math.PI) / 2) * (p.r - 4));
    g.stroke();
  }
  g.restore();
  g.fillStyle = '#ffb020';
  g.beginPath(); g.arc(p.x, p.y, 5, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#8a5a00'; g.lineWidth = 1.5; g.stroke();
}

function drawSpring(g, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const coils = Math.max(4, Math.floor(len / 16));
  g.strokeStyle = '#e23b2e';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(ax, ay);
  for (let i = 1; i < coils; i++) {
    const t = i / coils;
    const off = (i % 2 === 0 ? 1 : -1) * 8;
    g.lineTo(ax + dx * t + nx * off, ay + dy * t + ny * off);
  }
  g.lineTo(bx, by);
  g.stroke();
}

function drawRope(g, ax, ay, bx, by, slack) {
  // Tali kendor melengkung ke bawah kalau panjangnya melebihi jarak lurus.
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const sag = Math.max(0, (slack - len) * 0.45);
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2 + sag;
  g.strokeStyle = '#a9803e';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(ax, ay);
  g.quadraticCurveTo(mx, my, bx, by);
  g.stroke();
  g.strokeStyle = 'rgba(90,58,20,0.6)';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(ax, ay);
  g.quadraticCurveTo(mx, my + 2, bx, by);
  g.stroke();
}

// Gambar seluruh dunia ke ctx. view: {shakeX, shakeY, ghost, windMode}
export function renderWorld(g, world, view) {
  g.save();
  if (view.shakeX || view.shakeY) g.translate(view.shakeX, view.shakeY);

  // Tali & pegas dulu (di belakang papan).
  for (const r of world.ropes) {
    const a = world.particles[r.a];
    const b = world.particles[r.b];
    if (!a || !b || a.dead || b.dead) continue;
    drawRope(g, a.x, a.y, b.x, b.y, r.rest);
  }
  for (const s of world.springs) {
    const a = world.particles[s.a];
    const b = world.particles[s.b];
    if (!a || !b || a.dead || b.dead) continue;
    drawSpring(g, a.x, a.y, b.x, b.y);
  }
  // Batang (papan & balok).
  for (const s of world.sticks) {
    if (s.material === 'axle') continue;
    const a = world.particles[s.a];
    const b = world.particles[s.b];
    if (!a || !b || a.dead || b.dead) continue;
    drawPlank(g, a.x, a.y, b.x, b.y, s.material);
  }
  // As roda (garis tipis).
  g.strokeStyle = '#3a3f47';
  g.lineWidth = 4;
  for (const s of world.sticks) {
    if (s.material !== 'axle') continue;
    const a = world.particles[s.a];
    const b = world.particles[s.b];
    if (!a || !b || a.dead || b.dead) continue;
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
  }
  // Simpul ujung papan.
  for (const part of world.parts) {
    if (part.kind !== 'plank' && part.kind !== 'beam') continue;
    for (const n of part.nodes) {
      const p = world.particles[n];
      if (!p || p.dead) continue;
      g.fillStyle = part.kind === 'beam' ? '#33404e' : '#8a5a28';
      g.beginPath(); g.arc(p.x, p.y, 4.5, 0, Math.PI * 2); g.fill();
    }
  }
  // Roda (dengan sudut putar dari kecepatan).
  for (const p of world.particles) {
    if (!p.wheel || p.dead) continue;
    const vx = p.x - p.px;
    p._ang = (p._ang || 0) + vx / Math.max(p.r, 1);
    drawWheel(g, p, p._ang);
  }
  // Serpihan & debu.
  for (const d of world.debris) {
    g.globalAlpha = Math.max(0, Math.min(1, d.life * 1.6));
    g.fillStyle = d.color;
    g.beginPath(); g.arc(d.x, d.y, d.r, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  // Cipratan air.
  for (const s of world.splashes) {
    g.globalAlpha = Math.max(0, s.life);
    g.strokeStyle = '#dff6ff';
    g.lineWidth = 2;
    g.beginPath(); g.arc(s.x, s.y, (1 - s.life) * 26 + 4, Math.PI, 0); g.stroke();
  }
  g.globalAlpha = 1;
  // Teks melayang.
  g.textAlign = 'center';
  for (const f of world.floaters) {
    g.globalAlpha = Math.max(0, Math.min(1, f.life));
    g.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
    g.lineWidth = 5;
    g.strokeStyle = 'rgba(40,20,0,0.7)';
    g.strokeText(f.text, f.x, f.y);
    g.fillStyle = f.color;
    g.fillText(f.text, f.x, f.y);
  }
  g.globalAlpha = 1;

  // Pratinjau drag (garis hantu saat menarik papan/pegas/tali).
  if (view.ghost) {
    const gh = view.ghost;
    g.save();
    g.globalAlpha = 0.65;
    g.setLineDash([8, 6]);
    if (gh.kind === 'wheel') {
      g.strokeStyle = '#ffb020';
      g.lineWidth = 3;
      g.beginPath(); g.arc(gh.x, gh.y, T.WHEEL_R, 0, Math.PI * 2); g.stroke();
    } else {
      g.strokeStyle = gh.kind === 'beam' ? '#5d6b7a' : '#c98f4e';
      g.lineWidth = 9;
      g.beginPath(); g.moveTo(gh.x1, gh.y1); g.lineTo(gh.x2, gh.y2); g.stroke();
      g.fillStyle = '#fff';
      g.font = 'bold 13px Verdana, sans-serif';
      g.textAlign = 'left';
      const lenM = (Math.hypot(gh.x2 - gh.x1, gh.y2 - gh.y1) / T.PX_PER_M).toFixed(1);
      g.fillText(`${lenM} m`, (gh.x1 + gh.x2) / 2 + 12, (gh.y1 + gh.y2) / 2 - 10);
    }
    g.restore();
  }

  // Indikator angin di langit.
  if (view.windMode !== 0) {
    g.save();
    g.globalAlpha = 0.85;
    g.fillStyle = '#fff';
    g.font = 'bold 15px Verdana, sans-serif';
    g.textAlign = 'left';
    const dir = view.windMode > 0 ? '>>>' : '<<<';
    g.fillText(`ANGIN ${dir}`, view.windMode > 0 ? 1060 : 90, 46);
    g.restore();
  }
  g.restore();
}
