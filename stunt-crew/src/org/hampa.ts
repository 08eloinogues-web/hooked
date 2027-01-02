/** Las organizaciones de Villagrís y lo que la policía sabe: quién es quién, dónde manda cada una y qué se guarda de todo ello.
 *  Aquí solo hay datos y su forma; lo que pasa con ellos está en `bandas.ts`. Ficción de principio a fin. */
import type { BarrioId, PersonId } from './catalog';

export type BandaId = 'salitre' | 'novena' | 'orvalle';
export const BANDA_IDS: BandaId[] = ['salitre', 'novena', 'orvalle'];
export interface Banda {
  id: BandaId; name: string; corto: string; text: string; modo: string; /** color de su emblema, su mancha en el mapa y su ficha */ color: string; marca: string; jefe: PersonId; mano: PersonId; gente: PersonId[]; casa: BarrioId; /** influencia de partida */ inf: Partial<Record<BarrioId, number>>;
  /** de 0 a 1: con qué facilidad llegan a las manos, cuánto pesa la palabra dada y cuánto les gusta pasar desapercibidos */ agresiva: number; formal: number; discreta: number; /** dónde se reúnen y por dónde entran */ sede: [number, number]; nombreSede: string; horas: [number, number]; gremio: string;
}
export const BANDAS: Record<BandaId, Banda> = {
  salitre: { id: 'salitre', name: 'Los Salitre', corto: 'Salitre', color: '#4f8f96', marca: 'ancla', jefe: 'casilda', mano: 'bastian', gente: ['casilda', 'bastian', 'milo', 'noa'], casa: 'muelle', inf: { muelle: 62, centro: 14, plaza: 10 }, agresiva: 0.3, formal: 0.95, discreta: 0.5, sede: [-12.6, 78.4], nombreSede: 'la dársena', horas: [8, 25], gremio: 'Carga y descarga', text: 'Familias del puerto. Mueven lo que entra y lo que sale, y no firman nada: con la palabra les basta.', modo: 'Organizados. Si cumples, cumplen. Si fallas, no lo olvidan.' },
  novena: { id: 'novena', name: 'La Novena', corto: 'Novena', color: '#a8432f', marca: 'nueve', jefe: 'dario', mano: 'kira', gente: ['dario', 'kira', 'tano', 'leon'], casa: 'poligono', inf: { poligono: 58, plaza: 18, centro: 12 }, agresiva: 0.9, formal: 0.35, discreta: 0.1, sede: [3.4, 15.6], nombreSede: 'el patio de la Nueve', horas: [10, 28], gremio: 'Naves y transporte', text: 'Salieron de la nave nueve del polígono, la que ardió. Cobran por que no ardan las demás.', modo: 'Agresivos. Respetan a quien les planta cara y se comen a quien duda.' },
  orvalle: { id: 'orvalle', name: 'Casa Orvalle', corto: 'Orvalle', color: '#8d7599', marca: 'llave', jefe: 'regina', mano: 'victor', gente: ['regina', 'victor', 'celeste', 'hilario'], casa: 'ensanche', inf: { ensanche: 64, plaza: 16, afueras: 24 }, agresiva: 0.12, formal: 0.7, discreta: 0.95, sede: [77.2, -60.2], nombreSede: 'la antigua notaría', horas: [9, 26], gremio: 'Favores y locales', text: 'Un despacho sin placa en la puerta. Compran deudas, contratos y personas, por ese orden.', modo: 'Discretos. Nunca levantan la voz: te quitan el cliente y te dan los buenos días.' },
};
const DE = new Map<string, BandaId>(BANDA_IDS.flatMap((b) => BANDAS[b].gente.map((g) => [g, b] as [string, BandaId])));
export const bandaDe = (id: string): BandaId | '' => DE.get(id) ?? '';
export const GENTE_BANDA = [...DE.keys()] as PersonId[];
export const AGENTES: PersonId[] = ['robles', 'medina', 'ferrer', 'luque']; export const esPolicia = (id: string) => id === 'ledesma' || AGENTES.includes(id as PersonId);
/** Lo que se piensa de cada cual antes de que llegues tú. */
export const LAZOS_0: Record<string, number> = { 'novena|salitre': -38, 'orvalle|salitre': 12, 'novena|orvalle': -8 };
export const parB = (a: BandaId, b: BandaId) => (a < b ? `${a}|${b}` : `${b}|${a}`);

// ------------------------------------------------------------------ trabajos
export type Faena = 'recoger' | 'llevar' | 'recuperar' | 'mediar' | 'presentar' | 'influir' | 'plantar';
export const FAENAS: Record<Faena, { name: string; dif: 1 | 2 | 3; text: string }> = {
  recoger: { name: 'Recoger un bulto', dif: 1, text: 'Está donde te digan. Lo traes cerrado.' }, llevar: { name: 'Llevar un bulto', dif: 1, text: 'De una mano a otra, sin abrirlo.' }, recuperar: { name: 'Recuperar algo suyo', dif: 3, text: 'Lo tiene gente de otra casa. No lo va a soltar por las buenas.' },
  mediar: { name: 'Mediar en una disputa', dif: 2, text: 'Dos organizaciones, un asunto y nadie que quiera ceder primero.' }, presentar: { name: 'Presentar a un contacto', dif: 2, text: 'Quieren sentarse con alguien que tú conoces.' }, influir: { name: 'Hacerse ver', dif: 2, text: 'Pasar por un barrio y hablar con la gente en su nombre.' }, plantar: { name: 'Plantar cara', dif: 3, text: 'Hay gente de otra casa donde no debe. Que se vayan.' } };
export interface Trabajo { n: number; b: BandaId; k: Faena; /** contra quién, o con quién */ r: BandaId | ''; who: PersonId; /** persona a la que hay que ver */ con: PersonId | ''; barrio: BarrioId; /** dónde está el bulto */ de: [number, number] | null; paga: number; dia: number; hasta: number; fase: 0 | 1 | 2; /** con quién se ha hablado ya */ hecho: PersonId[] }
// ------------------------------------------------------------------ estado
export interface EstadoBanda { /** de -100 a 100: qué les pareces */ rel: number; /** de 0 a 100: cuánto se fían */ conf: number; inf: Record<BarrioId, number>; caja: number; /** ya te has presentado */ sabe: boolean; hechos: number; rotos: number; /** día hasta el que no hay pelea */ tregua: number; mem: { d: number; t: string; v: number }[] }
export interface Incidente { d: number; m: number; k: 'disparos' | 'agresion' | 'registro' | 'fuga' | 'detencion' | 'arma' | 'soborno'; l: string; b: BarrioId }
export interface Ley { inc: Incidente[]; det: number; /** último día con detención */ ult: number; /** cuánto vigilan cada barrio, de 0 a 100 */ zonas: Record<BarrioId, number>; /** agentes que te conocen la cara */ caras: PersonId[] }
export interface Hampa { b: Record<BandaId, EstadoBanda>; lazos: Record<string, number>; /** para quién trabajas de forma fija */ con: BandaId | ''; trabajo: Trabajo | null; ofertas: Trabajo[]; /** clientes a los que otra casa ronda o ya se ha llevado */ clientes: Partial<Record<PersonId, { b: BandaId; d: number; e: 'tentado' | 'perdido' }>>; ley: Ley; /** lo que ha ido pasando, lo último primero */ su: { d: number; m: number; k: string; b: BarrioId; t: string; c?: BandaId[] }[]; n: number }
const BARRIOS_0: BarrioId[] = ['centro', 'plaza', 'poligono', 'ensanche', 'muelle', 'afueras'];
const todos = (v = 0) => Object.fromEntries(BARRIOS_0.map((b) => [b, v])) as Record<BarrioId, number>;
const BANDA_0 = (b: BandaId): EstadoBanda => ({ rel: 0, conf: 0, inf: { ...todos(), ...BANDAS[b].inf }, caja: b === 'orvalle' ? 5200 : b === 'salitre' ? 3600 : 2400, sabe: false, hechos: 0, rotos: 0, tregua: 0, mem: [] });
export const LEY_0 = (): Ley => ({ inc: [], det: 0, ult: 0, zonas: todos(8), caras: [] });
export const HAMPA = (): Hampa => ({ b: Object.fromEntries(BANDA_IDS.map((b) => [b, BANDA_0(b)])) as Record<BandaId, EstadoBanda>, lazos: { ...LAZOS_0 }, con: '', trabajo: null, ofertas: [], clientes: {}, ley: LEY_0(), su: [], n: 0 });
/** Lo guardado, limpio de lo que no cuadre: una partida antigua empieza con todo el mundo en su sitio. */
export function saneaHampa(h: unknown, persona: (id: string) => boolean): Hampa {
  const f = HAMPA(); if (!h || typeof h !== 'object') return f; const s = h as Partial<Hampa>, num = (v: unknown, d: number, a = -100, b = 100) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v as number)) : d), arr = <T,>(v: T[] | undefined) => (Array.isArray(v) ? v.filter(Boolean) : []), map = (o: Record<BarrioId, number> | undefined, d: Record<BarrioId, number>) => Object.fromEntries(BARRIOS_0.map((b) => [b, num(o?.[b], d[b], 0)])) as Record<BarrioId, number>, ok = (t: Trabajo | null | undefined) => (t && t.b in BANDAS && t.k in FAENAS && persona(t.who) && (!t.con || persona(t.con)) && Number.isFinite(t.paga) ? { ...t, hecho: arr(t.hecho) } : null);
  for (const b of BANDA_IDS) { const q = s.b?.[b], d = f.b[b]; if (q) f.b[b] = { rel: num(q.rel, 0), conf: num(q.conf, 0, 0), inf: map(q.inf, d.inf), caja: num(q.caja, d.caja, 0, 1e6), sabe: !!q.sabe, hechos: num(q.hechos, 0, 0, 1e5), rotos: num(q.rotos, 0, 0, 1e5), tregua: num(q.tregua, 0, 0, 1e5), mem: arr(q.mem).slice(0, 12) }; }
  for (const k of Object.keys(f.lazos)) f.lazos[k] = num(s.lazos?.[k], f.lazos[k]); const L = s.ley; f.ley = { inc: arr(L?.inc).slice(0, 30), det: num(L?.det, 0, 0, 1e5), ult: num(L?.ult, 0, 0, 1e6), zonas: map(L?.zonas, f.ley.zonas), caras: arr(L?.caras).filter(persona) };
  return { ...f, con: s.con && s.con in BANDAS ? s.con : '', trabajo: ok(s.trabajo), ofertas: arr(s.ofertas).map(ok).filter((t): t is Trabajo => !!t).slice(0, 6), clientes: Object.fromEntries(Object.entries(s.clientes ?? {}).filter(([k, v]) => persona(k) && v && v.b in BANDAS && (v.e === 'tentado' || v.e === 'perdido'))), su: arr(s.su).slice(0, 24), n: num(s.n, 0, 0, 1e9) };
}
