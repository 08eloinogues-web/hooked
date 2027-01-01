/** La relación de cada persona con quien juega: confianza, cercanía, lo que queda por perdonar, el ánimo y lo que recuerda.
 *  La confianza de negocio es la misma que ya usaba la economía (`rel.v`); aquí se le añade todo lo demás. */
import type { PersonId } from '../org/catalog';
import { NAMES, PRODUCTS } from '../org/catalog';
import { DIA, escucha, org, querer, rel, tell, type Pasa } from '../org/org';
import { anade, Cita, FICHA, Ficha, Humor, Que, Recuerdo } from './Memoria';
import { lazo, par, PERSONAS, rasgo, suerte, VECINOS } from './Persona';

const lim = (v: number, a = 0, b = 100) => Math.max(a, Math.min(b, v));
export const vida = () => org.get().vida;
export const ficha = (id: PersonId): Ficha => vida().p[id] ?? FICHA();
export const pon = (id: PersonId, d: Partial<Ficha>) => { const v = vida(); org.set({ vida: { ...v, p: { ...v.p, [id]: { ...ficha(id), ...d } } } }); };
export const ponVida = (d: Partial<ReturnType<typeof vida>>) => org.set({ vida: { ...vida(), ...d } });
const ahora = () => { const s = org.get(); return { d: s.day, m: Math.floor(s.min) }; };
/** Minutos de juego desde el primer día. */
export const reloj = (d = org.get().day, m = org.get().min) => d * DIA + m;

// ------------------------------------------------------------------ recuerdos
export function recuerda(id: PersonId, k: Que, t: string, i: number, o: Partial<Recuerdo> = {}) { pon(id, { mem: anade(ficha(id).mem, { k, t, i, ...ahora(), ...o }) }); }
export const busca = (id: PersonId, k: Que | Que[], q?: string) => ficha(id).mem.find((r) => (Array.isArray(k) ? k.includes(r.k) : r.k === k) && (q === undefined || r.q === q));
/** Lo que más pesa de lo que recuerda, con lo reciente por delante. */
export const importante = (id: PersonId, min = 5) => [...ficha(id).mem].filter((r) => r.i >= min && r.k !== 'charla' && r.k !== 'visto').sort((a, b) => b.i - b.d * -0.6 - (a.i - a.d * -0.6))[0] ?? null;

// ------------------------------------------------------------------ relación
export type Etapa = 'desconocido' | 'vista' | 'conocido' | 'cercano' | 'intimo' | 'distante' | 'enfrentado';
export const ETAPAS: Record<Etapa, { name: string; text: string }> = { desconocido: { name: 'No os conocéis', text: 'No sabe quién eres.' }, vista: { name: 'De vista', text: 'Le suena tu cara. Responde lo justo.' }, conocido: { name: 'Conocidos', text: 'Se para a hablar contigo y se acuerda de lo que le cuentas.' }, cercano: { name: 'Hay confianza', text: 'Te cuenta cosas suyas, te escribe y te presenta a gente.' }, intimo: { name: 'De los suyos', text: 'Cuenta contigo, y tú con él.' }, distante: { name: 'Distante', text: 'Algo se ha torcido. Habla poco y no propone nada.' }, enfrentado: { name: 'Enfrentados', text: 'No quiere verte. Habría que arreglarlo.' } };
export function etapa(id: PersonId): Etapa { const f = ficha(id), v = rel(id).v; if (f.ten >= 52) return 'enfrentado'; if (f.ten >= 24) return 'distante'; if (f.cer < 5 && !f.n) return 'desconocido'; if (f.cer < 18) return 'vista'; if (f.cer < 44) return 'conocido'; return f.cer < 74 || v < 62 ? 'cercano' : 'intimo'; }
/** Trata de tú o de usted: los formales lo sueltan cuando hay confianza. */
export const usted = (id: PersonId) => PERSONAS[id].usted && !['cercano', 'intimo'].includes(etapa(id));
/** La relación se mueve, y a cada carácter de una manera: quien desconfía se abre más despacio, quien tiene genio se enfada más. */
export function mueve(id: PersonId, d: { conf?: number; cer?: number; ten?: number }, que?: string) {
  const f = ficha(id), r = PERSONAS[id].r; const c = d.conf ? d.conf * (d.conf > 0 ? 1.25 - r.desconfiado * 0.6 : 0.75 + r.temperamento * 0.5) : 0, k = d.cer ? d.cer * (d.cer > 0 ? 0.65 + r.sociable * 0.5 + r.curioso * 0.15 : 1) : 0, t = d.ten ? d.ten * (d.ten > 0 ? 0.7 + r.temperamento * 0.6 : 0.7 + r.amable * 0.6) : 0;
  // la confianza no se hace en una tarde: cada rato del mismo día suma menos que el anterior
  const hoy = org.get().day, g = f.hoy && f.hoy[0] === hoy ? f.hoy[1] : 0, kk = k > 0 ? k / (1 + g / 7) : k;
  pon(id, { cer: lim(f.cer + kk), ten: lim(f.ten + t), ...(k > 0 ? { hoy: [hoy, g + kk] as [number, number] } : {}) }); if (c) querer(id, Math.round(c * 10) / 10, que); else if (que) querer(id, 0, que);
}

// ------------------------------------------------------------------ ánimo
/** Lo que le ha pasado hoy a cada cual sin que tú tengas nada que ver. */
const DIARIO: [Humor, string, (id: PersonId) => number][] = [
  ['cansado', 'he dormido fatal', () => 1], ['cansado', 'llevo despiert@ desde las cinco', () => 1], ['contento', 'me han devuelto un dinero que daba por perdido', () => 0.8], ['contento', 'he encontrado una foto que creía perdida', () => 0.8], ['triste', 'hoy es mal día. Un aniversario de los que no se celebran', (id) => 0.4 + rasgo(id, 'serio')], ['preocupado', 'me ha llegado una carta del banco', () => 0.9], ['preocupado', 'me suben el alquiler', () => 0.8], ['enfadado', 'me han rayado la puerta otra vez', (id) => rasgo(id, 'temperamento') * 1.6], ['enfadado', 'llevo una hora al teléfono con la compañía de la luz', (id) => rasgo(id, 'temperamento') * 1.6], ['ilusionado', 'me han llamado para algo bueno. No te digo más, que se gafa', (id) => rasgo(id, 'impulsivo') + 0.3], ['ilusionado', 'viene a verme alguien a quien hace años que no veo', () => 0.7], ['contento', 'ha ganado el equipo', (id) => (PERSONAS[id].si.includes('futbol') ? 2 : 0)], ['enfadado', 'ha perdido el equipo. En casa. Con diez', (id) => (PERSONAS[id].si.includes('futbol') ? 1.6 : 0)], ['contento', 'me ha salido bien un guiso', (id) => (PERSONAS[id].si.includes('cocina') ? 1.5 : 0.1)], ['triste', 'se me ha muerto una planta. Ya, ya sé', (id) => (PERSONAS[id].si.includes('plantas') ? 1.4 : 0)], ['neutral', 'un día de los que no se recuerdan', () => 3.2], ['neutral', 'lo de siempre, a la hora de siempre', () => 3]];
export interface Estado { k: Humor; i: number; c: string; /** lo has causado tú */ tuyo: boolean }
/** Cómo está ahora: lo último que le removió, si aún dura, o el día que lleva. */
export function animo(id: PersonId): Estado {
  const f = ficha(id), s = org.get(); if (f.h) { const pasa = reloj() - reloj(f.h.d, f.h.m), dura = 260 + rasgo(id, 'temperamento') * 420, i = f.h.i * (1 - pasa / dura); if (i > 0.15) return { k: f.h.k, i, c: f.h.c, tuyo: true }; }
  const w = DIARIO.map((d) => Math.max(0, d[2](id))), tot = w.reduce((a, b) => a + b, 0); let u = suerte(id, s.day, 'dia') * tot, j = 0; while (j < w.length - 1 && (u -= w[j]) > 0) j++; return { k: DIARIO[j][0], i: 0.35 + suerte(id, s.day, 'cuanto') * 0.4, c: DIARIO[j][1].replace('@', PERSONAS[id].mujer ? 'a' : 'o'), tuyo: false };
}
export const conmueve = (id: PersonId, k: Humor, i: number, c: string) => pon(id, { h: { k, i: lim(i, 0, 1), c, ...ahora() } });
/** La cara que pone ese ánimo. */
export const CARA: Record<Humor, string> = { neutral: '', contento: 'alegre', triste: 'duda', enfadado: 'enfado', preocupado: 'duda', cansado: 'serio', ilusionado: 'alegre', asustado: 'miedo' };
export const HUMOR: Record<Humor, string> = { neutral: 'Tranquilo día', contento: 'De buen humor', triste: 'Con mal día', enfadado: 'De mal humor', preocupado: 'Con algo en la cabeza', cansado: 'Sin dormir', ilusionado: 'Con buenas noticias', asustado: 'Con miedo' };

// ------------------------------------------------------------------ entre ellos
/** Cómo se llevan dos personas, de -100 a 100: lo que ya venía de antes y lo que ha pasado después. */
export function seLlevan(a: PersonId, b: PersonId) { const l = lazo(a, b), base = !l ? 6 : { pareja: 88, familia: 72, amistad: 64, trabajo: 34, vecindad: 30, roce: -34 }[l.v]; return Math.max(-100, Math.min(100, base + (vida().lz[par(a, b)] ?? 0))); }
export const acerca = (a: PersonId, b: PersonId, d: number) => { const k = par(a, b), L = vida().lz; ponVida({ lz: { ...L, [k]: Math.max(-90, Math.min(60, (L[k] ?? 0) + d)) } }); };
/** Lo que una persona le cuenta a otra de ti. Llega con menos fuerza de la que tenía, y según se lleven. */
export function cuenta(de: PersonId, a: PersonId) {
  const r = ficha(de).mem.filter((q) => q.i >= 5 && ['golpe', 'susto', 'vio', 'discusion', 'planton', 'rota', 'fallo', 'regalo', 'cumplida', 'paces', 'oido'].includes(q.k)).find((q) => !busca(a, 'oido', `${de}:${q.k}:${q.d}`) && !(q.q ?? '').startsWith(a + ':')); if (!r || seLlevan(de, a) < 10) return null;
  const bueno = ['regalo', 'cumplida', 'paces'].includes(r.k), i = Math.max(3, r.i - 2); recuerda(a, 'oido', `${NAMES[de].name.split(' ')[0]} me contó que ${deTercera(r.t)}`, i, { q: `${de}:${r.k}:${r.d}` }); querer(a, (bueno ? 1.5 : -2) * (i / 6)); return { r, bueno };
}
/** «me trajiste un café» pasa a «le trajiste un café». */
export const deTercera = (t: string) => t.replace(/^me /, 'le ').replace(/^no me /, 'no le ').replace(/ me /g, ' le ').replace(/ conmigo/g, ' con esa persona');

// ------------------------------------------------------------------ el pueblo se entera
/** Algo que todo el mundo puede comentar. */
export const sonado = (k: string, t: string) => { const v = vida(); if (v.su[0]?.k === k && v.su[0].d === org.get().day && ahora().m - v.su[0].m < 90) return; ponVida({ su: [{ k, t, ...ahora() }, ...v.su].slice(0, 8) }); };
/** Quien estaba delante cuando pasó lo recuerda, y le cambia la cara. */
export function presencia(ids: PersonId[], k: 'tiro' | 'golpe' | 'persecucion', l: string) {
  const T = { tiro: 'sacaste una pistola y disparaste', golpe: 'tiraste a alguien al suelo', persecucion: 'corrías delante de la policía' }[k]; for (const id of ids) { const ya = busca(id, 'vio', k); if (ya && ya.d === org.get().day) continue; recuerda(id, 'vio', T, k === 'tiro' ? 8 : 6, { q: k, l }); conmueve(id, k === 'persecucion' ? 'preocupado' : 'asustado', k === 'tiro' ? 1 : 0.7, `lo de ${l.toLowerCase().startsWith('el ') || l.toLowerCase().startsWith('la ') ? l : 'la calle'}. Todavía me tiemblan las manos`); mueve(id, { conf: k === 'tiro' ? -7 : -4, ten: k === 'tiro' ? 7 : 4 }); }
}

// ------------------------------------------------------------------ citas
export const citaDe = (id: PersonId) => vida().citas.find((c) => c.who === id && c.e === 'pendiente') ?? null;
export const citasHoy = () => vida().citas.filter((c) => c.e === 'pendiente' && c.d === org.get().day);
export function queda(who: PersonId, d: number, m: number, l: string, x: number, z: number, t: string) { const v = vida(), c: Cita = { n: Math.max(0, ...v.citas.map((q) => q.n)) + 1, who, d, m, l, x, z, t, e: 'pendiente' }; ponVida({ citas: [...v.citas.filter((q) => !(q.who === who && q.e === 'pendiente')), c].slice(-12) }); recuerda(who, 'cita', `quedamos en ${l}`, 5, { q: String(c.n), l }); return c; }
export function cumpleCita(c: Cita) { ponVida({ citas: vida().citas.map((q) => (q.n === c.n ? { ...q, e: 'hecha' } : q)) }); recuerda(c.who, 'cumplida', `viniste a ${c.l} cuando quedamos`, 6, { q: 'cita' }); mueve(c.who, { conf: 5, cer: 8, ten: -8 }, 'Acudiste a la cita'); conmueve(c.who, 'contento', 0.8, 'que has venido'); }
function falla(c: Cita) { const r = PERSONAS[c.who].r; ponVida({ citas: vida().citas.map((q) => (q.n === c.n ? { ...q, e: 'fallida' } : q)) }); recuerda(c.who, 'planton', `me dejaste esperando en ${c.l}`, 7, { l: c.l }); mueve(c.who, { conf: -6, ten: 16 }, 'Le diste plantón'); conmueve(c.who, r.temperamento > 0.5 ? 'enfadado' : 'triste', 0.8, 'el plantón que me diste'); tell(c.who, r.temperamento > 0.6 ? `He esperado en ${c.l} como un pasmarote. No vuelvas a hacérmelo.` : r.amable > 0.6 ? `Te esperé un buen rato en ${c.l}. ¿Estás bien?` : `No viniste. Lo apunto.`); }
/** Las citas que se han pasado y las promesas que no se cumplieron. Devuelve si ha llegado algún reproche. */
export function vence() {
  const s = org.get(); let algo = false; for (const c of vida().citas) if (c.e === 'pendiente' && (c.d < s.day || (c.d === s.day && s.min > c.m + 110))) { falla(c); algo = true; }
  for (const [id, f] of Object.entries(vida().p) as [PersonId, Ficha][]) { const p = f.mem.find((r) => r.k === 'promesa'); if (!p || s.day - p.d < 3) continue; pon(id, { mem: ficha(id).mem.filter((r) => r !== p) }); recuerda(id, 'rota', `no me trajiste ${p.t.replace(/^me prometiste traer /, '')}`, 6, { q: p.q }); mueve(id, { conf: -4, ten: 9 }, 'No cumpliste lo prometido'); tell(id, rasgo(id, 'amable') > 0.6 ? 'No te preocupes por lo que te pedí. Ya me he apañado.' : 'Me dijiste que sí y era que no. Anotado.'); algo = true; } return algo;
}
/** Cada mañana: lo que no se cuida se enfría, y los enfados se van pasando. */
function amanece(day: number) { const v = vida(), P = { ...v.p }; for (const [id, f] of Object.entries(P) as [PersonId, Ficha][]) { const r = PERSONAS[id].r, sin = day - f.ult; P[id] = { ...f, ten: Math.max(0, f.ten - (2 + r.amable * 4 - r.temperamento * 1.5)), cer: sin > 4 && f.cer > 12 ? Math.max(12, f.cer - (1.8 - r.leal * 1.2)) : f.cer }; } ponVida({ p: P, su: v.su.filter((q) => day - q.d < 4) }); }

// ------------------------------------------------------------------ lo que llega del negocio
const G = (p?: string) => (p ? PRODUCTS[p as keyof typeof PRODUCTS]?.name ?? 'género' : 'género');
export function enchufa() {
  escucha((e: Pasa) => {
    if (e.t === 'dia') { amanece(e.day); for (const f of alba.f) f(e.day); return; } const id = e.id; if (!PERSONAS[id]) return;
    if (e.t === 'conoce') { pon(id, { tel: true, s: true, pri: ficha(id).pri || org.get().day, ult: org.get().day }); recuerda(id, 'presento', 'me diste tu número', 4); mueve(id, { cer: 12 }); }
    else if (e.t === 'entrega') { recuerda(id, e.bien ? 'entrega' : 'fallo', e.bien ? `me trajiste ${e.n} de ${G(e.p)} y salió bien` : e.tarde ? `me llegó tarde lo de ${G(e.p)}` : `lo de ${G(e.p)} vino flojo`, e.bien ? 4 : 7, { q: e.p }); mueve(id, e.bien ? { cer: 7, ten: -6 } : { ten: 12 }); conmueve(id, e.bien ? 'contento' : 'enfadado', e.bien ? 0.6 : 0.7, e.bien ? 'lo bien que salió lo último' : 'lo del último pedido'); }
    else if (e.t === 'trato') recuerda(id, 'trato', `cerramos ${e.n} de ${G(e.p)}`, 3, { q: e.p }); else if (e.t === 'venta') { recuerda(id, 'trato', `me vendiste ${e.n} de ${G(e.p)} en mano`, 4, { q: e.p }); mueve(id, { cer: 5 }); }
    else if (e.t === 'rechazo') recuerda(id, 'rechazo', 'me dijiste que no a una propuesta', 4); else if (e.t === 'pierde') { recuerda(id, 'fallo', 'me dejaste sin el pedido', 8); mueve(id, { ten: 22 }); conmueve(id, 'enfadado', 0.9, 'el pedido que no llegó'); }
    else if (e.t === 'enfado') { recuerda(id, 'discusion', 'nos levantamos de la mesa sin trato', 6); mueve(id, { ten: 13 }); conmueve(id, 'enfadado', 0.8, 'la última negociación'); } else if (e.t === 'regalo') { recuerda(id, 'regalo', 'me regalaste una botella', 6, { q: 'bombones' }); mueve(id, { cer: 8, ten: -14 }); conmueve(id, 'contento', 0.8, 'tu botella'); }
    else if (e.t === 'contrata') { pon(id, { tel: true, s: true }); recuerda(id, 'trato', 'me diste trabajo', 7); mueve(id, { cer: 20, conf: 6 }); } else if (e.t === 'despide') { recuerda(id, 'discusion', 'me echaste', 8); mueve(id, { ten: 30, conf: -12 }, 'Le despediste'); }
  });
}
/** Lo que hay que repasar cada mañana y vive en otra parte. */ export const alba: { f: ((d: number) => void)[] } = { f: [] };
/** Os habéis visto las caras. */
export function veros(id: PersonId, l: string) { const f = ficha(id), s = org.get(); pon(id, { ult: s.day, pri: f.pri || s.day, n: f.n + 1 }); recuerda(id, 'visto', `nos vimos en ${l}`, 2, { l }); }
/** La gente del pueblo que ya te conoce lo bastante como para tener tu número. */
export const agenda = (s = org.get()) => VECINOS.filter((id) => s.vida.p[id]?.tel);
