// Sonido del juego: naturaleza por zona, efectos y música generativa. Los sonidos reales los calcula foley.js.
import { SOUNDS, SR, start, make, echo } from './foley.js';
const N = m => 440 * 2 ** ((m - 69) / 12);
const SONG = {
  lago: { ch: [[50, 57, 62, 66], [47, 54, 59, 66], [43, 50, 59, 62], [45, 52, 61, 64]], sc: [62, 64, 66, 69, 71, 74, 76, 78], bar: 6.4, den: .5 },
  rio: { ch: [[45, 52, 57, 61], [42, 49, 57, 61], [38, 45, 57, 62], [40, 47, 56, 59]], sc: [64, 66, 69, 71, 73, 76, 78, 81], bar: 5, den: .72 },
  costa: { ch: [[48, 55, 64, 67], [45, 52, 60, 67], [41, 48, 57, 64], [43, 50, 59, 62]], sc: [67, 69, 72, 74, 76, 79, 81, 84], bar: 4.6, den: .75 },
  manglar: { ch: [[43, 50, 58, 62], [41, 48, 57, 60], [39, 46, 55, 58], [38, 45, 54, 60]], sc: [62, 65, 67, 70, 72, 74, 77, 79], bar: 6, den: .48 },
  fiordo: { ch: [[40, 47, 55, 59], [36, 43, 55, 59], [43, 50, 54, 59], [38, 45, 54, 57]], sc: [64, 66, 67, 71, 74, 76, 78, 83], bar: 7.4, den: .36 },
  volcan: { ch: [[38, 45, 50, 53], [39, 46, 51, 55], [36, 43, 51, 55], [38, 45, 49, 57]], sc: [57, 58, 62, 65, 67, 69, 70, 74], bar: 5.4, den: .56 },
  abismo: { ch: [[38, 45, 53, 57], [34, 41, 50, 57], [36, 43, 51, 55], [33, 45, 52, 57]], sc: [57, 60, 62, 65, 69, 72, 74, 77], bar: 8, den: .36 },
};
// Fondo de cada lugar: [de día, de noche]. Y quién canta de vez en cuando.
const AMB = {
  lago: { lap: [.3, .3], wind: [.07, .05], crickets: [0, .16] }, rio: { brook: [.42, .4], wind: [.05, .04], crickets: [0, .11] }, costa: { surf: [.42, .42], wind: [.08, .07], crickets: [0, .05] }, manglar: { lap: [.2, .2], cicada: [.1, .02], crickets: [.03, .24] },
  fiordo: { lap: [.2, .2], wind: [.3, .32] }, volcan: { lava: [.5, .5], wind: [.1, .1], lap: [.08, .08] }, abismo: { deep: [.5, .55], wind: [.14, .16], lap: [.16, .16] } };
const CALLS = {
  lago: [['finch', 'tit', 'robin', 'finch'], ['owl', 'loon', 'frog']], rio: [['finch', 'robin', 'tit'], ['owl', 'frog']], costa: [['gull', 'gull', 'gull'], ['gull']], manglar: [['robin', 'frog', 'tit'], ['frog', 'frog', 'owl']],
  fiordo: [['eagle', 'gull', 'gull'], ['loon', 'owl']], volcan: [['blob', 'blob', 'eagle'], ['blob']], abismo: [['whale', 'gull'], ['whale']] };
const CALLG = { finch: .13, tit: .11, robin: .11, owl: .16, loon: .15, frog: .16, gull: .12, eagle: .1, blob: .3, whale: .2 }, VALLEY = ['lago', 'rio', 'fiordo', 'volcan'];
// Lo que hace falta primero va delante; el resto se prepara después, a ratitos.
const FIRST = ['tap', 'bail', 'whoosh', 'peel', 'splashS', 'plop', 'jingle', 'crank', 'drag', 'zip', 'splashM', 'creak', 'strain', 'erupt', 'splashL', 'flap', 'snap', 'coins', 'thunk', 'hollow'];
// La racha sube el tono de los aciertos por una escala agradable.
const UP = [0, 0, 0, 2, 2, 4, 4, 5, 7, 7, 9, 10, 12];
export class Audio2 {
  constructor() {
    this.vol = { music: .6, sfx: .8 }; this.zone = 'lago'; this.wet = 0; this.night = 0; this.on = false; this.raw = {}; this.buf = {}; this.last = {}; this.loops = {}; this.held = {}; this.at = { pan: 0, d: 12 }; this.lift = 0; this.fever = false; this.todo = []; for (const n of FIRST) for (let i = 0; i < SOUNDS[n].n; i++) this.todo.push(n + i);
    const wake = () => { if (this.c && this.c.state !== 'running' && !document.hidden) this.c.resume?.().catch?.(() => {}); }; globalThis.document?.addEventListener('visibilitychange', wake); globalThis.addEventListener?.('pointerdown', wake, { passive: true });
  }
  start() {
    if (this.c) { this.c.resume?.(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (AC) this.wire(new AC());
  }
  wire(c) {
    this.c = c; const m = this.master = c.createDynamicsCompressor(); m.threshold.value = -13; m.ratio.value = 7; m.knee.value = 14; m.attack.value = .003; m.release.value = .18; m.connect(c.destination); this.mus = c.createGain(); this.sfx = c.createGain(); this.amb = c.createGain(); this.mus.connect(m); this.sfx.connect(m); this.amb.connect(this.sfx);
    const len = c.sampleRate * 2.8, ir = c.createBuffer(2, len, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6; } this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = .5; this.rev.connect(rg); rg.connect(this.mus);
    // Eco del lugar: dos, uno para valles con montañas y otro para sitios abiertos.
    this.rooms = [0, 1].map(v => { const q = c.createConvolver(), [a, b] = echo(!!v), n = a.length / SR * c.sampleRate | 0, o = c.createBuffer(2, n, c.sampleRate); [a, b].forEach((s, k) => { const d = o.getChannelData(k); for (let i = 0; i < n; i++) { const x = i * SR / c.sampleRate, j = x | 0; d[i] = s[j] + ((s[j + 1] || 0) - s[j]) * (x - j); } }); q.buffer = o; const g = c.createGain(); g.gain.value = .5; q.connect(g); g.connect(this.sfx); return q; }); this.rev2 = c.createGain(); this.rev2.connect(this.rooms[1]);
    const nb = this.nb = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = nb.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = b * .97 + w * .03; d[i] = w * .35 + b * 3; }
    this.apply(); this.nextBar = c.currentTime + .4; this.nextCall = c.currentTime + 3; this.nextLap = c.currentTime + 2; this.bar = 0; this.on = true;
  }
  apply() { if (!this.c) return; const t = this.c.currentTime; this.mus.gain.setTargetAtTime(this.vol.music * .55, t, .2); this.sfx.gain.setTargetAtTime(this.vol.sfx, t, .1); this.rev2.disconnect(); this.rev2.connect(this.rooms[VALLEY.includes(this.zone) ? 1 : 0]); this.bed(); }
  set(zone, wet) { if (zone === this.zone && wet === this.wet) return; this.zone = zone; this.wet = wet; this.apply(); }
  // Sonido ya calculado, en el formato del navegador. Si aún no está, se termina ahora.
  get(n, i) { const k = n + i; if (this.buf[k]) return this.buf[k]; const d = this.raw[k] || make(n, i), b = this.c.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); delete this.raw[k]; const q = this.todo.indexOf(k); if (q >= 0) this.todo.splice(q, 1); if (this.job?.k === k) this.job = null; return this.buf[k] = b; }
  ready(n) { return !!(this.buf[n + 0] || this.raw[n + 0]); }
  // Prepara sonidos unos milisegundos por fotograma.
  prep(ms = 3) { const t = performance.now(); while (performance.now() - t < ms) { if (!this.job) { const k = this.todo.shift(); if (!k) return; if (this.raw[k] || this.buf[k]) continue; const [, n, i] = /^(\D+)(\d+)$/.exec(k); this.job = { k, g: start(n, +i) }; } const r = this.job.g.next(); if (r.done) { this.raw[this.job.k] = r.value; this.job = null; } } }
  want(n) { if (this.ready(n) || this.job?.k === n + 0) return; const k = n + 0, q = this.todo.indexOf(k); if (q === 0) return; if (q > 0) this.todo.splice(q, 1); this.todo.unshift(k); }
  // Fondos: dos lecturas del mismo sonido, una a cada lado y a distinta velocidad, para que envuelva y no se note que se repite.
  bed() {
    const c = this.c, t = c.currentTime, L = AMB[this.zone], n = this.night, w = this.wet, on = {}; for (const k in L) { let g = L[k][0] + (L[k][1] - L[k][0]) * n; if (k === 'crickets' || k === 'cicada') g *= 1 - w * .85; if (k === 'wind') g *= 1 + w * .8; on[k] = g; } if (w > 0) on.rain = w * .42;
    for (const k in on) if (on[k] > .004 && !this.loops[k]) { if (!this.ready(k)) { this.want(k); continue; } const b = this.get(k, 0), g = c.createGain(); g.gain.value = 0; g.connect(this.amb); const S = [-.75, .75].map((p, i) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = i ? .94 : 1; this.pan(s, p, g); s.start(t, b.duration * (i ? .47 : Math.random() * .3)); return s; }); this.loops[k] = { g, S }; }
    for (const k in this.loops) { const o = this.loops[k], v = on[k] || 0; if (v > .004) { o.g.gain.setTargetAtTime(v, t, 1.1); o.off = 0; } else { o.g.gain.setTargetAtTime(0, t, .9); if (!o.off) o.off = t; else if (t - o.off > 6) { o.S.forEach(s => s.stop()); o.g.disconnect(); delete this.loops[k]; } } }
  }
  pan(from, p, to) { if (p && this.c.createStereoPanner) { const q = this.c.createStereoPanner(); q.pan.value = Math.max(-1, Math.min(1, p)); from.connect(q); q.connect(to); } else from.connect(to); }
  // Suena una vez. g volumen, r velocidad, at retraso, d metros (lejos llega más flojo, más apagado y más tarde), rv eco.
  one(n, { g = 1, r = 1, at = 0, pan = 0, d = 0, rv = .06, i } = {}) {
    const c = this.c, N = SOUNDS[n].n; i ??= N > 1 ? (((this.last[n] ?? 0) + 1 + Math.floor(Math.random() * (N - 1))) % N) : 0; this.last[n] = i; const s = c.createBufferSource(), e = c.createGain(), t = c.currentTime + .004 + at + d / 343; s.buffer = this.get(n, i); s.playbackRate.value = r * (.975 + Math.random() * .05); e.gain.value = g * (.9 + Math.random() * .2) / (1 + d / 22);
    if (d > 3) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .4; f.frequency.value = Math.max(900, 15500 / (1 + d / 16)); s.connect(f); f.connect(e); } else s.connect(e); this.pan(e, pan, this.sfx); if (rv) { const q = c.createGain(); q.gain.value = rv * (1 + d / 20); e.connect(q); q.connect(this.rev2); } s.start(t); return { s, e };
  }
  water(n, o = {}) { return this.one(n, { pan: this.at.pan, d: this.at.d, rv: .12, ...o }); }
  // Sonido continuo que se mantiene mientras se siga pidiendo: freno, manivela, sedal tenso.
  keep(n, g, r = 1) {
    const c = this.c, t = c.currentTime; let h = this.held[n]; if (!h) { h = this.held[n] = { g: c.createGain(), s: c.createBufferSource() }; h.s.buffer = this.get(n, 0); h.s.loop = true; h.g.gain.value = 0; h.s.connect(h.g); h.g.connect(this.sfx); h.s.start(t, Math.random() * .5); }
    h.at = t; h.s.playbackRate.setTargetAtTime(r, t, .05); const p = h.g.gain; p.cancelScheduledValues(t); p.setTargetAtTime(g, t, .02); p.setTargetAtTime(0, t + .15, .035);
  }
  cut(h, s = .05) { if (h) { const t = this.c.currentTime; h.e.gain.setTargetAtTime(0, t, s); try { h.s.stop(t + s * 6); } catch { /* ya había terminado */ } } }
  tone(f, t, d, { type = 'sine', g = .2, to, out, a = .005, rv = 0 } = {}) { const c = this.c, o = c.createOscillator(), e = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(e); e.connect(out || this.sfx); if (rv) { const r = c.createGain(); r.gain.value = rv; e.connect(r); r.connect(out === this.mus ? this.rev : this.rev2); } o.start(t); o.stop(t + d + .05); }
  hiss(t, d, f0, f1, g, q = 1, type = 'bandpass', a = .01) { const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), e = c.createGain(); s.buffer = this.nb; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f); f.connect(e); e.connect(this.sfx); s.start(t, Math.random() * 2); s.stop(t + d + .05); }
  play(n, x = 0) {
    if (!this.c || !this.vol.sfx) return; const t = this.c.currentTime + .005, big = Math.max(0, Math.min(1, +x || 0)); switch (n) {
      case 'ui': this.one('tap', { g: .2, r: 1.15, rv: 0 }); break; case 'back': this.one('tap', { g: .2, r: .82, rv: 0 }); break;
      case 'buy': this.one('coins', { g: .34, rv: .1 }); [72, 76, 79, 84].forEach((m, i) => this.tone(N(m), t + .04 + i * .06, .35, { g: .04, type: 'triangle', rv: .5 })); break;
      case 'deny': this.one('thunk', { g: .32, r: 1.25, rv: 0 }); this.tone(170, t, .16, { g: .05, type: 'triangle', to: 130 }); break;
      case 'cast': this.one('bail', { g: .34 }); this.one('whoosh', { at: .3, g: .62, pan: -.15 }); this.one('creak', { at: .34, g: .07, r: 1.2 }); this.cut(this.line); this.line = this.one('peel', { at: .62, g: .5, rv: .02 }); break;
      case 'splash': this.cut(this.line, .04); this.line = null; this.water('splashS', { g: 1 }); this.one('bail', { at: .32, g: .2, r: 1.15 }); break;
      case 'nibble': this.water('plop', { g: .75 }); this.one('click', { g: .16, at: .03 }); break;
      case 'bite': this.water('splashM', { g: .95, r: 1.25 }); this.one('jingle', { g: .5, rv: .15 }); this.one('zip', { g: .2, at: .08 }); this.tone(1760, t, .28, { g: .045, type: 'triangle', rv: .3 }); break;
      case 'hook': this.cut(this.line); this.line = null; this.one('whoosh', { g: .5, r: 1.5 }); this.one('creak', { g: .32, at: .12 }); this.one('zip', { g: .3, at: .2 }); this.water('splashM', { g: .9, at: .14 }); break;
      case 'retrieve': this.cut(this.line); this.line = null; this.one('bail', { g: .26 }); this.water('dripping', { g: .7, at: .15, d: 2 }); this.water('splashS', { g: .45 }); break;
      case 'hit': { const u = UP[Math.max(0, Math.min(UP.length - 1, this.lift))]; this.tone(N((x.perfect ? 79 : 74) + u), t, .3, { g: .085, type: 'triangle', rv: .3 }); this.tone(N((x.perfect ? 86 : 78) + u), t + .06, .35, { g: .06, type: 'triangle', rv: .4 }); if (x.perfect) this.tone(N(91 + u), t + .12, .45, { g: .045, rv: .5 }); this.one('whoosh', { g: .16, r: 1.9 }); this.one('creak', { g: x.perfect ? .26 : .18, r: 1.1, at: .05 }); this.water('splashS', { g: .8, r: .85, at: .06 }); break; }
      case 'miss': this.one('creak', { g: .5, r: .72 }); this.one('thunk', { g: .3, r: .9 }); this.tone(150, t, .22, { g: .08, type: 'triangle', to: 82 }); this.water('splashM', { g: .55, at: .05 }); break;
      case 'tug': this.one('zip', { g: .08 + big * .34, r: .9 + big * .25 }); if (big > .3) { this.one('creak', { g: big * .34, r: 1.05 - big * .25 }); this.water('splashM', { g: big * .9, r: 1.2 - big * .3 }); } if (big > .35) this.tone(105 - big * 40, t, .16 + big * .14, { g: big * .14, to: 42 }); break;
      case 'boom': this.tone(58, t, .8, { g: .3, to: 26, rv: .4 }); this.water('splashL', { g: 1.1, r: .72 }); this.one('thunk', { g: .25, r: .5, at: .03 }); break;
      case 'freno': this.keep('drag', .2 + big * .3, .75 + big * .75); break;
      case 'recoge': this.keep('crank', .24, 1 + big * .35); break;
      case 'tensa': this.keep('strain', big * big * .2, .82 + big * .4); break;
      case 'clic': this.one('bail', { g: .26, r: 1.3 }); break; case 'cerrar': this.one('bail', { g: .36, r: .95 }); break;
      case 'salto': this.water('erupt', { g: .95, r: 1.35 - big * .4 }); break;
      case 'caida': this.water(big > .35 ? 'splashL' : 'splashM', { g: .8 + big * .5, r: big > .35 ? 1.25 - big * .35 : 1.05 }); break;
      case 'cola': this.water('splashM', { g: .3 + big * .5, r: 1.35 - big * .45 }); break;
      case 'remo': this.one('oar', { g: .3, pan: x < 0 ? -.5 : .5 }); break;
      case 'red': this.one('creak', { g: .3, r: 1.3 }); this.one('dripping', { g: .3, at: .1 }); this.one('splashM', { g: .3, r: .9 }); break;
      case 'gull': this.one('gull', { g: .42, rv: .3, pan: -.3 }); break;
      case 'surge': this.water('splashL', { g: .95 }); this.one('zip', { g: .4, r: 1.1 }); this.one('creak', { g: .3, r: .85 }); break;
      case 'snap': for (const k in this.held) this.held[k].g.gain.cancelScheduledValues(t), this.held[k].g.gain.setTargetAtTime(0, t, .01); this.one('snap', { g: .95, rv: .3 }); this.water('splashM', { g: .6, at: .1 }); [62, 58, 53].forEach((m, i) => this.tone(N(m), t + .45 + i * .17, .5, { g: .06, type: 'triangle', rv: .5 })); break;
      case 'escape': this.water('splashM', { g: .8, r: .9 }); this.one('dripping', { g: .16, at: .3 }); [65, 61, 58].forEach((m, i) => this.tone(N(m), t + .1 + i * .15, .45, { g: .065, type: 'triangle', rv: .5 })); break;
      case 'leap': this.one('erupt', { g: .95, d: 4, rv: .2 }); this.one('dripping', { g: .3, at: 1.1, d: 3 }); break;
      case 'caught': { this.one('flap', { g: .5, at: .25 }); this.one('dripping', { g: .25, at: .5 }); const R = x, S = [[74, 78, 81], [74, 78, 81, 86], [69, 74, 78, 81, 86], [65, 69, 72, 77, 81, 84], [62, 69, 74, 78, 81, 86, 90], [57, 64, 69, 72, 76, 81, 88, 93]][R]; S.forEach((m, i) => { this.tone(N(m), t + i * .085, .9 + R * .25, { g: .085, type: 'triangle', rv: .7 }); if (R > 2) this.tone(N(m + 12), t + i * .085 + .03, 1.2, { g: .04, rv: .9 }); }); if (R > 2) { this.tone(N(S[0] - 24), t, 2.6, { g: .28, rv: .4 }); this.hiss(t, 1.8, 400, 7000, .05, .7); } if (R > 3) S.slice(-3).forEach((m, i) => this.tone(N(m + 12), t + .9 + i * .12, 1.8, { g: .07, rv: 1 })); break; }
      case 'level': [67, 71, 74, 79, 83].forEach((m, i) => this.tone(N(m), t + i * .09, .8, { g: .1, type: 'triangle', rv: .7 })); break;
      // La luz bajo el agua: un cristal que se frota, más alto y más largo cuanto más raro.
      case 'brillo': { const m = [62, 66, 69, 74, 78, 81, 86][x] || 66; this.tone(N(m), t, 1.1 + x * .2, { g: .03 + x * .007, a: .12, rv: .9 }); this.tone(N(m + 7), t + .07, 1 + x * .2, { g: .02 + x * .005, a: .1, rv: 1 }); if (x > 2) [0, 4, 7, 12].forEach((q, i) => this.tone(N(m + 12 + q), t + .1 + i * .06, .9, { g: .018, rv: 1 })); if (x > 3) this.tone(N(m - 36), t, 1.3, { g: .16, a: .05, to: N(m - 38) }); this.water('plop', { g: .5 }); break; }
      case 'bote': [0, .07, .15, .24].forEach((a, i) => this.one('coins', { g: .16 + i * .05, r: .9 + i * .13, at: a, pan: (i % 2 ? .25 : -.25) })); [74, 78, 81, 86, 90].forEach((m, i) => this.tone(N(m), t + .05 + i * .07, .6, { g: .055, type: 'triangle', rv: .6 })); break;
      case 'suma': this.one('coins', { g: .12 + Math.min(.12, x * .012), r: .9 + x * .035, rv: .08 }); break;
      case 'perdido': [0, .1, .22, .37].forEach((a, i) => { this.one('coins', { g: .2 - i * .035, r: .92 - i * .13, at: a }); this.water('plop', { g: .5 - i * .08, r: .9 - i * .08, at: a + .12 }); }); break;
      case 'cofre': this.one('hollow', { g: .5, r: .6, d: 5 }); this.one('erupt', { g: .7, r: .8, at: .25, d: 5, rv: .2 }); this.one('dripping', { g: .5, at: .9, d: 4 }); this.one('dripping', { g: .35, at: 1.5, r: .85, d: 4 }); this.one('creak', { g: .16, r: .6, at: 1.1 }); break;
      case 'abrir': { this.one('thunk', { g: .45, r: .8 }); this.one('jingle', { g: .16, r: .7, at: .02 }); this.one('creak', { g: .55, r: .5, at: .06, rv: .15 }); this.one('thunk', { g: .3, r: .55, at: .62 }); [.42, .56, .72, .9].slice(0, 2 + Math.min(2, x)).forEach((a, i) => this.one('coins', { g: .3, r: .85 + i * .1, at: a })); const S = [[74, 78, 81], [69, 74, 78, 81], [69, 74, 78, 81, 86, 90], [57, 64, 69, 72, 76, 81, 88, 93]][x] || [74, 78, 81]; S.forEach((m, i) => this.tone(N(m), t + .4 + i * .08, 1.1 + x * .3, { g: .07, type: 'triangle', rv: .8 })); if (x > 1) { this.tone(N(S[0] - 24), t + .4, 2.6, { g: .24, rv: .4 }); this.hiss(t + .4, 1.8, 400, 7000, .04, .7); } break; }
      case 'fiebre': this.water('splashL', { g: .7 }); [0, .16, .32, .4, .48].forEach((a, i) => this.drum(t + a, .34 + i * .04, 92 - i * 4)); [69, 74, 78, 81, 86].forEach((m, i) => this.tone(N(m), t + .1 + i * .07, .7, { g: .07, type: 'triangle', rv: .6 })); this.nextBar = t + .55; break;
      case 'calma': this.one('dripping', { g: .3 }); [78, 74, 69].forEach((m, i) => this.tone(N(m), t + i * .14, .8, { g: .05, type: 'triangle', rv: .7 })); break;
      case 'thunder': this.one('thunder', { g: .5 + Math.random() * .4, r: .85 + Math.random() * .25, at: .4 + Math.random() * 1.6, pan: Math.random() * 1.2 - .6, rv: .35 }); break;
    } }
  // Golpe de tambor: piel floja y un poco de aire.
  drum(t, g = .3, f = 84, out = this.sfx) { this.tone(f * 1.7, t, .26, { g, to: f * .55, a: .002, out }); this.tone(f * 3.1, t, .06, { g: g * .25, type: 'triangle', to: f * 1.4, a: .001, out }); }
  // Prepara sonidos, programa la música y deja caer algún animal a lo lejos.
  update(night = 0) {
    this.prep(); if (!this.on) return; const c = this.c, now = c.currentTime, S = this.fever ? { ...SONG[this.zone], bar: SONG[this.zone].bar * .5, den: .95 } : SONG[this.zone]; if (c.currentTime > this.nextBar - .5) { const t = Math.max(this.nextBar, c.currentTime + .05), ch = S.ch[this.bar % 4]; if (this.vol.music > 0) { if (this.fever) for (let q = 0; q < 8; q++) this.drum(t + q * S.bar / 8, [.42, .12, .22, .12, .36, .12, .26, .2][q], q % 4 === 0 ? 74 : 104, this.mus); for (const m of ch) for (const dt of [-4, 5]) { const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = N(m); o.detune.value = dt; f.type = 'lowpass'; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(900, t + S.bar * .5); f.frequency.linearRampToValueAtTime(280, t + S.bar * 1.15); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.024, t + S.bar * .35); g.gain.linearRampToValueAtTime(.0001, t + S.bar * 1.25); o.connect(f); f.connect(g); g.connect(this.mus); g.connect(this.rev); o.start(t); o.stop(t + S.bar * 1.3); } this.tone(N(ch[0] - 12), t, S.bar, { g: .13, out: this.mus, a: .15 }); let i = 2 + Math.floor(Math.random() * 4); for (let q = 0; q < 8; q++) if (Math.random() < S.den) { i = Math.max(0, Math.min(S.sc.length - 1, i + Math.floor(Math.random() * 5) - 2)); const at = t + q * S.bar / 8; this.tone(N(S.sc[i]), at, 1.9, { type: 'triangle', g: .075 + (q % 4 ? 0 : .025), out: this.mus, rv: .7 }); this.tone(N(S.sc[i] + 12), at, .7, { g: .018, out: this.mus, rv: .8 }); } } this.nextBar = t + S.bar; this.bar++; }
    if (now > (this.bedAt || 0)) { this.bedAt = now + 1; this.night = Math.max(0, Math.min(1, +night || 0)); this.bed(); for (const k in this.held) if (now - this.held[k].at > 3) { this.held[k].s.stop(); this.held[k].g.disconnect(); delete this.held[k]; } }
    if (!this.vol.sfx) return;
    if (now > this.nextCall) { this.nextCall = now + 5 + Math.random() * 10 + this.wet * 12; const l = CALLS[this.zone][this.night > .5 ? 1 : 0], k = l[Math.floor(Math.random() * l.length)]; if (!this.ready(k)) { this.want(k); this.nextCall = now + 2; } else if (this.wet < .5 || k === 'whale' || k === 'blob') this.one(k, { g: CALLG[k] * (.6 + Math.random() * .7), pan: Math.random() * 1.7 - .85, d: 8 + Math.random() * 30, rv: k === 'whale' ? .9 : .35, r: this.zone === 'manglar' && k === 'robin' ? .62 : .94 + Math.random() * .12, i: Math.floor(Math.random() * 9) % SOUNDS[k].n }); }
    if (now > this.nextLap) { this.nextLap = now + 3 + Math.random() * 6; if (this.zone !== 'volcan' && this.ready('hollow')) this.one('hollow', { g: .1 + Math.random() * .12, pan: Math.random() * 1.4 - .7, r: .8 + Math.random() * .4 }); }
  }
}
