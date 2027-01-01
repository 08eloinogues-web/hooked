/** Cómo se llega andando sin atravesar nada: las aceras de siempre y, donde algo estorbe, un rodeo calculado sobre las colisiones de verdad. */
import { G, Physics, RAPIER, groups } from '../physics/Physics';
import { camino, type P2 } from '../play/mundo/Grafo';

const PASO = 0.4, R = 0.27, F = groups(G.PLAYER, G.WORLD), Q0 = { x: 0, y: 0, z: 0, w: 1 };
export class Navega {
  private bola = new RAPIER.Ball(R); private cuerpo = new RAPIER.Capsule(0.3, R); private casilla = new Map<number, boolean>(); private hechos = new Map<string, P2[]>(); /** rodeos buscados y fallidos, para las pruebas */ cuenta = { rodeos: 0, sin: 0 };
  constructor(private ph: Physics) {}
  /** Ha cambiado lo que hay: se vuelve a mirar. */ olvida() { this.casilla.clear(); this.hechos.clear(); }
  /** ¿Cabe una persona aquí? */
  libre = (x: number, z: number) => !this.ph.world.intersectionWithShape({ x, y: 0.92, z }, Q0, this.cuerpo, undefined, F);
  private cabe(i: number, j: number) { const k = (i + 4096) * 8192 + j + 4096; let v = this.casilla.get(k); if (v === undefined) { v = this.libre(i * PASO, j * PASO); if (this.casilla.size > 90000) this.casilla.clear(); this.casilla.set(k, v); } return v; }
  /** ¿Se va en línea recta de un punto a otro? */
  recto(a: P2, b: P2) { const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); if (l < 0.05) return true; for (const y of [0.62, 1.15]) if (this.ph.world.castShape({ x: a.x, y, z: a.z }, Q0, { x: dx / l, y: 0, z: dz / l }, this.bola, 0, l, true, undefined, F)) return false; return true; }
  /** Un camino de acera en acera, con cada tramo comprobado. */
  private metas = new WeakMap<object, { x: number; z: number; r: boolean; c: boolean }>();
  /** Ir detrás de algo que se mueve sin dudar a cada paso: el camino solo cambia si la meta se ha ido de sitio o si ya se ve en línea recta. */
  va(a: { s: P2; busy: boolean; ruta(p: P2[], corre?: boolean): void }, g: P2, corre = false) { const m = this.metas.get(a), d = Math.hypot(a.s.x - g.x, a.s.z - g.z), r = d < 14 && this.recto(a.s, g); if (a.busy && m && m.c === corre && (m.r || !r) && Math.hypot(m.x - g.x, m.z - g.z) < Math.max(0.35, d * 0.18)) return; this.metas.set(a, { x: g.x, z: g.z, r, c: corre }); a.ruta(r ? [{ x: g.x, z: g.z }] : this.ruta(a.s, g), corre); }
  ruta = (a: P2, b: P2): P2[] => { const k = [a.x, a.z, b.x, b.z].map((v) => Math.round(v * 2)).join(); const ya = this.hechos.get(k); if (ya) return ya.map((p) => ({ ...p })); const d = Math.hypot(a.x - b.x, a.z - b.z), L = d < 24 && this.recto(a, b) && d < 14 ? [b] : camino(a, b); const out: P2[] = []; let p = a; L.forEach((q, i) => { if (Math.hypot(q.x - p.x, q.z - p.z) < 0.05 && i < L.length - 1) return; if (this.recto(p, q)) out.push(q); else out.push(...this.rodea(p, q)); p = q; }); if (this.hechos.size > 500) this.hechos.clear(); this.hechos.set(k, out); return out.map((p) => ({ ...p })); };
  /** Un rodeo por casillas libres. Si no lo hay, se devuelve el punto sin más. */
  rodea(a: P2, b: P2): P2[] {
    this.cuenta.rodeos++; const I = (v: number) => Math.round(v / PASO), cerca = (p: P2) => { const i = I(p.x), j = I(p.z); for (let r = 0; r < 4; r++) for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (Math.max(Math.abs(x), Math.abs(z)) === r && this.cabe(i + x, j + z)) return [i + x, j + z] as const; return null; }; const A = cerca(a), B = cerca(b); if (!A || !B) { this.cuenta.sin++; return [b]; }
    const K = (i: number, j: number) => (i + 4096) * 8192 + j + 4096, h = (i: number, j: number) => Math.hypot(i - B[0], j - B[1]); const g = new Map<number, number>([[K(...A), 0]]), de = new Map<number, number>(), M: { i: number; j: number; f: number }[] = [{ i: A[0], j: A[1], f: h(...A) }], cerrado = new Set<number>(); const sube = (n: { i: number; j: number; f: number }) => { let c = M.push(n) - 1; while (c > 0) { const p = (c - 1) >> 1; if (M[p].f <= M[c].f) break; [M[p], M[c]] = [M[c], M[p]]; c = p; } }, saca = () => { const t = M[0], u = M.pop()!; if (M.length) { M[0] = u; let c = 0; for (;;) { let m = c; for (const q of [2 * c + 1, 2 * c + 2]) if (q < M.length && M[q].f < M[m].f) m = q; if (m === c) break; [M[m], M[c]] = [M[c], M[m]]; c = m; } } return t; };
    let fin = 0, n = 0; while (M.length && n++ < 7000) { const u = saca(), ku = K(u.i, u.j); if (cerrado.has(ku)) continue; cerrado.add(ku); if (u.i === B[0] && u.j === B[1]) { fin = ku; break; } const gu = g.get(ku)!; for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) { if (!x && !z) continue; const i = u.i + x, j = u.j + z, k = K(i, j); if (cerrado.has(k) || !this.cabe(i, j) || (x && z && (!this.cabe(u.i + x, u.j) || !this.cabe(u.i, u.j + z)))) continue; const c = gu + (x && z ? 1.414 : 1); if (c < (g.get(k) ?? 1e9)) { g.set(k, c); de.set(k, ku); sube({ i, j, f: c + h(i, j) }); } } }
    if (!fin) { this.cuenta.sin++; return [b]; } const P: P2[] = [b]; for (let k: number | undefined = fin; k !== undefined; k = de.get(k)) P.unshift({ x: (Math.floor(k / 8192) - 4096) * PASO, z: ((k % 8192) - 4096) * PASO });
    // y se tensa: solo quedan las esquinas que hacen falta
    const out: P2[] = []; let i = 0, desde = a; while (i < P.length) { let j = Math.min(P.length - 1, i + 40); while (j > i && !this.recto(desde, P[j])) j--; out.push(P[j]); desde = P[j]; i = j + 1; } return out;
  }
}
