/** El ascensor del hotel: una cabina de verdad en cada planta, a la que se entra andando. Con las puertas cerradas, la cabina de una planta pasa a ser la de otra sin dejar de dibujar: es la misma, medida al milímetro, y lleva su propia luz. */
import * as THREE from 'three/webgpu';
import { attribute, float, mix, mx_noise_float, normalLocal, positionLocal, smoothstep, vec3 } from 'three/tsl';
import type { RAPIER } from '../../physics/Physics';
import { Piezas } from '../Zaguan';
import { lienzo, letra, type Obra } from './Obra';
import type { Sala } from './Sala';
/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** ancho del paso, alto, fondo y ancho de la cabina; `Z0`, dónde empieza detrás de la pared */
const PASO = 1.16, ALTO = 2.2, FONDO = 1.75, ANCHO = 1.7, Z0 = -0.16, TECHO = 2.42, ORO = 0xb08a42, NOGAL = 0x3c2212;
export const PLANTAS: Record<string, string> = { hotel: 'B', hotel_planta: '2', hotel_spa: '-1' };
const NIVEL: Record<string, number> = { hotel_spa: -1, hotel: 0, hotel_planta: 2 }, NOMBRE = (n: number) => (n === 0 ? 'B' : String(n));
/** La pared del fondo, con el hueco del ascensor. */
export function fondo(k: Obra, u: number, m: THREE.Material, b: THREE.Material, hb: number) { const { w, d, h } = k.L, a = PASO / 2 + 0.03; k.muro(w, d, u + a, d, m, 0, h, b, hb); k.muro(u - a, d, 0, d, m, 0, h, b, hb); k.muro(u + a, d, u - a, d, m, ALTO + 0.03, h);
  k.en(u, d, 0, () => { for (const s of [-1, 1]) k.caja(ORO, [s * (PASO / 2 + 0.09), 1.16, 0.06], [0.16, 2.48, 0.3], [0, 0, 0], 0.8, 0.9); k.caja(ORO, [0, ALTO + 0.14, 0.06], [PASO + 0.34, 0.24, 0.3], [0, 0, 0], 0.8, 0.9); k.caja(ORO, [0.95, 1.15, 0.1], [0.14, 0.26, 0.03], [0, 0, 0], 0.8, 0.9); k.brilla(0xffc060, [0.95, 1.19, 0.118], [0.03, 0.03, 0.006]); k.brilla(0xfff0d0, [0.95, 1.1, 0.118], [0.03, 0.03, 0.006]); }); }
export class Ascensor {
  g = new THREE.Group(); a = 0; private v = 0; quiere = false; private solo = 0; private hojas: THREE.Group[] = []; private puertas: RAPIER.RigidBody[] = []; private giro = 0; private mira = 0; viaje = false; private panel: { c: HTMLCanvasElement; t: THREE.CanvasTexture; n: string } | null = null; x: number; z: number; private sube = 0;
  constructor(private S: Sala, public id: string, u: number, private pregunta: (L: Ascensor, va: (id: string) => void) => void) {
    const v = S.k.L.d, [x, z] = S.k.a(u, v); this.x = x; this.z = z; this.g.position.set(x, 0, z); S.group.add(this.g); this.obra(); const zc = Z0 - FONDO / 2, w = ANCHO / 2;
    S.solido(x, -0.25, z - 0.9, w, 0.25, 1.1); S.solido(x, 1.2, z + Z0 - FONDO - 0.05, w, 1.2, 0.05); for (const s of [-1, 1]) { S.solido(x + s * (w + 0.05), 1.2, z + zc, 0.05, 1.2, FONDO / 2); const k = (w - PASO / 2) / 2; S.solido(x + s * (PASO / 2 + k), 1.2, z + Z0 + 0.02, k, 1.2, 0.06); }
    this.puertas.push(S.solido(x, 1.1, z - 0.06, PASO / 2, 1.1, 0.05));
    S.pon(u, v + 0.95, 0.85, () => (this.viaje || !this.dentro || this.g_.ocupado ? '' : 'Elegir planta'), () => this.elige());
    S.pon(u, v - 0.9, 1.15, () => (this.dentro || this.quiere ? '' : 'Llamar al ascensor'), () => this.llama());
  }
  private get g_() { return this.S.S.f; }
  /** Quien juega está en la cabina. */
  get dentro() { const s = this.S.yo; return Math.abs(s.x - this.x) < ANCHO / 2 && s.z < this.z - 0.3 && s.z > this.z + Z0 - FONDO; }
  llama() { this.S.audio.bell(980, 0.4); this.g_.gestos.alcanza([0.16, 1.15, 0.45]); this.quiere = true; this.solo = 0; }
  private elige() { this.pregunta(this, (id) => void this.va(id)); }
  /** Se cierra, se mueve y se abre en la otra planta. */
  private async va(id: string) {
    if (this.viaje || id === this.id) return; this.viaje = true; this.quiere = false; this.giro = 1.6; this.mira = this.S.g.cam.yaw; const S = this.S.S, a0 = NIVEL[this.id], a1 = NIVEL[id], paso = Math.sign(a1 - a0), au = this.S.audio; S.reserva(id);
    for (let i = 0; i < 400 && this.a > 0.001; i++) await this.espera(0.03); if (!this.dentro) { this.viaje = false; this.quiere = true; return; }
    au.clunk(1.2); this.sube = paso; for (let n = a0; n !== a1; ) { await this.espera(0.85); n += paso; this.pon(NOMBRE(n)); au.ui('hover'); } const o = await S.llega_(id, this); this.sube = 0; this.viaje = false; if (!o) { this.quiere = true; this.pon(PLANTAS[this.id]); return; } this.pon(PLANTAS[this.id]); o.pon(PLANTAS[id]); o.a = o.v = 0; o.pone(); await o.espera(0.35); au.bell(980, 0.4); o.quiere = true; o.solo = 0;
  }
  private plazos: { t: number; f: () => void }[] = [];
  espera(t: number) { return new Promise<void>((f) => this.plazos.push({ t, f })); }
  tick(dt: number) {
    for (let i = this.plazos.length - 1; i >= 0; i--) if ((this.plazos[i].t -= dt) <= 0) this.plazos.splice(i, 1)[0].f();
    const s = this.S.yo, enPaso = Math.abs(s.x - this.x) < PASO / 2 + 0.3 && Math.abs(s.z - this.z) < 0.5, cerca = Math.hypot(s.x - this.x, s.z - this.z) < 1.9; if (this.quiere && !this.viaje) { this.solo = cerca ? 0 : this.solo + dt; if (this.solo > 1.6) this.quiere = false; }
    const meta = this.quiere || enPaso ? 1 : 0, antes = this.a; this.v += ((meta - this.a) * 14 - this.v * 7.4) * dt; this.a = Math.min(1, Math.max(0, this.a + this.v * dt)); if (!meta && this.a < 0.004) { this.a = 0; this.v = 0; } if (antes === 0 && this.a > 0) this.S.audio.cloth(0.7); if (this.a !== antes) this.pone();
    for (const b of this.puertas) if (b.isEnabled() !== this.a < 0.7) b.setEnabled(this.a < 0.7);
    /* al elegir planta, uno se da la vuelta hacia las puertas; en cuanto mueve la vista, manda quien juega */ if (this.giro > 0) { const c = this.S.g.cam, e = Math.atan2(Math.sin(Math.PI - c.yaw), Math.cos(Math.PI - c.yaw)); if (Math.abs(c.yaw - this.mira) > 0.002) this.giro = 0; else { this.giro -= dt; c.yaw += e * Math.min(1, dt * 4.5); c.pitch += (0.02 - c.pitch) * Math.min(1, dt * 3); this.mira = c.yaw; } }
  }
  pone() { this.hojas.forEach((h, i) => (h.position.x = (i ? 1 : -1) * (PASO / 4 + this.a * (PASO / 2 - 0.02)))); }
  pon(n: string) { const P = this.panel; if (!P || P.n === n) return; P.n = n; const c = P.c.getContext('2d')!; c.fillStyle = '#0a0b0e'; c.fillRect(0, 0, 200, 90); letra(c, n, 78, 48, 62, '#ffb040', { f: '900' }); if (this.sube) { const y = this.sube > 0 ? 1 : -1; c.beginPath(); c.moveTo(140, 45 + y * 16); c.lineTo(172, 45 + y * 16); c.lineTo(156, 45 - y * 16); c.fill(); } P.t.needsUpdate = true; }
  /** La luz de la cabina es suya: la misma en todas las plantas, para que el cambio no se vea. */
  private mate(c: N) { const P: N = positionLocal, n: N = normalLocal, V = this.S.g.view, q: N = vec3(0, TECHO + 0.1, Z0 - FONDO / 2).sub(P), d: N = q.length(), L: N = q.normalize().dot(n).mul(0.6).add(0.4).max(0.14).mul((float as N)(1.15).div(d.mul(d).mul(0.22).add(0.75))).mul((smoothstep as N)(-0.1, 0.35, P.y).mul(0.4).add(0.6)), m: N = new THREE.MeshBasicNodeMaterial(); m.colorNode = c.mul(vec3(1, 0.86, 0.66)).mul(L).div((V.exposure as N).mul(V.ojo).max(0.3)); m.fog = false; m.name = 'cabina'; m.userData.dentro = true; return m as THREE.Material; }
  private obra() {
    const w = ANCHO / 2, z0 = Z0, z1 = Z0 - FONDO, zc = (z0 + z1) / 2, P: N = positionLocal, k = new Piezas(), veta: N = (mx_noise_float as N)(P.mul(vec3(26, 1.6, 26))).mul(0.12).add((mx_noise_float as N)(P.mul(3)).mul(0.06)).add(0.96);
    k.caja(0x2a3a52, [0, -0.02, zc + 0.05], [ANCHO, 0.05, FONDO + 0.3]); k.caja(ORO, [0, 0.006, z0 + 0.08], [PASO, 0.012, 0.16]); k.caja(0xd8cbb0, [0, TECHO + 0.03, zc], [ANCHO, 0.06, FONDO]);
    for (const s of [-1, 1]) { k.caja(NOGAL, [s * (w + 0.02), TECHO / 2, zc], [0.04, TECHO, FONDO]); for (const z of [-0.45, 0, 0.45]) { k.caja(0x5a3620, [s * (w - 0.005), 0.55, zc + z], [0.014, 0.76, 0.38]); k.caja(0x5a3620, [s * (w - 0.005), 1.72, zc + z], [0.014, 1.14, 0.38]); } k.caja(ORO, [s * (w - 0.045), 1.02, zc], [0.03, 0.045, FONDO - 0.2]); k.caja(ORO, [s * (w - 0.006), 0.07, zc], [0.016, 0.14, FONDO]); const l = w - PASO / 2; k.caja(NOGAL, [s * (PASO / 2 + l / 2), TECHO / 2, z0 + 0.0], [l, TECHO, 0.05]); }
    k.caja(NOGAL, [0, (ALTO + TECHO) / 2, z0], [PASO, TECHO - ALTO, 0.05]); k.caja(NOGAL, [0, TECHO / 2, z1 - 0.02], [ANCHO, TECHO, 0.04]); k.caja(ORO, [0, 1.62, z1 + 0.006], [1.3, 1.36, 0.016]); k.caja(0x59636a, [0, 1.62, z1 + 0.016], [1.22, 1.28, 0.006]); k.caja(0x626c73, [-0.16, 1.62, z1 + 0.0195], [0.34, 1.28, 0.001]); k.caja(0x626c73, [0.17, 1.62, z1 + 0.0195], [0.07, 1.28, 0.001]); k.caja(ORO, [0, 0.9, z1 + 0.05], [ANCHO - 0.14, 0.045, 0.03]); k.caja(ORO, [0, 0.07, z1 + 0.006], [ANCHO, 0.14, 0.016]);
    // la botonera
    k.caja(ORO, [PASO / 2 + 0.135, 1.25, z0 - 0.032], [0.2, 0.62, 0.014]); for (let i = 0; i < 4; i++) k.tubo(i < 3 ? 0xf0e2bc : 0x9a3020, [PASO / 2 + 0.135, 1.44 - i * 0.12, z0 - 0.043], 0.026, 0.012, [Math.PI / 2, 0, 0]); const M = k.malla(this.mate((attribute as N)('color', 'vec3').mul(veta))); this.g.add(M);
    { const q = new Piezas().tubo(0xffffff, [0, TECHO - 0.012, zc], 0.3, 0.02), m: N = new THREE.MeshBasicNodeMaterial(), V = this.S.g.view; m.colorNode = vec3(1, 0.88, 0.68).mul(1.7).div((V.exposure as N).mul(V.ojo).max(0.3)); m.fog = false; m.name = 'emis_cabina'; m.userData.dentro = true; this.g.add(q.malla(m)); }
    { const t = lienzo(200, 90, (c) => { c.fillStyle = '#0a0b0e'; c.fillRect(0, 0, 200, 90); }), c = t.image as HTMLCanvasElement, m = new THREE.MeshBasicMaterial({ map: t, fog: false }); m.userData.dentro = true; m.name = 'cabina_piso'; const a = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.135).rotateY(Math.PI), m), b = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.16), m); a.position.set(0, ALTO + 0.1, z0 - 0.03); b.position.set(0, ALTO + 0.14, 0.215); this.g.add(a, b); this.panel = { c, t, n: '' }; this.pon(PLANTAS[this.id]); }
    for (const s of [-1, 1]) { const g = new THREE.Group(), l = PASO / 2, lado = (z: number) => { const q = new Piezas().caja(0xa8a294, [0, ALTO / 2, -0.06 + z * 0.012], [l, ALTO, 0.024]); for (let i = 0; i < 3; i++) q.caja(ORO, [0, 0.5 + i * 0.66, -0.06 + z * 0.0255], [l - 0.16, 0.02, 0.004]); q.caja(0x4a4840, [-s * (l / 2 - 0.004), ALTO / 2, -0.06 + z * 0.0245], [0.008, ALTO, 0.002]); return q; }, den = lado(-1).malla(this.mate((mix as N)((attribute as N)('color', 'vec3'), vec3(0.3, 0.29, 0.26), 0.15).mul(veta)));
      const f: N = new THREE.MeshStandardNodeMaterial({ roughness: 0.28, metalness: 0.75 }); f.colorNode = (attribute as N)('color', 'vec3').mul(veta); f.name = 'ascensor_hoja'; g.add(lado(1).malla(f), den); this.g.add(g); this.hojas.push(g); } this.pone();
  }
}
