/** El móvil, desde el otro lado: quién escribe, por qué, y qué pasa si no contestas. Solo se habla de negocio, y cada mensaje sale de algo que ha ocurrido: una muestra, una compra, un precio que no cuajó, un encargo pendiente. */
import { BARRIOS, CONTACTS, NAMES, PRODUCT_IDS, PRODUCTS, type PersonId, type ProductId } from '../org/catalog';
import { clock, euro, knows, org, pide, stockOf, tell } from '../org/org';
import { ui } from '../game/state';
import type { Gesture } from '../play/Cast';
import { planCita, una, voz } from './Charla';
import { aQuien, bolsilloHoy, type Cuenta, cuentaDe, encarga, type Encargo, esCliente, estadoDe, favorito, gustos, haProbado, perfil, querria, recomendaria, recomienda } from './Comercio';
import { hace } from './Memoria';
import { PERSONAS, suerte, VECINOS } from './Persona';
import { despierto, toca } from './Rutina';
import { acerca, agenda, citaDe, conmueve, cuenta, etapa, ficha, mueve, pon, ponVida, queda, recuerda, reloj, vence, vida } from './Vida';

const nombre = (id: PersonId) => NAMES[id].name.split(' ')[0];
/** Lo que se puede contestar: aceptar un encargo, subir el precio, ofrecer género… */
export type Trata = 'acepta' | 'sube' | 'rechaza' | 'donde' | 'anula' | 'novedad' | 'pide' | 'pregunta' | 'compensa' | 'niega' | 'vale' | 'otro' | 'trabajo' | 'nada';
export interface Salida { text: string; note?: string; k: Trata; a?: string; main?: boolean }
export interface Turno { t: string; cara: string; g: Gesture | ''; cab?: 'asiente' | 'niega' | 'rie'; ops: Salida[]; fin?: boolean }
type Motivo = { who: PersonId; /** para no repetirlo */ k: string; /** días que tarda en poder volver */ cada: number; /** urgencia */ w: number; t: () => string; ops?: () => Salida[]; /** prefiere llamar */ llama?: boolean };
/** Con quién tienes el móvil: clientes, equipo y vecinos que te lo han dado. */
export const conMovil = (): PersonId[] => { const s = org.get(); return [...new Set<PersonId>([...agenda(s), ...CONTACTS.map((c) => c.id).filter((id) => knows(id, s)), 'rafa', ...s.staff.map((w) => w.id)])]; };
/** Con quién se puede tratar algo por teléfono. */
export const trata = (id: PersonId) => (VECINOS.includes(id) ? !!ficha(id).tel : CONTACTS.some((c) => c.id === id) && knows(id));
const di = (id: PersonId, L: string[]) => voz(id, una(id, L)), lim = (v: number) => Math.max(0, Math.min(100, v)), anota = (id: PersonId, d: Partial<Cuenta>) => pon(id, { com: { ...cuentaDe(id), ...d } });
const SI: Salida[] = [{ text: 'Cuenta con ello', k: 'acepta', main: true }, { text: 'Te costará un poco más', k: 'sube' }, { text: 'Esta vez no', k: 'rechaza' }], cosa = (e: Encargo) => `${e.n} de ${PRODUCTS[e.p].name}`, cada = (e: Encargo) => (e.n > 1 ? `${euro(e.pr)} cada uno` : euro(e.pr));
/** Lo encarga: se queda apuntado hasta que le contestes. */
const encargo = (id: PersonId, frases: (e: Encargo) => string[], e = querria(id)) => { if (!e) return ''; encarga(id, e); return di(id, frases(e)); };
/** Todos los motivos que hay ahora mismo para escribirte, del más urgente al menos. */
export function motivos(): Motivo[] {
  const s = org.get(), v = vida(), O: Motivo[] = [], ya = (k: string, n: number) => s.day - (v.mot[k] ?? -99) < n;
  for (const id of conMovil()) {
    const c = cuentaDe(id), r = PERSONAS[id].r, e = estadoDe(id), ct = citaDe(id), cli = VECINOS.includes(id) && esCliente(id), pf = perfil(id), h = (m: Motivo) => { if (!ya(m.who + ':' + m.k, m.cada)) O.push(m); }, pd = c.pide, u = c.ops[0], ayer = c.pro.find((q) => s.day - q.d === 1), f = favorito(id);
    if (ct && ct.d === s.day && pd?.ok) { const q = ct.m - s.min; if (q > 20 && q < 110) h({ who: id, k: 'cita' + ct.n, cada: 9, w: 9, t: () => di(id, [`A las ${clock(ct.m)}, en ${ct.l}. ${cosa(pd)}.`, `Sigue en pie lo de ${ct.l}, ¿no? ${cosa(pd)}, a las ${clock(ct.m)}.`]), ops: () => [{ text: 'Allí estaré', k: 'vale', main: true }, { text: 'No voy a poder', k: 'anula' }] }); if (q < -35 && q > -100) h({ who: id, k: 'espera' + ct.n, cada: 9, w: 12, llama: true, t: () => di(id, [`Estoy en ${ct.l} con el dinero en la mano. ¿Vienes o no?`, `Llevo un rato en ${ct.l}. Si no lo traes, dímelo.`]), ops: () => [{ text: 'Voy para allá', k: 'vale', main: true }, { text: 'No voy a poder', k: 'anula' }] }); }
    if (s.control && (cli ? c.ops.length : knows(id)) && r.desconfiado < 0.95) h({ who: id, k: 'control', cada: 2, w: 8, llama: c.ops.length > 3, t: () => di(id, [`Ledesma está parando gente en ${BARRIOS[s.control as keyof typeof BARRIOS].name}. No pases por ahí con género.`, `No muevas nada por ${BARRIOS[s.control as keyof typeof BARRIOS].name}. Están abriendo bolsas.`]), ops: () => [{ text: 'Gracias por el aviso', k: 'vale', main: true }] });
    if (!cli) continue; const susto = ficha(id).mem.find((m) => m.k === 'vio' && m.q === 'tiro' && s.day - m.d <= 1);
    if (susto) { h({ who: id, k: 'susto' + susto.d, cada: 9, w: 10, t: () => di(id, [`Vi lo de la pistola ${hace(susto.d, s.day)}. Así no compro.`, 'Yo trato con gente tranquila. Lo que vi no lo es.']), ops: () => [{ text: 'No volverá a pasar', k: 'compensa', main: true }, { text: 'Son cosas del oficio', k: 'niega' }] }); continue; }
    if (u && s.day - u.d === 1 && c.sat < 42) h({ who: id, k: 'queja' + u.d, cada: 4, w: 7, llama: r.temperamento > 0.55, t: () => di(id, [`Lo de ${PRODUCTS[u.p].name} no valía ${euro(u.pago)}.`, `He mirado bien lo de ayer. Esperaba más por ese dinero.`, `Si la próxima partida es como la última, no me escribas.`]), ops: () => [{ text: 'La próxima te la mejoro', k: 'compensa', main: true }, { text: 'El trato fue el trato', k: 'niega' }] });
    if (e === 'molesto' || pd?.ok) continue;
    if (ayer && !c.ops.length && ayer.v < 42) h({ who: id, k: 'opina' + ayer.d, cada: 9, w: 3, t: () => di(id, [`Lo de ${PRODUCTS[ayer.p].name} no es para mí. Si traes otra cosa, avisa.`, `He probado lo de ayer. No me convence. ¿Tienes algo distinto?`]), ops: () => [{ text: 'Tengo algo que te va a gustar', k: 'novedad', main: true }, { text: 'Lo tendré en cuenta', k: 'vale' }] });
    if (f && ayer && !c.ops.length && f.v >= 55) h({ who: id, k: 'primera', cada: 2, w: 7, llama: pf.e === 'impulsivo' && f.v > 78, t: () => encargo(id, (q) => [`Lo de ${PRODUCTS[q.p].name}: me lo quedo. Quiero ${q.n}, a ${cada(q)}.`, `He probado la muestra con calma. ${f.v > 78 ? 'Es muy bueno.' : 'Cumple.'} ¿Me consigues ${cosa(q)}? Pago ${cada(q)}.`]), ops: () => SI });
    else if (u && f && s.day - u.d >= pf.cada && c.int >= 30) h({ who: id, k: 'repite', cada: pf.cada, w: 5 + c.int / 30, llama: pf.e === 'impulsivo' && c.int > 70, t: () => encargo(id, (q) => (pf.e === 'fiel' ? [`Lo de siempre: ${cosa(q)}. A ${cada(q)}, como te gusta.`, `Me he quedado sin nada. ${cosa(q)}, ${cada(q)}.`] : pf.e === 'exigente' ? [`Necesito ${cosa(q)}. Misma calidad que la última. ${cada(q)}.`] : [`¿Te queda algo? Quiero ${cosa(q)}. Pago ${cada(q)}.`, `Otra vez yo. ${cosa(q)}, a ${cada(q)}. ¿Puedes?`])), ops: () => SI });
    if (c.no && s.day - c.no.d === 1 && !u) { const q = querria(id); if (q) h({ who: id, k: 'vuelta' + c.no.d, cada: 9, w: 6, t: () => encargo(id, (w) => [`Le he dado una vuelta a lo de ayer. A ${cada(w)} me quedo ${cosa(w)}.`, `Ayer no nos entendimos con el precio. Mi última oferta: ${cosa(w)}, ${cada(w)}.`], { ...q, p: c.no!.p in PRODUCTS && haProbado(id, c.no!.p) ? c.no!.p : q.p, pr: Math.max(1, Math.round((c.no!.p === q.p ? Math.min(q.pr * 1.06, c.no!.pr) : q.pr))) }), ops: () => SI }); }
    if (u && s.day - u.d >= pf.cada + 3) h({ who: id, k: 'ausencia', cada: 4, w: 4, t: () => di(id, [`${s.day - u.d} días sin traerme nada. ¿Sigues en esto?`, 'Me están ofreciendo lo mismo en otra parte. Prefiero comprártelo a ti.']), ops: () => [{ text: 'Sigo. ¿Qué necesitas?', k: 'pide', main: true }, { text: 'Dame unos días', k: 'vale' }] });
    if (recomendaria(id)) h({ who: id, k: 'recom', cada: 4, w: 4.5, t: () => { const o = recomienda(id); return o ? di(id, [`Le he hablado de ti a ${nombre(o)}. Le interesa. Llévale una muestra.`, `${nombre(o)} quiere conocerte. Dile que vas de mi parte.`]) : ''; }, ops: () => [{ text: 'Te debo una', k: 'vale', main: true }] });
    const nuevo = gustos(id).find((p) => (stockOf(p) > 0 || org.get().bolsa.some((b) => b.p === p)) && !haProbado(id, p)); if (nuevo && c.ops.length && (pf.e === 'curioso' || c.sat > 60)) h({ who: id, k: 'nuevo' + nuevo, cada: 12, w: 3.5, t: () => di(id, [`Dicen que mueves ${PRODUCTS[nuevo].name}. Guárdame una muestra.`, `¿Es verdad que tienes ${PRODUCTS[nuevo].name}? Eso quiero verlo.`]), ops: () => [{ text: 'Te la llevo', k: 'vale', main: true }] });
  }
  return O.sort((a, b) => b.w - a.w);
}
const apunta = (m: Motivo) => ponVida({ mot: { ...vida().mot, [`${m.who}:${m.k}`]: org.get().day } });

// ------------------------------------------------------------------ contestar
/** El género que tienes y que más le podría gustar. */
const mejorPara = (id: PersonId): ProductId | null => PRODUCT_IDS.filter((p) => stockOf(p) > 0 || org.get().bolsa.some((b) => b.p === p)).sort((a, b) => (perfil(id).g[b] ?? 0) - (perfil(id).g[a] ?? 0))[0] ?? null;
/** Lo que se le puede decir ahora mismo: contestar a lo que pide o proponerle algo. */
export function opciones(id: PersonId): Salida[] {
  if (!trata(id)) return []; if (!VECINOS.includes(id)) return org.get().orders.some((o) => o.who === id) ? [] : [{ text: '¿Necesitas género?', k: 'trabajo', main: true }]; const c = cuentaDe(id), O: Salida[] = []; if (c.pide && !c.pide.ok) return SI; if (c.pide?.ok) return [{ text: '¿Dónde quedamos?', k: 'donde', main: true }, { text: 'No voy a poder llevarlo', k: 'anula' }];
  if (estadoDe(id) === 'molesto') O.push({ text: 'Te compenso lo de la última vez', k: 'compensa', main: true }); O.push({ text: '¿Necesitas algo?', k: 'pide', main: !O.length }); if (mejorPara(id)) O.push({ text: 'Tengo género nuevo', k: 'novedad' }); if (!gustos(id).some((p) => haProbado(id, p))) O.push({ text: '¿Qué buscas?', k: 'pregunta' }); if (recomendaria(id)) O.push({ text: '¿Conoces a alguien más?', k: 'otro' }); return O.slice(0, 4);
}
/** Qué contesta a eso, y lo que cambia en su cuenta. */
export function responde(id: PersonId, o: { k: Trata; a?: string }): Turno {
  const s = org.get(), c = cuentaDe(id), r = PERSONAS[id].r, T = (t: string, cara = '', ops: Salida[] = [], g: Gesture | '' = '', fin = false): Turno => ({ t, cara, g, ops, fin }), p = c.pide;
  switch (o.k) {
    case 'acepta': { if (!p) return T(di(id, ['¿El qué? No te he pedido nada.'])); const L = planCita(id), q = L?.[0]; if (q) { queda(id, q.d, q.m, q.n, q.x, q.z, `Llevar ${cosa(p)} a ${nombre(id)}`); encarga(id, { ...p, ok: true, d: q.d }); } else encarga(id, { ...p, ok: true, d: s.day + 1 }); mueve(id, { conf: 1, cer: 2 }); conmueve(id, 'ilusionado', 0.4, 'el encargo que te hice'); return T(q ? di(id, [`${q.d === s.day ? 'Hoy' : 'Mañana'} a las ${clock(q.m)}, en ${q.n}. Llevo el dinero justo.`, `Bien. ${q.d === s.day ? 'Hoy' : 'Mañana'}, ${clock(q.m)}, en ${q.n}. Sé puntual.`]) : di(id, ['Bien. Mañana me buscas y te pago.']), 'alegre', [], '', true); }
    case 'sube': { if (!p) return T('¿Subir qué?'); const t = Math.round(p.pr * (1.06 + (perfil(id).e === 'fiel' ? 0.06 : 0) - perfil(id).sens * 0.05)), pedido = Math.round(p.pr * 1.15); if (suerte(id, s.day, 'sube') < 0.3 + c.int / 260 - perfil(id).sens * 0.25) { encarga(id, { ...p, pr: pedido }); return T(di(id, [`${euro(pedido)}. Está bien, pero tráelo bueno.`, `Aprietas. ${euro(pedido)}, y no se hable más.`]), 'duda', [SI[0], SI[2]]); } if (t > p.pr && suerte(id, s.day, 'medio') < 0.6) { encarga(id, { ...p, pr: t }); return T(di(id, [`Como mucho, ${euro(t)}.`, `Te subo a ${euro(t)}. No más.`]), 'serio', [SI[0], SI[2]]); } if (r.temperamento > 0.55 && suerte(id, s.day, 'corta') < 0.4) { encarga(id, null); mueve(id, { ten: 3 }); return T(di(id, ['Entonces déjalo.', 'Ya encontraré a otro.']), 'enfado', [], '', true); } return T(di(id, ['No. Lo que te he dicho.', `${cada(p).replace(/^./, (x) => x.toUpperCase())}. Lo tomas o lo dejas.`]), 'serio', [SI[0], SI[2]]); }
    case 'rechaza': { encarga(id, null); anota(id, { int: lim(c.int - 8) }); recuerda(id, 'rechazo', 'te hice un encargo y no lo quisiste', 4); return T(di(id, ['Pues nada. Otra vez será.', 'Vale. Preguntaré por ahí.', 'Tú sabrás.']), 'serio', [], '', true); }
    case 'donde': { const q = citaDe(id); return T(q ? `${q.d === s.day ? 'Hoy' : 'Mañana'}, a las ${clock(q.m)}, en ${q.l}.${p ? ` ${cosa(p)}, ${cada(p)}.` : ''}` : 'Búscame por donde siempre. Llevo el dinero encima.'); }
    case 'anula': { const q = citaDe(id); if (q) ponVida({ citas: vida().citas.map((w) => (w.n === q.n ? { ...w, e: 'fallida' } : w)) }); encarga(id, null); anota(id, { int: lim(c.int - 5) }); mueve(id, { conf: -2, ten: 2 + r.temperamento * 8 }); recuerda(id, 'rechazo', 'anulaste un encargo', 4); return T(di(id, ['Al menos avisas.', 'Me dejas con las ganas. Dime cuando puedas.']), 'serio', [], '', true); }
    case 'pide': { if (!esCliente(id)) return T('No, gracias.'); const e = bolsilloHoy(id) < 10 ? null : querria(id); if (e && (c.int >= 34 || suerte(id, s.day, 'hoy') < 0.25)) { encarga(id, e); return T(di(id, [`Ya que lo dices: ${cosa(e)}. Pago ${cada(e)}.`, `Sí. ${cosa(e)}, a ${cada(e)}.`]), 'alegre', SI); } return T(di(id, c.ops.length ? ['De momento voy servid@. Te aviso yo.', 'Hoy no. Todavía me queda.'] : ['Primero tendré que ver algo que me guste.', 'Nada, por ahora.'])); }
    case 'novedad': { const q = mejorPara(id); if (!q) return T('¿Y qué tienes? Porque no me has dicho nada.'); const g = perfil(id).g[q] ?? 0, y = haProbado(id, q); if (y && y.v < 45) return T(di(id, [`Si es ${PRODUCTS[q].name}, ya sabes lo que pienso.`]), 'serio'); if (g >= 0.35) { if (!y) anota(id, { int: lim(c.int + 7) }); return T(di(id, [`¿${PRODUCTS[q].name}? Eso me interesa. ${y ? 'Cuando quieras.' : 'Tráeme una muestra.'}`, `${PRODUCTS[q].name}. Bien. ${y ? '¿Cuánto tienes?' : 'Quiero verlo antes de pagar.'}`]), 'alegre'); } return T(di(id, [`${PRODUCTS[q].name} no es lo mío.`, g < 0 ? `De ${PRODUCTS[q].name}, ni hablar.` : `${PRODUCTS[q].name}… No sé. Ya lo veré.`]), 'duda'); }
    case 'pregunta': { const G = gustos(id).slice(0, 2).map((q) => PRODUCTS[q].name); if (!G.length) return T('Nada. No compro.'); recuerda(id, 'info', `te dije que me gusta ${G[0]}`, 5, { q: 'busca' }); return T(di(id, [`${G.join(' o ')}. Lo demás me da igual.`, `Algo como ${G[0]}. Si lo consigues, avísame.`]), 'alegre'); }
    case 'compensa': { const ok = suerte(id, s.day, 'paz') < 0.45 + r.amable * 0.4; mueve(id, { ten: ok ? -18 : -6, conf: ok ? 2 : 0 }); if (c.sat >= 0) anota(id, { sat: lim(c.sat + (ok ? 12 : 4)) }); recuerda(id, 'paces', 'prometiste compensarme la última venta', 5); return T(di(id, ok ? ['Está bien. Una más, y que sea buena.', 'Eso quería oír. Te espero.'] : ['Ya veremos.', 'Lo creeré cuando lo vea.']), ok ? '' : 'serio', [], '', true); }
    case 'niega': { mueve(id, { ten: 6 + r.temperamento * 8, conf: -2 }); if (c.sat >= 0) anota(id, { sat: lim(c.sat - 5) }); return T(di(id, ['Muy bien. Ya sé con quién trato.', 'Pues el mío contigo se está acabando.']), 'enfado', [], '', true); }
    case 'otro': { const q = aQuien(id) && recomienda(id); return T(q ? di(id, [`Habla con ${nombre(q)}. Le digo que vas.`, `${nombre(q)}. Llévale una muestra, de las buenas.`]) : 'Ahora mismo, nadie.', q ? 'alegre' : ''); }
    case 'trabajo': { const ok = pide({ t: 'llamar', id }), n = ok ? org.get().orders.find((q) => q.who === id) : null; return T(n ? `${n.n} de ${PRODUCTS[n.p].name}. ${euro(n.price)} cada una. Mira los detalles en el mensaje.` : 'Ahora mismo no. Te aviso yo.', n ? 'alegre' : '', [], '', true); }
    case 'vale': return T(di(id, ['Bien.', 'Perfecto.', 'Queda dicho.']), '', [], '', true);
    default: return T(di(id, ['¿Vendes algo o no?', 'Al grano.', 'Háblame de género y nos entendemos.']));
  }
}
/** Lo que se escribe con palabras propias, traducido a negocio. */
export function entiende(id: PersonId, txt: string): { k: Trata } { const q = txt.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), p = cuentaDe(id).pide; const k: Trata = p && !p.ok && /\b(si|vale|hecho|ok|claro|cuenta|acepto|trato|perfecto)\b/.test(q) ? 'acepta' : p && !p.ok && /\b(mas|sube|subir|poco|caro|\d+)\b/.test(q) ? 'sube' : p && /\b(no|imposible|anul|cancel)/.test(q) ? (p.ok ? 'anula' : 'rechaza') : /donde|cuando|hora|quedamos/.test(q) ? 'donde' : /siento|perdon|compens|disculp/.test(q) ? 'compensa' : /conoces|alguien|recomiend/.test(q) ? 'otro' : /tengo|nuevo|llevo|muestra|me ha llegado/.test(q) ? 'novedad' : /buscas|gusta|interesa/.test(q) ? 'pregunta' : /necesitas|quieres|pides|falta/.test(q) ? (VECINOS.includes(id) ? 'pide' : 'trabajo') : /\b(vale|ok|gracias|bien|perfecto)\b/.test(q) ? 'vale' : 'nada'; return { k }; }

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
const escriben = new Set<PersonId>();
export const escribe = (id: PersonId) => escriben.has(id);
/** Lo que se puede contestar: lo que pide el último mensaje o, si no, lo que se pueda tratar. */
export const respuestas = (id: PersonId): Salida[] => { const u = org.get().notes.find((n) => n.who === id && !n.k), L = u && !u.me && u.ops?.length ? (u.ops as Salida[]) : null, p = cuentaDe(id).pide; return L && !(L.some((o) => o.k === 'acepta') && !(p && !p.ok)) ? L : opciones(id); };
/** Contestas por escrito. La respuesta tarda lo que tarda cada cual. */
export function manda(id: PersonId, o: { text: string; k: Trata; a?: string }, tras?: (t: string) => void) {
  org.set({ notes: org.get().notes.map((n) => (n.who === id ? { ...n, ops: undefined, read: true } : n)) }); tell(id, o.text, { me: true }); const r = PERSONAS[id].r;
  if (!despierto()) { ponVida({ mot: { ...vida().mot, [`${id}:dormia`]: org.get().day } }); return; } if (etapa(id) === 'enfrentado' && o.k !== 'compensa' && suerte(id, org.get().min, 'visto') < 0.6) return; escriben.add(id); ui.set({ escribe: [...escriben] });
  const T = responde(id, o); setTimeout(() => { escriben.delete(id); ui.set({ escribe: [...escriben] }); tell(id, T.t, { ops: T.ops.slice(0, 3), read: ui.get().phone }); tras?.(T.t); }, 900 + T.t.length * 16 + r.paciente * 900);
}

// ------------------------------------------------------------------ el tiempo que pasa
let ultimo = -1, rato = 0, lejos = 0; export const reinicia = () => { ultimo = -1; rato = 30; lejos = 0; escriben.clear(); suena = null; };
/** Un paso por segundo de juego. `k` es cuántos minutos han pasado. */
export function pasa(min = 0.9) {
  const s = org.get(); if (!s.met) return; if (suena && Date.now() - suena.desde > 13000) cuelga(); const t = reloj(); if (ultimo < 0 || t < ultimo) ultimo = t; rato -= min;
  if ((lejos -= min) <= 0) { lejos = 25; if (vence()) linea.timbre(); entreEllos(); }
  for (const [k, d] of Object.entries(vida().mot)) if (k.endsWith(':dormia') && d < s.day && s.min > 20) { const id = k.slice(0, -7) as PersonId, m = { ...vida().mot }; delete m[k]; ponVida({ mot: m }); tell(id, di(id, ['Anoche ya dormía. ¿Tenías género?', 'Acabo de ver el móvil. Dime.']));  linea.timbre(); return; }
  if (rato > 0 || !despierto() || suena || !linea.libre()) return; const hoy = Object.entries(vida().mot).filter(([k, d]) => d === s.day && !k.endsWith(':dormia')).length; const L = motivos(), m = L[0]; if (!m || (hoy >= 5 && m.w < 8)) { rato = 20; return; } apunta(m); rato = m.w >= 8 ? 30 : 75 + Math.random() * 60; if (m.llama && llama(m)) return; const txt = m.t(); if (txt) { tell(m.who, txt, { ops: m.ops?.() ?? [] }); linea.timbre(); }
}
/** Quien coincide en un sitio habla, también cuando no estás. Así corren las cosas por el pueblo. */
function entreEllos() { const s = org.get(), T = VECINOS.map((id) => ({ id, t: toca(id).t })); for (const q of T) { const o = q.t?.con; if (!o || q.id > o || Math.random() > 0.4) continue; if (!cuenta(q.id, o)) cuenta(o, q.id); acerca(q.id, o, 0.5); if (ficha(q.id).h && Math.random() < 0.2) conmueve(q.id, 'neutral', 0.3, `hablarlo con ${nombre(o)}`); } void s; }
