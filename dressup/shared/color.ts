/** Color en OKLCH: armonías perceptuales, nombres en español y extracción. */
export interface LCH { l: number; c: number; h: number }
const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', '').padEnd(6, '0').slice(0, 6), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
export const rgbToHex = (r: number, g: number, b: number) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase()
export function rgbToLab(r0: number, g0: number, b0: number): [number, number, number] {
  const r = lin(r0 / 255), g = lin(g0 / 255), b = lin(b0 / 255)
  const L = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const M = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const S = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * L + 0.793617785 * M - 0.0040720468 * S, 1.9779984951 * L - 2.428592205 * M + 0.4505937099 * S, 0.0259040371 * L + 0.7827717662 * M - 0.808675766 * S]
}
export const hexToLab = (hex: string) => rgbToLab(...hexToRgb(hex))
export function hexToLch(hex: string): LCH {
  const [l, a, b] = hexToLab(hex)
  return { l, c: Math.hypot(a, b), h: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 }
}
export const colorDistance = (a: string, b: string) => { const x = hexToLab(a), y = hexToLab(b); return Math.hypot(x[0] - y[0], (x[1] - y[1]) * 2, (x[2] - y[2]) * 2) }

export const PALETTE: { name: string; hex: string; plural?: string }[] = [
  { name: 'Negro', hex: '#1A1A1A' }, { name: 'Antracita', hex: '#3C3E40' }, { name: 'Gris', hex: '#8C8C8A' }, { name: 'Gris claro', hex: '#C9C8C4' },
  { name: 'Blanco', hex: '#F6F5F1' }, { name: 'Crudo', hex: '#E9E1D0' }, { name: 'Arena', hex: '#CDBB9C' }, { name: 'Camel', hex: '#B5854F' },
  { name: 'Marrón', hex: '#5E4131' }, { name: 'Chocolate', hex: '#3B2A22' }, { name: 'Azul marino', hex: '#1F2A44' }, { name: 'Azul', hex: '#35609C' }, { name: 'Azul denim', hex: '#4E6A8A' },
  { name: 'Celeste', hex: '#A9C4DC' }, { name: 'Verde oliva', hex: '#5A5F3A' }, { name: 'Verde', hex: '#3E6B4A' }, { name: 'Salvia', hex: '#A3AD92' },
  { name: 'Burdeos', hex: '#5C1F2B' }, { name: 'Rojo', hex: '#B3262B' }, { name: 'Terracota', hex: '#B0603F' }, { name: 'Rosa', hex: '#DDA9AE' },
  { name: 'Mostaza', hex: '#C2952F' }, { name: 'Amarillo', hex: '#E9D25A' }, { name: 'Lila', hex: '#A596C4' }, { name: 'Lima', hex: '#B9CC5A' },
]
export function colorName(hex: string): string {
  let best = PALETTE[0]!, d = 9
  for (const p of PALETTE) { const x = colorDistance(hex, p.hex); if (x < d) { d = x; best = p } }
  return best.name
}
export const isNeutral = (hex: string) => { const { c, l } = hexToLch(hex); return c < 0.045 || (c < 0.075 && l > 0.72) || l < 0.3 && c < 0.06 }
const hueGap = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d }

export interface Harmony { value: number; kind: 'monocroma' | 'neutra' | 'acento' | 'analoga' | 'complementaria' | 'tensa'; note: string }
/** Evalúa la paleta de un conjunto. */
export function harmony(hexes: string[]): Harmony {
  const cols = hexes.map((h) => ({ hex: h, ...hexToLch(h), n: isNeutral(h) }))
  const chroma = cols.filter((c) => !c.n)
  const ls = cols.map((c) => c.l); const contrast = Math.max(...ls) - Math.min(...ls)
  const contrastBonus = contrast > 0.18 && contrast < 0.72 ? 0.08 : contrast >= 0.72 ? 0.03 : -0.04
  // distinta temperatura de negro: marino con negro muy cercanos en luz
  const murky = cols.some((a, i) => cols.some((b, j) => j > i && a.l < 0.36 && b.l < 0.36 && Math.abs(a.c - b.c) > 0.03))
  const pen = murky ? 0.07 : 0
  const names = (c: typeof cols) => [...new Set(c.map((x) => colorName(x.hex).toLowerCase()))]
  if (!chroma.length) {
    if (contrast < 0.16) return { value: 0.84 - pen, kind: 'monocroma', note: `Todo en ${names(cols).slice(0, 2).join(' y ')}: una columna de color que estiliza` }
    return { value: 0.84 + contrastBonus - pen, kind: 'neutra', note: `Paleta neutra de ${names(cols).slice(0, 3).join(', ')}; el contraste de luz hace el trabajo` }
  }
  let max = 0
  for (const a of chroma) for (const b of chroma) max = Math.max(max, hueGap(a.h, b.h))
  if (chroma.length === 1 || max < 14) {
    const c = names(chroma)[0]!
    return { value: 0.9 + contrastBonus - pen, kind: 'acento', note: `El ${c} manda y los neutros lo sostienen` }
  }
  if (max < 55) return { value: 0.82 + contrastBonus - pen, kind: 'analoga', note: `${cap(names(chroma).slice(0, 2).join(' y '))} son vecinos en el círculo cromático y se funden bien` }
  const totalC = chroma.reduce((s, c) => s + c.c, 0) / chroma.length
  if (max > 140 && chroma.length <= 2 && totalC < 0.11) return { value: 0.78 + contrastBonus - pen, kind: 'complementaria', note: `${cap(names(chroma).slice(0, 2).join(' y '))} se oponen, pero apagados: contraste con intención` }
  return { value: Math.max(0.3, 0.66 - totalC * 1.4 - (chroma.length - 2) * 0.12) - pen, kind: 'tensa', note: `${cap(names(chroma).slice(0, 3).join(', '))} compiten entre sí: es la parte arriesgada del look` }
}
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
