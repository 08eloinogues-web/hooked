import { settings } from '../core/settings';

type Mat = 'card' | 'wood' | 'metal' | 'rubber' | 'cloth' | 'clay';
export type Loop = 'water' | 'engine' | 'skid' | 'chase' | 'sea' | 'lluvia' | 'drill' | 'saw' | 'phone';
/** Synthesised foley: filtered noise bodies plus a few damped modes per material. No audio files. */
export class Audio {
  private ctx?: AudioContext; private out!: GainNode; private room!: ConvolverNode; private noise!: AudioBuffer; private hum!: GainNode; private voices = 0; private L = { x: 0, y: 0, z: 0, yaw: 0 };
  /** Must be called from a user gesture. */
  start() {
    if (this.ctx) { void this.ctx.resume(); return; }
    try { this.ctx = new AudioContext(); } catch { return; } const c = this.ctx; this.out = c.createGain(); this.out.gain.value = settings.get().volume; const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; this.out.connect(comp).connect(c.destination); settings.subscribe(() => this.out.gain.setTargetAtTime(settings.get().volume, c.currentTime, 0.05));
    const sr = c.sampleRate; this.noise = c.createBuffer(1, sr * 2, sr); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, sr * 2.2, sr); for (let ch = 0; ch < 2; ch++) { const b = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < b.length; i++) { const t = i / sr; const k = 0.18 + 0.5 * Math.exp(-t * 2.2); lp += ((Math.random() * 2 - 1) - lp) * k; b[i] = lp * Math.exp(-t * 3.1) * (t < 0.012 ? 0 : 1); } } this.room = c.createConvolver(); this.room.buffer = ir; const wet = c.createGain(); wet.gain.value = 0.32; this.room.connect(wet).connect(this.out);
    this.hum = c.createGain(); this.hum.gain.value = 0; this.hum.connect(this.out); const air = c.createBufferSource(); air.buffer = this.noise; air.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 210; const ag = c.createGain(); ag.gain.value = 0.11; air.connect(f).connect(ag).connect(this.hum); air.start(); for (const [q, g] of [[50, 0.012], [100, 0.009], [149.6, 0.004]]) { const o = c.createOscillator(); o.frequency.value = q; const h = c.createGain(); h.gain.value = g; o.connect(h).connect(this.hum); o.start(); } this.hum.gain.setTargetAtTime(0.7, c.currentTime, 1.6);
  }
  listener(x: number, y: number, z: number, yaw: number) { this.L = { x, y, z, yaw }; }
  private bus(at?: { x: number; y: number; z: number }) {
    const c = this.ctx!; const g = c.createGain(); let gain = 1; if (at) { const dx = at.x - this.L.x, dy = at.y - this.L.y, dz = at.z - this.L.z, d = Math.hypot(dx, dy, dz); gain = 1 / (1 + (d / 5) ** 1.5); const p = c.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, (dx * Math.cos(this.L.yaw) - dz * Math.sin(this.L.yaw)) / (d + 1.5))); g.connect(p); p.connect(this.out); p.connect(this.room); } else { g.connect(this.out); g.connect(this.room); } g.gain.value = gain; return g;
  }
  private burst(b: AudioNode, t: number, dur: number, type: BiquadFilterType, f0: number, f1: number, q: number, g: number) { const c = this.ctx!; const s = c.createBufferSource(); s.buffer = this.noise; const f = c.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); const a = c.createGain(); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.003); a.gain.exponentialRampToValueAtTime(0.0004, t + dur); s.connect(f).connect(a).connect(b); s.start(t, Math.random() * 1.5, dur + 0.05); this.voices++; s.onended = () => { this.voices--; }; }
  private mode(b: AudioNode, t: number, f: number, dur: number, g: number, type: OscillatorType = 'sine') { const c = this.ctx!; const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); const a = c.createGain(); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0003, t + dur); o.connect(a).connect(b); o.start(t); o.stop(t + dur); this.voices++; o.onended = () => { this.voices--; }; }
  step(speed: number, surface: 'concrete' | 'metal' | 'wood', soft = 1) { if (!this.ctx || this.voices > 50) return; const t = this.ctx.currentTime, b = this.bus(), g = (0.05 + Math.min(speed, 7) * 0.028) * soft, r = 0.9 + Math.random() * 0.2; this.burst(b, t, 0.05, 'lowpass', 420 * r, 120, 0.8, g * 1.7); this.burst(b, t + 0.012, 0.06 + Math.random() * 0.03, 'bandpass', 2600 * r, 1500, 0.7, g * 0.32); if (surface === 'metal') { this.mode(b, t, 212 * r, 0.22, g * 0.22); this.mode(b, t, 587 * r, 0.16, g * 0.12); } if (surface === 'wood') this.mode(b, t, 118 * r, 0.11, g * 0.5); }
  impact(m: Mat, e: number, at: { x: number; y: number; z: number }) {
    if (!this.ctx || this.voices > 60) return; const t = this.ctx.currentTime, b = this.bus(at), g = Math.min(0.55, 0.03 + e * 0.045), r = 0.85 + Math.random() * 0.3;
    if (m === 'card') { this.burst(b, t, 0.09, 'lowpass', 900 * r, 180, 0.9, g * 1.2); this.mode(b, t, 105 * r, 0.1, g * 0.5); this.burst(b, t + 0.01, 0.13, 'bandpass', 1900 * r, 900, 0.6, g * 0.28); }
    else if (m === 'wood') { this.burst(b, t, 0.05, 'lowpass', 2400 * r, 300, 0.8, g); for (const [f, d] of [[190, 0.12], [417, 0.08], [860, 0.05]]) this.mode(b, t, f * r, d, g * 0.42); if (e > 8) for (let i = 0; i < 6; i++) this.burst(b, t + Math.random() * 0.14, 0.05, 'bandpass', 1400 + Math.random() * 2400, 900, 1.4, g * 0.6); }
    else if (m === 'metal') { this.burst(b, t, 0.03, 'highpass', 3000, 2400, 0.6, g * 0.5); for (const [f, d, a] of [[143, 0.7, 0.5], [287, 0.55, 0.32], [463, 0.42, 0.22], [811, 0.3, 0.14], [1370, 0.2, 0.08]]) this.mode(b, t, f * r, d, g * a); }
    else if (m === 'clay') { for (let i = 0; i < 5; i++) { const q = t + i * 0.018 * r; this.burst(b, q, 0.05, 'bandpass', (1500 + i * 520) * r, 1200, 2.2, g * 0.7); this.mode(b, q, (920 + i * 310) * r, 0.05, g * 0.16); } this.burst(b, t, 0.07, 'lowpass', 700, 180, 0.8, g); }
    else if (m === 'rubber') { this.burst(b, t, 0.08, 'lowpass', 500 * r, 110, 1, g * 1.3); this.mode(b, t, 82 * r, 0.12, g * 0.6); } else this.burst(b, t, 0.16, 'lowpass', 520 * r, 90, 0.7, g * 1.6);
  }
  whoosh(p = 1) { if (!this.ctx) return; const t = this.ctx.currentTime; this.burst(this.bus(), t, 0.22, 'bandpass', 500, 1500, 0.9, 0.05 * p); }
  cloth(p = 1) { if (!this.ctx) return; const t = this.ctx.currentTime; this.burst(this.bus(), t, 0.11, 'bandpass', 1700, 800, 0.5, 0.035 * p); }
  land(i: number) { if (!this.ctx) return; const t = this.ctx.currentTime, b = this.bus(), g = Math.min(0.6, i * 0.045); this.burst(b, t, 0.13, 'lowpass', 520, 60, 0.9, g * 1.7); this.mode(b, t, 62, 0.17, g * 0.7); this.cloth(1 + i * 0.1); }
  ui(k: 'hover' | 'select' | 'back') { if (!this.ctx) return; const t = this.ctx.currentTime, b = this.bus(); if (k === 'hover') this.burst(b, t, 0.022, 'bandpass', 3800, 3000, 2, 0.02); else { this.burst(b, t, 0.03, 'bandpass', k === 'back' ? 1500 : 2300, 1200, 1.5, 0.07); this.mode(b, t, k === 'back' ? 128 : 172, 0.09, 0.05); } }
  // ------------------------------------------------ hands-on work, vehicles and messages
  private loops = new Map<Loop, { g: GainNode; set: (p: number) => void }>();
  /** Continuous sounds: level 0 is silent. `p` is pitch or strain, 0..1. */
  loop(k: Loop, level: number, p = 0) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime; let l = this.loops.get(k);
    if (!l) {
      if (level <= 0) return; const g = c.createGain(); g.gain.value = 0; g.connect(this.out); const noise = (type: BiquadFilterType, f: number, q: number, a: number) => { const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const v = c.createGain(); v.gain.value = a; s.connect(fl).connect(v).connect(g); s.start(); return fl; };
      if (k === 'water') { const a = noise('bandpass', 1500, 0.7, 0.5), b = noise('lowpass', 420, 2, 0.5); l = { g, set: (q) => { a.frequency.setTargetAtTime(1100 + q * 1500, c.currentTime, 0.08); b.frequency.setTargetAtTime(300 + q * 420, c.currentTime, 0.08); } }; }
      else if (k === 'lluvia') { noise('highpass', 2600, 0.3, 0.32); noise('bandpass', 850, 0.4, 0.3); l = { g, set: () => {} }; }
      else if (k === 'sea') { noise('lowpass', 380, 0.4, 0.6); noise('bandpass', 900, 0.3, 0.08); l = { g, set: () => {} }; }
      else if (k === 'drill' || k === 'saw') { const lp = c.createBiquadFilter(); lp.type = 'bandpass'; lp.frequency.value = k === 'saw' ? 2400 : 1100; lp.Q.value = 0.7; lp.connect(g); const os = [1, 2.02, 3.97].map((m) => { const o = c.createOscillator(); o.type = 'sawtooth'; const a = c.createGain(); a.gain.value = 0.3 / m; o.connect(a).connect(lp); o.start(); return { o, m }; }); noise('bandpass', k === 'saw' ? 4200 : 2600, 0.8, 0.35); const base = k === 'saw' ? 210 : 96; l = { g, set: (q) => { for (const { o, m } of os) o.frequency.setTargetAtTime(base * (1.35 - q * 0.6) * m, c.currentTime, 0.03); } }; }
      else if (k === 'phone') { const lfo = c.createOscillator(), a = c.createGain(), d = c.createGain(); lfo.type = 'square'; lfo.frequency.value = 22; d.gain.value = 0.5; a.gain.value = 0.5; lfo.connect(d).connect(a.gain); for (const f of [1180, 1490]) { const o = c.createOscillator(); o.frequency.value = f; o.connect(a); o.start(); } lfo.start(); a.connect(g); l = { g, set: () => {} }; }
      else if (k === 'skid') { const a = noise('bandpass', 1250, 3.2, 0.8), b = noise('bandpass', 2300, 5, 0.3); l = { g, set: (q) => { a.frequency.setTargetAtTime(900 + q * 600, c.currentTime, 0.05); b.frequency.setTargetAtTime(1900 + q * 800, c.currentTime, 0.05); } }; }
      else { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; lp.Q.value = 1.2; lp.connect(g); const os = [1, 0.5, 1.505].map((m, i) => { const o = c.createOscillator(); o.type = i ? 'square' : 'sawtooth'; const a = c.createGain(); a.gain.value = [0.5, 0.34, 0.12][i]; o.connect(a).connect(lp); o.start(); return { o, m }; }); const air = noise('bandpass', 700, 0.6, 0.3); const base = k === 'chase' ? 40 : 46; l = { g, set: (q) => { for (const { o, m } of os) o.frequency.setTargetAtTime((base + q * 150) * m, c.currentTime, 0.04); lp.frequency.setTargetAtTime(360 + q * 1700, c.currentTime, 0.05); air.frequency.setTargetAtTime(500 + q * 1500, c.currentTime, 0.05); } }; }
      this.loops.set(k, l);
    }
    l.g.gain.setTargetAtTime(level, t, 0.06); l.set(p);
  }
  silence() { for (const k of this.loops.keys()) this.loop(k, 0); }
  ratchet(p = 0) { if (!this.ctx) return; const t = this.ctx.currentTime, b = this.bus(); this.burst(b, t, 0.022, 'bandpass', 2600 + p * 900, 1700, 2.5, 0.16); this.mode(b, t, 330 + p * 120, 0.04, 0.03); }
  clunk(p = 1) { if (!this.ctx) return; const t = this.ctx.currentTime, b = this.bus(); this.burst(b, t, 0.05, 'lowpass', 900, 160, 1, 0.34 * p); this.mode(b, t, 148, 0.14, 0.14 * p); this.burst(b, t + 0.02, 0.03, 'highpass', 2500, 2000, 0.7, 0.07 * p); }
  /** Parcel tape: the least dignified sound in logistics. */
  rip(p = 1) { if (!this.ctx) return; const t = this.ctx.currentTime; this.burst(this.bus(), t, 0.07, 'bandpass', 1500 + p * 1900, 1300, 1.2, 0.2); }
  horn(on: number) { if (!this.ctx) return; const t = this.ctx.currentTime, b = this.bus(); for (const f of [392, 494]) this.mode(b, t, f, on, 0.09, 'sawtooth'); }
  hiss(p = 1) { if (!this.ctx) return; const t = this.ctx.currentTime; this.burst(this.bus(), t, 0.3, 'bandpass', 2100, 3400, 0.8, 0.1 * p); }
  /** La pistola: un golpe seco, un eco largo y piezas de metal que encajan. */
  arma(k: 'tiro' | 'seco' | 'saca' | 'mete' | 'corre' | 'vaina') { if (!this.ctx) return; const t = this.ctx.currentTime, b = this.bus(); if (k === 'tiro') { this.burst(b, t, 0.05, 'highpass', 1800, 700, 0.5, 0.9); this.burst(b, t, 0.16, 'lowpass', 2600, 90, 0.7, 1.1); this.mode(b, t, 92, 0.13, 0.6); this.burst(b, t + 0.03, 0.9, 'bandpass', 700, 160, 0.4, 0.16); this.burst(b, t + 0.22, 0.7, 'lowpass', 520, 120, 0.4, 0.08); } else if (k === 'seco') { this.burst(b, t, 0.02, 'highpass', 3200, 2600, 1, 0.16); this.mode(b, t, 1900, 0.03, 0.03); } else if (k === 'vaina') { this.mode(b, t, 3900 + Math.random() * 900, 0.09, 0.02); this.mode(b, t + 0.06, 4600, 0.06, 0.012); } else { const f = k === 'saca' ? 1300 : k === 'mete' ? 900 : 1700; this.burst(b, t, 0.03, 'bandpass', f, f * 0.7, 2, 0.3); this.burst(b, t + 0.07, 0.035, 'bandpass', f * 1.5, f, 2, 0.34); this.mode(b, t + 0.07, f * 0.5, 0.05, 0.05); } }
  /** Un claxon cansado, desde donde esté el coche. */
  pita(at: { x: number; y: number; z: number }) { if (!this.ctx || this.voices > 50) return; const t = this.ctx.currentTime, b = this.bus(at); for (const f of [370, 466]) { this.mode(b, t, f, 0.22, 0.12, 'sawtooth'); this.mode(b, t + 0.3, f, 0.34, 0.12, 'sawtooth'); } }
  /** Una campanilla: `f` en hercios. Dos parciales limpios y uno raro, que es el que da la gracia. */
  bell(f: number, g = 1, at?: { x: number; y: number; z: number }) { if (!this.ctx || this.voices > 60) return; const t = this.ctx.currentTime, b = this.bus(at); this.mode(b, t, f, 1.5, 0.07 * g); this.mode(b, t, f * 2.76, 0.7, 0.026 * g); this.mode(b, t, f * 5.4, 0.3, 0.012 * g); }
  /** Una nota desafinada a propósito. */
  sour(f: number) { if (!this.ctx) return; const t = this.ctx.currentTime, b = this.bus(); this.mode(b, t, f, 0.3, 0.04, 'triangle'); this.mode(b, t, f * 1.06, 0.3, 0.035, 'triangle'); }
  pop() { if (!this.ctx) return; const t = this.ctx.currentTime, b = this.bus(); this.mode(b, t, 420, 0.07, 0.3); this.burst(b, t, 0.05, 'bandpass', 900, 500, 1.4, 0.4); }
  beep(high = false) { if (!this.ctx) return; const t = this.ctx.currentTime, b = this.bus(); this.mode(b, t, high ? 1480 : 990, 0.09, 0.07, 'square'); }
  boom() { if (!this.ctx) return; const t = this.ctx.currentTime, b = this.bus(); this.burst(b, t, 1.5, 'lowpass', 900, 40, 0.6, 1.1); this.burst(b, t, 0.18, 'highpass', 900, 500, 0.5, 0.4); this.mode(b, t, 44, 1.1, 0.7); this.mode(b, t, 61, 0.7, 0.4); for (let i = 0; i < 9; i++) this.burst(b, t + 0.15 + Math.random() * 0.8, 0.06, 'bandpass', 800 + Math.random() * 2600, 700, 1.4, 0.1); }
  /** Timber deciding whether to hold. */
  burstCreak() { if (!this.ctx) return; const t = this.ctx.currentTime, b = this.bus(); for (let i = 0; i < 6; i++) { const q = t + i * 0.13 + Math.random() * 0.06; this.burst(b, q, 0.1, 'bandpass', 340 + Math.random() * 500, 240, 9, 0.5); this.mode(b, q, 120 + i * 13, 0.09, 0.05, 'sawtooth'); } }
  splash() { if (!this.ctx) return; const t = this.ctx.currentTime, b = this.bus(); this.burst(b, t, 1.1, 'bandpass', 1500, 380, 0.5, 0.8); this.burst(b, t + 0.1, 1.6, 'highpass', 2600, 1500, 0.4, 0.22); this.mode(b, t, 58, 0.5, 0.5); }
  whistle() { if (!this.ctx) return; const t = this.ctx.currentTime; this.burst(this.bus(), t, 0.7, 'bandpass', 2400, 900, 5, 0.07); }
  /** Two notes for a message, a rising figure for a good result, a falling one for a bad one. */
  sting(k: 'message' | 'good' | 'bad' | 'tick' | 'coin') { if (!this.ctx) return; const t = this.ctx.currentTime, b = this.bus(); const n = k === 'message' ? [523, 784] : k === 'good' ? [392, 523, 659, 1047] : k === 'bad' ? [330, 262, 196] : k === 'coin' ? [1568] : [2200]; const g = k === 'tick' ? 0.006 : k === 'coin' ? 0.025 : 0.055; n.forEach((f, i) => { this.mode(b, t + i * 0.09, f, k === 'tick' ? 0.02 : 0.5, g); if (k !== 'tick') this.mode(b, t + i * 0.09, f * 2.01, 0.25, g * 0.3); }); }
  duck(on: boolean) { if (this.ctx) this.hum.gain.setTargetAtTime(on ? 0.25 : 0.7, this.ctx.currentTime, 0.4); }
}
