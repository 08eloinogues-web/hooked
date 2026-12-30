import { settings } from '../core/settings';

type Mat = 'card' | 'wood' | 'metal' | 'rubber' | 'cloth';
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
    else if (m === 'rubber') { this.burst(b, t, 0.08, 'lowpass', 500 * r, 110, 1, g * 1.3); this.mode(b, t, 82 * r, 0.12, g * 0.6); } else this.burst(b, t, 0.16, 'lowpass', 520 * r, 90, 0.7, g * 1.6);
  }
  whoosh(p = 1) { if (!this.ctx) return; const t = this.ctx.currentTime; this.burst(this.bus(), t, 0.22, 'bandpass', 500, 1500, 0.9, 0.05 * p); }
  cloth(p = 1) { if (!this.ctx) return; const t = this.ctx.currentTime; this.burst(this.bus(), t, 0.11, 'bandpass', 1700, 800, 0.5, 0.035 * p); }
  land(i: number) { if (!this.ctx) return; const t = this.ctx.currentTime, b = this.bus(), g = Math.min(0.6, i * 0.045); this.burst(b, t, 0.13, 'lowpass', 520, 60, 0.9, g * 1.7); this.mode(b, t, 62, 0.17, g * 0.7); this.cloth(1 + i * 0.1); }
  ui(k: 'hover' | 'select' | 'back') { if (!this.ctx) return; const t = this.ctx.currentTime, b = this.bus(); if (k === 'hover') this.burst(b, t, 0.022, 'bandpass', 3800, 3000, 2, 0.02); else { this.burst(b, t, 0.03, 'bandpass', k === 'back' ? 1500 : 2300, 1200, 1.5, 0.07); this.mode(b, t, k === 'back' ? 128 : 172, 0.09, 0.05); } }
  /** Clapperboard: marks the cut from menu to gameplay. */
  clap() { if (!this.ctx) return; const t = this.ctx.currentTime, b = this.bus(); this.burst(b, t, 0.035, 'highpass', 1400, 900, 0.7, 0.34); this.burst(b, t, 0.08, 'bandpass', 1050, 700, 1.6, 0.42); this.mode(b, t, 640, 0.06, 0.12); }
  duck(on: boolean) { if (this.ctx) this.hum.gain.setTargetAtTime(on ? 0.25 : 0.7, this.ctx.currentTime, 0.4); }
}
