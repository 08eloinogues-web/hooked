/** Cómo habla cada cual: su voz, sus muletillas y nada repetido hasta que se han gastado las demás frases. Lo que se trata con quien juega es siempre negocio; de eso se ocupan Comercio, cara a cara, y Contacto, por teléfono. */
import { NAMES, PRODUCTS, type PersonId } from '../org/catalog';
import { org } from '../org/org';
import type { Gesture } from '../play/Cast';
import { PERSONAS } from './Persona';
import { plan } from './Rutina';
import { etapa, ficha, importante, pon, usted, vida } from './Vida';

const cifra = (t: string) => { let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return h >>> 0; };
/** Elige la frase que lleve más tiempo sin decir. */
export function una(id: PersonId, L: readonly string[]): string { const u = ficha(id).u, libres = L.filter((t) => !u.includes(cifra(t))), P = libres.length ? libres : [...L].sort((a, b) => u.lastIndexOf(cifra(a)) - u.lastIndexOf(cifra(b))).slice(0, Math.ceil(L.length / 2)); const t = P[Math.floor(Math.random() * P.length)] ?? ''; pon(id, { u: [...u.filter((q) => q !== cifra(t)), cifra(t)].slice(-48) }); return t; }
/** [tú|usted], {mi nombre} y género de quien habla (@). */
export const voz = (id: PersonId, t: string) => { const us = usted(id); return t.replace(/\[([^|\]]*)\|([^\]]*)\]/g, (_, a, b) => (us ? b : a)).replace(/@/g, PERSONAS[id].mujer ? 'a' : 'o').replace(/\s+/g, ' ').trim(); };
/** Una frase suelta al cruzarse, sin pararse. Quien te compra pregunta; quien no, apenas saluda. */
export function alPasar(id: PersonId): { t: string; cara: string; g: Gesture | '' } | null {
  const e = etapa(id), r = PERSONAS[id].r, m = importante(id, 7), c = ficha(id).com, d = org.get().day, f = [...(c?.pro ?? [])].sort((a, b) => b.v - a.v)[0]; if (e === 'desconocido') return null; if (e === 'enfrentado' || (c && c.sat >= 0 && c.sat < 28)) return r.temperamento > 0.45 ? { t: voz(id, una(id, ['Contigo ya he terminado de hacer tratos.', 'Ni me ofrezcas nada.', 'El dinero, primero. Luego hablamos.'])), cara: 'enfado', g: '' } : null; if (m?.k === 'vio' && m.q === 'tiro' && d - m.d < 2) return { t: voz(id, una(id, ['Por favor, no te acerques.', 'Yo no he visto nada. Nada.'])), cara: 'miedo', g: '' };
  if (c?.pide?.ok) return { t: voz(id, una(id, ['¿Lo llevas encima?', '¿Traes lo mío?'])), cara: 'alegre', g: 'hail' }; if (c?.ops.length) return { t: voz(id, una(id, ['¿Hoy llevas algo?', 'Luego te busco. Me queda poco.', 'Si tienes de lo mío, avísame.', 'Guárdame algo.'])), cara: 'alegre', g: r.sociable > 0.4 ? 'hail' : '' }; if (f && f.v >= 55) return { t: voz(id, una(id, [`¿Te queda ${PRODUCTS[f.p].name}?`, 'Lo del otro día tenía buena pinta.'])), cara: 'alegre', g: '' }; if (c?.ref?.bien) return { t: voz(id, `Te conozco de oídas. ${NAMES[c.ref.id].name.split(' ')[0]} habla bien de ti.`), cara: 'duda', g: '' };
  return Math.random() < 0.12 + r.amable * 0.3 && !c?.hoy[2] ? { t: voz(id, una(id, ['Buenas.', 'Hola.'])), cara: '', g: '' } : null;
}
/** Dónde y cuándo podría recoger algo, según lo que ya tiene hoy y mañana. */
export function planCita(id: PersonId): { d: number; m: number; x: number; z: number; n: string }[] | null { const s = org.get(), L = plan(id).filter((t) => !t.casa && !t.vuelta && t.nombre && !['puesto', 'cita'].includes(t.en) && !t.con), out: { d: number; m: number; x: number; z: number; n: string }[] = []; if (!L.length || vida().citas.filter((c) => c.e === 'pendiente').length >= 4) return null; for (const d of [s.day, s.day + 1]) for (const t of L) { const m = Math.round(((t.de - 8) * 60 + 60) / 30) * 30; if (m > 1020 || (d === s.day && m < s.min + 150)) continue; if (out.some((o) => o.d === d && o.n === t.nombre)) continue; out.push({ d, m, x: Math.round(t.x * 10) / 10, z: Math.round(t.z * 10) / 10, n: t.nombre }); } return out.length ? out.slice(0, 3) : null; }

