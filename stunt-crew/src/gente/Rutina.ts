/** El día de cada persona. A partir de quién es, del día y de lo que ha pasado, sale dónde está a cada minuto, también cuando nadie la mira:
 *  la misma cuenta dice por qué calle va andando, así que al acercarse se la encuentra de camino y no apareciendo de la nada. */
import { contact, PersonId, WORKERS, type Hora } from '../org/catalog';
import { org } from '../org/org';
import { camino, type P2 } from '../play/mundo/Grafo';
import { animo, seLlevan, vida } from './Vida';
import { bandaDe } from '../org/hampa';
import { conDia, Lugar, PERSONAS, Que, suerte } from './Persona';

type Punto4 = [number, number, number, number];
interface Hueco { x: number; z: number; yaw: number }
interface Sitio { nombre: string; h: Hueco[]; sienta?: boolean; /** tienda en la que está */ dentro?: string; /** se da la vuelta a esto andando */ vuelta?: P2[]; /** la gente se coloca en corro */ corro?: boolean }
export interface Tramo { de: number; en: Lugar | 'puesto' | 'cita'; que: Que; x: number; z: number; yaw: number; sienta: boolean; dentro: string; con?: PersonId; vuelta?: P2[]; casa: boolean; nombre: string; lado: number }
export interface Donde { x: number; z: number; yaw: number; /** aún va de camino */ anda: boolean; t: Tramo; i: number }

// ------------------------------------------------------------------ el pueblo, visto por quien vive en él
let PUNTOS: Record<string, Punto4> = {}, PORTAL: [number, number, number][] = [], SITIOS: Partial<Record<Lugar, Sitio>> = {}, lista = false;
const C = (n: string, cx: number, cz: number, k: number, r = 0.56): Sitio => ({ nombre: n, corro: true, h: Array.from({ length: k }, (_, i) => { const a = (i / k) * 6.283 + 0.4; return { x: cx + Math.sin(a) * r, z: cz + Math.cos(a) * r * 0.9, yaw: a + Math.PI }; }) });
const H = (n: string, ...h: [number, number, number][]): Sitio => ({ nombre: n, h: h.map(([x, z, yaw]) => ({ x, z, yaw })) });
export function prepara(d: { puntos: Record<string, Punto4>; plano?: { portales?: [number, number, number][] }; colliders: { p: number[]; q: number[]; h: number[] }[] }) {
  if (lista) return; lista = true; PUNTOS = d.puntos; PORTAL = d.plano?.portales ?? []; const P = PUNTOS;
  // los bancos: dos plazas cada uno, mirando a donde mira el banco
  const B = d.colliders.filter((c) => Math.abs(c.h[1] - 0.4) < 0.01 && Math.abs(c.h[0] - 0.9) < 0.01 && Math.abs(c.h[2] - 0.3) < 0.01).map((c) => { const y = 2 * Math.atan2(c.q[1], c.q[3]), f = [Math.sin(y), Math.cos(y)]; return { x: c.p[0], z: c.p[2], h: [-0.45, 0.45].map((l) => ({ x: c.p[0] + f[1] * l + f[0] * 0.44, z: c.p[2] - f[0] * l + f[1] * 0.44, yaw: y })) }; });
  const banco = (n: string, x: number, z: number): Sitio => { const b = [...B].sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z))[0]; return { nombre: n, sienta: true, h: b ? b.h : [{ x, z, yaw: 0 }] }; }; const tienda = (t: string, n: string): Sitio => { const a = P['puerta_' + t], b = P['dentro_' + t], l = Math.hypot(b[0] - a[0], b[2] - a[2]), fx = (b[0] - a[0]) / l, fz = (b[2] - a[2]) / l; return { nombre: n, dentro: t, h: [-0.55, 0.55].map((q) => ({ x: b[0] + fx * 0.5 + fz * q, z: b[2] + fz * 0.5 - fx * q, yaw: Math.atan2(fx, fz) })) }; };
  const g = P.barra; SITIOS = {
    plaza1: banco('la plaza', -11, -24), plaza2: banco('la plaza', 1, -24), plaza3: banco('la plaza', -11, -32.4), plaza4: banco('la plaza', 1, -32.4), parque1: banco('el parque', -121, -36), parque2: banco('el parque', -129, -31), parque3: H('el parque', [-124.5, -49.5, 0.6], [-130.6, -49.4, -0.5]),
    fuente: H('la fuente', [-8.6, -28.6, 1.5], [-1.4, -27.2, -1.6], [-5.6, -24.5, 3.0]), kiosco: H('el quiosco', [12.5, -17.3, 3.3], [14.0, -17.3, 2.9]), ferreteria: tienda('ferreteria', 'la ferretería'), lavanderia: H('la puerta de la lavandería', [-60.2, -15.1, 0.2], [-65.2, -15, 0]), ultra: tienda('ultra', 'Ultramarinos'),
    bar: { nombre: 'La Gamba', dentro: 'bar', h: [-0.2, 0.75, -1.15, 1.7].map((l) => ({ x: g[0] + l, z: g[2] + 0.2, yaw: Math.PI })) }, mesa: { nombre: 'La Gamba', dentro: 'bar', h: [{ x: P.mesa_bar[0], z: P.mesa_bar[2], yaw: 0 }] }, puerta_bar: C('la puerta de La Gamba', -70.0, -15.05, 4, 0.54),
    bingo: H('la sala de juego', [69.6, -13.9, -0.3], [64.6, -13.8, 0.3]), ensanche: C('el Ensanche', 47.6, -15.0, 3), espigon: H('el espigón', [24.4, 79.4, 0.2], [22.6, 78.4, -0.6], [25.6, 77.2, 1.3]), muelle: H('el muelle', [3.2, 74.6, -0.6], [15.4, 75.6, 0.3], [-3.6, 74.8, 0.1], [9.0, 76.6, 0.2]), taller: H('el taller de Tono', [-26.9, 0.9, 0.3], [-31.6, 1.4, 0.8]), glorieta: H('la glorieta', [-130.2, -17.6, 0], [-131.8, -17.2, 0.4]),
    norte: H('la ronda norte', [-20, -58.9, 3.14], [-27, -58.9, 3.14]), poligono: H('el polígono', [1.6, -4.5, 3.14], [-12.4, -4.5, 3.14], [3.8, -4.4, 3.0]),
    darsena: C('la dársena', -14, 79.4, 5, 0.72), patio9: C('el patio de la Nueve', 3.6, 14.6, 5, 0.72), notaria: C('la antigua notaría', 59.8, -67.9, 5, 0.66),
    ronda_salitre: { nombre: 'el muelle', h: [], vuelta: [{ x: 16.5, z: 57.4 }, { x: -5, z: 57.4 }, { x: -5, z: 78.9 }, { x: 16.5, z: 78.9 }, { x: 16.5, z: 57.4 }] }, ronda_novena: { nombre: 'el polígono', h: [], vuelta: [{ x: 24.65, z: -4.65 }, { x: 24.65, z: 44.65 }, { x: -34.65, z: 44.65 }, { x: -34.65, z: -4.65 }, { x: 24.65, z: -4.65 }] }, ronda_orvalle: { nombre: 'el Ensanche', h: [], vuelta: [{ x: 35.35, z: -15.35 }, { x: 86.65, z: -15.35 }, { x: 86.65, z: -58.65 }, { x: 35.35, z: -58.65 }, { x: 35.35, z: -15.35 }] },
    vega: { nombre: 'la plaza', h: [], vuelta: [{ x: 24.65, z: -15.35 }, { x: 24.65, z: -58.65 }, { x: -34.65, z: -58.65 }, { x: -34.65, z: -15.35 }, { x: 24.65, z: -15.35 }] }, paseo: { nombre: 'el paseo del Muelle', h: [], vuelta: [{ x: -34.65, z: 44.65 }, { x: 24.65, z: 44.65 }, { x: 35.35, z: 44.65 }, { x: 86.65, z: 44.65 }, { x: 35.35, z: 44.65 }, { x: 24.65, z: 44.65 }, { x: -34.65, z: 44.65 }] },
  };
}
export const portal = (id: PersonId): [number, number, number] => PORTAL[PERSONAS[id].portal % Math.max(1, PORTAL.length)] ?? [-50.9, -3.45, Math.PI];
/** El pie del portal, en la acera. */
export const umbral = (id: PersonId): Hueco => { const [x, z, y] = portal(id); return { x: x + Math.sin(y) * 0.85, z: z + Math.cos(y) * 0.85, yaw: y }; };
export const sitioDe = (l: Lugar) => SITIOS[l];
export const nombreLugar = (l: string) => SITIOS[l as Lugar]?.nombre ?? '';
/** Ajusta un hueco si hay algo encima: lo usa quien tiene las colisiones a mano. */
export function revisa(libre: (x: number, z: number) => boolean) { const mal: string[] = []; for (const [k, s] of Object.entries(SITIOS) as [string, Sitio][]) for (const h of s.h) { if (s.sienta || libre(h.x, h.z)) continue; let ok = false; for (let r = 0.3; r < 2.2 && !ok; r += 0.3) for (let a = 0; a < 6.28 && !ok; a += 0.52) if (libre(h.x + Math.sin(a) * r, h.z + Math.cos(a) * r)) { h.x += Math.sin(a) * r; h.z += Math.cos(a) * r; ok = true; } if (!ok) mal.push(k); } return mal; }

// ------------------------------------------------------------------ el plan del día
/** Quién atiende dónde, y de qué hora a qué hora (28 son las cuatro de la madrugada). */
export const PUESTO: Partial<Record<PersonId, { punto: string; de: number; a: number; /** por dónde se entra */ tienda?: string }>> = { amparo: { punto: 'amparo', de: 8, a: 21.5, tienda: 'ferreteria' }, marga: { punto: 'marga', de: 8, a: 26.5, tienda: 'bar' }, salva: { punto: 'salva', de: 8, a: 23, tienda: 'ultra' }, samir: { punto: 'samir', de: 9, a: 24, tienda: 'tiro' }, bruno: { punto: 'bruno_mesa', de: 9, a: 22 }, tono: { punto: 'tono', de: 8, a: 23 }, iker: { punto: 'iker', de: 8, a: 24 }, yoli: { punto: 'caja_lavanderia', de: 8, a: 28, tienda: 'lavanderia' },
  irene: { punto: 'irene', de: 9, a: 22, tienda: 'cultivo' }, leandro: { punto: 'leandro', de: 10, a: 22, tienda: 'ropa' }, fermin: { punto: 'fermin', de: 9, a: 23, tienda: 'empeno' }, jacinta: { punto: 'jacinta', de: 8, a: 22, tienda: 'olmeda' }, aurora: { punto: 'aurora', de: 9, a: 26, tienda: 'delta' }, ciro: { punto: 'ciro', de: 10, a: 27, tienda: 'lucena' }, yago: { punto: 'yago', de: 11, a: 28, tienda: 'oculta' }, vera: { punto: 'vera', de: 8, a: 24, tienda: 'cafe' } };
export const RAFA: Hora[] = [[8, -71.6, -14.6, 2.9], [13, -30.6, -2.8, 2.9], [19, -77.6, -14.6, 2.9]];
const casa = (id: PersonId, de: number): Tramo => { const u = umbral(id); return { de, en: 'casa', que: 'casa', x: u.x, z: u.z, yaw: u.yaw, sienta: false, dentro: '', casa: true, nombre: 'casa', lado: 0 }; };
const fijo = (de: number, x: number, z: number, yaw: number, que: Que, en: Tramo['en'] = 'puesto', nombre = '', dentro = ''): Tramo => ({ de, en, que, x, z, yaw, sienta: false, dentro, casa: false, nombre, lado: 0 });
let planes = new Map<PersonId, Tramo[]>(), firma = '';
/** Lo que cambia el plan de alguien hoy: las ganas, el miedo y las peleas. */
function paradas(id: PersonId) {
  const s = org.get(), d = s.day, a = animo(id), F = vida().p[id]; const miedo = new Set((F?.mem ?? []).filter((r) => r.k === 'vio' && r.q === 'tiro' && d - r.d < 2 && r.l).map((r) => r.l!)); const L = PERSONAS[id].plan.map((p, i) => { const r = suerte(id, d, i); let { en, que, con } = p; // los ratos sueltos no caen siempre en el mismo sitio: cuanto más curiosidad, más cambian
    if (!con && !bandaDe(id) && !['casa', 'taller', 'poligono'].includes(en) && !['trabaja', 'paseo'].includes(que) && suerte(id, d, 'cambia', i) < 0.16 + PERSONAS[id].r.curioso * 0.3) { const O = (['plaza2', 'plaza3', 'plaza4', 'fuente', 'kiosco', 'puerta_bar', 'bar', 'mesa', ...PERSONAS[id].plan.map((q) => q.en)] as Lugar[]).filter((q) => q !== en && q !== 'casa' && SITIOS[q] && !SITIOS[q].vuelta); const n = O[Math.floor(suerte(id, d, 'donde', i) * O.length)]; if (n) { en = n; if (que === 'copa' && n !== 'bar' && n !== 'mesa') que = 'mira'; } }
    const de = i ? p.de + (r - 0.5) * 0.55 : 8;
    if (con && seLlevan(id, con) < 0) { con = undefined; if (que === 'sentado') en = en === 'plaza1' ? 'plaza3' : 'plaza4'; if (que === 'charla') que = 'movil'; } if (miedo.has(SITIOS[en]?.nombre ?? '')) { en = 'casa'; que = 'casa'; con = undefined; } else if (!con && en !== 'casa' && a.k === 'cansado' && suerte(id, d, 'sofa', i) < 0.45) { en = 'casa'; que = 'casa'; } else if (!con && a.k === 'triste' && que === 'copa' && r < 0.5) { en = 'casa'; que = 'casa'; } return { de, en, que, con }; });
  return L;
}
function reparte() {
  const s = org.get(), d = s.day; const F = `${d}|${lista}|${vida().citas.filter((c) => c.d === d).map((c) => c.n + c.e).join()}|${s.staff.map((w) => w.id + w.task).join()}|${Object.entries(vida().p).map(([, f]) => f!.mem.filter((r) => r.k === 'vio' && d - r.d < 2).length).join('')}`; if (F === firma) return; firma = F; planes = new Map(); rutas.clear();
  // primero, quién quiere ir a dónde; luego se reparten los huecos por orden de llegada, y las parejas juntas
  const T: { id: PersonId; i: number; de: number; a: number; en: Lugar; que: Que; con?: PersonId }[] = []; for (const id of conDia()) { const L = paradas(id); L.forEach((p, i) => T.push({ id, i, ...p, a: L[i + 1]?.de ?? 28 })); } T.sort((a, b) => a.de - b.de || (a.id < b.id ? -1 : 1)); const ocupa = new Map<string, { a: number; id: PersonId }>();
  for (const t of T) {
    const L = planes.get(t.id) ?? []; planes.set(t.id, L); const S = SITIOS[t.en]; if (t.en === 'casa' || !S) { L.push(casa(t.id, t.de)); continue; }
    if (S.vuelta) { const o = S.vuelta[0]; L.push({ de: t.de, en: t.en, que: 'paseo', x: o.x, z: o.z, yaw: 0, sienta: false, dentro: '', con: t.con, vuelta: S.vuelta, casa: false, nombre: S.nombre, lado: t.con ? (t.id < t.con ? -1 : 1) : 0 }); continue; }
    let k = S.h.findIndex((_, i) => (ocupa.get(t.en + i)?.a ?? 0) <= t.de + 0.2), sienta = !!S.sienta, h = S.h[k]; if (k < 0) { k = 9; const b = S.h[0], o = (suerte(t.id, d, t.i) - 0.5) * 2.2; h = { x: b.x + Math.sin(b.yaw) * 1.1 + Math.cos(b.yaw) * o, z: b.z + Math.cos(b.yaw) * 1.1 - Math.sin(b.yaw) * o, yaw: b.yaw + Math.PI }; sienta = false; } else ocupa.set(t.en + k, { a: t.a, id: t.id });
    L.push({ de: t.de, en: t.en, que: sienta ? (t.que === 'movil' ? 'movil' : 'sentado') : t.que === 'sentado' ? 'mira' : t.que, x: h.x, z: h.z, yaw: h.yaw, sienta, dentro: S.dentro ?? '', con: t.con, casa: false, nombre: S.nombre, lado: 0 });
  }
  const QUE: Que[] = ['espera', 'movil', 'mira', 'fuma']; const deHoras = (id: PersonId, L: Hora[]) => { const P = PERSONAS[id].plan; planes.set(id, [...L.map((h, i) => fijo(h[0], h[1], h[2], h[3], P[i]?.que && P[i].que !== 'charla' && P[i].que !== 'copa' && P[i].que !== 'sentado' ? P[i].que : QUE[i % 4])), casa(id, 26.3)]); };
  for (const id of ['remedios', 'nuri', 'gaspar', 'lumbreras', 'conde'] as PersonId[]) deHoras(id, contact(id).horario); deHoras('rafa', RAFA);
  for (const [id, p] of Object.entries(PUESTO) as [PersonId, NonNullable<(typeof PUESTO)[PersonId]>][]) { const q = PUNTOS[p.punto]; if (!q) continue; const L: Tramo[] = []; /* sale de casa con tiempo: a la hora de abrir ya está detrás del mostrador */ const u = umbral(id), antes = p.de > 8 ? Math.max(8.02, p.de - (Math.hypot(u.x - q[0], u.z - q[2]) * 1.5) / ritmo(id) / 60) : 8; if (antes > 8.1) L.push(casa(id, 8)); L.push(fijo(antes > 8.1 ? antes : 8, q[0], q[2], q[3], 'trabaja', 'puesto', '', p.tienda ?? '')); if (p.a < 28) L.push(casa(id, p.a)); planes.set(id, L); }
  for (const w of WORKERS) { const st = s.staff.find((q) => q.id === w.id); planes.set(w.id, !st || st.task === 'vender' ? [fijo(8, ...w.sitio, 'espera'), casa(w.id, 25)] : []); }
  // las citas contigo mandan sobre lo demás
  for (const c of vida().citas) if (c.d === d && c.e === 'pendiente') { const L = planes.get(c.who); if (!L?.length) continue; const a = 8 + Math.max(0, c.m - 75) / 60, b = 8 + (c.m + 112) / 60, antes = L.filter((t) => t.de < a), tras = [...L].reverse().find((t) => t.de <= b); planes.set(c.who, [...antes, fijo(a, c.x, c.z, 0, 'espera', 'cita', c.l), ...(tras ? [{ ...tras, de: b }] : []), ...L.filter((t) => t.de > b)]); }
}
export const plan = (id: PersonId) => { reparte(); return planes.get(id) ?? []; };
/** En qué rato del día está, aunque aún vaya de camino. */
export function toca(id: PersonId, hh = 8 + org.get().min / 60) { const L = plan(id); let i = -1; while (i + 1 < L.length && L[i + 1].de <= hh) i++; return { t: L[Math.max(0, i)] ?? null, i: Math.max(0, i) }; }

// ------------------------------------------------------------------ andando, aunque nadie mire
const rutas = new Map<string, { p: P2[]; l: number[]; L: number }>();
/** Metros por minuto de reloj: el paso de cada cual, al ritmo al que corre el día. */
const ritmo = (id: PersonId) => (1.42 * PERSONAS[id].porte[0]) / 0.9;
/** De un sitio a otro, saliendo y entrando por las puertas que haga falta. */
export function trayecto(a: P2 & { dentro?: string }, b: P2 & { dentro?: string }, traza: (a: P2, b: P2) => P2[] = camino): P2[] {
  const q = (k: string): P2 => ({ x: PUNTOS[k][0], z: PUNTOS[k][2] }); if (a.dentro && a.dentro === b.dentro) return traza(a, b); const sale = a.dentro && PUNTOS['puerta_' + a.dentro] ? [q('dentro_' + a.dentro), q('puerta_' + a.dentro)] : [], entra = b.dentro && PUNTOS['puerta_' + b.dentro] ? [q('puerta_' + b.dentro), q('dentro_' + b.dentro)] : []; const A = sale[1] ?? a, B = entra[0] ?? b;
  return [...(sale.length ? [...traza(a, sale[0]), sale[1]] : []), ...traza(A, B), ...(entra.length ? [entra[1], ...traza(entra[1], b)] : [])];
}
function mide(k: string, a: P2 & { dentro?: string }, b: P2 & { dentro?: string }) { let r = rutas.get(k); if (!r) { const p = [{ x: a.x, z: a.z }, ...trayecto(a, b)], l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1] + Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z)); if (rutas.size > 400) rutas.clear(); rutas.set(k, (r = { p, l, L: l[l.length - 1] })); } return r; }
const sobre = (r: { p: P2[]; l: number[]; L: number }, d: number) => { let i = 1; while (i < r.p.length - 1 && r.l[i] < d) i++; const a = r.p[i - 1], b = r.p[i] ?? a, n = (r.l[i] ?? 0) - r.l[i - 1] || 1, u = Math.max(0, Math.min(1, (d - r.l[i - 1]) / n)); return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, yaw: Math.atan2(b.x - a.x, b.z - a.z), i }; };
function cuenta(id: PersonId, m: number) {
  const L = plan(id); if (!L.length) return null; const { t, i } = toca(id, 8 + m / 60), v = ritmo(id), f = vida().p[id]?.pos, d = org.get().day; let llega = 0, t0 = 0, r = null as ReturnType<typeof mide> | null;
  // en orden: nadie sale hacia un sitio antes de llegar al anterior
  for (let k = 1; k <= i; k++) { const a = L[k - 1], b = L[k]; if (a.x === b.x && a.z === b.z) { t0 = llega = Math.max(llega, (b.de - 8) * 60); r = null; continue; } const sal = Math.max(llega, (b.de - 8) * 60), q = mide(`${id}:${k}`, a, b); t0 = sal; r = q; llega = sal + q.L / v; }
  if (f && f[2] === d && f[3] <= m && f[3] >= t0) { t0 = f[3]; r = Math.hypot(f[0] - t.x, f[1] - t.z) > 0.6 ? mide(`${id}:f${f[3]}:${i}:${Math.round(f[0])}`, { x: f[0], z: f[1] }, t) : null; llega = t0 + (r ? r.L / v : 0); } return { t, i, t0, r, v, llega };
}
/** Dónde está alguien en este minuto. Si se le vio por última vez en un sitio, sigue desde ahí. */
export function donde(id: PersonId, m = org.get().min): Donde | null {
  const c = cuenta(id, m); if (!c) return null; const { t, i, r } = c, and = (m - c.t0) * c.v; if (r && and < r.L) { const q = sobre(r, and); return { x: q.x, z: q.z, yaw: q.yaw, anda: true, t, i }; }
  if (t.vuelta) { // quien pasea con alguien le espera, y luego van al paso del más lento
    const o = t.con ? cuenta(t.con, m) : null, junto = !!o?.t.vuelta && o.t.en === t.en, ini = junto ? Math.max(c.llega, o!.llega) : c.llega, k = vueltas(t), p = sobre(k, (Math.max(0, m - ini) * (junto ? Math.min(c.v, o!.v) : c.v)) % k.L), l = t.lado * 0.42; return { x: p.x + Math.cos(p.yaw) * l, z: p.z - Math.sin(p.yaw) * l, yaw: p.yaw, anda: m > ini, t, i }; }
  return { x: t.x, z: t.z, yaw: t.yaw, anda: false, t, i };
}
const giros = new Map<string, { p: P2[]; l: number[]; L: number }>();
function vueltas(t: Tramo) { let r = giros.get(t.en); if (!r) { const p = t.vuelta!, l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1] + Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z)); giros.set(t.en, (r = { p, l, L: l[l.length - 1] })); } return r; }
/** Por dónde sigue un paseo desde un punto: las esquinas que quedan, empezando por la que toca. */
export function sigueVuelta(t: Tramo, s: P2): P2[] { const k = vueltas(t); let best = 1e9, bi = 1; for (let i = 1; i < k.p.length; i++) { const a = k.p[i - 1], b = k.p[i], dx = b.x - a.x, dz = b.z - a.z, u = Math.max(0, Math.min(1, ((s.x - a.x) * dx + (s.z - a.z) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(a.x + dx * u - s.x, a.z + dz * u - s.z); if (d < best - 0.01) { best = d; bi = i; } } return [...k.p.slice(bi), ...k.p.slice(1, bi)].map((q) => ({ ...q })); }
/** Lo que está haciendo, dicho en una línea. */
export function haciendo(id: PersonId) { const D = lista ? donde(id) : null, t = D?.t ?? toca(id).t; if (!t) return 'Trabajando contigo'; const h = 8 + org.get().min / 60; if (t.casa) return D?.anda ? 'Camino de casa' : h > 25 || h < 8.2 ? 'En casa, durmiendo' : 'En casa'; if (D?.anda && !t.vuelta) return `Va hacia ${t.nombre || 'su sitio'}`; const N = t.nombre; return { espera: N ? `En ${N}` : 'Por su zona', sentado: `En un banco de ${N}`, movil: `En ${N || 'su zona'}, con el móvil`, mira: `En ${N || 'su zona'}`, paseo: `Paseando por ${N}`, compra: `Comprando en ${N}`, trabaja: N ? `Trabajando en ${N}` : 'Trabajando', copa: `Tomando algo en ${N}`, casa: 'En casa', charla: `De charla en ${N}`, fuma: 'Tomando el aire', estira: `Estirando en ${N}` }[t.que].replace(/ de el /, ' del ').replace(/ en el /g, ' en el '); }
/** Coge el teléfono: ni dormido ni con las manos ocupadas. */
export const despierto = () => { const h = 8 + org.get().min / 60; return h < 26; };
