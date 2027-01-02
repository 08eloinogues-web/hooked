import * as THREE from 'three/webgpu';
import type { Modelo } from './Vehiculo';

/** Dónde corta la puerta delantera en cada carrocería: pilar central, bajo, delante, cintura, arranque del techo y canto superior. */
const CORTE: Record<string, { B: number; z0: number; cinta: number; techo: number; alto: number }> = {
  turismo: { B: -0.05, z0: 0.29, cinta: 0.9, techo: 0.3, alto: 1.3 }, berlina: { B: 0.02, z0: 0.29, cinta: 0.9, techo: 0.22, alto: 1.28 }, taller: { B: -0.05, z0: 0.3, cinta: 0.92, techo: 0.16, alto: 1.3 },
  deportivo: { B: -0.28, z0: 0.24, cinta: 0.78, techo: 0.12, alto: 1.12 }, suv: { B: -0.02, z0: 0.39, cinta: 1.09, techo: 0.44, alto: 1.58 },
  gran: { B: -0.3, z0: 0.26, cinta: 0.86, techo: 0.1, alto: 1.2 },
  furgoneta: { B: 0.42, z0: 0.34, cinta: 1.19, techo: 1.02, alto: 1.98 }, camion: { B: 0.42, z0: 0.34, cinta: 1.19, techo: 1.02, alto: 1.98 },
};
export interface Marco { A: number; B: number; z0: number; cinta: number; alto: number; W: number; planos: [number, number, number][] }
export function marco(m: Modelo, xf: number, RW: number, W: number): Marco {
  const c = CORTE[m], A = xf - RW - 0.205; const nx = c.alto - c.cinta, ny = A - c.techo, l = Math.hypot(nx, ny);
  // semiplanos nx·x + ny·y <= d que encierran la hoja vista de lado
  return { A, B: c.B, z0: c.z0, cinta: c.cinta, alto: c.alto, W, planos: [[-1, 0, -c.B], [0, -1, -c.z0], [0, 1, c.alto], [1, 0, A], [nx / l, ny / l, (nx * A + ny * c.cinta) / l]] };
}
type Vert = number[];
/** Parte una malla en dos: lo que cae dentro de la puerta del conductor y el resto. Corta los triángulos por la junta. */
export function parte(g: THREE.BufferGeometry, M: Marco): [resto: THREE.BufferGeometry, hoja: THREE.BufferGeometry | null] {
  const names = Object.keys(g.attributes), tam = names.map((n) => g.attributes[n].itemSize), S = tam.reduce((a, b) => a + b, 0), ix = g.index!, resto: number[] = [], hoja: number[] = []; const ip = names.indexOf('position'), off = tam.slice(0, ip).reduce((a, b) => a + b, 0);
  const lee = (i: number): Vert => { const v: Vert = []; names.forEach((n, k) => { const a = g.attributes[n]; for (let c = 0; c < tam[k]; c++) v.push(a.getComponent(i, c)); }); return v; }, echa = (L: number[], P: Vert[]) => { for (let i = 1; i + 1 < P.length; i++) L.push(...P[0], ...P[i], ...P[i + 1]); };
  const lim = (y: number) => (y < M.cinta ? M.W * 0.8 : M.W * 0.8 - ((y - M.cinta) / (M.alto - M.cinta)) * (M.W * 0.8 - (M.W - 0.42)));
  for (let t = 0; t < ix.count; t += 3) {
    let P: Vert[] = [lee(ix.getX(t)), lee(ix.getX(t + 1)), lee(ix.getX(t + 2))]; const cy = (P[0][off + 1] + P[1][off + 1] + P[2][off + 1]) / 3, cz = (P[0][off + 2] + P[1][off + 2] + P[2][off + 2]) / 3; if (-cz < lim(cy)) { echa(resto, P); continue; }
    for (const [nx, ny, d] of M.planos) { if (P.length < 3) break; const q = P.map((v) => nx * v[off] + ny * v[off + 1] - d); if (q.every((e) => e <= 0)) continue; if (q.every((e) => e >= 0)) { echa(resto, P); P = []; break; } const D: Vert[] = [], F: Vert[] = []; for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length, a = P[i], b = P[j]; (q[i] <= 0 ? D : F).push(a); if (q[i] <= 0 !== q[j] <= 0) { const u = q[i] / (q[i] - q[j]), v = a.map((e, c) => e + (b[c] - e) * u); D.push(v); F.push(v); } } if (F.length > 2) echa(resto, F); P = D; }
    if (P.length > 2) echa(hoja, P);
  }
  const haz = (L: number[]) => { const n = L.length / S, o = new THREE.BufferGeometry(); let c = 0; names.forEach((k, a) => { const w = tam[a], A = new Float32Array(n * w); for (let i = 0; i < n; i++) for (let e = 0; e < w; e++) A[i * w + e] = L[i * S + c + e]; o.setAttribute(k, new THREE.BufferAttribute(A, w)); c += w; }); o.setIndex([...Array(n).keys()]); return o; };
  return [haz(resto), hoja.length ? haz(hoja) : null];
}
