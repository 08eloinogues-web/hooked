import { Store } from '../core/store';
import { BarrioId, BARRIO_IDS, BARRIOS, BOX_IDS, BoxId, BOXES, contact, CONTACTS, Especie, ESPECIES, ESPECIE_IDS, item, ITEMS, ItemId, LEVELS, MachineId, MACHINES, NAMES, NECESITA, ObjId, OBJETOS, PersonId, PlaceId, ProductId, PRODUCT_IDS, PRODUCTS, PROPERTIES, PropertyId, ObraId, OBRAS, obrasDe, precioObra, NEGOCIO_IDS, Quality, QUALITY, RawId, RAWS, TaskId, upPrice, VehicleId, VEHICLES, worker, WORKERS } from './catalog';
import { sanea, VIDA, Vida } from '../gente/Memoria';
import { PERSONAS } from '../gente/Persona';
import { ambiente, cabida, Donde, HEREDADO, Mueble, MuebleId, MUEBLES, ordena, suman } from './muebles';
import { ARTICULOS, CEPAS, Cepa, esProv, PROV_IDS, ProvId, tasa, tramo, Trato_, TRATO_0, UtilId, pideFermin, deTienda, PROV, hoyEmpeno } from './tiendas';
import { HAMPA, Hampa, saneaHampa } from './hampa';
import { Aspecto, DE_SERIE, efectoDe, ROPA_INICIAL, saneaAspecto, validaPrenda } from './ropa';

/** Una negociación, un pedido o el recuerdo de uno. */
export interface Order { id: number; who: PersonId; p: ProductId; n: number; q: Quality; box: BoxId; /** precio por unidad */ price: number; /** último día para entregar */ due: number; state: 'oferta' | 'aceptado' | 'listo'; /** solo lo acepta de tu mano */ meet: boolean; /** ya va en la bolsa */ bolsa?: boolean; /** paga muy por encima */ especial?: boolean; /** quiere cambiar lo hablado */ cambio?: { n?: number; due?: number; price: number; t: string } | null; left: number; /** lo que como mucho pagaría, por unidad */ top: number; made: number; /** suma de calidad y presentación de lo ya envasado */ look: number; grade: number; talk: Bubble[]; day: number }
export interface Bubble { me?: boolean; t: string }
export interface Staff { id: PersonId; task: TaskId; done: number; oops: number }
export interface Entry { n: number; day: number; label: string; kind: Kind; amount: number }
export type Kind = 'ventas' | 'material' | 'sueldos' | 'locales' | 'maquinas' | 'equipo' | 'otros';
export interface Note { n: number; day: number; who: PersonId; text: string; read: boolean; /** lo escribiste tú */ me?: boolean; min?: number; /** una llamada, cogida o perdida */ k?: 'llamada' | 'perdida'; /** lo que se puede contestar */ ops?: { text: string; k: string; a?: string; main?: boolean }[] }
/** Cómo va la relación con alguien. `racha` cuenta entregas buenas seguidas, o malas si es negativa; `hist` son los últimos tratos. */
export interface Rel { v: number; n: number; total: number; last: string; racha?: number; hist?: { day: number; p: ProductId; n: number; pay: number; ok: boolean }[] }
/** Una cosecha sin seleccionar: la calidad real de cada flor. */
export interface Lote { p: Especie; q: number[] }
/** Un hueco de la bolsa. */
export interface Hueco { id: ObjId; n: number; o?: number; p?: ProductId; q?: Quality; /** de quién es, para poder enseñarlo */ de?: PersonId }
export interface Ganga { id: string; que: 'material' | 'local'; ref: string; k: number; hasta: number; who: PersonId; t: string }
export interface Suelto { n0: number; b: Hueco; en: 'calle' | PlaceId; x: number; y: number; z: number; g: number }
export interface OrgState {
  v: 3; /** lo que se lleva encima, en billetes */ money: number; /** lo que está en casa, bajo llave */ guardado: number; rep: number; day: number; /** minutos desde las 08:00 */ min: number; heat: number; met: boolean; step: number;
  /** los muebles y lo que hay en cada hueco */ muebles: Mueble[]; /** último día en que se engrasó todo */ apunto: number; /** lo sucia que está cada mesa, de 0 a 1 */ mugre: Record<string, number>; /** el vivero, maceta a maceta */ macetas: Maceta[]; /** cosechas pendientes de pasar por la mesa de selección */ lotes: Lote[]; stock: Record<string, number>; raws: Record<RawId, number>; boxes: Record<BoxId, number>; machines: Partial<Record<MachineId, { l: number; wear: number; broken: boolean }>>; places: PropertyId[]; owned: ItemId[]; look: ItemId | ''; staff: Staff[]; orders: Order[]; rel: Partial<Record<PersonId, Rel>>; notes: Note[]; ledger: Entry[]; done: number; made: Record<ProductId, number>; earned: number; base: PlaceId; active: number; hist: { day: number; in: number; out: number; made: number }[]; today: { made: number; orders: number; oops: number }; packing: number; /** lo que está sobre la mesa de envasado, por si se va la luz */ hold: { p: ProductId; parts: number[] } | null;
  /** lo que se lleva encima */ bolsa: Hueco[]; mochila: 0 | 1 | 2; /** qué hueco va en la mano, o -1 */ mano: number; balas: number; /** con quién se puede hablar por el móvil */ conocidos: PersonId[]; barrios: Record<BarrioId, number>; coches: VehicleId[]; /** dónde se quedó cada uno */ aparcado: Partial<Record<VehicleId, [number, number, number]>>; /** salud de cada uno, de 0 a 1 */ chapa: Partial<Record<VehicleId, number>>; maletero: Hueco[]; ganga: Ganga | null; /** barrio con patrulla doble hoy */ control: BarrioId | ''; /** alijos que ya se han encontrado hoy */ alijos: number[]; /** lo que se ha dejado en el suelo, y dónde */ suelto: Suelto[]; /** lo que ya ha pasado en la historia, y lo que se decidió */ hitos: string[]; /** premio del club, una vez al día */ diana: number; /** lo que recuerda y siente cada persona del pueblo */ vida: Vida;
  /** cómo va vestido quien juega, y lo que hay en su armario */ aspecto: Aspecto; ropa: string[]; /** útiles y consumibles de las tiendas */ util: Partial<Record<UtilId, number>>; acabados: string[]; acabado: string; /** semillas de cepa, por especie y rareza */ cepas: Record<string, number>; /** lo que ya se ha comprado hoy de cada artículo */ gastado: Record<string, number>; prov: Record<ProvId, Trato_>; /** lo que Fermín se ha quedado: no vuelve a salir hasta otro día */ fermin: { trato: number; fuera: string[] }; obras: Partial<Record<PropertyId, ObraId[]>>; neg: Partial<Record<PropertyId, Neg>>; /** el color de cada coche, si no es el de serie */ pintura: Partial<Record<VehicleId, string>>;
  /** las otras organizaciones, y lo que sabe la policía */ hampa: Hampa; /** lo que recuerdan los locales: fichas, abonos, reservas, puntos */ casa: Record<string, number>;
}
/** Cómo va un negocio: abierto o no, con cuánta gente, a qué precio y qué se dice de él. */
export interface Neg { abierto: boolean; gente: number; precio: number; rep: number; hist: number[]; total: number; desde: number }
export const NEG_0 = (day: number): Neg => ({ abierto: true, gente: 1, precio: 1, rep: 50, hist: [], total: 0, desde: day });
export function MACETA(): Maceta { return { e: '', tierra: false, g: 0, agua: 0, mimo: 0, vida: 1, bicho: 0, n: 0 }; }
/* tres partidas: la primera guarda donde siempre, para que nadie pierda la suya */ const KEY = 'bajo-mano.v1', HUECO = 'bajo-mano.hueco', PARTIDAS = 3, claveDe = (n: number) => (n ? `${KEY}.${n + 1}` : KEY); let hueco = (() => { try { const n = +(localStorage.getItem(HUECO) ?? 0); return n > 0 && n < PARTIDAS ? Math.floor(n) : 0; } catch { return 0; } })(); /** Un día va de las 8:00 a las 4:00. */ export const DIA = 1200;
const ceros = () => Object.fromEntries(PRODUCT_IDS.map((p) => [p, 0])) as Record<ProductId, number>;
export const FRESH = (): OrgState => ({ v: 3, money: 140, guardado: 0, rep: 0, day: 1, min: 0, heat: 8, met: false, step: 0, muebles: HEREDADO(), apunto: 0, mugre: { v: 0.62 }, macetas: [{ ...MACETA(), e: 'rescoldo', tierra: true, g: 1, agua: 0.7, mimo: 0.75, n: 101 }, { ...MACETA(), e: 'rescoldo', tierra: true, g: 0.62, agua: 0.3, mimo: 0.5, n: 102 }], lotes: [{ p: 'rescoldo', q: [1, 0, 1, 2, 0, 1] }], stock: {}, raws: { ...(Object.fromEntries(Object.keys(RAWS).map((k) => [k, 0])) as Record<RawId, number>), tierra: 3, semr: 3 }, boxes: { bolsa: 6, tarro: 0, estuche: 0, cofre: 0 }, machines: { bancal: { l: 1, wear: 0, broken: false } }, places: [], owned: [], look: '', staff: [], orders: [], rel: {}, notes: [], ledger: [], done: 0, made: ceros(), earned: 0, base: 'trastienda', active: 0, hist: [], today: { made: 0, orders: 0, oops: 0 }, packing: 0, hold: null, bolsa: [], mochila: 0, mano: -1, balas: 0, conocidos: ['remedios'], hitos: [], barrios: { centro: 0, plaza: 0, poligono: 0, ensanche: 0, muelle: 0, afueras: 0 }, coches: [], aparcado: {}, chapa: {}, maletero: [], ganga: null, control: '', alijos: [], suelto: [], diana: 0, vida: VIDA(), aspecto: DE_SERIE(), ropa: [...ROPA_INICIAL], util: {}, acabados: [], acabado: '', cepas: {}, gastado: {}, prov: Object.fromEntries(PROV_IDS.map((p) => [p, TRATO_0()])) as Record<ProvId, Trato_>, fermin: { trato: 50, fuera: [] }, obras: {}, neg: {}, pintura: {}, hampa: HAMPA(), casa: {} });
/** Las partidas de antes del cambio de catálogo se conservan: lo que ya no existe pasa a su equivalente. */
const ERA: Record<string, string> = { virelia: 'rescoldo', resonador: 'bancal', nebulizadora: 'dosificadora', condensador: 'prisma', precintadora: 'selladora', bulbo: 'semr', frasco: 'cargab', placa: 'matrizn', look_bone: 'look_gris', look_red: 'look_cuero', look_navy: 'look_gris' };
const hoy = (k: string) => ERA[k] ?? k, claves = <T,>(o: Record<string, T> | undefined, une: (a: T | undefined, b: T) => T, f = hoy) => { const out: Record<string, T> = {}; for (const [k, v] of Object.entries(o ?? {})) out[f(k)] = une(out[f(k)], v); return out; };
const suma = (a: number | undefined, b: number) => (a ?? 0) + b, deStock = (k: string) => hoy(k.slice(0, -1)) + k.slice(-1);
export function traduce(s: OrgState): OrgState {
  if ((s.v as number) >= 3) return s; const arr = <T,>(v: T[]) => (Array.isArray(v) ? v : []), hueco = (b: Hueco) => (b.p ? { ...b, p: hoy(b.p) as ProductId } : b);
  const raws = claves(s.raws as Record<string, number>, suma); raws.semr = Math.min(12, raws.semr ?? 0); raws.cargab = Math.ceil((raws.cargab ?? 0) / 4);
  return { ...s, v: 3, stock: claves(s.stock, suma, deStock), raws: raws as OrgState['raws'], made: claves(s.made as Record<string, number>, suma) as OrgState['made'], machines: claves(s.machines as Record<string, { l: number; wear: number; broken: boolean }>, (a, b) => (a && a.l > b.l ? a : b)) as OrgState['machines'], orders: arr(s.orders).map((o) => ({ ...o, p: hoy(o.p) as ProductId })), hold: s.hold && { ...s.hold, p: hoy(s.hold.p) as ProductId }, bolsa: arr(s.bolsa).map(hueco), maletero: arr(s.maletero).map(hueco), muebles: arr(s.muebles).map((m) => ({ ...m, d: arr(m.d).map((k) => (k ? deStock(k) : k)) })), staff: arr(s.staff).map((w) => ({ ...w, task: (w.task as string) === 'virelia' || w.task in ESPECIES ? 'vivero' : w.task })), owned: [...new Set(arr(s.owned).map((i) => hoy(i) as ItemId))], look: hoy(s.look) as ItemId | '', ganga: null, lotes: [], alijos: [] };
}
/** Quien ya no está en el juego deja su sitio a quien lo ocupa ahora. */
const RELEVO: Record<string, PersonId> = { mara: 'rafa', dov: 'julia' }; const quien = <T extends PersonId>(id: T) => (RELEVO[id] ?? id) as T;
function load(n = hueco): OrgState {
  const f = FRESH(); try { let s = JSON.parse(localStorage.getItem(claveDe(n)) ?? 'null') as OrgState | null; const vieja = (s?.v as number) === 1; if (!s || ![1, 2, 3].includes(s.v as number) || !Number.isFinite(s.money) || !Number.isFinite(s.rep) || !Number.isFinite(s.day)) return f; s = traduce(s); const arr = <T,>(v: T[]) => (Array.isArray(v) ? v : []), vale = (b: Hueco) => b && b.id in OBJETOS && (!b.p || b.p in PRODUCTS); const stock = Object.fromEntries(Object.entries(s.stock ?? {}).filter(([k]) => k.slice(0, -1) in PRODUCTS)); if (s.hold && s.hold.p in PRODUCTS) for (const q of s.hold.parts) stock[s.hold.p + q] = (stock[s.hold.p + q] ?? 0) + 1; const solo = <T extends object>(o: T | undefined, base: object) => Object.fromEntries(Object.entries(o ?? {}).filter(([k]) => k in base)) as T;
    const viejas = arr(s.owned).flatMap((i) => (({ look_cuero: ['cuero/negro'], look_traje: ['americana/grafito', 'vestir/grafito'] }) as Record<string, string[]>)[i] ?? []), num = <T extends string>(o: unknown, ok: (k: string) => boolean) => Object.fromEntries(Object.entries((o && typeof o === 'object' ? o : {}) as Record<string, number>).filter(([k, v]) => ok(k) && Number.isFinite(v))) as Record<T, number>, aspecto = s.aspecto ? saneaAspecto(s.aspecto) : { ...DE_SERIE(), ...(s.look === 'look_cuero' ? { torso: 'cuero/negro' } : s.look === 'look_traje' ? { torso: 'americana/grafito', piernas: 'vestir/grafito' } : {}) };
    return { ...f, ...s, v: 3, aspecto, ropa: [...new Set([...ROPA_INICIAL, ...arr(s.ropa).filter(validaPrenda), ...viejas])], util: num<UtilId>(s.util, () => true), acabados: arr(s.acabados), acabado: s.acabado ?? '', cepas: num(s.cepas, (k) => k.slice(0, -1) in ESPECIES), gastado: num(s.gastado, (k) => k in ARTICULOS), prov: Object.fromEntries(PROV_IDS.map((p) => [p, { ...TRATO_0(), ...(s!.prov?.[p] ?? {}) }])) as Record<ProvId, Trato_>, fermin: { ...f.fermin, ...(s.fermin ?? {}) }, obras: s.obras && typeof s.obras === 'object' ? s.obras : {}, neg: { ...Object.fromEntries(arr(s.places).filter((p) => NEGOCIO_IDS.includes(p)).map((p) => [p, NEG_0(s!.day)])), ...(s.neg ?? {}) }, pintura: s.pintura ?? {}, hampa: saneaHampa(s.hampa, (id) => id in NAMES), casa: num(s.casa, () => true), vida: sanea(s.vida, (id) => id in NAMES), min: vieja ? 0 : s.min, guardado: Math.max(0, +s.guardado || 0), bolsa: arr(s.bolsa).filter(vale), suelto: arr(s.suelto).filter((e) => e && vale(e.b) && Number.isFinite(e.x)), conocidos: [...new Set([...f.conocidos, ...arr(s.conocidos), ...(Object.keys(s.rel ?? {}) as PersonId[])])].filter((c) => CONTACTS.some((q) => q.id === c)), hitos: Array.isArray(s.hitos) ? s.hitos : s.met ? ['llegada'] : [], barrios: { ...f.barrios, ...s.barrios }, muebles: Array.isArray(s.muebles) ? s.muebles.filter((m) => m && m.k in MUEBLES).map((m) => ({ ...m, d: arr(m.d) })) : HEREDADO(), apunto: s.apunto ?? 0, mugre: s.mugre && typeof s.mugre === 'object' ? s.mugre : {}, macetas: arr(s.macetas).filter((m) => m && (!m.e || m.e in ESPECIES)), lotes: arr(s.lotes).filter((l) => l && l.p in ESPECIES && Array.isArray(l.q)), coches: arr(s.coches).filter((c) => c in VEHICLES), maletero: arr(s.maletero).filter(vale), alijos: arr(s.alijos), stock, hold: null, packing: 0, raws: { ...f.raws, ...{ tierra: 0, semr: 0 }, ...solo(s.raws, RAWS) }, boxes: { ...f.boxes, ...solo(s.boxes, BOXES) }, machines: { ...f.machines, ...solo(s.machines, MACHINES) }, made: { ...f.made, ...solo(s.made, PRODUCTS) }, today: { ...f.today, ...s.today }, places: arr(s.places).filter((p) => p in PROPERTIES), owned: arr(s.owned).filter((i) => ITEMS.some((q) => q.id === i)), look: efectoDe(aspecto), staff: arr(s.staff).map((w) => ({ ...w, id: quien(w.id) })).filter((w) => WORKERS.some((q) => q.id === w.id)), orders: arr(s.orders).filter((o) => CONTACTS.some((c) => c.id === o.who) && o.p in PRODUCTS), notes: arr(s.notes).map((n) => ({ ...n, who: quien(n.who) })).filter((n) => n.who in NAMES), ganga: s.ganga && { ...s.ganga, who: quien(s.ganga.who) }, ledger: arr(s.ledger), hist: arr(s.hist), base: s.base === 'warehouse' && arr(s.places).includes('nave') ? 'warehouse' : 'trastienda' }; } catch { return f; }
}
export const org = new Store<OrgState>(load());
/** En una partida ajena se ve la organización de quien manda, sin tocar la propia. */
let mirror = false, own: OrgState | null = null;
export const isMirror = () => mirror;
export function watchOther(on: boolean) { if (on === mirror) return; if (on) { own = org.get(); mirror = true; } else { mirror = false; if (own) org.set({ ...own, vida: org.get().vida }); own = null; } }
/** Lo que recuerda un local. */
export const casa = (k: string) => org.get().casa[k] ?? 0;
export const ponCasa = (o: Record<string, number>) => { if (!mirror) org.set({ casa: { ...org.get().casa, ...o } }); };
/** Lo que se gana ayudando en la organización de otra persona, para la propia. */
export function share(amount: number, rep: number) { const add = (s: OrgState): OrgState => ({ ...s, money: s.money + amount, rep: s.rep + rep, earned: s.earned + amount, ledger: [line('Parte por ayudar en otra organización', 'ventas', amount, s.day), ...s.ledger].slice(0, 160) }); if (mirror && own) { own = add(own); save(mia()); } }
/** En la partida de otra persona, lo que se ayuda va allí y lo que se vive con la gente se queda aquí. */
const mia = () => (mirror && own ? { ...own, vida: org.get().vida } : org.get());
const save = (s: OrgState) => { try { localStorage.setItem(claveDe(hueco), JSON.stringify(s)); } catch { /* sin almacenamiento, dura lo que dure la visita */ } };
let last = 0, timer = 0; org.subscribe(() => { const n = Date.now(); clearTimeout(timer); if (n - last > 1500) { last = n; save(mia()); } else timer = setTimeout(() => { last = Date.now(); save(mia()); }, 1500) as unknown as number; });
if (typeof addEventListener === 'function') addEventListener('pagehide', () => save(mia()));
export const resetOrg = () => { org.set(FRESH()); save(org.get()); };
/** Lo que hay en cada hueco, sin abrirlo. */
export const partidas = (): (OrgState | null)[] => Array.from({ length: PARTIDAS }, (_, n) => { const s = n === hueco ? org.get() : load(n); return s.met ? s : null; });
export const enHueco = () => hueco;
/** Cambiar de partida: se guarda la que está abierta y se abre la otra. */
export function abreHueco(n: number) { if (n === hueco || n < 0 || n >= PARTIDAS || mirror) return; clearTimeout(timer); save(org.get()); hueco = n; try { localStorage.setItem(HUECO, String(n)); } catch { /* sin almacén */ } org.set(load(n)); clearTimeout(timer); last = Date.now(); }
export function borraHueco(n: number) { if (n === hueco) { resetOrg(); return; } try { localStorage.removeItem(claveDe(n)); } catch { /* sin almacén */ } }

// ------------------------------------------------------------------ consultas
export const levelOf = (rep: number) => { let l = 0; LEVELS.forEach((q, i) => { if (rep >= q.rep) l = i; }); return l; };
export const level = () => levelOf(org.get().rep);
export const owns = (id: ItemId) => org.get().owned.includes(id);
export const has = (p: PropertyId, s = org.get()) => s.places.includes(p);
export const mach = (m: MachineId, s = org.get()) => s.machines[m]?.l ?? 0;
export const working = (m: MachineId, s = org.get()) => !!s.machines[m] && !s.machines[m]!.broken;
export const key = (p: ProductId, q: number) => p + q;
export const stockOf = (p: ProductId, q = 0, s = org.get()) => [0, 1, 2].reduce((a, i) => a + (i >= q ? s.stock[key(p, i)] ?? 0 : 0), 0);
export const stored = (s = org.get()) => PRODUCT_IDS.reduce((a, p) => a + stockOf(p, 0, s), 0);
export const obra = (p: PropertyId, o: ObraId, s = org.get()) => !!s.obras[p]?.includes(o);
export const util = (u: UtilId, s = org.get()) => s.util[u] ?? 0;
export const room = (s = org.get()) => 16 + cabida(s.muebles) + s.places.reduce((a, p) => a + (PROPERTIES[p].cabe ?? 0) + (obra(p, 'almacen', s) ? 20 : 0) + (p === 'almacen' && obra(p, 'equipo', s) ? 20 : 0), 0);
/** Cuántos coches se pueden tener: uno en la calle y los que quepan a cubierto. */
export const plazas = (s = org.get()) => 1 + s.places.reduce((a, p) => a + (PROPERTIES[p].plazas ?? 0), 0);
export const seats = (s = org.get()) => (has('nave', s) ? 6 : has('luna', s) ? 3 : 2) + (has('oficina', s) ? 1 : 0);
export const boss = (s = org.get()) => s.staff.some((w) => worker(w.id).boss);
export const rent = (s = org.get()) => 6 + s.places.reduce((a, p) => a + PROPERTIES[p].rent, 0), wages = (s = org.get()) => s.staff.reduce((a, w) => a + worker(w.id).wage, 0);
export const unread = (s = org.get()) => s.notes.filter((n) => !n.read).length + s.orders.filter((o) => o.state === 'oferta').length;
export const clock = (min: number) => { const m = Math.floor((8 * 60 + min) % 1440); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
/** 0..24, para el sol y los horarios */
export const hora = (min = org.get().min) => (8 + min / 60) % 24;
/** Se le puede escribir. */
export const knows = (id: PersonId, s = org.get()) => s.conocidos.includes(id);
/** Se fía lo bastante de tu nombre como para hablar de negocios. */
export const seFia = (id: PersonId, s = org.get()) => { const c = contact(id); return !!c && levelOf(s.rep) >= c.level; };
export const huecos = (s = org.get()) => [8, 12, 18][s.mochila];
export const lleva = (id: ObjId, s = org.get()) => s.bolsa.reduce((a, b) => a + (b.id === id ? b.n : 0), 0);
export const rebaja = (que: Ganga['que'], ref: string, s = org.get()) => (s.ganga && s.ganga.que === que && s.ganga.ref === ref && s.ganga.hasta >= s.day ? s.ganga.k : 1);
/** Lo que pesa tu nombre en un barrio, en palabras. */
export const MANDO = (v: number) => (v >= 80 ? 'Es tuyo' : v >= 50 ? 'Te respetan' : v >= 20 ? 'Les suenas' : 'Nadie te conoce');
export const makes = (p: ProductId, s = org.get()) => mach(NECESITA[PRODUCTS[p].fam], s) > 0;
export const rel = (id: PersonId, s = org.get()): Rel => s.rel[id] ?? { v: 50, n: 0, total: 0, last: '' };
export const MOOD = (v: number) => (v >= 80 ? 'Confianza total' : v >= 60 ? 'Satisfecho' : v >= 35 ? 'Neutral' : 'Distante');
/** Cómo se comporta alguien contigo por lo que ha vivido: compra más, exige más o se guarda la mano. */
export type Trato = 'nuevo' | 'normal' | 'habitual' | 'fiel' | 'receloso';
export const trato = (id: PersonId, s = org.get()): Trato => { const r = rel(id, s), k = r.racha ?? 0; return k <= -2 || r.v < 25 ? 'receloso' : !r.n ? 'nuevo' : k >= 4 && r.v >= 70 ? 'fiel' : r.n >= 3 && r.v >= 50 ? 'habitual' : 'normal'; };
export const TRATO: Record<Trato, { name: string; text: string }> = { nuevo: { name: 'Sin historial', text: 'Empieza con poco. Quiere ver cómo trabajas.' }, normal: { name: 'Cliente', text: 'Compra cuando le conviene.' }, habitual: { name: 'Cliente habitual', text: 'Llama más a menudo y pide más cantidad.' }, fiel: { name: 'De confianza', text: 'Paga mejor, tiene más paciencia y te presenta a gente.' }, receloso: { name: 'Receloso', text: 'Pide menos, paga menos y se cansa antes. Una buena entrega lo arregla.' } };
const pesa = (p: ProductId) => (PRODUCTS[p].fam === 'cristal' ? 6 : PRODUCTS[p].fam === 'polvo' || PRODUCTS[p].fam === 'resina' ? 3 : 0);
/** Lo que se cobraría hoy por un pedido, con su presentación. */
export const worth = (o: Order) => { const n = Math.max(1, o.made), look = o.made ? o.look / n : 0, g = o.made ? o.grade / n : o.q; const want = QUALITY[o.q].pay, got = 0.8 + clampN(g, 0, 2) * 0.275; return Math.round(o.n * o.price * Math.min(1.25, got / want) * (1 + look)); };
const clampN = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

// ------------------------------------------------------------------ libro de cuentas
const RAW_IDS_ = Object.keys(RAWS) as RawId[]; let serial = Date.now(); const line = (label: string, kind: Kind, amount: number, day = org.get().day): Entry => ({ n: ++serial, day, label, kind, amount });
/** Lo que se paga sale de la cartera; si no llega, el resto sale de lo guardado. */
export function money(label: string, kind: Kind, amount: number, extra: Partial<OrgState> = {}) { const s = org.get(), falta = amount < 0 ? Math.min(s.guardado, Math.max(0, -amount - Math.max(0, s.money))) : 0; org.set({ money: s.money + amount + falta, guardado: s.guardado - falta, earned: s.earned + Math.max(0, amount), ledger: [line(label, kind, amount), ...s.ledger].slice(0, 160), ...extra }); }
/** Cuánto cabe bajo llave en la base de ahora: la caja de caudales de la mesilla, y mucho más con una caja fuerte. */
export const aforo = (s = org.get()) => 1500 + s.muebles.filter((m) => m.k === 'caja' && m.b === (s.base === 'warehouse' ? 'warehouse' : 'trastienda')).length * 25000;
/** Por cuánto se podría vender una propiedad hoy: algo menos de lo que costó, más parte de las obras. */
export const vale = (p: PropertyId, s = org.get()) => Math.round(PROPERTIES[p].price * 0.8 + (s.obras[p] ?? []).reduce((a, o) => a + precioObra(p, o) * (o === 'deco' ? 0.8 : 0.5), 0) + (s.neg[p] ? (s.neg[p]!.rep - 50) * PROPERTIES[p].price * 0.003 : 0));
/** Lo que mueve un negocio en un día normal, con sus gastos. Un sistema de juego: ni impuestos ni papeles. */
export function cuentas(p: PropertyId, s = org.get(), R = 1) { const n = s.neg[p] ?? NEG_0(s.day), P = PROPERTIES[p]; if (!n.abierto) return { caja: 0, sueldos: 0, gastos: P.rent, neto: -P.rent }; const sueldo = Math.round(14 + P.price * 0.004), base = P.gana + sueldo, tarifa = [0.82, 1, 1.24][n.precio], clientela = (0.5 + n.rep / 100) * [1.14, 1, 0.84][n.precio], manos = [0.55, 1, 1.28][n.gente]; const caja = Math.round(base * tarifa * clientela * manos * (obra(p, 'equipo', s) ? 1.2 : 1) * (obra(p, 'deco', s) ? 1.06 : 1) * (has('oficina', s) ? 1.05 : 1) * R), sueldos = sueldo * n.gente; return { caja, sueldos, gastos: P.rent, neto: caja - sueldos - P.rent }; }
/** Lo que saca cada noche una instalación, y lo que gasta. */
export function saca_(p: 'invernadero' | 'laboratorio', s = org.get()) { const k = p === 'invernadero' ? suman(s.muebles, p, 'vive') : suman(s.muebles, p, 'lab'); return { n: 2 + (obra(p, 'equipo', s) ? 2 : 0) + Math.floor(k / 7), extra: k, calidad: (k >= 24 ? 2 : k >= 10 ? 1 : 0) as Quality }; }
/** Todo lo que se tiene, a precio de venderlo hoy. */
export function patrimonio(s = org.get()) {
  const suma_ = (L: number[]) => Math.round(L.reduce((a, n) => a + n, 0)); const p = { efectivo: s.money, guardado: s.guardado, propiedades: suma_(s.places.map((q) => vale(q, s))), vehiculos: suma_(s.coches.map((c) => VEHICLES[c].price * 0.6 * (0.4 + 0.6 * (s.chapa[c] ?? 1)))), equipo: suma_([...s.muebles.map((m) => MUEBLES[m.k].price * (MUEBLES[m.k].clase ? 0.65 : 0.5)), ...(Object.keys(s.machines) as MachineId[]).map((m) => MACHINES[m].price * 0.6), ...s.owned.map((i) => item(i).price * 0.4)]), genero: suma_(PRODUCT_IDS.flatMap((q) => [0, 1, 2].map((c) => (s.stock[key(q, c)] ?? 0) * PRODUCTS[q].price * QUALITY[c].pay * 0.8))) };
  return { ...p, total: Object.values(p).reduce((a, n) => a + n, 0) };
}
/** Lo ganado y lo gastado en un día, por separado. */
export const balance = (day: number, s = org.get()) => { const L = dayBooks(day, s), i = L.filter((e) => e.amount > 0).reduce((a, e) => a + e.amount, 0), g = -L.filter((e) => e.amount < 0).reduce((a, e) => a + e.amount, 0); return { ingresos: i, gastos: g, beneficio: i - g }; };
/** Lo que ha pasado en la historia. */
export const hito = (h: string, s = org.get()) => s.hitos.includes(h);
/** Un proveedor que ya sabe quién eres. */
export const presentado = (p: ProvId, s = org.get()) => s.prov[p].visto || hito('via:' + p, s);
export const apunta = (...h: string[]) => { const s = org.get(), n = h.filter((q) => !s.hitos.includes(q)); if (n.length) org.set({ hitos: [...s.hitos, ...n] }); };
export const dayBooks = (day: number, s = org.get()) => s.ledger.filter((e) => e.day === day);
/** Un mensaje en el hilo de alguien. Cada hilo guarda los suyos, para que nadie tape a nadie. */
export function tell(who: PersonId, text: string, o: Partial<Note> = {}) { const s = org.get(); let n = 0; org.set({ notes: [{ n: ++serial, day: s.day, min: Math.floor(s.min), who, text, read: !!o.me, ...o }, ...s.notes].filter((q) => q.who !== who || ++n <= 24).slice(0, 220) }); }
/** Lo que pasa en el negocio y alguien va a recordar. Quien lleva las memorias se apunta aquí. */
export type Pasa = { t: 'entrega'; id: PersonId; bien: boolean; tarde: boolean; n: number; p: ProductId; pago: number } | { t: 'trato' | 'rechazo' | 'pierde' | 'enfado' | 'regalo' | 'conoce' | 'contrata' | 'despide'; id: PersonId; n?: number; p?: ProductId } | { t: 'venta'; id: PersonId; n: number; p: ProductId } | { t: 'dia'; day: number };
let alPasar: (e: Pasa) => void = () => {}; export const escucha = (f: (e: Pasa) => void) => { alPasar = f; };
export const readAll = () => org.set({ notes: org.get().notes.map((n) => (n.read ? n : { ...n, read: true })) });
export const heat = (d: number) => org.set({ heat: clampN(org.get().heat + d, 0, 100) });
export const addRep = (d: number) => { const s = org.get(), a = levelOf(s.rep), r = Math.max(0, s.rep + d), b = levelOf(r); org.set({ rep: r }); return b > a ? b : -1; };

// ------------------------------------------------------------------ acciones. Todas se pueden pedir por nombre, para que funcionen también en compañía
type Act =
  | { t: 'mueble'; id: MuebleId } | { t: 'colocar'; id: number; b: Donde | ''; x: number; z: number; yaw: number; y?: number } | { t: 'vendermueble'; id: number } | { t: 'mover'; de: [number, number]; a: [number, number] } | { t: 'apunto' } | { t: 'mugre'; id: string; v: number } | { t: 'maceta'; i: number; q: 'tierra' | 'sembrar' | 'agua' | 'mimo' | 'bicho' | 'limpia' | 'cosecha' | 'dana'; e?: Especie; v?: number } | { t: 'material'; id: RawId } | { t: 'cajas'; id: BoxId } | { t: 'maquina'; id: MachineId } | { t: 'local'; id: PropertyId } | { t: 'equipo'; id: ItemId } | { t: 'contratar'; id: PersonId } | { t: 'despedir'; id: PersonId } | { t: 'tarea'; id: PersonId; task: TaskId }
  | { t: 'aceptar'; o: number } | { t: 'rechazar'; o: number } | { t: 'precio'; o: number; k: number } | { t: 'cantidad'; o: number; k: number } | { t: 'plazo'; o: number } | { t: 'elegir'; o: number } | { t: 'llamar'; id: PersonId } | { t: 'soltar' } | { t: 'alijo' } | { t: 'lote'; p: Especie; q: Quality; n: number; /** cepa y sustrato con que se sembró */ c?: Cepa; rico?: number }
  | { t: 'comprar'; id: ObjId } | { t: 'mochila' } | { t: 'coche'; id: VehicleId } | { t: 'cambio'; o: number; si: boolean } | { t: 'conocer'; id: PersonId } | { t: 'entregar'; o: number; tip: number; b: BarrioId } | { t: 'vender'; p: ProductId; q: Quality; n: number; price: number; b: BarrioId; who?: PersonId } | { t: 'sacar'; p: ProductId; q: Quality; n: number; de?: [number, number] } | { t: 'meter'; p: ProductId; q: Quality; n: number } | { t: 'embolsar'; o: number; si: boolean } | { t: 'regalo'; id: PersonId } | { t: 'gasto'; label: string; n: number } | { t: 'ingreso'; label: string; n: number; rep: number } | { t: 'guardar'; n: number }
  | { t: 'articulo'; id: string; n: number } | { t: 'visto'; p: ProvId } | { t: 'empenar'; id: number; n: number } | { t: 'venderlocal'; id: PropertyId } | { t: 'obra'; p: PropertyId; o: ObraId } | { t: 'negocio'; p: PropertyId; q: 'abierto' | 'gente' | 'precio'; v: number } | { t: 'pintar'; id: VehicleId; c: string };
export type { Act };
export type Deny = 'dinero' | 'encasa' | 'nivel' | 'local' | 'sitio' | 'ya' | 'agotado' | 'conf' | 'lleno' | null;
export const why: Record<Exclude<Deny, null>, string> = { dinero: 'No llega el dinero', encasa: 'Lo tienes guardado en casa', nivel: 'Te falta reputación', local: 'Necesitas otro local', sitio: 'No queda sitio', ya: 'Ya lo tienes', agotado: 'No queda más hoy', conf: 'Aún no te conoce bastante', lleno: 'Vacíala antes: hay género dentro' };
/** Lo que cuesta fichar a alguien. Que te presenten ayuda. */
export const fichaje = (id: PersonId, s = org.get()) => Math.round(worker(id).hire * (id === 'julia' && s.hitos.includes('julia') ? 0.5 : 1));
/** Lo que cuesta hoy un artículo, con la confianza y las ofertas descontadas. */
export function cuesta(id: string, s = org.get()) { const a = ARTICULOS[id]; if (a.tienda === 'empeno') return pideFermin(id, s.day); if (a.que.t === 'bancada') return upPrice('bancal', Math.min(3, mach('bancal', s) + 1)); if (!esProv(a.tienda)) return a.price; const P = s.prov[a.tienda], of = P.oferta?.id === id && P.oferta.hasta >= s.day ? P.oferta.k : 1; return Math.max(1, Math.round(a.price * (1 - Math.min(0.14, P.conf / 700)) * of)); }
/** Las unidades que quedan hoy, o infinito. Con confianza, guardan más para ti. */
export const quedan = (id: string, s = org.get()) => { const a = ARTICULOS[id]; if (!a.cupo) return Infinity; if (a.tienda === 'empeno') return s.fermin.fuera.includes(id) || !hoyEmpeno(s.day).some((q) => q.id === id) ? 0 : 1; return Math.max(0, a.cupo + (esProv(a.tienda) && a.cupo > 1 ? tramo(s.prov[a.tienda].conf) : 0) - (s.gastado[id] ?? 0)); };
/** Si ya se tiene algo que solo se compra una vez. */
const tengo = (id: string, s: OrgState) => { const q = ARTICULOS[id].que; return q.t === 'util' ? !q.n && !!s.util[q.id] : q.t === 'equipo' ? s.owned.includes(q.id) : q.t === 'acabado' ? s.acabados.includes(q.id) : q.t === 'bancada' ? mach('bancal', s) >= 3 : false; };
export function deny(a: Act, s = org.get()): Deny {
  const L = levelOf(s.rep), enMano = ['comprar', 'mochila', 'coche', 'gasto'].includes(a.t), pay = (n: number, l = 0): Deny => (L < l ? 'nivel' : s.money >= n || (!enMano && s.money + s.guardado >= n) ? null : s.money + s.guardado >= n ? 'encasa' : 'dinero');
  if (a.t === 'comprar') return levelOf(s.rep) < OBJETOS[a.id].level ? 'nivel' : !cabe(a.id, s) ? 'sitio' : pay(OBJETOS[a.id].price); if (a.t === 'mochila') return s.mochila >= 2 ? 'ya' : pay(MOCHILA[s.mochila]); if (a.t === 'coche') return s.coches.includes(a.id) ? 'ya' : s.coches.length >= plazas(s) ? 'local' : pay(VEHICLES[a.id].price, VEHICLES[a.id].level); if (a.t === 'gasto') return pay(a.n); if (a.t === 'guardar') return a.n > 0 ? (s.money < a.n ? 'dinero' : s.guardado + a.n > aforo(s) ? 'sitio' : null) : s.guardado < -a.n ? 'dinero' : null;
  if (a.t === 'articulo') { const A = ARTICULOS[a.id]; if (!A) return 'sitio'; if (tengo(a.id, s)) return 'ya'; if (L < A.level) return 'nivel'; if (esProv(A.tienda) && s.prov[A.tienda].conf < A.conf) return 'conf'; if (quedan(a.id, s) < a.n) return 'agotado'; if (A.que.t === 'mueble' && s.muebles.length + a.n > 160) return 'sitio'; if (A.que.t === 'objeto' && !cabe(A.que.id, s)) return 'sitio'; const p = cuesta(a.id, s) * a.n; return s.money >= p ? null : s.money + s.guardado >= p ? 'encasa' : 'dinero'; }
  if (a.t === 'venderlocal') return !has(a.id, s) || PROPERTIES[a.id].uso === 'Reforma' || (a.id === 'nave' && s.base === 'warehouse') ? 'ya' : stored(s) > room(s) - mengua(a.id, s) ? 'lleno' : s.coches.length > plazas(s) - (PROPERTIES[a.id].plazas ?? 0) ? 'local' : s.staff.length > seats({ ...s, places: s.places.filter((p) => p !== a.id) }) ? 'sitio' : null; if (a.t === 'obra') return !has(a.p, s) ? 'local' : obra(a.p, a.o, s) || !obrasDe(a.p).includes(a.o) ? 'ya' : pay(precioObra(a.p, a.o)); if (a.t === 'negocio') return s.neg[a.p] ? null : 'local'; if (a.t === 'pintar') return s.coches.includes(a.id) ? pay(PINTAR) : 'local';
  if (a.t === 'material') return pay(precio(a.id, s), RAWS[a.id].level); if (a.t === 'cajas') return pay(BOXES[a.id].price * BOXES[a.id].pack, BOXES[a.id].level);
  if (a.t === 'maquina') { const m = MACHINES[a.id], l = mach(a.id, s); if (l >= 3) return 'ya'; if (!l) return m.needs && !has(m.needs, s) ? (L < m.level ? 'nivel' : 'local') : pay(m.price, m.level); return pay(upPrice(a.id, l + 1), m.level); }
  if (a.t === 'mueble') return s.muebles.length >= 160 ? 'sitio' : pay(MUEBLES[a.id].price, MUEBLES[a.id].level); if (a.t === 'local') return has(a.id, s) ? 'ya' : pay(precioLocal(a.id, s), PROPERTIES[a.id].level); if (a.t === 'equipo') return s.owned.includes(a.id) ? 'ya' : pay(item(a.id).price, item(a.id).level);
  if (a.t === 'contratar') { const w = worker(a.id); return s.staff.some((q) => q.id === a.id) ? 'ya' : L < w.level ? 'nivel' : s.staff.length >= seats(s) ? 'sitio' : pay(fichaje(a.id, s)); } return null;
}
export const PINTAR = 120;
/** Lo que deja de caber si se vende un sitio, con sus muebles recogidos. */
const mengua = (p: PropertyId, s: OrgState) => (PROPERTIES[p].cabe ?? 0) + (obra(p, 'almacen', s) ? 20 : 0) + (p === 'almacen' && obra(p, 'equipo', s) ? 20 : 0) + s.muebles.reduce((a, m) => a + (m.b === p ? MUEBLES[m.k].cabe : 0), 0);
const say = (o: Order, t: string, me = false): Bubble[] => [...o.talk, { t, me }].slice(-8); const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
const put = (o: Order) => org.set({ orders: org.get().orders.map((q) => (q.id === o.id ? o : q)) }); const drop = (id: number) => org.set({ orders: org.get().orders.filter((o) => o.id !== id) });
export const euro = (n: number) => (n < 0 ? '−' : '') + Math.abs(Math.round(n)).toLocaleString('es-ES', { useGrouping: true }) + ' €';
function leaves(o: Order, c = contact(o.who)) { const s = org.get(), r = rel(o.who); org.set({ rel: { ...s.rel, [o.who]: { ...r, v: Math.max(0, r.v - 8), last: 'Se fue enfadado' } }, orders: s.orders.filter((q) => q.id !== o.id) }); tell(o.who, pick(c.angry)); alPasar({ t: 'enfado', id: o.who }); }

/** Pide algo desde la interfaz: en compañía, viaja hasta quien manda. */
let ask: ((a: Act) => void) | null = null; export const setAsk = (f: (a: Act) => void) => { ask = f; };
export const pide = (a: Act) => { if (mirror) { ask?.(a); return true; } return act(a); };
/** Hace algo en la organización. Devuelve si se pudo. */
export function act(a: Act): boolean {
  const s = org.get(); if (deny(a)) return false;
  switch (a.t) {
    case 'mueble': { const M = MUEBLES[a.id]; money(M.name, 'equipo', -M.price, { muebles: [...s.muebles, { id: Math.max(0, ...s.muebles.map((m) => m.id)) + 1, k: a.id, b: '', x: 0, z: 0, yaw: 0, d: [] }] }); return true; }
    case 'colocar': if (!s.muebles.some((m) => m.id === a.id)) return false; enL(a.id, { b: a.b, x: a.x, z: a.z, yaw: a.yaw, y: a.y ?? 0 }); guardalo(); return true;
    case 'vendermueble': { const m = s.muebles.find((q) => q.id === a.id); if (!m || stored(s) > room(s) - (m.b ? MUEBLES[m.k].cabe : 0)) return false; money(`${MUEBLES[m.k].name}, vendido`, 'equipo', Math.round(MUEBLES[m.k].price * (MUEBLES[m.k].clase ? 0.35 : 0.5)), { muebles: s.muebles.filter((q) => q.id !== a.id) }); guardalo(); return true; }
    case 'mover': { const A = s.muebles.find((m) => m.id === a.de[0]), B = s.muebles.find((m) => m.id === a.a[0]), k = A?.d[a.de[1]]; if (!A || !B || !k || B.d[a.a[1]] || a.a[1] >= MUEBLES[B.k].cabe) return false; org.set({ muebles: s.muebles.map((m) => { if (m !== A && m !== B) return m; const d = [...m.d]; if (m === A) d[a.de[1]] = ''; if (m === B) d[a.a[1]] = k; return { ...m, d }; }) }); return true; }
    case 'alijo': { const L = levelOf(s.rep), k = pick(RAW_IDS_.filter((r) => RAWS[r].level <= L)), n = RAWS[k].level ? 1 : 2; org.set({ raws: { ...s.raws, [k]: s.raws[k] + n } }); tell('iker', `Eso que has abierto era mío. Quédatelo: ${n} de ${RAWS[k].name.toLowerCase()}.`); return true; }
    case 'lote': apila(a.p, a.q, a.n); return true;
    case 'mugre': ensucia(a.id, a.v); return true;
    case 'apunto': { if (s.apunto === s.day) return false; org.set({ apunto: s.day, machines: Object.fromEntries(Object.entries(s.machines).map(([k, m]) => [k, { ...m, wear: m.broken ? m.wear : Math.max(0, m.wear - 30) }])) }); return true; }
    case 'maceta': { const m = maceta(a.i); if (a.i >= macetas(s)) return false; if (a.q === 'tierra') { if (m.tierra || !useRaw('tierra', 1)) return false; const b: UtilId | '' = s.util.volcan ? 'volcan' : s.util.fibra ? 'fibra' : ''; if (b) org.set({ util: { ...s.util, [b]: s.util[b]! - 1 } }); pon(a.i, { ...MACETA(), tierra: true, rico: b === 'volcan' ? 2 : b ? 1 : 0 }); } else if (a.q === 'sembrar') { if (!m.tierra || m.e || !a.e || !useRaw(ESPECIES[a.e].raw, 1)) return false; pon(a.i, { ...MACETA(), e: a.e, c: cepaDe(a.e), tierra: true, rico: m.rico, agua: 0.35, mimo: util('mano') ? 0.5 : 0.3, n: (Math.random() * 1e6) | 0 }); } else if (a.q === 'agua') pon(a.i, { agua: Math.max(m.agua, clampN(a.v ?? 1, 0, 1)) }); else if (a.q === 'mimo') pon(a.i, { mimo: Math.max(m.mimo, clampN(a.v ?? 1, 0, 1)) }); else if (a.q === 'dana') pon(a.i, { mimo: Math.max(0, m.mimo - clampN(a.v ?? 0.1, 0, 0.3)) }); else if (a.q === 'bicho') pon(a.i, { bicho: Math.max(0, m.bicho - 1) }); else if (a.q === 'limpia') pon(a.i, MACETA()); else return cosecha(a.i) > 0; return true; }
    case 'material': money(`${RAWS[a.id].name} ×${RAWS[a.id].pack}`, 'material', -precio(a.id), { raws: { ...s.raws, [a.id]: s.raws[a.id] + RAWS[a.id].pack } }); return true;
    case 'cajas': money(`${BOXES[a.id].name} ×${BOXES[a.id].pack}`, 'material', -BOXES[a.id].price * BOXES[a.id].pack, { boxes: { ...s.boxes, [a.id]: s.boxes[a.id] + BOXES[a.id].pack } }); return true;
    case 'maquina': { const l = mach(a.id), m = MACHINES[a.id]; money(l ? `${m.name}, mejora ${l + 1}` : m.name, 'maquinas', -(l ? upPrice(a.id, l + 1) : m.price), { machines: { ...s.machines, [a.id]: { l: l + 1, wear: 0, broken: false } } }); return true; }
    case 'articulo': { const A = ARTICULOS[a.id], q = A.que, p = cuesta(a.id) * a.n, K: Partial<OrgState> = { gastado: { ...s.gastado, [a.id]: (s.gastado[a.id] ?? 0) + a.n } }; if (q.t === 'mueble') { let id = Math.max(0, ...s.muebles.map((m) => m.id)); K.muebles = [...s.muebles, ...Array.from({ length: a.n }, () => ({ id: ++id, k: q.id, b: '' as const, x: 0, z: 0, yaw: 0, d: [] }))]; } else if (q.t === 'material') K.raws = { ...s.raws, [q.id]: s.raws[q.id] + q.n * a.n }; else if (q.t === 'cajas') K.boxes = { ...s.boxes, [q.id]: s.boxes[q.id] + q.n * a.n }; else if (q.t === 'util') K.util = { ...s.util, [q.id]: (s.util[q.id] ?? 0) + (q.n ?? 1) * a.n }; else if (q.t === 'equipo') K.owned = [...s.owned, q.id]; else if (q.t === 'acabado') { K.acabados = [...s.acabados, q.id]; K.acabado = q.id; } else if (q.t === 'cepa') { const r = ESPECIES[q.e].raw; K.raws = { ...s.raws, [r]: s.raws[r] + q.n * a.n }; if (q.c) K.cepas = { ...s.cepas, [q.e + q.c]: (s.cepas[q.e + q.c] ?? 0) + q.n * a.n }; } else if (q.t === 'bancada') K.machines = { ...s.machines, bancal: { l: mach('bancal') + 1, wear: 0, broken: false } };
      if (esProv(A.tienda)) { const P = s.prov[A.tienda]; K.prov = { ...s.prov, [A.tienda]: { ...P, conf: Math.min(100, P.conf + 1.5 + Math.min(8, p / 45)), compras: P.compras + a.n, total: P.total + p, oferta: P.oferta?.id === a.id ? null : P.oferta } }; } if (A.tienda === 'empeno') K.fermin = { trato: Math.min(100, s.fermin.trato + 2), fuera: [...s.fermin.fuera, a.id] };
      money(a.n > 1 ? `${A.name} (${a.n})` : A.name, q.t === 'material' || q.t === 'cajas' || q.t === 'cepa' ? 'material' : q.t === 'bancada' ? 'maquinas' : 'equipo', -p, K); return true; }
    case 'visto': { const P = s.prov[a.p]; if (P.visto) return false; org.set({ prov: { ...s.prov, [a.p]: { ...P, visto: true } } }); return true; }
    case 'empenar': { const m = s.muebles.find((q) => q.id === a.id); if (!m || m.b || a.n > tasa(m.k, s.day) * 1.5) return false; money(`${MUEBLES[m.k].name}, a Fermín`, 'otros', Math.max(1, Math.round(a.n)), { muebles: s.muebles.filter((q) => q.id !== a.id), fermin: { ...s.fermin, trato: Math.min(100, s.fermin.trato + 3) } }); return true; }
    case 'venderlocal': { const n = vale(a.id), { [a.id]: _o, ...obras } = s.obras, { [a.id]: _n, ...neg } = s.neg; money(`${PROPERTIES[a.id].name}, vendido`, 'locales', n, { places: s.places.filter((p) => p !== a.id), obras, neg, muebles: s.muebles.map((m) => (m.b === a.id ? { ...m, b: '', d: [] } : m)) }); guardalo(); return true; }
    case 'obra': money(`${OBRAS[a.o].name}: ${PROPERTIES[a.p].name}`, 'locales', -precioObra(a.p, a.o), { obras: { ...s.obras, [a.p]: [...(s.obras[a.p] ?? []), a.o] } }); return true;
    case 'negocio': { const n = s.neg[a.p]!; org.set({ neg: { ...s.neg, [a.p]: { ...n, ...(a.q === 'abierto' ? { abierto: !!a.v } : { [a.q]: clampN(Math.round(a.v), 0, 2) }) } } }); return true; }
    case 'pintar': money(`Pintura del ${VEHICLES[a.id].name}`, 'equipo', -PINTAR, { pintura: { ...s.pintura, [a.id]: a.c } }); return true;
    case 'local': money(PROPERTIES[a.id].name, 'locales', -precioLocal(a.id), { ...(NEGOCIO_IDS.includes(a.id) ? { neg: { ...s.neg, [a.id]: NEG_0(s.day) } } : {}), places: [...s.places, a.id], ganga: s.ganga?.ref === a.id ? null : s.ganga }); return true;
    case 'equipo': money(item(a.id).name, 'equipo', -item(a.id).price, { owned: [...s.owned, a.id] }); return true;
    case 'contratar': money(`Fichaje: ${NAMES[a.id].name}`, 'sueldos', -fichaje(a.id), { staff: [...s.staff, { id: a.id, task: worker(a.id).tareas[0], done: 0, oops: 0 }] }); alPasar({ t: 'contrata', id: a.id }); return true;
    case 'despedir': org.set({ staff: s.staff.filter((w) => w.id !== a.id) }); alPasar({ t: 'despide', id: a.id }); return true;
    case 'tarea': org.set({ staff: s.staff.map((w) => (w.id === a.id ? { ...w, task: a.task } : w)) }); return true;
    case 'elegir': org.set({ active: a.o }); return true;
    case 'soltar': stopPacking(); return true;
    case 'comprar': money(OBJETOS[a.id].name, 'equipo', -OBJETOS[a.id].price); return true;
    case 'mochila': money(s.mochila ? 'Mochila grande' : 'Mochila', 'equipo', -MOCHILA[s.mochila]); return true;
    case 'coche': money(VEHICLES[a.id].name, 'equipo', -VEHICLES[a.id].price, { coches: [...s.coches, a.id] }); return true;
    case 'gasto': money(a.label, 'otros', -a.n); return true;
    case 'guardar': org.set({ money: s.money - a.n, guardado: s.guardado + a.n }); return true;
    case 'ingreso': money(a.label, 'otros', a.n); if (a.rep) addRep(a.rep); return true;
    case 'conocer': if (s.conocidos.includes(a.id)) return false; org.set({ conocidos: [...s.conocidos, a.id] }); alPasar({ t: 'conoce', id: a.id }); return true;
    case 'entregar': { const o = order(a.o); if (!o || o.state !== 'listo') return false; barrio(a.b, 3 + o.n * 0.5); deliver(a.o, a.tip); return true; }
    case 'vender': { const n = a.n * a.price; money(`${a.who ? NAMES[a.who].nick : 'Venta en la calle'}: ${a.n} ${PRODUCTS[a.p].name}`, 'ventas', n); barrio(a.b, 1.2 * a.n); addRep(Math.max(1, Math.round(a.n * (0.8 + pesa(a.p) * 0.36)))); if (a.who) { const q = rel(a.who); org.set({ rel: { ...org.get().rel, [a.who]: { ...q, v: Math.min(100, q.v + 2), n: q.n + 1, total: q.total + n, last: 'Le vendiste en mano' } } }); alPasar({ t: 'venta', id: a.who, n: a.n, p: a.p }); } return true; }
    case 'sacar': { const k = key(a.p, a.q); if ((s.stock[k] ?? 0) < a.n) return false; org.set({ stock: { ...s.stock, [k]: s.stock[k] - a.n }, ...(a.de ? { muebles: s.muebles.map((m) => (m.id === a.de![0] && m.d[a.de![1]] === k ? { ...m, d: m.d.map((q, i) => (i === a.de![1] ? '' : q)) } : m)) } : {}) }); return true; }
    case 'meter': giveBack(a.p, a.q, a.n); return true;
    case 'embolsar': { const o = order(a.o); if (!o || o.state !== 'listo') return false; put({ ...o, bolsa: a.si }); return true; }
    case 'regalo': { const q = rel(a.id); org.set({ rel: { ...s.rel, [a.id]: { ...q, v: Math.min(100, q.v + 9), last: 'Le llevaste una botella' } } }); alPasar({ t: 'regalo', id: a.id }); return true; }
    case 'llamar': if (!knows(a.id) || s.orders.some((o) => o.who === a.id && o.state === 'oferta')) return false; if ((s.vida.p[a.id]?.ten ?? 0) > 40) { tell(a.id, 'Contigo, ahora mismo, ni los buenos días. Ven a hablar a la cara.'); return true; } offer(a.id); return true;
  }
  const o = s.orders.find((q) => q.id === a.o); if (!o) return false; const c = contact(o.who);
  if (a.t === 'cambio') { const k = o.cambio; if (!k || o.state !== 'aceptado') return false; if (a.si) put({ ...o, n: k.n ?? o.n, due: k.due ?? o.due, price: k.price, cambio: null, talk: [...say(o, 'De acuerdo. Lo cambio.', true), { t: pick(['Sabía que podía contar contigo.', 'Bien. Te lo compensaré.']) }] }); else { const r = rel(o.who); put({ ...o, cambio: null, talk: [...say(o, 'Lo dejamos como estaba.', true), { t: r.v > 40 ? 'Tenía que intentarlo.' : 'Tomo nota.' }] }); if (r.v <= 40) org.set({ rel: { ...org.get().rel, [o.who]: { ...r, v: Math.max(0, r.v - 4), last: 'No le cambiaste el pedido' } } }); } return true; }
  if (o.state !== 'oferta') return false;
  switch (a.t) {
    case 'aceptar': put({ ...o, state: 'aceptado', talk: [...say(o, 'Trato hecho.', true), { t: pick(c.yes) + (o.meet ? ' Lo traes tú. En mano.' : '') }] }); if (!org.get().active || !org.get().orders.some((q) => q.id === org.get().active && q.state === 'aceptado')) org.set({ active: o.id }); alPasar({ t: 'trato', id: o.who, n: o.n, p: o.p }); return true;
    case 'rechazar': { drop(o.id); const r = rel(o.who); org.set({ rel: { ...org.get().rel, [o.who]: { ...r, v: Math.max(0, r.v - 1), last: 'Le dijiste que no' } } }); alPasar({ t: 'rechazo', id: o.who }); return true; }
    case 'precio': { const want = Math.max(o.price + 1, Math.round(o.price * (1 + a.k / 100))); const me = say(o, `Lo dejo en ${want} € cada uno.`, true), left = o.left - 1; if (want <= o.top) { put({ ...o, price: want, left, talk: [...me, { t: pick(SI_PRECIO(o.who)) + want + ' €.' }] }); return true; } if (left <= 0 && want > o.top * (1.2 - genio(o.who).r.temperamento * 0.16)) { leaves(o); return true; } const mid = Math.max(o.price, Math.min(o.top, Math.round((o.price + o.top) / 2))); put({ ...o, price: mid, left: Math.max(0, left), talk: [...me, { t: `${pick(NO_PRECIO(o.who, c.no))} ${mid > o.price ? `Subo a ${mid} €.` : left <= 0 ? 'Última palabra.' : `Me quedo en ${mid} €.`}` }] }); return true; }
    case 'cantidad': { const n = clampN(o.n + a.k, 2, 12); if (n === o.n) return false; const more = n > o.n, ok = o.left > 0 && (more ? n <= c.size[1] + 3 : n >= c.size[0] - 1); put({ ...o, n: ok ? n : o.n, left: Math.max(0, o.left - (ok ? 0 : 1)), talk: [...say(o, more ? `¿Y si son ${n}?` : `Puedo hacer ${n}.`, true), { t: ok ? pick([`Venga, ${n}.`, `${n}. Apuntado.`]) : pick(['No necesito tanto.', 'Esa cantidad no me sirve.']) }] }); return true; }
    case 'plazo': { const ok = o.left > 0 && o.due < s.day + 5; put({ ...o, due: ok ? o.due + 1 : o.due, left: Math.max(0, o.left - 1), talk: [...say(o, 'Necesito un día más.', true), { t: ok ? pick(['Un día. Ni uno más.', 'De acuerdo, un día más.']) : 'No. La fecha es la que es.' }] }); return true; }
  } return false;
}

/** Un contacto escribe con una propuesta. */
/** Cómo negocia cada cual: quién aguanta el regateo, quién se calienta y quién paga por no discutir. */
const genio = (id: PersonId) => { const r = PERSONAS[id].r, f = org.get().vida.p[id], t = f?.ten ?? 0, h = f?.h && f.h.d === org.get().day ? f.h.k : ''; return { aguanta: (r.paciente > 0.66 ? 1 : r.paciente < 0.32 ? -1 : 0) - (t > 24 ? 1 : 0) + (h === 'contento' ? 1 : h === 'enfadado' ? -1 : 0), paga: 1 + (r.impulsivo - 0.5) * 0.09 + Math.min(0.05, ((f?.cer ?? 0) - t) / 1400), r, t }; };
const SI_PRECIO = (id: PersonId) => { const r = PERSONAS[id].r; return r.impulsivo > 0.6 ? ['Venga, sí, lo que sea. ', 'Hecho. No me marees. '] : r.desconfiado > 0.68 ? ['Lo pago. Pero lo miro uno a uno. ', 'Vale. No me acostumbres. '] : r.serio > 0.68 ? ['Aceptable. ', 'De acuerdo. '] : r.amable > 0.66 ? ['Tú sabrás. Confío en ti. ', 'Venga, por ser tú. '] : ['Vale. ', 'De acuerdo. ', 'Bien. ']; };
const NO_PRECIO = (id: PersonId, c: string[]) => { const r = PERSONAS[id].r, t = org.get().vida.p[id]?.ten ?? 0; return [...c, ...(t > 24 ? ['Después de lo del otro día, no estás para pedir.'] : []), ...(r.temperamento > 0.62 ? ['¿Me ves cara de tonto?'] : []), ...(r.desconfiado > 0.68 ? ['¿Y por qué vale más que ayer?'] : []), ...(r.amable > 0.66 ? ['No puedo, de verdad.'] : []), ...(r.serio > 0.7 ? ['Esa cifra no la discuto.'] : [])]; };
export function offer(id?: PersonId, especial = false) {
  const s = org.get(), L = levelOf(s.rep), pool = CONTACTS.filter((c) => knows(c.id) && seFia(c.id) && s.hampa.clientes[c.id]?.e !== 'perdido' && !s.orders.some((o) => o.who === c.id)).flatMap((c) => Array(['habitual', 'fiel'].includes(trato(c.id)) ? 3 : trato(c.id) === 'receloso' ? 1 : 2).fill(c) as typeof c[]); const c = id ? contact(id) : pool.length ? pick(pool) : null; if (!c || s.orders.length >= 6 || s.hampa.clientes[c.id]?.e === 'perdido') return null;
  const list = c.likes.filter((p) => makes(p)); if (!list.length) return null; const p = pick(list), P = PRODUCTS[p], r = rel(c.id), T = trato(c.id), R = Math.random; const first = s.done === 0 && c.id === 'remedios'; const scale = (P.fam === 'cristal' ? 0.6 : 1) * (T === 'receloso' || T === 'nuevo' ? 0.75 : T === 'fiel' ? 1.3 : T === 'habitual' ? 1.15 : 1), traje = s.look === 'look_traje' ? 1.06 : 1, n = first ? 4 : clampN(Math.round((c.size[0] + R() * (c.size[1] - c.size[0]) + L * 0.5) * scale), 2, 8); const q = (c.id === 'lumbreras' ? 2 : first ? 0 : R() < 0.25 + L * 0.08 ? 1 : 0) as Quality; const city = pagan(c.barrio, s); const base = P.price * QUALITY[q].pay * city * (especial ? 1.45 : 1) * (0.92 + r.v / 500 + L * 0.04) * (T === 'receloso' ? 0.9 : T === 'fiel' ? 1.08 : 1), price = Math.round(base * (0.86 + R() * 0.12)), top = Math.round(base * traje * (1 + (c.purse - 1) * (0.55 + R() * 0.45) + (r.v - 50) / 500) * genio(c.id).paga); const box = L >= BOXES[c.box].level ? c.box : 'bolsa';
  const o: Order = { id: ++serial % 1e9, who: c.id, p, n, q, box, price, top: Math.max(price, top), due: s.day + (first ? 2 : especial ? 0 : 1 + Math.floor(R() * 2) + (n > 7 ? 1 : 0)), state: 'oferta', meet: R() < c.meets, especial,  left: Math.max(1, c.patience + (T === 'fiel' ? 1 : T === 'receloso' ? -1 : 0) + genio(c.id).aguanta), made: 0, look: 0, grade: 0, talk: [{ t: especial ? pick(['Es urgente. Pago muy por encima.', 'Lo necesito hoy. El precio no es problema.']) : pick(c.hello) }, { t: `${n} de ${P.name}${q ? `, calidad ${QUALITY[q].name.toLowerCase()}` : ''}. ${price} € cada uno.` }], day: s.day };
  org.set({ orders: [o, ...s.orders] }); return o;
}

// ------------------------------------------------------------------ producir, envasar y entregar
/** Una tanda terminada entra en el almacén. Lo que no cabe se pierde, y se dice. */
export function produced(p: ProductId, q: Quality, n: number) { const s = org.get(), free = Math.max(0, room(s) - stored(s)), k = Math.min(n, free); org.set({ stock: { ...s.stock, [key(p, q)]: (s.stock[key(p, q)] ?? 0) + k }, made: { ...s.made, [p]: s.made[p] + k }, today: { ...s.today, made: s.today.made + k } }); return k; }
/** Una cosecha pasa a la mesa de selección: cada flor sale con su calidad, alrededor de la de la planta. */
export function apila(p: Especie, q: Quality, n: number, R = Math.random) { org.set({ lotes: [...org.get().lotes, { p, q: Array.from({ length: n }, () => { const k = R(); return clampN(q + (k < 0.2 ? -1 : k > 0.82 ? 1 : 0), 0, 2); }) }].slice(-12) }); }
/** Se lleva el primer lote a la mesa. */
export function tomaLote() { const s = org.get(), l = s.lotes[0]; if (l) org.set({ lotes: s.lotes.slice(1) }); return l ?? null; }
let mesa = false;
/** Alguien está seleccionando el primer lote: el equipo coge los demás. */
export const enMesa = (on: boolean) => { mesa = on; };
export const porSeleccionar = (s = org.get()) => s.lotes.reduce((a, l) => a + l.q.length, 0);
export function useRaw(r: RawId, n: number) { const s = org.get(); if (s.raws[r] < n) return false; org.set({ raws: { ...s.raws, [r]: s.raws[r] - n } }); return true; }
export function useBox(b: BoxId) { const s = org.get(); if (!s.boxes[b]) return false; org.set({ boxes: { ...s.boxes, [b]: s.boxes[b] - 1 } }); return true; }
/** Saca del almacén las mejores piezas que cumplan. Devuelve cuántas y su calidad media. */
export function takeStock(p: ProductId, min: Quality, n: number) { const s = org.get(), stock = { ...s.stock }; let left = n, sum = 0; const parts: number[] = []; const order = min === 2 ? [2] : min === 1 ? [1, 2] : [0, 1, 2]; for (const q of order) { const k = Math.min(left, stock[key(p, q)] ?? 0); stock[key(p, q)] = (stock[key(p, q)] ?? 0) - k; left -= k; sum += k * q; for (let i = 0; i < k; i++) parts.push(q); } if (left) return null; org.set({ stock }); return { n, q: sum / n, parts }; }
/** El género de un pedido pasa a la mesa. Nadie más lo toca hasta que se envasa o se devuelve. */
export function startPacking(o: Order) { const g = takeStock(o.p, o.q, o.n); if (g) org.set({ packing: o.id, hold: { p: o.p, parts: g.parts } }); return g; }
export function stopPacking() { const h = org.get().hold; org.set({ packing: 0, hold: null }); if (h) for (const q of h.parts) giveBack(h.p, q as Quality, 1); }
export function giveBack(p: ProductId, q: Quality, n: number) { const s = org.get(); org.set({ stock: { ...s.stock, [key(p, q)]: (s.stock[key(p, q)] ?? 0) + n } }); }
export const order = (id: number, s = org.get()) => s.orders.find((o) => o.id === id);
/** El pedido que toca envasar ahora: el elegido, o el primero que se pueda. */
export function current(s = org.get()): Order | null { const L = s.orders.filter((o) => o.state === 'aceptado'); const a = L.find((o) => o.id === s.active); const can = (o: Order) => stockOf(o.p, o.q, s) >= o.n; return a && can(a) ? a : L.find(can) ?? a ?? L[0] ?? null; }
export function packed(id: number, n: number, grade: number, look: number) { const o = order(id); if (!o) return; put({ ...o, state: 'listo', made: n, grade: grade * n, look: (look + (util('cuno') ? 0.05 : 0)) * n }); if (org.get().packing === id) org.set({ packing: 0, hold: null }); }
/** Se cobra. `tip` va de -0.4 a 0.3 y sale de cómo fue la entrega. */
export function deliver(id: number, tip = 0) {
  const s = org.get(), o = order(id); if (!o) return null; const c = contact(o.who), r = rel(o.who), g = o.made ? o.grade / o.made : 0, late = s.day > o.due; const full = Math.round(worth(o) * (o.made / o.n)), extra = Math.round(full * (tip + (late ? -0.25 : 0))), pay = Math.max(1, full + extra); const good = g >= o.q - 0.05 && o.made >= o.n && !late; const repUp = Math.round((good ? 9 : 3) + o.n * 0.6 + pesa(o.p) + (g >= 1.9 ? 4 : 0)); const v = clampN(r.v + (good ? 7 : -6) + (tip > 0.05 ? 4 : tip < -0.05 ? -5 : 0), 0, 100);
  money(`${NAMES[o.who].nick}: ${o.n} ${PRODUCTS[o.p].name}`, 'ventas', pay, { orders: s.orders.filter((q) => q.id !== id), done: s.done + 1, rel: { ...s.rel, [o.who]: { v, n: r.n + 1, total: r.total + pay, last: good ? 'Entrega perfecta' : late ? 'Llegaste tarde' : 'Entrega floja', racha: good ? Math.max(0, r.racha ?? 0) + 1 : Math.min(0, r.racha ?? 0) - 1, hist: [{ day: s.day, p: o.p, n: o.n, pay, ok: good }, ...(r.hist ?? [])].slice(0, 6) } }, today: { ...s.today, orders: s.today.orders + 1 } }); const up = addRep(repUp); tell(o.who, good ? pick(c.thanks) : pick(c.bad)); alPasar({ t: 'entrega', id: o.who, bien: good, tarde: late, n: o.n, p: o.p, pago: pay }); return { pay, extra, rep: repUp, up, good, who: o.who, order: o };
}

// ------------------------------------------------------------------ máquinas
export function use(m: MachineId, k = 1) { const s = org.get(), q = s.machines[m]; if (!q) return false; const wear = Math.min(100, q.wear + k * (11 - q.l * 2) * (util('celda', s) ? 0.7 : 1)), broken = q.broken || wear >= 100; org.set({ machines: { ...s.machines, [m]: { ...q, wear, broken } } }); return broken && !q.broken; }
export function mend(m: MachineId, full = true) { const s = org.get(), q = s.machines[m]; if (!q) return; if (full && q.broken) money(`Recambio para ${MACHINES[m].name.toLowerCase()}`, 'maquinas', -12); org.set({ machines: { ...org.get().machines, [m]: { ...q, wear: full ? 0 : Math.max(0, q.wear - 25), broken: full ? false : q.broken } } }); }
export function breakIt(m: MachineId) { const s = org.get(), q = s.machines[m]; if (q) org.set({ machines: { ...s.machines, [m]: { ...q, wear: 100, broken: true } } }); }


// ------------------------------------------------------------------ la limpieza
/** Trabajar ensucia; limpiar, lo contrario. */
export const mugre = (id: string, s = org.get()) => s.mugre[id] ?? 0;
export function ensucia(id: string, d: number) { const s = org.get(); org.set({ mugre: { ...s.mugre, [id]: Math.round(clampN(mugre(id, s) + d, 0, 1) * 1000) / 1000 } }); }
/** Lo que quita a la calidad trabajar en una mesa sucia. Hasta la mitad no se nota. */
export const estorbo = (id: string, s = org.get()) => Math.max(0, mugre(id, s) - 0.5) * 0.36;

// ------------------------------------------------------------------ los muebles
const enL = (id: number, d: Partial<Mueble>) => org.set({ muebles: org.get().muebles.map((m) => (m.id === id ? { ...m, ...d } : m)) });
/** Reparte por los huecos lo que ha entrado o salido del almacén. */
export function guardalo() { const s = org.get(), L = ordena(s.muebles, s.stock); if (L) org.set({ muebles: L }); }
/** Cuánto género suelto va en la bolsa. */
export const llevaProducto = (s = org.get()) => s.bolsa.reduce((a, b) => a + (b.id === 'producto' ? b.n : 0), 0);

// ------------------------------------------------------------------ el vivero
/** Una maceta: qué tiene, cuánto ha crecido y cómo se encuentra. Todo de 0 a 1. */
export interface Maceta { e: Especie | ''; tierra: boolean; g: number; agua: number; mimo: number; vida: number; bicho: number; /** distingue una siembra de otra */ n: number; /** cepa y sustrato con que se sembró */ c?: Cepa; rico?: number }
export const macetas = (s = org.get()) => (mach('bancal', s) ? (s.base === 'warehouse' ? 6 : 3) : 0);
export const maceta = (i: number, s = org.get()): Maceta => s.macetas[i] ?? MACETA();
const pon = (i: number, d: Partial<Maceta>) => { const L = [...org.get().macetas]; while (L.length <= i) L.push(MACETA()); L[i] = { ...L[i], ...d }; org.set({ macetas: L }); };
/** Qué le falta a una planta, en una palabra. */
export const estado = (m: Maceta) => (!m.e ? (m.tierra ? 'Lista para plantar' : 'Vacía') : m.vida <= 0 ? 'Se ha secado' : m.g >= 1 ? 'Lista para cosechar' : m.bicho > 0 ? 'Tiene plaga' : m.agua < 0.2 ? 'Necesita agua' : m.mimo < 0.2 ? 'Necesita poda' : m.g < 0.2 ? 'Brotando' : m.g < 0.7 ? 'Creciendo' : 'En flor');
/** El tiempo pasa por el vivero: crece quien está bien y se queja quien no. */
/** Al sembrar se gasta primero la mejor cepa que haya de esa especie. */
function cepaDe(e: Especie): Cepa { const s = org.get(); for (const c of [3, 2, 1] as Cepa[]) if (s.cepas[e + c]) { org.set({ cepas: { ...s.cepas, [e + c]: s.cepas[e + c] - 1 } }); return c; } return 0; }
export function crecen(min: number, R = Math.random) {
  const s = org.get(), l = mach('bancal', s); if (!l || !s.macetas.some((m) => m.e)) return; const luna = working('bancal', s) ? [1, 1, 1.25, 1.55][l] : 0.35, gotea = (l >= 3 ? 0.4 : 1) * (util('regadera', s) ? 0.8 : 1), vive = 1 + Math.min(40, suman(s.muebles, s.base === 'warehouse' ? 'warehouse' : 'trastienda', 'vive')) / 100, poda = util('tijera', s) ? 0.75 : 1, plaga = util('pulverizador', s) ? 0.6 : 1;
  org.set({ macetas: s.macetas.map((m) => { if (!m.e || m.vida <= 0) return m; const E = ESPECIES[m.e], mal = (m.agua < 0.08 ? 1 : 0) + (m.bicho > 1 ? 0.5 : 0), madura = m.g >= 1; return { ...m, agua: Math.max(0, m.agua - E.sed * gotea * min * (madura ? 0.4 : 1)), mimo: Math.max(0, m.mimo - E.mimo * min * 0.7 * poda), bicho: !madura && m.g > 0.18 && m.bicho < 3 && R() < 0.0022 * plaga * min ? m.bicho + 1 : m.bicho, vida: clampN(m.vida + (mal ? -0.0021 * mal : 0.0012) * min * (madura ? 0.3 : 1), 0, 1), g: Math.min(1, m.g + (min / E.horas) * luna * vive * (1 + CEPAS[m.c ?? 0].prisa) * [1, 1.12, 1.18][m.rico ?? 0] * (m.agua > 0.05 ? 1 : 0.2) * (0.55 + 0.45 * m.vida) * (0.85 + 0.15 * Math.min(1, m.mimo * 2))) }; }) });
}
/** Lo buena que sale la cosecha de una maceta. */
export const calidad = (m: Maceta): Quality => { const q = m.vida * 0.55 + Math.min(1, m.mimo * 1.25) * 0.45 + (m.c ?? 0) * 0.03 + (m.rico === 2 ? 0.04 : 0) + (util('precision') ? 0.05 : 0); return q >= 0.84 ? 2 : q >= 0.5 ? 1 : 0; };
export const rinde = (m: Maceta, s = org.get()) => (m.e ? Math.max(1, Math.round(ESPECIES[m.e].da[clampN(mach('bancal', s), 1, 3) - 1] * (0.5 + 0.5 * m.vida)) + CEPAS[m.c ?? 0].rinde) : 0);

// ------------------------------------------------------------------ trabajadores
const NEED = (t: TaskId | ProductId): MachineId => (t in PRODUCTS ? NECESITA[PRODUCTS[t as ProductId].fam] : 'bancal');
/** Vacía una maceta madura en el almacén. */
export function cosecha(i: number, menos = 0) { const m = maceta(i); if (!m.e || m.g < 1) return 0; const k = produced(m.e, Math.max(0, calidad(m) - menos) as Quality, rinde(m)); pon(i, MACETA()); use('bancal', 0.5); return k; }
export type Shift = { ok: boolean; what: 'hecho' | 'sin material' | 'sin máquina' | 'nada' | 'siesta' | 'tropiezo' | 'avería' | 'etiqueta' | 'reparto' | 'venta'; n?: number; order?: number; who?: PersonId };
/** Lo que tarda en hacer algo, en segundos. */
/** Lo que tarda alguien en hacer algo: en un sitio agradable se trabaja mejor. */
export const pace = (id: PersonId, s = org.get()) => 46 / worker(id).speed / (1 + Math.min(0.25, ambiente(s.muebles, s.base === 'warehouse' ? 'warehouse' : 'trastienda') * 0.008));
/** Un turno de alguien del equipo. `R` decide su suerte. */
export function shift(id: PersonId, R = Math.random): Shift {
  const s = org.get(), st = s.staff.find((w) => w.id === id), w = worker(id); if (!st || !st.task) return { ok: true, what: 'nada' }; const mark = (d: Partial<Staff>) => org.set({ staff: org.get().staff.map((q) => (q.id === id ? { ...q, ...d } : q)) }); const calm = boss(s) && !w.boss ? 0.35 : 1, big = s.base === 'warehouse' ? 2 : 1;
  if (st.task === 'gestionar') { let hizo = false; const falta = (Object.keys(RAWS) as RawId[]).find((q) => makes(RAWS[q].for, s) && s.raws[q] < 3 && s.money > precio(q, s) * 3); if (falta) hizo = act({ t: 'material', id: falta }); const caja = BOX_IDS.find((b) => b === 'tarro' && s.boxes.tarro + s.boxes.bolsa < 3 && s.money > 90); if (caja) hizo = act({ t: 'cajas', id: caja }) || hizo; const o = org.get().orders.find((q) => q.state === 'oferta' && rel(q.who).v >= 45); if (o && org.get().orders.filter((q) => q.state === 'aceptado').length < 4) hizo = act({ t: 'aceptar', o: o.id }) || hizo; if (hizo) mark({ done: st.done + 1 }); return { ok: true, what: hizo ? 'hecho' : 'nada' }; }
  if (st.task === 'repartir') { const o = s.orders.find((q) => q.state === 'listo' && !q.bolsa && !q.meet); if (!o) return { ok: true, what: 'nada' }; const mal = R() < (1 - w.care) * 0.5; const r = deliver(o.id, mal ? -0.12 : 0.02); barrio(contact(o.who).barrio, 2); mark({ done: st.done + 1, oops: st.oops + (mal ? 1 : 0) }); return { ok: true, what: 'reparto', n: r?.pay ?? 0, who: o.who }; }
  if (st.task === 'vender') { const p = [...PRODUCT_IDS].reverse().find((q) => stockOf(q, 0, s) > 3); if (!p) return { ok: true, what: 'nada' }; const g = takeStock(p, 0, 2); if (!g) return { ok: true, what: 'nada' }; const b = BARRIO_IDS[Math.floor(R() * BARRIO_IDS.length)], n = Math.round(PRODUCTS[p].price * (0.62 + g.q * 0.12) * pagan(b) * 2); money(`${NAMES[id].name} en ${BARRIOS[b].name}: 2 ${PRODUCTS[p].name}`, 'ventas', n); barrio(b, 1.5); heat(1.5); mark({ done: st.done + 1 }); return { ok: true, what: 'venta', n }; }
  if (st.task === 'cuidar') { const peor = Object.entries(s.mugre).sort((a, b) => b[1] - a[1])[0]; if (peor && peor[1] > 0.35) { ensucia(peor[0], -0.7); mark({ done: st.done + 1 }); return { ok: true, what: 'hecho' }; } const list = (Object.keys(s.machines) as MachineId[]).filter((m) => s.machines[m]!.wear > 0 && !s.machines[m]!.broken).sort((a, b) => s.machines[b]!.wear - s.machines[a]!.wear); if (!list.length) return { ok: true, what: 'nada' }; mend(list[0], false); mark({ done: st.done + 1 }); return { ok: true, what: 'hecho' }; }
  if (R() < (1 - w.care) * 0.42 * calm) { mark({ oops: st.oops + 1 }); org.set({ today: { ...org.get().today, oops: org.get().today.oops + 1 } }); const kind = id === 'paco' ? 'siesta' : R() < 0.5 ? 'tropiezo' : st.task === 'envasar' || st.task === 'vivero' ? 'etiqueta' : 'avería'; if (kind === 'avería') { use(NEED(st.task), 4); } return { ok: false, what: kind }; }
  if (st.task === 'envasar') { const o = s.orders.find((q) => q.state === 'aceptado' && q.id !== s.packing && stockOf(q.p, q.q, s) >= q.n && BOX_IDS.some((b) => s.boxes[b] * BOXES[b].cap >= q.n)); if (!o) return { ok: true, what: 'nada' }; const b = s.boxes[o.box] * BOXES[o.box].cap >= o.n ? o.box : BOX_IDS.find((q) => s.boxes[q] * BOXES[q].cap >= o.n)!; const got = takeStock(o.p, o.q, o.n); if (!got) return { ok: true, what: 'nada' }; const boxes = { ...org.get().boxes }; boxes[b] -= Math.ceil(o.n / BOXES[b].cap); org.set({ boxes }); packed(o.id, o.n, got.q, BOXES[b].look - 0.03); mark({ done: st.done + 1 }); return { ok: true, what: 'hecho', order: o.id }; }
  if (st.task === 'vivero') {
    const n = macetas(s); if (!n) return { ok: false, what: 'sin máquina' }; if (s.lotes.length > (mesa ? 1 : 0) && stored() < room()) { const l = s.lotes[s.lotes.length - 1]; org.set({ lotes: s.lotes.slice(0, -1) }); let k = 0; for (const q of [2, 1, 0] as Quality[]) { const c = l.q.filter((v) => Math.max(0, v - (w.care < 0.6 && R() < 0.3 ? 1 : 0)) === q).length; if (c) k += produced(l.p, q, c); } mark({ done: st.done + 1 }); return { ok: true, what: 'hecho', n: k }; } const L = Array.from({ length: n }, (_, i) => ({ i, m: maceta(i, s) })); let hizo = 0, cogidas = 0;
    for (const { i, m } of L) { if (hizo >= 2) break; if (m.e && m.g >= 1 && stored() < room()) { cogidas += cosecha(i, w.care > 0.8 ? 0 : 1); hizo++; } else if (m.e && m.vida > 0 && m.g < 1 && (m.agua < 0.45 || m.bicho || m.mimo < 0.35)) { pon(i, { agua: Math.max(m.agua, 0.6 + w.care * 0.4), bicho: 0, mimo: Math.max(m.mimo, w.care * 0.75) }); hizo++; } else if (m.e && m.vida <= 0) { pon(i, MACETA()); hizo++; } else if (!m.e) { const now = org.get(), e = [...ESPECIE_IDS].reverse().find((q) => now.raws[ESPECIES[q].raw] > 0); if (e && (m.tierra || now.raws.tierra > 0)) { if (!m.tierra) useRaw('tierra', 1); useRaw(ESPECIES[e].raw, 1); pon(i, { ...MACETA(), e, c: cepaDe(e), tierra: true, agua: 0.7, mimo: 0.4, n: (Math.random() * 1e6) | 0 }); hizo++; } } }
    if (hizo) mark({ done: st.done + 1 }); else if (L.some((q) => !q.m.e)) return { ok: false, what: 'sin material' }; return { ok: true, what: hizo ? 'hecho' : 'nada', n: cogidas || undefined };
  }
  const p = st.task as ProductId, P = PRODUCTS[p], m = NEED(p); if (!working(m, s)) return { ok: false, what: 'sin máquina' }; if (s.raws[P.raw] < 1) return { ok: false, what: 'sin material' }; if (stored(s) >= room(s)) return { ok: true, what: 'nada' }; useRaw(P.raw, 1); const n = (P.fam === 'polvo' ? 3 : P.fam === 'resina' ? 2 : 1) * big, k = produced(p, (R() < w.care * 0.55 ? 1 : 0) as Quality, n); use(m, 0.35); mark({ done: st.done + 1 }); return { ok: true, what: 'hecho', n: k };
}

// ------------------------------------------------------------------ el día
/** Cerrar la noche: sueldos, alquileres y un vistazo a los números. */
/** Cada negocio cierra caja: lo que ha entrado, lo que cobra la gente y lo que se comenta. */
function cierranNegocios() {
  for (const p of NEGOCIO_IDS) { const s = org.get(), n = s.neg[p]; if (!n || !s.places.includes(p)) continue; const c = cuentas(p, s, 0.82 + Math.random() * 0.36); if (c.caja) money(`Caja de ${PROPERTIES[p].name}`, 'ventas', c.caja); if (c.sueldos) money(`Personal de ${PROPERTIES[p].name}`, 'sueldos', -c.sueldos);
    const d = !n.abierto ? -4 : [3, 0.6, -2.4][n.precio] + [-2.2, 0.4, 2][n.gente] + (obra(p, 'deco', s) ? 0.8 : 0); org.set({ neg: { ...org.get().neg, [p]: { ...n, rep: clampN(Math.round((n.rep + d) * 10) / 10, 5, 100), hist: [...n.hist, c.caja - c.sueldos - c.gastos].slice(-7), total: n.total + c.caja } } }); }
}
/** Las instalaciones trabajan solas de noche con el material que encuentren. No hay receta: entra una cosa y sale otra. */
function instalaciones() {
  for (const p of ['invernadero', 'laboratorio'] as const) { if (!has(p)) continue; const F = saca_(p), veg = p === 'invernadero', R: ProductId[] = veg ? ['escarcha', 'rescoldo'] : ['cobalto', 'oxido', 'bruma']; let n = Math.min(F.n, Math.max(0, room() - stored())), hechas = 0; for (const q of R) { const r = PRODUCTS[q].raw, s = org.get(), k = Math.min(n, s.raws[r], levelOf(s.rep) >= PRODUCTS[q].level ? 9 : 0, veg ? s.raws.tierra : 99); if (k <= 0) continue; org.set({ raws: { ...s.raws, [r]: s.raws[r] - k, ...(veg ? { tierra: s.raws.tierra - k } : {}) }, stock: { ...s.stock, [q + F.calidad]: (s.stock[q + F.calidad] ?? 0) + k * (veg ? 2 : 1) }, made: { ...s.made, [q]: s.made[q] + k * (veg ? 2 : 1) } }); n -= k; hechas += k * (veg ? 2 : 1); }
    tell('rafa', hechas ? `${veg ? 'Del invernadero han salido' : 'En el laboratorio hay'} ${hechas} ${hechas === 1 ? 'pieza' : 'piezas'}. Ya están en el almacén.` : stored() >= room() ? 'No cabe nada más en el almacén. Lo de fuera está parado.' : `${veg ? 'El invernadero está parado: falta semilla o sustrato.' : 'El laboratorio está parado: faltan cartuchos.'}`); }
}
/** Por la mañana los proveedores han repuesto, y alguno escribe si tiene motivo. */
function reponen() {
  let uno = false; for (const p of PROV_IDS) { const s = org.get(), P = s.prov[p]; if (!P.visto) continue; const t = tramo(P.conf), quien = QUIEN[p]; let q = { ...P, oferta: P.oferta && P.oferta.hasta >= s.day ? P.oferta : null };
    if (t > P.aviso) { q.aviso = t; tell(quien, `${PROV[p].llega[t - 1] ?? PROV[p].llega[0]} ${PROV[p].tramo[t as 1 | 2]}.`); uno = true; }
    else if (!uno && !q.oferta && Math.random() < 0.2 + P.conf / 300) { const L = deTienda(p).filter((a) => a.conf <= P.conf && a.level <= levelOf(s.rep) && a.que.t !== 'util' && a.que.t !== 'acabado' && a.que.t !== 'equipo'); const a = L[Math.floor(Math.random() * L.length)]; if (a) { q.oferta = { id: a.id, k: 0.75, hasta: s.day }; tell(quien, `${PROV[p].oferta[Math.floor(Math.random() * PROV[p].oferta.length)]} ${a.name}, a ${cuesta(a.id, { ...s, prov: { ...s.prov, [p]: q } })} €.`); uno = true; } }
    org.set({ prov: { ...org.get().prov, [p]: q } }); }
}
const QUIEN: Record<ProvId, PersonId> = { olmeda: 'jacinta', delta: 'aurora', lucena: 'ciro', oculta: 'yago' };
export function closeNight() {
  if (org.get().hold) stopPacking(); const s = org.get(), w = wages(s), r = rent(s); cierranNegocios(); instalaciones(); if (w) money('Sueldos', 'sueldos', -w); money('Alquileres', 'locales', -r); if (s.hitos.includes('rueda:pacto') && !s.hitos.includes('final')) { money('La parte de Rueda', 'otros', -25); heat(-6); } const books = dayBooks(s.day), into = books.filter((e) => e.amount > 0).reduce((a, e) => a + e.amount, 0), out = -books.filter((e) => e.amount < 0).reduce((a, e) => a + e.amount, 0); const late = org.get().orders.filter((o) => o.state !== 'oferta' && o.due + 1 < s.day + 1), gone = org.get().orders.filter((o) => o.state === 'oferta' && o.day < s.day); for (const o of late) { giveBackAll(o); const q = rel(o.who); org.set({ rel: { ...org.get().rel, [o.who]: { ...q, v: Math.max(0, q.v - 15), last: 'Pedido perdido', racha: Math.min(0, q.racha ?? 0) - 1 } } }); tell(o.who, 'Se acabó el plazo. No me sirve que falles.'); alPasar({ t: 'pierde', id: o.who }); addRep(-4); } crecen(DIA - 1200 + 300); const now = org.get(); const debt = now.money < 0; if (debt) tell('rafa', 'Me han dicho que estás en números rojos. Te he dejado 60 € debajo de la puerta. Ya me los darás.');
  const day = { day: s.day, in: into, out, made: s.today.made }; org.set({ day: s.day + 1, min: 0, money: debt ? 60 : now.money, heat: Math.max(0, now.heat - ((has('lavanderia', now) ? 30 : 14) + (['piso', 'villa'] as const).reduce((a, p) => a + (obra(p, 'equipo', now) ? 4 : 0), 0) + Math.min(10, suman(now.muebles, now.base === 'warehouse' ? 'warehouse' : 'trastienda', 'seg')))), control: '', alijos: [], ganga: now.ganga && now.ganga.hasta > s.day ? now.ganga : null, bolsa: now.bolsa.filter((b) => b.id !== 'paquete' || now.orders.some((o) => o.id === b.o && !late.includes(o))), mano: -1, orders: now.orders.filter((o) => !late.includes(o) && !gone.includes(o)), gastado: {}, fermin: { ...now.fermin, fuera: (s.day + 1) % 2 ? now.fermin.fuera : [] }, hist: [...now.hist, day].slice(-14), today: { made: 0, orders: 0, oops: 0 } }); reponen(); alPasar({ t: 'dia', day: s.day + 1 });
  return { ...day, wages: w, rent: r, books, orders: s.today.orders, oops: s.today.oops, lost: late.length, balance: org.get().money };
}
const giveBackAll = (o: Order) => { if (o.state === 'listo') giveBack(o.p, Math.min(2, Math.round(o.grade / Math.max(1, o.made))) as Quality, o.made); };
export function fine(kind: 'inspección' | 'vecinos') { const s = org.get(), k = (owns('insurance') ? 0.5 : 1) * (has('oficina') ? 0.8 : 1) * (obra('oficina', 'equipo') ? 0.9 : 1), n = Math.round(clampN(s.money * 0.14, 25, 400) * k); money(kind === 'inspección' ? 'Multa por la inspección' : 'Multa por ruido', 'otros', -n); return n; }

// ------------------------------------------------------------------ la bolsa, los barrios y los precios
export const MOCHILA: readonly number[] = [45, 160];
export const precio = (id: RawId, s = org.get()) => Math.round(RAWS[id].price * RAWS[id].pack * rebaja('material', id, s));
export const precioLocal = (id: PropertyId, s = org.get()) => Math.round(PROPERTIES[id].price * rebaja('local', id, s));
/** Cuánto se paga en un barrio, contando tus locales y tu nombre. */
export const pagan = (b: BarrioId, s = org.get()) => BARRIOS[b].pay * (1 + s.barrios[b] / 600) * (has('villa', s) ? 1.04 : 1) * ((b === 'plaza' || b === 'centro') && has('puesto', s) ? 1.08 : b === 'muelle' && has('caseta', s) ? 1.12 : 1);
export const barrio = (b: BarrioId, d: number) => { const s = org.get(), v = clampN(s.barrios[b] + d, 0, 100); org.set({ barrios: { ...s.barrios, [b]: Math.round(v * 10) / 10 } }); };
const igual = (a: Hueco, b: Hueco) => a.id === b.id && a.o === b.o && a.p === b.p && a.q === b.q && a.id !== 'paquete';
/** ¿Cabe uno más de esto? */
export function cabe(id: ObjId, s = org.get(), h: Partial<Hueco> = {}) { return s.bolsa.length < huecos(s) || s.bolsa.some((b) => igual(b, { id, n: 1, ...h }) && b.n < OBJETOS[id].pila); }
/** Mete algo en la bolsa. Devuelve cuántos han entrado. */
export function mete(id: ObjId, n = 1, h: Partial<Hueco> = {}) { const s = org.get(), bolsa = s.bolsa.map((b) => ({ ...b })), P = OBJETOS[id].pila; let left = n; for (const b of bolsa) if (left && igual(b, { id, n: 1, ...h })) { const k = Math.min(left, P - b.n); b.n += k; left -= k; } while (left && bolsa.length < huecos(s)) { const k = Math.min(left, P); bolsa.push({ id, n: k, ...h }); left -= k; } org.set({ bolsa }); return n - left; }
/** Saca de un hueco. */
export function saca(i: number, n = 1) { const s = org.get(), b = s.bolsa[i]; if (!b) return null; const bolsa = s.bolsa.map((q, j) => (j === i ? { ...q, n: q.n - n } : q)).filter((q) => q.n > 0), fuera = b.n <= n; org.set({ bolsa, mano: fuera ? (s.mano === i ? -1 : s.mano > i ? s.mano - 1 : s.mano) : s.mano }); return b; }
/** Gasta uno de algo, esté donde esté. */
export function gasta(id: ObjId, n = 1) { let k = 0; while (k < n) { const i = org.get().bolsa.findIndex((b) => b.id === id); if (i < 0) break; saca(i, 1); k++; } return k; }
/** Vestirse: solo con lo que hay en el armario. Devuelve si se ha podido. */
export function vistete(a: Aspecto) { const s = org.get(), q = saneaAspecto(a), tiene = (v: string) => !v || s.ropa.includes(v); if (![q.torso, q.piernas, q.pies, q.cabeza, q.gafas, q.cuello, q.muneca].every(tiene)) return false; org.set({ aspecto: q, look: efectoDe(q) }); return true; }
/** Paga la ropa y los arreglos, y sale con ello puesto. */
export function estrena(a: Aspecto, nuevas: string[], total: number) { const s = org.get(); if (s.money < total) return false; if (total) money(nuevas.length ? `Ropa (${nuevas.length})` : 'Peluquería', 'equipo', -total, { ropa: [...new Set([...s.ropa, ...nuevas])] }); else org.set({ ropa: [...new Set([...s.ropa, ...nuevas])] }); return vistete(a); }
/** Pasa un hueco de la bolsa al maletero, o al revés. */
export function trasvasa(i: number, alMaletero: boolean, tope: number) { const s = org.get(), b = (alMaletero ? s.bolsa : s.maletero)[i]; if (!b) return false; if (alMaletero) { if (s.maletero.length >= tope) return false; org.set({ maletero: [...s.maletero, b], bolsa: s.bolsa.filter((_, j) => j !== i), mano: s.mano === i ? -1 : s.mano > i ? s.mano - 1 : s.mano }); } else { if (s.bolsa.length >= huecos(s)) return false; org.set({ bolsa: [...s.bolsa, b], maletero: s.maletero.filter((_, j) => j !== i) }); } return true; }
/** Un pedido embalado que va encima. */
export const llevaPedido = (o: number, s = org.get()) => s.bolsa.findIndex((b) => b.id === 'paquete' && b.o === o);
/** Lo que podría meterte en un lío si te registran. */
export const comprometido = (s = org.get()) => s.bolsa.filter((b) => b.id === 'producto' || b.id === 'paquete' || b.id === 'glock');
export const olvida = (id: PersonId) => { const s = org.get(); org.set({ conocidos: s.conocidos.filter((q) => q !== id), orders: s.orders.filter((o) => o.who !== id || o.state !== 'oferta') }); };
export const querer = (id: PersonId, d: number, last?: string) => { const s = org.get(), q = rel(id, s); org.set({ rel: { ...s.rel, [id]: { ...q, v: clampN(q.v + d, 0, 100), last: last ?? q.last } } }); };
