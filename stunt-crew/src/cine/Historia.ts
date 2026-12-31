import * as THREE from 'three/webgpu';
import { ui } from '../game/state';
import { BARRIOS, contact, LEVELS, NAMES, PersonId, PlaceId, PROPERTIES, PropertyId } from '../org/catalog';
import { apunta, euro, has, heat, hito, isMirror, levelOf, org, pide, tell } from '../org/org';
import { G, groups, RAPIER } from '../physics/Physics';
import type { P3 } from '../player/PlayerController';
import { LineCar } from '../play/Car';
import { Actor, alOido, figura } from '../play/Cast';
import type { Flow, Op } from '../play/Flow';
import { Frase, grua, hombro, orbita, pareja, Plano, rostro, Toma } from './Cine';

const via = (P: [number, number][]) => new THREE.CatmullRomCurve3(P.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'catmullrom', 0.2);
/** Dónde para Rafa: el bar por la mañana, el taller por la tarde y otra vez el bar. */
export const RAFA: [number, number, number, number][] = [[8, -71.6, -14.6, 2.9], [13, -30.6, -2.8, 2.9], [19, -77.6, -14.6, 2.9]];
/** Los escenarios de cada compra: desde dónde se enseña. */
const VISTA: Partial<Record<PropertyId, [P3, P3, P3]>> = { garaje: [[-20, 5.5, 29.5], [-24.5, 2.6, 26.5], [-30, 1.6, 19]], puesto: [[-12.5, 4.6, -16], [-16.5, 2.4, -19.2], [-20.5, 1.3, -24.6]], caseta: [[17, 6.5, 80], [11, 2.8, 77.6], [5.4, 1.7, 70]], lavanderia: [[-50, 6.4, -7.6], [-56.6, 2.6, -9.4], [-62.6, 2, -17]], nave: [[24, 10, 60], [14, 3, 54], [6, 3, 44]] };
interface Paso { n: string; si: () => boolean; f: () => void }

/** La historia: la llegada, el amigo que te echa una mano y lo que va pasando después según cómo te vaya y lo que decidas. */
export class Historia {
  private cola: Paso[] = []; private seg = 0; private libre = 0; private auto: { car: LineCar; v: number; quita: (() => void)[] } | null = null; private oido: THREE.Object3D | null = null; private porVer: PropertyId[] = []; private quieto = 0;
  constructor(private f: Flow) {}
  private get g() { return this.f.g; } private get cine() { return this.f.cine; } private get s() { return this.g.player.s; }
  private tu = () => this.s; private a = (id: PersonId) => () => this.f.cast[id]!.s;
  /** El coche de una escena, para que el tráfico lo respete. */
  get coche() { return this.auto?.car.pos ?? null; }

  // ------------------------------------------------------------------ la llegada
  async llegada() {
    const g = this.g, f = this.f; while (ui.get().entering) await new Promise((r) => setTimeout(r, 60)); if (org.get().met || !f.ready || ui.get().screen !== 'play') return; org.set({ money: 20 }); let salta = false;
    const acaba = () => { const s = org.get(); org.set({ met: true, money: s.day === 1 && !s.done ? Math.max(s.money, 140) : s.money }); apunta('llegada'); };
    await f.escena('casa', async () => { await f.traer(['rafa']); await this.taxi(); }, { top: 'Villagrís', title: 'Un sitio nuevo', note: 'Nadie te conoce. Todavía' }, 0.6); if ((f.phase as string) !== 'mundo') return;
    const R = f.cast.rafa!, C = this.auto!.car, tu = this.tu, ra = this.a('rafa'), d = C.auto.d; R.suelo = true; R.put(-55.5, 0.16, -5.1, -Math.PI / 2); R.prop ??= this.movil();
    const lado = (fx: number, dx: number, y: number, mx: number, md: number, my: number, fov: number, o: Partial<Toma> = {}) => (): Toma => { const p = C.root.position, w = C.yaw, F = [Math.sin(w), Math.cos(w)], D = [-F[1], F[0]]; return { p: [p.x + F[0] * fx + D[0] * dx, y, p.z + F[1] * fx + D[1] * dx], l: [p.x + F[0] * mx + D[0] * md, my, p.z + F[1] * mx + D[1] * md], fov, libre: true, ...o }; };
    const tono = () => g.audio.loop('phone', 0.16), calla = () => g.audio.loop('phone', 0);
    await this.cine.rueda('llegada', [
      { t: 7.2, entra: 1, rotulo: ['Villagrís', 'Ocho de la mañana'], al: () => { C.warp(1); this.auto!.v = 8.5; }, cam: grua([-141, 19, -11.5], [-124, 7.2, -11], [-104, 3, -10], [-84, 2.4, -9.6], 44, { libre: true, blur: 0.1 }) },
      { t: 4.6, al: () => { C.warp(22); this.auto!.v = 8.5; }, cam: grua([-93.4, 1.1, -14.6], [-92.6, 1.5, -14.9], [-112, 1.1, -8], [-70, 1.2, -8.6], 36, { blur: 0.4 }) },
      { t: 5.4, al: () => { C.warp(20); this.auto!.v = 6.4; }, cam: lado(d.asiento[0] + 1.25, 1.85, 1.32, d.asiento[0] + 0.1, d.asiento[2] * 0.9, 1.12, 30, { blur: 1 }), di: [{ q: 'tu', t: 'Una bolsa, veinte euros y un número de teléfono. He empezado con menos.' }] },
      { t: 4.4, al: () => { C.warp(37); this.auto!.v = 7; this.auto!.v = -1; }, cam: grua([-64.5, 1.5, -13.6], [-66.8, 1.45, -12.6], [-84, 1, -8], [-73.4, 1.1, -6.6], 38, { blur: 0.4 }), hasta: () => C.v < 0.05, sale: 0.25 },
      { t: 3.6, entra: 1, al: () => { g.audio.puerta(true, C.pos); this.apea(); this.cine.camina(-73.1, -5.3); this.auto!.v = 7; }, cam: grua([-69.6, 1.3, -11.6], [-70.4, 1.5, -10.4], [-73.2, 1.1, -6], [-73.2, 1.25, -5.3], 36), cada: (t) => { if (t > 1.9) this.cine.mira(() => ({ x: -73.4, z: 5 })); } },
      { t: 2.6, al: () => { tono(); this.cine.mira(() => ({ x: -72.4, z: -20 })); }, cada: (t) => { if (t > 1.2) this.cine.llamada = true; }, cam: (u) => ({ p: [-72.9 + u * 0.2, 1.62, -7.15], l: [-73.1, 1.5, -5.3], fov: 30, blur: 1 }) },
      { t: 2, al: () => { calla(); this.cine.llamada = true; R.go(-66.5, -5.1); R.gesture('llama', 40); }, cam: () => { const r = R.s; return { p: [r.x - 1.7, 1.56, -5.75], l: [r.x + 0.1, 1.55, -5.1], fov: 32, blur: 1 }; }, di: [{ q: 'rafa', t: 'Dime que ya has llegado.', g: 'llama', a: 'alegre' }] },
      { t: 2, cam: (u) => ({ p: [-72.8 + u * 0.15, 1.58, -6.85], l: [-73.1, 1.5, -5.3], fov: 34, blur: 1 }), di: [{ q: 'tu', t: 'Acabo de bajarme. Hay un bar, una lavandería y una puerta que ha visto tiempos mejores.' }] },
      { t: 2, al: () => { R.go(-71.85, -5.25); R.gesture('llama', 3.4); }, cam: grua([-75.5, 1.62, -5.5], [-75.1, 1.6, -5.6], [-68, 1.45, -5.2], [-71, 1.45, -5.2], 36, { blur: 0.8 }), di: [{ q: 'rafa', t: 'Esa puerta es la tuya. No te muevas, que ya te veo.', g: 'llama', a: 'alegre' }], cada: (t) => { if (t > 2) { this.cine.llamada = false; this.cine.mira(ra); } }, hasta: () => !R.busy },
      { t: 2.4, al: () => { this.cine.mira(ra); R.watch(this.s); if (R.prop) { R.prop.visible = false; R.prop = null; } R.gesture('hail', 1.6); this.cine.gestoTu('hail', 1.4); }, cam: pareja(tu, ra, 1, 2.7, 34) },
      ...this.dialogo('rafa', -1, [
        { q: 'rafa', t: 'Nueve años sin verte y sigues viajando con una sola bolsa.', a: 'alegre' }, { q: 'tu', t: 'Lo demás no cabía. O no era mío.' }, { q: 'rafa', t: 'Aquí nadie va a preguntarte de dónde vienes. Preguntan qué sabes hacer.', a: 'serio', g: 'shrug' }, { q: 'tu', t: 'Me hablaste de un trabajo.', a: 'duda' }, { q: 'rafa', t: 'Te hablé de una trastienda, unas macetas y una clienta que paga al contado. No es mucho. Es un principio.', g: 'point', al: [-73.9, 1.4, -4] }]),
      { t: 3.2, al: () => { f.pasa(R, g.studio.make('llavero'), false, 0.5); f.paga(R, 120, false, 2.6); }, cam: (u) => { const s = this.s, r = R.s, mx = (s.x + r.x) / 2, mz = (s.z + r.z) / 2; return { p: [mx + 0.3, 1.5 - u * 0.06, mz - 1.15], l: [mx, 1.16, mz], fov: 40, blur: 1 }; }, di: [{ q: 'rafa', t: 'Las llaves. Y ciento veinte, para que comas esta semana.' }], cada: (t) => { if (t > 3 && org.get().money < 140) { org.set({ money: 140 }); } } },
      ...this.dialogo('rafa', 1, [{ q: 'tu', t: 'Te lo devolveré.', a: 'serio' }, { q: 'rafa', t: 'Ya lo sé. Por eso te lo doy. Ven, que te lo enseño.', a: 'alegre' }]),
      { t: 2.2, sale: 0.5, al: () => { this.cine.mira(null); this.cine.camina(-73.8, -4.9); R.go(-73.2, -4.9); R.watch({ x: -73.9, z: 0 }); }, cam: grua([-71.5, 1.7, -10.4], [-71.5, 2.3, -11.6], [-73.4, 1.3, -5], [-73.7, 1.9, -4], 38) },
    ], (q) => { salta = q; calla(); this.quitaTaxi(); if (this.s.mode === 'seat') g.player.seat(false); g.audio.puerta(); }, 'llegada');
    // dentro
    const R2 = async () => { await f.traer(['rafa']); const r = f.cast.rafa!, E = f.base!.P.entrada; r.suelo = false; if (!salta) { r.put(E.x + 1.9, 0, E.z + 0.7, -Math.PI / 2); } };
    if (salta) acaba(); await f.escena(null, R2); if ((f.phase as string) !== 'base') { acaba(); return; } if (salta) { this.despedida(); return; }
    const r = f.cast.rafa!, V = f.base!.P; this.s.yaw = V.entrada.yaw;
    await this.cine.rueda('trastienda', [
      { t: 3.4, entra: 1, al: () => { this.cine.camina(-4.9, 0.9); r.go(-2.6, 1.7, false, () => r.watch(this.s)); }, cam: grua([2.6, 2.3, 3.4], [1.5, 1.9, 3.1], [-4.5, 1.1, 0.6], [-3.8, 1.2, 1], 46, { blur: 0.3 }), di: [{ q: 'rafa', t: 'El de antes se marchó sin avisar. Dejó plantas, una mesa y un armario.', g: 'point', al: [-3.7, 1, -0.1] }] },
      { t: 3, al: () => this.cine.mira(() => ({ x: -3.7, z: -0.6 })), cam: grua([-2.2, 1.5, 0.9], [-2.9, 1.3, 1], [-3.7, 0.75, -0.1], [-3.8, 0.75, -0.1], 36, { blur: 0.9 }), di: [{ q: 'rafa', t: 'Una está casi a punto. Lo que salga de ahí, lo preparas y lo entregas.' }] },
      ...this.dialogo('rafa', 1, [{ q: 'rafa', t: 'Remedios lleva la sala de juego. Te escribirá hoy. Si quedas bien con ella, los demás vendrán solos.', a: 'serio' }, { q: 'tu', t: '¿Y si quedo mal?', a: 'duda' }, { q: 'rafa', t: 'Entonces no nos conocemos.', a: 'serio' }, { q: 'rafa', t: 'Es broma. Más o menos. Paro casi siempre por el bar de Marga. Lo que hagas con esto es cosa tuya.', a: 'alegre', g: 'shrug' }]),
      { t: 3.4, al: () => { r.gesture('wave', 1.4); r.watch(null); r.go(V.entrada.x + 0.5, V.entrada.z, false); this.cine.mira(this.a('rafa')); }, cada: (t) => { if (t > 2.6 && r.visible) { r.hide(); g.audio.puerta(); } }, cam: () => { const s = this.s; return { p: [s.x + 1.5, 1.72, s.z + 0.95], l: [V.entrada.x + 0.6, 1.25, V.entrada.z], fov: 42, blur: 0.4 }; } },
    ], () => { r.hide(); acaba(); this.despedida(); });
  }
  /** Lo que queda en el móvil después de verse, para quien se salte la escena también. */
  private despedida() { if (hito('rafa:hola')) return; apunta('rafa:hola'); tell('rafa', 'Me alegro de tenerte cerca. Si te aburres o te metes en un lío, estoy en la puerta de La Gamba.'); }
  /** Plano y contraplano: cada frase, con la cámara en quien habla. */
  private dialogo(id: PersonId, lado: number, F: Frase[]): Plano[] {
    const tu = this.tu, el = this.a(id), B = { l: lado }, alto = (mio: boolean) => (mio ? this.g.crew : this.f.cast[id]!.model).rest.head.y; let k = 0;
    return F.map((q, i) => { const mio = q.q === 'tu', lejos = k++ % 3 === 1; return { t: 1.2, cam: (u) => { const l = B.l, h = alto(mio); return (lejos ? (mio ? hombro(tu, el, -l) : hombro(el, tu, l)) : mio ? rostro(tu, el, -l, 1.15, 29, h) : rostro(el, tu, l, 1.15, 29, h))(u); }, di: [q], al: () => { if (!lado && !i) B.l = this.lado(tu(), el()); this.cine.mira(el); this.f.cast[id]?.watch(this.s); } }; });
  }
  /** De qué lado de dos personas hay más sitio para la cámara: 1 o -1. */
  private lado(a: { x: number; y: number; z: number }, b: { x: number; z: number }) { const l = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.z - a.z) / l, dz = -(b.x - a.x) / l, o = { x: (a.x + b.x) / 2, y: a.y + 1.45, z: (a.z + b.z) / 2 }, libre = (k: number) => { const q = this.g.ph.world.castRay(new RAPIER.Ray(o, { x: dx * k, y: 0, z: dz * k }), 5, true, undefined, groups(G.PLAYER, G.WORLD)); return q ? q.timeOfImpact : 5; }; return libre(1) >= libre(-1) ? 1 : -1; }
  private movil() { const m = this.g.studio.make('movil'); m.visible = false; this.g.view.scene.add(m); return m; }
  /** El coche que te trae, con quien conduce y contigo detrás del cristal. */
  private async taxi() {
    const g = this.g, car = new LineCar(g.ph, g.studio, 'berlina', 'blanco', via([[-129, -7.9], [-100, -7.9], [-73, -7.7], [-40, -7.9], [20, -7.9]])); this.f.h.fx.group.add(car.root); car.warp(2); this.auto = { car, v: 0, quita: [] }; const m = await figura(4); if (m) car.auto.sienta(m); g.player.seat(true); this.auto.quita.push(car.auto.sienta(g.crew, -1)); this.f.mundo?.despeja(-140, -50);
  }
  /** Se baja: deja de estar sentada en el coche y aparece junto a su puerta. */
  private apea() { const A = this.auto; if (!A) return; for (const q of A.quita) q(); A.quita = []; const c = A.car, p = this.g.player; p.seat(false); p.teleport(c.pos.x - 0.3, 0.2, c.pos.z + 1.75, 0); this.g.anim.reset(); }
  private quitaTaxi() { const A = this.auto; if (!A) return; this.auto = null; this.g.audio.loop('engine', 0); for (const q of A.quita) q(); this.f.h.fx.group.remove(A.car.root); A.car.dispose(); }

  // ------------------------------------------------------------------ lo que va pasando
  /** Se puede interrumpir: ni conversación, ni móvil, ni nada entre manos. */
  private get ocio() { const f = this.f, u = ui.get(); return f.ready && !f.ocupado && !this.cine.on && ['base', 'mundo'].includes(f.phase) && u.screen === 'play' && !u.entering && !u.card && !u.dialogo && !u.phone && !u.bolsa && !u.recibo && !f.h.hands.on && !f.h.at && !this.g.player.held && this.s.mode === 'ground' && f.mundo?.ley !== 'persigue' && f.mundo?.ley !== 'alto' && !f.mundo?.reto && !f.base?.visita && !f.base?.alerta; }
  tick(dt: number) {
    const A = this.auto; if (A) { const c = A.car, meta = A.v < 0 ? Math.max(0, Math.min(7, (55.6 - c.s) * 0.95)) : A.v; if (c.s < c.length - 2) c.step(A.v < 0 && c.s > 55.4 ? 0 : meta, 6); this.g.audio.loop('engine', this.cine.on ? 0.03 + c.v * 0.004 : 0, 0.2 + c.v * 0.03); }
    if (this.cine.on) return; this.quieto = this.ocio ? this.quieto + dt : 0; this.libre -= dt; if (this.quieto < 0.7) return; const p = this.cola.findIndex((q) => q.si()); if (p >= 0) { const [q] = this.cola.splice(p, 1); this.quieto = 0; q.f(); return; }
    if (isMirror() || (this.seg += dt) < 2) return; this.seg = 0; if (this.libre <= 0) this.guion();
  }
  pinta(k: number, dt: number) {
    this.auto?.car.render(k, dt); const on = this.cine.on && this.cine.llamada; if (!on && !this.oido) return; const o = (this.oido ??= this.movil()), r = this.g.crew.root; o.visible = on; if (on) alOido(o, this.g.crew, { x: r.position.x, y: r.position.y, z: r.position.z, yaw: r.rotation.y }); }
  private en(f: 'mundo' | 'base' | '', n: string, h: () => void) { if (!this.cola.some((q) => q.n === n)) this.cola.push({ n, si: () => !f || this.f.phase === f, f: h }); }
  /** Lo que toca según el día, la fama y lo que se haya decidido. Nunca dos cosas seguidas. */
  private guion() {
    const s = org.get(), L = levelOf(s.rep), dia = (h: string) => +(s.hitos.find((q) => q.startsWith(h + '@'))?.split('@')[1] ?? 0), pon = (h: string) => apunta(h, `${h}@${s.day}`); if (!s.met) return;
    if (!hito('julia') && s.done >= 2 && s.day >= 2 && !s.staff.some((w) => w.id === 'julia')) { if (!hito('julia:cita')) { pon('julia:cita'); this.escribe('rafa', 'Hay alguien a quien deberías conocer. Conduce mejor que habla. Por la tarde estamos en el taller de Tono.'); } if (this.f.phase === 'mundo' && this.cerca('rafa', 7) && (s.min >= 300 && s.min < 660)) { apunta('julia'); this.juliaEscena(); return; } }
    if (!hito('rueda') && L >= 1 && s.day >= 3) { if (!hito('rueda:aviso')) { pon('rueda:aviso'); this.escribe('rafa', 'Ha venido uno preguntando por ti. Traje caro, manos de no haber trabajado nunca. Ten cuidado.'); return; } if (s.day > dia('rueda:aviso') && this.f.phase === 'mundo' && this.junto(-73.9, -4.7, 9)) { apunta('rueda', `rueda@${s.day}`); void this.ruedaEscena(); return; } }
    if (hito('rueda:no') && !hito('rueda:golpe') && s.day > dia('rueda') && this.f.phase === 'base') { apunta('rueda:golpe'); this.golpe(); return; }
    if (hito('rueda') && !hito('deuda') && L >= 2 && s.day >= dia('rueda') + 2) { if (!hito('deuda:cita')) { pon('deuda:cita'); this.escribe('rafa', '¿Puedes pasarte a verme? No es para escribirlo aquí.'); } return; }
    if (hito('rueda') && !hito('final') && L >= 4) { if (!hito('final:cita')) { pon('final:cita'); this.escribe('rueda', 'Tenemos que hablar. En la punta del espigón, cuando anochezca. Sin compañía.'); } if (this.f.phase === 'mundo' && this.junto(24, 76, 9) && s.min >= 660) { apunta('final'); void this.finalEscena(); return; } }
    if (hito('llegada') && s.day > 1 && !s.hitos.includes('dia' + s.day)) { org.set({ hitos: [...s.hitos.filter((h) => !/^dia\d/.test(h)), 'dia' + s.day] }); const N = this.noticia(); if (N && s.day % 2 === 0) { this.libre = 60; tell('rafa', N); this.g.audio.sting('message'); } }
  }
  private noticia() { const s = org.get(), L = levelOf(s.rep); const P = [s.heat > 45 ? 'Se habla demasiado de ti. Un par de días tranquilos no te harían daño.' : '', s.control ? `Ledesma tiene a su gente en ${BARRIOS[s.control].name}. Da un rodeo.` : '', L < 1 ? 'Amparo no hace preguntas. Si te falta algo de herramienta, empieza por su ferretería.' : '', !s.coches.length ? 'Andar está bien, pero Bruno tiene un coche barato que todavía arranca.' : '', s.money > 1500 && !s.guardado ? 'No lleves tanto dinero encima. Para algo tienes un cajón con llave en casa.' : '', L >= 2 && !has('nave') ? 'La trastienda se te está quedando pequeña. En el polígono hay una nave vacía.' : '', 'Anoche se bebió a tu salud en La Gamba. Pagué yo, no te acostumbres.', 'Me han dicho que lo tuyo gusta. Lo digo yo, que no me gusta nada.'].filter(Boolean); return P[s.day % P.length]; }
  private escribe(id: PersonId, t: string) { this.libre = 25; tell(id, t); this.g.audio.sting('message'); }
  private junto(x: number, z: number, r: number) { return Math.hypot(this.s.x - x, this.s.z - z) < r; }
  private cerca(id: PersonId, r: number) { const a = this.f.cast[id]; return !!a?.visible && !a.caido && Math.hypot(a.s.x - this.s.x, a.s.z - this.s.z) < r; }

  // ------------------------------------------------------------------ escenas
  private espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
  /** Coloca a alguien delante de quien juega, donde quepa. */
  private delante(a: Actor, d = 1.7, giro = 0) { const s = this.s, y = s.yaw + giro, L = this.f.mundo?.hueco(s, y, d) ?? { x: s.x + Math.sin(y) * d, z: s.z + Math.cos(y) * d }; a.put(L.x, this.f.mundo ? 0.16 : 0, L.z, Math.atan2(s.x - L.x, s.z - L.z)); a.suelo = !!this.f.mundo; a.watch(s); }
  private juliaEscena() {
    void (async () => { const f = this.f; await f.traer(['julia', 'rafa']); if (!this.ocio) { org.set({ hitos: org.get().hitos.filter((h) => h !== 'julia') }); return; } const J = f.cast.julia!, R = f.cast.rafa!, ju = this.a('julia'), ra = this.a('rafa'), tu = this.tu; J.suelo = true; if (!J.visible || Math.hypot(J.s.x - R.s.x, J.s.z - R.s.z) > 5) { const h = f.mundo!.hueco(R.s, R.s.yaw + 1.2, 1.7); J.put(h.x, 0.16, h.z, 0); }
      await this.cine.rueda('julia', [
        { t: 2.6, al: () => { this.cine.mira(ra); R.watch(this.s); J.watch(this.s); R.gesture('hail', 1.5); }, cam: (u) => pareja(tu, ra, this.lado(this.s, R.s), 3, 38)(u) }, ...this.dialogo('rafa', 0, [{ q: 'rafa', t: 'Mira quién ha encontrado el taller. Te presento a Julia.', a: 'alegre', g: 'point', al: [J.s.x, 1.3, J.s.z] }]),
        { t: 2.8, rotulo: ['Julia', 'Conductora'], al: () => { this.cine.mira(ju); J.gesture('cross', 6); }, cam: (u) => rostro(ju, tu, -1, 1.7 - u * 0.4, 30, J.model.rest.head.y)(u) },
        ...this.dialogo('julia', 0, [{ q: 'julia', t: 'Diez años de reparto nocturno. Nunca me han parado dos veces en el mismo sitio.', a: 'serio' }, { q: 'tu', t: '¿Y por qué lo dejaste?', a: 'duda' }, { q: 'julia', t: 'Porque dejaron de pagarme. Tú paga y no habrá sorpresas.', g: 'shrug' }]), ...this.dialogo('rafa', 0, [{ q: 'rafa', t: 'Le debo un favor, así que te hace precio. La mitad por empezar.', a: 'alegre' }]),
      ], () => { J.gesture('wave', 1.2); f.toast('Julia', `Contratarla te cuesta ahora ${euro(110)}`, 'Contacto nuevo'); }); })();
  }
  private async ruedaEscena() {
    const f = this.f; await f.traer(['rueda']); if (!this.ocio) { org.set({ hitos: org.get().hitos.filter((h) => !/^rueda(@|$)/.test(h)) }); return; } const D = f.cast.rueda!, ru = this.a('rueda'); this.delante(D, 2); D.gesture('cross', 5);
    await this.cine.rueda('rueda', [
      { t: 2.8, rotulo: ['Damián Rueda', 'Prestamista'], al: () => this.cine.mira(ru), cam: (u) => { const s = D.s, k = 2.5 - u * 0.9; return { p: [s.x + Math.sin(s.yaw + 0.35) * k, 1.0 + u * 0.35, s.z + Math.cos(s.yaw + 0.35) * k], l: [s.x, 1.5, s.z], fov: 34, blur: 1 }; } },
      ...this.dialogo('rueda', 0, [{ q: 'rueda', t: 'Buena puerta. La vendí yo dos veces.', a: 'serio' }, { q: 'tu', t: '¿Nos conocemos?', a: 'duda' }, { q: 'rueda', t: 'Yo a ti, sí. Vendes en mi barrio, y en mi barrio se paga por trabajar.', a: 'serio', g: 'point', al: [this.s.x, 1.1, this.s.z] }, { q: 'rueda', t: 'No es nada personal. Es una costumbre.', g: 'shrug' }]),
    ], () => this.opciones('rueda', 'Doscientos hoy y no vuelves a verme. O una parte cada noche, y además te cubro con quien haga falta. Tú eliges.', [
      { text: 'Pagarle y zanjarlo', precio: euro(200), off: org.get().money < 200, note: org.get().money < 200 ? 'No llevas tanto encima' : '', f: () => { if (!pide({ t: 'gasto', label: 'Damián Rueda', n: 200 })) return; f.paga(D, 200); apunta('rueda:pagado'); this.remata(D, 'Así da gusto. Que te vaya bien.', 'hail'); } },
      { text: 'Darle una parte cada noche', note: '25 € al día. Bajan las sospechas', f: () => { apunta('rueda:pacto'); heat(-15); this.remata(D, 'Has entendido cómo funciona esto. Somos socios.', 'hail'); } },
      { text: 'Decirle que no', note: 'No se lo va a tomar bien', f: () => { apunta('rueda:no'); this.remata(D, 'Una lástima. Cierra bien la puerta esta noche.', 'point'); } }]), 'tension');
  }
  private opciones(id: PersonId, t: string, ops: Op[]) { const a = this.f.cast[id]!; this.f.mundo ? this.f.mundo.con_(id, t, ops, a) : this.f.charla(NAMES[id].name, NAMES[id].nick, t, ops); }
  /** Última frase, y se marcha andando. */
  private remata(a: Actor, t: string, g: 'hail' | 'point' | 'wave' | 'shrug') { const id = a.id as PersonId; a.gesture(g, 1.6, [this.s.x, 1.1, this.s.z]); this.opciones(id, t, [{ text: 'Seguir', main: true, f: () => { this.f.cierra(); this.marcha(a); } }]); }
  private marcha(a: Actor) { const M = this.f.mundo; if (!M) { a.hide(); return; } M.seVa(a); }
  /** No pagar tuvo consecuencias: entraron de noche. */
  private golpe() {
    const s = org.get(), stock = { ...s.stock }; let n = 0; for (const k of Object.keys(stock)) while (stock[k] > 0 && n < 5) { stock[k]--; n++; } org.set({ stock }); const b = this.f.base!, E = b.P.entrada, v = b.P.v; this.g.audio.puerta();
    void this.cine.rueda('golpe', [{ t: 3.4, entra: 1, rotulo: ['Alguien ha entrado', 'De madrugada'], cam: grua([E.x + 3.6, 2.2, E.z + 1.6], [E.x + 2.6, 1.6, E.z + 1], [E.x, 1.1, E.z], [E.x, 1.1, E.z], 42) }, { t: 3.2, cam: grua([v.x + 2.6, 1.9, v.z + 3], [v.x + 1.6, 1.6, v.z + 2.4], [v.x, 1, v.z], [v.x + 1.4, 1, v.z], 40), di: [{ q: 'tu', t: n ? 'Han sabido qué buscar. Falta género, y la puerta está forzada.' : 'No se han llevado nada. Querían que supiera que pueden entrar.', a: 'enfado' }] }], () => { this.f.toast('Un aviso de Rueda', n ? `Faltan ${n} unidades del almacén` : 'No había nada que llevarse', 'Han entrado'); tell('rafa', 'Me he enterado de lo de anoche. Ese no olvida. Decidas lo que decidas, avísame.'); }, 'tension');
  }
  /** Rafa, cuando se le busca. */
  rafa() {
    const s = org.get(), M = this.f.mundo!, R = this.f.cast.rafa!; if (hito('deuda:cita') && !hito('deuda')) { void this.deudaEscena(); return; } const vuelve = (t: string) => M.con_('rafa', t, [{ text: 'Volver', f: () => this.rafa() }, M.adios('rafa', 'Nos vemos')]);
    const ops: Op[] = [{ text: '¿Algún consejo?', f: () => vuelve(this.consejo()) }, { text: '¿Conoces a alguien?', f: () => vuelve(M.presentado()) }]; if (s.money + s.guardado < 20 && !hito('prestamo' + s.day)) ops.unshift({ text: 'Ando sin dinero', precio: '+' + euro(40), main: true, f: () => { apunta('prestamo' + s.day); pide({ t: 'ingreso', label: 'Rafa te presta', n: 40, rep: 0 }); this.f.paga(R, 40, false); vuelve('Toma. Y come algo, que tienes mala cara.'); } });
    if (hito('deuda:pagada')) ops.push({ text: '¿Cómo lo llevas?', f: () => vuelve('Durmiendo de noche, por primera vez en meses. No se me olvida lo que hiciste.') }); if (hito('deuda:no')) ops.push({ text: 'Sobre lo del dinero…', f: () => vuelve('Déjalo. Lo arreglé vendiendo la moto. Cada uno hace lo que puede.') });
    M.con_('rafa', hito('deuda:no') ? 'Hola. Dime.' : ['¿Cómo va esa trastienda?', 'Siéntate, que hoy invita la casa. Es mentira.', 'Te veo mejor cara que cuando llegaste.'][s.day % 3], [...ops, M.adios('rafa', 'Nos vemos')]);
  }
  private consejo() { const s = org.get(), P = [s.done < 1 ? 'Lo primero, Remedios. Contesta al móvil, prepara lo que pida y llévaselo en mano.' : '', s.done > 0 && s.muebles.every((m) => m.k !== 'cajonera' && m.k !== 'rack') ? 'Compra una estantería antes de que no te quepa nada. Por el móvil te la llevan.' : '', !s.machines.dosificadora && levelOf(s.rep) >= 1 ? 'Ya te toca una dosificadora. Los polvos se mueven mejor de noche.' : '', !s.staff.length && s.done > 3 ? 'No puedes hacerlo todo. Teo anda por la plaza y cobra poco.' : '', s.heat > 35 ? 'Baja el ritmo. O pásate por la lavandería, que Yoli hace milagros con el efectivo.' : '', 'Trata bien a quien repite. Un cliente fijo vale por diez que pasan.', 'No lleves encima lo que no vayas a vender hoy. Si te paran, lo pierdes.'].filter(Boolean); return P[Math.floor(s.min / 37 + s.day) % P.length]; }
  private async deudaEscena() {
    const f = this.f, R = f.cast.rafa!, ra = this.a('rafa'); apunta('deuda');
    await this.cine.rueda('deuda', [{ t: 2.6, al: () => { this.cine.mira(ra); R.watch(null); R.gesture('facepalm', 3); }, cam: orbita(ra, 1.1, 0.7, 2.3, 1.5, 36) }, ...this.dialogo('rafa', 0, [{ q: 'rafa', t: 'No quería contártelo así. Le debo dinero a Rueda.', a: 'serio' }, { q: 'tu', t: '¿Desde cuándo?', a: 'sorpresa' }, { q: 'rafa', t: 'Desde antes de que llegaras. Con ese dinero pagué el alquiler de tu trastienda.', a: 'duda', g: 'shrug' }, { q: 'tu', t: '¿Cuánto?', a: 'serio' }, { q: 'rafa', t: 'Cuatrocientos. Para el viernes. No te pido nada. Solo quería que lo supieras por mí.', a: 'serio' }])], () => this.opciones('rafa', 'Di algo, anda. Lo que sea.', [
      { text: 'Pagar su deuda', precio: euro(400), main: true, off: org.get().money < 400, note: org.get().money < 400 ? 'No llevas tanto encima' : 'No lo va a olvidar', f: () => { if (!pide({ t: 'gasto', label: 'La deuda de Rafa', n: 400 })) return; f.paga(R, 400); apunta('deuda:pagada'); pide({ t: 'ingreso', label: 'Se corre la voz', n: 0, rep: 25 }); this.opciones('rafa', 'Nadie había hecho esto por mí. Nadie. Si alguna vez necesitas algo, no lo pidas: dímelo.', [f.mundo!.adios('rafa', 'Estamos en paz')]); } },
      { text: 'Yo hablo con Rueda', note: hito('rueda:pacto') ? 'Sois socios' : 'Se enterará media ciudad', f: () => { const socio = hito('rueda:pacto'); apunta('deuda:hablada'); if (!socio) heat(12); this.opciones('rafa', socio ? 'Si te hace caso a ti, me lo creo. Gracias.' : 'Con ese no se habla. Pero gracias. Ten cuidado, ¿vale?', [f.mundo!.adios('rafa', 'Descansa')]); f.h.after(20, () => tell('rueda', socio ? 'Lo de tu amigo queda olvidado. Entre socios no se cuentan esas cosas.' : 'Tu amigo tiene suerte de tenerte. La deuda ahora es tuya. No hay prisa.')); } },
      { text: 'No puedo ayudarte', f: () => { apunta('deuda:no'); this.opciones('rafa', 'Ya. Lo entiendo. Me buscaré la vida.', [f.mundo!.adios('rafa', 'Lo siento')]); } }]));
  }
  private async finalEscena() {
    const f = this.f; await f.traer(['rueda', 'rafa']); if (!this.ocio) { org.set({ hitos: org.get().hitos.filter((h) => h !== 'final') }); return; } const D = f.cast.rueda!, R = f.cast.rafa!, ru = this.a('rueda'), tu = this.tu, fiel = !hito('deuda:no'); this.delante(D, 2.2); D.watch({ x: 24, z: 120 }); if (fiel) R.hide();
    await this.cine.rueda('espigon', [
      { t: 5, entra: 1, rotulo: ['El espigón', 'Sin compañía'], al: () => this.cine.mira(ru), cam: grua([40, 9, 96], [31, 4, 88], [24, 1, 78], [D.s.x, 1.3, D.s.z], 40, { libre: true, blur: 0.2 }) }, ...this.dialogo('rueda', 0, [{ q: 'rueda', t: 'Hace nada dormías entre macetas. Ahora me preguntan a mí por ti.', a: 'serio' }, { q: 'tu', t: 'Has pedido que viniera solo para eso.', a: 'duda' }, { q: 'rueda', t: 'He pedido que vinieras para vender. Estoy mayor, y tú no te cansas.', g: 'shrug' }]),
      ...(fiel ? [{ t: 3.4, al: () => { const h = f.mundo!.hueco(this.s, this.s.yaw + 2.2, 4.5); R.suelo = true; R.put(h.x, 0.16, h.z, 0); const c = f.mundo!.hueco(this.s, this.s.yaw + 1.7, 1.5); R.go(c.x, c.z, false, () => R.watch(D.s)); }, cam: (u) => pareja(tu, this.a('rafa'), this.lado(this.s, R.s), 3.4, 40)(u), di: [{ q: 'rafa', t: 'Dije que iba a dejarlo estar. Mentí.', a: 'serio' }] } as Plano] : []),
    ], () => this.opciones('rueda', 'Mi cartera de clientes, mi despacho y mi silencio. Tres mil. O seguimos como siempre, tú mirando a la espalda y yo al reloj.', [
      { text: 'Comprar lo suyo', precio: euro(3000), main: true, off: org.get().money < 3000, note: org.get().money < 3000 ? 'No llevas tanto encima' : 'Los clientes pagan más por todas partes', f: () => { if (!pide({ t: 'gasto', label: 'El negocio de Rueda', n: 3000 })) return; f.paga(D, 3000); apunta('final:compra'); org.set({ barrios: Object.fromEntries(Object.entries(org.get().barrios).map(([k, v]) => [k, Math.min(100, v + 20)])) as never }); this.remata(D, 'Es tuyo. No me llames. Esta vez va en serio.', 'hail'); this.cierre(); } },
      { text: 'Que se marche con las manos vacías', note: 'Los barrios lo van a saber', f: () => { apunta('final:echa'); heat(18); pide({ t: 'ingreso', label: 'Se corre la voz', n: 0, rep: 60 }); this.remata(D, 'Has aprendido deprisa. Demasiado.', 'point'); this.cierre(); } },
      { text: 'Dejarlo como está', f: () => { apunta('final:nada'); this.remata(D, 'Como quieras. Ya sabes dónde está el mar.', 'shrug'); this.cierre(); } }]), 'tension');
  }
  private cierre() { this.en('mundo', 'cierre', () => void this.cine.rueda('cierre', [{ t: 6.5, entra: 1, rotulo: ['Villagrís es tuya', 'Lo que venga ahora lo decides tú'], cam: (u) => { const s = this.s; return { p: [s.x + 3 + u * 9, 1.8 + u * 9, s.z + 3 + u * 12], l: [s.x - u * 6, 1.4, s.z - u * 16], fov: 40, libre: true }; } }], () => {}, 'llegada')); }

  // ------------------------------------------------------------------ hitos
  /** Un rango nuevo: un respiro para verlo. */
  sube(n: number) { this.en('', 'sube', () => { const s = this.s, d = this.f.base ? 2.1 : 3; void this.cine.rueda('rango', [{ t: 4.2, rotulo: [LEVELS[n].name, LEVELS[n].opens], cam: (u) => ({ ...orbita(() => s, 0.7, -0.5, d, 1.15 + u * 0.35, 36, 1.35)(u) }), al: () => { this.g.cara.animo = 'alegre'; } }], () => {}, 'logro'); }); if (n === 1 || n === 3) this.f.h?.after(12, () => tell('rafa', n === 1 ? 'Ya te nombran sin que yo saque el tema. Eso es bueno. Y malo.' : 'Hay gente que baja la voz cuando pasas. No dejes que se te suba.')); }
  /** Un sitio nuevo: se enseña de verdad, por fuera si está en la calle. */
  local(id: PropertyId) { if (id === 'estante' || id === 'luna') { this.en('base', 'obra', () => { const p = id === 'luna' ? ([[2.2, 1.9, 1.6], [3.6, 1.6, 0.6], [4.8, 1, -3.2]] as P3[]) : ([[-1.4, 1.5, 1.8], [-0.4, 1.8, 2.4], [0.45, 1.9, 4.6]] as P3[]); void this.cine.rueda('obra', [{ t: 4, rotulo: [PROPERTIES[id].name, PROPERTIES[id].gives], cam: grua(p[0], p[1], p[2], p[2], 46) }]); }); return; } this.porVer.push(id); this.en('mundo', 'local', () => this.enseña()); }
  private enseña() { const L = this.porVer.splice(0); void this.cine.rueda('compra', L.slice(-2).flatMap((id): Plano[] => { const v = VISTA[id]; return v ? [{ t: 4.8, entra: 1, rotulo: [PROPERTIES[id].name, PROPERTIES[id].gives], al: () => this.g.audio.llaves(), cam: grua(v[0], v[1], v[2], v[2], 42, { libre: true, blur: 0.2 }) }] : []; }), () => {}, 'logro'); }
  /** Un ángulo desde el que se vea la cara de alguien sin nada en medio. */
  private hueco(s: { x: number; y: number; z: number; yaw: number }, d: number) { let mejor = 0.35, top = 0; for (const a of [0.35, -0.35, 0.75, -0.75, 1.15, -1.15]) { const v = { x: Math.sin(s.yaw + a) * d, y: 0.02, z: Math.cos(s.yaw + a) * d }, q = this.g.ph.world.castShape({ x: s.x, y: s.y + 1.55, z: s.z }, { x: 0, y: 0, z: 0, w: 1 }, v, new RAPIER.Ball(0.16), 0, 1, true, RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC, groups(G.PLAYER, G.WORLD | G.PROP)), l = q ? q.time_of_impact : 1; if (l > top + 0.05) { top = l; mejor = a; } if (l === 1) return { a, d }; } return { a: mejor, d: d * Math.max(0.5, top - 0.05) }; }
  /** Alguien importante entra en tu agenda. */
  presenta(id: PersonId) { const c = contact(id); if (!c || (!c.level && !c.horario.length)) return; this.en('mundo', 'contacto', () => { const a = this.f.cast[id]; if (!a?.visible) return; const o = this.hueco(a.s, 1.75); void this.cine.rueda('contacto', [{ t: 3.8, rotulo: [NAMES[id].name, c.trait], al: () => { this.cine.mira(this.a(id)); a.gesture('hail', 1.4); }, cam: (u) => { const s = a.s, d = o.d * (1 - u * 0.16), h = s.y + a.model.rest.head.y; return { p: [s.x + Math.sin(s.yaw + o.a) * d, h + 0.04, s.z + Math.cos(s.yaw + o.a) * d], l: [s.x + Math.cos(s.yaw + o.a) * 0.16, h - 0.08, s.z - Math.sin(s.yaw + o.a) * 0.16], fov: 32, blur: 0.8 }; } }]); }); }
  /** De la trastienda a la nave. */
  mudanza(to: PlaceId) {
    if (to !== 'warehouse' || hito('nave')) return; apunta('nave'); void (async () => { const f = this.f, V = f.base!.P; await f.traer(['rafa']); while (!this.ocio && f.phase === 'base') await this.espera(120); if (f.phase !== 'base') return; const R = f.cast.rafa!, s = this.s; R.suelo = false; R.put(s.x - 1.6, 0, s.z + 1.1, 0); R.watch(s);
      await this.cine.rueda('nave', [{ t: 6, entra: 1, rotulo: ['La nave', 'Mil metros y ningún vecino'], cam: grua([V.entrada.x - 1, 1.7, V.entrada.z - 1], [V.entrada.x - 6, 4.4, V.entrada.z + 4], [0, 1.5, 3], [-5, 0.8, 1], 52, { blur: 0.1 }) }, ...this.dialogo('rafa', 0, [{ q: 'rafa', t: 'Y pensar que empezaste con cuatro macetas.', a: 'alegre' }, { q: 'tu', t: 'Tres. Una ya estaba muerta.', a: 'alegre' }, { q: 'rafa', t: 'Aquí cabe lo que quieras. También caben los problemas. Suerte.', g: 'shrug' }])], () => { R.watch(null); const fuera = () => R.go(V.entrada.x, V.entrada.z, false, () => { R.hide(); this.g.audio.puerta(); }), dx = V.entrada.x - this.s.x, dz = V.entrada.z - this.s.z, l = Math.hypot(dx, dz) || 1, lado = Math.sign((R.s.x - this.s.x) * dz - (R.s.z - this.s.z) * dx) || 1; R.go(this.s.x + (dz / l) * lado * 1.5, this.s.z - (dx / l) * lado * 1.5, false, fuera); }); })();
  }
  /** La primera vez que entra la inspección. */
  inspeccion(a: Actor) { if (hito('ledesma') || this.cine.on || !this.f.ready || isMirror()) return; apunta('ledesma'); const o = this.hueco(a.s, 1.3); void this.cine.rueda('inspeccion', [{ t: 3.6, rotulo: ['Inspector Ledesma', 'No ha venido a comprar'], cam: (u) => { const s = a.s; const d = o.d * (1 - u * 0.12); return { p: [s.x + Math.sin(s.yaw + o.a) * d, 1.42 + u * 0.14, s.z + Math.cos(s.yaw + o.a) * d], l: [s.x, 1.54, s.z], fov: 42, blur: 0.8 }; } }], () => {}, 'tension'); }
}
