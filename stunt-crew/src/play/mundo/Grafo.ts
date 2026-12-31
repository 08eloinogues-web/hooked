/** Las aceras de Villagrís: esquinas, tramos y pasos de cebra. */
export type P2 = { x: number; z: number };
export const VIAS = { v: [-96, -40, 30, 92], h: [-64, -10, 50] }; const ACERA = 5.35;
interface Nodo extends P2 { a: number[] }
const N: Nodo[] = []; const id = (i: number, j: number, k: number) => (i * VIAS.h.length + j) * 4 + k;
for (const x of VIAS.v) for (const z of VIAS.h) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) N.push({ x: x + a * ACERA, z: z + b * ACERA, a: [] });
const CRUCES = new Set<string>(), par = (a: number, b: number) => (a < b ? a + ':' + b : b + ':' + a); const une = (a: number, b: number, cruce = false) => { N[a].a.push(b); N[b].a.push(a); if (cruce) CRUCES.add(par(a, b)); };
VIAS.v.forEach((_, i) => VIAS.h.forEach((__, j) => { for (let k = 0; k < 4; k++) une(id(i, j, k), id(i, j, (k + 1) % 4), true); if (i + 1 < VIAS.v.length) { une(id(i, j, 1), id(i + 1, j, 0)); une(id(i, j, 2), id(i + 1, j, 3)); } if (j + 1 < VIAS.h.length) { une(id(i, j, 3), id(i, j + 1, 0)); une(id(i, j, 2), id(i, j + 1, 1)); } }));
// el oeste: la glorieta con sus cuatro brazos, la calle de los chalés y el parque
{ const P = (x: number, z: number) => N.push({ x, z, a: [] }) - 1, tira = (...L: number[]) => { for (let i = 1; i < L.length; i++) une(L[i - 1], L[i]); }, paso = (a: number, b: number) => une(a, b, true); N[id(0, 1, 0)].z = -17.45; N[id(0, 1, 3)].z = -2.5;
  const En = P(-133.4, -17.45), Es = P(-133.4, -2.5), Ne = P(-146.8, -28.6), Nw = P(-157.2, -28.6), Wn = P(-170.6, -15.2), Ws = P(-170.6, -4.8), Se = P(-146.8, 8.6), Sw = P(-157.2, 8.6), a = P(-146.65, -58.65), b = P(-157.35, -58.65), c = P(-157.35, -69.35), d = P(-146.65, -69.35), e = P(-146.65, 44.65), f = P(-157.35, 44.65), g = P(-157.35, 55.35), h = P(-146.65, 55.35), T = P(-127.5, -58.65);
  tira(id(0, 1, 0), En, Ne, a, T, id(0, 0, 3)); tira(id(0, 1, 3), Es, Se, e, id(0, 2, 0)); tira(Nw, Wn); tira(Ws, Sw, f, g, h, id(0, 2, 3)); tira(Nw, b, c, d, id(0, 0, 0)); for (const [p, q] of [[En, Es], [Ne, Nw], [Wn, Ws], [Sw, Se], [a, b], [e, f]]) paso(p, q);
  const O = Array.from({ length: 8 }, (_, i) => P(-127.5 + Math.cos((i * Math.PI) / 4) * 6.9, -38 + Math.sin((i * Math.PI) / 4) * 6.9)); tira(...O, O[0]); const s1 = P(-136.6, -26), s2 = P(-133.4, -32.4), n1 = P(-127.5, -52); tira(Ne, s1, s2, O[3]); tira(T, n1, O[6]); }
export const NODOS = N;
/** ¿Hay que cruzar la calzada para ir de uno a otro? */
export const cruza = (a: number, b: number) => CRUCES.has(par(a, b));
/** El tramo de acera más cercano a un sitio, y por dónde se entra en él. */
function cerca(p: P2) { let best = { d: 1e9, a: 0, b: 0, x: 0, z: 0 }; for (let i = 0; i < N.length; i++) for (const j of N[i].a) if (j > i && !cruza(i, j)) { const A = N[i], B = N[j], dx = B.x - A.x, dz = B.z - A.z, u = Math.max(0, Math.min(1, ((p.x - A.x) * dx + (p.z - A.z) * dz) / (dx * dx + dz * dz))), x = A.x + dx * u, z = A.z + dz * u, d = Math.hypot(p.x - x, p.z - z); if (d < best.d) best = { d, a: i, b: j, x, z }; } return best; }
/** Un camino por la acera entre dos puntos cualesquiera. */
export function camino(a: P2, b: P2): P2[] {
  if (Math.hypot(a.x - b.x, a.z - b.z) < 9) return [b]; const A = cerca(a), B = cerca(b); if (A.a === B.a && A.b === B.b) return [{ x: A.x, z: A.z }, { x: B.x, z: B.z }, b]; const D = new Array<number>(N.length).fill(1e9), P = new Array<number>(N.length).fill(-1), Q = new Set<number>(); for (const k of [A.a, A.b]) { D[k] = Math.hypot(N[k].x - A.x, N[k].z - A.z); Q.add(k); }
  while (Q.size) { let u = -1; for (const q of Q) if (u < 0 || D[q] < D[u]) u = q; Q.delete(u); for (const v of N[u].a) { const d = D[u] + Math.hypot(N[u].x - N[v].x, N[u].z - N[v].z); if (d < D[v]) { D[v] = d; P[v] = u; Q.add(v); } } }
  let e = D[B.a] + Math.hypot(N[B.a].x - B.x, N[B.a].z - B.z) < D[B.b] + Math.hypot(N[B.b].x - B.x, N[B.b].z - B.z) ? B.a : B.b; const out: P2[] = []; while (e >= 0) { out.unshift({ x: N[e].x, z: N[e].z }); e = P[e]; } return [{ x: A.x, z: A.z }, ...out, { x: B.x, z: B.z }, b];
}
