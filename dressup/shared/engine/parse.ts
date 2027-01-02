import { PALETTE } from '../color'
import type { CategoryId, OccasionId, Slot, StyleId } from '../types'

/** Comprensión de peticiones en español (y palabras clave en inglés) sin servicios externos. */
export interface Parsed {
  occasion: OccasionId | null; formalityDelta: number; formalityCap: number | null; temp: number | null; rain: number | null; wind: boolean
  time: 'mañana' | 'tarde' | 'noche' | null; styles: StyleId[]; creativity: number
  wants: { category: CategoryId | null; slot: Slot | null; color: string | null; text: string }[]
  rejects: { category: CategoryId | null; slot: Slot | null; color: string | null; text: string }[]
  warmer: number; budget: number | null; pick: number | null; why: boolean; isNew: boolean; thanks: boolean; place: string | null; understood: string[]
}
export const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/(?!ñ)[\u0300-\u036f]/g, '').replace(/[¿?¡!.,;:()«»"]/g, ' ').replace(/\s+/g, ' ').trim()
const OCC: [RegExp, OccasionId][] = [
  [/\bboda|bautizo|comunion|wedding\b/, 'boda'], [/\bcita\b|\bdate\b|primera cita/, 'cita'], [/\bcena|cenar|restaurante|dinner\b/, 'cena'], [/\bfiesta|discoteca|copas|salir de noche|salgo|cumpleanos|party|concierto\b/, 'fiesta'],
  [/\btrabaj|oficina|reunion|entrevista|presentacion|office|work\b/, 'trabajo'], [/\buniversidad|clase|campus|facultad|uni\b/, 'universidad'], [/\bviaje|viajar|avion|vuelo|aeropuerto|travel\b/, 'viaje'], [/\bdeporte|gimnasio|correr|entrenar|gym\b/, 'deporte'], [/\bgala|evento|graduacion|opera|teatro|inauguracion\b/, 'especial'], [/\bdiario|pasear|paseo|recados|comer con|cafe|hoy|normal\b/, 'diario'],
]
const STY: [RegExp, StyleId][] = [
  [/minimal/, 'minimalista'], [/urban|street|callejer/, 'urbano'], [/smart casual|elegante informal|arreglad/, 'elegante-informal'], [/contempor|modern|actual/, 'contemporaneo'], [/clasic|atemporal/, 'clasico'], [/deportiv|sport/, 'deportivo'], [/lujo|quiet luxury|old money|sofisticad/, 'lujo-informal'], [/vintage|retro/, 'vintage'], [/vanguard|atrevid|arriesgad|experimental/, 'vanguardista'],
]
const CATS: [RegExp, CategoryId | null, Slot | null][] = [
  [/camisetas?|t-?shirt/, 'camiseta', null], [/camisas?\b/, 'camisa', null], [/hoodies?|capucha/, 'hoodie', null], [/sudaderas?/, 'sudadera', null], [/jersey(s|es)?|punto|cuello alto|cuello vuelto/, 'punto', null], [/americanas?|blazers?|chaquetas?|bomber|cazadoras?|sobrecamisas?/, 'chaqueta', null], [/abrigos?|gabardinas?/, 'abrigo', null],
  [/vaqueros?|jeans|tejanos?/, 'vaquero', null], [/pantalon corto|pantalones cortos|shorts?|bermudas?/, 'short', null], [/pantalon(es)?/, null, 'bottom'], [/faldas?/, 'falda', null], [/vestidos?/, 'vestido', null], [/zapatillas?|deportivas|sneakers?/, 'zapatillas', null], [/botas?|botines?/, 'botas', null], [/mocasin(es)?|zapatos?/, 'zapatos', null], [/calzado/, null, 'shoes'], [/relojes?|reloj/, 'reloj', null], [/bolsos?/, 'bolso', null], [/accesorios?|bufandas?|cinturon(es)?|gafas/, 'accesorio', null],
]
const COLS: [RegExp, string][] = [
  [/negr[oa]s?/, 'Negro'], [/antracita|gris oscuro/, 'Antracita'], [/gris(es)?/, 'Gris'], [/blanc[oa]s?/, 'Blanco'], [/crud[oa]s?|crema|marfil/, 'Crudo'], [/arena|beige|beis/, 'Arena'], [/camel/, 'Camel'], [/marron(es)?/, 'Marrón'], [/chocolate/, 'Chocolate'], [/azul(es)? marino|marino/, 'Azul marino'], [/celeste|azul claro/, 'Celeste'], [/azul(es)?/, 'Azul denim'], [/oliva|caqui/, 'Verde oliva'], [/verdes?/, 'Verde'], [/burdeos|granate|vino/, 'Burdeos'], [/roj[oa]s?/, 'Rojo'], [/terracota|teja/, 'Terracota'], [/rosas?/, 'Rosa'], [/mostaza/, 'Mostaza'], [/amarill[oa]s?/, 'Amarillo'], [/lila|morad[oa]/, 'Lila'],
]
const hexOf = (n: string) => PALETTE.find((p) => p.name === n)!.hex

export function parseRequest(text: string): Parsed {
  const t = ' ' + norm(text) + ' '; const u: string[] = []
  const r: Parsed = { occasion: null, formalityDelta: 0, formalityCap: null, temp: null, rain: null, wind: false, time: null, styles: [], creativity: 0, wants: [], rejects: [], warmer: 0, budget: null, pick: null, why: false, isNew: false, thanks: false, place: null, understood: u }
  for (const [re, o] of OCC) if (re.test(t)) { r.occasion = o; if (!(o === 'diario' && !/diario|paseo|pasear|recados|cafe/.test(t))) u.push('ocasión'); break }
  if (/\bnoche\b|esta noche|cena/.test(t)) r.time = 'noche'; else if (/\btarde\b|esta tarde/.test(t)) r.time = 'tarde'; else if (/por la manana|esta manana|desayuno|brunch/.test(t)) r.time = 'mañana'
  // temperatura
  const deg = t.match(/(-?\d{1,2})\s*(°|º|grados)/); if (deg) r.temp = +deg[1]!
  else if (/mucho frio|helad|congel|nieve|nevando/.test(t)) r.temp = 1
  else if (/no hace (mucho )?frio/.test(t)) r.temp = 18
  else if (/hace frio|\bfrio\b|fresc|invierno/.test(t) && !/mas fresc/.test(t)) r.temp = /fresc/.test(t) ? 14 : 7
  else if (/mucho calor|calur|verano/.test(t)) r.temp = 31
  else if (/calor/.test(t)) r.temp = 27
  else if (/templad|primavera|entretiempo/.test(t)) r.temp = 18
  if (r.temp !== null) u.push('clima')
  if (/llov|lluvia|llueve/.test(t) && !/no (va a )?ll(ov|uev)/.test(t)) { r.rain = 85; u.push('lluvia') }
  if (/viento/.test(t)) r.wind = true
  if (/mas abrigad|mas calid|tengo frio|pasar frio/.test(t)) r.warmer = 1; if (/mas fresc|menos abrigad|mas liger|pasar calor/.test(t)) r.warmer = -1
  // formalidad
  if (/mas (elegante|formal|arreglad|vestid)|sube(le)? el nivel/.test(t)) r.formalityDelta += 0.8
  else if (/\belegante|\bformal\b|arreglad/.test(t) && !/(no|sin|menos)( \w+){0,4} (elegante|formal|arreglad)/.test(t)) r.formalityDelta += 0.45
  if (/menos (formal|elegante|arreglad|serio)|mas (informal|casual|relajad|comod)|\bcasual|comod[oa]/.test(t)) r.formalityDelta -= 0.8
  if (/(sin|no) (parecer|ir|ser|resultar)?\s*(demasiado|muy|tan)?\s*(formal|arreglad|elegante|serio)|no (muy|demasiado) formal/.test(t)) { r.formalityCap = 3.7; u.push('matiz de formalidad') }
  if (/black tie|etiqueta|de gala/.test(t)) r.formalityDelta += 1.4
  if (r.formalityDelta) u.push('formalidad')
  for (const [re, s] of STY) if (re.test(t) && !(s === 'elegante-informal' && r.formalityDelta)) { r.styles.push(s); u.push('estética') }
  if (/original|diferente|sorprend|creativ|atrev|arriesg|algo distinto|otra cosa|menos aburrid/.test(t)) { r.creativity = 1; u.push('originalidad') }
  // prendas: se parte la frase en cláusulas para saber qué se pide y qué se rechaza
  const clauses = norm(text.replace(/[.;,!?]/g, ' | ')).split(/\||\bpero\b|\by que\b|\bni\b(?= )/)
  let neg = false
  for (const raw of clauses) {
    const c = ' ' + raw.trim() + ' '; if (c.trim() === '') { neg = false; continue }
    const isNeg = /\bno (quiero|me gusta|me gustan|llevar|uso|me pongo|con|estos?|esos?|esas?|estas?)|\bsin\b|\bquita|\bcambia|\bnada de\b|en vez de|\bodio\b/.test(c) || (neg && !/\b(con|quiero|utiliz|us|pon|prefiero)/.test(c)); neg = /\bno\b/.test(c)
    const color = COLS.find(([re]) => new RegExp('\\b' + re.source + '\\b').test(c))
    const rep = c.match(/(?:en vez de|en lugar de|por) (.+)/); let found = false
    for (const [re, category, slot] of CATS) {
      const m = c.match(new RegExp('\\b(?:' + re.source + ')')); if (!m) continue
      if (category === null && slot === 'bottom' && /pantalon(es)? cortos?/.test(c)) continue
      const e = { category, slot: category === 'zapatos' && !/mocasin/.test(c) && isNeg ? 'shoes' as Slot : slot, color: color ? hexOf(color[1]) : null, text: m[0].trim() }
      if (e.slot === 'shoes') e.category = null
      const inRep = rep && rep[1]!.includes(m[0].trim()) && /vez de|lugar de/.test(c)
      ;(isNeg && !/\bcambia .* por .*/.test(c) ? (inRep || !/vez de|lugar de/.test(c) ? r.rejects : r.wants) : inRep ? r.rejects : r.wants).push(e); found = true; break
    }
    if (!found && color && !/\b(dia|noche) en blanco/.test(c)) (isNeg ? r.rejects : r.wants).push({ category: null, slot: null, color: hexOf(color[1]), text: color[1].toLowerCase() })
  }
  if (r.wants.length) u.push('prendas pedidas'); if (r.rejects.length) u.push('prendas descartadas')
  const b = t.match(/(?:menos de|hasta|maximo|por|presupuesto de|tengo)\s*(\d{2,5})\s*(€|euros|eur)/) ?? t.match(/(\d{2,5})\s*(€|euros)/); if (b) { r.budget = +b[1]!; u.push('presupuesto') }
  if (/\b(primer[oa]?|segur[oa]|opcion 1|la 1)\b/.test(t)) r.pick = 0; else if (/\b(segund[oa]|mejor|opcion 2|la 2)\b/.test(t)) r.pick = 1; else if (/\b(tercer[oa]?|opcion 3|la 3)\b/.test(t)) r.pick = 2
  r.why = /\bpor que\b|explica|razon/.test(t); r.thanks = /^\s*(gracias|perfecto|genial|me encanta|me gusta|vale|ok)\b/.test(t.trim())
  const pl = text.match(/\ben\s+([A-ZÁÉÍÓÚÑ][\wáéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][\wáéíóúñ]+)*)/); if (pl) r.place = pl[1]!
  r.isNew = (r.occasion !== null && r.occasion !== 'diario') || /que me pongo|nuevo look|empez(ar|amos) de nuevo|otro conjunto para|necesito/.test(t)
  return r
}
