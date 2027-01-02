import * as THREE from 'three/webgpu';
import { mugre, org, pide } from '../../org/org';
import { dice } from '../hands/Cells';
import type { Point } from '../hands/Hands';
import { clamp } from '../Stage';
import type { Guia, Modulo } from './Modulo';
import { V } from './Modulo';

const W = 512, NX = 28, NZ = 12;
export interface Zona { x: number; z: number; w: number; d: number; y: number; /** dónde espera la bayeta */ trapo: [number, number]; /** de qué se ensucia */ tono: string; /** del mueble a la sala, si no es el puesto mismo */ lleva?: (o: THREE.Vector3, x: number, y: number, z: number) => THREE.Vector3; yaw?: number }
/** La suciedad de una mesa: se acumula al trabajar y se quita frotando, justo por donde pasa el paño. */
export class Mugre {
  private lienzo = document.createElement('canvas'); private tex: THREE.CanvasTexture; private malla: THREE.Mesh; private g = new Float32Array(NX * NZ); private total = 1; private pintado = -1; /** la que hay ahora mismo */ v = 0; punto!: Point; private px = 0; private pz = 0; private vel = 0; private giro = 0; private debe = 0;
  constructor(private m: Modulo, private id: string, private a: Zona) {
    const h = m.h, H = m.H, c = this.lienzo; c.width = W; c.height = Math.max(64, Math.round((W * a.d) / a.w)); this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    this.malla = new THREE.Mesh(new THREE.PlaneGeometry(a.w, a.d).rotateX(-Math.PI / 2), new THREE.MeshStandardNodeMaterial({ map: this.tex, transparent: true, roughness: 0.92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); this.malla.position.copy(this.w(V(), a.x, a.y, a.z)); m.q(this.malla.quaternion, a.yaw ?? 0); this.malla.receiveShadow = true; this.malla.renderOrder = 1; h.fx.group.add(this.malla); h.movers.push(this.malla);
    const o = V(); this.w(o, a.trapo[0], a.y + 0.012, a.trapo[1]); H.names.get('bayeta.' + id) ?? H.thing('bayeta.' + id, 'bayeta', o.x, o.y, o.z, m.s.yaw + (a.yaw ?? 0) + 0.2);
    this.px = a.x; this.pz = a.z;
    this.punto = H.point({ id: 'mg.' + id, label: () => (this.v > 0.5 ? 'Mesa muy sucia' : 'Mesa sucia'), prompt: 'Frota por donde esté sucio', tool: 'bayeta', mode: 'trazo', mudo: true, libre: true, depie: true, cerca: 0.1, r: 0.16, at: (q) => { if (H.busy?.o !== this.punto) this.miradoEn(); return this.w(q, this.px, a.y, this.pz); }, dir: (q) => q.set(0, -1, 0), on: () => this.v > 0.05 && !m.b.visita, empieza: () => { this.miradoEn(); h.audio.cloth(1); },
      pose: (P, q) => { this.w(P, this.px, a.y + 0.007, this.pz); m.q(q, (a.yaw ?? 0) + this.giro * 0.35); },
      work: (k, _t, dt) => { const x0 = this.px, z0 = this.pz; void k; if (H.centro.on) { this.miradoEn(); this.px = x0 + (this.px - x0) * 0.45; this.pz = z0 + (this.pz - z0) * 0.45; } else { this.px = clamp(this.px + k.dx * 0.0013, a.x - a.w / 2 + 0.05, a.x + a.w / 2 - 0.05); this.pz = clamp(this.pz + k.dy * 0.0013, a.z - a.d / 2 + 0.03, a.z + a.d / 2 - 0.03); const e = this.ojo(); if (Math.hypot(this.px - e[0], this.pz - e[1]) > 0.86 && Math.hypot(this.px - e[0], this.pz - e[1]) > Math.hypot(x0 - e[0], z0 - e[1])) { this.px = x0; this.pz = z0; } } const l = Math.hypot(this.px - x0, this.pz - z0); this.vel += (Math.min(1, l / 0.02) - this.vel) * 0.3; this.giro += (clamp((this.px - x0) * 40, -1, 1) - this.giro) * 0.15; h.audio.loop('frote', this.vel * 0.12, this.vel); if (l > 1e-4) this.pasa(x0, z0, this.px, this.pz); void dt; return 0; },
      rest: () => { h.audio.loop('frote', 0); this.vel = 0; this.apunta(); } });
    this.mira();
  }
  get zona() { return this.a; } punto_(x: number, y: number, z: number): [number, number, number] { const o = this.w(V(), x, y, z); return [o.x, o.y, o.z]; }
  private w(o: THREE.Vector3, x: number, y: number, z: number) { return this.a.lleva ? this.a.lleva(o, x, y, z) : this.m.v(o, x, y, z); }
  /** Un punto de la sala, en las medidas de la mesa. */
  private enMesa(x: number, z: number): [number, number] { const o = this.w(V(), 0, 0, 0), u = this.w(V(), 1, 0, 0).sub(o), f = this.w(V(), 0, 0, 1).sub(o); x -= o.x; z -= o.z; return [x * u.x + z * u.z, x * f.x + z * f.z]; }
  private ojo() { const e = this.m.H.eye; return this.enMesa(e.x, e.z); }
  /** El paño va a donde se mira: se limpia por donde uno quiere, no por donde dice el juego. */
  private miradoEn() { const H = this.m.H, a = this.a, k = H.dir.y < -0.05 ? (H.eye.y - a.y) / -H.dir.y : 9, [x, z] = this.enMesa(H.eye.x + H.dir.x * k, H.eye.z + H.dir.z * k); this.px = clamp(x, a.x - a.w / 2 + 0.05, a.x + a.w / 2 - 0.05); this.pz = clamp(z, a.z - a.d / 2 + 0.03, a.z + a.d / 2 - 0.03); }
  /** Lo que ha dicho el paño se apunta en las cuentas. */
  private apunta() { if (this.debe > 0.004) { const limpia = this.v < 0.07; pide({ t: 'mugre', id: this.id, v: limpia ? -1 : -this.debe }); this.debe = 0; if (limpia) { this.v = 0; this.pinta(0); this.m.H.pop('Mesa limpia'); this.m.h.audio.bell(700, 0.3); } else this.pintado = this.v; } }
  /** El paño se lleva lo que pisa. */
  private pasa(x0: number, z0: number, x1: number, z1: number) {
    const a = this.a, c = this.lienzo.getContext('2d')!, X = (x: number) => ((x - a.x) / a.w + 0.5) * W, Z = (z: number) => ((z - a.z) / a.d + 0.5) * this.lienzo.height, r = (0.075 / a.w) * W; c.save(); c.globalCompositeOperation = 'destination-out'; c.lineCap = 'round'; for (const [k, al] of [[1, 0.16], [0.72, 0.24], [0.45, 0.3]]) { c.strokeStyle = `rgba(0,0,0,${al})`; c.lineWidth = r * 2 * k; c.beginPath(); c.moveTo(X(x0), Z(z0)); c.lineTo(X(x1) + 0.01, Z(z1)); c.stroke(); } c.restore(); this.tex.needsUpdate = true;
    let q = 0; for (let i = 0; i < NX * NZ; i++) { if (!this.g[i]) continue; const x = a.x + (((i % NX) + 0.5) / NX - 0.5) * a.w, z = a.z + ((Math.floor(i / NX) + 0.5) / NZ - 0.5) * a.d, d = Math.hypot(x - x1, z - z1); if (d < 0.09) { this.g[i] *= 1 - 0.42 * (1 - d / 0.11); if (this.g[i] < 0.05) this.g[i] = 0; } q += this.g[i]; }
    const v = (q / this.total) * this.pintado; this.debe += Math.max(0, this.v - v); this.v = Math.min(this.v, v); if (this.v < 0.05 && this.m.H.busy?.o === this.punto) this.m.H.deja();
  }
  private pinta(v: number) {
    this.pintado = v; const c = this.lienzo.getContext('2d')!, A = this.lienzo.height, r = dice(this.id.charCodeAt(0) * 77 + 5), t = new THREE.Color(this.a.tono); c.clearRect(0, 0, W, A); this.g.fill(0); this.total = 1; if (v < 0.02) { this.tex.needsUpdate = true; return; }
    const rgb = (k: number, a: number) => `rgba(${[t.r, t.g, t.b].map((q) => Math.round(255 * Math.pow(q * k, 1 / 2.2))).join()},${a})`, n = Math.round(6 + v * 30), s = W / this.a.w;
    for (let i = 0; i < n; i++) { const x = r() * W, y = r() * A, R = (0.025 + r() * 0.075) * s, k = r(); const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, rgb(0.5, 0.5)); g.addColorStop(0.55, rgb(0.6, 0.3)); g.addColorStop(1, rgb(0.6, 0)); c.save(); c.translate(x, y); c.rotate(k * 6); c.scale(1.5, 0.75); c.translate(-x, -y); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2); c.restore(); if (k > 0.72) { c.strokeStyle = rgb(0.35, 0.38); c.lineWidth = 2.4; c.beginPath(); c.arc(x, y, R * 0.55, k * 9, k * 9 + 4.4); c.stroke(); } for (let j = 0; j < 16; j++) { const u = r() * 6.28, d = R * (0.3 + r() * 1.5), b = 0.6 + r() * 2.1; c.fillStyle = rgb(0.4 + r() * 0.6, 0.75); c.beginPath(); c.ellipse(x + Math.cos(u) * d, y + Math.sin(u) * d, b, b * (0.5 + r() * 0.5), u, 0, 6.3); c.fill(); }
      for (let j = 0; j < NX * NZ; j++) { const d = Math.hypot((((j % NX) + 0.5) / NX) * W - x, ((Math.floor(j / NX) + 0.5) / NZ) * A - y); if (d < R * 1.3) this.g[j] = Math.min(1, this.g[j] + 0.5 * (1 - d / (R * 1.4))); } }
    for (let i = 0; i < NX * NZ; i++) if (this.g[i] < 0.05) this.g[i] = 0; this.total = this.g.reduce((q, w) => q + w, 0) || 1; this.tex.needsUpdate = true;
  }
  mira() { if (this.m.H.busy?.o === this.punto) return; const v = mugre(this.id, org.get()); if (Math.abs(v - this.v) > 0.02 || this.pintado < 0) { this.v = v; this.pinta(v); } this.malla.visible = this.v > 0.02; }
  guia(): Guia | null { if (this.v < 0.5) return null; const b = this.m.H.names.get('bayeta.' + this.id); return this.m.H.held?.kind === 'bayeta' ? { text: 'Frota la mesa hasta que quede limpia', spot: this.w(V(), this.a.x, this.a.y + 0.2, this.a.z).toArray() as [number, number, number] } : { text: 'Coge la bayeta y limpia la mesa', spot: b ? [b.pos.x, b.pos.y + 0.2, b.pos.z] : null }; }
}
