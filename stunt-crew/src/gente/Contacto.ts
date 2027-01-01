/** El móvil, desde el otro lado: quién escribe, por qué, y qué pasa si no contestas. Nadie escribe sin motivo, y cada motivo sale de algo que ha ocurrido. */
import { BARRIOS, CONTACTS, NAMES, OBJETOS, type ObjId, type PersonId } from '../org/catalog';
import { clock, knows, org, rel, tell } from '../org/org';
import { ui } from '../game/state';
import { Hilo, hilo, Intento, opciones, planCita, responde, Salida, una, voz } from './Charla';
import { hace } from './Memoria';
import { PERSONAS, suerte, VECINOS } from './Persona';
import { despierto, toca } from './Rutina';
import { acerca, agenda, animo, busca, citaDe, conmueve, cuenta, etapa, ficha, mueve, pon, ponVida, queda, recuerda, reloj, vence, vida } from './Vida';

const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)], nombre = (id: PersonId) => NAMES[id].name.split(' ')[0];
type Motivo = { who: PersonId; /** para no repetirlo */ k: string; /** días que tarda en poder volver */ cada: number; /** urgencia */ w: number; t: () => string; ops?: () => Salida[]; /** prefiere llamar */ llama?: boolean };
/** Con quién tienes el móvil: clientes, equipo y vecinos que te lo han dado. */
export const conMovil = (): PersonId[] => { const s = org.get(); return [...new Set<PersonId>([...agenda(s), ...CONTACTS.map((c) => c.id).filter((id) => knows(id, s)), 'rafa', ...s.staff.map((w) => w.id)])]; };
const di = (id: PersonId, L: string[]) => voz(id, una(id, L));
/** Todos los motivos que hay ahora mismo para escribirte, del más urgente al menos. */
export function motivos(): Motivo[] {
  const s = org.get(), v = vida(), O: Motivo[] = [], ya = (k: string, n: number) => s.day - (v.mot[k] ?? -99) < n;
  for (const id of conMovil()) {
    const f = ficha(id), e = etapa(id), r = PERSONAS[id].r, a = animo(id), c = citaDe(id), h = (m: Motivo) => { if (!ya(m.who + ':' + m.k, m.cada)) O.push(m); };
    if (c && c.d === s.day) { const q = c.m - s.min; if (q > 20 && q < 110) h({ who: id, k: 'cita' + c.n, cada: 9, w: 9, t: () => di(id, [`Acuérdate: a las ${clock(c.m)} en ${c.l}.`, `Sigue en pie lo de ${c.l}, ¿no? A las ${clock(c.m)}.`]), ops: () => [{ text: 'Allí estaré', k: 'gracias', main: true }, { text: 'No voy a poder', k: 'favorNo', a: 'anula' }] }); if (q < -35 && q > -100) h({ who: id, k: 'espera' + c.n, cada: 9, w: 12, llama: true, t: () => di(id, [`Estoy en ${c.l}. ¿Vienes o no?`, `Llevo un rato aquí, en ${c.l}. Dime algo.`]), ops: () => [{ text: 'Voy para allá', k: 'gracias', main: true }, { text: 'No voy a poder', k: 'favorNo', a: 'anula' }] }); }
    if (e === 'distante' || e === 'enfrentado') { const m = busca(id, ['discusion', 'planton', 'fallo', 'rota']); if (m && s.day > m.d && r.amable + r.leal > 0.95) h({ who: id, k: 'paces' + m.d, cada: 6, w: 7, llama: e === 'enfrentado' && r.sociable > 0.5, t: () => di(id, [`He estado pensando en lo de ${hace(m.d, s.day)}. No me gusta cómo quedó.`, `¿Podemos hablar? Lo de ${hace(m.d, s.day)} no me deja tranquil@.`]), ops: () => [{ text: 'Tienes razón. Lo siento', k: 'perdon', main: true }, { text: 'No hay nada que hablar', k: 'borde' }] }); continue; }
    if (f.cer < 20 && !f.mem.some((m) => m.i >= 6)) continue; const gracias = f.mem.find((m) => (m.k === 'cumplida' || m.k === 'regalo') && s.day - m.d === 1), rumor = f.mem.find((m) => m.k === 'oido' && s.day - m.d <= 2 && /^[a-z0-9]+:(golpe|vio|discusion|planton|fallo)/.test(m.q ?? '')), info = f.mem.find((m) => m.k === 'info' && s.day - m.d >= 2), prom = f.mem.find((m) => m.k === 'promesa' && s.day - m.d >= 1), susto = f.mem.find((m) => m.k === 'vio' && m.q === 'tiro' && s.day - m.d <= 1);
    if (susto) h({ who: id, k: 'susto' + susto.d, cada: 9, w: 10, llama: f.cer > 45, t: () => di(id, [`Te vi ${hace(susto.d, s.day)} con esa pistola. ¿En qué andas?`, `No dejo de pensar en lo que vi ${hace(susto.d, s.day)}. Dime que tiene explicación.`]), ops: () => [{ text: 'Siento que tuvieras que verlo', k: 'perdon', main: true }, { text: 'No viste nada', k: 'borde' }] });
    if (gracias) h({ who: id, k: 'gracias' + gracias.d, cada: 9, w: 5, t: () => di(id, [`Todavía me acuerdo de lo de ayer. Gracias otra vez.`, `Que lo sepas: lo de ayer me alegró la semana.`]), ops: () => [{ text: 'No fue nada', k: 'gracias', main: true }, { text: 'Hoy por ti…', k: 'pica' }] });
    if (rumor) h({ who: id, k: 'rumor' + rumor.q, cada: 9, w: 6, t: () => di(id, [`${rumor.t}. ¿Es verdad?`, `Me ha llegado una cosa. ${rumor.t}. Prefiero preguntártelo a ti.`]), ops: () => [{ text: 'Es verdad. Y lo siento', k: 'perdon', main: true }, { text: 'No te creas todo', k: 'contesta', a: 'fia:1' }] });
    if (prom) h({ who: id, k: 'prom' + prom.d, cada: 2, w: 5, t: () => di(id, [`Oye, ¿qué hay de ${prom.t.replace(/^me prometiste traer /, '')}? Sin prisa, pero con ganas.`]), ops: () => [{ text: 'Mañana te lo llevo', k: 'gracias', main: true }, { text: 'No voy a poder', k: 'favorNo', a: 'rompe' }] });
    if (s.control && f.cer > 34 && r.desconfiado < 0.9) h({ who: id, k: 'control', cada: 2, w: 8, llama: f.cer > 70, t: () => di(id, [`Ledesma está parando gente en ${BARRIOS[s.control as keyof typeof BARRIOS].name}. Por si te pilla cerca.`, `No pases por ${BARRIOS[s.control as keyof typeof BARRIOS].name}. Están abriendo bolsas.`]), ops: () => [{ text: 'Te debo una', k: 'gracias', main: true }] });
    if (f.ult && s.day - f.ult >= 3 && f.cer > 28) h({ who: id, k: 'ausencia', cada: 4, w: 4 + Math.min(4, s.day - f.ult - 3), t: () => di(id, [`Hace días que no te veo. ¿Todo bien?`, r.desconfiado > 0.6 ? 'O te ha pasado algo o me evitas. Dime cuál de las dos.' : 'El pueblo es pequeño y aun así no te encuentro.', `${s.day - f.ult} días sin verte el pelo. Luego dirás que soy yo.`]), ops: () => [{ text: 'He tenido lío. ¿Tú qué tal?', k: 'dia', main: true }, { text: '¿Quedamos?', k: 'quedar' }] });
    if (!c && f.cer > 40 && r.sociable > 0.42 && v.citas.filter((q) => q.e === 'pendiente').length < 2 && suerte(id, s.day, 'cita') < 0.3 + r.sociable * 0.35) h({ who: id, k: 'propone', cada: 3, w: 3.5, t: () => { const L = planCita(id); if (!L) return ''; const q = L[0]; return di(id, [`${q.d === s.day ? 'Hoy' : 'Mañana'} estaré en ${q.n}, sobre las ${clock(q.m)}. ¿Te pasas?`, `¿Te hace vernos ${q.d === s.day ? 'hoy' : 'mañana'} a las ${clock(q.m)}, en ${q.n}? Así hablamos.`]); }, ops: () => { const q = planCita(id)?.[0]; return q ? [{ text: 'Allí nos vemos', k: 'cita', a: [q.d, q.m, q.x, q.z, q.n].join('~'), main: true }, { text: 'Hoy no puedo', k: 'favorNo' }] : []; } });
    if (info && f.cer > 30 && r.curioso > 0.45) h({ who: id, k: 'info' + info.q, cada: 30, w: 2.5, t: () => di(id, [`Le he dado vueltas a lo que me contaste, que ${info.t.replace(/^me dijiste que /, '')}. ¿Sigues pensando lo mismo?`]), ops: () => [{ text: 'Lo mismo', k: 'contesta', a: info.q }, { text: 'Cuéntame algo tuyo', k: 'vida', main: true }] });
    if (!a.tuyo && a.k !== 'neutral' && a.i > 0.5 && f.cer > 48) h({ who: id, k: 'dia', cada: 3, w: 2.8, t: () => voz(id, `${a.c.charAt(0).toUpperCase() + a.c.slice(1)}. Necesitaba contárselo a alguien.`), ops: () => (['contento', 'ilusionado'].includes(a.k) ? [{ text: 'Me alegro por ti', k: 'halago', main: true }] : [{ text: 'Si necesitas algo, dímelo', k: 'consuela', main: true }, { text: 'Todo el mundo tiene problemas', k: 'borde' }]) });
  }
  return O.sort((a, b) => b.w - a.w);
}
const apunta = (m: Motivo) => ponVida({ mot: { ...vida().mot, [`${m.who}:${m.k}`]: org.get().day } });

// ------------------------------------------------------------------ llamadas
export interface Llamada { who: PersonId; t: string; ops: Salida[]; desde: number }
let suena: Llamada | null = null; /** lo que hace falta de fuera: descolgar abre la conversación */ export const linea = { descuelga: (_: Llamada) => {}, timbre: () => {}, libre: () => true };
export function llama(m: Motivo) { const t = m.t(); if (!t) return false; suena = { who: m.who, t, ops: m.ops?.() ?? [], desde: Date.now() }; ui.set({ llamada: { who: m.who, n: Date.now() } }); linea.timbre(); return true; }
export function contesta() { const l = suena; if (!l) return; suena = null; ui.set({ llamada: null }); tell(l.who, 'Llamada', { k: 'llamada', read: true }); linea.descuelga(l); }
/** No se ha cogido: queda la perdida, y si era importante lo escribe. */
export function cuelga(rechaza = false) { const l = suena; if (!l) return; suena = null; ui.set({ llamada: null }); tell(l.who, 'Llamada perdida', { k: 'perdida' }); if (rechaza && PERSONAS[l.who].r.temperamento > 0.6) mueve(l.who, { ten: 2 }); tell(l.who, l.t, { ops: l.ops }); }
/** Llamas tú. Puede que esté durmiendo, que no quiera, o que no lo oiga. */
export function marca(id: PersonId): { ok: boolean; t: string } { const e = etapa(id), r = PERSONAS[id].r, t = toca(id).t; if (!despierto()) { pon(id, {}); ponVida({ mot: { ...vida().mot, [`${id}:dormia`]: org.get().day } }); return { ok: false, t: 'No contesta. A estas horas estará durmiendo.' }; } if (e === 'enfrentado') return { ok: false, t: 'Rechaza la llamada.' }; const k = (e === 'distante' ? 0.55 : 0.1) + r.timido * 0.14 + (t?.que === 'trabaja' ? 0.12 : 0) - (ficha(id).cer / 100) * 0.15; if (suerte(id, org.get().day, Math.floor(org.get().min / 45), 'tel') < k) return { ok: false, t: 'Comunica. Prueba más tarde.' }; tell(id, 'Llamada', { k: 'llamada', me: true, read: true }); return { ok: true, t: '' }; }

// ------------------------------------------------------------------ escribirse
const hilos = new Map<PersonId, { h: Hilo; d: number; m: number }>(), escriben = new Set<PersonId>();
export const escribe = (id: PersonId) => escriben.has(id);
const hiloDe = (id: PersonId) => { const s = org.get(), q = hilos.get(id); if (q && q.d === s.day && s.min - q.m < 60) { q.m = s.min; return q.h; } const n = { h: hilo(id, true), d: s.day, m: s.min }; hilos.set(id, n); return n.h; };
/** Lo que se puede contestar: lo que pide el último mensaje o, si no, lo que haya que decirse. */
export const respuestas = (id: PersonId): Salida[] => { const u = org.get().notes.find((n) => n.who === id && !n.k); if (u && !u.me && u.ops?.length) return u.ops as Salida[]; return opciones(hiloDe(id), 3).filter((o) => !['nombre', 'vengo', 'da', 'cafe', 'numero'].includes(o.k)); };
/** Contestas por escrito. La respuesta tarda lo que tarda cada cual. */
export function manda(id: PersonId, o: { text: string; k: Intento; a?: string }, tras?: (t: string) => void) {
  org.set({ notes: org.get().notes.map((n) => (n.who === id ? { ...n, ops: undefined, read: true } : n)) }); tell(id, o.text, { me: true }); const r = PERSONAS[id].r, H = hiloDe(id);
  if (o.a === 'anula') { const c = citaDe(id); if (c) { ponVida({ citas: vida().citas.map((q) => (q.n === c.n ? { ...q, e: 'fallida' } : q)) }); mueve(id, { conf: -1.5, ten: r.temperamento * 8 }); recuerda(id, 'rechazo', `anulaste lo de ${c.l}`, 4); } } else if (o.a === 'rompe') { const f = ficha(id); pon(id, { mem: f.mem.filter((m) => m.k !== 'promesa') }); mueve(id, { conf: -2, ten: 4 }); recuerda(id, 'rota', 'me avisaste de que no podías traérmelo', 4); }
  if (!despierto()) { ponVida({ mot: { ...vida().mot, [`${id}:dormia`]: org.get().day } }); return; } if (etapa(id) === 'enfrentado' && o.k !== 'perdon' && suerte(id, org.get().min, 'visto') < 0.6) return; escriben.add(id); ui.set({ escribe: [...escriben] });
  const T = responde(H, { k: o.k, a: o.a && !['anula', 'rompe'].includes(o.a) ? o.a : undefined }); setTimeout(() => { escriben.delete(id); ui.set({ escribe: [...escriben] }); tell(id, T.t, { ops: T.ops.slice(0, 3), read: ui.get().phone }); tras?.(T.t); }, 900 + T.t.length * 16 + r.paciente * 900);
}

// ------------------------------------------------------------------ el tiempo que pasa
let ultimo = -1, rato = 0, lejos = 0; export const reinicia = () => { ultimo = -1; rato = 30; lejos = 0; hilos.clear(); escriben.clear(); suena = null; };
/** Un paso por segundo de juego. `k` es cuántos minutos han pasado. */
export function pasa(min = 0.9) {
  const s = org.get(); if (!s.met) return; if (suena && Date.now() - suena.desde > 13000) cuelga(); const t = reloj(); if (ultimo < 0 || t < ultimo) ultimo = t; rato -= min;
  if ((lejos -= min) <= 0) { lejos = 25; if (vence()) linea.timbre(); entreEllos(); }
  for (const [k, d] of Object.entries(vida().mot)) if (k.endsWith(':dormia') && d < s.day && s.min > 20) { const id = k.slice(0, -7) as PersonId, m = { ...vida().mot }; delete m[k]; ponVida({ mot: m }); tell(id, di(id, ['Anoche ya dormía. ¿Era importante?', 'Acabo de ver el móvil. Dime.']), { ops: [{ text: 'Nada grave', k: 'gracias' }, { text: '¿Quedamos?', k: 'quedar', main: true }] }); linea.timbre(); return; }
  if (rato > 0 || !despierto() || suena || !linea.libre()) return; const hoy = Object.entries(vida().mot).filter(([k, d]) => d === s.day && !k.endsWith(':dormia')).length; const L = motivos(), m = L[0]; if (!m || (hoy >= 5 && m.w < 8)) { rato = 20; return; } apunta(m); rato = m.w >= 8 ? 30 : 75 + Math.random() * 60; if (m.llama && llama(m)) return; const txt = m.t(); if (txt) { tell(m.who, txt, { ops: m.ops?.() ?? [] }); linea.timbre(); }
}
/** Quien coincide en un sitio habla, también cuando no estás. Así corren las cosas por el pueblo. */
function entreEllos() { const s = org.get(), T = VECINOS.map((id) => ({ id, t: toca(id).t })); for (const q of T) { const o = q.t?.con; if (!o || q.id > o || Math.random() > 0.4) continue; if (!cuenta(q.id, o)) cuenta(o, q.id); acerca(q.id, o, 0.5); if (ficha(q.id).h && Math.random() < 0.2) conmueve(q.id, 'neutral', 0.3, `hablarlo con ${nombre(o)}`); } void s; }
/** Alguien a quien te han presentado se presenta. */
export function estrena(id: PersonId, de: PersonId) { setTimeout(() => { tell(id, di(id, [`Soy ${nombre(id)}. ${nombre(de)} me ha dado tu número. Dice que se puede hablar contigo.`, `${nombre(de)} me ha hablado de ti. Soy ${NAMES[id].name}. Guarda el número.`]), { ops: [{ text: 'Un gusto', k: 'nombre', main: true }] }); linea.timbre(); }, 6000); }
void OBJETOS; void pick; void rel; void queda; export type { ObjId };
