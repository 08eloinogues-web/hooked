import { CAT, slotOf } from '../taxonomy'
import type { CategoryId } from '../types'
/**
 * Motor de volumen «silueta-1». Reconstruye una prenda a partir de su contorno recortado:
 *  1. Resuelve Δh = −2 dentro de la silueta; √h da la sección circular de cada parte (manga, pernera, torso).
 *  2. Aplana las partes anchas según el tipo de prenda y, si hay foto lateral, ajusta el fondo fila a fila con ella.
 *  3. Deja abiertos cuello, puños, cintura y bajo, para que la prenda sea hueca.
 * La geometría es una ESTIMACIÓN. Cada vértice lleva su certeza y lo que ninguna foto enseña queda marcado.
 * Sin dependencias: corre igual en el móvil, en un worker o en el servidor.
 */
export const ENGINE = 'silueta-1'
export interface Alpha { a: ArrayLike<number>; w: number; h: number }
export interface Views { front: Alpha; back?: Alpha | null; side?: Alpha | null }
export interface Options { category: CategoryId; /** largo real en cm, si se conoce */ lengthCm?: number | null; /** corrección de volumen hecha por la persona */ depth?: number }
export interface Sheet { position: Float32Array; normal: Float32Array; uv: Float32Array; /** 0 desconocido · 1 visto de frente */ certainty: Float32Array; index: Uint32Array }
export interface Report { engine: string; /** porcentajes de superficie */ seen: number; grazing: number; unknown: number; views: ('frente' | 'espalda' | 'lado')[]; lengthCm: number; widthCm: number; depthCm: number; measured: boolean; openings: number; next: 'espalda' | 'lado' | null; traits: { label: string; value: string }[]; triangles: number }
export interface GarmentMesh { front: Sheet; back: Sheet; report: Report }

interface Plan { /** fondo del torso respecto a su ancho */ flat: number; open: ('bajo' | 'cintura' | 'cuello' | 'punos')[]; len: number }
const plan = (c: CategoryId): Plan | null => {
  const s = slotOf(c); if (c === 'reloj' || c === 'accesorio') return null
  if (s === 'bottom') return { flat: c === 'falda' ? 0.6 : 0.78, open: ['cintura', 'bajo'], len: c === 'short' ? 45 : c === 'falda' ? 65 : 104 }
  if (s === 'onepiece') return { flat: 0.55, open: ['cuello', 'bajo', 'punos'], len: 110 }
  if (s === 'shoes') return { flat: 0.8, open: [], len: c === 'botas' ? 26 : 13 }
  if (c === 'bolso') return { flat: 0.34, open: [], len: 34 }
  return { flat: s === 'outer' ? 0.6 : 0.5, open: ['cuello', 'bajo', 'punos'], len: c === 'abrigo' ? 105 : s === 'outer' ? 72 : 70 }
}
export const canModel = (c: CategoryId) => plan(c) !== null
export class VolumeError extends Error {}

const N = 150
interface Grid { m: Uint8Array; f: Float32Array; w: number; h: number; pad: number; bw: number; bh: number }
interface Box { x0: number; y0: number; W: number; H: number; w: number; h: number }
const boxOf = (v: Alpha): Box => { let x0 = v.w, y0 = v.h, x1 = -1, y1 = -1; for (let y = 0; y < v.h; y++) for (let x = 0; x < v.w; x++) if (v.a[y * v.w + x]! > 110) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y } return { x0, y0, W: x1 - x0 + 1, H: y1 - y0 + 1, w: v.w, h: v.h } }
/** Reduce la silueta a una rejilla, suaviza el borde y conserva las piezas grandes. */
function toGrid(v: Alpha): Grid {
  const { x0, y0, W, H } = boxOf(v); if (W < 24 || H < 24) throw new VolumeError('La prenda se ve demasiado pequeña. Haz la foto más cerca.')
  const k = N / Math.max(W, H), bw = Math.max(8, Math.round(W * k)), bh = Math.max(8, Math.round(H * k)), pad = Math.ceil(N * 0.3), w = bw + pad * 2, h = bh + pad * 2; const f = new Float32Array(w * h)
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const sx0 = Math.floor((x / bw) * W), sx1 = Math.max(sx0 + 1, Math.ceil(((x + 1) / bw) * W)), sy0 = Math.floor((y / bh) * H), sy1 = Math.max(sy0 + 1, Math.ceil(((y + 1) / bh) * H)); let s = 0, n = 0; for (let j = sy0; j < sy1; j++) for (let i = sx0; i < sx1; i++) { s += v.a[(j + y0) * v.w + i + x0]!; n++ } f[(y + pad) * w + x + pad] = s / n / 255 }
  const g = new Float32Array(f); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; g[i] = (f[i]! * 4 + (f[i - 1]! + f[i + 1]! + f[i - w]! + f[i + w]!) * 2 + f[i - w - 1]! + f[i - w + 1]! + f[i + w - 1]! + f[i + w + 1]!) / 16 }
  const m = Uint8Array.from(g, (x) => (x > 0.5 ? 1 : 0)); const lab = new Int32Array(w * h), size = [0]; const st: number[] = []
  for (let i = 0; i < m.length; i++) if (m[i] && !lab[i]) { const id = size.length; size.push(0); st.push(i); lab[i] = id; while (st.length) { const c = st.pop()!; size[id]!++; for (const n of [c - 1, c + 1, c - w, c + w]) if (m[n] && !lab[n]) { lab[n] = id; st.push(n) } } }
  const big = Math.max(...size); for (let i = 0; i < m.length; i++) if (m[i] && size[lab[i]!]! < big * 0.08) m[i] = 0
  // quita espolones de una celda, que romperían la malla
  for (let r = 0; r < 2; r++) for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (m[i] && m[i - 1]! + m[i + 1]! + m[i - w]! + m[i + w]! < 2) m[i] = 0 }
  return { m, f: g, w, h, pad, bw, bh }
}
const lastRow = (g: Grid, x: number) => { for (let y = g.h - 1; y >= 0; y--) if (g.m[y * g.w + x]) return y; return -1 }
const firstRow = (g: Grid, x: number) => { for (let y = 0; y < g.h; y++) if (g.m[y * g.w + x]) return y; return -1 }

/** Prolonga la silueta más allá de cada abertura, para que el volumen llegue entero hasta el borde de la tela. */
function openings(g: Grid, o: Plan['open']): { e: Uint8Array; n: number } {
  const { m, w, pad, bw, bh } = g, e = new Uint8Array(m), L = Math.floor(pad * 0.85); let n = 0
  const run = (cols: number[], dir: 1 | -1, row: (x: number) => number) => { for (const x of cols) { const y = row(x); if (y < 0) continue; for (let k = 1; k <= L; k++) { const j = (y + dir * k) * w + x; if (j > 0 && j < e.length) e[j] = 1 } } if (cols.length > 3) n++ }
  const xs = Array.from({ length: bw }, (_, i) => i + pad); const lo = xs.map((x) => lastRow(g, x)), up = xs.map((x) => firstRow(g, x)); const floor = pad + bh - 1
  const groups = (ok: (i: number) => boolean) => { const r: number[][] = []; let c: number[] = []; xs.forEach((x, i) => { if (ok(i)) c.push(x); else if (c.length) { r.push(c); c = [] } }); if (c.length) r.push(c); /* une tramos separados por un escalón */ const j: number[][] = []; for (const a of r) { const p = j[j.length - 1]; if (p && a[0]! - p[p.length - 1]! <= 7) { for (let x = p[p.length - 1]! + 1; x < a[0]!; x++) p.push(x); p.push(...a) } else j.push([...a]) } return j.filter((a) => a.length > 3) }
  const flatAt = (a: number[], i: number, t: number) => { const p = a[Math.max(0, i - 2)]!, q = a[Math.min(a.length - 1, i + 2)]!; return p > 0 && q > 0 && Math.abs(p - q) < t }
  if (o.includes('bajo')) for (const c of groups((i) => lo[i]! > floor - bh * 0.07 && flatAt(lo, i, 7))) run(c, 1, (x) => lastRow(g, x))
  if (o.includes('cintura')) for (const c of groups((i) => up[i]! >= 0 && up[i]! < pad + bh * 0.06 && flatAt(up, i, 7))) run(c, -1, (x) => firstRow(g, x))
  if (o.includes('cuello')) for (const c of groups((i) => Math.abs(i - bw / 2) < bw * 0.15 && up[i]! < pad + bh * 0.22 && flatAt(up, i, 9))) run(c, -1, (x) => firstRow(g, x))
  // puños: remate inferior de la manga, fuera del torso y por encima del bajo
  if (o.includes('punos')) for (const side of [0, 1]) { const c = groups((i) => (side ? i > bw * 0.8 : i < bw * 0.2) && lo[i]! > pad + bh * 0.12 && lo[i]! <= floor - bh * 0.07 && flatAt(lo, i, 8)); const best = c.sort((a, b) => b.length - a.length)[0]; if (best) run(best, 1, (x) => lastRow(g, x)) }
  return { e, n }
}
/** √ de la solución de Δh = −2 por sobrerrelajación. En una franja de semiancho a devuelve exactamente el semicírculo. */
function radius(m: Uint8Array, w: number, h: number): Float32Array {
  const u = new Float32Array(w * h), cells: number[] = []; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (m[y * w + x]) cells.push(y * w + x)
  const red = cells.filter((i) => (i % w + Math.floor(i / w)) % 2 === 0), black = cells.filter((i) => (i % w + Math.floor(i / w)) % 2 === 1); const om = 1.93
  for (let it = 0; it < 220; it++) for (const s of [red, black]) for (let k = 0; k < s.length; k++) { const i = s[k]!; u[i]! += om * ((u[i - 1]! + u[i + 1]! + u[i - w]! + u[i + w]! + 2) / 4 - u[i]!) }
  return u.map((v) => Math.sqrt(Math.max(0, v)))
}
/** Fondo de cada fila según la foto lateral, en celdas de la rejilla frontal. */
function profile(s: Alpha, bh: number): Float32Array | null {
  let y0 = s.h, y1 = -1; const a: number[] = []; for (let y = 0; y < s.h; y++) { let l = -1, r = -1; for (let x = 0; x < s.w; x++) if (s.a[y * s.w + x]! > 110) { if (l < 0) l = x; r = x } a.push(l < 0 ? 0 : r - l + 1); if (l >= 0) { y0 = Math.min(y0, y); y1 = y } }
  const H = y1 - y0 + 1; if (H < 24) return null; const k = bh / H; const raw = Float32Array.from({ length: bh }, (_, y) => a[y0 + Math.min(H - 1, Math.floor(y / k))]! * k); return raw.map((_, y) => { let t = 0, n = 0; for (let j = -4; j <= 4; j++) if (raw[y + j] !== undefined) { t += raw[y + j]!; n++ } return t / n })
}

export function reconstruct(v: Views, o: Options): GarmentMesh {
  const p = plan(o.category); if (!p) throw new VolumeError(`Todavía no reconstruimos ${CAT[o.category].plural.toLowerCase()} en 3D.`)
  const g = toGrid(v.front), { m, w, h, pad, bw, bh } = g; const op = openings(g, p.open); const r = radius(op.e, w, h)
  let A = 0; for (let i = 0; i < m.length; i++) if (m[i]) A = Math.max(A, r[i]!); const rho = 0.92, t = Math.min(0.9, p.flat); const L = 1 / Math.sqrt(1 / (t * A) ** 2 - 1 / (rho * A) ** 2)
  const z = new Float32Array(m.length); for (let i = 0; i < m.length; i++) if (m[i]) z[i] = (rho * r[i]!) / Math.sqrt(1 + ((rho * r[i]!) / L) ** 2)
  const side = v.side ? profile(v.side, bh) : null
  if (side) { const k = Float32Array.from({ length: bh }, (_, y) => { let mx = 0; for (let x = 0; x < w; x++) mx = Math.max(mx, z[(y + pad) * w + x]!); return mx > 1 && side[y]! > 1 ? Math.max(0.35, Math.min(2.4, side[y]! / 2 / mx)) : 1 }); for (let y = 0; y < bh; y++) { let s = 0, n = 0; for (let j = -5; j <= 5; j++) if (k[y + j] !== undefined) { s += k[y + j]!; n++ } for (let x = 0; x < w; x++) z[(y + pad) * w + x]! *= s / n } }
  const user = Math.max(0.4, Math.min(1.8, o.depth ?? 1)); for (let i = 0; i < z.length; i++) z[i]! *= user

  // — vértices: el borde se ajusta a la línea real del contorno
  const id = new Int32Array(m.length).fill(-1), at: number[] = []; for (let i = 0; i < m.length; i++) if (m[i]) { const e = m[i - 1]! && m[i + 1]! && m[i - w]! && m[i + w]!; if (e || (m[i - 1]! || m[i + 1]!) && (m[i - w]! || m[i + w]!)) { id[i] = at.length; at.push(i) } }
  const n = at.length; const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), rim = new Uint8Array(n), gap = new Uint8Array(n)
  at.forEach((i, k) => { X[k] = i % w; Y[k] = Math.floor(i / w); const edge = !(m[i - 1] && m[i + 1] && m[i - w] && m[i + w] && m[i - w - 1] && m[i - w + 1] && m[i + w - 1] && m[i + w + 1]); rim[k] = edge ? 1 : 0; /* en la esquina las dos caras se encuentran: no es abertura */ const seam = [-1, 1].some((d) => !m[i + d] && !op.e[i + d]); gap[k] = edge && !seam && [-1, 1, -w, w, -w - 1, -w + 1, w - 1, w + 1].some((d) => !m[i + d] && op.e[i + d]) ? 1 : 0; Z[k] = edge && !gap[k] ? 0 : z[i]!
    if (edge) { const gx = (g.f[i + 1]! - g.f[i - 1]!) / 2, gy = (g.f[i + w]! - g.f[i - w]!) / 2, q = gx * gx + gy * gy; if (q > 1e-4) { const l = Math.sqrt(q), s = Math.max(-0.6, Math.min(0.6, (g.f[i]! - 0.5) / l)) / l; X[k]! -= gx * s; Y[k]! -= gy * s } } })
  // suaviza el escalonado de la rejilla: el contorno a lo largo de sí mismo y el volumen en la banda cercana al borde
  const near8 = [-1, 1, -w, w, -w - 1, -w + 1, w - 1, w + 1]; const ring = at.map((i, k) => (rim[k] ? near8.map((d) => id[i + d]!).filter((j) => j >= 0 && rim[j]) : [])); const four = at.map((i) => [i - 1, i + 1, i - w, i + w].map((j) => id[j]!).filter((j) => j >= 0))
  const band = new Uint8Array(n); at.forEach((_, k) => { if (rim[k]) band[k] = 1 }); for (let q = 1; q < 9; q++) at.forEach((_, k) => { if (!band[k] && four[k]!.some((j) => band[j] === q)) band[k] = q + 1 })
  // asas y tirantes: solo tienen borde, así que se les da un grosor mínimo
  const thin = Uint8Array.from(at, (_, k) => (rim[k] && !gap[k] && !near8.some((d) => { const j = id[at[k]! + d]!; return j >= 0 && !rim[j] }) ? 1 : 0)); for (let k = 0; k < n; k++) if (thin[k]) Z[k] = 0.7
  for (let it = 0; it < 16; it++) { const x = X.slice(), y = Y.slice(), zz = Z.slice(); for (let k = 0; k < n; k++) { if (rim[k] && ring[k]!.length >= 2 && it < 14 && !thin[k] && ring[k]!.every((j) => gap[j] === gap[k])) { const am = it % 2 ? -0.52 : 0.5; let sx = 0, sy = 0; for (const j of ring[k]!) { sx += x[j]!; sy += y[j]! } const c = ring[k]!.length; X[k] = x[k]! + (sx / c - x[k]!) * am; Y[k] = y[k]! + (sy / c - y[k]!) * am } else if (band[k]! > 1 && four[k]!.length === 4) { let sz = 0; for (const j of four[k]!) sz += zz[j]!; Z[k] = zz[k]! * 0.4 + (sz / 4) * 0.6 } if (gap[k]) { let sz = 0, c = 0; for (const j of four[k]!) if (!rim[j]) { sz += zz[j]!; c++ } if (c) Z[k] = sz / c } } }
  const tri: number[] = []; for (const i of at) { const a = id[i]!, b = id[i + 1]!, c = id[i + w]!, d = id[i + w + 1]!; if (b >= 0 && c >= 0 && d >= 0) tri.push(a, c, b, b, c, d); else if (b >= 0 && c >= 0) tri.push(a, c, b); else if (b >= 0 && d >= 0) tri.push(a, d, b); else if (c >= 0 && d >= 0) tri.push(a, c, d); if (a >= 0 && b < 0 && d >= 0 && c < 0) { /* unión diagonal: se deja abierta */ } }
  for (const i of at) { const b = id[i + 1]!, c = id[i + w]!, d = id[i + w + 1]!; if (id[i]! < 0 && b >= 0 && c >= 0 && d >= 0) tri.push(b, c, d) }
  const cm = (o.lengthCm && o.lengthCm > 3 ? o.lengthCm : p.len) / bh / 100; const cx = pad + (bw - 1) / 2, cy = pad + (bh - 1) / 2
  const normals = (s: 1 | -1) => { const q = new Float32Array(n * 3); for (let k = 0; k < tri.length; k += 3) { const [a, b, c] = [tri[k]!, tri[k + 1]!, tri[k + 2]!]; const ux = X[b]! - X[a]!, uy = -(Y[b]! - Y[a]!), uz = s * (Z[b]! - Z[a]!), vx = X[c]! - X[a]!, vy = -(Y[c]! - Y[a]!), vz = s * (Z[c]! - Z[a]!); const nx = (uy * vz - uz * vy) * s, ny = (uz * vx - ux * vz) * s, nz = (ux * vy - uy * vx) * s; for (const j of [a, b, c]) { q[j * 3]! += nx; q[j * 3 + 1]! += ny; q[j * 3 + 2]! += nz } } return q }
  const nf = normals(1), nb = normals(-1); for (let k = 0; k < n; k++) if (rim[k] && !gap[k] && !thin[k]) for (let j = 0; j < 3; j++) { const s = nf[k * 3 + j]! + nb[k * 3 + j]!; nf[k * 3 + j] = s; nb[k * 3 + j] = s }
  for (const q of [nf, nb]) for (let k = 0; k < n; k++) { const l = Math.hypot(q[k * 3]!, q[k * 3 + 1]!, q[k * 3 + 2]!) || 1; q[k * 3]! /= l; q[k * 3 + 1]! /= l; q[k * 3 + 2]! /= l }
  for (const q of [nf, nb]) for (let it = 0; it < 3; it++) { const o = q.slice(); for (let k = 0; k < n; k++) { if (band[k]! === 0 && it) continue; const v = [0, 1, 2].map((j) => four[k]!.reduce((a, f) => a + o[f * 3 + j]!, o[k * 3 + j]! * 2)); const l = Math.hypot(v[0]!, v[1]!, v[2]!) || 1; for (let j = 0; j < 3; j++) q[k * 3 + j] = v[j]! / l } }
  const sheet = (s: 1 | -1, q: Float32Array, known: boolean, b: Box): Sheet => {
    const position = new Float32Array(n * 3), uv = new Float32Array(n * 2), certainty = new Float32Array(n); for (let k = 0; k < n; k++) { position[k * 3] = (X[k]! - cx) * cm; position[k * 3 + 1] = -(Y[k]! - cy) * cm; position[k * 3 + 2] = s * Z[k]! * cm; const u = (X[k]! - pad + 0.5) / bw; uv[k * 2] = (b.x0 + (s > 0 ? u : 1 - u) * b.W) / b.w; uv[k * 2 + 1] = 1 - (b.y0 + ((Y[k]! - pad + 0.5) / bh) * b.H) / b.h; certainty[k] = known ? Math.max(0, Math.min(1, Math.abs(q[k * 3 + 2]!))) : 0 }
    const index = Uint32Array.from(tri); if (s < 0) for (let k = 0; k < index.length; k += 3) { const a = index[k + 1]!; index[k + 1] = index[k + 2]!; index[k + 2] = a } return { position, normal: q, uv, certainty, index }
  }
  const front = sheet(1, nf, true, boxOf(v.front)), back = sheet(-1, nb, !!v.back, boxOf(v.back ?? v.front))
  const area = (s: Sheet) => { const c = [0, 0, 0]; for (let k = 0; k < s.index.length; k += 3) { const [a, b, d] = [s.index[k]! * 3, s.index[k + 1]! * 3, s.index[k + 2]! * 3]; const P = s.position; const ux = P[b]! - P[a]!, uy = P[b + 1]! - P[a + 1]!, uz = P[b + 2]! - P[a + 2]!, vx = P[d]! - P[a]!, vy = P[d + 1]! - P[a + 1]!, vz = P[d + 2]! - P[a + 2]!; const S = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; const q = (s.certainty[a / 3]! + s.certainty[b / 3]! + s.certainty[d / 3]!) / 3; c[q > 0.5 ? 0 : q > 0 ? 1 : 2]! += S } return c }
  const af = area(front), ab = area(back), tot = [...af, ...ab].reduce((a, b) => a + b, 0) || 1; const pc = (i: number) => Math.round(((af[i]! + ab[i]!) / tot) * 100); const seen = pc(0), unknown = pc(2); let mz = 0; for (const q of Z) mz = Math.max(mz, q)
  return { front, back, report: { engine: ENGINE, seen, unknown, grazing: 100 - seen - unknown, views: ['frente', ...(v.back ? (['espalda'] as const) : []), ...(side ? (['lado'] as const) : [])], lengthCm: Math.round(bh * cm * 100), widthCm: Math.round(bw * cm * 100), depthCm: Math.round(mz * 2 * cm * 100), measured: !!o.lengthCm, openings: op.n, next: !v.back ? 'espalda' : !v.side ? 'lado' : null, traits: traits(g, o.category), triangles: (front.index.length + back.index.length) / 3 } }
}
/** Rasgos que sí se pueden medir en el contorno. Nada de lo que aquí aparece es una suposición de estilo. */
function traits(g: Grid, c: CategoryId): Report['traits'] {
  const { m, w, pad, bw, bh } = g, out: Report['traits'] = []; const width = (fy: number) => { const y = pad + Math.round(fy * (bh - 1)); let l = -1, r = -1; for (let x = 0; x < w; x++) if (m[y * w + x]) { if (l < 0) l = x; r = x } return l < 0 ? 0 : r - l + 1 }
  const core = (fy: number) => { const y = pad + Math.round(fy * (bh - 1)), mid = pad + Math.round(bw / 2); let l = mid, r = mid; while (m[y * w + l - 1]) l--; while (m[y * w + r + 1]) r++; return m[y * w + mid] ? r - l + 1 : 0 }; const s = slotOf(c); const pct = (a: number) => `${Math.round(a * 100)} %`
  if (['top', 'mid', 'outer', 'onepiece'].includes(s)) {
    const tip = [0.06, 0.94].map((q) => { const y = lastRow(g, pad + Math.round(q * (bw - 1))); return (y - pad) / bh }); const t = Math.max(...tip), hem = core(0.96); if (bw > hem * 1.18) out.push({ label: 'Mangas', value: t > 0.68 ? 'largas' : t > 0.58 ? 'tres cuartos' : 'cortas' }); else out.push({ label: 'Mangas', value: 'sin mangas o pegadas al cuerpo' })
    const top = (q: number) => firstRow(g, pad + Math.round(q * (bw - 1))); const sh = Math.min(...[0.3, 0.35, 0.4, 0.6, 0.65, 0.7].map(top).filter((y) => y >= 0)), drop = (top(0.5) - sh) / bh; out.push({ label: 'Cuello', value: drop > 0.12 ? 'abierto' : drop > 0.03 ? 'a la base' : 'alto o con solapa' })
    const a = core(0.45); if (a && hem) out.push({ label: 'Línea', value: hem / a > 1.12 ? 'se abre hacia el bajo' : hem / a < 0.9 ? 'se estrecha hacia el bajo' : 'recta' })
  }
  if (s === 'bottom' && c !== 'falda') { let y = Math.round(bh * 0.15); const mid = pad + Math.round(bw / 2); while (y < bh && m[(y + pad) * w + mid]) y++; if (y < bh) out.push({ label: 'Tiro', value: `${pct(y / bh)} del largo` }); const th = width(0.5) / 2, an = width(0.97) / 2; out.push({ label: 'Pernera', value: an / th > 0.95 ? 'recta o ancha' : an / th > 0.72 ? 'ligeramente cónica' : 'estrecha abajo' }) }
  let d = 0, k = 0; for (let y = pad; y < pad + bh; y++) for (let x = 0; x < bw; x++) { const a = m[y * w + pad + x]!, b = m[y * w + pad + bw - 1 - x]!; if (a || b) { k++; if (a !== b) d++ } } out.push({ label: 'Simetría', value: pct(1 - d / Math.max(1, k)) }); return out
}
