/** Vender en la calle, cara a cara: se ofrece, se prueba, se pone precio, se regatea y se cierra con las manos. Las cuentas son de Comercio; los cuerpos, de Trueque. */
import { voces } from '../audio/Voces';
import * as THREE from 'three/webgpu';
import { ui, type Trato } from '../game/state';
import { BARRIOS, barrioDe, NAMES, PRODUCTS, QUALITY, type PersonId, type ProductId, type Quality } from '../org/catalog';
import { addRep, euro, heat, org, pide, saca, tell } from '../org/org';
import { aceptaMuestra, bolsilloHoy, cierra, corriente, cuantas, cuentaDe, daContacto, encarga, esCliente, estadoDe, gustos, habla, haProbado, interesT, mesa, Mesa, perfil, propone, prueba, recibe, recomendaria, recomienda, rompe, valoraT } from '../gente/Comercio';
import { disponible, piensa } from '../gente/Cerebro';
import { PERSONAS, VECINOS } from '../gente/Persona';
import { citaDe, conmueve, cumpleCita, ficha, mueve, pon, recuerda, veros } from '../gente/Vida';
import type { Actor, Gesture } from './Cast';
import { puñado } from './Dinero';
import type { Flow, Op } from './Flow';
import { Trueque } from './Trueque';

interface Genero { p: ProductId; q: Quality; n: number }
type Extra = { cara?: string; g?: Gesture | ''; cab?: 'asiente' | 'niega' | 'rie'; fase?: Trato['fase']; p?: Genero | null };
const pick = <T,>(L: readonly T[]) => L[Math.floor(Math.random() * L.length)];
export class Venta {
  id: PersonId | null = null; private a: Actor | null = null; private M: Mesa | null = null; private pr = 0; private g: Genero | null = null; private insistio = false; private pregunto = false; manos: Trueque; private dicho: [boolean, string][] = []; private corta_: AbortController | null = null; private cambia = false; private vueltas = 0;
  private muda = false;
  constructor(private f: Flow) { this.manos = new Trueque(f); }
  get on() { return !!this.id && !!ui.get().dialogo?.trato; }
  private get mundo() { return this.f.mundo!; }
  private get s() { return this.f.g.player.s; }
  /** Lo que llevas encima para vender, junto por clase y calidad. */
  private get genero(): Genero[] { const o = new Map<string, Genero>(); for (const b of org.get().bolsa) if (b.id === 'producto' && b.p) { const k = b.p + (b.q ?? 0), g = o.get(k); if (g) g.n += b.n; else o.set(k, { p: b.p, q: (b.q ?? 0) as Quality, n: b.n }); } return [...o.values()]; }
  private base = (g: Genero) => corriente(g.p, g.q, this.s.x, this.s.z);
  get quien() { const id = this.id!; return ficha(id).s ? NAMES[id].name : PERSONAS[id].mujer ? 'Desconocida' : 'Desconocido'; }

  // ------------------------------------------------------------------ el panel
  /** Lo que dice, con su cara y su gesto, y lo que se le puede contestar. */
  private di(t: string, ops: Op[], e: Extra = {}) {
    if (this.muda) return; const id = this.id!, a = this.a, c = cuentaDe(id), g = e.p === undefined ? this.g : e.p, v = g ? haProbado(id, g.p) : c.pro[0], M = this.M, v_ = this.mundo.vec.vivos.get(id); if (v_) v_.hasta = this.mundo.reloj_ + 30; if (a) { a.cara.animo = (e.cara ?? a.cara.animo) as never; a.ojos = this.s; } this.dicho.push([false, t]); this.dicho = this.dicho.slice(-8); this.cambia = true;
    this.mundo.dice(this.quien, ficha(id).s ? PERSONAS[id].oficio : BARRIOS[barrioDe(this.s.x, this.s.z)].name, t, ops, a, id); this.cambia = false; const d = ui.get().dialogo; if (!d) return; const fase = e.fase ?? 'habla';
    ui.set({ dialogo: { ...d, libre: fase !== 'manos' && fase !== 'fin', id_: id, trato: { fase, interes: c.int, interesT: c.pro.length || c.ops.length || c.ref ? interesT(c.int) : c.hoy[2] ? 'Reticente' : 'Aún por ver', estado: estadoDe(id), val: v ? { v: v.v, t: valoraT(v.v), de: PRODUCTS[v.p].name } : null, prod: g && fase !== 'habla' ? { p: g.p, q: g.q, name: PRODUCTS[g.p].name, cal: QUALITY[g.q].name, hay: g.n } : null, n: M?.n ?? 1, max: M ? Math.max(1, Math.min(g?.n ?? 1, cuantas(id, M.base))) : 1, pr: this.pr, base: M?.base ?? 0, contra: M?.contra ?? 0, final: !!M?.final } } });
    if (a) { if (e.g) a.gesture(e.g, 1.7, [this.s.x, this.s.y + 1.25, this.s.z]); if (e.cab) a.cabezada(e.cab, 1); }
  }
  private yo(t: string) { this.dicho.push([true, t]); this.f.conversa.boca(t); }
  empieza(id: PersonId) {
    voces.acerca(id, true);
    const v = this.mundo.vec.vivos.get(id), a = v?.a ?? null, s = this.s; if (!v || !a) return; this.id = id; this.a = a; this.M = null; this.g = null; this.insistio = this.pregunto = false; this.vueltas = 0; this.dicho = []; veros(id, BARRIOS[barrioDe(s.x, s.z)].name); this.mundo.vec.enCorro(id)?.acaba(); a.para(); v.viene = 0; a.postura = '';
    // se acerca hasta donde llegan las manos
    const d = Math.hypot(a.s.x - s.x, a.s.z - s.z); if (d > 1.3 && !a.s.sentado) a.go(a.s.x + ((s.x - a.s.x) * (d - 1.12)) / d, a.s.z + ((s.z - a.s.z) * (d - 1.12)) / d);
    const R = recibe(id), r = PERSONAS[id].r; this.menu(R.t, { cara: R.cara, g: R.k === 'molesto' ? 'cross' : R.k === 'fiel' || R.k === 'compro' || R.k === 'ref' ? 'hail' : r.desconfiado > 0.6 ? 'cross' : r.impulsivo > 0.6 ? 'explica' : '', cab: R.k === 'molesto' || R.k === 'ajeno' ? 'niega' : 'asiente' });
  }
  /** Lo que se puede tratar ahora mismo con esta persona. */
  private menu(t: string, e: Extra = {}) {
    const id = this.id!, c = cuentaDe(id), G = this.genero, f = ficha(id), cli = esCliente(id), e_ = estadoDe(id), ops: Op[] = []; this.M = null; this.g = null; this.insistio = false; const pd = c.pide?.ok ? c.pide : null, lo = pd && G.filter((g) => g.p === pd.p).sort((x, y) => y.q - x.q)[0];
    if (pd) ops.push({ text: `Darle lo acordado: ${pd.n} de ${PRODUCTS[pd.p].name}`, img: pd.p, precio: '+' + euro(pd.n * pd.pr), main: true, off: !lo || lo.n < pd.n, note: !lo || lo.n < pd.n ? 'No llevas bastante encima' : '', f: () => { this.g = lo!; this.M = mesa(id, pd.p, lo!.q, pd.n, this.base(lo!)); this.pr = pd.pr; this.yo('Aquí lo tienes, como quedamos.'); this.trato(pd.pr, habla(id, 'acepta')); } });
    const grande = !VECINOS.includes(id); if (e_ === 'molesto' && !f.mem.some((m) => m.k === 'paces' && m.d === org.get().day)) ops.push({ text: 'Reconocer el error', note: 'Puede que te dé otra oportunidad', main: !pd, f: () => this.disculpa() });
    { const B = this.mundo.bandas, L = [...B.opsFaena(id), ...B.opsCliente(id)]; ops.unshift(...L); if (L.length) for (const o of ops.slice(L.length)) o.main = false; }
    ops.push({ text: 'Ofrecer una muestra', note: G.length ? 'Gratis, para que lo vea' : 'No llevas género encima', off: !G.length, main: !pd && !c.ops.length && e_ !== 'molesto', f: () => this.muestra() });
    if (cli && (c.pro.length || c.ops.length)) ops.push({ text: 'Venderle', note: G.length ? '' : 'No llevas género encima', off: !G.length, main: !pd && !!c.ops.length, f: () => this.vender() });
    if (!this.pregunto && !f.mem.some((m) => m.k === 'info' && m.q === 'busca')) ops.push({ text: '¿Qué te interesa?', f: () => this.busca() });
    if (cli && !grande && !f.tel && c.pro.length) ops.push({ text: 'Intercambiar contacto', f: () => this.contacto() }); if (f.tel && recomendaria(id) && !grande) ops.push({ text: '¿Conoces a alguien más?', note: 'Puede hablar de ti', f: () => this.otro() });
    if (grande && e_ !== 'molesto') ops.push({ text: 'Hablar de pedidos', f: () => { this.f.cierra(true); this.mundo.habla(id); } }); ops.push({ text: 'Despedirte', f: () => this.acaba() }); this.di(t, ops, e);
  }
  private volver = (t = 'Volver'): Op => ({ text: t, f: () => this.menu(pick(['Tú dirás.', '¿Entonces?', 'Te escucho.'])) });
  private busca() { const id = this.id!, L = gustos(id); this.pregunto = true; this.yo('¿Qué te interesa?'); if (!esCliente(id)) return this.menu(habla(id, 'nobusca'), { cab: 'niega', cara: 'serio' }); if (perfil(id).e === 'desconfiado' && !cuentaDe(id).pro.length && !cuentaDe(id).ref) return this.menu('Primero enséñame tú lo que tienes. Luego hablamos de lo que busco.', { g: 'cross', cara: 'serio' }); recuerda(id, 'info', `te dije que me gusta ${PRODUCTS[L[0]].name}`, 5, { q: 'busca' }); this.menu(habla(id, 'busca', { G: L.slice(0, 2).map((p) => PRODUCTS[p].name).join(' o ') }), { g: 'explica', cara: 'alegre' }); }

  // ------------------------------------------------------------------ la muestra
  private muestra() { const id = this.id!; this.di(pick(['¿Qué es?', 'A ver qué traes.', 'Enséñame.']), [...this.genero.slice(0, 7).map((g): Op => { const y = haProbado(id, g.p); return { text: PRODUCTS[g.p].name, img: g.p, note: y ? `Ya lo conoce: ${valoraT(y.v).toLowerCase()}` : `${QUALITY[g.q].name}. Llevas ${g.n}`, f: () => this.ofrece(g) }; }), this.volver()], { fase: 'elige', cara: '' }); }
  private ofrece(g: Genero, insiste = false) {
    const id = this.id!, a = this.a!, R = aceptaMuestra(id, g.p, insiste), P = PRODUCTS[g.p]; this.g = g; this.yo(insiste ? 'Míralo un momento. No te compromete a nada.' : pick([`Esto es ${P.name}. Invita la casa.`, `${P.name}. Pruébalo sin compromiso.`]));
    this.di(R.ok ? habla(id, 'coge') : habla(id, R.por === 'si' ? 'nointeresa' : R.por), [], { fase: 'manos', cara: R.ok ? (PERSONAS[id].r.desconfiado > 0.65 ? 'duda' : 'sorpresa') : R.por === 'molesto' ? 'enfado' : 'serio' });
    const pieza = this.f.g.studio.make(P.units[g.q]); this.manos.da(a, pieza, { coge: R.ok, mira: R.ok ? 2.2 + PERSONAS[id].r.paciente * 1.3 + (perfil(id).e === 'exigente' ? 0.8 : 0) : 0, ofrece: () => { if (!R.ok) { a.gesture('rechaza', 1.5); a.cabezada('niega', 1.1); } }, alCoger: () => { this.sacaUno(g, 1); pon(id, { s: true }); heat(0.5 * BARRIOS[barrioDe(this.s.x, this.s.z)].ojos); }, alMirar: () => { a.cara.animo = 'duda' as never; }, fin: () => (R.ok ? this.opina(g) : this.negada(g, R.por)) });
  }
  private sacaUno(g: Genero, n: number) { for (let i = 0; i < n; i++) { const k = org.get().bolsa.findIndex((b) => b.id === 'producto' && b.p === g.p && (b.q ?? 0) === g.q); if (k >= 0) saca(k); } }
  private negada(g: Genero, por: string) {
    const id = this.id; if (!id) return; const r = PERSONAS[id].r, chivo = por === 'ajeno' && r.serio > 0.45 && Math.random() < 0.22; recuerda(id, 'rechazo', 'me ofreciste una muestra y dije que no', 3, { q: 'muestra' }); mueve(id, { ten: por === 'harto' ? 5 : 1 }); if (chivo) { heat(5); return this.di('Si sigues con esto, llamo a la policía.', [{ text: 'Marcharte', main: true, f: () => this.acaba(true) }], { g: 'point', cara: 'enfado', fase: 'fin' }); }
    const ops: Op[] = []; if (por === 'desconfia' && !this.insistio) ops.push({ text: 'Insistir con calma', main: true, f: () => { this.insistio = true; this.ofrece(g, true); } }); const A = ui.get().dialogo?.text ?? ''; this.M = null; if (ops.length) { ops.push(this.volver('Dejarlo'), { text: 'Despedirte', f: () => this.acaba() }); return this.di(pick(['Ya te he dicho que no.', 'No insistas mucho.', 'Hoy no me convences.']), ops, { cara: 'serio', g: 'cross', fase: 'habla' }); } void A; this.menu(por === 'repetida' ? '¿Hablamos de precio?' : pick(['¿Algo más?', 'Eso es todo, ¿no?']), { cara: 'serio' });
  }
  /** Lo ha visto: se le nota antes de que lo diga. */
  private opina(g: Genero) {
    const id = this.id; if (!id) return; const v = prueba(id, g.p, g.q), k = v >= 80 ? 'encanta' : v >= 62 ? 'gusta' : v >= 42 ? 'regular' : 'no', a = this.a!; this.f.g.audio.sting(v >= 62 ? 'good' : 'tick'); const cara = { encanta: 'alegre', gusta: 'alegre', regular: 'duda', no: 'serio' }[k], ges: Gesture = k === 'encanta' ? (perfil(id).e === 'impulsivo' ? 'clap' : 'pecho') : k === 'gusta' ? 'explica' : k === 'regular' ? 'shrug' : 'rechaza'; a.brio = Math.min(1.4, a.brio + (v >= 80 ? 0.2 : 0));
    const mas = this.genero.find((q) => q.p === g.p && q.q === g.q), ops: Op[] = []; this.g = g; if (v >= 42) ops.push({ text: 'Ponerle precio', main: true, img: g.p, off: !mas, note: mas ? '' : 'Era lo último que llevabas', f: () => this.mesa_(mas!) }); if (!ficha(id).tel && VECINOS.includes(id)) ops.push({ text: 'Intercambiar contacto', f: () => this.contacto() }); if (v < 62 && this.genero.some((q) => q.p !== g.p)) ops.push({ text: 'Enseñarle otra cosa', f: () => this.muestra() }); ops.push({ text: 'Despedirte', f: () => this.acaba() }); this.di(habla(id, k), ops, { cara, g: ges, cab: k === 'no' ? 'niega' : 'asiente', p: g, fase: 'opina' });
  }

  // ------------------------------------------------------------------ el precio
  private vender() { const id = this.id!, G = this.genero; if (G.length === 1) return this.mesa_(G[0]); this.di('¿De qué hablamos?', [...G.slice(0, 7).map((g): Op => { const y = haProbado(id, g.p); return { text: PRODUCTS[g.p].name, img: g.p, note: y ? valoraT(y.v) : 'No lo ha probado', precio: euro(this.base(g)), f: () => this.mesa_(g) }; }), this.volver()], { fase: 'elige' }); }
  private mesa_(g: Genero) { const id = this.id!, y = haProbado(id, g.p), b = this.base(g); if (!y && ['desconfiado', 'exigente'].includes(perfil(id).e)) return this.menu(habla(id, 'sinprobar'), { g: 'cross', cara: 'serio' }); if (y && y.v < 30) return this.menu(habla(id, 'no'), { g: 'rechaza', cab: 'niega', cara: 'serio' }); if (bolsilloHoy(id) < b * 0.4) return this.menu(habla(id, 'sindinero'), { g: 'shrug', cara: 'duda' });
    this.g = g; this.M = mesa(id, g.p, g.q, Math.max(1, Math.min(g.n, cuantas(id, b), y && y.v > 70 ? 3 : 2)), b); this.pr = b; this.regatea(habla(id, 'cuanto'), { g: 'hail', cara: '' }); }
  private regatea(t: string, e: Extra = {}) { const M = this.M!; this.di(t, [{ text: 'Proponer', main: true, f: () => this.pide_() }, ...(M.contra ? [{ text: `Aceptar ${euro(M.contra)}`, precio: '+' + euro(M.contra * M.n), f: () => { this.yo('De acuerdo. Me vale.'); this.trato(M.contra, pick(['Así, sí.', 'Nos entendemos.'])); } } as Op] : []), { text: 'Dejarlo', f: () => { rompe(M, this.pr); this.menu(pick(['Como quieras.', 'Otro día, entonces.']), { cara: 'serio', g: 'shrug' }); } }], { ...e, fase: 'precio' }); }
  /** Desde el panel: cuántas y a cuánto. */
  ajusta(d: { n?: number; pr?: number }) { const M = this.M, D = ui.get().dialogo; if (!M || !D?.trato || D.trato.fase !== 'precio') return; if (d.n !== undefined) M.n = Math.max(1, Math.min(D.trato.max, Math.round(d.n))); if (d.pr !== undefined && Number.isFinite(d.pr)) this.pr = Math.max(1, Math.min(M.base * 4, Math.round(d.pr))); ui.set({ dialogo: { ...D, trato: { ...D.trato, n: M.n, pr: this.pr } } }); }
  sube(d: number) { this.ajusta({ pr: this.pr + d }); }
  private pide_() {
    const M = this.M!, id = this.id!, pr = this.pr, R = propone(M, pr), E = euro(R.pr), r = PERSONAS[id].r; this.yo(M.n > 1 ? `${M.n} a ${pr} cada uno.` : `${pr} por esto.`); this.f.g.audio.ui('select');
    if (R.k === 'acepta' || R.k === 'encantado') return this.trato(pr, habla(id, R.k)); if (R.k === 'sin dinero') return this.menu(habla(id, 'sindinero'), { g: 'shrug', cara: 'duda' });
    if (R.k === 'se va') { rompe(M, pr); conmueve(id, 'enfadado', 0.5, 'el precio que me pediste'); return this.di(habla(id, 'seva'), [{ text: 'Dejarle marchar', main: true, f: () => this.acaba(true) }], { fase: 'fin', cara: 'enfado', g: 'rechaza', cab: 'niega' }); }
    if (R.k === 'caro') return this.regatea(habla(id, 'caro'), { cara: r.temperamento > 0.5 ? 'enfado' : 'sorpresa', g: r.temperamento > 0.5 ? 'facepalm' : 'rechaza', cab: 'niega' });
    this.regatea(habla(id, R.k === 'final' ? 'final' : 'contra', { E }), { cara: R.k === 'final' ? 'serio' : 'duda', g: R.k === 'final' ? 'cross' : this.vueltas++ % 2 ? 'rasca' : 'explica', cab: R.k === 'final' ? 'niega' : undefined });
  }
  /** Hay trato: el género va, los billetes vienen, y solo entonces cuenta. */
  private trato(pr: number, t: string) {
    const M = this.M!, g = this.g!, id = this.id!, a = this.a!, total = pr * M.n, b = barrioDe(this.s.x, this.s.z), lote = new THREE.Group(); for (let i = 0; i < Math.min(3, M.n); i++) { const o = this.f.g.studio.make(PRODUCTS[g.p].units[g.q]); o.position.set((i - (Math.min(3, M.n) - 1) / 2) * 0.045, 0, (i % 2) * 0.03); o.rotation.y = i * 1.7; lote.add(o); } let nota = 60; this.di(t, [], { fase: 'manos', cara: 'alegre', cab: 'asiente' });
    this.manos.da(a, lote, { coge: true, mira: cuentaDe(id).ops.length ? 0 : 1, alCoger: () => this.sacaUno(g, M.n), fin: () => this.manos.recibe(a, puñado(total), { alCoger: () => { pide({ t: 'vender', p: g.p, q: g.q, n: M.n, price: pr, b, who: id }); const ct = citaDe(id), pd = cuentaDe(id).pide; if (ct && pd?.ok && pd.p === g.p) cumpleCita(ct); nota = cierra(M, pr); heat(1.1 * BARRIOS[b].ojos); pon(id, { s: true }); this.f.g.audio.sting('coin'); this.f.h.hands.pop(`+${euro(total)}`); this.f.h.after(1.8, () => this.mundo.poli.veTrato()); }, fin: () => (nota >= 62 && (a.s.sentado ?? 0) < 0.3 ? this.manos.aprieta(a, () => this.cerrado(nota, pr)) : this.cerrado(nota, pr)) }) });
  }
  private cerrado(nota: number, pr: number) { const id = this.id; if (!id) return; void pr; const bien = nota >= 62, medio = nota >= 42; this.menu(bien ? pick(['Da gusto tratar contigo.', 'Así, sí. Vuelve cuando tengas más.', 'Esto lo voy a repetir.']) : medio ? pick(['Bien. Ya veremos qué tal.', 'Vale. Estamos en paz.']) : pick(['Espero que valga lo que he pagado.', 'La próxima, mejor precio.']), { cara: bien ? 'alegre' : medio ? '' : 'duda', g: bien ? 'pecho' : medio ? 'hail' : 'shrug', cab: 'asiente' }); }

  // ------------------------------------------------------------------ la relación
  private contacto() {
    const id = this.id!, a = this.a!; this.yo('¿Me das tu número?'); if (!daContacto(id)) { mueve(id, { ten: 1 }); return this.menu(habla(id, 'contactono'), { g: 'rechaza', cab: 'niega', cara: 'serio' }); } this.di(habla(id, 'contactosi'), [], { fase: 'manos', cara: 'alegre' });
    this.manos.telefonos(a, () => { pon(id, { tel: true, s: true }); recuerda(id, 'presento', 'nos dimos el número para hacer negocios', 5); mueve(id, { cer: 8, conf: 2 }); addRep(2); tell(id, pick([`Soy ${PERSONAS[id].nombre.split(' ')[0]}. Este es mi número.`, `${PERSONAS[id].nombre.split(' ')[0]}, el del género. Guárdame.`].slice(0, 1))); this.f.g.audio.sting('message'); this.f.h.hands.pop(`${PERSONAS[id].nombre}, en tus contactos`); this.menu(pick(['Listo. Escríbeme.', 'Guardado.']), { cara: 'alegre', cab: 'asiente' }); });
  }
  private otro() { const id = this.id!, o = recomienda(id); this.yo('¿Conoces a alguien a quien le interese?'); if (!o) return this.menu('Ahora mismo, no.', { g: 'shrug' }); this.f.g.audio.sting('good'); this.f.marca({ id: o, name: NAMES[o].name }); this.menu(habla(id, 'recomienda', { O: PERSONAS[o].nombre.split(' ')[0] }), { g: 'explica', cara: 'alegre' }); }
  private disculpa() { const id = this.id!, r = PERSONAS[id].r; this.yo('La última vez no estuve a la altura. Lo arreglo.'); const ok = Math.random() < 0.45 + r.amable * 0.35 - r.temperamento * 0.15; recuerda(id, 'paces', ok ? 'reconociste que la última venta salió mal' : 'viniste a disculparte y no me bastó', 6); mueve(id, { ten: ok ? -26 : -9, conf: ok ? 4 : 1 }); { const c = cuentaDe(id); if (c.sat >= 0) pon(id, { com: { ...c, sat: Math.min(100, c.sat + (ok ? 16 : 5)) } }); } this.menu(ok ? pick(['Está bien. Una más, pero no me falles.', 'Se agradece que lo digas.']) : pick(['Las palabras son gratis.', 'Ya. Demuéstralo.']), { cara: ok ? '' : 'serio', g: ok ? 'hail' : 'cross', cab: ok ? 'asiente' : 'niega' }); }
  /** Se despide y sigue su camino. */
  acaba(seco = false) { const id = this.id, v = id && this.mundo.vec.vivos.get(id); if (this.manos.on) return; if (id && v) { v.hasta = this.mundo.reloj_ + (seco ? 0.2 : 1.4); v.harto = 25; if (!seco) { const t = habla(id, 'adios'); v.a?.gesture('wave', 1.3); this.f.cierra(); this.f.g.audio.habla(v.a, id, t, 1.2, v.a?.s); this.f.murmura(t, id, false); return; } v.a?.gesture('rechaza', 0.9); } this.f.cierra(); }
  /** El panel se ha cerrado: las manos acaban lo suyo y no queda nada a medias. */
  suelta() { if (this.cambia || !this.id) return; this.corta_?.abort(); this.corta_ = null; const a = this.a; this.muda = true; this.manos.corta(); this.muda = false; this.id = null; this.M = null; this.g = null; this.a = null; if (a && !a.golpe.activo) { a.ojos = null; a.baja = 0; } }
  /** Lo que se dice con palabras propias también cuenta: un precio, una muestra, un número. */
  async palabras(txt: string) {
    const t = txt.replace(/\s+/g, ' ').trim().slice(0, 160), id = this.id, d = ui.get().dialogo; if (!id || !t || !d?.trato || d.piensa || this.manos.on) return; const q = t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), n = /(\d+)/.exec(q);
    if (this.M) { if (n) { this.ajusta({ pr: +n[1] }); return this.pide_(); } if (/\b(vale|hecho|acepto|trato|de acuerdo|venga)\b/.test(q) && this.M.contra) { this.yo(t); return this.trato(this.M.contra, pick(['Así, sí.', 'Nos entendemos.'])); } if (/\b(dejalo|nada|olvida|no)\b/.test(q)) { rompe(this.M, this.pr); this.yo(t); return this.menu('Como quieras.', { g: 'shrug' }); } }
    if (/perdon|siento|disculp/.test(q)) return this.disculpa(); if (/numero|contacto|telefono|movil/.test(q) && esCliente(id)) return this.contacto(); if (/adios|hasta|luego|nos vemos/.test(q)) return this.acaba(); const P = this.genero.find((g) => q.includes(PRODUCTS[g.p].name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''))); if (/muestra|prueba|probar|gratis|regal/.test(q) && this.genero.length) return P || this.genero.length === 1 ? this.ofrece(P ?? this.genero[0]) : this.muestra(); if (/vend|compr|precio|cuanto|tengo|llevo/.test(q) && this.genero.length && esCliente(id)) return P ? this.mesa_(P) : this.vender(); if (/busca|interesa|gusta|quieres|necesitas/.test(q)) return this.busca();
    this.yo(t); const nada = () => this.menu(pick(['No te sigo. ¿Vendes algo o no?', 'Al grano. ¿Qué traes?', 'Hablemos de lo que llevas.']), { cara: 'duda', g: 'shrug' }); if (!disponible()) return nada(); const C = (this.corta_ = new AbortController()); ui.set({ dialogo: { ...d, piensa: true } }); this.a?.gesture('rasca', 2.2); const I = await piensa(id, this.dicho, C.signal); if (C.signal.aborted || this.id !== id || !this.on) return; if (!I) return nada(); mueve(id, { conf: I.conf, ten: I.ten }); this.menu(I.t, { cara: I.cara, g: I.g });
  }
  /** Cierra un encargo por teléfono: queda apuntado en su cuenta. */
  encargo = encarga;
  tick(dt: number) { this.manos.tick(dt); }
}
