/** Lo que cada persona recuerda. Datos y nada más: cabe en la partida, se resume sola y olvida lo que menos importa. */
import { PRODUCTS, type PersonId } from '../org/catalog';
import type { Cuenta } from './Comercio';

export type Que = 'visto' | 'charla' | 'info' | 'promesa' | 'cumplida' | 'rota' | 'discusion' | 'paces' | 'trato' | 'rechazo' | 'entrega' | 'fallo' | 'regalo' | 'cita' | 'planton' | 'golpe' | 'susto' | 'vio' | 'oido' | 'confidencia' | 'presento' | 'muestra';
/** Un recuerdo: qué, cuándo, cuánto pesa (1 a 10), con qué detalle y cuántas veces. */
export interface Recuerdo { k: Que; d: number; m: number; i: number; /** en palabras, desde quien recuerda: «me trajiste un café» */ t: string; /** dato suelto: un tema, un objeto, una respuesta */ q?: string; /** dónde */ l?: string; /** veces que se ha repetido */ n?: number }
export type Humor = 'neutral' | 'contento' | 'triste' | 'enfadado' | 'preocupado' | 'cansado' | 'ilusionado' | 'asustado';
export interface Ficha {
  /** cuánto te conoce, de 0 a 100 */ cer: number; /** lo que queda por perdonar, de 0 a 100 */ ten: number; /** último día que os visteis */ ult: number; /** cuándo os conocisteis */ pri: number; /** veces que os habéis parado a hablar */ n: number;
  mem: Recuerdo[]; /** un ánimo que le ha causado algo */ h: { k: Humor; i: number; c: string; d: number; m: number } | null; /** frases ya dichas, para no repetirse */ u: number[]; /** hasta dónde ha contado su vida */ v: number; /** se sabe cómo se llama */ s: boolean; /** tiene tu número y tú el suyo */ tel: boolean;
  /** sus cuentas contigo: muestras, compras, satisfacción */ com?: Cuenta;
  /** cuánto ha crecido hoy la cercanía: [día, puntos] */ hoy?: [number, number];
  /** dónde se le dejó cuando se perdió de vista: [x, z, día, minuto] */ pos?: [number, number, number, number];
}
export interface Cita { n: number; who: PersonId; d: number; m: number; l: string; x: number; z: number; t: string; e: 'pendiente' | 'hecha' | 'fallida' }
export interface Vida { p: Partial<Record<PersonId, Ficha>>; citas: Cita[]; /** cómo se llevan entre ellos, si ha cambiado */ lz: Record<string, number>; /** para no insistir con lo mismo: último día de cada motivo */ mot: Record<string, number>; /** lo que ha pasado en el pueblo y la gente comenta */ su: { d: number; m: number; k: string; t: string }[] }
export const MAX = 22;
export const FICHA = (): Ficha => ({ cer: 0, ten: 0, ult: 0, pri: 0, n: 0, mem: [], h: null, u: [], v: 0, s: false, tel: false });
export const VIDA = (): Vida => ({ p: {}, citas: [], lz: {}, mot: {}, su: [] });

const lim = (v: unknown, a: number, b: number, d = a) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d), txt = (v: unknown, n: number) => (typeof v === 'string' ? v.slice(0, n) : '');
/** Cuánto pesa hoy un recuerdo: lo importante aguanta, lo menudo se va en unos días. */
export const peso = (r: Recuerdo, hoy: number) => r.i * 2 + Math.min(3, (r.n ?? 1) * 0.4) - Math.max(0, hoy - r.d) * (r.i >= 7 ? 0.12 : 0.55);
/** Añade un recuerdo. Lo que se repite se junta, y lo que sobra se resume o se olvida. */
export function anade(mem: Recuerdo[], r: Recuerdo): Recuerdo[] {
  let L = mem; const igual = L.find((q) => q.k === r.k && q.q === r.q && (r.k === 'visto' || (r.k === 'charla' && q.d === r.d) || (r.q !== undefined && ['oido', 'vio', 'info', 'promesa'].includes(r.k))));
  if (igual) L = [{ ...igual, ...r, i: Math.max(igual.i, r.i), n: (igual.n ?? 1) + 1 }, ...L.filter((q) => q !== igual)]; else L = [r, ...L];
  while (L.length > MAX) {
    // primero, las charlas viejas caben en una sola línea
    const viejas = L.filter((q) => q.k === 'charla' && q.d < r.d - 1); if (viejas.length > 2) { const n = viejas.reduce((a, q) => a + (q.n ?? 1), 0), temas = [...new Set(viejas.flatMap((q) => (q.q ?? '').split(',')).filter(Boolean))].slice(0, 4); const s: Recuerdo = { k: 'charla', d: viejas[0].d, m: viejas[0].m, i: 3, t: 'hemos hablado varias veces', q: temas.join(','), n }; L = [...L.filter((q) => !viejas.includes(q)), s]; continue; }
    let peor = L.length - 1; for (let j = 1; j < L.length; j++) if (peso(L[j], r.d) < peso(L[peor], r.d)) peor = j; L = L.filter((_, j) => j !== peor);
  }
  return L;
}
/** «Hace un rato», «ayer», «hace cuatro días». */
const N = ['cero', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];
export function hace(d: number, hoy: number) { const n = hoy - d; return n <= 0 ? 'hoy' : n === 1 ? 'ayer' : n === 2 ? 'anteayer' : n <= 10 ? `hace ${N[n]} días` : n < 21 ? 'hace un par de semanas' : 'hace tiempo'; }

const mia = (v: unknown, ids: (id: string) => boolean): Cuenta | null => { const c = v as Partial<Cuenta> | null; if (!c || typeof c !== 'object') return null; const arr = <T,>(x: T[] | undefined) => (Array.isArray(x) ? x : []), ok = (q: { p: string; d: number } | null | undefined) => !!q && q.p in PRODUCTS && Number.isFinite(q.d), q3 = (x: unknown) => Math.round(lim(x, 0, 2)) as 0 | 1 | 2; return { int: lim(c.int, 0, 100), sat: lim(c.sat, -1, 100, -1), gasto: lim(c.gasto, 0, 1e9), hoy: Array.isArray(c.hoy) && c.hoy.length === 3 && c.hoy.every(Number.isFinite) ? c.hoy : [0, 0, 0], pro: arr(c.pro).filter(ok).slice(0, 12).map((o) => ({ p: o.p, q: q3(o.q), v: lim(o.v, 0, 100), d: o.d })), ops: arr(c.ops).filter(ok).slice(0, 14).map((o) => ({ p: o.p, q: q3(o.q), d: o.d, n: lim(o.n, 1, 99), pago: lim(o.pago, 0, 1e7) })), no: ok(c.no) ? { d: c.no!.d, p: c.no!.p, pr: lim(c.no!.pr, 0, 1e6) } : null, ref: c.ref && ids(c.ref.id) ? { id: c.ref.id, bien: !!c.ref.bien } : null, pide: ok(c.pide) ? { p: c.pide!.p, d: c.pide!.d, n: lim(c.pide!.n, 1, 20), pr: lim(c.pide!.pr, 1, 1e5), ok: !!c.pide!.ok } : null }; };
/** Lo que llega de una partida guardada, limpio y con su tamaño. */
export function sanea(v: unknown, ids: (id: string) => boolean): Vida {
  const o = VIDA(), s = v as Partial<Vida> | null; if (!s || typeof s !== 'object') return o; for (const [id, f0] of Object.entries(s.p ?? {})) { if (!ids(id) || !f0 || typeof f0 !== 'object') continue; const f = f0 as Partial<Ficha>; const h = f.h;
    o.p[id as PersonId] = { cer: lim(f.cer, 0, 100), ten: lim(f.ten, 0, 100), ult: lim(f.ult, 0, 1e5), pri: lim(f.pri, 0, 1e5), n: lim(f.n, 0, 1e6), v: lim(f.v, 0, 3), ...(mia(f.com, ids) ? { com: mia(f.com, ids)! } : {}), s: !!f.s, tel: !!f.tel, u: Array.isArray(f.u) ? f.u.filter((q) => Number.isFinite(q)).slice(-48) : [], h: h && typeof h === 'object' && typeof h.k === 'string' ? { k: h.k, i: lim(h.i, 0, 1), c: txt(h.c, 90), d: lim(h.d, 0, 1e5), m: lim(h.m, 0, 1200) } : null, mem: (Array.isArray(f.mem) ? f.mem : []).filter((r) => r && typeof r.k === 'string' && typeof r.t === 'string').slice(0, MAX).map((r) => ({ k: r.k, d: lim(r.d, 0, 1e5), m: lim(r.m, 0, 1200), i: lim(r.i, 1, 10), t: txt(r.t, 140), ...(r.q !== undefined ? { q: txt(r.q, 60) } : {}), ...(r.l ? { l: txt(r.l, 40) } : {}), ...(r.n ? { n: lim(r.n, 1, 1e5) } : {}) })), ...(Array.isArray(f.hoy) && f.hoy.length === 2 && f.hoy.every(Number.isFinite) ? { hoy: f.hoy } : {}), ...(Array.isArray(f.pos) && f.pos.length === 4 && f.pos.every(Number.isFinite) ? { pos: f.pos } : {}) }; }
  o.citas = (Array.isArray(s.citas) ? s.citas : []).filter((c) => c && ids(c.who) && Number.isFinite(c.x) && Number.isFinite(c.z) && Number.isFinite(c.d)).slice(-12).map((c) => ({ ...c, t: txt(c.t, 120), l: txt(c.l, 40) })); for (const k of ['lz', 'mot'] as const) o[k] = Object.fromEntries(Object.entries(s[k] ?? {}).filter(([, q]) => Number.isFinite(q)).slice(-260)) as Record<string, number>;
  o.su = (Array.isArray(s.su) ? s.su : []).filter((q) => q && typeof q.t === 'string' && Number.isFinite(q.d)).slice(0, 12).map((q) => ({ d: q.d, m: lim(q.m, 0, 1200), k: txt(q.k, 20), t: txt(q.t, 140) })); return o;
}
