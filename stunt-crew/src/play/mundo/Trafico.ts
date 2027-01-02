import * as THREE from 'three/webgpu';
import type { Physics } from '../../physics/Physics';
import type { Studio } from '../../world/Studio';
import { LineCar } from '../Car';
import { halo } from '../base/Modulo';
import type { CrewModel } from '../../player/CrewModel';
import type { Modelo, Pintura } from '../Vehiculo';
import type { P2 } from './Grafo';

/** por dónde van: pegados al eje, que junto al bordillo hay coches aparcados */ const L = 1.4, V = (x: number, z: number) => new THREE.Vector3(x, 0, z);
const GX = -152, GZ = -10;
/** Una vuelta cerrada por los ejes de las calles, siempre por la derecha; la glorieta se rodea al revés que las agujas. */
function vuelta(N: [number, number][]) {
  const p: THREE.Vector3[] = [], n = N.length, dir = (a: [number, number], b: [number, number]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, glo = (q: [number, number]) => q[0] === GX && q[1] === GZ, ancho = (a: [number, number], b: [number, number]) => (a[1] === GZ && b[1] === GZ && Math.max(a[0], b[0]) <= -96 ? 3.1 : L);
  for (let i = 0; i < n; i++) {
    const a = N[(i + n - 1) % n], b = N[i], c = N[(i + 1) % n], d0 = dir(a, b), d1 = dir(b, c), s0 = ancho(a, b), s1 = ancho(b, c), cruz = d0[0] * d1[1] - d0[1] * d1[0], ent = (r: number): [number, number] => [b[0] - d0[0] * r - d0[1] * s0, b[1] - d0[1] * r + d0[0] * s0], sal = (r: number): [number, number] => [b[0] + d1[0] * r - d1[1] * s1, b[1] + d1[1] * r + d1[0] * s1];
    if (glo(b)) { const e = ent(20), f = sal(20); p.push(V(...e), V(...ent(16.4))); let t0 = Math.atan2(-d0[1], -d0[0]) - 0.52, t1 = Math.atan2(d1[1], d1[0]) + 0.52; while (t1 > t0 + 0.2) t1 -= Math.PI * 2; const m = Math.max(1, Math.round((t0 - t1) / 0.4)); for (let k = 0; k <= m; k++) { const t = t0 + ((t1 - t0) * k) / m; p.push(V(GX + Math.cos(t) * 10.3, GZ + Math.sin(t) * 10.3)); } p.push(V(...sal(16.4)), V(...f)); }
    else if (Math.abs(cruz) < 0.1) { p.push(V(...ent(7)), V(...sal(7))); }
    else { const r = cruz > 0 ? 4.2 : 6.5, C: [number, number] = [b[0] - d0[1] * s0 - d1[1] * s1, b[1] + d0[0] * s0 + d1[0] * s1], A = [C[0] - d0[0] * r, C[1] - d0[1] * r], B = [C[0] + d1[0] * r, C[1] + d1[1] * r]; p.push(V(A[0], A[1])); for (const u of [0.3, 0.7]) p.push(V((1 - u) ** 2 * A[0] + 2 * u * (1 - u) * C[0] + u * u * B[0], (1 - u) ** 2 * A[1] + 2 * u * (1 - u) * C[1] + u * u * B[1])); p.push(V(B[0], B[1])); }
  }
  // puntos intermedios en las rectas, para que la curva no se comba
  const q: THREE.Vector3[] = []; p.forEach((a, i) => { q.push(a); const b = p[(i + 1) % p.length], l = a.distanceTo(b), m = Math.floor(l / 9); for (let k = 1; k <= m; k++) q.push(a.clone().lerp(b, k / (m + 1))); }); return new THREE.CatmullRomCurve3(q.filter((a, i) => a.distanceTo(q[(i + 1) % q.length]) > 0.05), true, 'centripetal');
}
const manzana = (x0: number, z0: number, x1: number, z1: number, horario: boolean): [number, number][] => (horario ? [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] : [[x0, z0], [x0, z1], [x1, z1], [x1, z0]]);
/** Coches de otra gente, aparcados: dónde, hacia dónde y cuál. Su bulto lo pone la calle. */
export const APARCADOS: [number, number, number, Modelo, Pintura][] = [[-143.65, 29.5, 0, 'berlina', 'plata'], [-138.25, 29.5, Math.PI, 'turismo', 'verde'], [-135.55, 29.3, 0, 'suv', 'tinto'], [-130.15, 29.5, 0, 'turismo', 'arena'], [-124.75, 29.4, Math.PI, 'furgoneta', 'cielo'], [-116.65, 29.5, 0, 'berlina', 'azul'], [-131.2, 9.4, 0, 'suv', 'hueso'], [-161.9, -31.2, -Math.PI / 2, 'deportivo', 'negro'], [-161.9, 18.8, -Math.PI / 2, 'berlina', 'grafito'], [-161.9, 50.8, -Math.PI / 2, 'suv', 'plata']];
/** Resplandor pequeño delante de cada óptica; el cristal ya brilla por sí mismo. */
export function halos(d: { xn: number; xt: number; W: number; H: number }, root: THREE.Object3D) { return [[d.xn + 0.02, 0.62, 1], [d.xn + 0.02, -0.62, 1], [d.xt - 0.03, 0.7, 0], [d.xt - 0.03, -0.7, 0]].map(([x, z, f]) => { const s = halo(f ? '#ffe9c4' : '#ff3216', f ? 0.55 : 0.3); s.position.set(x, 0.12, z * d.W); s.visible = false; root.add(s); return s; }); }
interface Coche { c: LineCar; top: number; espera: number; faros: THREE.Sprite[]; pita: number }
/** Coches que dan vueltas a lo suyo: frenan, ceden y pitan. */
export class Trafico {
  coches: Coche[] = [];
  constructor(ph: Physics, studio: Studio, private grupo: THREE.Object3D, n: number) {
    const R: [[number, number][], Modelo, Pintura, number][] = [[manzana(-96, -64, -40, -10, true), 'turismo', 'teja', 8.4], [[[-152, -10], [-96, -10], [30, -10], [30, 50], [-96, 50], [-152, 50]], 'berlina', 'plata', 9.4], [manzana(-40, -64, 92, 50, true), 'furgoneta', 'blanco', 9.2], [[[-152, -64], [-96, -64], [-96, -10], [-152, -10]], 'suv', 'tinto', 8.6], [manzana(30, -64, 92, -10, false), 'suv', 'grafito', 8], [[[-152, -10], [-152, 50], [92, 50], [92, -10]], 'camion', 'blanco', 8.4], [manzana(-40, -10, 30, 50, true), 'turismo', 'cielo', 7.6], [manzana(-152, -64, 92, 50, true), 'deportivo', 'azul', 10.6], [[[-96, -10], [-152, -10], [-152, 50], [-96, 50]], 'turismo', 'arena', 8], [manzana(-40, -64, 92, 50, true), 'berlina', 'negro', 9.6]];
    for (const [N, k, pin, top] of R.slice(0, n)) { const c = new LineCar(ph, studio, k, pin, vuelta(N)); c.warp(c.length * (this.coches.length * 0.37 % 1)); grupo.add(c.root); const faros = halos(c.auto.d, c.root); this.coches.push({ c, top, espera: 0, faros, pita: 0 }); }
  }
  /** La patrulla en coche: va con los demás, pero frena cuando se lo dicen y lleva puente de luces. */
  patrulla(ph: Physics, studio: Studio) {
    const c = new LineCar(ph, studio, 'berlina', 'patrulla', vuelta([[-152, -10], [-96, -10], [-96, -64], [-40, -64], [-40, -10], [30, -10], [30, -64], [92, -64], [92, 50], [-40, 50], [-96, 50], [-152, 50]])), D = c.auto.d, g = new THREE.Group(), base = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 1.06), new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: 0.5 })), azul = [0, 1].map(() => new THREE.MeshStandardMaterial({ color: 0x0a2c8a, emissive: 0x1d5cff, emissiveIntensity: 0, roughness: 0.12 })); const luz: { m: THREE.MeshStandardMaterial; h: THREE.Sprite }[] = [0, 1].map((i) => { const o = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.075, 0.44), azul[i]); o.position.set(0, 0.052, i ? 0.29 : -0.29); const h = halo('#2f6bff', 1.5); h.position.copy(o.position); h.visible = false; g.add(o, h); return { m: azul[i], h }; }); const claro = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.06, 0.13), new THREE.MeshStandardMaterial({ color: 0xb9bec4, roughness: 0.2 })); claro.position.y = 0.05; g.add(base, claro); g.position.set(-0.28, D.H - 0.005, 0); g.traverse((o) => (o.castShadow = true)); c.auto.root.add(g);
    const q: Coche = { c, top: 7.2, espera: 0, faros: halos(D, c.root), pita: 99 }; c.warp(Math.random() * c.length); this.grupo.add(c.root); this.coches.push(q); return { q, /** luces de emergencia */ urge: (on: boolean, t: number) => luz.forEach((l, i) => { const k = on ? ((t * 2.3 + i * 0.5) % 1 < 0.3 ? ((t * 2.3 + i * 0.5) * 20) % 2 < 1.3 ? 1 : 0.15 : 0) : 0; l.m.emissiveIntensity = k * 7; l.h.visible = k > 0.1; (l.h.material as THREE.SpriteMaterial).opacity = k * 0.8; }) };
  }
  /** Quien conduce: cualquiera del pueblo, sentado. */
  async conductores(cara: (i: number) => Promise<CrewModel | null>) { for (const [i, q] of this.coches.filter((c) => c.pita < 90).entries()) { const m = await cara(i + 2); if (!m || !this.coches.includes(q)) return; q.c.auto.sienta(m); } }
  /** `gente` son los que cruzan, incluido quien juega y su coche. */
  tick(dt: number, gente: P2[], pita: (p: THREE.Vector3) => void) {
    for (const q of this.coches) { const c = q.c, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); let v = q.top; const mira = (x: number, z: number, ancho: number, largo: number) => { const dx = x - c.pos.x, dz = z - c.pos.z, a = dx * fx + dz * fz, l = Math.abs(dx * fz - dz * fx); if (a > 0 && a < largo && l < ancho) v = Math.min(v, a < 5.4 ? 0 : (a - 5.4) * 1.1); }; for (const g of gente) mira(g.x, g.z, 1.75, 13); for (const o of this.coches) if (o !== q) mira(o.c.pos.x, o.c.pos.z, o.c.v < 0.4 && q.c.v < 0.4 && q.espera > 5 ? 0.6 : 2.6, 12);
      const u = c.curve.getTangentAt((((c.s + 7) % c.length) + c.length) % c.length / c.length), giro = Math.abs(u.x * fz - u.z * fx); v = Math.min(v, q.top * (1 - giro * 0.55)); q.espera = v < 0.3 ? q.espera + dt : 0; q.pita -= dt; if (q.espera > 3.5 && q.pita <= 0 && q.top < 20) { q.pita = 6 + Math.random() * 5; pita(c.pos); } c.step(v, 4.5); }
  }
  render(k: number, dt: number, oscuro: number) { for (const q of this.coches) { q.c.luces = oscuro > 0.25; q.c.render(k, dt); for (const s of q.faros) { s.visible = oscuro > 0.3; (s.material as THREE.SpriteMaterial).opacity = oscuro; } } }
  dispose() { for (const q of this.coches) { this.grupo.remove(q.c.root); q.c.dispose(); } this.coches = []; }
}
