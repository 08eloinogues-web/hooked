/** La clientela de la calle: quién compra, qué le gusta, cuánto puede gastar, qué le pareció lo último y hasta dónde llega regateando.
 *  Productos, precios y efectos son inventados; aquí solo hay gustos, cuentas y memoria. Nada de esto toca a los cuerpos ni a la pantalla. */
import { barrioDe, CONTACTS, PRODUCT_IDS, PRODUCTS, QUALITY, type PersonId, type ProductId, type Quality } from '../org/catalog';
import { addRep, org, pagan, rel } from '../org/org';
import { una, voz } from './Charla';
import { hace } from './Memoria';
import { PERSONAS, suerte, VECINOS } from './Persona';
import { alba, conmueve, etapa, ficha, mueve, pon, recuerda } from './Vida';

export type Estilo = 'impulsivo' | 'exigente' | 'desconfiado' | 'fiel' | 'curioso' | 'ajeno';
export const ESTILO: Record<Estilo, { name: string; text: string }> = {
  impulsivo: { name: 'Impulsivo', text: 'Decide deprisa. Si le gusta, paga; si le cansas, se va.' }, exigente: { name: 'Exigente', text: 'Mira mucho la calidad y no perdona una mala partida.' }, desconfiado: { name: 'Desconfiado', text: 'Le cuesta empezar. Una recomendación pesa más que un precio.' },
  fiel: { name: 'Fiel', text: 'Si le tratas bien, repite siempre contigo.' }, curioso: { name: 'Curioso', text: 'Quiere probar cosas nuevas. Lo repetido le aburre.' }, ajeno: { name: 'No compra', text: 'No le interesa, y no va a cambiar de idea.' } };
interface Perfil { e: Estilo; /** de −1 a 1; lo que no está, ni frío ni calor */ g: Partial<Record<ProductId, number>>; /** lo que puede gastar en un día */ bolsillo: number; /** 0 no mira el precio, 1 mira cada euro */ sens: number; /** cada cuántos días repite */ cada: number }
const P: Partial<Record<PersonId, Perfil>> = {
  rosa: { e: 'fiel', g: { rescoldo: 0.8, brea: 0.4, bruma: -0.7 }, bolsillo: 75, sens: 0.6, cada: 3 }, hugo: { e: 'impulsivo', g: { bruma: 0.85, rescoldo: 0.5, laca: 0.4, glaciar: -0.3 }, bolsillo: 85, sens: 0.7, cada: 2 },
  nadia: { e: 'desconfiado', g: { noctis: 0.9, cobalto: 0.6, escarcha: 0.4, rescoldo: -0.4 }, bolsillo: 340, sens: 0.2, cada: 5 }, tariq: { e: 'exigente', g: { brea: 0.75, laca: 0.9, bronce: 0.7, rescoldo: 0.1, bruma: -0.6 }, bolsillo: 260, sens: 0.5, cada: 4 },
  gloria: { e: 'impulsivo', g: { bruma: 0.9, escarcha: 0.6, noctis: 0.5, brea: -0.5, rescoldo: 0.2 }, bolsillo: 160, sens: 0.4, cada: 2 }, dani: { e: 'impulsivo', g: { rescoldo: 0.7, oxido: 0.85, duermevela: -0.4 }, bolsillo: 95, sens: 0.6, cada: 2 },
  marcos: { e: 'fiel', g: { rescoldo: 0.9, oxido: 0.4, laca: 0.2, ambar: -0.4 }, bolsillo: 90, sens: 0.6, cada: 3 }, elena: { e: 'exigente', g: { escarcha: 0.85, cobalto: 0.5, rescoldo: 0.15, brea: -0.6 }, bolsillo: 150, sens: 0.4, cada: 4 },
  pablo: { e: 'desconfiado', g: { rescoldo: 0.6, brea: 0.8, bruma: -0.8 }, bolsillo: 80, sens: 0.85, cada: 4 }, paseante0: { e: 'curioso', g: { duermevela: 0.9, escarcha: 0.6, rescoldo: 0.3, oxido: -0.3 }, bolsillo: 120, sens: 0.5, cada: 4 },
  paseante1: { e: 'desconfiado', g: { oxido: 0.75, bruma: 0.5, rescoldo: 0.4, laca: -0.3 }, bolsillo: 110, sens: 0.5, cada: 3 }, paseante2: { e: 'exigente', g: { bronce: 0.9, ambar: 0.8, duermevela: 0.5, rescoldo: -0.2, bruma: -0.9 }, bolsillo: 640, sens: 0.2, cada: 5 },
  paseante3: { e: 'curioso', g: { noctis: 0.7, glaciar: 0.85, bruma: 0.4, rescoldo: 0.15 }, bolsillo: 420, sens: 0.3, cada: 4 }, paseante4: { e: 'fiel', g: { brea: 0.75, rescoldo: 0.6, duermevela: 0.5, cobalto: -0.4 }, bolsillo: 130, sens: 0.5, cada: 3 },
};
const NADIE: Perfil = { e: 'ajeno', g: {}, bolsillo: 0, sens: 1, cada: 99 };
/** Los clientes grandes, los que encargan por cantidad, también tienen gustos: los suyos de siempre. */
const grandes = new Map<PersonId, Perfil>(CONTACTS.map((c) => { const r = PERSONAS[c.id].r; return [c.id, { e: r.desconfiado > 0.75 ? 'desconfiado' : r.leal > 0.68 ? 'fiel' : r.impulsivo > 0.65 ? 'impulsivo' : 'exigente', g: Object.fromEntries(c.likes.map((p, i) => [p, 0.85 - i * 0.12])), bolsillo: Math.round(170 * c.purse * (1 + c.level)), sens: Math.max(0.1, 0.9 - (c.purse - 1) * 1.6), cada: 3 } as Perfil]; }));
export const perfil = (id: PersonId): Perfil => P[id] ?? grandes.get(id) ?? NADIE;
export const esCliente = (id: PersonId) => !!P[id] || grandes.has(id);

// ------------------------------------------------------------------ lo que recuerda
export interface Probado { p: ProductId; q: Quality; v: number; d: number }
export interface Operacion { d: number; p: ProductId; q: Quality; n: number; pago: number }
export interface Encargo { p: ProductId; n: number; pr: number; d: number; /** le has dicho que sí */ ok: boolean }
/** La cuenta de alguien contigo. */
export interface Cuenta { /** ganas de comprarte, 0 a 100 */ int: number; /** cómo le ha ido, 0 a 100; −1 si aún no hay nada que juzgar */ sat: number; pro: Probado[]; ops: Operacion[]; gasto: number; /** lo que ya ha gastado hoy y las muestras que le has ofrecido: [día, euros, ofertas] */ hoy: [number, number, number]; /** la última propuesta que no cuajó */ no: { d: number; p: ProductId; pr: number } | null; /** quién le habló de ti, y si bien o mal */ ref: { id: PersonId; bien: boolean } | null; pide: Encargo | null }
export const CUENTA = (): Cuenta => ({ int: 0, sat: -1, pro: [], ops: [], gasto: 0, hoy: [0, 0, 0], no: null, ref: null, pide: null });
export const cuentaDe = (id: PersonId): Cuenta => ficha(id).com ?? CUENTA();
const anota = (id: PersonId, d: Partial<Cuenta>) => pon(id, { com: { ...cuentaDe(id), ...d } });
const lim = (v: number, a = 0, b = 100) => Math.max(a, Math.min(b, v)), hoy = () => org.get().day;
const deHoy = (c: Cuenta): [number, number, number] => (c.hoy[0] === hoy() ? c.hoy : [hoy(), 0, 0]);
export const haProbado = (id: PersonId, p: ProductId) => cuentaDe(id).pro.find((q) => q.p === p) ?? null;
/** Lo que mejor le ha parecido hasta ahora. */
export const favorito = (id: PersonId) => [...cuentaDe(id).pro].sort((a, b) => b.v - a.v)[0] ?? null;
export const bolsilloHoy = (id: PersonId) => Math.max(0, perfil(id).bolsillo - deHoy(cuentaDe(id))[1]);
/** Cómo está la relación, en una palabra. */
export type Estado = 'desconocido' | 'sin interés' | 'por probar' | 'interesado' | 'tibio' | 'cliente' | 'cliente fiel' | 'molesto';
export function estadoDe(id: PersonId): Estado { const c = cuentaDe(id), e = etapa(id); if (e === 'enfrentado' || e === 'distante' || (c.sat >= 0 && c.sat < 28)) return 'molesto'; if (!esCliente(id)) return c.hoy[2] ? 'sin interés' : ficha(id).s ? 'sin interés' : 'desconocido'; if (c.ops.length >= 4 && c.sat >= 62) return 'cliente fiel'; if (c.ops.length) return 'cliente'; if (!c.pro.length) return ficha(id).n > 1 || ficha(id).s ? 'por probar' : 'desconocido'; return c.int >= 48 ? 'interesado' : 'tibio'; }
export const interesT = (v: number) => (v >= 80 ? 'Muy interesado' : v >= 55 ? 'Interesado' : v >= 30 ? 'Se lo piensa' : v > 0 ? 'Poco interés' : 'Sin interés');
export const valoraT = (v: number) => (v >= 80 ? 'Excelente' : v >= 62 ? 'Le gusta' : v >= 42 ? 'Correcto' : 'No le convence');

// ------------------------------------------------------------------ la muestra
/** ¿La coge? Depende de cómo es, de quién le ha hablado de ti y de cuántas veces se lo has ofrecido ya hoy. */
export function aceptaMuestra(id: PersonId, p: ProductId, insiste = false): { ok: boolean; por: 'si' | 'ajeno' | 'repetida' | 'desconfia' | 'harto' | 'molesto' } {
  const c = cuentaDe(id), pf = perfil(id), r = PERSONAS[id].r, f = ficha(id), h = deHoy(c), ya = c.pro.find((q) => q.p === p); anota(id, { hoy: [h[0], h[1], h[2] + 1] }); if (pf.e === 'ajeno') return { ok: false, por: 'ajeno' }; if (etapa(id) === 'enfrentado' || (c.sat >= 0 && c.sat < 18)) return { ok: false, por: 'molesto' }; if (h[2] >= 3) return { ok: false, por: 'harto' }; if (ya && hoy() - ya.d < 3) return { ok: false, por: 'repetida' };
  const k = 0.6 + r.curioso * 0.25 + r.impulsivo * 0.25 - r.desconfiado * 0.52 - (pf.e === 'desconfiado' ? 0.2 : 0) + (c.ref ? (c.ref.bien ? 0.45 : -0.3) : 0) + (rel(id).v - 50) / 160 + f.cer / 160 - f.ten / 90 + (c.pro.some((q) => q.v > 60) ? 0.3 : 0) + (insiste ? 0.16 + r.amable * 0.12 - r.temperamento * 0.14 : 0) - org.get().heat / 380;
  return suerte(id, hoy(), 'muestra', h[2]) < k ? { ok: true, por: 'si' } : { ok: false, por: 'desconfia' };
}
/** Qué le parece. Su gusto manda; la calidad pesa más en quien entiende. */
export function valora(id: PersonId, p: ProductId, q: Quality) { const pf = perfil(id), g = pf.g[p] ?? 0, e = pf.e === 'exigente' ? 17 : 11, nuevo = pf.e === 'curioso' && !haProbado(id, p) ? 8 : 0; return Math.round(lim(48 + g * 34 + (q - 1) * e + nuevo + (suerte(id, p, 'gusto') - 0.5) * 10, 4, 98)); }
/** Se la queda: valora, se acuerda y cambia lo que piensa de ti. */
export function prueba(id: PersonId, p: ProductId, q: Quality) {
  const v = valora(id, p, q), c = cuentaDe(id), d = hoy(), P_ = PRODUCTS[p].name; anota(id, { pro: [{ p, q, v, d }, ...c.pro.filter((x) => x.p !== p)].slice(0, 12), int: Math.round(lim(Math.max(c.int * 0.6, 0) * 0.4 + v * 0.95, 0, 100)), sat: c.sat < 0 ? v : Math.round(c.sat * 0.8 + v * 0.2) });
  recuerda(id, 'muestra', v >= 62 ? `me diste a probar ${P_} y me gustó` : v >= 42 ? `me diste a probar ${P_}, sin más` : `me diste a probar ${P_} y no era para mí`, v >= 62 ? 6 : 5, { q: p }); mueve(id, { conf: v >= 62 ? 4 : v >= 42 ? 1.5 : -1, cer: 6 }); if (v >= 75) conmueve(id, 'contento', 0.6, `lo bueno que es lo de ${P_}`); return v;
}

// ------------------------------------------------------------------ el precio
/** Lo que se suele pagar por esto en esta zona. */
export const corriente = (p: ProductId, q: Quality, x: number, z: number) => Math.max(1, Math.round(PRODUCTS[p].price * QUALITY[q].pay * pagan(barrioDe(x, z))));
/** Lo máximo que pagaría por unidad. Nunca se dice: se nota en cómo responde. */
export function tope(id: PersonId, p: ProductId, q: Quality, n: number, base: number) { const pf = perfil(id), c = cuentaDe(id), pr = haProbado(id, p), v = pr?.v ?? 44, sat = c.sat < 0 ? 50 : c.sat; const k = 0.66 + (v / 100) * 0.72 + (sat - 50) / 420 + (rel(id).v - 50) / 480 - pf.sens * 0.17 - Math.max(0, n - 1) * 0.018 + (pr && q > pr.q ? 0.05 : 0); return Math.max(1, Math.min(Math.round(base * k), Math.floor(bolsilloHoy(id) / Math.max(1, n)))); }
/** Cuántas querría como mucho de una vez. */
export const cuantas = (id: PersonId, base: number) => Math.max(0, Math.min(10, Math.floor(bolsilloHoy(id) / Math.max(1, base * 0.72))));
export interface Mesa { id: PersonId; p: ProductId; q: Quality; n: number; base: number; /** lo que le queda de paciencia */ paz: number; /** lo que ofrece */ contra: number; final: boolean; vueltas: number }
export const mesa = (id: PersonId, p: ProductId, q: Quality, n: number, base: number): Mesa => ({ id, p, q, n, base, paz: 1.6 + PERSONAS[id].r.paciente * 2.6 - (perfil(id).e === 'impulsivo' ? 0.6 : 0) + (cuentaDe(id).ops.length > 2 ? 0.6 : 0), contra: 0, final: false, vueltas: 0 });
export type Respuesta = { k: 'acepta' | 'encantado' | 'contra' | 'final' | 'caro' | 'se va' | 'sin dinero'; pr: number };
/** Le pones precio. Acepta, contraoferta, se ofende o se marcha. */
export function propone(M: Mesa, pr: number): Respuesta {
  const T = tope(M.id, M.p, M.q, M.n, M.base), r = PERSONAS[M.id].r, e = perfil(M.id).e, x = pr / T; M.vueltas++; if (bolsilloHoy(M.id) < Math.min(M.base * 0.4, pr)) return { k: 'sin dinero', pr: 0 }; if (pr <= T || (M.contra && pr <= M.contra)) return { k: x < 0.74 ? 'encantado' : 'acepta', pr };
  M.paz -= x > 1.7 ? 2.2 : x > 1.3 ? 1.35 : 0.8 + r.temperamento * 0.25; if (M.vueltas === 1) M.paz = Math.max(0.3, M.paz); if (M.final || M.paz <= 0) return { k: 'se va', pr: 0 }; if (x > 1.7) return { k: 'caro', pr: 0 };
  // cede un poco cada vez, desde bastante por debajo hasta su límite
  const suelo = T * (e === 'impulsivo' ? 0.92 : e === 'fiel' ? 0.9 : 0.8), de = M.contra || suelo, sube = M.contra ? de + (T - de) * (0.45 + r.amable * 0.25) : suelo; M.contra = Math.max(1, Math.min(T, Math.round(sube))); if (M.paz < 1 || T - M.contra < 1.5) { M.final = true; M.contra = T; return { k: 'final', pr: T }; } return { k: 'contra', pr: M.contra };
}
/** Trato hecho: la cuenta, lo que le ha parecido y las ganas de volver. El dinero lo mueve el negocio, no esto. */
export function cierra(M: Mesa, pr: number) {
  const { id, p, q, n } = M, c = cuentaDe(id), h = deHoy(c), ya = haProbado(id, p), v = ya && ya.q === q ? ya.v : valora(id, p, q), justo = lim(70 - (pr / M.base - 0.9) * (40 + perfil(id).sens * 70), 0, 100), s = v * 0.62 + justo * 0.38, d = hoy(); const e = perfil(id).e, peso = e === 'exigente' ? 0.45 : 0.32;
  anota(id, { ops: [{ d, p, q, n, pago: n * pr }, ...c.ops].slice(0, 14), gasto: c.gasto + n * pr, hoy: [h[0], h[1] + n * pr, h[2]], sat: Math.round(c.sat < 0 ? s : c.sat + (s - c.sat) * peso), int: Math.round(lim(c.int * 0.5 + v * 0.5 - 6)), pro: [{ p, q, v, d }, ...c.pro.filter((w) => w.p !== p)].slice(0, 12), no: null, pide: c.pide?.p === p ? null : c.pide });
  mueve(id, { conf: s >= 60 ? 4 : s >= 42 ? 1.5 : -2, cer: 7, ten: s < 30 ? 6 : -4 }); if (s >= 72) addRep(1); return s;
}
/** Se ha ido sin comprar. */
export function rompe(M: Mesa, pr: number) { const r = PERSONAS[M.id].r, x = pr / Math.max(1, M.base), c = cuentaDe(M.id); anota(M.id, { no: { d: hoy(), p: M.p, pr }, int: Math.round(lim(c.int - 14 - r.temperamento * 12)) }); recuerda(M.id, 'rechazo', `me pediste ${pr} € por ${PRODUCTS[M.p].name} y lo dejamos`, 5, { q: M.p }); mueve(M.id, { conf: x > 1.5 ? -5 : -1.5, ten: x > 1.5 ? 6 + r.temperamento * 8 : 2 }); }

// ------------------------------------------------------------------ contactos y recomendaciones
/** ¿Te da su número? Quien se fía poco quiere haber comprado antes. */
export function daContacto(id: PersonId): boolean { const c = cuentaDe(id), pf = perfil(id); if (pf.e === 'ajeno' || etapa(id) === 'enfrentado') return false; if (pf.e === 'desconfiado') return c.ops.length > 0 && c.sat >= 45; return c.ops.length > 0 ? c.sat >= 35 : c.int >= (pf.e === 'exigente' ? 66 : 50); }
/** A quién le puede hablar de ti: alguien cercano que compraría y no te ha probado. */
export const aQuien = (id: PersonId): PersonId | null => PERSONAS[id].lazos.map((l) => l.id).find((o) => !!P[o] && !cuentaDe(o).ref && !cuentaDe(o).pro.length) ?? null;
export const recomendaria = (id: PersonId) => { const c = cuentaDe(id); return c.ops.length >= 2 && c.sat >= 64 && !!aQuien(id); };
/** Le habla de ti. Bien, y abre una puerta; mal, y la cierra. */
export function recomienda(id: PersonId, bien = true): PersonId | null { const o = aQuien(id); if (!o) return null; const c = cuentaDe(o); anota(o, { ref: { id, bien }, int: bien ? Math.max(c.int, 38) : c.int }); recuerda(o, 'oido', bien ? `${PERSONAS[id].nombre.split(' ')[0]} me habló bien de lo que vendes` : `${PERSONAS[id].nombre.split(' ')[0]} me dijo que no te comprara`, 5, { q: 'ref:' + id }); mueve(o, { conf: bien ? 6 : -8 }); if (bien) pon(o, { s: true }); return o; }
/** Cada mañana: las ganas vuelven o se enfrían, y quien quedó mal lo cuenta. */
export function amaneceComercio(day: number) { for (const id of [...VECINOS, ...grandes.keys()]) { const c = ficha(id).com; if (!c || !esCliente(id)) continue; const u = c.ops[0]?.d ?? c.pro[0]?.d ?? day, pf = perfil(id), f = favorito(id), sube = f && f.v >= 55 && day - u >= pf.cada ? 9 : -3; anota(id, { int: Math.round(lim(c.int + sube, 0, 100)), pide: c.pide && c.pide.d < day ? null : c.pide }); if (c.pide && c.pide.d < day && c.pide.ok) { anota(id, { sat: lim((c.sat < 0 ? 50 : c.sat) - 18) }); recuerda(id, 'fallo', `no me trajiste lo de ${PRODUCTS[c.pide.p].name}`, 7, { q: c.pide.p }); mueve(id, { conf: -6, ten: 14 }); } if (c.sat >= 0 && c.sat < 26 && suerte(id, day, 'mala') < 0.4) recomienda(id, false); } }
/** Lo que pediría hoy: lo que más le gustó, a un precio que le sale a cuenta. */
export function querria(id: PersonId): Encargo | null { const c = cuentaDe(id), f = favorito(id); if (!f || f.v < 55 || c.pide || bolsilloHoy(id) < 10) return null; const u = Math.round(PRODUCTS[f.p].price * QUALITY[f.q].pay), n = Math.max(1, Math.min(5, Math.floor((perfil(id).bolsillo / u) * (0.5 + suerte(id, hoy(), 'cuantas') * 0.4)))); return { p: f.p, n, pr: Math.max(1, Math.round(u * (0.9 + (f.v - 55) / 200 - perfil(id).sens * 0.08))), d: hoy() + 1, ok: false }; }
export const encarga = (id: PersonId, e: Encargo | null) => anota(id, { pide: e });

// ------------------------------------------------------------------ lo que dice
type Sit = 'nuevo' | 'ref' | 'refmal' | 'probo' | 'nogusto' | 'compro' | 'fiel' | 'molesto' | 'nocuajo' | 'encargo' | 'ajeno' | 'coge' | 'desconfia' | 'repetida' | 'harto' | 'nointeresa' | 'encanta' | 'gusta' | 'regular' | 'no' | 'cuanto' | 'acepta' | 'encantado' | 'contra' | 'final' | 'caro' | 'seva' | 'sindinero' | 'busca' | 'nobusca' | 'contactosi' | 'contactono' | 'recomienda' | 'adios' | 'rebaja' | 'sinprobar';
type Voces = { todos: string[] } & Partial<Record<Estilo, string[]>>;
const DICE: Record<Sit, Voces> = {
  nuevo: { todos: ['¿Sí? ¿Qué vendes?', 'Dime qué llevas.', '¿Nos conocemos?'], desconfiado: ['¿Quién te manda?', 'No compro a gente que no conozco.', 'Habla bajo. ¿Qué quieres?'], impulsivo: ['¿Qué traes? Enséñamelo.', 'Si es bueno, me interesa. Dispara.'], exigente: ['Te escucho. Pero no me hagas perder el tiempo.', 'Si es lo de siempre, ahórratelo.'], curioso: ['¿Eso que llevas es nuevo?', 'A ver, sorpréndeme.'], ajeno: ['No, gracias.', 'No compro nada en la calle.'] },
  ref: { todos: ['{R} me habló de ti. Dice que lo tuyo merece la pena.', 'Eres quien le vende a {R}, ¿no? Te esperaba.'] }, refmal: { todos: ['{R} me ha contado cómo trabajas. Así que convénceme.', 'Ya me han avisado de ti.'] },
  probo: { todos: ['Lo de {P} no estaba mal. ¿Traes más?', 'Sigo dándole vueltas a lo que probé. {P}, ¿verdad?'], impulsivo: ['¡Por fin! ¿Tienes {P}?', 'Llevo desde {D} pensando en {P}.'], exigente: ['{P} tenía nivel. Si lo mantienes, hablamos.', 'La muestra de {D} prometía.'], desconfiado: ['Vale, {P} era bueno. Eso ya es algo.', 'Me acuerdo de {P}. ¿Será igual el resto?'], curioso: ['{P} me gustó. ¿Y qué más tienes?', 'Lo de {D} me dejó con ganas de ver otra cosa.'] },
  nogusto: { todos: ['Lo último que me diste no era para mí. ¿Traes otra cosa?', '{P} no me convenció. Espero que esto sea mejor.'], exigente: ['{P} no daba la talla. ¿Has mejorado algo?'] },
  compro: { todos: ['Aquí estás. ¿Qué tienes hoy?', 'Lo de {D} salió bien. ¿Repetimos?', '¿Traes lo mío?'], impulsivo: ['Dime que llevas algo encima.', 'Me pillas con ganas de gastar.'], exigente: ['La última partida cumplía. ¿Esta también?', '¿Misma calidad que {D}?'], desconfiado: ['Rápido y sin mirar alrededor. ¿Qué hay?', 'De momento no me has fallado.'] },
  fiel: { todos: ['A ti te compro con los ojos cerrados. ¿Qué hay?', 'Sabes lo que me gusta. Dime.', 'Te guardo el sitio y tú me guardas lo bueno. ¿Qué traes?'] },
  molesto: { todos: ['Después de lo último, no sé qué haces aquí.', '¿Otra vez? Pues empieza por arreglar lo de antes.', 'Lo que me vendiste no valía lo que pagué.'] }, nocuajo: { todos: ['Si vienes con el precio de {D}, ahórratelo.', '¿Has bajado el precio?', 'La otra vez pedías demasiado.'], impulsivo: ['¿Hoy sí vas a ponerme un precio normal?'] },
  encargo: { todos: ['¿Me lo has traído?', 'Quedamos en {N} de {P}. ¿Los llevas?', 'Te esperaba. {N} de {P}, a {E} €.'] }, ajeno: { todos: ['No me interesa. De verdad.', 'Eso no va conmigo.', 'No insistas. No compro.', 'Guárdate eso, anda.'] },
  coge: { todos: ['A ver.', 'Trae, que lo vea.', 'Bueno. Por mirar…'], impulsivo: ['Dámelo, dámelo.', '¿Gratis? Pues claro.'], exigente: ['Déjame verlo de cerca.', 'Veamos si es lo que dices.'], desconfiado: ['Rápido. Y si es malo, no vuelvas.', 'Está bien. Solo esto.'], curioso: ['¿Qué es? Dame, dame.', 'Ese no lo había visto.'] },
  desconfia: { todos: ['No acepto nada de alguien a quien no conozco.', 'Gratis no hay nada. ¿Dónde está el truco?', 'Hoy no. Hay demasiada gente mirando.'], impulsivo: ['Ahora no me pillas de humor.'], exigente: ['No pruebo cualquier cosa. Primero dime qué es.'] },
  repetida: { todos: ['Ese ya me lo diste. Si quiero más, lo pago.', 'Ya lo probé. Ahora dime cuánto.'] }, harto: { todos: ['Ya está bien por hoy.', 'Me lo has ofrecido tres veces. Para.'] }, nointeresa: { todos: ['No.', 'Que no.'] },
  encanta: { todos: ['Madre mía. ¿De dónde sale esto?', 'Esto sí. ¿Cuánto tienes?'], exigente: ['Impecable. Hacía tiempo que no veía algo así.', 'Color, corte, acabado. Le pongo un diez.'], desconfiado: ['Vale. Me callo. Es muy bueno.', 'No esperaba esto.'], impulsivo: ['¡Ostras! Quiero más. Ya.', 'Esto es una locura.'], curioso: ['No se parece a nada de lo que he visto.', 'Qué cosa más rara y qué buena.'], fiel: ['Esto es justo lo que buscaba.', 'Aquí tienes a alguien que va a repetir.'] },
  gusta: { todos: ['Está bien. Está bastante bien.', 'Me gusta. Hablemos.'], exigente: ['Correcto. Tiene oficio detrás.', 'Por encima de la media. No se lo digas a nadie.'], desconfiado: ['Mejor de lo que pensaba.', 'Hm. No está mal.'], impulsivo: ['Oye, pues sí.', 'Me vale. ¿Cuánto?'] },
  regular: { todos: ['Ni frío ni calor.', 'Normal. Lo he visto mejor.', 'Depende del precio.'], exigente: ['Le falta acabado.', 'Pasable, y estoy siendo amable.'] }, no: { todos: ['No es lo mío.', 'Esto no me dice nada.', 'No. Lo siento.'], exigente: ['Con esto no vas a ninguna parte.'], impulsivo: ['Puf. Qué va.'] },
  cuanto: { todos: ['¿Y cuánto pides?', 'Dime un precio.', 'Pon tú la cifra.'], desconfiado: ['¿Cuánto? Y no te pases.'], exigente: ['Dame una cifra razonable.'] }, acepta: { todos: ['Hecho.', 'De acuerdo. Dámelo.', 'Me parece justo.'], impulsivo: ['Venga, va.', 'Trato hecho, dame.'], exigente: ['Es lo que vale. Conforme.'], desconfiado: ['Vale. Rápido, antes de que nos vean.'], fiel: ['Contigo no discuto. Hecho.'] },
  encantado: { todos: ['¿Solo eso? Hecho, antes de que te arrepientas.', 'A ese precio, sin pensarlo.'], exigente: ['Me sorprendes con ese precio. Hecho.'] }, contra: { todos: ['No llego. Te doy {E}.', 'Mucho. {E} y cerramos.', '{E} por unidad. Piénsalo.'], exigente: ['Por esa calidad, {E}. No más.', 'Yo lo dejaría en {E}.'], impulsivo: ['Uf. ¿{E}?', 'Dame {E} y no le doy más vueltas.'], desconfiado: ['Me estás probando. {E}.', '{E}, y ya me arriesgo bastante.'] },
  final: { todos: ['{E}. Es mi última palabra.', 'De {E} no paso.', 'O {E}, o lo dejamos.'] }, caro: { todos: ['¿Estás de broma? Baja de las nubes.', 'Con eso pago el alquiler. Otro precio.', 'Ni loc@.'] }, seva: { todos: ['Déjalo. No nos vamos a entender.', 'Se acabó. Búscate a otra persona.', 'He perdido bastante tiempo.'], impulsivo: ['Paso. Me aburres.'], fiel: ['Hoy no. Otro día será.'] },
  sindinero: { todos: ['Hoy no me queda dinero. Pásate mañana.', 'Estoy a cero. Otro día.'] }, busca: { todos: ['Algo como {G}. Si lo consigues, habla conmigo.', '{G}. Eso es lo que me gusta.', 'Dicen que alguien mueve {G}. ¿Eres tú?'], exigente: ['{G}, y bien hecho. Lo demás no me interesa.'], curioso: ['Lo que no haya probado. {G}, por ejemplo.'] }, nobusca: { todos: ['Nada. No busco nada.'] },
  contactosi: { todos: ['Apunta. Y escríbeme cuando tengas algo bueno.', 'Toma mi número. Solo para esto.', 'Guárdame. Yo te aviso cuando necesite.'], desconfiado: ['Te lo doy, pero nada de nombres por escrito.'], impulsivo: ['Claro. Escríbeme, que yo me olvido.'] }, contactono: { todos: ['Mi número no se lo doy a cualquiera.', 'Vamos a esperar un poco para eso.'], desconfiado: ['¿Mi número? Primero, que me fíe de ti.'] },
  recomienda: { todos: ['Habla con {O}. Le he dicho que vas a pasar.', '{O} busca algo así. Dile que vas de mi parte.'] }, adios: { todos: ['Ya nos veremos.', 'Hasta otra.', 'Sigo mi camino.'], desconfiado: ['No me has visto.'], impulsivo: ['¡Nos vemos!'] }, rebaja: { todos: ['Vale, eso cambia las cosas.'] }, sinprobar: { todos: ['¿Comprar sin verlo antes? Enséñame algo primero.', 'No pago por algo que no he probado.'] },
};
/** Una frase para este momento, con su voz. Las de su estilo pesan más que las de todos. */
export function habla(id: PersonId, k: Sit, v: Partial<Record<'P' | 'D' | 'E' | 'N' | 'G' | 'R' | 'O', string | number>> = {}) { const d = DICE[k], e = d[perfil(id).e], t = una(id, e ? [...e, ...(suerte(id, org.get().min, k) < 0.35 ? d.todos : [])] : d.todos), c = PERSONAS[id].coletilla, m = !PERSONAS[id].usted && suerte(id, Math.floor(org.get().min), k, 'col') < 0.16 && t.length < 46 && !['seva', 'nointeresa', 'coge'].includes(k) ? `${c[Math.floor(suerte(id, org.get().min, 'c') * c.length)]} ` : ''; const s = t.replace(/\{([A-Z])\}/g, (_, q) => String(v[q as 'P'] ?? '')); return voz(id, m + (m.trim().endsWith(',') ? s.charAt(0).toLowerCase() + s.slice(1) : s)); }
/** Cómo te recibe: por lo que ya ha pasado entre vosotros, no por azar. */
export function recibe(id: PersonId): { t: string; cara: string; k: Sit } {
  const c = cuentaDe(id), d = hoy(), e = estadoDe(id), f = favorito(id), u = c.ops[0], dia = (x: number) => hace(x, d); let k: Sit = 'nuevo', v = {}; if (!esCliente(id)) k = ficha(id).n > 1 && c.hoy[2] ? 'ajeno' : 'nuevo'; else if (c.pide?.ok) { k = 'encargo'; v = { P: PRODUCTS[c.pide.p].name, N: c.pide.n, E: c.pide.pr }; } else if (e === 'molesto') k = 'molesto'; else if (c.no && d - c.no.d < 5 && (!u || u.d < c.no.d)) { k = 'nocuajo'; v = { D: dia(c.no.d) }; } else if (e === 'cliente fiel') k = 'fiel'; else if (u) { k = 'compro'; v = { D: dia(u.d), P: PRODUCTS[u.p].name }; } else if (c.pro.length) { const q = c.pro[0]; k = f && f.v >= 55 ? 'probo' : 'nogusto'; v = { P: PRODUCTS[(k === 'probo' ? f! : q).p].name, D: dia((k === 'probo' ? f! : q).d) }; } else if (c.ref) { k = c.ref.bien ? 'ref' : 'refmal'; v = { R: PERSONAS[c.ref.id].nombre.split(' ')[0] }; }
  return { t: habla(id, k, v), cara: { molesto: 'enfado', refmal: 'serio', nocuajo: 'duda', fiel: 'alegre', compro: 'alegre', probo: 'alegre', ref: 'alegre', encargo: 'alegre' }[k as string] ?? (perfil(id).e === 'desconfiado' || perfil(id).e === 'ajeno' ? 'serio' : ''), k };
}
/** Lo que le gusta de lo que existe, según lo que ya sabes vender. */
export const gustos = (id: PersonId) => PRODUCT_IDS.filter((p) => (perfil(id).g[p] ?? 0) >= 0.5).sort((a, b) => perfil(id).g[b]! - perfil(id).g[a]!);
/** Lo que se ha averiguado de sus gustos: lo que ha probado y lo que te ha dicho. */
export const sabesDe = (id: PersonId) => { const c = cuentaDe(id), dijo = ficha(id).mem.some((m) => m.k === 'info' && m.q === 'busca'); return { bien: [...new Set([...c.pro.filter((q) => q.v >= 62).map((q) => q.p), ...(dijo ? gustos(id).slice(0, 2) : [])])], mal: c.pro.filter((q) => q.v < 42).map((q) => q.p) }; };
alba.f.push(amaneceComercio);
