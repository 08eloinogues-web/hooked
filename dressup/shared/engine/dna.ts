import { colorDistance, colorName } from '../color'
import { CAT, STYLE, STYLES } from '../taxonomy'
import type { CategoryId, Feedback, FeedbackKind, FitId, Garment, Profile, StyleId, Wearable } from '../types'

export interface Dna {
  styles: { id: StyleId; weight: number; pct: number }[]
  colors: { hex: string; name: string; weight: number }[]
  avoid: string[]
  fits: FitId[]
  categories: { id: CategoryId; weight: number }[]
  brands: { name: string; weight: number }[]
  /** 0..1: cuánta evidencia hay detrás del perfil */
  confidence: number
  signals: number
}
const WEIGHT: Record<FeedbackKind, number> = { like: 1, save: 1.6, wear: 1.8, buy: 2.4, view: 0.1, dislike: -1.1, reject: -0.9 }
const HALF_LIFE = 75 // días

/** El ADN se recalcula siempre desde la evidencia: respuestas, armario e interacciones. Nada se inventa. */
export function computeDna(profile: Profile | null, garments: Garment[], feedback: Feedback[], at = Date.now()): Dna {
  const st = new Map<StyleId, number>(), co: { hex: string; w: number }[] = [], fi = new Map<FitId, number>(), ca = new Map<CategoryId, number>(), br = new Map<string, number>()
  const add = <K>(m: Map<K, number>, k: K, w: number) => m.set(k, (m.get(k) ?? 0) + w)
  const addColor = (hex: string, w: number) => { const e = co.find((c) => colorDistance(c.hex, hex) < 0.07); if (e) e.w += w; else co.push({ hex, w }) }
  profile?.styles.forEach((s, i) => add(st, s, 4 - Math.min(2, i * 0.5)))
  profile?.colors.forEach((c) => addColor(c, 3)); profile?.fits.forEach((f) => add(fi, f, 3)); profile?.brands.forEach((b) => add(br, b, 2))
  for (const g of garments) {
    if (Date.parse(g.createdAt) > at || g.origin === 'muestra') continue
    const w = 0.35 + Math.min(1, g.wearCount * 0.12) + (g.favorite ? 0.7 : 0)
    g.tags.forEach((t) => add(st, t, w * 0.5)); addColor(g.color, w * 0.5); add(fi, g.fit, w * 0.3); add(ca, g.category, w); if (g.brand) add(br, g.brand, w)
  }
  let signals = 0
  for (const f of feedback) {
    const t = Date.parse(f.createdAt); if (t > at) continue
    const w = WEIGHT[f.kind] * 0.5 ** ((at - t) / 864e5 / HALF_LIFE); if (f.kind !== 'view') signals++
    const n = Math.max(1, f.styles.length)
    f.styles.forEach((s) => add(st, s, (w * 1.3) / Math.sqrt(n))); f.colors.forEach((c) => addColor(c, w * 0.35)); f.fits.forEach((x) => add(fi, x, w * 0.3)); f.categories.forEach((c) => add(ca, c, w * 0.5)); f.brands.forEach((b) => add(br, b, w))
  }
  const S = STYLES.map((s) => ({ id: s.id, weight: Math.max(0, st.get(s.id) ?? 0) })).filter((s) => s.weight > 0.05).sort((a, b) => b.weight - a.weight)
  const tot = S.reduce((s, x) => s + x.weight, 0) || 1; let pcts = S.map((x) => Math.round((x.weight / tot) * 100)); const d = 100 - pcts.reduce((a, b) => a + b, 0); if (pcts.length) pcts[0]! += d
  const sorted = <K>(m: Map<K, number>) => [...m].filter((x) => x[1] > 0.15).sort((a, b) => b[1] - a[1])
  const evidence = (profile?.styles.length ?? 0) + (profile?.colors.length ?? 0) * 0.5 + garments.filter((g) => g.origin !== 'muestra').length * 0.6 + signals
  return {
    styles: S.map((s, i) => ({ ...s, pct: pcts[i]! })),
    colors: co.filter((c) => c.w > 0.2).sort((a, b) => b.w - a.w).slice(0, 8).map((c) => ({ hex: c.hex, name: colorName(c.hex), weight: c.w })),
    avoid: [...(profile?.avoidColors ?? []), ...co.filter((c) => c.w < -1).map((c) => c.hex)],
    fits: sorted(fi).slice(0, 3).map((x) => x[0]), categories: sorted(ca).slice(0, 6).map(([id, weight]) => ({ id, weight })), brands: sorted(br).slice(0, 8).map(([name, weight]) => ({ name, weight })),
    confidence: 1 - Math.exp(-evidence / 22), signals,
  }
}
/** Evolución: el mismo cálculo, detenido en varios momentos del pasado. */
export function dnaTimeline(profile: Profile | null, garments: Garment[], feedback: Feedback[], points = 7, now = Date.now()) {
  const first = Math.min(now - 6 * 864e5, ...feedback.map((f) => Date.parse(f.createdAt)), ...(profile?.createdAt ? [Date.parse(profile.createdAt)] : []))
  return Array.from({ length: points }, (_, i) => { const at = first + ((now - first) * i) / (points - 1); return { at, dna: computeDna(profile, garments, feedback, at) } })
}
export function feedbackFrom(items: Wearable[]): Pick<Feedback, 'styles' | 'colors' | 'categories' | 'fits' | 'brands' | 'pairs'> {
  const u = <T>(a: T[]) => [...new Set(a)]; const ids = items.filter((i) => CAT[i.category].slot !== 'accessory').map((i) => i.id)
  return { styles: u(items.flatMap((i) => i.tags)).slice(0, 5), colors: u(items.map((i) => i.color)), categories: u(items.map((i) => i.category)), fits: u(items.map((i) => i.fit)), brands: u(items.flatMap((i) => (i.brand ? [i.brand] : []))), pairs: ids.flatMap((a, i) => ids.slice(i + 1).map((b) => (a < b ? `${a}|${b}` : `${b}|${a}`))) }
}
export function dnaPhrase(d: Dna): string {
  const [a, b, c] = d.styles; if (!a) return 'Tu identidad de estilo está por escribir.'
  const A = STYLE[a.id], B = b && STYLE[b.id]
  if (!B || a.pct > 62) return `${A.label} sin concesiones. ${A.line}`
  if (a.pct - b!.pct < 8) return `Entre ${A.label.toLowerCase()} y ${B.label.toLowerCase()}, sin elegir bando${c ? `, con un guiño ${STYLE[c.id].label.toLowerCase()}` : ''}.`
  return `${A.label} de base, con acento ${B.label.toLowerCase()}. ${A.line}`
}
export function silhouette(d: Dna): string {
  const f = d.fits; if (f.includes('oversize') && f.some((x) => x === 'slim' || x === 'entallado')) return 'Contraste de volúmenes'
  if (f[0] === 'oversize') return 'Amplia, hombro caído'; if (f[0] === 'relajado') return 'Suelta y vertical'; if (f[0] === 'slim') return 'Cercana al cuerpo'; if (f[0] === 'entallado') return 'Estructurada, cintura marcada'; return f[0] ? 'Recta y equilibrada' : 'Por descubrir'
}
