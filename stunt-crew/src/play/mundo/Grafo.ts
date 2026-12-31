/** Las aceras de Villagrís: esquinas, tramos y pasos de cebra. */
export type P2 = { x: number; z: number };
export const VIAS = { v: [-96, -40, 30, 92], h: [-64, -10, 50] }; const ACERA = 5.35;
interface Nodo extends P2 { a: number[] }
const N: Nodo[] = []; const id = (i: number, j: number, k: number) => (i * VIAS.h.length + j) * 4 + k;
for (const x of VIAS.v) for (const z of VIAS.h) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) N.push({ x: x + a * ACERA, z: z + b * ACERA, a: [] });
const une = (a: number, b: number) => { N[a].a.push(b); N[b].a.push(a); };
VIAS.v.forEach((_, i) => VIAS.h.forEach((__, j) => { for (let k = 0; k < 4; k++) une(id(i, j, k), id(i, j, (k + 1) % 4)); if (i + 1 < VIAS.v.length) { une(id(i, j, 1), id(i + 1, j, 0)); une(id(i, j, 2), id(i + 1, j, 3)); } if (j + 1 < VIAS.h.length) { une(id(i, j, 3), id(i, j + 1, 0)); une(id(i, j, 2), id(i, j + 1, 1)); } }));
export const NODOS = N;
/** ¿Hay que cruzar la calzada para ir de uno a otro? */
export const cruza = (a: number, b: number) => Math.hypot(N[a].x - N[b].x, N[a].z - N[b].z) < 12;
/** El tramo de acera más cercano a un sitio, y por dónde se entra en él. */
function cerca(p: P2) { let best = { d: 1e9, a: 0, b: 0, x: 0, z: 0 }; for (let i = 0; i < N.length; i++) for (const j of N[i].a) if (j > i && !cruza(i, j)) { const A = N[i], B = N[j], dx = B.x - A.x, dz = B.z - A.z, u = Math.max(0, Math.min(1, ((p.x - A.x) * dx + (p.z - A.z) * dz) / (dx * dx + dz * dz))), x = A.x + dx * u, z = A.z + dz * u, d = Math.hypot(p.x - x, p.z - z); if (d < best.d) best = { d, a: i, b: j, x, z }; } return best; }
/** Un camino por la acera entre dos puntos cualesquiera. */
export function camino(a: P2, b: P2): P2[] {
  if (Math.hypot(a.x - b.x, a.z - b.z) < 9) return [b]; const A = cerca(a), B = cerca(b); if (A.a === B.a && A.b === B.b) return [{ x: A.x, z: A.z }, { x: B.x, z: B.z }, b]; const D = new Array<number>(N.length).fill(1e9), P = new Array<number>(N.length).fill(-1), Q = new Set<number>(); for (const k of [A.a, A.b]) { D[k] = Math.hypot(N[k].x - A.x, N[k].z - A.z); Q.add(k); }
  while (Q.size) { let u = -1; for (const q of Q) if (u < 0 || D[q] < D[u]) u = q; Q.delete(u); for (const v of N[u].a) { const d = D[u] + Math.hypot(N[u].x - N[v].x, N[u].z - N[v].z); if (d < D[v]) { D[v] = d; P[v] = u; Q.add(v); } } }
  let e = D[B.a] + Math.hypot(N[B.a].x - B.x, N[B.a].z - B.z) < D[B.b] + Math.hypot(N[B.b].x - B.x, N[B.b].z - B.z) ? B.a : B.b; const out: P2[] = []; while (e >= 0) { out.unshift({ x: N[e].x, z: N[e].z }); e = P[e]; } return [{ x: A.x, z: A.z }, ...out, { x: B.x, z: B.z }, b];
}
