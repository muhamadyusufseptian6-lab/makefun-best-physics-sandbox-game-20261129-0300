// input.js — satu tempat mengubah event mentah (mouse, keyboard, tombol DOM)
// jadi aksi semantik game: pilih part, tarik, pasang roda, hapus, gempa, angin.

import { PART_DEFS } from './config.js';

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.selected = 'plank';
    this.eraseMode = false;
    this.drag = null; // {x1,y1,x2,y2} saat menarik papan/pegas/tali
    this.mouse = { x: 0, y: 0, down: false };
    this.keys = new Set();
    this.driveDir = 0; // -1 kiri, +1 kanan
    this.handlers = {};
    this._bind();
  }

  on(event, fn) {
    this.handlers[event] = fn;
  }

  emit(event, data) {
    if (this.handlers[event]) this.handlers[event](data);
  }

  select(part) {
    if (!PART_DEFS[part]) return;
    this.selected = part;
    this.eraseMode = false;
    this.emit('select', part);
  }

  toggleErase() {
    this.eraseMode = !this.eraseMode;
    this.drag = null;
    this.emit('erase', this.eraseMode);
  }

  posOf(e) {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (this.canvas.width / r.width),
      y: (e.clientY - r.top) * (this.canvas.height / r.height),
    };
  }

  _bind() {
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      c.setPointerCapture(e.pointerId);
      const p = this.posOf(e);
      this.mouse.down = true;
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      if (this.eraseMode) {
        this.emit('eraseAt', p);
        return;
      }
      if (this.selected === 'wheel') {
        this.emit('placeWheel', p);
        return;
      }
      this.drag = { x1: p.x, y1: p.y, x2: p.x, y2: p.y };
    });
    c.addEventListener('pointermove', (e) => {
      const p = this.posOf(e);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      if (this.drag) {
        this.drag.x2 = p.x;
        this.drag.y2 = p.y;
      }
    });
    c.addEventListener('pointerup', (e) => {
      if (!this.drag) return;
      const d = this.drag;
      this.drag = null;
      this.emit('placeDrag', { ...d, kind: this.selected });
    });
    c.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.keys.add(e.code);
      const k = e.key.toLowerCase();
      if (PART_DEFS[k] || ['1', '2', '3', '4', '5'].includes(k)) {
        const part = Object.keys(PART_DEFS).find((name) => PART_DEFS[name].key === k) || k;
        this.select(part);
      } else if (k === 'q') this.emit('quake');
      else if (k === 'w') this.emit('wind');
      else if (k === 'r') this.emit('clear');
      else if (k === 'e') this.toggleErase();
      else if (k === 'p') this.emit('pause');
      else if (k === 'm') this.emit('mute');
      else if (k === ' ') { e.preventDefault(); this.emit('quake'); }
      this._updateDrive();
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      this._updateDrive();
    });
  }

  _updateDrive() {
    const left = this.keys.has('ArrowLeft') || this.keys.has('KeyA');
    const right = this.keys.has('ArrowRight') || this.keys.has('KeyD');
    this.driveDir = right ? 1 : left ? -1 : 0;
  }
}
