// main.js — pengikat semuanya: boot, loop fixed-step, HUD, mode screenshot.
// Loop: accumulator ter-clamp + fixed timestep 1/60 (lihat game-forge §2).

import { TUNING as T, PART_DEFS } from './config.js';
import { makeRng } from './rng.js';
import { World } from './world.js';
import { stepWorld } from './physics.js';
import { buildBackground, renderWorld } from './render.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import { buildDemoScene, SHOTS } from './shots.js';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SEED = Number(params.get('seed') || 7);
const rng = makeRng(SEED);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const bg = buildBackground(makeRng(SEED + 100));

const world = new World(SEED);
const input = new Input(canvas);
const sfx = new Sfx();

let paused = false;
let shotFrozen = false;
let shake = 0;
let ghost = null;

const $ = (id) => document.getElementById(id);
const hud = {
  height: $('hud-height'),
  jump: $('hud-jump'),
  best: $('hud-best'),
  parts: $('hud-parts'),
  wind: $('btn-wind'),
  sound: $('btn-sound'),
  pause: $('btn-pause'),
  hint: $('hint'),
};

function fmtM(m) {
  return `${m.toFixed(1).replace('.', ',')} m`;
}

function updateHud() {
  const h = world.heightMeters();
  const j = world.jumpMeters();
  hud.height.textContent = `Menara: ${fmtM(h)}`;
  hud.jump.textContent = `Lompatan: ${fmtM(j)}`;
  hud.best.textContent = `Rekor: ${fmtM(Math.max(world.bestHeightM, world.bestJumpM))}`;
  hud.parts.textContent = `Part: ${world.parts.length}/${T.MAX_PARTS}`;
  hud.wind.textContent = world.windMode === 0 ? 'Angin: Mati' : world.windMode > 0 ? 'Angin: Kanan' : 'Angin: Kiri';
  document.querySelectorAll('.tool-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.part === input.selected && !input.eraseMode);
  });
  $('btn-erase').classList.toggle('active', input.eraseMode);
}

// ---- aksi dari input ----
function placeDrag(d) {
  sfx.ensure();
  let part = null;
  if (d.kind === 'plank' || d.kind === 'beam') {
    part = world.addPlank(d.x1, d.y1, d.x2, d.y2, d.kind);
  } else {
    part = world.addConnector(d.x1, d.y1, d.x2, d.y2, d.kind);
  }
  if (part) {
    sfx.play('place');
    if (d.kind === 'spring') sfx.play('boing');
    hud.hint.textContent = `${part.label} terpasang. ${PART_DEFS[d.kind].hint}`;
  } else {
    hud.hint.textContent = 'Tidak bisa dipasang di situ — terlalu pendek, terlalu panjang, atau part sudah penuh.';
  }
  updateHud();
}

input.on('placeDrag', placeDrag);
input.on('placeWheel', (p) => {
  sfx.ensure();
  const part = world.addWheel(p.x, p.y);
  if (part) {
    sfx.play('place');
    hud.hint.textContent = 'Roda terpasang! Tahan tombol panah kanan/kiri untuk jalan.';
  }
  updateHud();
});
input.on('eraseAt', (p) => {
  const part = world.partAt(p.x, p.y);
  if (part) {
    world.removePart(part);
    sfx.play('click');
    hud.hint.textContent = `${part.label} dibongkar.`;
    updateHud();
  }
});
input.on('select', (part) => {
  sfx.ensure();
  sfx.play('click');
  hud.hint.textContent = `${PART_DEFS[part].label} dipilih — ${PART_DEFS[part].hint}`;
  updateHud();
});
input.on('erase', (on) => {
  hud.hint.textContent = on ? 'Mode hapus: klik part yang mau dibongkar.' : 'Mode hapus mati.';
  updateHud();
});
input.on('quake', doQuake);
input.on('wind', () => {
  const mode = world.cycleWind();
  sfx.ensure();
  sfx.play('click');
  hud.hint.textContent = mode === 0 ? 'Angin mati. Tenang lagi.' : mode > 0 ? 'Angin bertiup ke kanan! Awas menara goyang.' : 'Angin bertiup ke kiri! Pegangan yang kuat.';
  updateHud();
});
input.on('clear', () => {
  world.clear();
  buildDemoScene(world);
  hud.hint.textContent = 'Dibongkar semua. Menara demo dibangun lagi — silakan berkreasi.';
  updateHud();
});
input.on('pause', () => {
  paused = !paused;
  hud.pause.textContent = paused ? 'Lanjut' : 'Jeda';
});
input.on('mute', () => {
  const muted = sfx.toggleMute();
  hud.sound.textContent = muted ? 'Suara: Mati' : 'Suara: Nyala';
});

function doQuake() {
  sfx.ensure();
  if (world.triggerQuake()) {
    sfx.play('quake');
    shake = 14;
    hud.hint.textContent = 'GEMPA! Pegangan... eh, tidak ada yang bisa dipegang. Semoga menaranya kuat.';
  }
}

// Tombol DOM (toolbar + aksi).
document.querySelectorAll('.tool-btn').forEach((b) => {
  b.addEventListener('click', () => input.select(b.dataset.part));
});
$('btn-erase').addEventListener('click', () => input.toggleErase());
$('btn-quake').addEventListener('click', doQuake);
$('btn-wind').addEventListener('click', () => input.emit('wind'));
$('btn-clear').addEventListener('click', () => input.emit('clear'));
$('btn-pause').addEventListener('click', () => input.emit('pause'));
$('btn-sound').addEventListener('click', () => input.emit('mute'));

// ---- jalankan event fisika ke suara + efek ----
function handleEvents(events) {
  let snapped = 0;
  for (const ev of events) {
    if (ev.type === 'snap') {
      snapped++;
      world.addDebris(ev.x, ev.y, ev.material === 'steel' ? '#7d8b9c' : '#c98f4e', 10, rng);
      sfx.play('snap');
    } else if (ev.type === 'thud') {
      world.addDust(ev.x, ev.y, ev.hard ? 8 : 3, rng);
      sfx.play(ev.hard ? 'thudHard' : 'thud');
      if (ev.hard) shake = Math.max(shake, 5);
    } else if (ev.type === 'splash') {
      world.splashes.push({ x: ev.x, y: T.WATER_Y, life: 0.7 });
      sfx.play('splash');
      world.addFloater(ev.x, T.WATER_Y - 30, 'BYURR!', '#bfefff');
    }
  }
  if (snapped > 0) {
    world.snappedTotal += snapped;
    if (world.snappedTotal > 0 && world.heightMeters() < world.bestHeightM - 1.5) {
      world.collapseCount++;
      if (!world.ambrukShown) {
        world.ambrukShown = true;
        world.addFloater(T.VIEW_W / 2, 240, 'AMBRUK!', '#ff5340');
      }
    }
  }
  // Menara roboh tanpa ada batang putus (melipat) — tetap teriak AMBRUK!
  if (!world.ambrukShown && world.bestHeightM > 3 && world.heightMeters() < world.bestHeightM - 2) {
    world.ambrukShown = true;
    world.collapseCount++;
    world.addFloater(T.VIEW_W / 2, 240, 'AMBRUK!', '#ff5340');
  }
}

// ---- satu langkah simulasi ----
function stepOnce() {
  world.simTime += T.FIXED_DT;
  world.stepCount++;
  const env = {
    windAccel: world.windAccelAt(),
    quakeAccel: world.quakeAccelAt(),
    quakeOffset: world.quakeBaseOffset(),
    driveDir: input.driveDir,
    simTime: world.simTime,
  };
  const events = stepWorld(world, T.FIXED_DT, env);
  handleEvents(events);
  world.tickEffects(T.FIXED_DT, rng);
  const record = world.updateScores();
  if (record) sfx.play('record');
  if (world.stepCount % 30 === 0) world.sweepDead();
  if (world.quakeT > 0) shake = Math.max(shake, 6);
}

// ---- render ----
function render() {
  ctx.clearRect(0, 0, T.VIEW_W, T.VIEW_H);
  ctx.drawImage(bg, 0, 0);
  const sx = shake > 0.5 ? (rng.next() - 0.5) * shake : 0;
  const sy = shake > 0.5 ? (rng.next() - 0.5) * shake : 0;
  const drag = input.drag
    ? { kind: input.selected, x1: input.drag.x1, y1: input.drag.y1, x2: input.drag.x2, y2: input.drag.y2 }
    : ghost;
  renderWorld(ctx, world, { shakeX: sx, shakeY: sy, ghost: drag, windMode: world.windMode });
  if (shake > 0) shake *= 0.86;
}

// ---- mode screenshot: bangun scene, jalankan langkah tetap, bekukan ----
function runShotMode() {
  const shot = SHOTS[SHOT];
  if (!shot) {
    document.title = 'MENARA GOYANG! — shot tidak dikenal';
    return;
  }
  shot.build(world);
  if (shot.ghost) ghost = shot.ghost;
  for (let i = 0; i < shot.steps; i++) {
    if (shot.quakeAtStep === i) world.triggerQuake();
    if (shot.driveDir) input.driveDir = shot.driveDir;
    stepOnce();
  }
  input.driveDir = 0;
  updateHud();
  render();
  shotFrozen = true;
  document.title = `MENARA GOYANG! — shot ${SHOT}`;
}

// ---- boot ----
if (SHOT && SHOTS[SHOT]) {
  runShotMode();
} else {
  buildDemoScene(world);
  updateHud();
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const frameTime = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (!paused && !shotFrozen) {
      acc += frameTime;
      while (acc >= T.FIXED_DT) {
        stepOnce();
        acc -= T.FIXED_DT;
      }
      updateHud();
    }
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// API kecil untuk tombol & debug.
window.__menaraGoyang = { world, input, updateHud };
