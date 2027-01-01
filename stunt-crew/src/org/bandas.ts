/** Lo que hacen las organizaciones con lo que saben de ti: trabajos, favores, rencores, clientes que cambian de manos y una ciudad que se mueve aunque no mires.
 *  Todo es aritmética de juego: nada de esto describe cómo se hace nada de verdad. */
import { BarrioId, BARRIO_IDS, BARRIOS, CONTACTS, NAMES, type PersonId } from './catalog';
import { BANDA_IDS, BandaId, bandaDe, BANDAS, EstadoBanda, Faena, FAENAS, Hampa, Incidente, parB, Trabajo } from './hampa';
import { addRep, barrio, heat, isMirror, knows, mete, money, org, saca, tell } from './org';
import { alba, ficha, mueve, pon, recuerda, sonado } from '../gente/Vida';
import { VECINOS } from '../gente/Persona';

const lim = (v: number, a = -100, b = 100) => Math.round(Math.max(a, Math.min(b, v)) * 10) / 10, pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
export const hampa = () => org.get().hampa;
const pon_ = (d: Partial<Hampa>) => org.set({ hampa: { ...hampa(), ...d } });
export const estado = (b: BandaId) => hampa().b[b];
const ponB = (b: BandaId, d: Partial<EstadoBanda>) => pon_({ b: { ...hampa().b, [b]: { ...estado(b), ...d } } });
export const euros = (n: number) => `${Math.round(n).toLocaleString('es')} €`;
/** Cómo te tratan, en una palabra. */
export const TRATO_B = (b: BandaId) => { const r = estado(b).rel; return hampa().con === b ? 'Trabajas para ellos' : r >= 45 ? 'Aliados' : r >= 15 ? 'Buena relación' : r > -15 ? 'Te observan' : r > -45 ? 'Recelan de ti' : 'Enfrentados'; };
export const LAZO_T = (v: number) => (v >= 35 ? 'Alianza' : v >= 8 ? 'Se respetan' : v > -20 ? 'Distancia' : v > -50 ? 'Rivalidad' : 'Conflicto abierto');
export const lazoB = (a: BandaId, b: BandaId) => hampa().lazos[parB(a, b)] ?? 0;
export const mueveLazo = (a: BandaId, b: BandaId, d: number) => { if (a !== b) pon_({ lazos: { ...hampa().lazos, [parB(a, b)]: lim(lazoB(a, b) + d) } }); };
/** Cambia lo que piensan de ti, y se acuerdan de por qué. */
export function relB(b: BandaId, d: number, t: string, conf = 0) { const q = estado(b), s = org.get(); ponB(b, { rel: lim(q.rel + d), conf: lim(q.conf + conf, 0), mem: t ? [{ d: s.day, t, v: Math.round(d) }, ...q.mem].slice(0, 12) : q.mem }); }
/** Quién manda en un barrio: gana quien más pesa, y tú también cuentas. */
export function manda(b: BarrioId): { q: BandaId | 'tu' | ''; n: number } { const L: [BandaId | 'tu', number][] = [...BANDA_IDS.map((k) => [k, estado(k).inf[b]] as [BandaId, number]), ['tu', org.get().barrios[b]]]; L.sort((x, y) => y[1] - x[1]); return L[0][1] < 15 ? { q: '', n: L[0][1] } : { q: L[0][0], n: L[0][1] }; }
export const dueña = (b: BarrioId): BandaId | '' => { const L = [...BANDA_IDS].sort((x, y) => estado(y).inf[b] - estado(x).inf[b])[0]; return estado(L).inf[b] >= 20 ? L : ''; };
/** Lo que gana una lo pierden las demás, a la mitad. */
export function influye(b: BandaId, z: BarrioId, d: number) { for (const k of BANDA_IDS) { const e = estado(k), v = k === b ? d : d > 0 ? -d * 0.45 : 0; if (v && (k === b || e.inf[z] > 0)) ponB(k, { inf: { ...e.inf, [z]: lim(e.inf[z] + v, 0) } }); } }
export function suceso(k: string, b: BarrioId, t: string, c: BandaId[] = []) { const s = org.get(); pon_({ su: [{ d: s.day, m: Math.floor(s.min), k, b, t, c }, ...hampa().su].slice(0, 24) }); }
/** Lo que haces con una organización lo ven las otras. */
export function reaccionan(b: BandaId, favor: number, t: string) { for (const k of BANDA_IDS) { if (k === b) continue; const l = lazoB(b, k); if (Math.abs(l) < 15) continue; const d = lim((l / 100) * favor * 0.7); if (Math.abs(d) >= 0.5) relB(k, d, `${t} (${BANDAS[b].corto})`); if (l < -30 && favor >= 8 && estado(k).sabe && Math.random() < 0.5) tell(BANDAS[k].mano, pick([`Me cuentan que le haces recados a ${BANDAS[b].name}. Tú sabrás.`, `Cuidado con a quién le llevas los bultos.`])); } }
export const presenta = (b: BandaId) => { if (estado(b).sabe) return; ponB(b, { sabe: true }); pon(BANDAS[b].mano, { tel: true, s: true }); };

// ------------------------------------------------------------------ trabajos
const SITIOS_B: Record<BarrioId, [number, number][]> = { centro: [[-88.4, -25.2], [-63.5, -56.4], [-51.4, 24.6]], plaza: [[22.6, -57.2], [-33.2, -56.9], [13.4, -14.9]], poligono: [[-20.4, 2.2], [21.2, 6.4], [22.9, 41.8]], ensanche: [[37.2, -56.2], [87.2, -14.9], [52.6, -69.1]], muelle: [[-33.8, 79.2], [33.6, 76.2], [-37.4, 62.4]], afueras: [[-118.6, -50.2], [-137.4, -28.2], [-127.4, 42.1]] };
const PAGA: Record<Faena, number> = { recoger: 42, llevar: 48, recuperar: 96, mediar: 78, presentar: 60, influir: 54, plantar: 110 };
let t_ = Date.now() % 1e6;
/** Un encargo que sale de cómo están las cosas: con quién se llevan mal, qué barrio se les escapa, a quién conoces tú. */
export function propone(b: BandaId, k?: Faena): Trabajo {
  const s = org.get(), q = estado(b), otras = BANDA_IDS.filter((x) => x !== b).sort((x, y) => lazoB(b, x) - lazoB(b, y)), r = otras[0], tenso = lazoB(b, r) < -25, flojo = [...BARRIO_IDS].filter((z) => q.inf[z] > 5 && z !== BANDAS[b].casa).sort((x, y) => q.inf[x] - q.inf[y])[0] ?? 'plaza', amigos = CONTACTS.filter((c) => knows(c.id) && ficha(c.id).ten < 30).map((c) => c.id);
  const puede: Faena[] = ['recoger', 'llevar', ...(q.hechos > 0 || q.rel > 10 ? (['influir'] as Faena[]) : []), ...(q.hechos > 1 && tenso ? (['recuperar', ...(BANDAS[b].agresiva > 0.5 ? ['plantar' as Faena] : [])] as Faena[]) : []), ...(q.rel > 10 ? (['mediar'] as Faena[]) : []), ...(amigos.length && q.hechos > 0 ? (['presentar'] as Faena[]) : [])]; const f = k ?? pick(puede), m = BANDAS[b].gente.filter((g) => g !== BANDAS[b].jefe), who = pick(m), contra = BANDAS[r].gente.filter((g) => g !== BANDAS[r].jefe && g !== BANDAS[r].mano);
  const z = f === 'influir' ? flojo : f === 'plantar' ? BANDAS[r].casa === 'poligono' ? 'plaza' : flojo : f === 'recuperar' ? BANDAS[r].casa : pick(BARRIO_IDS.filter((x) => x !== BANDAS[b].casa)); const con: PersonId | '' = f === 'llevar' ? pick(m.filter((g) => g !== who)) : f === 'recuperar' ? pick(contra) : f === 'mediar' ? BANDAS[otras[lazoB(b, otras[1]) < 5 ? 1 : 0]].mano : f === 'presentar' ? pick(amigos.length ? amigos : ['nuri' as PersonId]) : '';
  const paga = Math.round((PAGA[f] * (1 + q.conf / 160) * (b === 'orvalle' ? 1.15 : b === 'novena' ? 1.08 : 1) + s.day * 1.5) / 2) * 2; return { n: ++t_, b, k: f, r: f === 'mediar' ? (bandaDe(con) || r) : ['recuperar', 'plantar'].includes(f) ? r : '', who, con, barrio: z, de: f === 'recoger' || f === 'llevar' ? pick(SITIOS_B[z]) : null, paga, dia: s.day, hasta: s.day + 1, fase: 0, hecho: [] };
}
export const textoT = (t: Trabajo) => { const c = t.con ? NAMES[t.con].name : '', z = BARRIOS[t.barrio].name; return { recoger: `Recoge un bulto en ${z} y tráemelo cerrado.`, llevar: `Recoge un bulto en ${z} y dáselo a ${c}.`, recuperar: `${c}, de ${t.r ? BANDAS[t.r].name : 'otra casa'}, tiene algo nuestro. Que lo devuelva.`, mediar: `Habla con ${c}. Busca un arreglo que no nos deje mal.`, presentar: `Quiero sentarme con ${c}. Háblale bien de nosotros.`, influir: `Pásate por ${z} y habla con tres personas en nuestro nombre.`, plantar: `Hay gente de ${t.r ? BANDAS[t.r].name : 'otra casa'} en ${z}. Que se marchen.` }[t.k]; };
/** Lo siguiente que hay que hacer, dicho corto. */
export function pasoT(t: Trabajo) { const w = NAMES[t.who].name, c = t.con ? NAMES[t.con].name : ''; if (t.fase === 2) return `Vuelve con ${w}`; if (t.de && t.fase === 0) return `Recoge el bulto en ${BARRIOS[t.barrio].name}`; if (t.k === 'llevar') return `Entrégaselo a ${c}`; if (t.k === 'influir') return `Habla con la gente de ${BARRIOS[t.barrio].name} (${t.hecho.length}/3)`; if (t.k === 'plantar') return `Plántate ante ${t.r ? BANDAS[t.r].name : 'ellos'} en ${BARRIOS[t.barrio].name}`; return `Habla con ${c}`; }
export const acepta = (t: Trabajo) => { presenta(t.b); pon_({ trabajo: { ...t, dia: org.get().day, hasta: org.get().day + 1 }, ofertas: hampa().ofertas.filter((o) => o.n !== t.n) }); };
export function rehusa(t: Trabajo) { pon_({ ofertas: hampa().ofertas.filter((o) => o.n !== t.n) }); relB(t.b, -1 - BANDAS[t.b].agresiva * 3, 'Dijiste que no a un encargo'); }
export const avanza = (d: Partial<Trabajo>) => { const t = hampa().trabajo; if (t) pon_({ trabajo: { ...t, ...d } }); };
const sueltaBulto = () => { const i = org.get().bolsa.findIndex((q) => q.id === 'bulto'); if (i >= 0) saca(i); return i >= 0; };
/** Dejarlo a medias cuesta: confianza, y el bulto si lo llevas. */
export function abandona(por = 'Dejaste un encargo a medias') { const t = hampa().trabajo; if (!t) return; const con = sueltaBulto(), q = estado(t.b); pon_({ trabajo: null }); ponB(t.b, { rotos: q.rotos + 1 }); relB(t.b, -8 - BANDAS[t.b].formal * 6 - (con ? 6 : 0), por, -12); tell(t.who, con ? 'El bulto ha vuelto sin ti. Ya hablaremos.' : 'No hacía falta que aceptaras para esto.'); suceso('encargo', t.barrio, `Dejaste a medias un encargo de ${BANDAS[t.b].name}.`, [t.b]); }
/** Trabajo hecho: cobras menos que por tu cuenta, pero quedas bien con quien importa. `k` es cómo de bien ha salido. */
export function cumple(k = 1): { paga: number; sube: number } | null {
  const t = hampa().trabajo; if (!t) return null; sueltaBulto(); const q = estado(t.b), dif = FAENAS[t.k].dif, paga = Math.round(t.paga * k), fijo = hampa().con === t.b ? 1.3 : 1; pon_({ trabajo: null }); ponB(t.b, { hechos: q.hechos + 1, caja: Math.max(0, q.caja + paga * 2.2) }); relB(t.b, (4 + dif * 2) * k * fijo, FAENAS[t.k].name + ': cumpliste', (5 + dif * 2) * k); money(`Encargo de ${BANDAS[t.b].name}`, 'otros', paga); const sube = addRep(1 + dif); influye(t.b, t.barrio, t.k === 'influir' ? 9 : t.k === 'plantar' ? 7 : 2); recuerda(t.who, 'trato', 'cumpliste con un encargo', 5); mueve(t.who, { conf: 6, cer: 6, ten: -5 }); reaccionan(t.b, 6 + dif * 3, `Trabajaste para otra casa`); if (t.r) mueveLazo(t.b, t.r, t.k === 'mediar' ? 16 * k : t.k === 'plantar' ? -9 : -5); suceso('encargo', t.barrio, `${FAENAS[t.k].name} para ${BANDAS[t.b].name}: hecho.`, [t.b]); return { paga, sube };
}
export const ofertasDe = (b: BandaId) => hampa().ofertas.filter((o) => o.b === b);
export function ofrece(b: BandaId, avisa = false, k?: Faena) { const o = propone(b, k); pon_({ ofertas: [o, ...hampa().ofertas.filter((q) => q.b !== b)].slice(0, 6) }); if (avisa) tell(o.who, `${textoT(o)} ${euros(o.paga)}. Si te interesa, ven a verme.`); return o; }
/** Quedarse con ellos, o marcharse. */
export const puedeEntrar = (b: BandaId) => !hampa().con && estado(b).rel >= 25 && estado(b).hechos >= 2;
export function entra(b: BandaId) { pon_({ con: b }); relB(b, 12, 'Empezaste a trabajar para ellos', 10); reaccionan(b, 22, 'Te pusiste de parte de otra casa'); suceso('afiliacion', BANDAS[b].casa, `Ahora trabajas para ${BANDAS[b].name}.`, [b]); addRep(5); }
export function sale() { const b = hampa().con; if (!b) return; if (hampa().trabajo?.b === b) abandona('Te fuiste con un encargo a medias'); pon_({ con: '' }); relB(b, -14 - BANDAS[b].agresiva * 14, 'Te marchaste por tu cuenta', -20); suceso('afiliacion', BANDAS[b].casa, `Dejaste ${BANDAS[b].name}. Vas por tu cuenta.`, [b]); tell(BANDAS[b].jefe, b === 'novena' ? 'De aquí se sale. Lo que no se sabe es cómo.' : b === 'salitre' ? 'Te has despedido en la cara. Eso te lo reconozco.' : 'Una lástima. Le guardaremos la silla. Un tiempo.'); }
/** Una aportación para que te dejen en paz unos días. */
export const cuesta = (b: BandaId) => Math.round(60 + org.get().day * 4 + Math.max(0, -estado(b).rel) * 2);
export function tregua(b: BandaId) { const n = cuesta(b); if (org.get().money < n) return false; money(`Acuerdo con ${BANDAS[b].name}`, 'otros', -n); const q = estado(b); ponB(b, { tregua: org.get().day + 4, caja: q.caja + n }); relB(b, 14, 'Llegasteis a un acuerdo', 4); reaccionan(b, 5, 'Hiciste un acuerdo con otra casa'); suceso('acuerdo', BANDAS[b].casa, `Acuerdo de cuatro días con ${BANDAS[b].name}.`, [b]); return true; }
/** ¿Irían a por ti ahora mismo? */
export const hostil = (b: BandaId) => { const q = estado(b); return hampa().con !== b && q.tregua <= org.get().day && q.rel <= -30 + (1 - BANDAS[b].agresiva) * -35; };

// ------------------------------------------------------------------ clientes que se disputan
const esDeAlguien = (id: PersonId) => (VECINOS.includes(id) ? !!ficha(id).tel && !!ficha(id).com?.ops.length : CONTACTS.some((c) => c.id === id) && knows(id));
export const disputa = (id: PersonId) => hampa().clientes[id] ?? null;
export const perdido = (id: PersonId) => disputa(id)?.e === 'perdido';
const ponC = (id: PersonId, v: Hampa['clientes'][PersonId] | null) => { const c = { ...hampa().clientes }; if (v) c[id] = v; else delete c[id]; pon_({ clientes: c }); };
export function tienta(id: PersonId, b: BandaId, avisa = true) { if (disputa(id) || !esDeAlguien(id)) return false; ponC(id, { b, d: org.get().day, e: 'tentado' }); if (avisa) tell(id, pick([`Gente de ${BANDAS[b].name} me ha ofrecido lo mismo por menos. Te lo digo porque contigo me ha ido bien.`, `Han venido de ${BANDAS[b].name}. Quieren que les compre a ellos. Si te importa, ven a verme hoy.`])); suceso('cliente', barrioDeCliente(id), `${BANDAS[b].name} ronda a ${NAMES[id].name}.`, [b]); return true; }
const barrioDeCliente = (id: PersonId): BarrioId => CONTACTS.find((c) => c.id === id)?.barrio ?? 'plaza';
export function pierdeCliente(id: PersonId) { const c = disputa(id); if (!c) return; ponC(id, { ...c, e: 'perdido', d: org.get().day }); mueve(id, { conf: -6 }); influye(c.b, barrioDeCliente(id), 4); ponB(c.b, { caja: estado(c.b).caja + 120 }); tell(id, `De momento voy a tirar con ${BANDAS[c.b].name}. No es nada personal.`); suceso('cliente', barrioDeCliente(id), `${NAMES[id].name} se va con ${BANDAS[c.b].name}.`, [c.b]); }
/** Se queda contigo. `como` es lo que le has dado a cambio. */
export function retiene(id: PersonId, como: 'precio' | 'palabra' | 'acuerdo') { const c = disputa(id); if (!c) return; ponC(id, null); recuerda(id, 'trato', como === 'precio' ? 'me mejoraste la oferta para que no me fuera' : 'me convenciste de seguir contigo', 6); mueve(id, { conf: 5, cer: 5, ten: -6 }); if (como !== 'acuerdo') relB(c.b, -4, `Les quitaste a ${NAMES[id].name}`); barrio(barrioDeCliente(id), 1.5); suceso('cliente', barrioDeCliente(id), `${NAMES[id].name} se queda contigo.`, [c.b]); }
export const loQueCuesta = (id: PersonId) => Math.round(((perdido(id) ? 55 : 30) + org.get().day * 1.5) * (ficha(id).ten > 24 ? 1.5 : 1));
/** ¿Le basta tu palabra? Depende de lo que os haya pasado, no de una moneda al aire. */
export const meCree = (id: PersonId) => { const f = ficha(id), r = org.get().rel[id]?.v ?? 50; return f.ten < 22 && r + f.cer * 0.4 >= (perdido(id) ? 78 : 60); };

// ------------------------------------------------------------------ lo que sabe la policía
export const ley = () => hampa().ley;
const ponL = (d: Partial<Hampa['ley']>) => pon_({ ley: { ...ley(), ...d } });
const PESO: Record<Incidente['k'], number> = { disparos: 22, agresion: 14, registro: 10, fuga: 12, detencion: 26, arma: 16, soborno: 9 };
/** Algo que un agente ha visto o que alguien ha denunciado. Lo que nadie ve no llega aquí. */
export function anotaLey(k: Incidente['k'], l: string, b: BarrioId, cara?: PersonId) { const L = ley(), s = org.get(), ult = L.inc[0]; if (ult && ult.k === k && ult.d === s.day && s.min - ult.m < 20) return; ponL({ inc: [{ d: s.day, m: Math.floor(s.min), k, l, b }, ...L.inc].slice(0, 30), zonas: { ...L.zonas, [b]: lim(L.zonas[b] + PESO[k], 0) }, caras: cara && !L.caras.includes(cara) ? [...L.caras, cara] : L.caras, ...(k === 'detencion' ? { det: L.det + 1, ult: s.day } : {}) }); }
export const INC_T: Record<Incidente['k'], string> = { disparos: 'Disparos', agresion: 'Agresión', registro: 'Objetos intervenidos', fuga: 'Huida', detencion: 'Detención', arma: 'Arma a la vista', soborno: 'Intento de soborno' };
/** De 0 a 1: las ganas que tiene un agente de pararte aquí y ahora. */
export function recelo(b: BarrioId, quien: PersonId) { const L = ley(), s = org.get(); return Math.min(1, s.heat / 130 + L.zonas[b] / 260 + (L.caras.includes(quien) ? 0.14 : 0) + Math.min(0.15, L.det * 0.04) + (s.control === b ? 0.3 : 0)); }
export const NIVEL_LEY = () => { const h = org.get().heat; return h < 12 ? 'No saben quién eres' : h < 32 ? 'Les suena tu cara' : h < 60 ? 'Te tienen en la lista' : 'Te están buscando'; };
/** La detención, en los papeles: fuera el efectivo de encima y lo que no debería estar en la bolsa. Lo guardado y lo que es tuyo se queda. */
export function pasaPorComisaria(l: string, b: BarrioId, cara: PersonId): { dinero: number; cosas: { id: string; n: number; p?: string; q?: number; name?: string }[] } {
  const s = org.get(), dinero = isMirror() ? 0 : Math.max(0, s.money), malo = s.bolsa.filter((q) => ['producto', 'paquete', 'glock', 'cargador', 'alijo', 'bulto'].includes(q.id)), cosas = malo.map((q) => ({ id: q.id, n: q.n, p: q.p, q: q.q })); const listos = new Set(malo.filter((q) => q.o).map((q) => q.o)); if (dinero) money('Intervenido en la detención', 'otros', -dinero);
  org.set({ bolsa: org.get().bolsa.filter((q) => !malo.includes(q)), mano: -1, balas: malo.some((q) => q.id === 'glock') ? 0 : s.balas, orders: org.get().orders.map((o) => (listos.has(o.id) ? { ...o, bolsa: false, state: 'aceptado' as const, made: 0, look: 0, grade: 0 } : o)) }); anotaLey('detencion', l, b, cara); heat(-Math.min(45, s.heat * 0.6)); const t = hampa().trabajo; if (t && cosas.some((c) => c.id === 'bulto')) { pon_({ trabajo: null }); relB(t.b, -10, 'La policía se quedó su bulto', -14); ponB(t.b, { rotos: estado(t.b).rotos + 1 }); tell(t.who, 'Ya me he enterado. Lo del bulto lo apunto a tu cuenta.'); }
  addRep(-3); for (const k of BANDA_IDS) if (estado(k).sabe) relB(k, k === 'orvalle' ? -5 : k === 'novena' ? 2 : -1, 'Te detuvieron'); sonado('detencion', `la policía se llevó a alguien en ${l}`); suceso('policia', b, `Te detuvieron en ${l}.`); const mas = CONTACTS.filter((c) => knows(c.id)).slice(0, 2); for (const c of mas) if (Math.random() < 0.5) { mueve(c.id, { conf: -3 }, 'Te detuvieron'); tell(c.id, pick(['Me han dicho que dormiste poco. ¿Has hablado de mí?', 'Estos días mejor nos vemos en otro sitio.'])); } return { dinero, cosas };
}

// ------------------------------------------------------------------ cada mañana
/** La ciudad se mueve: cajas, barrios, alianzas, clientes y memoria de la policía. */
export function amaneceHampa(day: number) {
  const s = org.get(), exito = s.hist.length ? s.hist[s.hist.length - 1].in : 0, h = hampa();
  for (const k of BANDA_IDS) { const e = estado(k), z = Object.values(e.inf).reduce((a, v) => a + v, 0); let rel = e.rel; rel += rel > 12 ? -0.6 : rel < -12 ? 0.9 : 0; if (hampa().con === k) rel += 1.2; ponB(k, { caja: Math.round(Math.max(200, e.caja + z * 1.1 - 130)), rel: lim(rel) }); const meta = BARRIO_IDS.filter((b) => e.inf[b] > 3); const b = pick(meta); influye(k, b, Math.random() * 3.4 - 1.2); if (e.inf[BANDAS[k].casa] < 45) influye(k, BANDAS[k].casa, 3); }
  for (const c of Object.keys(h.lazos)) { const [a, b] = c.split('|') as BandaId[], v = h.lazos[c], base = { 'novena|salitre': -38, 'orvalle|salitre': 12, 'novena|orvalle': -8 }[c] ?? 0; pon_({ lazos: { ...hampa().lazos, [c]: lim(v + (base - v) * 0.06 + (Math.random() - 0.5) * 7) } }); const w = hampa().lazos[c]; if (Math.sign(Math.round(w / 35)) !== Math.sign(Math.round(v / 35)) && day > 2) suceso('lazo', BANDAS[a].casa, `${BANDAS[a].name} y ${BANDAS[b].name}: ${LAZO_T(w).toLowerCase()}.`, [a, b]); }
  const L = ley(); ponL({ zonas: Object.fromEntries(BARRIO_IDS.map((b) => [b, lim(6 + (L.zonas[b] - 6) * 0.8, 0)])) as Record<BarrioId, number>, caras: day - Math.max(L.ult, ...L.inc.filter((i) => i.k !== 'detencion').map((i) => i.d), 0) > 5 ? L.caras.slice(0, -1) : L.caras });
  const t = hampa().trabajo; if (t && t.hasta < day) abandona('Se te pasó el plazo de un encargo'); pon_({ ofertas: hampa().ofertas.filter((o) => day - o.dia < 2) });
  // clientes: quien no fue a tiempo los pierde; y cuanto mejor te va, más ojos hay puestos en los tuyos
  for (const [id, c] of Object.entries(hampa().clientes) as [PersonId, NonNullable<Hampa['clientes'][PersonId]>][]) if (c.e === 'tentado' && day - c.d >= 2) { if (meCree(id) && Math.random() < 0.5) { ponC(id, null); tell(id, 'Al final me quedo donde estaba. Tampoco eran para tanto.'); } else pierdeCliente(id); } else if (c.e === 'perdido' && day - c.d > 6 && Math.random() < 0.35) { ponC(id, { ...c, e: 'tentado', d: day }); tell(id, `${BANDAS[c.b].name} ha subido el precio. Si pasas por aquí, igual volvemos a hablar.`); }
  if (s.done < 2) return; const mios = [...CONTACTS.map((c) => c.id), ...VECINOS].filter((id) => esDeAlguien(id) && !disputa(id)); if (mios.length > 1 && Object.keys(hampa().clientes).length < 3 && Math.random() < 0.28 + Math.min(0.3, exito / 2200)) { const id = pick(mios), b = [...BANDA_IDS].filter((k) => hampa().con !== k && estado(k).tregua <= day).sort((x, y) => estado(y).inf[barrioDeCliente(id)] * (1.3 - estado(y).rel / 100) - estado(x).inf[barrioDeCliente(id)] * (1.3 - estado(x).rel / 100))[0]; if (b) tienta(id, b); }
  const sabe = BANDA_IDS.filter((k) => estado(k).sabe && !hostil(k) && !ofertasDe(k).length); if (sabe.length && !hampa().trabajo && Math.random() < 0.6) ofrece(pick(sabe), true);
  if (exito > 260) { const b = dueña(pick(BARRIO_IDS.filter((z) => s.barrios[z] > 12).concat('plaza'))); if (b && !estado(b).sabe) { presenta(b); tell(BANDAS[b].mano, { salitre: 'Te va bien. Aquí nos alegramos por la gente a la que le va bien. Pásate por la dársena.', novena: 'Mueves dinero en mi zona. Ven al patio de la Nueve y lo hablamos.', orvalle: 'Hemos observado su trabajo con interés. Doña Regina le recibirá cuando guste.' }[b]); } else if (b && hampa().con !== b && estado(b).tregua <= day && estado(b).rel < 10) { relB(b, -3 - BANDAS[b].agresiva * 3, 'Creces en su barrio'); if (Math.random() < 0.5) tell(BANDAS[b].mano, b === 'novena' ? `En ${BARRIOS[BANDAS[b].casa].name} se aporta. Lo hablamos o lo hablan otros.` : 'Convendría llegar a un acuerdo. Antes de que haga falta.'); } }
}
alba.f.push(amaneceHampa);
/** Un nombre que no estaba en la agenda, a cambio de un favor. */
export function contactoDe(b: BandaId): PersonId | null { const L = CONTACTS.filter((c) => !knows(c.id) && c.horario.length); const c = L.sort((x, y) => estado(b).inf[y.barrio] - estado(b).inf[x.barrio])[0]; return c?.id ?? null; }
export const darBulto = (t: Trabajo) => mete('bulto', 1, { de: t.who }) > 0;

