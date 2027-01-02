import * as THREE from 'three/webgpu';

/** Una caja con los cantos matados: un bisel por arista con las normales repartidas, que a la vista es un canto redondo. Veinticuatro vértices en vez de trescientos. */
export function biselada(w: number, h: number, d: number, r: number) {
  const H = [w / 2, h / 2, d / 2], P = new Float32Array(72), N = new Float32Array(72), S = (e: number) => [e & 1 ? 1 : -1, e & 2 ? 1 : -1, e & 4 ? 1 : -1], V = (e: number, a: number) => e * 3 + a;
  for (let e = 0; e < 8; e++) { const s = S(e); for (let a = 0; a < 3; a++) { const o = V(e, a) * 3; for (let k = 0; k < 3; k++) P[o + k] = s[k] * (k === a ? H[k] : H[k] - r); N[o + a] = s[a]; } }
  const I: number[] = [], tri = (a: number, b: number, c: number) => { const q = (i: number, k: number) => P[i * 3 + k], ux = q(b, 0) - q(a, 0), uy = q(b, 1) - q(a, 1), uz = q(b, 2) - q(a, 2), vx = q(c, 0) - q(a, 0), vy = q(c, 1) - q(a, 1), vz = q(c, 2) - q(a, 2); (uy * vz - uz * vy) * q(a, 0) + (uz * vx - ux * vz) * q(a, 1) + (ux * vy - uy * vx) * q(a, 2) >= 0 ? I.push(a, b, c) : I.push(a, c, b); }, cuatro = (a: number, b: number, c: number, e: number) => { tri(a, b, c); tri(b, e, c); };
  for (let a = 0; a < 3; a++) { const b = 1 << ((a + 1) % 3), c = 1 << ((a + 2) % 3); for (const s of [0, 1 << a]) cuatro(V(s, a), V(s | b, a), V(s | c, a), V(s | b | c, a)); /* las cuatro aristas que corren a lo largo del eje a */ const u = (a + 1) % 3, v = (a + 2) % 3; for (const s of [0, b, c, b | c]) cuatro(V(s, u), V(s | (1 << a), u), V(s, v), V(s | (1 << a), v)); }
  for (let e = 0; e < 8; e++) tri(V(e, 0), V(e, 1), V(e, 2));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(48), 2)); g.setIndex(I); return g;
}

/** Junta los vértices repetidos de una forma que venía sin índice. */
export function suelda(g: THREE.BufferGeometry) {
  if (g.index) return g; const p = g.attributes.position, n = g.attributes.normal, M = new Map<string, number>(), I = new Array<number>(p.count), Q: number[] = []; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1e5)).join() + '|' + [n.getX(i), n.getY(i), n.getZ(i)].map((v) => Math.round(v * 200)).join(); let j = M.get(k); if (j === undefined) { M.set(k, (j = Q.length)); Q.push(i); } I[i] = j; }
  const o = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) { const s = a.itemSize, A = new Float32Array(Q.length * s); for (let i = 0; i < Q.length; i++) for (let c = 0; c < s; c++) A[i * s + c] = a.getComponent(Q[i], c); o.setAttribute(k, new THREE.BufferAttribute(A, s)); } o.setIndex(I); return o;
}

/** Funde muchas piezas en una malla pequeña en memoria: con índice, y el color, el acabado y las normales en dos bytes. El acabado va dividido entre cuatro para que quepan las telas y las vetas (ver `pulidoNodo`). */
export function junta(L: THREE.BufferGeometry[]) {
  let n = 0, m = 0; for (const g of L) { n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count; }
  const H = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 65535), K = (v: number) => Math.round((Math.min(4, Math.max(-4, v)) / 4) * 32767), uno = 65535, P = new Float32Array(n * 3), N = new Int16Array(n * 4), C = new Uint16Array(n * 4), A = new Int16Array(n * 2), I = n > 65535 ? new Uint32Array(m) : new Uint16Array(m); let v = 0, q = 0;
  for (const g of L) {
    const a = g.attributes, k = a.position.count, no = a.normal, co = a.color, pu = a.pulido; P.set(a.position.array as Float32Array, v * 3); let r0 = NaN, g0 = NaN, b0 = NaN, h0 = 0, h1 = 0, h2 = 0;
    for (let i = 0; i < k; i++) { const o = (v + i) * 4; N[o] = Math.round(no.getX(i) * 32767); N[o + 1] = Math.round(no.getY(i) * 32767); N[o + 2] = Math.round(no.getZ(i) * 32767); const r = co.getX(i), e = co.getY(i), b = co.getZ(i); if (r !== r0 || e !== g0 || b !== b0) { r0 = r; g0 = e; b0 = b; h0 = H(r); h1 = H(e); h2 = H(b); } C[o] = h0; C[o + 1] = h1; C[o + 2] = h2; C[o + 3] = uno; A[(v + i) * 2] = K(pu.getX(i)); A[(v + i) * 2 + 1] = K(pu.getY(i)); }
    if (g.index) for (let i = 0; i < g.index.count; i++) I[q++] = v + g.index.getX(i); else for (let i = 0; i < k; i++) I[q++] = v + i; v += k;
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); o.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); o.setAttribute('pulido', new THREE.BufferAttribute(A, 2, true)); o.setIndex(new THREE.BufferAttribute(I, 1)); return o;
}
