import { harmony, hexToLch, isNeutral, colorDistance, cap, colorName } from '../color'
import { CAT, OCCASION, STYLE, slotOf } from '../taxonomy'
import type { Constraints, Feedback, Look, LookContext, OccasionId, ScorePart, Slot, StyleId, Wearable, Weather } from '../types'
import type { Dna } from './dna'

export interface EngineInput<T extends Wearable> { pool: T[]; ctx: LookContext; dna: Dna; feedback?: Feedback[]; constraints?: Partial<Constraints>; lastWorn?: (id: string) => string | null; wearCount?: (id: string) => number; now?: number }
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0)
export const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)
export const pairsOf = (ids: string[]) => ids.flatMap((a, i) => ids.slice(i + 1).map((b) => pairKey(a, b)))

/** Abrigo que pide la temperatura, en la misma escala que `warmth` sumado del conjunto. */
export const warmthNeed = (w: Weather) => clamp((27 - w.temp - Math.min(4, w.wind / 12)) / 3.1, 0, 9)
export const lookWarmth = (items: Wearable[]) => items.reduce((s, i) => s + (slotOf(i.category) === 'outer' ? i.warmth * 1.15 : slotOf(i.category) === 'shoes' ? i.warmth * 0.35 : slotOf(i.category) === 'accessory' ? i.warmth * 0.4 : i.warmth), 0)

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)
const list = (a: string[]) => (a.length < 2 ? (a[0] ?? '') : `${a.slice(0, -1).join(', ')} y ${a[a.length - 1]}`)

export function scoreLook<T extends Wearable>(items: T[], input: EngineInput<T>): { score: number; parts: ScorePart[] } {
  const { ctx, dna } = input
  const core = items.filter((i) => slotOf(i.category) !== 'accessory')
  const h = harmony(core.map((i) => i.color))
  // — ocasión
  const f = mean(core.map((i) => i.formality)); const spread = Math.max(...core.map((i) => i.formality)) - Math.min(...core.map((i) => i.formality))
  const tol = OCCASION[ctx.occasion].tolerance
  const occ = clamp(1 - Math.max(0, Math.abs(f - ctx.formality) - 0.25) / (tol * 1.9) - Math.max(0, spread - 2.2) * 0.14 - Math.max(0, ctx.formality - 2 - Math.min(...core.map((i) => i.formality))) * 0.5)
  const occNote = Math.abs(f - ctx.formality) < 0.5 ? `En el punto justo para ${OCCASION[ctx.occasion].phrase}` : f > ctx.formality ? `Algo más vestido de lo que pide ${OCCASION[ctx.occasion].phrase}` : `Más relajado de lo habitual para ${OCCASION[ctx.occasion].phrase}`
  // — clima
  const need = warmthNeed(ctx.weather), have = lookWarmth(items); const gap = have - need
  const wet = ctx.weather.rain >= 50; const outer = core.find((i) => slotOf(i.category) === 'outer'); const shoes = core.find((i) => slotOf(i.category) === 'shoes')
  let clima = clamp(1 - Math.max(0, Math.abs(gap) - 0.9) / (gap < 0 ? 4.2 : 4.8))
  if (wet) clima -= (outer?.waterproof ? 0 : 0.12) + (shoes && (shoes.fabric === 'lona' || shoes.fabric === 'saten') ? 0.12 : 0)
  const inner = core.find((i) => ['top', 'onepiece'].includes(slotOf(i.category))); const bare = need > 5.2 && !outer, thin = need > 6.2 && !!inner && inner.warmth < 1.5
  if (bare) clima -= 0.35; if (thin) clima -= 0.25; clima = clamp(clima)
  const t = Math.round(ctx.weather.temp)
  const climaNote = bare ? `A ${t}° sal con una capa exterior` : thin ? `A ${t}° la capa interior se queda ligera` : gap < -1.6 ? `A ${t}° te puede faltar una capa` : gap > 1.9 ? `Abrigado para ${t}°: lleva la capa exterior abierta` : wet ? (outer?.waterproof ? `Resiste la lluvia y los ${t}°` : `Correcto para ${t}°; añade paraguas`) : `Abrigo ajustado a ${t}°`
  // — estilo personal
  const aff = mean(core.map((i) => garmentAffinity(i, dna))); const bias = ctx.styles.length ? mean(core.map((i) => Math.max(...ctx.styles.map((s) => tagAffinity(i, s))))) : null
  const estilo = bias === null ? aff : aff * 0.45 + bias * 0.55
  const topStyle = dominantStyle(core)
  const estiloNote = ctx.styles.length ? `Lleva el look hacia ${lower(STYLE[ctx.styles[0]!].label)}` : dna.styles[0] && topStyle && dna.styles.slice(0, 3).some((s) => s.id === topStyle) ? `Muy tú: ${lower(STYLE[topStyle].label)} está en tu ADN` : topStyle ? `Explora tu lado ${lower(STYLE[topStyle].label)}` : 'Neutro respecto a tu estilo'
  // — silueta
  const top = core.find((i) => ['top', 'onepiece'].includes(slotOf(i.category))), bottom = core.find((i) => slotOf(i.category) === 'bottom')
  const vol = (i?: Wearable) => (!i ? 1 : ({ oversize: 2, relajado: 1.5, regular: 1, slim: 0.4, entallado: 0.3 } as const)[i.fit])
  const tv = Math.max(vol(top), outer ? vol(outer) : 0), bv = vol(bottom)
  let sil = 0.8, silNote = 'Proporción equilibrada'
  if (bottom && Math.abs(tv - bv) >= 0.9) { sil = 0.92; silNote = tv > bv ? 'Volumen arriba, línea limpia abajo' : 'Arriba ceñido, caída amplia abajo' } else if (bottom && tv >= 1.5 && bv >= 1.5) { sil = dna.fits.includes('oversize') ? 0.9 : 0.72; silNote = 'Silueta amplia de arriba abajo' } else if (bottom && tv <= 0.5 && bv <= 0.5) { sil = 0.64; silNote = 'Todo muy ceñido: pide una capa suelta' }
  const patterns = core.filter((i) => i.pattern !== 'liso').length; if (patterns > 1) { sil -= 0.2; silNote = 'Dos estampados a la vez: atrevido' }
  if (dna.fits.length && core.some((i) => dna.fits.includes(i.fit))) sil += 0.05
  // — rotación
  const now = input.now ?? Date.now(); const days = core.map((i) => { const l = input.lastWorn?.(i.id); return l ? (now - Date.parse(l)) / 864e5 : 40 })
  const rot = clamp(mean(days.map((d) => clamp(d / 12))) * 0.85 + 0.15); const forgotten = core.find((i) => (input.wearCount?.(i.id) ?? 1) === 0)
  const rotNote = forgotten ? `Estrenas combinación con ${lower(forgotten.name)}` : Math.min(...days) < 3 ? 'Repite alguna prenda de estos días' : 'Nada que hayas llevado esta semana'
  const parts: ScorePart[] = [
    { key: 'color', label: 'Color', value: clamp(h.value), note: h.note },
    { key: 'ocasion', label: 'Ocasión', value: occ, note: occNote },
    { key: 'clima', label: 'Clima', value: clamp(clima), note: climaNote },
    { key: 'estilo', label: 'Tu estilo', value: clamp(estilo), note: estiloNote },
    { key: 'silueta', label: 'Silueta', value: clamp(sil), note: silNote },
    { key: 'rotacion', label: 'Rotación', value: rot, note: rotNote },
  ]
  const W = { color: 0.24, ocasion: 0.24, clima: 0.2, estilo: 0.18, silueta: 0.1, rotacion: 0.04 }
  let score = parts.reduce((s, p) => s + p.value * W[p.key], 0)
  // memoria de parejas: lo que gustó o no gustó junto
  if (input.feedback?.length) { const m = pairMemory(input.feedback); score += clamp(pairsOf(core.map((i) => i.id)).reduce((s, k) => s + (m.get(k) ?? 0), 0), -2, 2) * 0.05 }
  return { score: clamp(score), parts }
}
const memo = new WeakMap<Feedback[], Map<string, number>>()
export function pairMemory(fb: Feedback[]) {
  let m = memo.get(fb); if (m) return m
  m = new Map(); const w: Record<string, number> = { like: 0.5, save: 0.8, wear: 0.9, dislike: -1, reject: -0.8 }
  for (const f of fb) for (const p of f.pairs) m.set(p, (m.get(p) ?? 0) + (w[f.kind] ?? 0))
  memo.set(fb, m); return m
}
export const tagAffinity = (i: Wearable, s: StyleId) => (i.tags.includes(s) ? 1 : i.tags.some((t) => STYLE[s].near.includes(t) || STYLE[t].near.includes(s)) ? 0.62 : 0.3)
/** 0..1: cuánto se parece una prenda al ADN de la persona. */
export function garmentAffinity(i: Wearable, dna: Dna): number {
  if (!dna.styles.length) return 0.6
  const top = dna.styles.slice(0, 5); const tot = top.reduce((s, x) => s + x.weight, 0) || 1
  const st = top.reduce((s, x) => s + x.weight * tagAffinity(i, x.id), 0) / tot
  const col = dna.colors.length ? Math.max(...dna.colors.slice(0, 6).map((c) => clamp(1 - colorDistance(c.hex, i.color) * 2.2))) : 0.6
  const avoid = dna.avoid.some((c) => colorDistance(c, i.color) < 0.1) ? 0.35 : 0
  const fit = dna.fits.length ? (dna.fits.includes(i.fit) ? 1 : 0.55) : 0.7
  const brand = i.brand && dna.brands.some((b) => b.name === i.brand) ? 0.06 : 0
  return clamp(st * 0.55 + col * 0.28 + fit * 0.17 + brand - avoid)
}
export function dominantStyle(items: Wearable[]): StyleId | null {
  const m = new Map<StyleId, number>(); for (const i of items) i.tags.forEach((t, k) => m.set(t, (m.get(t) ?? 0) + 1 - k * 0.15))
  return [...m].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
}
const matches = (i: Wearable, r: Constraints['require'][number]) => (!r.category || i.category === r.category) && (!r.slot || slotOf(i.category) === r.slot) && (!r.color || colorDistance(i.color, r.color) < 0.13)

/** Genera y puntúa combinaciones completas. Solo usa prendas de `pool`. */
export function compose<T extends Wearable>(input: EngineInput<T>, limit = 60): { items: T[]; score: number; parts: ScorePart[] }[] {
  const c = { exclude: [], lock: [], excludeCategories: [], require: [], creativity: 0, styleBias: [], ...input.constraints }
  const pool = input.pool.filter((g) => !c.exclude.includes(g.id) && !c.excludeCategories.includes(g.category))
  const locked = input.pool.filter((g) => c.lock.includes(g.id))
  const need = warmthNeed(input.ctx.weather)
  const by = (s: Slot) => {
    const l = locked.filter((g) => slotOf(g.category) === s); if (l.length) return l
    let p = pool.filter((g) => slotOf(g.category) === s)
    for (const r of c.require) if ((r.category && slotOf(r.category) === s) || r.slot === s) { const q = p.filter((g) => matches(g, r)); if (q.length) p = q }
    const target = input.ctx.formality
    return p.map((g) => ({ g, v: garmentAffinity(g, input.dna) - Math.abs(g.formality - target) * 0.22 + (input.ctx.styles.length ? Math.max(...input.ctx.styles.map((x) => tagAffinity(g, x))) * 0.5 : 0) })).sort((a, b) => b.v - a.v).slice(0, s === 'top' ? 12 : s === 'outer' ? 7 : 8).map((x) => x.g)
  }
  const tops = by('top'), bottoms = by('bottom'), ones = by('onepiece'), shoes = by('shoes'), outers = by('outer'), acc = by('accessory')
  const wantsOne = locked.some((g) => slotOf(g.category) === 'onepiece') || c.require.some((r) => r.category === 'vestido'), wantsSep = locked.some((g) => ['top', 'bottom'].includes(slotOf(g.category))) || c.require.some((r) => r.slot === 'top' || r.slot === 'bottom' || (r.category && ['top', 'bottom'].includes(slotOf(r.category))))
  const bases: T[][] = []
  if (!wantsOne) for (const t of tops) for (const b of bottoms) bases.push([t, b])
  if (!wantsSep) for (const o of ones) bases.push([o])
  // capas: una camiseta o camisa bajo punto/sudadera no se cuenta doble; la chaqueta va siempre fuera
  const outLocked = locked.some((g) => slotOf(g.category) === 'outer') || c.require.some((r) => r.slot === 'outer' || (r.category && slotOf(r.category) === 'outer' && outers.some((o) => matches(o, r))))
  const res: { items: T[]; score: number; parts: ScorePart[] }[] = []
  for (const base of bases) {
    const w0 = lookWarmth(base)
    const outs: (T | null)[] = outLocked ? outers : need - w0 > 1.2 ? [...outers, null] : w0 - need > -0.4 ? [null, ...outers.filter((o) => o.warmth <= 2)] : [null, ...outers]
    for (const s of shoes.length ? shoes : [null]) for (const o of outs) {
      const items = [...base, ...(o ? [o] : []), ...(s ? [s] : [])] as T[]
      res.push({ items, ...scoreLook(items, input) })
    }
  }
  res.sort((a, b) => b.score - a.score)
  return res.slice(0, limit).map((r) => {
    const look = [...r.items]; const lch = look.filter((i) => i.category === 'zapatos' || i.category === 'botas')[0]
    const seen = new Set<string>(); const f = mean(look.map((i) => i.formality))
    const ranked = acc.map((a) => ({ a, v: garmentAffinity(a, input.dna) - Math.abs(a.formality - f) * 0.15 + (lch && a.fabric === 'piel' ? 0.3 - colorDistance(a.color, lch.color) : 0) + (a.shape === 'scarf' ? (need > 4.5 ? 0.35 : -1) : 0) + (a.shape === 'glasses' ? (input.ctx.time !== 'noche' && input.ctx.weather.rain < 40 ? 0.05 : -1) : 0) })).sort((x, y) => y.v - x.v)
    for (const { a, v } of ranked) { const k = a.category === 'accesorio' ? (a.shape ?? a.name) : a.category; if (seen.has(k)) continue; if (locked.includes(a) || (v > 0.25 && seen.size < 2)) { look.push(a); seen.add(k) } }
    return { ...r, items: look }
  })
}

export function missingPieces(pool: Wearable[], ctx: LookContext): string[] {
  const has = (s: Slot) => pool.some((g) => slotOf(g.category) === s); const out: string[] = []
  if (!has('onepiece')) { if (!has('top')) out.push('una parte de arriba'); if (!has('bottom')) out.push('una parte de abajo') }
  if (!has('shoes')) out.push('calzado')
  if (warmthNeed(ctx.weather) > 4 && !has('outer')) out.push('una prenda de abrigo')
  return out
}
function toLook<T extends Wearable>(r: { items: T[]; score: number; parts: ScorePart[] }, input: EngineInput<T>, kind?: Look['kind']): Look {
  return { ids: r.items.map((i) => i.id), score: r.score, parts: r.parts, kind, palette: [...new Set(r.items.filter((i) => slotOf(i.category) !== 'accessory').map((i) => i.color))], why: explain(r.items, r.parts, input.ctx), tips: tipsFor(r.items, input.ctx), gaps: gapsFor(r.items, input.ctx) }
}
/** Evalúa un conjunto concreto elegido a mano. */
export const evaluate = <T extends Wearable>(items: T[], input: EngineInput<T>): Look => toLook({ items, ...scoreLook(items, input) }, input)

export function explain(items: Wearable[], parts: ScorePart[], ctx: LookContext): string {
  const p = Object.fromEntries(parts.map((x) => [x.key, x])) as Record<ScorePart['key'], ScorePart>
  const core = items.filter((i) => slotOf(i.category) !== 'accessory'); const hero = [...core].sort((a, b) => hexToLch(b.color).c - hexToLch(a.color).c)[0]!
  const first = isNeutral(hero.color) ? `${p.color.note}.` : `${cap(lower(hero.name))} es el centro. ${p.color.note}.`
  const second = p.silueta.value >= 0.85 ? `${p.silueta.note}, y ${lower(p.ocasion.note)}.` : `${p.ocasion.note}.`
  return `${first} ${second} ${p.clima.note}.`.replace(/\s+/g, ' ') + (ctx.occasion === 'diario' ? '' : '')
}
export function tipsFor(items: Wearable[], ctx: LookContext): string[] {
  const t: string[] = []; const top = items.find((i) => slotOf(i.category) === 'top'), bottom = items.find((i) => slotOf(i.category) === 'bottom'), outer = items.find((i) => slotOf(i.category) === 'outer'), shoes = items.find((i) => slotOf(i.category) === 'shoes')
  if (top?.category === 'camisa' && bottom && bottom.formality >= 3) t.push(ctx.formality >= 3.3 ? 'Mete la camisa por dentro y deja el primer botón abierto.' : 'Camisa por fuera o solo la parte delantera por dentro: relaja el conjunto.')
  if (top?.category === 'camisa' && !outer) t.push('Dos vueltas de manga hasta el antebrazo, sin apretar.')
  if (top?.category === 'camiseta' && outer) t.push('Camiseta por dentro: la cintura visible ordena las proporciones bajo la chaqueta.')
  if (bottom?.fit === 'relajado' && shoes) t.push('Que el bajo apoye ligeramente en el calzado, sin acumular tela.')
  if (bottom?.category === 'vaquero' && shoes?.category === 'botas') t.push('Un solo doblez en el bajo para que se vea la caña de la bota.')
  if (outer && lookWarmth(items) - warmthNeed(ctx.weather) > 1.5) t.push('Lleva la capa exterior abierta o en el brazo cuando entres.')
  const leather = items.filter((i) => i.fabric === 'piel'); if (leather.length > 1) { const d = Math.max(...leather.flatMap((a) => leather.map((b) => colorDistance(a.color, b.color)))); t.push(d < 0.14 ? 'Las pieles ya coinciden en tono: no añadas una tercera.' : `Mezclas piel ${colorName(leather[0]!.color).toLowerCase()} y ${colorName(leather[1]!.color).toLowerCase()}: funciona si el resto es tranquilo.`) }
  if (items.every((i) => i.pattern === 'liso') && !items.some((i) => i.category === 'reloj')) t.push('Todo es liso; juega con la textura o añade un reloj.')
  if (ctx.weather.rain >= 50 && shoes?.fabric === 'piel' && !shoes.waterproof) t.push('Protege la piel del calzado antes de salir: hay lluvia.')
  return t.slice(0, 3)
}
function gapsFor(items: Wearable[], ctx: LookContext): string[] {
  const g: string[] = []; const s = new Set(items.map((i) => slotOf(i.category)))
  if (!s.has('shoes')) g.push('No tienes calzado en tu armario: el look está incompleto.')
  if (warmthNeed(ctx.weather) - lookWarmth(items) > 1.8) g.push(s.has('outer') ? 'Ni con tu capa más cálida llegas del todo a esta temperatura.' : 'No encuentro en tu armario un abrigo adecuado para este frío.')
  if (!s.has('accessory')) g.push('Sin accesorios registrados; añade un reloj, bolso o cinturón si tienes.')
  return g
}

/** Las tres propuestas del estilista: segura, mejor y diferente. */
export function threeLooks<T extends Wearable>(input: EngineInput<T>): Look[] {
  const all = compose(input, 90); if (!all.length) return []
  const v = (r: (typeof all)[number], k: ScorePart['key']) => r.parts.find((p) => p.key === k)!.value
  const distinct = (a: T[], b: T[]) => { const core = (x: T[]) => x.filter((i) => slotOf(i.category) !== 'accessory').map((i) => i.id); const B = new Set(core(b)); return core(a).filter((i) => !B.has(i)).length }
  const creat = input.constraints?.creativity ?? 0
  const best = [...all].sort((a, b) => b.score + v(b, 'estilo') * 0.15 - (a.score + v(a, 'estilo') * 0.15))[Math.min(all.length - 1, creat > 0 ? Math.round(creat * 3) : 0)]!
  const rank = (f: (r: (typeof all)[number]) => number, avoid: T[][], min: number) => { for (let m = min; m >= 1; m--) { const c = all.filter((r) => avoid.every((a) => distinct(r.items, a) >= m)).sort((a, b) => f(b) - f(a))[0]; if (c) return c } return null }
  const neutrals = (r: (typeof all)[number]) => r.items.filter((i) => isNeutral(i.color)).length / r.items.length
  const safe = rank((r) => v(r, 'ocasion') * 1.2 + v(r, 'clima') + neutrals(r) * 0.5 + r.score * 0.6, [best.items], 2)
  const diff = rank((r) => Math.min(0, v(r, 'ocasion') - 0.55) * 2 + r.score * 0.9 + (1 - v(r, 'estilo')) * 0.35 + (1 - neutrals(r)) * 0.45 + v(r, 'rotacion') * 0.25 + (v(r, 'silueta') > 0.9 ? 0.1 : 0), [best.items, ...(safe ? [safe.items] : [])], 2)
  return [safe && toLook(safe, input, 'segura'), toLook(best, input, 'mejor'), diff && toLook(diff, input, 'diferente')].filter((x): x is Look => !!x)
}
export const KIND_LABEL = { segura: 'Opción segura', mejor: 'Mejor combinación', diferente: 'Algo diferente' } as const
export function defaultContext(occasion: OccasionId, weather: Weather, hour = new Date().getHours()): LookContext {
  return { occasion, formality: OCCASION[occasion].formality, weather, time: occasion === 'diario' ? (hour < 13 ? 'mañana' : hour < 20 ? 'tarde' : 'noche') : OCCASION[occasion].time, styles: [] }
}
/** Sustituye una pieza conservando el resto. Devuelve alternativas ordenadas. */
export function alternatives<T extends Wearable>(current: T[], swapId: string, input: EngineInput<T>): { item: T; look: Look }[] {
  const target = current.find((i) => i.id === swapId); if (!target) return []
  const slot = slotOf(target.category); const rest = current.filter((i) => i.id !== swapId)
  return input.pool.filter((g) => slotOf(g.category) === slot && g.id !== swapId && !rest.some((r) => r.id === g.id) && (slot !== 'accessory' || g.category === target.category)).map((item) => ({ item, look: evaluate([...rest, item], input) })).sort((a, b) => b.look.score - a.look.score)
}
export { list, lower, clamp, mean }
