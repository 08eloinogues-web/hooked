/** La policía de Villagrís: una pareja que patrulla a pie, otra en coche y el inspector Ledesma. Solo saben lo que ven, lo que oyen y lo que alguien les cuenta.
 *  Parar, mirar la bolsa y detener son mecánicas de juego, inventadas y deterministas: aquí nada depende de una moneda al aire. */
import * as THREE from 'three/webgpu';
import type { PersonId } from '../../org/catalog';
import { BARRIOS, barrioDe, NAMES, OBJETOS, ObjId, PRODUCTS, QUALITY } from '../../org/catalog';
import { fine, has, heat, hora, org, pide, util, type Hueco, DIA } from '../../org/org';

import { AGENTES, esPolicia, type Incidente } from '../../org/hampa';
import { anotaLey, ley, pasaPorComisaria, recelo } from '../../org/bandas';
import { PERSONAS } from '../../gente/Persona';
import { G, RAPIER, groups } from '../../physics/Physics';
import { ui } from '../../game/state';
import { invite, type Actor } from '../Cast';
import type { Flow, Op } from '../Flow';
import type { Vivo } from '../../gente/Vecindario';
import { NODOS, type P2 } from './Grafo';
import type { Calle } from './Calle';
import { Cerco, RADIO, TIEMPO } from './Cerco';
import { calza, uniforma } from './Uniforme';
import { pareja as deLado, rostro, type Plano } from '../../cine/Cine';

const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)], azar = (a: number, b: number) => a + Math.random() * (b - a), D = Math.hypot;
export type Estado = 'ronda' | 'mira' | 'charla' | 'acude' | 'alto' | 'habla' | 'persigue' | 'detiene' | 'vuelve' | 'ajeno';
/** Una o dos personas de uniforme que van juntas. */
export interface Unidad { ids: PersonId[]; e: Estado; t: number; frio: number; meta: P2 | null; /** segundos sin verte */ ciego: number; coche: boolean; hecho: number; fuera: number; paso: number }
const ILEGAL: ObjId[] = ['producto', 'paquete', 'glock', 'cargador', 'alijo', 'bulto'];
/** Una ficha de lo que llevas, tal y como queda sobre la mesa. */
export interface Pieza { k: number; img: string; name: string; n: number; mal: boolean; h: Hueco | null; visto: boolean; que: string }
const QUE = (h: Hueco): string => (h.id === 'producto' ? `Mercancía sin papeles. ${QUALITY[h.q ?? 0].name}` : h.id === 'paquete' ? 'Pedido preparado' : h.id === 'glock' ? 'Arma sin licencia' : h.id === 'cargador' ? 'Munición' : h.id === 'alijo' || h.id === 'bulto' ? 'Bulto precintado' : 'Objeto corriente');

export class Policia {
  U: Unidad[] = [{ ids: ['robles', 'medina'], e: 'ronda', t: 0, frio: 12, meta: null, ciego: 0, coche: false, hecho: 0, fuera: 0, paso: 0 }, { ids: ['ferrer', 'luque'], e: 'ronda', t: 0, frio: 10, meta: null, ciego: 0, coche: true, hecho: 0, fuera: 0, paso: 0 }, { ids: ['ledesma'], e: 'ronda', t: 0, frio: 25, meta: null, ciego: 0, coche: false, hecho: 0, fuera: 0, paso: 0 }];
  private cerco: Cerco; private auto: ReturnType<Calle['trafico']['patrulla']> | null = null; private bajan: (() => void)[] = []; private t = 0; private sir = 0; private avisos: { v: Vivo | null; t: number; k: Incidente['k']; p: P2; l: string; fase: number }[] = []; private calma = 0; private puertaT = 0; /** para las pruebas */ detenciones = 0; quieta = false;
  constructor(private c: Calle, private f: Flow) { this.cerco = new Cerco(f.g.ph, f.h.fx.group); }
  private get g() { return this.f.g; } private get s() { return this.g.player.s; }
  private act(id: PersonId): Actor | null { return this.f.cast[id] ?? null; }
  private enPie(u: Unidad) { return u.ids.map((i) => this.act(i)).filter((a): a is Actor => !!a && a.visible && !a.golpe.activo); }
  lider(u: Unidad) { return this.enPie(u)[0] ?? null; }
  private lejos(p: P2) { return D(p.x - this.s.x, p.z - this.s.z); }
  async carga(ids: PersonId[]) { const g = this.g; await invite(g.ph, g.view.scene, this.f.cast, ids); for (const i of ids) { const a = this.f.cast[i], v = this.c.vec.vivos.get(i); if (!a) continue; if (v) { v.a = a; v.pide = true; } a.suelo = true; const p = PERSONAS[i].porte; a.paso = p[0]; a.s.porte = [p[1], p[2]]; if (i !== 'ledesma') uniforma(a); else calza(a); } }
  /** El coche patrulla sale con el resto del tráfico, con su pareja dentro. */
  async monta(conCoche: boolean) { await this.carga(['robles', 'medina']); if (!this.c.vivo_) return; if (conCoche) { await this.carga(['ferrer', 'luque']); if (!this.c.vivo_ || this.auto) return; this.auto = this.c.trafico.patrulla(this.g.ph, this.g.studio); this.sube(); } else if (!this.auto) this.U = this.U.filter((u) => !u.coche); }
  private sube() { const A = this.auto; if (!A) return; const V = A.q.c.auto; for (const f of this.bajan) f(); this.bajan = this.U.find((u) => u.ids[0] === 'ferrer')!.ids.map((id, i) => { const a = this.act(id)!; a.hide(); a.model.root.visible = true; const q = V.sienta(a.model, i ? -1 : 1); a.model.root.visible = false; return q; }); A.q.top = 7.2; }
  desmonta() { this.pulseras(false); for (const f of this.bajan) f(); this.bajan = []; this.cerco.quita(9); ui.set({ parte: ui.get().parte }); }

  // ------------------------------------------------------------------ ver y oír
  /** ¿Te ve desde donde está? De frente, sin nada en medio y a una distancia creíble. */
  ve(a: Actor, r: number, p: { x: number; y: number; z: number } = this.s) { const dx = p.x - a.s.x, dz = p.z - a.s.z, d = D(dx, dz); if (d > r) return false; if (d > 3 && (dx * Math.sin(a.s.yaw) + dz * Math.cos(a.s.yaw)) / d < 0.18) return false; const o = { x: a.s.x, y: a.s.y + 1.6, z: a.s.z }, t = { x: dx, y: p.y + 1.2 - o.y, z: dz }, l = Math.hypot(t.x, t.y, t.z) || 1; return !this.g.ph.world.castRay(new RAPIER.Ray(o, { x: t.x / l, y: t.y / l, z: t.z / l }), l - 0.3, true, undefined, groups(G.PLAYER, G.WORLD)); }
  private autoVe(r: number) { const A = this.auto; if (!A || !this.U.some((u) => u.coche)) return false; const p = A.q.c.pos, d = this.lejos(p); if (d > r) return false; const o = { x: p.x, y: 1.3, z: p.z }, l = Math.max(0.1, d); return !this.g.ph.world.castRay(new RAPIER.Ray(o, { x: (this.s.x - p.x) / l, y: 0, z: (this.s.z - p.z) / l }), l - 0.3, true, undefined, groups(G.PLAYER, G.WORLD)); }
  /** Un disparo: quien te ve, va a por ti; quien solo lo oye, va a mirar; y siempre hay alguien que llama. */
  tiro(p: P2) { const z = barrioDe(p.x, p.z); let visto = false; for (const u of this.U) { if (u.coche) { if (this.autoVe(60)) { visto = true; this.sale(u, 'persigue'); } else if (this.lejos(this.auto?.q.c.pos ?? { x: 1e9, z: 0 }) < 120) u.meta = { ...p }; continue; } const a = this.lider(u); if (!a) continue; if (this.ve(a, 60)) { visto = true; this.sigue(u, '¡Policía! ¡Suelta el arma!'); } else if (this.lejos(a.s) < 95 && !['persigue', 'detiene', 'habla'].includes(u.e)) this.manda(u, p, azar(0.6, 1.8)); } if (visto) { anotaLey('disparos', this.c.sitio_, z, this.U.find((u) => u.e === 'persigue')?.ids[0]); heat(14); } else this.denuncia('disparos', p); return visto; }
  /** Alguien que lo ha visto llama. Tarda lo que se tarda en atreverse; si no hay nadie, no se entera nadie. */
  denuncia(k: Incidente['k'], p: P2, victima?: Actor) { if (this.avisos.some((q) => D(q.p.x - p.x, q.p.z - p.z) < 30)) return; const L = this.c.peatones.filter((q) => q.a !== victima && !q.a.golpe.activo && D(q.a.s.x - p.x, q.a.s.z - p.z) < 38 && q.id !== 'omar').sort((a, b) => PERSONAS[b.id].r.timido + PERSONAS[b.id].r.serio * 0.6 - PERSONAS[a.id].r.timido - PERSONAS[a.id].r.serio * 0.6); if (!L.length) return; this.avisos.push({ v: L[0], t: azar(5, 9), k, p: { ...p }, l: this.c.sitio_, fase: 0 }); }
  /** Un trato a la vista de un agente es motivo de sobra. */
  veTrato() { const u = this.U.find((q) => !q.coche && ['ronda', 'mira', 'charla'].includes(q.e) && this.enPie(q).some((a) => this.ve(a, 17))); if (!u) return false; heat(4); this.para(u, 'Eh. He visto eso. Quédate donde estás.'); return true; }
  /** Han disparado a uno de los suyos. */
  herido(a: Actor, queda: boolean) { anotaLey('disparos', this.c.sitio_, barrioDe(a.s.x, a.s.z), this.U.flatMap((u) => u.ids).find((i) => i !== a.id && !!this.act(i)?.visible)); heat(queda ? 26 : 18); for (const u of this.U) if (!u.coche && this.lider(u)) this.sigue(u); else if (u.coche) { u.meta = { x: this.s.x, z: this.s.z }; } }
  /** Manda a la pareja más cercana a un sitio. */
  acude(p: P2, ya = false) { const L = this.U.filter((u) => !u.coche && this.lider(u) && ['ronda', 'mira', 'charla', 'acude'].includes(u.e)).sort((a, b) => D(this.lider(a)!.s.x - p.x, this.lider(a)!.s.z - p.z) - D(this.lider(b)!.s.x - p.x, this.lider(b)!.s.z - p.z)); const u = L[0], a = u && this.lider(u); if (a && D(a.s.x - p.x, a.s.z - p.z) < 130) this.manda(u, p, ya ? 0 : azar(0.5, 2)); else { const w = this.U[0]; if (['ronda', 'mira', 'charla'].includes(w.e)) { this.esconde(w); w.meta = { ...p }; w.fuera = 4; } } const A = this.U.find((q) => q.coche); if (A) A.meta = { ...p }; }
  private manda(u: Unidad, p: P2, t: number) { u.e = 'acude'; u.t = -t; u.meta = { ...p }; const a = this.lider(u); if (a) { a.para(); a.watch(p); this.g.audio.radio(a.s); } }

  // ------------------------------------------------------------------ seguirte
  private di(u: Unidad, t: string) { const a = this.lider(u); if (!a) return; const sec = 0.7 + t.length * 0.05; a.speak(sec, t); this.g.audio.voz(a.id, t, sec); if (this.lejos(a.s) < 24) this.f.murmura(t, a.id as PersonId, false); }
  para(u: Unidad, t = pick(['Alto. Policía. Quiero ver esa bolsa.', 'Un momento. Quédese ahí.', 'Policía. Las manos a la vista, por favor.'])) { u.e = 'alto'; u.t = 14; u.ciego = 0; for (const a of this.enPie(u)) { a.para(); a.watch(this.s); } this.lider(u)?.gesture('hail', 1.4); this.di(u, t); this.g.audio.sting('tick'); }
  sigue(u: Unidad, t = '') { if (u.e === 'detiene' || u.e === 'persigue') { u.ciego = 0; return; } u.e = 'persigue'; u.t = 40; u.ciego = 0; u.hecho = 0; if (t) this.di(u, t); for (const q of this.U) if (q.coche) q.meta = { x: this.s.x, z: this.s.z }; }
  private suelta(u: Unidad, frio = 60) { u.e = 'ronda'; u.frio = frio; u.meta = null; u.hecho = 0; u.ciego = 0; for (const a of this.enPie(u)) { a.para(); a.watch(null); } if (this.cerco.on && !this.U.some((q) => q.e === 'detiene')) this.cerco.quita(0); }
  private escapas(u: Unidad) { const a = this.lider(u); for (const q of this.U) if (q.e === 'persigue' || q.e === 'detiene') this.suelta(q, 50); anotaLey('fuga', this.c.sitio_, barrioDe(this.s.x, this.s.z), a?.id as PersonId); heat(9); this.c.vec.ven('persecucion', this.s, 40, this.c.sitio_); this.f.h.hands.pop('Los has perdido de vista'); }
  /** Lo que se lee arriba mientras dura. */
  get alerta() { const L = this.U.find((u) => u.e === 'detiene'); if (L) return L.hecho > 0.05 ? `Te detienen. Sal del círculo: ${Math.max(1, Math.ceil(TIEMPO - L.hecho))} s` : 'Mantente fuera del círculo'; if (this.U.some((u) => u.e === 'persigue')) return 'Te persigue la policía'; if (this.U.some((u) => u.e === 'alto')) return 'La policía viene hacia ti'; return ''; }
  get principal(): Unidad { const orden: Estado[] = ['detiene', 'persigue', 'habla', 'alto', 'acude']; for (const e of orden) { const u = this.U.find((q) => q.e === e); if (u) return u; } return this.U[this.U.length - 1]; }

  // ------------------------------------------------------------------ cada instante
  private esconde(u: Unidad) { for (const i of u.ids) this.act(i)?.hide(); u.fuera = 1; }
  /** Aparecen doblando una esquina que no estás mirando. */
  private aparece(u: Unidad, cerca?: P2 | null) { const ctl = org.get().control, V = this.c.vec, L = NODOS.filter((n) => { const d = this.lejos(n), m = cerca ? D(n.x - cerca.x, n.z - cerca.z) : 0; return d > 34 && d < 120 && (!cerca || (m > 30 && m < 85)) && !V.visto(n.x, n.z) && V.nav.libre(n.x, n.z) && (u.ids[0] !== 'ledesma' || !ctl || barrioDe(n.x, n.z) === ctl); }); if (!L.length) return false; const n = pick(L), yaw = azar(-3, 3); u.ids.forEach((i, k) => { const a = this.act(i); if (!a) return; a.golpe.reinicia(); a.put(n.x + (k ? 0.75 : 0), 0.16, n.z, yaw); a.ciego = false; }); u.fuera = 0; u.e = cerca ? 'acude' : 'ronda'; u.t = 0; if (cerca) u.meta = { ...cerca }; return true; }
  tick(dt: number) {
    if (this.f.cine.on || this.quieta) { if (this.cerco.vale) this.cerco.quita(dt); return; } this.t += dt; const hh = 8 + org.get().min / 60;
    for (const q of [...this.avisos]) this.llama(q, dt);
    for (const u of this.U) { if (u.coche) { this.enCoche(u, dt); continue; } const turno = u.ids[0] === 'ledesma' ? hh > 9 && hh < 27 && org.get().done > 0 : hh < 27.6; const faltan = u.ids.some((i) => !this.act(i)); if (faltan) { if (turno && this.t > 6 && !u.paso) { u.paso = 1; void this.carga(u.ids).then(() => (u.paso = 0)); } continue; } this.pie(u, dt, turno); }
    if (!this.U.some((u) => u.e === 'detiene') && this.cerco.vale) this.cerco.quita(dt); const auto = this.auto; if (auto) { const urge = this.U.some((u) => (u.coche && !!u.meta) || (!u.coche && (u.e === 'persigue' || u.e === 'detiene')) || (u.ids[0] === 'ferrer' && !u.coche && u.e === 'acude')); auto.urge(urge, this.t); if (urge && (this.sir -= dt) <= 0) { this.sir = 0.94; if (this.lejos(auto.q.c.pos) < 150 && auto.q.c.v > 1) this.g.audio.urgencia(auto.q.c.pos); } if (this.puertaT > 0) { this.puertaT -= dt; auto.q.c.auto.puerta(Math.sin(Math.min(1, this.puertaT / 1.6) * Math.PI)); if (this.puertaT <= 0) auto.q.c.auto.puerta(0); } }
    // el tiempo lo calma todo, mientras no te busque nadie
    if ((this.calma += dt) > 6) { this.calma = 0; if (org.get().heat > 0 && !this.U.some((u) => ['persigue', 'detiene', 'habla', 'alto'].includes(u.e))) heat(-0.18 * (has('lavanderia') ? 1.5 : 1)); }
  }
  private llama(q: (typeof this.avisos)[number], dt: number) {
    const v = q.v, a = v?.a; if (a && (!a.visible || a.golpe.activo)) { this.avisos.splice(this.avisos.indexOf(q), 1); return; } if ((q.t -= dt) > 0) return;
    if (!q.fase) { q.fase = 1; q.t = 4.2; if (a && v) { v.hasta = this.c.reloj_ + 5; this.c.miedo.olvida(a); a.para(); a.watch({ x: a.s.x * 2 - q.p.x, z: a.s.z * 2 - q.p.z }); a.gesture('llama', 4.4); a.cara.animo = 'miedo' as never; const t = { disparos: 'Han disparado. Sí, aquí mismo. Dense prisa.', agresion: 'Hay una persona en el suelo. Manden a alguien.' }[q.k as 'disparos'] ?? 'Oiga, aquí está pasando algo.'; a.speak(3.8, t); this.g.audio.voz(a.id, t, 3.8); if (this.lejos(a.s) < 16) this.f.murmura(t, v.id, false); } return; }
    this.avisos.splice(this.avisos.indexOf(q), 1); if (v) v.hasta = 0; anotaLey(q.k, q.l, barrioDe(q.p.x, q.p.z)); heat(q.k === 'disparos' ? 12 : 9); this.acude(q.p); }
  /** El paso de quien patrulla: pararse, mirar, hablar, seguir. */
  private pie(u: Unidad, dt: number, turno: boolean) {
    const s = this.s, V = this.c.vec, L = this.enPie(u), a = L[0]; u.frio -= dt;
    if (!a) { const suelo = u.ids.some((i) => this.act(i)?.golpe.activo); if (suelo) { if (['persigue', 'detiene', 'alto', 'habla'].includes(u.e)) this.suelta(u, 20); return; } if (!turno) return; u.fuera -= dt; if (u.fuera <= 0 && !this.aparece(u, u.meta)) u.fuera = 1.5; return; }
    const d = this.lejos(a.s), b = L[1]; if (!turno && d > 34 && !V.visto(a.s.x, a.s.z) && ['ronda', 'mira', 'charla'].includes(u.e)) return this.esconde(u); if (d > 150 && ['ronda', 'mira', 'charla'].includes(u.e)) { this.esconde(u); u.fuera = 12; return; }
    if (b && ['ronda', 'acude', 'vuelve'].includes(u.e)) this.alPaso(a, b); const ve = this.ve(a, 34) || (!!b && this.ve(b, 34)); u.ciego = ve ? 0 : u.ciego + dt;
    if (u.ids[0] === 'ferrer' && ['ronda', 'mira'].includes(u.e)) u.e = 'vuelve';
    switch (u.e) {
      case 'ronda': {
        if (!a.busy && (u.t -= dt) <= 0) { const ctl = org.get().control, led = u.ids[0] === 'ledesma'; const P = NODOS.filter((n) => { const l = D(n.x - a.s.x, n.z - a.s.z); return l < 40 && l > 12 && (!led || !ctl || barrioDe(n.x, n.z) === ctl) && V.nav.libre(n.x, n.z); }); const n = P.length ? pick(P) : pick(NODOS); a.watch(null); a.prisa = 0.86; const R = V.nav.ruta(a.s, n), T: P2[] = []; /* por las aceras puede ser el doble: se paran a mirar por el camino */ let l = 0, q0: P2 = a.s; for (const q of R) { T.push(q); l += D(q.x - q0.x, q.z - q0.z); q0 = q; if (l > 34) break; } a.ruta(T, false, () => { u.e = b && Math.random() < 0.5 ? 'charla' : 'mira'; u.t = azar(4, 9); }); u.t = 1; }
        this.fichan(u, dt); return; }
      case 'mira': { if (!a.postura) { const y = a.s.yaw + azar(-1.4, 1.4); for (const q of L) { q.postura = q === a ? 'cadera' : 'cross'; const z = y + (q === a ? 0 : azar(0.6, 1.6)); q.watch({ x: q.s.x + Math.sin(z) * 5, z: q.s.z + Math.cos(z) * 5 }); } if (Math.random() < 0.3) this.g.audio.radio(a.s); } if ((u.t -= dt) <= 0) { for (const q of L) q.postura = ''; u.e = 'ronda'; u.t = 0; } this.fichan(u, dt); return; }
      case 'charla': { const A = V.vivos.get(u.ids[0])!, B = V.vivos.get(u.ids[1]); if (B && !V.enCorro(u.ids[0])) { if (u.t > 0) { for (const q of L) q.para(); V.abre([A, B], { rondas: 1, alFin: () => { if (u.e === 'charla') { u.e = 'mira'; u.t = azar(2, 5); } } }); u.t = -1; } else { u.e = 'mira'; u.t = 3; } } this.fichan(u, dt); return; }
      case 'acude': { const m = u.meta!; if (!m) return this.suelta(u, 10); if (u.t < 0) { u.t += dt; if (u.t >= 0) { a.watch(null); a.prisa = 1; a.ruta(V.nav.ruta(a.s, m), true); u.t = 0.001; } return; } u.t += dt; const l = D(a.s.x - m.x, a.s.z - m.z); if (ve && this.f.arma.armado && !this.c.club_) return this.sigue(u, '¡Suelta el arma!'); if (l < 3.5 || (!a.busy && u.t > 2)) { if (l > 9 && u.t < 40) { a.ruta(V.nav.ruta(a.s, m), true); return; } a.para(); u.meta = null; u.e = 'mira'; u.t = azar(9, 14); u.frio = 0; a.postura = ''; if (ve && d < 18 && org.get().heat > 25) this.para(u, 'Usted. ¿Qué ha pasado aquí?'); } return; }
      case 'vuelve': { const A = this.auto; if (!A) return; const q = A.q.c.pos, l = D(a.s.x - q.x, a.s.z - q.z); u.t += dt; if (l < 2.1 || (u.t > 25 && !V.visto(a.s.x, a.s.z)) || u.t > 60) { u.coche = true; u.e = 'ronda'; u.meta = null; u.t = 0; this.puertaT = 1.6; this.g.audio.puerta(true, a.s); this.sube(); return; } if (!a.busy || this.t % 1.5 < dt) { const V0 = A.q.c, yx = Math.cos(V0.yaw), yz = -Math.sin(V0.yaw); V.nav.va(a, { x: q.x + yx * 1.3, z: q.z + yz * 1.3 }, l > 20); } return; }
      case 'habla': if (!ui.get().dialogo) { if (this.R) this.corta(u); else this.suelta(u, 110); } return;
      case 'ajeno': return;
    }
    // --- contigo: dar el alto, seguirte y cerrar el cerco
    const fuera = s.mode === 'seat' && !this.c.conduce; if (fuera) return; u.t -= dt; const corre = s.speed > 5 || !!this.c.conduce; if (u.ciego > 9 || d > 46) { if (u.e === 'alto') return this.suelta(u, 40); return this.escapas(u); }
    const cerca = u.e === 'alto' ? 1.75 : 1.5; if (d > cerca) { if (!a.busy || this.t % 0.35 < dt) { a.prisa = 1.06; const q = 1.35 / Math.max(1.35, d), pie = d < 6 ? { x: s.x + (a.s.x - s.x) * q, z: s.z + (a.s.z - s.z) * q } : s; V.nav.va(a, pie, u.e !== 'alto' || d > 7); } } else { a.para(); a.watch(s); }
    if (b) { const an = Math.atan2(s.x - a.s.x, s.z - a.s.z) + 0.95, x = s.x + Math.sin(an) * 1.7, z = s.z + Math.cos(an) * 1.7; if (D(b.s.x - x, b.s.z - z) > 0.9) { if (!b.busy || this.t % 0.45 < dt) V.nav.va(b, d < 9 ? { x, z } : s, u.e !== 'alto' || d > 7); } else { b.para(); b.watch(s); } }
    if (u.e === 'alto') { if (this.f.arma.armado && ve && !this.c.club_) return this.sigue(u, '¡Suelta el arma! ¡Al suelo!'); if (corre && d > 6) { this.sigue(u, '¡Alto! ¡Alto, policía!'); return; } if (d < 2 && !this.c.conduce && s.mode === 'ground' && !ui.get().dialogo) { a.para(); return this.empieza(u, a); } if (u.t <= 0) this.sigue(u); return; }
    if (u.e === 'persigue') { if (d < RADIO * 0.92 && Math.abs(a.s.y - s.y) < 1.3) { if (this.U.some((q) => q !== u && q.e === 'detiene')) return; u.e = 'detiene'; u.hecho = 0; this.di(u, pick(['Queda detenido. ¡No se mueva!', '¡Quieto! ¡Las manos!'])); this.g.audio.sting('bad'); } return; }
    if (u.e === 'detiene') {
      const mismo = Math.abs(a.s.y - s.y) < 1.3, en = d < RADIO && mismo && (!this.c.conduce || Math.abs(this.c.conduce.car.speed) < 1) && this.libre(a); const antes = Math.ceil(u.hecho); u.hecho = Math.max(0, en ? u.hecho + dt : u.hecho - dt * 0.7); if (en && Math.ceil(u.hecho) !== antes) this.g.audio.beep(u.hecho > 3); this.cerco.pon(a.s.x, a.s.y, a.s.z, Math.min(TIEMPO, u.hecho), en, dt); if (d < 1.9 && a.tiende === null && en) a.gesture('agarra', 0.3, [s.x, s.y + 1.15, s.z]); if (d > 13 && u.hecho <= 0) { u.e = 'persigue'; return; } if (u.hecho >= TIEMPO) void this.detiene(u, a); }
  }
  /** Nada sólido entre el agente y tú. */
  private libre(a: Actor) { const s = this.s, dx = s.x - a.s.x, dz = s.z - a.s.z, l = D(dx, dz); return l < 0.4 || !this.g.ph.world.castRay(new RAPIER.Ray({ x: a.s.x, y: a.s.y + 1.1, z: a.s.z }, { x: dx / l, y: 0, z: dz / l }), l - 0.25, true, undefined, groups(G.PLAYER, G.WORLD)); }
  /** Quien va al lado, al paso de quien manda. */
  private alPaso(a: Actor, b: Actor) { const o = a.s, fx = Math.sin(o.yaw), fz = Math.cos(o.yaw), x = o.x + fz * 0.82 + fx * 0.7, z = o.z - fx * 0.82 + fz * 0.7, e = (x - b.s.x) * fx + (z - b.s.z) * fz; b.prisa = Math.max(0.55, Math.min(1.7, (a.prisa * a.paso * (1 + (e - 0.45) * 0.55)) / b.paso)); const l = D(x - b.s.x, z - b.s.z); if (l > 7) { if (!b.busy || this.t % 1 < 0.02) this.c.vec.nav.va(b, o, true); } else if (a.busy || l > 1.1) b.go(x, z, a.s.speed > 2.6); else if (b.busy && !a.busy && l < 0.5) b.para(); }
  /** Con los ojos abiertos: saludan a la gente y se fijan en ti si hay por qué. */
  private fichan(u: Unidad, dt: number) {
    void dt; const s = this.s; if (u.frio > 0 || this.c.conduce || ui.get().dialogo || ui.get().phone || this.f.ocupado || this.c.dentro) return; const q = this.enPie(u).find((a) => this.ve(a, 15)); if (!q) return; const d = this.lejos(q.s), id = q.id as PersonId, z = barrioDe(s.x, s.z); q.ojos = s;
    if (this.f.arma.armado && !this.c.club_) { anotaLey('arma', this.c.sitio_, z, id); heat(10); this.sigue(u, '¡Policía! ¡Suelta el arma!'); return; }
    const R = recelo(z, id) + (s.speed > 5.5 ? 0.1 : 0); if (R < 0.2 || d > 13) { u.frio = 4; if (d < 4.5 && R < 0.2) { q.cabezada('asiente'); u.frio = 25; } return; }
    // la duda es la misma cada vez que os cruzáis en una hora: no se tira un dado por segundo
    const h = Math.floor(org.get().min / 40), k = (Math.sin(org.get().day * 91.7 + h * 37.3 + id.length * 11.1) * 43758.5) % 1; if (Math.abs(k) < R * 1.15) this.para(u); else u.frio = 14;
  }
  // ------------------------------------------------------------------ en coche
  private enCoche(u: Unidad, dt: number) {
    const A = this.auto; if (!A) return; const q = A.q, c = q.c, V = this.c.vec; u.frio -= dt; if (!u.meta) { q.top = 7.2; return; } const p = this.U.some((w) => !w.coche && ['persigue', 'detiene'].includes(w.e)) ? { x: this.s.x, z: this.s.z } : u.meta; u.meta = p; u.t += dt; const d = D(c.pos.x - p.x, c.pos.z - p.z); q.top = 15;
    // si queda lejos y no se ve, entra por la calle más cercana fuera de la vista
    if (u.t > 3 && u.t < 90 && d > 75 && !V.visto(c.pos.x, c.pos.z)) { const n = 60; let mejor = -1, md = 1e9; for (let i = 0; i < n; i++) { const w = (c.length * i) / n, k = c.curve.getPointAt(w / c.length), l = D(k.x - p.x, k.z - p.z); if (l > 52 && l < 90 && Math.abs(l - 65) < md && !V.visto(k.x, k.z) && this.lejos(k) > 46 && !this.c.trafico.coches.some((o) => o !== q && D(o.c.pos.x - k.x, o.c.pos.z - k.z) < 9)) { md = Math.abs(l - 65); mejor = w; } } if (mejor >= 0) { c.warp(mejor); c.v = 8; u.t = 4; } }
    if (d < 20 && u.frio <= 0) { q.top = 0; if (c.v < 0.25) { this.sale(u, this.U.some((w) => !w.coche && ['persigue', 'detiene'].includes(w.e)) ? 'persigue' : 'acude'); } } else if (u.t > 100) { u.meta = null; u.t = 0; }
  }
  /** Se bajan los dos, cada cual por su puerta. */
  private sale(u: Unidad, e: 'persigue' | 'acude') { const A = this.auto; if (!A || !u.coche || A.q.c.v > 0.6) { if (u.coche) u.meta = { x: this.s.x, z: this.s.z }; return; } const c = A.q.c, V = c.auto; for (const f of this.bajan) f(); this.bajan = []; u.coche = false; A.q.top = 0; this.puertaT = 1.6; this.g.audio.puerta(false, c.pos); u.ids.forEach((id, i) => { const a = this.act(id)!, l = (i ? -1 : 1) * (V.d.W + 0.55), x = c.pos.x + Math.cos(c.yaw) * l + Math.sin(c.yaw) * 0.1, z = c.pos.z - Math.sin(c.yaw) * l + Math.cos(c.yaw) * 0.1; a.put(x, 0.02, z, c.yaw + (i ? -1.2 : 1.2)); a.suelo = true; }); u.t = e === 'acude' ? 0.001 : 40; u.frio = 20; if (e === 'persigue') { u.e = 'ronda'; this.sigue(u, '¡Policía! ¡Quieto!'); } else { u.e = 'acude'; const a = this.lider(u)!; a.ruta(this.c.vec.nav.ruta(a.s, u.meta!), true); } }

  // ------------------------------------------------------------------ la inspección, cara a cara
  private R: { L: Pieza[]; i: number; t: number; mira: boolean; tension: number; sel: number; ratos: number; hall: Pieza[]; u: Unidad; a: Actor; fase: 'mira' | 'fin'; aguanta: boolean } | null = null;
  get registrando() { return this.R; }
  private rol(a: Actor): [string, string] { return a.id === 'ledesma' ? ['Ledesma', 'Inspector'] : [NAMES[a.id as PersonId].name, 'Policía de Villagrís']; }
  private habla_(a: Actor, t: string, ops: Op[]) { const [n, r] = this.rol(a); this.c.dice(n, r, t, ops, a, a.id); }
  empieza(u: Unidad, a: Actor) {
    u.e = 'habla'; a.para(); this.R = null; const s = org.get(), id = a.id as PersonId, coima = Math.round(25 + s.day * 3 + s.money * 0.04), compra = PERSONAS[id].r.leal < 0.55 && s.heat < 50 && !ley().det; for (const q of this.enPie(u)) q.watch(this.s); const sin = (t: string) => this.habla_(a, t, [{ text: 'Entendido', main: true, f: () => this.f.cierra() }]);
    this.habla_(a, pick(id === 'ledesma' ? ['Buenas. ¿Qué llevas ahí?', 'Control rutinario. Abre la bolsa.'] : ['Será un minuto. ¿Me enseña lo que lleva?', 'Un control rutinario. Abra la bolsa, por favor.']), [{ text: 'Enseñar la bolsa', main: true, note: this.malo().length ? 'Llevas cosas que no le van a gustar' : 'No llevas nada raro', f: () => this.saca(u, a) },
      { text: 'Ofrecerle dinero', precio: `${coima} €`, off: s.money < coima, note: 'No todo el mundo se vende', f: () => { if (compra) { pide({ t: 'gasto', label: 'Soborno', n: coima }); this.f.paga(a, coima); a.gesture('hail', 1.6); u.frio = 200; sin('No te he visto. Y tú a mí tampoco.'); } else { anotaLey('soborno', this.c.sitio_, barrioDe(a.s.x, a.s.z), id); heat(8); this.saca(u, a, 'Guárdese eso. Ahora sí que quiero ver la bolsa. Despacio.', true); } } },
      { text: 'Echar a correr', f: () => { this.f.cierra(); a.gesture('point', 0.8); this.sigue(u, '¡Alto!'); } }]);
  }
  private malo() { return org.get().bolsa.filter((b) => ILEGAL.includes(b.id)); }
  /** La bolsa, sobre la mesa: lo que llevas de siempre y todo lo demás. */
  private saca(u: Unidad, a: Actor, t = pick(['Veamos. No toque nada mientras miro.', 'Vaya dejándolo todo a la vista.']), tenso = false) {
    const B = org.get().bolsa; this.f.arma.guarda(); let doble: Hueco | null = null; if (util('doble')) doble = B.find((b) => b.id === 'producto' || b.id === 'paquete') ?? null; let k = 0; const L: Pieza[] = [{ k: k++, img: 'llavero', name: 'Llaves', n: 1, mal: false, h: null, visto: false, que: 'Objeto corriente' }, ...B.filter((b) => b !== doble).map((b): Pieza => ({ k: k++, img: b.p ?? (b.id === 'paquete' ? 'petate' : OBJETOS[b.id].model), name: b.p && b.id === 'producto' ? PRODUCTS[b.p].name : OBJETOS[b.id].name, n: b.n, mal: ILEGAL.includes(b.id), h: b, visto: false, que: QUE(b) })), { k: k++, img: 'movil', name: 'Teléfono', n: 1, mal: false, h: null, visto: false, que: 'Objeto corriente' }];
    // el orden depende de la bolsa y del día, no del azar del momento
    L.sort((x, y) => ((x.k * 7 + org.get().day) % 11) - ((y.k * 7 + org.get().day) % 11)); const R = recelo(barrioDe(a.s.x, a.s.z), a.id as PersonId); this.R = { L, i: 0, t: 1.7, mira: true, tension: tenso ? 0.45 : 0, sel: -1, ratos: 0, hall: [], u, a, fase: 'mira', aguanta: !!doble }; void R; this.f.gestos.alcanza([0.1, 1.05, 0.5]); this.g.audio.cloth(1.4); this.habla_(a, t, []); a.gesture('explica', 1.2); this.pinta_();
  }
  private pinta_() { const R = this.R, d = ui.get().dialogo; if (!R || !d) return; ui.set({ dialogo: { ...d, registro: { piezas: R.L.map((p) => ({ k: p.k, img: p.img, name: p.name, n: p.n, visto: p.visto, mal: p.visto && p.mal, que: p.visto ? p.que : '' })), foco: R.fase === 'mira' ? R.i : -1, mira: R.mira, tension: R.tension, fase: R.fase, sel: R.sel } } }); }
  /** Tocar una ficha y luego otra las cambia de sitio. Si el agente está mirando, se da cuenta. */
  toca(i: number) { const R = this.R; if (!R || R.fase !== 'mira' || !R.L[i]) return; if (R.sel < 0 || R.sel === i) { R.sel = R.sel === i ? -1 : i; this.g.audio.ui('hover'); return this.pinta_(); } const j = R.sel; R.sel = -1; if (R.mira) { R.tension = Math.min(1, R.tension + 0.4); R.a.cara.animo = 'enfado' as never; R.a.gesture('point', 1, [this.s.x, this.s.y + 1, this.s.z]); this.g.audio.sting('bad'); this.texto(R.tension >= 1 ? 'Se acabó. Lo miro todo otra vez, y lo miro yo.' : pick(['Las manos quietas.', '¿Qué acaba de mover?'])); if (R.tension >= 1) { for (const p of R.L) p.visto = false; R.i = 0; R.t = 0.6; R.ratos = 99; } return this.pinta_(); } const a = R.L[i].visto, b = R.L[j].visto; [R.L[i], R.L[j]] = [R.L[j], R.L[i]]; /* lo revisado es el sitio, no la cosa */ R.L[i].visto = a; R.L[j].visto = b; this.g.audio.cloth(0.7); this.pinta_(); }
  private texto(t: string) { const d = ui.get().dialogo, R = this.R; if (!d || !R) return; const sec = 0.6 + t.length * 0.045; R.a.speak(sec, t); this.g.audio.voz(R.a.id, t, sec); ui.set({ dialogo: { ...d, id: d.id + 0.001, text: t } }); }
  /** El agente va pieza por pieza; de vez en cuando algo le distrae. */
  revisa(dt: number) {
    const R = this.R; if (!R || R.fase !== 'mira' || !ui.get().dialogo) return; R.a.ojos = R.mira ? this.s : { x: R.a.s.x + Math.cos(R.a.s.yaw) * 4, z: R.a.s.z - Math.sin(R.a.s.yaw) * 4 }; R.a.baja = R.mira ? 0.32 : 0; if (R.mira && R.t > 0.35) R.a.tiende = R.a.lugar(-0.05 + Math.sin(this.t * 2.1) * 0.05, 1.02, 0.42); else R.a.tiende = null; if ((R.t -= dt) > 0) return;
    if (!R.mira) { R.mira = true; R.t = 0.9; return this.pinta_(); }
    const p = R.L[R.i]; if (p) { if (!p.visto) { p.visto = true; if (p.mal) { R.hall.push(p); this.g.audio.sting('bad'); R.a.cara.animo = 'serio' as never; this.texto(p.h!.id === 'glock' ? 'Un arma. Vaya.' : pick(['¿Y esto qué es?', 'Esto se queda aquí.', 'No me diga que es para el dolor de cabeza.'])); } else this.g.audio.ui('hover'); } R.i++; }
    /* la última cosa también se queda un momento a la vista antes de decidir */ if (R.i === R.L.length && p) { R.t = 1.35; this.pinta_(); return; } if (R.i >= R.L.length) { R.fase = 'fin'; this.pinta_(); return this.decide(); } const cada = 2 + Math.round(recelo(barrioDe(this.s.x, this.s.z), R.a.id as PersonId) * 2); if (R.ratos < 3 && R.i % cada === 0) { R.ratos++; R.mira = false; R.t = 2.1 - R.ratos * 0.25; this.g.audio.radio(R.a.s); } else R.t = 1.35; this.pinta_();
  }
  private limpiaManos(R: NonNullable<Policia['R']>) { R.a.tiende = null; R.a.baja = 0; R.a.ojos = null; this.R = null; }
  /** Lo que se hace con lo encontrado: nada, decomiso y multa, o detención. Siempre por las mismas razones. */
  private decide() {
    const R = this.R!, { u, a } = R, s = org.get(), mal = R.L.filter((p) => p.visto && p.mal), n = mal.reduce((t, p) => t + p.n, 0), arma = mal.some((p) => p.h!.id === 'glock'); const fin = (t: string, ops?: Op[]) => this.habla_(a, t, ops ?? [{ text: 'Entendido', main: true, f: () => this.f.cierra() }]); const aguanta = R.aguanta; this.limpiaManos(R);
    if (!mal.length) { heat(-8); u.frio = 200; a.gesture('shrug', 1.6); if (aguanta) this.f.h.hands.pop('El doble fondo ha aguantado', true); return fin(a.id === 'ledesma' ? 'Nada. Circula.' : 'Todo en orden. Gracias por su tiempo.'); }
    const leve = !arma && n <= 2 && s.heat < 32 && !ley().det && R.tension < 1; if (leve) { const m = fine('inspección'); this.quita(mal.map((p) => p.h!)); anotaLey('registro', this.c.sitio_, barrioDe(a.s.x, a.s.z), a.id as PersonId); heat(-6); u.frio = 160; a.gesture('point', 2, [this.s.x, this.s.y + 1, this.s.z]); return fin(`Esto queda intervenido. Y son ${m} € de multa. Hoy no le detengo.`); }
    a.cara.animo = 'serio' as never; fin(arma ? 'Un arma sin licencia. Ponga las manos donde las vea. Queda detenido.' : 'Con esto no puedo mirar a otro lado. Queda detenido.', [{ text: 'No resistirse', main: true, f: () => { this.f.cierra(); void this.detiene(u, a); } }, { text: 'Echar a correr', f: () => { this.f.cierra(); u.e = 'detiene'; u.hecho = 0.6; this.di(u, '¡Quieto! ¡Las manos!'); } }]);
  }
  private quita(L: Hueco[]) { const o = new Set(L.filter((b) => b.o).map((b) => b.o)); const s = org.get(); org.set({ bolsa: s.bolsa.filter((b) => !L.some((q) => q.id === b.id && q.p === b.p && q.q === b.q && q.o === b.o)), mano: -1, orders: s.orders.map((q) => (o.has(q.id) ? { ...q, bolsa: false, state: 'aceptado' as const, made: 0, look: 0, grade: 0 } : q)) }); }
  /** Te has ido a mitad de la inspección. */
  private corta(u: Unidad) { const R = this.R!; const fin = R.fase === 'fin'; this.limpiaManos(R); if (fin) this.suelta(u, 110); else this.sigue(u, '¡Eh! ¡No he terminado!'); }

  // ------------------------------------------------------------------ la detención
  /** Manos arriba, el agente por detrás, y andando. Después, tu casa. */
  async detiene(u: Unidad, a: Actor) {
    if (this.f.cine.on || u.e === 'ajeno') return; this.detenciones++; if (this.R) this.limpiaManos(this.R); if (this.c.conduce) this.c.salta(); const s = this.s, b = this.enPie(u)[1], V = this.c.vec, l = this.c.sitio_, z = barrioDe(s.x, s.z); for (const q of this.U) if (q !== u) this.suelta(q, 80); u.e = 'ajeno'; u.hecho = 0; this.cerco.quita(1); this.f.arma.guarda(); a.para(); a.watch(s); a.tiende = null;
    const C = this.f.cine, yo = () => this.s, el = () => a.s, ang = () => Math.atan2(s.x - a.s.x, s.z - a.s.z); let salida: P2 = { x: s.x, z: s.z }, yaw0 = ang(); for (const g of [0, 0.6, -0.6, 1.3, -1.3, 2.1, -2.1, 3.1]) { const p = { x: s.x + Math.sin(yaw0 + g) * 5.5, z: s.z + Math.cos(yaw0 + g) * 5.5 }; if (V.nav.recto(s, p)) { salida = p; yaw0 += g; break; } } let tras = false;
    const plano = (d: number, f: number) => { let l = 0; return (k: number) => { if (!l) { const q = b && b.visible ? b.s : null, dx = a.s.x - s.x, dz = a.s.z - s.z; l = q && (q.x - (s.x + a.s.x) / 2) * dz - (q.z - (s.z + a.s.z) / 2) * dx > 0 ? -1 : 1; } return deLado(yo, el, l, d, f)(k); }; };
    const L: Plano[] = [
      { t: 2.3, cam: plano(2.9, 36), al: () => { C.mira(el); C.gestoTu('arriba', 30); a.gesture('point', 1.6, [s.x, s.y + 1.2, s.z]); if (b) { b.para(); b.watch(s); b.postura = 'cadera'; } }, di: [{ q: a.id as PersonId, t: 'Las manos donde las vea.', a: 'serio' as never }] },
      { t: 2.2, cam: plano(2.6, 34), al: () => { C.mira(null); this.g.player.face = s.yaw; const y = s.yaw, P = (r: number, g: number) => ({ x: s.x + Math.sin(y + g) * r, z: s.z + Math.cos(y + g) * r }); const g0 = Math.atan2(a.s.x - s.x, a.s.z - s.z) - y, k = Math.sin(g0) >= 0 ? 1 : -1; a.ruta([P(0.95, k * 0.9), P(0.9, k * 1.9), P(0.62, Math.PI)].filter((_, i) => i || Math.abs(Math.atan2(Math.sin(g0), Math.cos(g0))) < 1.2), false, () => { tras = true; a.watch(s); }); }, hasta: () => tras },
      { t: 2.4, cam: rostro(yo, () => ({ ...s, x: s.x + Math.sin(s.yaw) * 2, z: s.z + Math.cos(s.yaw) * 2 }), 1, 1.5, 32, 1.42), al: () => { a.watch(s); }, cada: (t) => { const k = Math.min(1, t / 0.9); if (k > 0.55) C.gestoTu('atras', 30); a.tiende = [s.x + Math.cos(s.yaw) * -0.16 * (1 - k) - Math.sin(s.yaw) * 0.16 * k, s.y + 1.35 - 0.38 * k, s.z + Math.sin(s.yaw) * 0.16 * (1 - k) - Math.cos(s.yaw) * 0.16 * k]; a.tiendeL = t > 1 ? [s.x - Math.sin(s.yaw) * 0.2 + Math.cos(s.yaw) * 0.06, s.y + 1.0, s.z - Math.cos(s.yaw) * 0.2 - Math.sin(s.yaw) * 0.06] : null; if (t > 1) this.pulseras(true); if (t > 1 && !this.esposa) { this.esposa = true; this.g.audio.ratchet(0.6); this.g.audio.ratchet(0.9); } }, di: [{ q: a.id as PersonId, t: 'Queda detenido. Vamos.', a: 'serio' as never }] },
      { t: 3.4, cam: (k) => { const p = s, y = yaw0; return { p: [p.x + Math.cos(y) * 2.3 - Math.sin(y) * (1.4 - k), p.y + 1.55, p.z - Math.sin(y) * 2.3 - Math.cos(y) * (1.4 - k)], l: [p.x, p.y + 1.15, p.z], fov: 40, blur: 0.5 }; }, al: () => { a.watch(null); C.gestoTu('atras', 30); C.camina(salida.x, salida.z); }, cada: () => { this.pulseras(true); const y = s.yaw, x = s.x + Math.cos(y) * -0.34 - Math.sin(y) * 0.5, zz = s.z + Math.sin(y) * 0.34 - Math.cos(y) * 0.5; a.prisa = 1 + Math.min(0.6, D(x - a.s.x, zz - a.s.z)); a.go(x, zz); a.tiende = [s.x - Math.cos(y) * 0.2, s.y + 1.12, s.z + Math.sin(y) * 0.2]; a.tiendeL = null; if (b) b.go(s.x + Math.cos(y) * 0.95 - Math.sin(y) * 0.7, s.z - Math.sin(y) * 0.95 - Math.cos(y) * 0.7); }, sale: 0.9 }];
    this.esposa = false; await C.rueda('detencion', L, () => {}, 'tension' as never); this.pulseras(false); a.tiende = a.tiendeL = null; a.prisa = 1; if (b) b.postura = ''; await this.comisaria(u, a, l, z);
  }
  private esposa = false; private aros: THREE.Group | null = null;
  /** Dos aros y su cadena, en las muñecas de verdad. */
  private pulseras(on: boolean) {
    const C = this.g.crew; if (!on) { if (this.aros) { this.aros.removeFromParent(); this.aros.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); this.aros = null; } return; }
    if (!this.aros) { const g = (this.aros = new THREE.Group()), M = new THREE.MeshStandardNodeMaterial({ color: 0x9a9c9e, metalness: 1, roughness: 0.28 }); for (let i = 0; i < 2; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.0055, 8, 26), M); t.scale.z = 1.9; t.castShadow = true; g.add(t); } const c = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 1, 6), M); g.add(c); this.g.view.scene.add(g); }
    const P = ['L', 'R'].map((l, i) => { const a = C.bones['forearm' + l].getWorldPosition(new THREE.Vector3()), b = C.bones['hand' + l].getWorldPosition(new THREE.Vector3()), d = b.clone().sub(a).normalize(), t = this.aros!.children[i]; b.addScaledVector(d, -0.018); t.position.copy(b); t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d); return b; });
    const c = this.aros.children[2], v = P[1].clone().sub(P[0]), l = v.length(); c.position.copy(P[0]).addScaledVector(v, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); c.scale.y = Math.max(0.01, l - 0.06);
  }
  /** Del calabozo a casa: unas horas menos, los bolsillos vacíos y un papel que lo cuenta. */
  private async comisaria(u: Unidad, a: Actor, l: string, z: ReturnType<typeof barrioDe>) {
    const h0 = hora(), r = pasaPorComisaria(l, z, a.id as PersonId), nombra = (c: (typeof r.cosas)[number]) => ({ img: c.p ?? (c.id === 'paquete' || c.id === 'bulto' ? 'petate' : OBJETOS[c.id as ObjId].model), name: c.p && c.id === 'producto' ? PRODUCTS[c.p as keyof typeof PRODUCTS].name : OBJETOS[c.id as ObjId].name, n: c.n }); const min = org.get().min; org.set({ min: Math.min(Math.max(min, DIA - 45), min + 190) }); void h0;
    await this.f.escena(null, () => {}, { top: 'Comisaría de Villagrís', title: 'Unas horas después', note: BARRIOS[z].name }, 1.4); this.suelta(u, 200); ui.set({ parte: { dinero: r.dinero, cosas: r.cosas.map(nombra), lugar: l, veces: ley().det, guardado: org.get().guardado } }); this.g.audio.papel();
  }
}
void esPolicia; void AGENTES; void THREE;
