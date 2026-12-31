import * as THREE from 'three/webgpu';
import { BARRIOS, contact, MACHINES, MachineId, NAMES, PersonId, ProductId, PRODUCT_IDS, PRODUCTS, Quality, QUALITY } from '../../org/catalog';
import { boss, breakIt, cabe, clock, current, deliver, DIA, euro, fine, guardalo, has, heat, level, llevaPedido, mach, mend, mete, order, org, owns, pide, produced, Shift, stockOf, tell, use } from '../../org/org';
import type { Prop } from '../../physics/Props';
import type { P3 } from '../../player/PlayerController';
import type { Actor, Gesture } from '../Cast';
import type { Handle, Socket } from '../hands/Hands';
import type { Stage } from '../Stage';
import { Bruma } from './Bruma';
import { Crece } from './Crece';
import { Envasado } from './Envasado';
import { Instalacion } from './Instalacion';
import { Guia, halo, Local, Modulo, Sitio, V } from './Modulo';
import { Muebles } from './Muebles';
import { Noctis } from './Noctis';
import { Virelia } from './Virelia';
import { Vivero } from './Vivero';

interface Plano { vi: Sitio[]; v: Sitio; vm: Sitio; b: Sitio; n: Sitio; nm: Sitio; e: Sitio; balda: Sitio; balda2: Sitio; cuadro: Sitio; reparto: Sitio; cama: Sitio; entrada: Sitio; paseo: [number, number][]; you: Sitio; mara: Sitio; dov: Sitio; descanso: Sitio[] }
const D = Math.PI / 2;
/** Dónde va cada cosa en cada base. */
export const PLANOS: Record<'trastienda' | 'warehouse', Plano> = {
  trastienda: { vi: [{ x: -3.7, z: -0.1, yaw: 0 }], v: { x: -3.75, z: -4.5, yaw: 0 }, vm: { x: -6.5, z: -2.3, yaw: D }, b: { x: 0.05, z: -4.5, yaw: 0 }, n: { x: 5.0, z: -3.2, yaw: 0 }, nm: { x: 3.55, z: -2.6, yaw: D }, e: { x: -4.15, z: 4.42, yaw: Math.PI }, balda: { x: 0.45, z: 4.66, yaw: Math.PI }, balda2: { x: -0.2, z: 2.35, yaw: Math.PI }, cuadro: { x: 6.96, z: 3.55, yaw: -D }, reparto: { x: 4.3, z: 3.75, yaw: 0 }, cama: { x: 2.5, z: -2.3, yaw: -D }, entrada: { x: -6.7, z: 0.5, yaw: D }, paseo: [[-5.9, 1.4], [-3.2, -2.4], [0.1, -2.6], [3.8, 0.6], [0.6, 1.2], [-2.6, 2.2]], you: { x: 1.4, z: -2.0, yaw: -0.9 }, mara: { x: -0.4, z: 0.6, yaw: 2.4 }, dov: { x: 4.6, z: 2.6, yaw: -2.2 }, descanso: [{ x: 1.9, z: -1.2, yaw: -0.6 }, { x: 2.6, z: 2.6, yaw: -1.9 }, { x: -1.4, z: -1.2, yaw: 0.8 }, { x: 0.3, z: 0.1, yaw: 0 }] },
  warehouse: { vi: [{ x: -4.4, z: -3.2, yaw: 0 }, { x: -4.4, z: -5.6, yaw: 0 }], v: { x: -6.4, z: 9.4, yaw: Math.PI }, vm: { x: -10.4, z: 6.6, yaw: D }, b: { x: -2.4, z: 9.4, yaw: Math.PI }, n: { x: 1.4, z: 9.0, yaw: Math.PI }, nm: { x: 3.6, z: 8.2, yaw: -D }, e: { x: -9.6, z: 1.2, yaw: D }, balda: { x: -10.6, z: -3.4, yaw: D }, balda2: { x: -10.6, z: -5.6, yaw: D }, cuadro: { x: 5.6, z: 8.8, yaw: Math.PI }, reparto: { x: 4.6, z: 2.4, yaw: 0 }, cama: { x: 6.4, z: 6.4, yaw: -D }, entrada: { x: 8.6, z: 0.4, yaw: -D }, paseo: [[4, 1.5], [0.5, 6], [-4.5, 6.4], [-7.4, 4.4], [-6, 0], [0, 0.4]], you: { x: 5.4, z: 6.3, yaw: -1.9 }, mara: { x: -3.6, z: 3.6, yaw: 0.6 }, dov: { x: 3.0, z: 1.2, yaw: -1 }, descanso: [{ x: -1.2, z: 5, yaw: 0 }, { x: 1.6, z: 4.4, yaw: 0 }, { x: -7, z: 3, yaw: 0 }, { x: -4.6, z: 0.4, yaw: 0 }] },
};
const LINEA: Record<string, string[]> = {
  tropiezo: ['¡Estaba ahí! ¡El suelo estaba ahí!', 'He encontrado la caja. Con la cara.', 'Eso ya estaba torcido. Yo también.'], avería: ['Ha hecho un ruido. Luego otro. Luego ninguno.', 'Yo solo la he mirado con cariño.'], etiqueta: ['Me he etiquetado el codo.', 'Este compañero ya está listo para enviar.'], siesta: ['Zzz... cierro solo un ojo... y el otro...'], 'sin material': ['No queda material. Puedo ponerme yo.', 'Se ha acabado el género. ¿Y ahora qué miro?'], 'sin máquina': ['La máquina no quiere hablar conmigo.'] };
export interface Tarea { id: string; text: string; count: string; done: boolean }

/** El local con todo dentro: puestos, almacén, reparto, equipo, averías y visitas. */
export class Base implements Local {
  manda = true; nivel = 0; doble = 1; visita = false; mods: Modulo[] = []; v!: Virelia; b: Bruma | null = null; n: Noctis | null = null; e!: Envasado; vi: Vivero[] = []; P: Plano; private baldas: Socket[] = []; private t = 0; private seg = 0; private firma = ''; private muestra: THREE.Object3D[] = []; private cobradas = new Set<number>(); private entregaT = new Map<string, number>(); private aviso = 0; private paso = -1; private riesgo = 60; private rota: MachineId | '' = ''; private puerta!: Handle; private fus: Socket[] = []; private golpes = 0; private sabanas = new Map<string, THREE.Object3D>(); private dormido = new Map<PersonId, THREE.Sprite>(); private culpa = 0; dormir: () => void = () => {}; salir: () => void = () => {}; private vistas: Set<string> = new Set(); private neon: THREE.Object3D | null = null; tutor = 0;
  constructor(public h: Stage, public place: 'trastienda' | 'warehouse', private gente: (id: PersonId) => Actor | null, private lead: () => boolean) { this.P = PLANOS[place]; }
  get H() { return this.h.hands; }
  ocupado() { return false; }

  // ------------------------------------------------------------------ montar el local
  build() {
    const h = this.h, H = this.H, P = this.P; this.manda = this.lead(); this.nivel = level(); this.doble = this.place === 'warehouse' ? 2 : 1; const add = <T extends Modulo>(m: T) => { this.mods.push(m); m.build(); return m; };
    this.v = add(new Virelia(this, P.v, P.vm)); if (mach('nebulizadora')) this.b = add(new Bruma(this, 'b', P.b)); if (mach('condensador')) this.n = add(new Noctis(this, P.n, P.nm)); this.e = add(new Envasado(this, 'e', P.e)); if (mach('bancal')) this.vi = P.vi.map((q, i) => add(new Vivero(this, i, q)));
    if (this.place === 'trastienda' && !has('luna')) { h.fixture('tablas', 4.85, 0, -0.52, 0); h.solid(4.85, 1.1, -0.55, 0.9, 1.1, 0.08); }
    if (this.place === 'trastienda' && has('luna')) this.neon = h.fixture('neonluna', 6.86, 2.35, -4.2, -D), this.neon.scale.setScalar(0.45);
    const est = (s: Sitio, k: number, mostrador: boolean) => { h.fixture('estante', s.x, 0, s.z, s.yaw); h.solid(s.x, 1.0, s.z, 0.93, 1.0, 0.06, s.yaw); for (const y of [0.3, 0.9, 1.5]) h.solid(s.x, y, s.z, 0.92, 0.016, 0.27, s.yaw); for (let i = 0; i < (mostrador ? 4 : 6); i++) { const lx = i % 2 ? 0.45 : -0.45, y = 0.317 + Math.floor(i / 2) * 0.6 + 0.243; this.baldas.push(H.socket({ id: `ba.${k}.${i}`, label: 'Guardar en el estante', takes: ['pack_l'], shy: true, at: (o) => o.set(lx, y, 0).applyAxisAngle(V(0, 1, 0), s.yaw).add(V(s.x, 0, s.z)), quat: (q) => q.setFromAxisAngle(V(0, 1, 0), s.yaw), r: 0.34, on: () => true })); } };
    est(P.balda, 0, true); if (has('estante')) est(P.balda2, 1, false);
    // reparto
    if (this.reparto) { const m = h.mark(h.fx.corners(1.7, 1.5)); m.at(P.reparto.x, 0, P.reparto.z); m.tint('accent', 0.55); }
    // la cama y la puerta
    const L = P.cama; h.fixture('catre', L.x, 0, L.z, L.yaw); h.solid(L.x, 0.24, L.z, 1.0, 0.24, 0.42, L.yaw); const alPie = this.rel(L, 0, 0, 0.95); H.cells.on('x:fin', (v) => { if (v === org.get().day) this.dormir(); });
    h.stations.push({ x: alPie[0], z: alPie[2], yaw: L.yaw + Math.PI, reach: 1.15, get label() { const m = org.get().min; return m < 480 ? 'Echarse a dormir hasta mañana. Es prontísimo' : 'Dormir hasta mañana'; }, enabled: () => !this.visita && this.aviso <= 0, step: () => { if (this.cerrado) return true; this.cerrado = true; h.audio.cloth(2); H.cells.set('x:fin', org.get().day); return true; }, hints: () => [] });
    const E0 = P.entrada; h.stations.push({ x: E0.x + Math.sin(E0.yaw) * 0.5, z: E0.z + Math.cos(E0.yaw) * 0.5, yaw: E0.yaw + Math.PI, reach: 1.35, label: 'Salir a la calle', enabled: () => !this.visita, step: () => { this.salir(); return true; }, hints: () => [] });
    // el cuadro eléctrico
    const C = P.cuadro; h.fixture('cuadro', ...this.rel(C, 0, 1.5, 0), C.yaw); const pu = new THREE.Group(); pu.add(h.studio.make('cuadrop')); pu.position.set(...this.rel(C, -0.21, 1.5, 0.075)); pu.rotation.y = C.yaw; h.fx.group.add(pu); h.movers.push(pu); this.puerta = H.handle({ id: 'cu.p', label: 'Cuadro eléctrico', r: 0.16, at: (k, o) => { const a = -k * 1.9; return o.set(...this.rel(C, -0.21 + Math.cos(a) * 0.37, 1.5, 0.09 - Math.sin(a) * 0.37)); }, on: () => !!this.rota || this.puerta.v > 0.02, speed: 3, changed: (k) => { pu.rotation.y = C.yaw - k * 1.9; } });
    for (let i = 0; i < 5; i++) { const libre = i > 2; const s = H.socket({ id: 'cu.f' + i, label: libre ? 'Fusible de repuesto' : 'Hueco del fusible', takes: ['fusible'], ghost: !libre, at: (o) => o.set(...(libre ? this.rel(C, i === 3 ? -0.1 : 0.1, 1.14, 0.03) : this.rel(C, (i - 1) * 0.09, 1.5, 0.1))), quat: (q) => q.setFromAxisAngle(V(0, 1, 0), C.yaw), r: 0.1, on: () => !libre && !!this.rota && this.puerta.v > 0.6, locked: () => !this.rota || (libre ? false : this.puerta.v < 0.6 || i !== this.fundido || this.puesto), seated: (_o, remote) => { if (!libre && this.rota && !remote && i === this.fundido) { H.cells.set('cu:ok', this.rota); h.audio.clunk(0.8); h.fx.spark(...this.rel(C, 0, 1.5, 0.12), 10, 1.5); H.pop('Clic. Ahora, un golpe cariñoso'); } } }); this.fus.push(s); const f = H.thing('fus.' + i, 'fusible', ...this.rel(C, 0, 1.5, 0.1)); H.seat(s, f, true); }
    H.cells.on('cu:rota', (v) => { const m2 = String(v) as MachineId | ''; this.rota = m2; this.golpes = 0; if (m2) { this.fundido = Object.keys(MACHINES).indexOf(m2) % 3; const a = this.sitio(m2); h.audio.boom(); h.fx.spark(a[0], a[1], a[2], 40, 4); h.fx.smoke(a[0], a[1], a[2], { n: 14, size: 0.8, spread: 0.6 }); this.say('mara', `${MACHINES[m2].name}: se ha rendido. Fusible y golpe cariñoso.`, 'facepalm', true); } }); H.cells.on('cu:ok', () => {});
    for (const id of Object.keys(MACHINES) as MachineId[]) if (mach(id)) { const p = V(...this.sitio(id)); H.point({ id: 'gol.' + id, label: () => `${MACHINES[id].name}: golpe cariñoso`, prompt: 'Mantén para darle con cariño', tool: null, mode: 'hold', at: (o) => o.copy(p), dir: (o) => o.set(0, 0, -1), r: 0.24, on: () => this.rota === id && this.puesto, work: (_h, _t, dt) => { this.culpa += dt; if (this.culpa > 0.55) { this.culpa = 0; h.audio.impact('metal', 6, p); h.cam.shake(0.18); H.cells.set('gol:' + id, ++this.golpes); } return Math.min(1, this.golpes / 3); } }); H.cells.on('gol:' + id, (v) => { if (v === 3 && this.rota === id) { if (this.manda) { mend(id); H.cells.set('cu:rota', ''); H.cells.set('cu:ok', ''); } H.cells.set('gol:' + id, 0); h.audio.sting('good'); H.pop('Ronronea otra vez'); } }); }
    // una visita que no compra nada
    H.cells.on('x:i', (v) => this.visitando(String(v)));
    for (const q of this.mods) if (q.tapable) { const p = q.tapable; H.point({ id: 'tap.' + q.id, label: 'Taparlo con una sábana', prompt: 'Mantén para taparlo', tool: null, mode: 'hold', at: (o) => o.set(...q.p(p[0], Math.min(1.45, p[1]), p[2] + 0.28)), dir: (o) => q.d(o, 0, 0, -1), r: 0.34, on: () => this.aviso > 0 && !this.visita && !H.cells.num('tap:' + q.id), work: (_h, _t, dt) => { const v2 = H.points.find((w) => w.id === 'tap.' + q.id)!.v + dt * 1.5; if (v2 >= 1) H.cells.set('tap:' + q.id, 1); return v2; }, rest: () => { const w = H.points.find((x) => x.id === 'tap.' + q.id); if (w) w.v = 0; } }); H.cells.on('tap:' + q.id, (v2) => this.tapa(q, !!v2)); }
    for (const w of ['teo', 'paco', 'nela', 'encarna', 'dov'] as PersonId[]) { H.cells.on('w:' + w, (v2, r) => this.turnoDe(w, String(v2), r)); H.point({ id: 'des.' + w, label: () => `Despertar a ${NAMES[w].name}`, prompt: 'Mantén para sacudir', tool: null, mode: 'hold', at: (o) => { const a = this.gente(w); return o.set(a?.s.x ?? 0, 1.25, a?.s.z ?? 0); }, dir: (o) => o.set(0, 0, 1), r: 0.35, on: () => this.dormido.has(w), work: (_h, _t, dt) => { const k = H.points.find((q) => q.id === 'des.' + w)!, n = k.v + dt * 0.9; if (n >= 1) { H.cells.set('w:' + w, `${Date.now() % 1e6}|despierta`); return 0; } return n; }, rest: () => { H.points.find((q) => q.id === 'des.' + w)!.v = 0; } }); }
    for (const q of this.mods) H.zones.push({ x: q.s.x + Math.sin(q.s.yaw) * 1.3, z: q.s.z + Math.cos(q.s.yaw) * 1.3, r: 2.6, text: 'Trabajar con las manos' }); const zona = (s: Sitio, d = 0.9, r = 1.9) => H.zones.push({ x: s.x + Math.sin(s.yaw) * d, z: s.z + Math.cos(s.yaw) * d, r, text: 'Trabajar con las manos' }); zona(P.balda); if (has('estante')) zona(P.balda2); zona(P.cuadro); zona(P.vm); zona(P.nm); if (this.reparto) zona(P.reparto, 0, 1.5);
    this.coloca(true); this.inst = new Instalacion(this, this.place, (m) => this.sitio(m), P.cuadro, () => this.rota, (on) => this.luz(on)); this.crece = new Crece(h, this.place); this.crece.mira(true); this.guarda(); h.every((dt) => this.tick(dt)); const s = org.get(); const rota = (Object.keys(s.machines) as MachineId[]).find((q) => s.machines[q]!.broken); if (rota && this.manda) h.after(2, () => H.cells.set('cu:rota', rota)); this.pinta();
  }
  inst!: Instalacion; luz: (on: boolean) => void = () => {}; muebles!: Muebles; private crece!: Crece; private cerrado = false; private fundido = 0; get puesto() { return !!this.rota && this.H.cells.str('cu:ok') === this.rota; }
  private guarda() { const P = this.P, H = this.H; if (this.manda) guardalo(); this.muebles = new Muebles(this, this.place); this.muebles.estorba = () => [{ ...P.entrada, r: 0.95 }, { x: P.cama.x, z: P.cama.z, r: 0.8 }, ...this.mods.map((m) => ({ x: m.s.x + Math.sin(m.s.yaw) * 0.95, z: m.s.z + Math.cos(m.s.yaw) * 0.95, r: 0.42 }))]; H.nombre = Muebles.nombre; this.muebles.build(); }
  private rel(s: Sitio, x: number, y: number, z: number): P3 { const c = Math.cos(s.yaw), n = Math.sin(s.yaw); return [s.x + x * c + z * n, y, s.z - x * n + z * c]; }
  /** por dónde se le puede dar un golpe a cada máquina */
  private sitio(m: MachineId): P3 { const P = this.P; return m === 'resonador' ? this.rel(P.v, -1.62, 1.42, 0.2) : m === 'nebulizadora' ? this.rel(P.b, 0.3, 1.05, 0.36) : m === 'condensador' ? this.rel(P.n, 0.42, 0.72, 0.52) : m === 'bancal' ? this.rel(P.vi[0], 0.93, 1.2, -0.2) : m === 'clasificadora' ? this.rel(P.vm, 0.84, 1.15, 0.05) : m === 'etiquetadora' ? this.rel(P.e, -0.62, 1.05, -0.1) : this.rel(P.e, 1.0, 1.0, 0.18); }

  // ------------------------------------------------------------------ lo que oyen los puestos
  say(w: PersonId, t: string, g?: Gesture, now?: boolean) { const q = w !== 'mara' && w !== 'ledesma' && !org.get().staff.some((s) => s.id === w) ? 'mara' : w; this.h.say(q, t, { g, now }); }
  /** Las demás personas de la partida, si las hay. */
  socios: () => { x: number; z: number }[] = () => [];
  /** A cuánto está de un puesto la persona más cercana, sea quien sea. */
  cerca(s: { x: number; z: number }) { return Math.min(this.h.dist(s.x, s.z), ...this.socios().map((o) => Math.hypot(o.x - s.x, o.z - s.z))); }
  heat(d: number) { if (this.manda) heat(d); }
  wear(m: MachineId, k = 1) { if (this.manda && use(m, k)) this.H.cells.set('cu:rota', m); }
  produced(p: ProductId, q: Quality, n: number, at: P3) { const k = this.manda ? produced(p, q, n) : n, P = PRODUCTS[p]; this.h.fx.spark(...at, 30, 2.5); this.h.audio.sting('good'); this.H.pop(k ? `+${k} ${P.unit[k === 1 ? 0 : 1]} · ${QUALITY[q].name}` : 'No queda sitio en el almacén', k > 0); this.H.cells.set('x:p', `${p}|${q}|${k}|${Date.now() % 1e5}`); if (this.manda) { heat([1.6, 2.2, 4][['virelia', 'bruma', 'noctis'].indexOf(p)]); if (k < n) this.say('mara', 'No cabe más. Vende algo o alquila un altillo.', 'shrug'); else if (q === 2) this.say('mara', ['De gala. No te emociones. Vale, un poco.', 'Esto lo enmarco. Es broma. Lo vendo.'][k % 2], 'clap'); else if (q === 0) this.say('mara', 'Tímida, pero se vende. Como casi todo.', 'shrug'); } this.pinta(); }

  // ------------------------------------------------------------------ cada instante
  private tick(dt: number) {
    this.inst.tick(dt);
    this.t += dt; this.manda = this.lead(); for (const m of this.mods) m.tick(dt); this.reparte(dt); this.muebles.tick(dt); for (const [id, z] of this.dormido) { const a = this.gente(id); if (a) z.position.set(a.s.x + 0.1, 1.85 + Math.sin(this.t * 2) * 0.06, a.s.z); }
    if (this.rota && Math.floor(this.t * 2.5) !== Math.floor((this.t - dt) * 2.5)) { const a = this.sitio(this.rota); this.h.fx.smoke(a[0], a[1], a[2], { n: 1, size: 0.3, spread: 0.15, rise: 0.8, life: 2 }); }
    if (this.aviso > 0) { this.aviso -= dt; if (this.aviso <= 0 && this.manda && !this.visita) this.H.cells.set('x:i', `${this.t | 0}|entra`); }
    if ((this.seg += dt) < 1) return; this.seg = 0; const s = org.get(); this.nivel = level(); this.surte(); this.pinta(); this.coloca(); this.crece.mira(); if (this.manda) guardalo(); if (!this.manda || this.cerrado) return;
    if (!this.visita && this.aviso <= 0 && s.min < DIA && s.done > 1 && (this.riesgo -= s.heat > 30 ? 0.5 + (s.heat - 30) / 45 : 0) <= 0) { this.riesgo = 170 + Math.random() * 90; this.H.cells.set('x:i', `${this.t | 0}|aviso|${owns('radio') ? 40 : 28}`); }
  }
  /** Material que se acaba de comprar: aparece donde se usa. */
  private surte() { const s = org.get(), k = JSON.stringify([s.raws, s.boxes, this.v.fase]); if (k === this.firma) return; this.firma = k; for (const m of this.mods) m.surtir(); }
  /** El género acabado, a la vista en la balda de arriba. */
  private pinta() {
    const s = org.get(), en: Record<string, number> = {}; for (const m of s.muebles) for (const q of m.d) if (q) en[q] = (en[q] ?? 0) + 1; const suelto = (p: ProductId) => [0, 1, 2].reduce((a, q) => a + Math.max(0, (s.stock[p + q] ?? 0) - (en[p + q] ?? 0)), 0), k = PRODUCT_IDS.map(suelto).join(); if (this.muestra.length && (this.muestra as unknown as { k?: string }).k === k) return; for (const o of this.muestra) this.h.fx.group.remove(o); this.muestra = []; (this.muestra as unknown as { k?: string }).k = k; let i = 0; for (const p of PRODUCT_IDS) { const n = Math.min(12, suelto(p)); for (let j = 0; j < n && i < 24; j++, i++) { const u = PRODUCTS[p].units, [x, y, z] = this.rel(this.P.balda, -0.82 + (i % 12) * 0.148, 1.515 + (p === 'bruma' ? 0.09 : 0.05), i < 12 ? 0.13 : -0.1); this.muestra.push(this.h.fixture(u[j % u.length], x, y, z, i)); if (p === 'bruma') { const f = this.h.fixture('niebla', x, y - 0.084, z); f.scale.y = 0.1; this.muestra.push(f); } } } this.h.audio.cloth(0.3);
  }
  /** Los pedidos embalados que no tienen caja en el local la tienen ahora. */
  private coloca(first = false) { for (const o of org.get().orders) if (o.state === 'listo' && !o.bolsa && llevaPedido(o.id) < 0 && !this.H.names.has('pk.' + o.id) && !this.cobradas.has(o.id) && this.e.pedido?.id !== o.id) { const s = this.baldas.find((q) => !q.by); if (!s) break; const p = s.at(V()), q = this.H.thing('pk.' + o.id, 'pack_l', p.x, p.y, p.z); this.H.seat(s, q, !this.manda); if (!first) this.h.audio.sting('coin'); } for (const [k, q] of [...this.H.names]) if (k.startsWith('pk.') && (!order(+k.slice(3)) || order(+k.slice(3))!.bolsa) && !this.cobradas.has(+k.slice(3))) this.H.forget(q); }

  // ------------------------------------------------------------------ a la bolsa
  /** Quien reparte está contratado: se le puede dejar el paquete en su zona. */
  get reparto() { return org.get().staff.some((w) => w.id === 'dov' || w.task === 'repartir'); }
  /** El pedido embalado que se tiene en las manos. */
  get enMano() { const o = this.H.held ?? this.h.player.held; return o?.net?.startsWith('pk.') ? o : null; }
  /** Del brazo a la bolsa. */
  embolsa() { const o = this.enMano; if (!o) return false; const id = +o.net!.slice(3), q = order(id); if (!q || q.state !== 'listo') return false; if (!cabe('paquete')) { this.H.pop('La bolsa está llena', false); return true; } if (this.h.player.held === o) this.h.player.give(); this.H.forget(o); mete('paquete', 1, { o: id, p: q.p, de: q.who }); pide({ t: 'embolsar', o: id, si: true }); this.h.audio.cloth(2); this.H.pop(`A la bolsa: ${NAMES[q.who].nick}`); return true; }

  // ------------------------------------------------------------------ reparto
  private reparte(dt: number) {
    if (!this.manda || this.visita || !this.reparto) return; const R = this.P.reparto; for (const [k, o] of this.H.names) { if (!k.startsWith('pk.') || !o.alive) continue; const dentro = Math.abs(o.pos.x - R.x) < 0.95 && Math.abs(o.pos.z - R.z) < 0.85 && o.pos.y < 0.6 && this.H.held !== o && this.h.player.held !== o && !this.baldas.some((s) => s.by === o); const t = dentro ? (this.entregaT.get(k) ?? 0) + dt : 0; this.entregaT.set(k, t); if (t < 1.1) continue; this.entregaT.set(k, -4); this.recogida(o, +k.slice(3)); return; }
  }
  private recogida(p: Prop, id: number) {
    const o = order(id); if (!o) return; if (o.meet) { if (!this.vistas.has('m' + id)) { this.vistas.add('m' + id); this.say('dov', `Ese lo quiere de tu mano. Está en ${BARRIOS[contact(o.who).barrio].name}.`, 'shrug', true); } return; }
    this.cobradas.add(id); const dov = this.gente('dov'), R = this.P.reparto; dov?.go(p.pos.x + 0.5, p.pos.z + 0.5, false, () => { dov.gesture('work', 1.4); }); this.h.after(1.9, () => { const caida = p.pos.y > 0.28 && Math.random() < 0.25; if (this.H.names.get('pk.' + id) === p) this.H.forget(p); this.h.fx.smoke(R.x, 0.3, R.z, { n: 6, size: 0.4 }); this.h.audio.clunk(1.2); this.h.audio.whoosh(1); const r = deliver(id, caida ? -0.05 : 0.02); if (!r) return; this.H.cells.set('x:e', `${r.pay}|${r.who}|${r.up}|${Date.now() % 1e5}`); this.h.audio.sting('good'); this.H.pop(`+${euro(r.pay)}`); this.say('dov', ['En marcha. No pregunto. No pesa. No existe.', 'Entregado en diez minutos. O en nueve y un bache.', 'Le digo que es un ventilador, como siempre.'][id % 3], 'wave'); if (r.up >= 0) this.sube?.(r.up); if (dov) { const q = this.P.dov; dov.go(q.x, q.z); } });
  }
  sube: ((n: number) => void) | null = null;

  // ------------------------------------------------------------------ el equipo
  /** Alguien del equipo ha acabado algo mientras estás delante. */
  turnos(id: PersonId, r: Shift) { this.H.cells.set('w:' + id, `${Date.now() % 1e6}|${r.what}|${r.n ?? ''}`); return !['reparto', 'venta'].includes(r.what); }
  averia(m: MachineId) { if (!this.rota) this.H.cells.set('cu:rota', m); }
  duerme(id: PersonId) { return this.dormido.has(id); }
  /** Dónde se pone cada cual según su tarea. */
  puesto_(id: PersonId): Sitio { const P = this.P, s = org.get().staff.find((w) => w.id === id), i = Math.max(0, ['teo', 'paco', 'nela', 'encarna'].indexOf(id)); if (id === 'dov' && s?.task !== 'cuidar') return P.dov; const de = (q: Sitio, x: number, z = 0.95): Sitio => { const p = this.rel(q, x, 0, z); return { x: p[0], z: p[2], yaw: q.yaw + Math.PI }; }; switch (s?.task) { case 'virelia': return de(P.v, 1.15 - (i % 2) * 0.5, 0.85); case 'bruma': return this.b ? de(P.b, 0.95, 0.6) : P.descanso[i]; case 'noctis': return this.n ? de(P.n, 1.05, 0.5) : P.descanso[i]; case 'envasar': return de(P.e, -1.0 + (i % 2) * 0.3, 1.0); case 'cuidar': return de(P.cuadro, 0.7 - i * 0.2, 1.1); } return P.descanso[i]; }
  acomoda(hard = false) { for (const w of org.get().staff) { const a = this.gente(w.id); if (!a) continue; if (w.task === 'vender') { a.hide(); continue; } const p = this.puesto_(w.id); if (hard || !a.visible) a.put(p.x, 0, p.z, p.yaw); else if (Math.hypot(a.s.x - p.x, a.s.z - p.z) > 0.6 && !a.busy && !this.dormido.has(w.id)) a.go(p.x, p.z, false, () => a.watch({ x: p.x + Math.sin(p.yaw), z: p.z + Math.cos(p.yaw) })); } }
  private turnoDe(id: PersonId, v: string, remote: boolean) {
    const what = v.split('|')[1] ?? '', a = this.gente(id); if (!a || !what) return; if (remote && this.t < 1) return; const di = LINEA[what]; if (what === 'despierta') { const z = this.dormido.get(id); if (z) this.h.fx.group.remove(z); this.dormido.delete(id); this.say(id, ['¡Estaba contando campanillas!', '¡No dormía! ¡Inventariaba por dentro!'][(this.t | 0) % 2], 'hail', true); return; }
    if (what === 'hecho') { a.gesture('work', 3.2); this.pinta(); return; } if (what === 'nada') return; if (what === 'siesta') { const z = halo('#9fb4ff', 0.3); this.h.fx.group.add(z); this.h.movers.push(z); this.dormido.set(id, z); a.gesture('facepalm', 600); }
    if (what === 'tropiezo') { a.gesture('facepalm', 2.6); this.h.audio.impact('card', 6, a.s); this.h.audio.impact('clay', 4, a.s); this.h.fx.smoke(a.s.x, 0.3, a.s.z, { n: 5, size: 0.35 }); if (this.h.props.list.filter((o) => o.kind === 'carton_s').length < 5 && this.manda) { const o = this.h.props.spawn('carton_s', [a.s.x + 0.5, 1.2, a.s.z + 0.3], 1); o?.body.setLinvel({ x: 1.5, y: 1.5, z: 0.8 }, true); } } else if (what === 'etiqueta') a.gesture('shrug', 2.4);
    if (di) this.say(id, di[(this.t | 0) % di.length], what === 'siesta' ? '' : undefined); if (boss() && what !== 'siesta' && id !== 'encarna' && !di?.length) this.gente('encarna')?.gesture('cross', 2);
  }

  // ------------------------------------------------------------------ la ordenanza 47
  private tapa(q: Modulo, on: boolean) { const s = this.sabanas.get(q.id); if (!on) { if (s) this.h.fx.group.remove(s); this.sabanas.delete(q.id); return; } if (s) return; const [x, y, z] = q.tapable!, p = q.p(x, y, z), g = this.h.fixture('sabana', p[0], p[1], p[2], q.s.yaw); g.scale.set(q.id === 'v' ? 1.05 : 0.5, 1, 1); this.sabanas.set(q.id, g); this.h.audio.cloth(3); this.h.audio.whoosh(1); this.H.pop('Aquí no brilla nada'); }
  private visitando(v: string) {
    const [, que, n] = v.split('|'); if (que === 'aviso') { this.aviso = +n || 28; this.h.audio.sting('bad'); this.say('mara', '¡Ordenanza en la calle! ¡Tapa lo que brille!', 'point', true); } else if (que === 'entra') { this.aviso = 0; this.visita = true; this.paso = -1; const L = this.gente('ledesma'), E = this.P.entrada; if (!L) { this.visita = false; return; } L.put(E.x, 0, E.z, E.yaw); this.h.audio.bell(880, 1.2); this.say('ledesma', 'Buenas noches. Inspección de resplandores.', 'hail', true); this.h.after(1.6, () => this.ronda(L)); }
  }
  /** Va de un sitio a otro mirando lo que no debe. */
  private ronda(L: Actor) {
    this.paso++; const R = this.P.paseo, E = this.P.entrada; if (this.paso < R.length) { const [x, z] = R[this.paso]; L.go(x, z, false, () => { const q = this.mods.filter((m) => m.tapable).sort((a, b) => Math.hypot(a.s.x - x, a.s.z - z) - Math.hypot(b.s.x - x, b.s.z - z))[0]; if (q && Math.hypot(q.s.x - x, q.s.z - z) < 3.2) { L.watch(q.s); L.gesture('cross', 1.4); } this.h.after(1.3, () => this.ronda(L)); }); return; }
    const mal = this.mods.filter((m) => m.tapable && !this.H.cells.num('tap:' + m.id)), hold = this.H.held && /^(campana|botella|cristal)/.test(this.H.held.kind) ? 1 : 0; const n = mal.length + hold; L.watch(this.h.p); if (n) { this.say('ledesma', n > 1 ? 'Esto brilla. Y eso. Y usted, un poco.' : 'Eso brilla. Lo he visto con mis dos ojos.', 'point', true); if (this.manda) { const m = fine('inspección'); heat(-18); this.say('ledesma', `Son ${euro(m)}. Sin recibo, que también brilla.`, 'shrug'); } } else { this.say('ledesma', ['Cuánta sábana. ¿Son fantasmas o es la colada?', 'Todo muy apagado. Enhorabuena. Qué tristeza.'][(this.t | 0) % 2], 'shrug', true); if (this.manda) { heat(-34); tell('ledesma', 'Inspección superada. Me aburrí muchísimo.'); } this.h.audio.sting('good'); }
    this.h.after(3.4, () => L.go(E.x, E.z, false, () => { L.hide(); this.visita = false; for (const m of this.mods) if (this.H.cells.num('tap:' + m.id)) { this.H.cells.set('tap:' + m.id, 0); } this.say('mara', n ? 'La próxima vez, sábanas. Tenemos sábanas.' : 'Bien. Destapa el género y respira.', n ? 'facepalm' : 'clap'); }));
  }
  get alerta() { return this.visita ? 'Disimula' : this.aviso > 0 ? `Inspección en ${Math.ceil(this.aviso)} s` : ''; }
  get reloj() { return clock(org.get().min); }

  // ------------------------------------------------------------------ qué hago ahora
  /** Una cosa cada vez, y siempre la que más corre. */
  plan(): (Guia & { id: string })[] {
    const s = org.get(), out: (Guia & { id: string })[] = [], cerca = (m: Modulo) => this.h.dist(m.s.x, m.s.z) < 3.6, add = (id: string, g: Guia | null) => { if (g && !out.some((q) => q.id === id)) out.push({ id, ...g }); };
    if (this.visita) return [{ id: 'x', text: 'Disimula y no enseñes nada que brille', spot: null }]; if (this.aviso > 0) { const L = this.mods.filter((m) => m.tapable && !this.H.cells.num('tap:' + m.id)); return L.length ? [{ id: 'tapar', text: 'Tapa todo lo que brilla', count: `${this.mods.filter((m) => m.tapable).length - L.length} / ${this.mods.filter((m) => m.tapable).length}`, spot: L[0].p(0, 1.7, 0.2) }] : [{ id: 'tapar', text: 'Respira. No brilla nada', spot: null }]; }
    if (this.rota) { const C = this.P.cuadro, p = this.rel(C, 0, 1.85, 0.2); add('rota', this.puesto ? { text: `Dale un golpe cariñoso: ${MACHINES[this.rota].name.toLowerCase()}`, spot: this.sitio(this.rota) } : this.puerta.v < 0.6 ? { text: 'Abre el cuadro eléctrico', spot: p } : this.fus[this.fundido].by ? { text: 'Saca el fusible quemado', spot: p } : { text: 'Pon un fusible nuevo', spot: p }); }
    if (s.min >= DIA - 60) add('fin', { text: 'Es tardísimo. Duerme un poco', spot: this.rel(this.P.cama, 0, 0.9, 0) });
    const listo = s.orders.find((o) => o.state === 'listo' && !o.bolsa && llevaPedido(o.id) < 0 && !this.cobradas.has(o.id)); if (listo) { const k = this.H.names.get('pk.' + listo.id), llevo = k && this.enMano === k; add('listo', { text: llevo ? 'Guárdalo en la bolsa' : `Coge el pedido de ${NAMES[listo.who].nick}`, spot: llevo || !k ? null : [k.pos.x, k.pos.y + 0.5, k.pos.z] }); }
    const encima = s.orders.find((o) => llevaPedido(o.id) >= 0); if (encima) add('sale', { text: `Llévaselo a ${NAMES[encima.who].nick}, en ${BARRIOS[contact(encima.who).barrio].name}`, spot: this.rel(this.P.entrada, 0, 1.6, 0) });
    for (const m of this.mods) if (cerca(m) && !(m === this.v && this.v.fase === 'vacia' && this.v.guia()?.spot === null)) add(m.id, m.guia()); const o = current(); if (this.e.fase === 'pedido' || this.e.listo()) add('e', this.e.guia()); else if (o && o.state === 'aceptado' && stockOf(o.p, o.q) < o.n) { const m = o.p === 'virelia' ? this.v : o.p === 'bruma' ? this.b : o.p === 'noctis' ? this.n : this.vi[0]; const g = m?.guia(); if (g) add(m!.id, g); } else if (o) add('e', this.e.guia()); if (s.orders.some((q) => q.state === 'oferta') && !o) add('tel', { text: 'Tienes una oferta en el móvil', spot: null }); if (!out.length) add('v', this.v.guia());
    return out.slice(0, 3);
  }
  tareas(): Tarea[] { const s = org.get(), o = current(); const L: Tarea[] = o && o.state === 'aceptado' ? [{ id: 'o' + o.id, text: `${NAMES[o.who].nick}: ${o.n} ${PRODUCTS[o.p].name}${o.q ? ' ' + QUALITY[o.q].name.toLowerCase() : ''}`, count: `${Math.min(o.n, this.e.pedido?.id === o.id ? o.n : stockOf(o.p, o.q))} / ${o.n}`, done: false }] : []; void s; const G = this.plan().map((g) => ({ id: g.id, text: g.text, count: g.count ?? '', done: false })); return this.visita || this.aviso > 0 ? G : this.rota ? [...G, ...L] : [...L, ...G]; }
  destino(): P3 | null { return this.plan().find((g) => g.spot)?.spot ?? null; }
  /** solo para pruebas */ rompe(m: MachineId) { breakIt(m); this.H.cells.set('cu:rota', m); } inspecciona(s = 28) { this.H.cells.set('x:i', `${this.t | 0}|aviso|${s}`); }
}

