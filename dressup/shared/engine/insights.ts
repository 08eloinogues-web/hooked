import { colorDistance } from '../color'
import { slotOf } from '../taxonomy'
import type { Garment, Outfit, WearLog, Weather } from '../types'

export function wardrobeStats(g: Garment[], outfits: Outfit[], wears: WearLog[], now = Date.now()) {
  const core = g.filter((x) => slotOf(x.category) !== 'accessory'); const most = [...g].filter((x) => x.wearCount > 0).sort((a, b) => b.wearCount - a.wearCount).slice(0, 4)
  const idle = core.filter((x) => now - Date.parse(x.lastWorn ?? x.createdAt) > 30 * 864e5 || x.wearCount === 0).sort((a, b) => a.wearCount - b.wearCount).slice(0, 6)
  const combo = new Map<string, number>(); for (const w of wears) { const k = [...w.garmentIds].sort().join('|'); combo.set(k, (combo.get(k) ?? 0) + 1) }
  const used = new Set(wears.filter((w) => now - Date.parse(w.date) < 30 * 864e5).flatMap((w) => w.garmentIds))
  const value = g.reduce((s, x) => s + (x.price ?? 0), 0), priced = g.filter((x) => x.price !== null).length
  const t = core.filter((x) => slotOf(x.category) === 'top').length, b = core.filter((x) => slotOf(x.category) === 'bottom').length, s = Math.max(1, core.filter((x) => slotOf(x.category) === 'shoes').length), o = core.filter((x) => slotOf(x.category) === 'outer').length, d = core.filter((x) => slotOf(x.category) === 'onepiece').length
  return { total: g.length, most, idle, usage: g.length ? used.size / g.length : 0, favorites: outfits.filter((x) => x.favorite).length, topCombo: [...combo].sort((a, c) => c[1] - a[1])[0] ?? null, value, priced, combinations: (t * b + d) * s * (o + 1) }
}
/** Estimación estacional cuando no hay proveedor de clima: se etiqueta siempre como estimación. */
export function seasonalWeather(now = new Date(), south = false): Weather {
  const m = now.getMonth() + now.getDate() / 31; const phase = Math.cos(((m - 6.7 + (south ? 6 : 0)) / 12) * 2 * Math.PI); return { temp: Math.round(16 + phase * 10), rain: 20, wind: 8, source: 'estacional', place: null, label: 'Media de la estación' }
}
export interface ChallengeDef { id: string; title: string; line: string; goal: number; progress: (c: { wears: WearLog[]; garments: Garment[]; outfits: Outfit[]; since: number }) => number }
const uniq = (a: string[]) => new Set(a).size
export const CHALLENGES: ChallengeDef[] = [
  { id: 'rescate', title: 'El rescate', line: 'Lleva tres prendas que no te hayas puesto en el último mes.', goal: 3, progress: ({ wears, since }) => { const w = wears.filter((x) => Date.parse(x.createdAt) >= since); return uniq(w.flatMap((x) => x.garmentIds.filter((id) => !wears.some((o) => Date.parse(o.createdAt) < since && since - Date.parse(o.date) < 30 * 864e5 && o.garmentIds.includes(id))))) } },
  { id: 'una-tres', title: 'Una prenda, tres vidas', line: 'Lleva la misma prenda en tres looks distintos.', goal: 3, progress: ({ wears, since }) => { const m = new Map<string, Set<string>>(); for (const w of wears) if (Date.parse(w.createdAt) >= since) for (const id of w.garmentIds) { const s = m.get(id) ?? new Set(); s.add([...w.garmentIds].sort().join()); m.set(id, s) } return Math.max(0, ...[...m.values()].map((s) => s.size)) } },
  { id: 'columna', title: 'Columna de color', line: 'Lleva un look donde arriba y abajo compartan tono.', goal: 1, progress: ({ wears, garments, since }) => wears.filter((w) => Date.parse(w.createdAt) >= since).filter((w) => { const g = garments.filter((x) => w.garmentIds.includes(x.id)); const t = g.find((x) => slotOf(x.category) === 'top'), b = g.find((x) => slotOf(x.category) === 'bottom'); return t && b && colorDistance(t.color, b.color) < 0.14 }).length },
  { id: 'cinco', title: 'Cinco días, cinco looks', line: 'Registra cinco looks distintos.', goal: 5, progress: ({ wears, since }) => uniq(wears.filter((w) => Date.parse(w.createdAt) >= since).map((w) => [...w.garmentIds].sort().join())) },
  { id: 'editor', title: 'Ojo de editor', line: 'Guarda tres conjuntos que mezclen formalidades.', goal: 3, progress: ({ outfits, garments, since }) => outfits.filter((o) => Date.parse(o.createdAt) >= since).filter((o) => { const f = garments.filter((g) => o.garmentIds.includes(g.id) && slotOf(g.category) !== 'accessory').map((g) => g.formality); return f.length > 1 && Math.max(...f) - Math.min(...f) >= 1.5 }).length },
]
