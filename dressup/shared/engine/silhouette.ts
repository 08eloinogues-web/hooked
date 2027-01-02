import refs from '../silhouettes.json'
import { hexToLch } from '../color'
import type { CategoryId } from '../types'
/** Sugiere el tipo de prenda por su contorno. Es una propuesta para confirmar: nunca se guarda sin que la persona la vea. */
const N = 24; type Group = 'corta' | 'larga' | 'abrigo' | 'piernas' | 'corto' | 'falda' | 'vestido' | 'calzado' | 'botas' | 'bolso'
const OPTS: Record<Group, CategoryId[]> = { corta: ['camiseta', 'camisa'], larga: ['camisa', 'punto', 'sudadera', 'chaqueta'], abrigo: ['abrigo', 'chaqueta'], piernas: ['pantalon', 'vaquero'], corto: ['short', 'falda'], falda: ['falda', 'short'], vestido: ['vestido', 'abrigo'], calzado: ['zapatillas', 'zapatos'], botas: ['botas', 'zapatos'], bolso: ['bolso', 'accesorio'] }
const R = (refs as { g: Group; r: number; d: string }[]).map((x) => ({ g: x.g, r: Math.log(x.r), d: Float32Array.from(x.d, (c) => parseInt(c, 16) / 15) }))
/** Ocupación 24×24 dentro del contorno, a partir del canal alfa (0–255). */
export function describe(alpha: ArrayLike<number>, w: number, h: number): { d: Float32Array; r: number } | null {
  let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (alpha[y * w + x]! > 100) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
  const W = x1 - x0 + 1, H = y1 - y0 + 1; if (W < 12 || H < 12) return null; const d = new Float32Array(N * N), n = new Float32Array(N * N)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = Math.min(N - 1, Math.floor((y * N) / H)) * N + Math.min(N - 1, Math.floor((x * N) / W)); d[k]! += alpha[(y + y0) * w + x + x0]! / 255; n[k]! += 1 } for (let i = 0; i < d.length; i++) d[i]! /= Math.max(1, n[i]!); return { d, r: Math.log(W / H) }
}
const sim = (a: Float32Array, b: Float32Array, flip: boolean) => { let i = 0, u = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const p = a[y * N + x]!, q = b[y * N + (flip ? N - 1 - x : x)]!; i += Math.min(p, q); u += Math.max(p, q) } return i / u }
export function suggestType(alpha: ArrayLike<number>, w: number, h: number, color?: string): { options: CategoryId[]; confidence: number } | null {
  const q = describe(alpha, w, h); if (!q) return null; const best = new Map<Group, number>(); for (const r of R) { const s = Math.max(sim(q.d, r.d, false), sim(q.d, r.d, true)) * Math.exp(-((q.r - r.r) ** 2) / 0.18); if (s > (best.get(r.g) ?? 0)) best.set(r.g, s) }
  const s = [...best].sort((a, b) => b[1] - a[1]); const [g, v] = s[0]!; if (v < 0.62) return null; let o = [...OPTS[g]]
  if (g === 'piernas' && color) { const { h: hue, c, l } = hexToLch(color); if (hue > 225 && hue < 280 && c > 0.03 && l > 0.25 && l < 0.8) o = ['vaquero', 'pantalon'] } const second = s[1]; if (second && second[1] > v - 0.06) o.push(...OPTS[second[0]].filter((x) => !o.includes(x)).slice(0, 2)); return { options: o.slice(0, 5), confidence: v }
}
