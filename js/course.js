// Aros, flecha, tablón y cronómetro de los retos rápidos.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp, sm, dispose, M, canvas, tex } from './util.js';
import { Kit, S, torus, cyl, rbox, cord } from './stuff.js';
import { isleById } from './isles.js';
import { RETOS, destOf } from './rally.js';

const PI = Math.PI, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// Aro con forma de salvavidas: franjas rojas y blancas y cabo alrededor.
function ring() { const K = new Kit(4); K.add(torus(1, .085, 16, 72), null, v => (Math.floor((Math.atan2(v.y, v.x) / (2 * PI) + 1.0625) * 8) % 2 ? [.9, .87, .8] : [.8, .12, .06]), S.paint); for (let i = 0; i < 8; i++) { const a = i * PI / 4, b = a + PI / 4, m = (a + b) / 2; K.add(cord([[Math.cos(a) * 1.09, Math.sin(a) * 1.09, 0], [Math.cos(m) * 1.16, Math.sin(m) * 1.16, .02], [Math.cos(b) * 1.09, Math.sin(b) * 1.09, 0]], .014, 12, 5), null, [.8, .68, .45], S.cloth); K.add(torus(.095, .014, 6, 18), M(Math.cos(a), Math.sin(a), 0, 0, PI / 2).premultiply(M()).multiply(M(0, 0, 0, a, 0, 0)), [.8, .68, .45], S.cloth); } return K.mesh(); }
const arrow = () => { const s = new THREE.Shape(); s.moveTo(0, .62); s.lineTo(.46, -.05); s.lineTo(.17, -.05); s.lineTo(.17, -.55); s.lineTo(-.17, -.55); s.lineTo(-.17, -.05); s.lineTo(-.46, -.05); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 2 }).translate(0, 0, -.05).rotateX(PI / 2), new THREE.MeshStandardMaterial({ color: 0xffc83a, emissive: 0xff9a10, emissiveIntensity: .55, roughness: .35 })); m.layers.set(1); return m; };

// Recorridos: puntos por donde pasar, con su radio.
export function courseOf(id, T, day) {
  const loop = (I, a0, a1, n, extra) => { const L = [], far = a => { const s = Math.sin(a), c = Math.cos(a); let d = I.R * .4, ok = 0; for (; d < I.R * 2 && ok < 6; d += 2) ok = T.h(I.x + s * d, I.z + c * d) < -2.5 && !T.inPad(I.x + s * d, I.z + c * d, 7) ? ok + 1 : 0; return d + extra; }; for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / (n - 1)), d = Math.max(far(a), far(a - .14), far(a + .14)); L.push({ x: I.x + Math.sin(a) * d, z: I.z + Math.cos(a) * d, r: 5 }); } return L; };
  const face = L => L.map((q, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)]; return { ...q, a: Math.atan2(b.x - a.x, b.z - a.z) }; }), P = isleById.puerto;
  if (id === 'bahia') return face(loop(P, .32, .32 + 2 * PI - .55, 13, 3)); if (id === 'palma') { const I = isleById.palma; return face(loop(I, I.p + .3, I.p + 2 * PI - .25, 13, 2)); }
  if (id === 'slalom') { const I = isleById.raices, L = [], A = [I.x + 118, I.z + 40], n = 9; const B = [P.x + 96, P.z + 172], ex = B[0] - A[0], ez = B[1] - A[1], m = Math.hypot(ex, ez); for (let i = 0; i < n; i++) { const k = i / (n - 1), s = i && i < n - 1 ? (i % 2 ? 11 : -11) : 0; L.push({ x: A[0] + ex * k - ez / m * s, z: A[1] + ez * k + ex / m * s, r: 5 }); } return face(L).map(q => ({ ...q, a: Math.atan2(ex, ez) })); }
  if (id === 'playa') { const L = []; for (let i = 0; i < 11; i++) { const a = -.12 - i * .17, s = Math.sin(a), c = Math.cos(a); let best = null; for (let d = P.R * 1.15; d > 20; d -= .5) { const x = P.x + s * d, z = P.z + c * d, h = T.h(x, z); if (h > .75) { best = { x: P.x + s * (d - 1), z: P.z + c * (d - 1), r: 1.9 }; break; } } if (best) L.push(best); } return face(L); }
  if (id === 'correo') { const I = isleById[destOf(day)]; return [{ x: I.shore[0] - I.dir[0] * 7, z: I.shore[1] - I.dir[1] * 7, r: 1.9, a: Math.atan2(-I.dir[0], -I.dir[1]), isla: I.id }]; } return [];
}
// Tablón de la plaza, con un papel por reto
export function notice() { const K = new Kit(9), g = new THREE.Group(), w = [.34, .22, .12]; for (const x of [-1, 1]) K.add(cyl(.05, .06, 2.1, 10), M(x, 1.05, 0), w, S.wood); for (let i = 0; i < 5; i++) K.add(rbox(1.95, .21, .045, .008), M(0, 1.02 + i * .215, 0), w.map(c => c * (1.1 + (i % 2) * .16)), S.wood); for (const s of [1, -1]) K.add(rbox(1.25, .05, .4, .01), M(s * .55, 2.2, 0, 0, 0, -s * .36), [.3, .1, .07], S.wood); g.add(K.mesh());
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.02), new THREE.MeshStandardMaterial({ transparent: true, roughness: .9, alphaTest: .1, map: tex(canvas(900, 510, (c, W, H) => { c.textAlign = 'center'; c.font = '800 74px Montserrat, sans-serif'; c.fillStyle = '#f3dfb4'; c.fillText('RETOS', W / 2, 76); Object.values(RETOS).forEach((r, i) => { const x = 30 + (i % 3) * 288, y = 110 + Math.floor(i / 3) * 200; c.save(); c.translate(x + 130, y + 85); c.rotate([-.03, .025, -.015, .03, -.025, .015][i]); c.fillStyle = ['#efe0bb', '#e8d4a4', '#f3e8cc'][i % 3]; c.fillRect(-128, -84, 256, 168); c.fillStyle = '#4a2a14'; c.font = '700 30px Montserrat, sans-serif'; const p = r.name.split(' '), k = p.length > 3 ? 2 : Math.ceil(p.length / 2); c.fillText(p.slice(0, k).join(' '), 0, -18, 236); c.fillText(p.slice(k).join(' '), 0, 20, 236); c.strokeStyle = '#a8562c'; c.lineWidth = 5; c.beginPath(); c.moveTo(-70, 48); c.lineTo(70, 48); c.stroke(); c.fillStyle = '#b3261a'; c.beginPath(); c.arc(0, -70, 9, 0, 7); c.fill(); c.restore(); }); })) })); m.position.set(0, 1.45, .035); g.add(m); return g; }

export class Course {
  constructor(o, id) { this.o = o; this.id = id; this.R = RETOS[id]; this.L = courseOf(id, o.T, o.day); this.i = 0; this.t = 0; this.cd = 3.2; this.n = 0; this.g = new THREE.Group(); o.app.world.scene.add(this.g); this.rs = []; for (let i = 0; i < Math.min(3, this.L.length); i++) { const m = ring(); this.g.add(m); this.rs.push(m); } if (this.L.length) { this.ar = arrow(); this.g.add(this.ar); } this.pop = 0; this.show(); }
  get go() { return this.cd <= 0; }
  get left() { return this.R.T ? Math.max(0, this.R.T - this.t) : this.R.max ? Math.max(0, this.R.max - this.t) : null; }
  get next() { return this.L[this.i] || null; }
  // El reto de entrega gasta la tarde: de las cinco a la noche.
  get hour() { return this.id === 'correo' ? 17 + 4 * clamp(this.t / this.R.max) : null; }
  show() { const o = this.o; this.rs.forEach((m, k) => { const q = this.L[this.i + k]; m.visible = !!q; if (!q) return; const sea = this.R.k === 'barca', f = o.T.floor(q.x, q.z); m.position.set(q.x, sea ? 2.3 : f + 1.35, q.z); m.rotation.y = q.a; m.scale.setScalar(q.r); }); }
  // Devuelve 'fin' al cruzar el último aro.
  update(dt) {
    const o = this.o, p = o.mode === 'barca' ? o.b : o.p, t = o.app.world.t, was = Math.ceil(this.cd); if (!this.go) { this.cd -= dt; const n = Math.ceil(this.cd); if (n !== was) { o.app.audio.play(n > 0 ? 'ui' : 'level'); o.app.bump(); } } else this.t += dt;
    const q = this.next; if (q) { const sea = this.R.k === 'barca'; this.rs.forEach((m, k) => { const g = this.L[this.i + k]; if (!g) return; if (sea) m.position.y = 2.3 + o.wy(g.x, g.z) * .8; m.scale.setScalar(g.r * (k ? 1 : 1 + Math.sin(t * 4) * .025)); }); const y = (o.mode === 'barca' ? o.b.y + 3.1 : p.y + 2.45), a = Math.atan2(q.x - p.x, q.z - p.z); this.aa = this.aa == null ? a : wrap(this.aa + wrap(a - this.aa) * (1 - Math.exp(-dt * 9))); this.ar.position.set(p.x, y + Math.sin(t * 5) * .05, p.z); this.ar.rotation.set(-.75, this.aa, 0, 'YXZ'); this.ar.scale.setScalar(o.mode === 'barca' ? 1.15 : .5);
      if (this.go && Math.hypot(q.x - p.x, q.z - p.z) < q.r * (sea ? .95 : 1.1) && (this.R.k !== 'correo' || o.mode === 'pie')) { this.i++; o.app.audio.play('hit', { perfect: true }); o.app.buzz(18); if (sea) { o.app.world.spl.burst(p.x, p.z, 40, 3, 1.4, .08); } this.show(); o.app.bump(); if (!this.next) return 'fin'; } }
    if (this.left === 0) return 'tiempo'; return null;
  }
  dispose() { this.g.removeFromParent(); dispose(this.g); }
}
