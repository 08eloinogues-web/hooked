import { BOX_IDS, BOXES, contact, BARRIOS, FAMILIA_IDS, FAMILIAS, LEVELS, NAMES, NECESITA, MACHINES, PersonId, PRODUCT_IDS, PRODUCTS, QUALITY, RAWS, deFamilia } from './catalog';
import { addRep, apunta, current, euro, hito, levelOf, llevaPedido, money, Order, org, OrgState, stockOf, worth } from './org';

/** Algo que hace falta, con lo que ya se tiene. */
export interface Falta { k: string; name: string; tengo: number; pide: number }
export interface Paso { t: string; hecho: boolean; n?: string }
/** Lo que hay entre manos: qué, para quién, qué hace falta, cómo va, qué se gana y qué pasa si sale mal. */
export interface Objetivo { id: string; titulo: string; quien?: PersonId; cosa?: string; pasos: Paso[]; falta: Falta[]; premio: string; plazo: string; urge: boolean; riesgo: string }

const nombre = (id: PersonId) => NAMES[id].name.split(' ')[0];
const dias = (due: number, day: number) => (due < day ? 'Llegas tarde' : due === day ? 'Para hoy' : due === day + 1 ? 'Para mañana' : `Quedan ${due - day} días`);
function dePedido(o: Order, s: OrgState): Objetivo {
  const P = PRODUCTS[o.p], nick = nombre(o.who), encima = llevaPedido(o.id, s) >= 0 || !!o.bolsa, mesa = s.packing === o.id, hay = o.state === 'listo' || mesa ? o.n : Math.min(o.n, stockOf(o.p, o.q, s)), sitio = BOX_IDS.reduce((a, b) => a + s.boxes[b] * BOXES[b].cap, 0), falta: Falta[] = [];
  if (o.state === 'aceptado' && !mesa) { falta.push({ k: o.p + o.q, name: P.name + (o.q ? ' ' + QUALITY[o.q].name.toLowerCase() : ''), tengo: hay, pide: o.n }); if (hay < o.n) falta.push({ k: P.raw, name: RAWS[P.raw].name, tengo: s.raws[P.raw], pide: 1 }); if (sitio < o.n) falta.push({ k: o.box, name: BOXES[o.box].name, tengo: s.boxes[o.box], pide: Math.ceil(o.n / BOXES[o.box].cap) }); }
  return { id: 'o' + o.id, titulo: `${o.n} de ${P.name} para ${nick}`, quien: o.who, cosa: o.p + o.q, pasos: [{ t: 'Conseguir el género', hecho: hay >= o.n, n: `${hay} / ${o.n}` }, { t: 'Envasarlo', hecho: o.state === 'listo' }, { t: 'Cogerlo', hecho: encima }, { t: `Entregarlo en ${BARRIOS[contact(o.who).barrio].name}`, hecho: false }], falta, premio: euro(worth(o)), plazo: dias(o.due, s.day), urge: o.due <= s.day, riesgo: 'Si llegas tarde cobras un cuarto menos y pierdes su confianza.' };
}
/** El objetivo de ahora mismo. Manda lo que ya está a punto; si no hay pedidos, lo que toca para crecer. */
export function objetivo(s: OrgState): Objetivo | null {
  const L = s.orders.filter((o) => o.state === 'listo').sort((a, b) => a.due - b.due), o = L.find((q) => llevaPedido(q.id, s) >= 0) ?? L[0] ?? current(s); if (o) return dePedido(o, s);
  const of = s.orders.find((q) => q.state === 'oferta'); if (of) return { id: 'f' + of.id, titulo: `${nombre(of.who)} quiere ${of.n} de ${PRODUCTS[of.p].name}`, quien: of.who, cosa: of.p + of.q, pasos: [{ t: 'Contestarle en el móvil', hecho: false }], falta: [], premio: euro(of.n * of.price), plazo: dias(of.due, s.day), urge: false, riesgo: 'Puedes negociar antes de decir que sí.' };
  const l = levelOf(s.rep), N = LEVELS[l + 1]; if (!s.met || !N) return null; const hay = PRODUCT_IDS.reduce((a, p) => a + stockOf(p, 0, s), 0);
  return { id: 'r' + l, titulo: `Llegar a ser alguien ${N.name.toLowerCase()}`, pasos: [{ t: 'Tener género para vender', hecho: hay >= 3, n: `${Math.min(3, hay)} / 3` }, { t: 'Venderlo en la calle o esperar un encargo', hecho: false }, { t: 'Ganar reputación', hecho: false, n: `${s.rep} / ${N.rep}` }], falta: [], premio: N.opens, plazo: '', urge: false, riesgo: '' };
}

// ------------------------------------------------------------------ objetivos secundarios
/** Metas que no corren prisa. Cada una se cobra una vez. */
export interface Reto { id: string; name: string; text: string; k: string; paga: number; rep: number; level: number; va: (s: OrgState) => [number, number] }
const hechas = (s: OrgState) => PRODUCT_IDS.reduce((a, p) => a + s.made[p], 0), mejor = (s: OrgState) => PRODUCT_IDS.reduce((a, p) => a + stockOf(p, 2, s), 0);
export const RETOS: Reto[] = [
  { id: 'primera', name: 'Buena mano', text: 'Ten tres piezas de calidad reserva a la vez.', k: 'rescoldo2', paga: 40, rep: 4, level: 0, va: (s) => [mejor(s), 3] },
  { id: 'palabra', name: 'De palabra', text: 'Haz tres entregas seguidas sin fallar a la misma persona.', k: 'cartera', paga: 70, rep: 6, level: 0, va: (s) => [Math.max(0, ...Object.values(s.rel).map((r) => r?.racha ?? 0)), 3] },
  { id: 'limpio', name: 'Casa limpia', text: 'Deja todas las mesas limpias.', k: 'm_armario', paga: 30, rep: 3, level: 0, va: (s) => { const M = Object.values(s.mugre); return [M.filter((v) => v < 0.1).length, Math.max(1, M.length)]; } },
  { id: 'vecinos', name: 'Conocido en tres barrios', text: 'Gana influencia en tres barrios distintos.', k: 'llavero', paga: 90, rep: 8, level: 0, va: (s) => [Object.values(s.barrios).filter((v) => v >= 15).length, 3] },
  { id: 'taller', name: 'Oficio', text: 'Saca cincuenta piezas entre todas las familias.', k: 'torno', paga: 120, rep: 8, level: 1, va: (s) => [hechas(s), 50] },
  { id: 'colchon', name: 'Un colchón', text: 'Guarda mil euros bajo llave.', k: 'caudales', paga: 60, rep: 5, level: 1, va: (s) => [s.guardado, 1000] },
  { id: 'surtido', name: 'Las cuatro familias', text: 'Haz al menos una pieza de cada familia.', k: 'noctis1', paga: 200, rep: 12, level: 1, va: (s) => [FAMILIA_IDS.filter((f) => deFamilia(f).some((p) => s.made[p] > 0)).length, 4] },
  { id: 'equipo', name: 'No estás solo', text: 'Ten a tres personas trabajando contigo.', k: 'movil', paga: 150, rep: 10, level: 2, va: (s) => [s.staff.length, 3] },
  { id: 'catalogo', name: 'Catálogo completo', text: 'Haz las doce variedades.', k: 'glaciar2', paga: 600, rep: 25, level: 3, va: (s) => [PRODUCT_IDS.filter((p) => s.made[p] > 0).length, 12] },
  { id: 'casas', name: 'Cinco puertas', text: 'Ten cinco propiedades abiertas.', k: 'llavero', paga: 800, rep: 20, level: 3, va: (s) => [s.places.length + 1, 5] },
];
export const cobrado = (id: string, s = org.get()) => hito('reto:' + id, s);
export const retosAbiertos = (s: OrgState) => RETOS.filter((r) => !cobrado(r.id, s) && r.level <= levelOf(s.rep)).map((r) => { const [v, n] = r.va(s); return { r, v: Math.min(v, n), n }; }).sort((a, b) => b.v / b.n - a.v / a.n);
/** Cobra el primero que esté cumplido y lo devuelve. Lo llama quien lleva la partida. */
export function cobraReto(): Reto | null { const s = org.get(); if (!s.met) return null; const q = retosAbiertos(s).find((x) => x.v >= x.n); if (!q) return null; apunta('reto:' + q.r.id); money(`Objetivo: ${q.r.name}`, 'otros', q.r.paga); addRep(q.r.rep); return q.r; }
/** Qué se puede hacer ya de cada familia y qué falta para abrirla. */
export const estadoFamilia = (f: (typeof FAMILIA_IDS)[number], s: OrgState) => { const l = levelOf(s.rep), F = FAMILIAS[f], m = NECESITA[f]; return l < F.level ? `Rango ${LEVELS[F.level].name}` : !s.machines[m] ? `Falta: ${MACHINES[m].name.toLowerCase()}` : 'Abierta'; };
