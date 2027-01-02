import { describe, expect, it } from 'vitest'
import { capsule } from '../server/catalog'
import { computeDna, feedbackFrom } from '../shared/engine/dna'
import { defaultContext, threeLooks } from '../shared/engine/looks'
import { buildBudget } from '../shared/engine/shop'
import { emptyConstraints, engineInput, type World } from '../shared/engine/stylist'
import { planTrip } from '../shared/engine/trip'
import { inferWearable } from '../shared/engine/infer'
import { parseRequest } from '../shared/engine/parse'
import { demoProducts } from '../server/catalog'
import { slotOf } from '../shared/taxonomy'
import type { OccasionId, Profile } from '../shared/types'
let n = 0; const g = capsule('2027-01-01T00:00:00Z', () => 'g' + n++)
const profile = { name: 'A', styles: ['minimalista', 'contemporaneo'], colors: ['#191919'], avoidColors: [], brands: [], stores: [], fits: ['regular'] } as unknown as Profile
const world = (temp: number, rain = 0): World => ({ profile, garments: g, feedback: [], weather: { temp, rain, wind: 5, source: 'manual', place: null, label: '' } as World['weather'] })
const looks = (o: OccasionId, t: number) => { const w = world(t); return threeLooks(engineInput(w, defaultContext(o, w.weather), emptyConstraints())).map((l) => l.ids.map((i) => g.find((x) => x.id === i)!)) }
describe('motor de estilo', () => {
  it('da tres propuestas distintas y completas', () => { const l = looks('diario', 18); expect(l).toHaveLength(3); expect(new Set(l.map((x) => x.map((i) => i.id).sort().join())).size).toBe(3); for (const x of l) { const s = x.map((i) => slotOf(i.category)); expect(s).toContain('shoes'); expect(s.includes('onepiece') || (s.includes('top') && s.includes('bottom'))).toBe(true) } })
  it('abriga cuando hace frío y no cuando hace calor', () => { for (const l of looks('diario', 3)) expect(l.some((i) => slotOf(i.category) === 'outer')).toBe(true); for (const l of looks('diario', 30)) expect(l.some((i) => slotOf(i.category) === 'outer')).toBe(false) })
  it('no lleva camiseta ni zapatillas a una boda', () => { for (const t of [8, 20, 30]) for (const l of looks('boda', t)) expect(l.some((i) => ['camiseta', 'zapatillas', 'sudadera'].includes(i.category))).toBe(false) })
  it('el ADN aprende de lo que gusta', () => { const a = computeDna(profile, [], []); const bomber = g.find((x) => x.shape === 'bomber')!; const f = Array.from({ length: 12 }, (_, i) => ({ id: 'f' + i, kind: 'like' as const, target: 'garment' as const, refId: bomber.id, createdAt: new Date().toISOString(), ...feedbackFrom([bomber]) })); const b = computeDna(profile, [], f); const u = (d: typeof a) => d.styles.find((s) => bomber.tags.includes(s.id) && !profile.styles.includes(s.id))?.pct ?? 0; expect(u(b)).toBeGreaterThan(u(a)) })
  it('respeta el presupuesto total', () => { for (const max of [150, 250, 400]) { const b = buildBudget(demoProducts, max, 'cena', computeDna(profile, [], [])); if (b) expect(b.items.reduce((a, x) => a + x.price!, 0)).toBeLessThanOrEqual(max) } expect(buildBudget(demoProducts, 400, 'cena', computeDna(profile, [], []))).not.toBeNull() })
  it('la maleta no supera el número de prendas ni se queda sin looks', () => { const r = planTrip({ destination: 'Lisboa', from: '2027-02-05', to: '2027-02-08', tempMin: 9, tempMax: 16, rain: false, activities: ['diario', 'cena'], maxPieces: 8 }, world(12)); expect(r.trip.pieceIds.length).toBeLessThanOrEqual(8); expect(r.trip.days).toHaveLength(4) })
  it('entiende peticiones en español', () => { const p = parseRequest('Tengo una cena y hace 10 grados, sin botas y por menos de 100 €'); expect(p).toMatchObject({ occasion: 'cena', temp: 10, budget: 100 }); expect(p.rejects[0]?.category).toBe('botas') })
  it('clasifica nombres de producto en español e inglés', () => { for (const [t, c] of [["Men's Black Leather Sneakers", 'zapatillas'], ['Wool overcoat in camel', 'abrigo'], ['Vestido midi satinado', 'vestido'], ['Oxford shirt', 'camisa'], ['Slim jeans', 'vaquero'], ['Crew neck sweater', 'punto'], ['Abrigo de paño', 'abrigo']] as const) expect([t, inferWearable(t, null).category]).toEqual([t, c]); expect(inferWearable('Taza de cerámica', null).certain).toBe(false) })
  it('el catálogo de muestra nunca se hace pasar por real', () => { for (const p of demoProducts) { expect(p.source).toBe('demo'); expect([p.brand, p.store, p.url]).toEqual([null, null, null]) } })
})
