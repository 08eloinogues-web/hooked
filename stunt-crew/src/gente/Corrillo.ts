/** Dos o más personas hablando entre ellas: turnos, miradas que se van y vuelven, quien escucha asiente o se ríe, y un asunto de verdad. */
import { voces } from '../audio/Voces';
import type { PersonId } from '../org/catalog';
import { NAMES } from '../org/catalog';
import { org } from '../org/org';
import type { Actor, Gesture } from '../play/Cast';
import { lazo, PERSONAS, suerte, TEMAS } from './Persona';
import { acerca, animo, cuenta, deTercera, seLlevan, vida } from './Vida';
import { una, voz } from './Charla';

export interface Hablante { id: PersonId; a: Actor }
interface Frase { q: number; t: string; cara?: string; g?: Gesture | ''; r?: 'asiente' | 'niega' | 'rie' | '' }
const N = (id: PersonId) => NAMES[id].name.split(' ')[0], pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
/** De qué hablan: lo que has hecho, lo que se cuenta, lo que le pasa a cada cual, lo que comparten o lo que les separa. */
export function guion(a: PersonId, b: PersonId): { f: Frase[]; d: number; que: string } {
  const A = PERSONAS[a], B = PERSONAS[b], s = org.get(), L = seLlevan(a, b), v = (i: 0 | 1, t: string) => voz(i ? b : a, t.replace(/\[([^|\]]*)\|[^\]]*\]/g, '$1')); const u = (i: 0 | 1, O: string[]) => v(i, una(i ? b : a, O)); const e = Math.random();
  if (L < -5) return { que: 'roce', d: -2, f: [{ q: 0, t: u(0, [`Mira por dónde vas, ${N(b)}.`, `Otra vez tú.`]), cara: 'enfado', g: 'cross' }, { q: 1, t: u(1, ['La calle es de todos.', 'No empieces, que te conozco.']), cara: 'enfado', r: 'niega' }, { q: 0, t: u(0, [lazo(a, b)?.t ?? 'Tú y yo no tenemos nada que hablar.', 'Algún día hablaremos en serio.']), cara: 'serio', g: 'point' }] };
  const c = cuenta(a, b); if (c) { const t = deTercera(c.r.t); return { que: 'de ti', d: 2, f: [{ q: 0, t: u(0, [`¿Sabes lo de quien lleva la trastienda? ${c.r.k === 'oido' ? c.r.t : `Te lo cuento: ${c.r.t}`}.`, `Oye, lo del otro día: ${c.r.t}.`]), cara: c.bueno ? 'alegre' : 'serio', g: 'explica' }, { q: 1, t: u(1, c.bueno ? ['¿En serio? Mira, no me lo esperaba.', 'Pues eso dice algo bueno.'] : ['¿Qué me dices?', 'Ya me parecía a mí.']), cara: c.bueno ? 'alegre' : 'sorpresa', r: 'asiente' }, { q: 0, t: u(0, c.bueno ? ['Lo que es, es.', 'Por eso te lo digo.'] : ['Tú ve con cuidado.', 'Yo no he dicho nada, ¿eh?']), cara: 'serio' }] , ...(void t, {}) }; }
  const su = vida().su[0]; if (su && s.day - su.d < 2 && e < 0.4) return { que: 'suceso', d: 1, f: [{ q: 0, t: u(0, [`¿Te enteraste? ${su.t.charAt(0).toUpperCase() + su.t.slice(1)}.`, `Lo de ${s.day === su.d ? 'hoy' : 'ayer'} ha sido gordo: ${su.t}.`]), cara: 'sorpresa', g: 'explica' }, { q: 1, t: u(1, B.r.timido > 0.4 ? ['No me lo recuerdes, que no salgo de casa.'] : ['Lo oí desde el balcón.', 'Aquí siempre pasa algo y nunca ha visto nada nadie.']), cara: B.r.timido > 0.4 ? 'miedo' : 'serio', r: 'niega' }, { q: 0, t: u(0, ['Y mañana, como si nada.', 'Esto antes no era así. O sí.']), cara: 'duda', g: 'shrug' }] };
  const an = animo(a); if (an.k !== 'neutral' && e < 0.7) { const bien = ['contento', 'ilusionado'].includes(an.k), t = an.tuyo ? `No se me va de la cabeza ${an.c}` : an.c.charAt(0).toUpperCase() + an.c.slice(1); return { que: 'su día', d: 3, f: [{ q: 1, t: u(1, [`Tienes ${bien ? 'buena cara' : 'mala cara'}, ${N(a)}.`, `¿Y a ti qué te pasa hoy?`]), cara: '' }, { q: 0, t: v(0, t + '.'), cara: bien ? 'alegre' : an.k === 'enfadado' ? 'enfado' : 'duda', g: bien ? 'explica' : 'rasca' }, { q: 1, t: u(1, bien ? ['Ya era hora de que te tocara algo bueno.', 'Eso hay que celebrarlo.'] : B.r.amable > 0.6 ? ['Anda, que te invito a algo.', 'Eso pasa. Todo pasa.'] : ['Peor es lo mío.', 'Bienvenido al club.']), cara: bien ? 'alegre' : '', g: 'hail', r: bien ? 'rie' : 'asiente' }] }; }
  const comun = A.si.filter((t) => B.si.includes(t)); if (comun.length && e < 0.9) { const t = pick(comun); return { que: TEMAS[t], d: 2, f: [{ q: 0, t: v(0, A.dice[A.si.indexOf(t)] ?? A.dice[0] ?? 'Aquí seguimos.'), g: 'explica', cara: 'alegre' }, { q: 1, t: v(1, B.dice[B.si.indexOf(t)] ?? B.dice[0] ?? 'Y que lo digas.'), cara: 'alegre', r: 'rie', g: 'explica' }, { q: 0, t: u(0, ['Ahí te doy la razón.', 'Eso lo dices tú.', 'Te lo compro.']), cara: 'alegre' }] }; }
  const t = A.si[Math.floor(suerte(a, b, s.day, Math.floor(s.min / 90)) * A.si.length)], ter = A.lazos.find((l) => l.id !== b && PERSONAS[l.id]); if (ter && e > 0.75) return { que: N(ter.id), d: 1, f: [{ q: 1, t: v(1, `¿Has visto a ${N(ter.id)}?`) }, { q: 0, t: v(0, ter.t), g: 'explica' }, { q: 1, t: u(1, ['Ya, ya lo sé.', 'Dale recuerdos.', 'Eso me lo creo.']), cara: 'alegre', r: 'asiente' }] };
  const con = B.no === t; return { que: TEMAS[t], d: con ? 0 : 1, f: [{ q: 0, t: v(0, A.dice[A.si.indexOf(t)] ?? A.dice[0] ?? 'Aquí seguimos.'), g: 'explica' }, { q: 1, t: u(1, con ? [`Otra vez con ${TEMAS[t]}. Qué cruz.`, `Cambia de tema, ${N(a)}, por lo que más quieras.`] : ['Si tú lo dices.', 'Algo de razón tienes.', 'Eso es verdad.']), cara: con ? 'duda' : '', g: con ? 'facepalm' : '', r: con ? 'niega' : 'asiente' }, { q: 0, t: u(0, ['¿Y tú qué tal?', 'Bueno, y a ti cómo te va.']) }, { q: 1, t: u(1, ['Ahí andamos.', 'Como siempre, pero con más facturas.', 'Mejor no preguntes.']), g: 'shrug' }] };
}

export class Corrillo {
  private f: Frase[] = []; private i = -1; private t = 0.6; private mira = 0; private d = 0; que = ''; fin = false; dichas = 0; private ronda = 0;
  constructor(public L: Hablante[], private opt: { /** andan mientras hablan */ anda?: boolean; rondas?: number; dice: (h: Hablante, t: string, sec: number) => void; alFin?: () => void }) { this.sigue(); }
  tiene(id: PersonId) { return this.L.some((h) => h.id === id); }
  private sigue() { if (this.ronda++ >= (this.opt.rondas ?? 2)) { this.acaba(); return; } const n = this.L.length, i = (this.ronda - 1) % n, j = (i + 1) % n; if (i || j !== 1) this.L = [this.L[i], this.L[j], ...this.L.filter((_, k) => k !== i && k !== j)]; const g = guion(this.L[0].id, this.L[1].id); this.f = g.f; this.d = g.d; this.que = g.que; this.i = -1; this.t = 0.7 + Math.random(); }
  acaba() { if (this.fin) return; this.fin = true; for (const { a } of this.L) { a.ojos = null; if (!a.golpe.activo) a.cara.animo = ''; } this.opt.alFin?.(); }
  tick(dt: number) {
    if (this.fin) return; const L = this.L; if (L.some((h) => !h.a.visible || h.a.golpe.activo)) return this.acaba(); for (let i = 1; i < L.length; i++) if (Math.hypot(L[0].a.s.x - L[i].a.s.x, L[0].a.s.z - L[i].a.s.z) > 4.2) return this.acaba();
    if (!this.opt.anda) for (const h of L) { let x = 0, z = 0; for (const o of L) if (o !== h) { x += o.a.s.x; z += o.a.s.z; } if (!h.a.busy) h.a.watch({ x: x / (L.length - 1), z: z / (L.length - 1) }); }
    const F = this.f[this.i], yo = F ? L[F.q].a : null;
    // la mirada va y viene: quien habla busca los ojos del otro al acabar la frase; quien escucha casi no los aparta
    if ((this.mira -= dt) <= 0) { this.mira = 0.7 + Math.random() * 1.5; L.forEach((h, k) => { const o = yo && h.a !== yo ? yo : L[(k + 1 + Math.floor(Math.random() * (L.length - 1))) % L.length].a, fuera = Math.random() < (h.a === yo ? 0.34 : 0.14) + PERSONAS[h.id].r.timido * 0.25; const s = h.a.s, y = Math.atan2(o.s.x - s.x, o.s.z - s.z) + (Math.random() < 0.5 ? 0.6 : -0.6); h.a.ojos = fuera ? { x: s.x + Math.sin(y) * 3, z: s.z + Math.cos(y) * 3 } : o.s; }); }
    if ((this.t -= dt) > 0) return; this.i++; const q = this.f[this.i]; if (!q) { acerca(L[0].id, L[1].id, this.d); this.sigue(); return; }
    const h = L[q.q], sec = voces.dura(h.id, q.t, Math.min(4.6, (0.7 + q.t.length * 0.05) / PERSONAS[h.id].voz[1])); h.a.cara.animo = (q.cara ?? '') as never; h.a.speak(sec, q.t); if (q.g && !this.opt.anda && (!h.a.s.sentado || ['explica', 'shrug', 'rasca', 'pecho', 'hail', 'cross', 'facepalm'].includes(q.g))) h.a.gesture(q.g, Math.min(1.6, sec * 0.7)); this.dichas++; this.opt.dice(h, q.t, sec); const R = q.r; for (const o of L) if (o !== h) { o.a.ojos = h.a.s; if (Math.random() < 0.75) setTimeout(() => { if (!this.fin) o.a.cabezada(R === 'rie' ? 'rie' : R === 'niega' ? 'niega' : 'asiente'); }, sec * 620); } if (R && R !== 'asiente') h.a.cabezada(R); this.t = sec + 0.25 + Math.random() * 0.7;
  }
}
