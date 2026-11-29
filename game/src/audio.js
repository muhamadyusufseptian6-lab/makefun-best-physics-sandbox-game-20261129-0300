// audio.js — efek suara disintesis Web Audio API, tanpa file audio.
// AudioContext dibuat setelah interaksi pertama (aturan autoplay browser).

import { mulberry32 } from './rng.js';

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._noiseBuf = null;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const len = this.ctx.sampleRate * 0.5;
      this._noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this._noiseBuf.getChannelData(0);
      // Noise dari RNG ber-seed juga — tidak ada Math.random di mana pun.
      const next = mulberry32(1234567);
      for (let i = 0; i < len; i++) data[i] = next() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _osc(type, f0, f1, dur, gain) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t);
    o.stop(t + dur);
  }

  _noise(dur, gain, freq) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(g).connect(this.ctx.destination);
    src.start(t);
    src.stop(t + dur);
  }

  // Bunyi per event dari simulasi.
  play(name) {
    if (!this.ctx || this.muted) return;
    switch (name) {
      case 'place': this._osc('triangle', 320, 520, 0.08, 0.12); break;
      case 'snap': this._noise(0.16, 0.35, 1400); this._osc('square', 180, 60, 0.12, 0.12); break;
      case 'thud': this._noise(0.1, 0.2, 500); break;
      case 'thudHard': this._noise(0.22, 0.4, 700); this._osc('sine', 90, 40, 0.2, 0.25); break;
      case 'splash': this._noise(0.3, 0.3, 900); break;
      case 'boing': this._osc('sine', 160, 420, 0.22, 0.18); break;
      case 'quake': this._noise(1.2, 0.4, 220); this._osc('sine', 55, 30, 1.2, 0.3); break;
      case 'record': this._osc('triangle', 520, 520, 0.1, 0.15); setTimeout(() => this._osc('triangle', 660, 660, 0.12, 0.15), 110); setTimeout(() => this._osc('triangle', 880, 880, 0.2, 0.15), 230); break;
      case 'click': this._osc('square', 700, 700, 0.04, 0.08); break;
      default: break;
    }
  }
}
