import { cap, colorDistance, colorName } from '../color'
import { CAT, OCCASIONS, STYLE, slotOf } from '../taxonomy'
import type { Garment, OccasionId, Product, ShoppingPrefs, Slot, Wearable } from '../types'
import type { Dna } from './dna'
import { clamp, defaultContext, evaluate, garmentAffinity, list, lower, mean, scoreLook, type EngineInput } from './looks'

const MILD = { temp: 17, rain: 10, wind: 5, source: 'estacional' as const, place: null, label: '' }
export interface Match { value: number; reasons: string[]; pairs: Garment[]; occasions: OccasionId[]; inBudget: boolean | null; newLooks: number; duplicate: Garment | null }
/** Compatibilidad de un producto con la persona y con lo que ya tiene. La comisión nunca entra en esta fórmula. */
export function matchProduct(p: Product, dna: Dna, wardrobe: Garment[], prefs: ShoppingPrefs): Match {
  const aff = garmentAffinity(p, dna); const slot = slotOf(p.category); const reasons: string[] = []
  const inp: EngineInput<Wearable> = { pool: [], ctx: defaultContext('diario', MILD, 12), dna }
  const others = wardrobe.filter((g) => slotOf(g.category) !== slot && !(slot === 'onepiece' && ['top', 'bottom'].includes(slotOf(g.category))))
  const pairs = others.filter((g) => slotOf(g.category) !== 'accessory').map((g) => ({ g, s: scoreLook([p, g], { ...inp, ctx: { ...inp.ctx, formality: (p.formality + g.formality) / 2 } }) })).filter((x) => x.s.parts[0]!.value > 0.74 && Math.abs(x.g.formality - p.formality) < 1.9).sort((a, b) => b.s.score - a.s.score)
  const tops = pairs.filter((x) => slotOf(x.g.category) === 'top').length, bots = pairs.filter((x) => slotOf(x.g.category) === 'bottom').length, sh = Math.max(1, pairs.filter((x) => slotOf(x.g.category) === 'shoes').length)
  const newLooks = slot === 'top' ? bots * sh : slot === 'bottom' ? tops * sh : slot === 'shoes' ? tops * bots : slot === 'outer' ? tops * bots : slot === 'onepiece' ? sh : pairs.length
  const duplicate = wardrobe.find((g) => g.category === p.category && colorDistance(g.color, p.color) < 0.06 && g.fit === p.fit) ?? null
  const shared = dna.styles.slice(0, 3).find((s) => p.tags.includes(s.id)); if (shared) reasons.push(`${STYLE[shared.id].label} es el ${shared.pct} % de tu ADN y esta pieza lo lleva de serie.`)
  const col = dna.colors.find((c) => colorDistance(c.hex, p.color) < 0.1); if (col) reasons.push(`${cap(colorName(p.color).toLowerCase())}: uno de tus colores.`)
  if (dna.fits.includes(p.fit)) reasons.push(`Corte ${p.fit}, como prefieres.`)
  if (duplicate) reasons.push(`Ojo: se parece mucho a ${lower(duplicate.name)}, que ya tienes.`)
  if (!reasons.length) reasons.push('Se sale de lo que sueles llevar: cómprala solo si te apetece abrir esa puerta.')
  const occasions = OCCASIONS.filter((o) => Math.abs(o.formality - p.formality) <= o.tolerance * 0.85).map((o) => o.id)
  const inBudget = p.price === null ? null : p.price <= prefs.budget
  const brand = p.brand && dna.brands.some((b) => b.name === p.brand) ? 0.05 : 0
  const value = clamp(aff * 0.62 + clamp(newLooks / 14) * 0.26 + 0.1 + brand - (duplicate ? 0.22 : 0) - (inBudget === false ? 0.1 : 0))
  return { value, reasons, pairs: pairs.slice(0, 6).map((x) => x.g), occasions, inBudget, newLooks, duplicate }
}
export interface BudgetLook { items: Product[]; total: number; left: number; score: number; why: string }
const need = (o: OccasionId, budget: number): Slot[][] => (o === 'boda' || budget > 260 ? [['top', 'bottom', 'shoes', 'outer'], ['onepiece', 'shoes', 'outer'], ['top', 'bottom', 'shoes'], ['onepiece', 'shoes']] : [['top', 'bottom', 'shoes'], ['onepiece', 'shoes'], ['top', 'bottom']])
/** Conjunto de compra completo sin pasar del límite. */
export function buildBudget(products: Product[], budget: number, occasion: OccasionId, dna: Dna, keep: Product[] = [], exclude: string[] = []): BudgetLook | null {
  const pool = products.filter((p) => p.price !== null && p.price <= budget && !exclude.includes(p.id) && p.availability !== 'agotado'); const ctx = defaultContext(occasion, MILD, 12)
  const inp: EngineInput<Product> = { pool, ctx, dna }; let best: BudgetLook | null = null
  for (const plan of need(occasion, budget)) {
    if (best && !plan.includes('shoes')) break // sin calzado solo si no hay otra forma de llegar
    const lists = plan.map((s) => { const k = keep.filter((p) => slotOf(p.category) === s); return k.length ? k : pool.filter((p) => slotOf(p.category) === s).sort((a, b) => garmentAffinity(b, dna) - Math.abs(b.formality - ctx.formality) * 0.25 - (garmentAffinity(a, dna) - Math.abs(a.formality - ctx.formality) * 0.25)).slice(0, 9) })
    if (lists.some((l) => !l.length)) continue
    const walk = (i: number, acc: Product[], sum: number) => {
      if (sum > budget) return
      if (i === lists.length) { const s = scoreLook(acc, inp).score + plan.length * 0.02; if (!best || s > best.score) best = { items: acc, total: sum, left: budget - sum, score: s, why: '' }; return }
      for (const p of lists[i]!) walk(i + 1, [...acc, p], sum + p.price!)
    }
    walk(0, [], 0)
  }
  const b = best as BudgetLook | null; if (b) { b.total = Math.round(b.total * 100) / 100; b.left = Math.round((budget - b.total) * 100) / 100; b.why = evaluate(b.items, inp).why }
  return b
}
/** Alternativas para una pieza sin rehacer el conjunto. */
export function swapOptions(look: Product[], id: string, products: Product[], budget: number, occasion: OccasionId, dna: Dna): Product[] {
  const cur = look.find((p) => p.id === id)!; const rest = look.filter((p) => p.id !== id); const left = budget - rest.reduce((s, p) => s + (p.price ?? 0), 0); const inp: EngineInput<Product> = { pool: products, ctx: defaultContext(occasion, MILD, 12), dna }
  return products.filter((p) => p.id !== id && slotOf(p.category) === slotOf(cur.category) && p.price !== null && p.price <= left).map((p) => ({ p, s: scoreLook([...rest, p], inp).score })).sort((a, b) => b.s - a.s).slice(0, 6).map((x) => x.p)
}
export function lookCost(items: Wearable[]) { const known = items.filter((i) => i.price !== null); return { total: Math.round(known.reduce((s, i) => s + i.price!, 0) * 100) / 100, known: known.length, of: items.length } }
/** Qué hueco del armario abre más combinaciones. */
export function wardrobeGaps(w: Garment[]): string[] {
  const n = (s: Slot) => w.filter((g) => slotOf(g.category) === s).length; const out: string[] = []
  if (!n('outer')) out.push('una capa exterior'); if (n('shoes') < 2) out.push('un segundo calzado'); if (n('bottom') < 2) out.push('otra parte de abajo'); if (n('top') < 4) out.push('más partes de arriba')
  if (w.length > 4 && mean(w.map((g) => g.formality)) < 2.3) out.push('algo con más formalidad'); return out.slice(0, 2)
}
export const shopSearchUrl = (p: Product, domain?: string) => `https://www.google.com/search?${domain ? '' : 'tbm=shop&'}q=${encodeURIComponent(`${domain ? `site:${domain} ` : ''}${CAT[p.category].label} ${colorName(p.color)} ${p.fit === 'regular' ? '' : p.fit}`.trim())}`
export const mapsUrl = (q: string, near?: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(near ? `${q} ${near}` : q)}`
export { list }
