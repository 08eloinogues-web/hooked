/** El hueco que dejan los locales dentro de su manzana: lo que había detrás de la fachada se aparta y cada puerta es un paso de verdad. */
import * as THREE from 'three/webgpu';
import type { WorldCollider } from '../physics/Physics';
/* eslint-disable @typescript-eslint/no-explicit-any */
type Caja = [number, number, number, number, number, number];

/** La caja de un cuerpo recto menos otra caja: lo que queda, en trozos. */
function menos(a: Caja, b: Caja): Caja[] {
  if (a[0] >= b[1] || a[1] <= b[0] || a[2] >= b[3] || a[3] <= b[2] || a[4] >= b[5] || a[5] <= b[4]) return [a]; const out: Caja[] = [], c = [...a] as Caja;
  for (let e = 0; e < 3; e++) { const i = e * 2; if (c[i] < b[i]) { const q = [...c] as Caja; q[i + 1] = b[i]; out.push(q); c[i] = b[i]; } if (c[i + 1] > b[i + 1]) { const q = [...c] as Caja; q[i] = b[i + 1]; out.push(q); c[i + 1] = b[i + 1]; } } return out;
}
/** La misma caja sin girar, si su giro es de cuartos de vuelta. */
function recta(c: WorldCollider): WorldCollider | null { const [a, b, d, w] = c.q; if (Math.abs(a) + Math.abs(d) > 1e-4) return null; const g = Math.abs(2 * Math.atan2(b, w)) % Math.PI; if (g < 1e-3 || Math.PI - g < 1e-3) return { ...c, q: [0, 0, 0, 1] } as WorldCollider; return Math.abs(g - Math.PI / 2) < 1e-3 ? ({ ...c, h: [c.h[2], c.h[1], c.h[0]], q: [0, 0, 0, 1] } as WorldCollider) : null; }
export function vacia(cols: WorldCollider[], huecos: Caja[]): WorldCollider[] {
  return cols.flatMap((c0) => { const c = recta(c0); if (!c) return [c0]; let L: Caja[] = [[c.p[0] - c.h[0], c.p[0] + c.h[0], c.p[1] - c.h[1], c.p[1] + c.h[1], c.p[2] - c.h[2], c.p[2] + c.h[2]]]; for (const b of huecos) L = L.flatMap((a) => menos(a, b)); if (L.length === 1 && Math.abs(L[0][1] - L[0][0] - 2 * c.h[0]) < 1e-6 && Math.abs(L[0][5] - L[0][4] - 2 * c.h[2]) < 1e-6) return [c0]; return L.map((a) => ({ ...c, p: [(a[0] + a[1]) / 2, (a[2] + a[3]) / 2, (a[4] + a[5]) / 2], h: [(a[1] - a[0]) / 2, (a[3] - a[2]) / 2, (a[5] - a[4]) / 2] }) as WorldCollider); });
}

/** Parte las mallas por una caja. Lo de dentro queda en mallas aparte, que se esconden cuando el local está a la vista; con `tira`, se quita del todo. */
export function parte(raiz: THREE.Object3D, b: Caja, tira = false): THREE.Mesh[] {
  const fuera: THREE.Mesh[] = [], L: THREE.Mesh[] = [], caja = new THREE.Box3(new THREE.Vector3(b[0], b[2], b[4]), new THREE.Vector3(b[1], b[3], b[5])), q = new THREE.Box3(), v = new THREE.Vector3(); raiz.updateMatrixWorld(true); raiz.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m as any).isInstancedMesh) L.push(m); });
  for (const m of L) {
    const g = m.geometry; g.computeBoundingBox(); q.copy(g.boundingBox!).applyMatrix4(m.matrixWorld); if (!q.intersectsBox(caja)) continue;
    const A = Object.keys(g.attributes), P = g.getAttribute('position'), ix = g.index, n = ix ? ix.count : P.count, tam = A.map((k) => g.getAttribute(k).itemSize), W = tam.reduce((a, c) => a + c, 0); type V = { p: THREE.Vector3; d: number[] };
    const lee = (i: number): V => { const d: number[] = []; for (let k = 0; k < A.length; k++) { const a = g.getAttribute(A[k]); for (let c = 0; c < tam[k]; c++) d.push(a.getComponent(i, c)); } return { p: v.fromBufferAttribute(P as THREE.BufferAttribute, i).applyMatrix4(m.matrixWorld).clone(), d }; }, mezcla = (a: V, c: V, t: number): V => ({ p: a.p.clone().lerp(c.p, t), d: a.d.map((x, i) => x + (c.d[i] - x) * t) });
    const sale: number[][] = [], entra: number[][] = [], echa = (T: number[][], poli: V[]) => { for (let i = 1; i < poli.length - 1; i++) T.push(poli[0].d, poli[i].d, poli[i + 1].d); }; let toca = false;
    for (let i = 0; i < n; i += 3) {
      let poli = [0, 1, 2].map((k) => lee(ix ? ix.getX(i + k) : i + k)); const e = (k: 'x' | 'y' | 'z', f: 'min' | 'max') => poli.reduce((a, c) => Math[f](a, c.p[k]), f === 'min' ? 1e9 : -1e9); if (e('x', 'min') >= b[1] || e('x', 'max') <= b[0] || e('y', 'min') >= b[3] || e('y', 'max') <= b[2] || e('z', 'min') >= b[5] || e('z', 'max') <= b[4]) { echa(sale, poli); continue; }
      const trozos: V[][] = []; for (let c = 0; c < 6 && poli.length; c++) { const k = (['x', 'y', 'z'] as const)[c >> 1], s = c & 1 ? 1 : -1, l = b[c], D = (w: V) => (w.p[k] - l) * s, den: V[] = [], fu: V[] = []; poli.forEach((w, j) => { const z = poli[(j + 1) % poli.length], a = D(w), d = D(z); (a <= 0 ? den : fu).push(w); if ((a < 0 && d > 0) || (a > 0 && d < 0)) { const x = mezcla(w, z, a / (a - d)); den.push(x); fu.push(x); } }); if (fu.length > 2) trozos.push(fu); poli = den.length > 2 ? den : []; }
      if (!poli.length) { for (const t of trozos) echa(sale, t); continue; } toca = true; for (const t of trozos) echa(sale, t); echa(entra, poli);
    }
    if (!toca) continue; const hace = (T: number[][]) => { const G = new THREE.BufferGeometry(); let o = 0; for (let k = 0; k < A.length; k++) { const a = new Float32Array(T.length * tam[k]); for (let i = 0; i < T.length; i++) for (let c = 0; c < tam[k]; c++) a[i * tam[k] + c] = T[i][o + c]; o += tam[k]; G.setAttribute(A[k], new THREE.BufferAttribute(a, tam[k])); } void W; return G; };
    if (!tira && entra.length) { const c = new THREE.Mesh(hace(entra), m.material); c.name = m.name + '_fondo'; c.castShadow = false; c.receiveShadow = m.receiveShadow; c.renderOrder = m.renderOrder; c.position.copy(m.position); c.quaternion.copy(m.quaternion); c.scale.copy(m.scale); c.matrixAutoUpdate = false; c.updateMatrix(); m.parent!.add(c); fuera.push(c); }
    if (sale.length) { m.geometry = hace(sale); m.geometry.computeBoundingSphere(); } else m.visible = false; g.dispose();
  } return fuera;
}
