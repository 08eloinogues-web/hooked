import { cap, colorDistance, colorName } from '../color'
import { CAT, OCCASION, STYLE, slotOf } from '../taxonomy'
import type { Constraints, Garment, Look, LookContext, Weather } from '../types'
import { alternatives, compose, evaluate, explain, list, lower, missingPieces, threeLooks, tipsFor, type EngineInput } from './looks'
import { parseRequest, type Parsed } from './parse'
import { computeDna } from './dna'
import type { Feedback, Profile } from '../types'

export interface StylistState { context: LookContext | null; constraints: Constraints; looks: Look[]; focus: number }
export interface StylistReply { text: string; looks: Look[]; focus: number; context: LookContext; constraints: Constraints; engine: 'local' | 'ia' }
export const emptyConstraints = (): Constraints => ({ exclude: [], lock: [], excludeCategories: [], require: [], creativity: 0, styleBias: [] })
export interface World { profile: Profile | null; garments: Garment[]; feedback: Feedback[]; weather: Weather }

export function applyParsed(p: Parsed, s: StylistState, w: World): { context: LookContext; constraints: Constraints; notes: string[] } {
  const notes: string[] = []; const fresh = !s.context || p.isNew
  const occ = p.occasion && (fresh || p.occasion !== 'diario') ? p.occasion : (s.context?.occasion ?? p.occasion ?? 'diario')
  const base: LookContext = fresh ? { occasion: occ, formality: OCCASION[occ].formality, weather: w.weather, time: p.time ?? OCCASION[occ].time, styles: [] } : { ...s.context! }
  const c = fresh ? emptyConstraints() : structuredClone(s.constraints)
  base.formality = Math.max(1, Math.min(5, base.formality + p.formalityDelta)); if (p.formalityCap) base.formality = Math.min(base.formality, p.formalityCap)
  if (p.time) base.time = p.time
  if (p.temp !== null || p.rain !== null || p.warmer || p.wind) {
    const t = p.temp ?? base.weather.temp - p.warmer * 6
    base.weather = { ...base.weather, temp: t, rain: p.rain ?? base.weather.rain, wind: p.wind ? 30 : base.weather.wind, source: p.temp !== null || p.warmer ? 'manual' : base.weather.source, label: 'Según me cuentas' }
  }
  if (p.styles.length) { base.styles = p.styles; if (p.styles.includes('urbano')) base.formality = Math.min(base.formality, 2.6) }
  c.creativity = p.creativity ? Math.min(3, c.creativity + 1) : fresh ? 0 : c.creativity
  const current = s.looks[s.focus]?.ids ?? []
  for (const r of p.rejects) {
    const hit = (g: Garment) => (!r.category || g.category === r.category) && (!r.slot || slotOf(g.category) === r.slot) && (!r.color || colorDistance(g.color, r.color) < 0.13)
    const inLook = w.garments.filter((g) => current.includes(g.id) && hit(g))
    if (inLook.length && !fresh) { c.exclude.push(...inLook.map((g) => g.id)); c.lock = c.lock.filter((id) => !inLook.some((g) => g.id === id)) }
    else if (r.color && !r.category && !r.slot) c.exclude.push(...w.garments.filter(hit).map((g) => g.id))
    else if (r.category) c.excludeCategories.push(r.category)
  }
  for (const r of p.wants) {
    const hit = (g: Garment) => (!r.category || g.category === r.category) && (!r.slot || slotOf(g.category) === r.slot) && (!r.color || colorDistance(g.color, r.color) < 0.13)
    if (!w.garments.some(hit)) { const what = `${r.category ? CAT[r.category].label.toLowerCase() : r.text}${r.color ? ` en ${colorName(r.color).toLowerCase()}` : ''}`; notes.push(`No tienes ${what} en tu armario, así que no lo voy a fingir.`); continue }
    c.exclude = c.exclude.filter((id) => !w.garments.some((g) => g.id === id && hit(g)))
    const slot = r.slot ?? (r.category ? slotOf(r.category) : null)
    c.require = c.require.filter((q) => (q.slot ?? (q.category ? slotOf(q.category) : null)) !== slot); c.require.push({ category: r.category, slot: r.slot, color: r.color })
  }
  return { context: base, constraints: c, notes }
}
export const engineInput = (w: World, ctx: LookContext, c: Constraints): EngineInput<Garment> => {
  const by = new Map(w.garments.map((g) => [g.id, g]))
  return { pool: w.garments, ctx, dna: computeDna(w.profile, w.garments, w.feedback), feedback: w.feedback, constraints: c, lastWorn: (id) => by.get(id)?.lastWorn ?? null, wearCount: (id) => by.get(id)?.wearCount ?? 0 }
}
/** Estilista local: razona sobre el armario real y conserva el contexto de la conversación. */
export function localStylist(text: string, s: StylistState, w: World): StylistReply {
  const p = parseRequest(text); const names = (ids: string[]) => list(ids.map((id) => w.garments.find((g) => g.id === id)).filter((g): g is Garment => !!g).map((g) => lower(g.name)))
  const ctx0 = s.context ?? { occasion: 'diario', formality: OCCASION.diario.formality, weather: w.weather, time: 'mañana', styles: [] } as LookContext
  const keep = (t: string, focus = s.focus): StylistReply => ({ text: t, looks: s.looks, focus, context: ctx0, constraints: s.constraints, engine: 'local' })
  if (!w.garments.length) return { ...keep('Tu armario está vacío y no voy a inventarme ropa que no tienes. Añade cinco prendas —una parte de arriba, un pantalón y un calzado bastan para empezar— o carga la cápsula de muestra desde Mi armario.'), looks: [] }
  const look = s.looks[s.focus]
  const modifies = p.formalityDelta || p.styles.length || p.creativity || p.wants.length || p.rejects.length || p.warmer || p.temp !== null || p.rain !== null || p.formalityCap
  if (look && !p.isNew && !modifies) {
    if (p.why) { const parts = [...look.parts].sort((a, b) => b.value - a.value); return keep(`${look.why} Lo más fuerte es ${parts[0]!.label.toLowerCase()} (${Math.round(parts[0]!.value * 100)} sobre 100); lo más débil, ${parts.at(-1)!.label.toLowerCase()}: ${lower(parts.at(-1)!.note)}.`) }
    if (p.pick !== null && s.looks[p.pick]) { const l = s.looks[p.pick]!; return keep(`Nos quedamos con ${names(l.ids)}. Desde aquí puedo subirlo, relajarlo o cambiar una pieza concreta.`, p.pick) }
    if (p.thanks) return keep(`Me alegro. ${tipsFor(w.garments.filter((g) => look.ids.includes(g.id)), ctx0)[0] ?? ''} Guárdalo o márcalo como llevado y lo tendré en cuenta la próxima vez.`.replace(/\s+/g, ' '))
  }
  const { context, constraints, notes } = applyParsed(p, s, w); const input = engineInput(w, context, constraints)
  // Cambio de una sola pieza: se conserva el resto del look actual
  if (look && !p.isNew && (p.rejects.length || p.wants.length) && !p.formalityDelta && !p.styles.length && !p.creativity) {
    let items = look.ids.map((id) => w.garments.find((g) => g.id === id)).filter((g): g is Garment => !!g); const changed: [Garment, Garment][] = []
    const out = items.filter((g) => constraints.exclude.includes(g.id))
    for (const o of out) { const alt = alternatives(items, o.id, input).filter((a) => !constraints.exclude.includes(a.item.id))[0]; if (alt) { items = items.map((i) => (i.id === o.id ? alt.item : i)); changed.push([o, alt.item]) } else { items = items.filter((i) => i.id !== o.id); notes.push(`No tengo otra alternativa a ${lower(o.name)} en tu armario.`) } }
    for (const r of p.wants) {
      const ok = (g: Garment) => (!r.category || g.category === r.category) && (!r.slot || slotOf(g.category) === r.slot) && (!r.color || colorDistance(g.color, r.color) < 0.13)
      const cands = w.garments.filter(ok); if (!cands.length || items.some(ok)) { if (items.some(ok)) notes.push('El look ya cumple eso.'); continue }
      const slot = slotOf(cands[0]!.category); const old = slot === 'onepiece' ? null : items.find((i) => slotOf(i.category) === slot)
      const best = cands.map((g) => ({ g, e: evaluate(slot === 'onepiece' ? [...items.filter((i) => !['top', 'bottom'].includes(slotOf(i.category))), g] : old ? items.map((i) => (i === old ? g : i)) : [...items, g], input) })).sort((a, b) => b.e.score - a.e.score)[0]!
      items = best.e.ids.map((id) => w.garments.find((g) => g.id === id)!); if (old) changed.push([old, best.g]); else notes.push(`Añado ${lower(best.g.name)}.`)
    }
    if (changed.length || notes.length) {
      const l = { ...evaluate(items, input), kind: look.kind }; const looks = s.looks.map((x, i) => (i === s.focus ? l : x)); const d = l.score - look.score
      const head = changed.length ? `Cambio ${list(changed.map(([a, b]) => `${lower(a.name)} por ${lower(b.name)}`))} y mantengo el resto.` : ''
      const verdict = !changed.length ? '' : d > 0.02 ? 'De hecho, mejora el conjunto.' : d < -0.05 ? `Te soy sincero: pierde algo. ${[...l.parts].sort((a, b) => a.value - b.value)[0]!.note}.` : 'El equilibrio se mantiene.'
      return { text: [head, ...notes, verdict, l.why].filter(Boolean).join(' '), looks, focus: s.focus, context, constraints, engine: 'local' }
    }
  }
  const looks = threeLooks(input)
  if (!looks.length) { const m = missingPieces(w.garments, context); return { text: [...notes, m.length ? `Con lo que hay en tu armario no puedo cerrar un conjunto: falta ${list(m)}. Añádelo o mira Descubrir y lo resolvemos.` : 'Con esas condiciones me quedo sin combinaciones. Suelta alguna y vuelvo a intentarlo.'].join(' '), looks: [], focus: 0, context, constraints, engine: 'local' } }
  const focus = Math.max(0, looks.findIndex((l) => l.kind === (constraints.creativity ? 'diferente' : 'mejor'))); const f = looks[focus]!
  const heard: string[] = []; if (p.occasion) heard.push(OCCASION[context.occasion].phrase); if (p.temp !== null || p.rain !== null) heard.push(`${Math.round(context.weather.temp)}°${context.weather.rain >= 50 ? ' con lluvia' : ''}`); if (p.formalityCap) heard.push('elegante, sin pasarse')
  const open = s.context && !p.isNew ? (p.formalityDelta > 0 ? 'Subo un punto la formalidad.' : p.formalityDelta < 0 ? 'Lo relajo.' : p.styles.length ? `Lo llevo hacia ${STYLE[p.styles[0]!].label.toLowerCase()}.` : p.creativity ? 'Vamos a arriesgar un poco.' : 'Ajustado.') : heard.length ? `${cap(list(heard))}. Entendido.` : 'Esto es lo que haría hoy con tu armario.'
  const unknown = p.understood.length === 0 && s.context ? 'No he captado un cambio concreto, así que te doy otra lectura de lo mismo. Puedes decirme una prenda, un color o «más elegante».' : ''
  return { text: [unknown || open, ...notes, `Mi elección: ${names(f.ids)}. ${f.why}`, f.gaps[0] && !f.gaps[0].startsWith('Sin accesorios') ? f.gaps[0] : ''].filter(Boolean).join(' '), looks, focus, context, constraints, engine: 'local' }
}
/** Convierte ids propuestos por una IA externa en looks verificados: descarta lo que no exista en el armario. */
export function verifyLooks(ids: string[][], w: World, ctx: LookContext): Look[] {
  const input = engineInput(w, ctx, emptyConstraints()); const kinds = ['segura', 'mejor', 'diferente'] as const
  return ids.map((l) => [...new Set(l)].map((id) => w.garments.find((g) => g.id === id)).filter((g): g is Garment => !!g)).filter((items) => items.length >= 2).slice(0, 3).map((items, i) => ({ ...evaluate(items, input), kind: kinds[i] }))
}
export { compose, explain }
