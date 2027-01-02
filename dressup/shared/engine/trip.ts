import { slotOf } from '../taxonomy'
import type { Garment, OccasionId, Trip } from '../types'
import { compose, defaultContext, missingPieces, type EngineInput } from './looks'
import { engineInput, emptyConstraints, type World } from './stylist'

export interface TripInput { destination: string; from: string; to: string; tempMin: number; tempMax: number; rain: boolean; activities: OccasionId[]; maxPieces: number }
export function planTrip(t: TripInput, w: World): { trip: Omit<Trip, 'id' | 'createdAt'>; warnings: string[] } {
  const n = Math.max(1, Math.min(21, Math.round((Date.parse(t.to) - Date.parse(t.from)) / 864e5) + 1)); const acts = t.activities.length ? t.activities : (['diario'] as OccasionId[])
  const pieces = new Set<string>(), used = new Map<string, number>(), days: Trip['days'] = [], warnings: string[] = []; const by = new Map(w.garments.map((g) => [g.id, g]))
  const core = (items: Garment[]) => items.filter((i) => slotOf(i.category) !== 'accessory')
  for (let d = 0; d < n; d++) {
    const date = new Date(Date.parse(t.from) + d * 864e5).toISOString().slice(0, 10); const occasion = d === 0 && n > 2 ? 'viaje' : acts[(d - (n > 2 ? 1 : 0) + acts.length) % acts.length]!
    const ctx = defaultContext(occasion, { temp: (t.tempMin + t.tempMax) / 2, rain: t.rain ? 70 : 10, wind: 8, source: 'manual', place: t.destination, label: '' }, 12)
    const inp: EngineInput<Garment> = engineInput(w, ctx, emptyConstraints()); const all = compose(inp, 400)
    const scored = all.map((r) => { const c = core(r.items); const fresh = c.filter((i) => !pieces.has(i.id)).length; const rep = c.reduce((s, i) => s + (slotOf(i.category) === 'top' || slotOf(i.category) === 'onepiece' ? (used.get(i.id) ?? 0) * 0.16 : 0), 0); const dup = days.some((x) => c.every((i) => x.garmentIds.includes(i.id))) ? 0.25 : 0; return { c, fresh, v: r.score - fresh * 0.045 - rep - dup } }).filter((x) => pieces.size + x.fresh <= t.maxPieces).sort((a, b) => b.v - a.v)
    const pick = scored[0]; if (!pick) { if (!all.length) break; continue }
    pick.c.forEach((i) => { pieces.add(i.id); used.set(i.id, (used.get(i.id) ?? 0) + 1) }); days.push({ date, occasion, garmentIds: pick.c.map((i) => i.id) })
  }
  const miss = missingPieces(w.garments, defaultContext('viaje', { temp: t.tempMin, rain: t.rain ? 70 : 0, wind: 5, source: 'manual', place: null, label: '' })); if (miss.length) warnings.push(`En tu armario falta ${miss.join(' y ')} para este viaje.`)
  if (t.rain && ![...pieces].some((id) => by.get(id)?.waterproof)) warnings.push('Se espera lluvia y ninguna prenda de la maleta es impermeable.')
  if (days.length < n) warnings.push(`Con ${t.maxPieces} prendas cubro ${days.length} de ${n} días. Amplía el límite o repite looks.`)
  return { trip: { ...t, pieceIds: [...pieces], days }, warnings }
}
