import * as THREE from 'three/webgpu';
import type { Physics } from '../../physics/Physics';
import type { Studio } from '../../world/Studio';
import { LineCar } from '../Car';
import { halo } from '../base/Modulo';
import type { CrewModel } from '../../player/CrewModel';
import type { Modelo, Pintura } from '../Vehiculo';
import type { P2 } from './Grafo';

const L = 2, V = (x: number, z: number) => new THREE.Vector3(x, 0, z);
/** Una vuelta a una manzana (o a varias) por el carril derecho. En sentido horario visto desde arriba. */
function vuelta(x0: number, z0: number, x1: number, z1: number, horario: boolean) {
  // por la derecha: en sentido horario se va por dentro de la manzana; al revés, por fuera
  const s = horario ? L : -L, X0 = x0 + s, X1 = x1 - s, Z0 = z0 + s, Z1 = z1 - s, r = horario ? 4.2 : 6.5; const p: THREE.Vector3[] = []; const tramo = (ax: number, az: number, bx: number, bz: number) => { const l = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.round(l / 9)); for (let i = 0; i <= n; i++) p.push(V(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n)); }; const giro = (cx: number, cz: number, ax: number, az: number, bx: number, bz: number) => { for (const u of [0.3, 0.7]) p.push(V((1 - u) ** 2 * ax + 2 * u * (1 - u) * cx + u * u * bx, (1 - u) ** 2 * az + 2 * u * (1 - u) * cz + u * u * bz)); };
  tramo(X0 + r, Z0, X1 - r, Z0); giro(X1, Z0, X1 - r, Z0, X1, Z0 + r); tramo(X1, Z0 + r, X1, Z1 - r); giro(X1, Z1, X1, Z1 - r, X1 - r, Z1); tramo(X1 - r, Z1, X0 + r, Z1); giro(X0, Z1, X0 + r, Z1, X0, Z1 - r); tramo(X0, Z1 - r, X0, Z0 + r); giro(X0, Z0, X0, Z0 + r, X0 + r, Z0); if (!horario) p.reverse(); return new THREE.CatmullRomCurve3(p, true, 'centripetal');
}
/** Resplandor pequeño delante de cada óptica; el cristal ya brilla por sí mismo. */
export function halos(d: { xn: number; xt: number; W: number; H: number }, root: THREE.Object3D) { return [[d.xn + 0.02, 0.62, 1], [d.xn + 0.02, -0.62, 1], [d.xt - 0.03, 0.7, 0], [d.xt - 0.03, -0.7, 0]].map(([x, z, f]) => { const s = halo(f ? '#ffe9c4' : '#ff3216', f ? 0.55 : 0.3); s.position.set(x, 0.12, z * d.W); s.visible = false; root.add(s); return s; }); }
interface Coche { c: LineCar; top: number; espera: number; faros: THREE.Sprite[]; pita: number }
/** Coches que dan vueltas a lo suyo: frenan, ceden y pitan. */
export class Trafico {
  coches: Coche[] = [];
  constructor(ph: Physics, studio: Studio, private grupo: THREE.Object3D, n: number) {
    const R: [number, number, number, number, boolean, Modelo, Pintura, number][] = [[-96, -64, -40, -10, true, 'turismo', 'teja', 8.4], [-40, -64, 92, 50, true, 'furgoneta', 'blanco', 9.2], [-96, -10, 30, 50, false, 'berlina', 'plata', 8.8], [30, -64, 92, -10, false, 'suv', 'grafito', 8], [-96, -64, 92, 50, true, 'deportivo', 'azul', 10.6], [-40, -10, 30, 50, true, 'turismo', 'cielo', 7.6], [-96, -64, 92, 50, true, 'camion', 'blanco', 8.2], [-40, -64, 92, 50, true, 'berlina', 'negro', 9.6]];
    for (const [x0, z0, x1, z1, h, k, pin, top] of R.slice(0, n)) { const c = new LineCar(ph, studio, k, pin, vuelta(x0, z0, x1, z1, h)); c.warp(c.length * (this.coches.length * 0.37 % 1)); grupo.add(c.root); const faros = halos(c.auto.d, c.root); this.coches.push({ c, top, espera: 0, faros, pita: 0 }); }
  }
  /** Quien conduce: cualquiera del pueblo, sentado. */
  async conductores(cara: (i: number) => Promise<CrewModel | null>) { for (const [i, q] of [...this.coches].entries()) { const m = await cara(i + 2); if (!m || !this.coches.includes(q)) return; q.c.auto.sienta(m); } }
  /** `gente` son los que cruzan, incluido quien juega y su coche. */
  tick(dt: number, gente: P2[], pita: (p: THREE.Vector3) => void) {
    for (const q of this.coches) { const c = q.c, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); let v = q.top; const mira = (x: number, z: number, ancho: number, largo: number) => { const dx = x - c.pos.x, dz = z - c.pos.z, a = dx * fx + dz * fz, l = Math.abs(dx * fz - dz * fx); if (a > 0 && a < largo && l < ancho) v = Math.min(v, a < 5.4 ? 0 : (a - 5.4) * 1.1); }; for (const g of gente) mira(g.x, g.z, 1.75, 13); for (const o of this.coches) if (o !== q) mira(o.c.pos.x, o.c.pos.z, o.c.v < 0.4 && q.c.v < 0.4 && q.espera > 5 ? 0.6 : 2.6, 12);
      const u = c.curve.getTangentAt((((c.s + 7) % c.length) + c.length) % c.length / c.length), giro = Math.abs(u.x * fz - u.z * fx); v = Math.min(v, q.top * (1 - giro * 0.55)); q.espera = v < 0.3 ? q.espera + dt : 0; q.pita -= dt; if (q.espera > 3.5 && q.pita <= 0) { q.pita = 6 + Math.random() * 5; pita(c.pos); } c.step(v, 4.5); }
  }
  render(k: number, dt: number, oscuro: number) { for (const q of this.coches) { q.c.luces = oscuro > 0.25; q.c.render(k, dt); for (const s of q.faros) { s.visible = oscuro > 0.3; (s.material as THREE.SpriteMaterial).opacity = oscuro; } } }
  dispose() { for (const q of this.coches) { this.grupo.remove(q.c.root); q.c.dispose(); } this.coches = []; }
}
