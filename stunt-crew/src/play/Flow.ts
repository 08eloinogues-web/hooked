import { CLAVE, FOGONAZO } from '../render/bombilla';
import { voces } from '../audio/Voces';
import * as THREE from 'three/webgpu';
import type { Game } from '../game/Game';
import { IDLE, Night, Opcion, Phase, Prompt, ui } from '../game/state';
import { LEVELS, NAMES, OBJETOS, PersonId, PlaceId, PLACES, ProductId, Quality } from '../org/catalog';
import { cobraReto } from '../org/objetivo';
import { Act, act, cabe, clock, closeNight, crecen, dayBooks, DIA, euro, has, isMirror, lleva, mete, org, OrgState, owns, pide, saca, setAsk, share, stockOf, hora, watchOther } from '../org/org';
import { settings } from '../core/settings';
import { Marcha } from '../org/marcha';
import type { Command, P3 } from '../player/PlayerController';
import type { TiendaId } from '../org/tiendas';
import { Base } from './base/Base';
import { Actor, Gesture, invite, Who } from './Cast';
import { Cine } from '../cine/Cine';
import { Historia } from '../cine/Historia';
import { puñado } from './Dinero';
import { CAPA_PASO, Zaguan } from './Zaguan';
import type { Musica } from '../audio/Audio';
import { Ambiente } from '../audio/Ambiente';
import { Fx } from './Fx';
import { Gestos, nombreDe } from './Gestos';
import { VECINOS } from '../gente/Persona';
import { enchufa, ficha } from '../gente/Vida';
import * as Contacto from '../gente/Contacto';
import { Conversa } from './Conversa';
import { Venta } from './Venta';
import { Arma } from './mundo/Arma';
import { Calle } from './mundo/Calle';
import { clamp, Stage } from './Stage';

/** Una opción de una conversación, con lo que hace. */
export interface Op extends Opcion { f: () => void }
export type Cama = 'base' | 'caseta' | 'piso' | 'villa' | 'hotel';
/** Cuánto corre quien acaba de tomarse un café. */
const CAFE = 1.22;

/** El juego entero: tu local, la calle, la noche y lo que llevas encima. */
/** Lo tumbado que se sujeta el móvil, y lo que mide la pieza. */
const INCLINA = 0.95, MOVIL_ALTO = 0.152, _qm = new THREE.Quaternion(), _qn = new THREE.Quaternion();
export class Flow {
  h!: Stage; fx = new Fx(); cast = {} as Partial<Record<Who | PersonId, Actor>>; base: Base | null = null; mundo: Calle | null = null; arma!: Arma; foco!: THREE.SpotLight; marcha = new Marcha(); conversa = new Conversa(this); venta = new Venta(this); private gente = 0; phase: Phase = 'base'; place: PlaceId = 'trastienda'; ready = false;
  private t = 0; private queue: { who: PersonId; text: string; g?: Gesture; at?: P3 | null }[] = []; private lineT = 0; private lineId = 0; private bannerId = 0; private toastId = 0; private pointer = new THREE.Vector3(); private busy = false; private obra = ''; private agotado = false; private cama: Cama = 'base'; private guardado: { planta: string; cells: ReturnType<Stage['hands']['cells']['all']> } | null = null; private ops: Op[] = []; private dialogoId = 0; private vuelvoFP = false; private cafe = 0;
  cine = new Cine(this); historia = new Historia(this);
  private ambiente: Ambiente;
  constructor(public g: Game) {
    g.view.scene.add(FOGONAZO, CLAVE); this.ambiente = new Ambiente(g.audio); enchufa(); Contacto.reinicia(); Actor.movil = () => { const o = g.studio.make('movil'); g.view.scene.add(o); return o; }; Contacto.linea.timbre = () => (ui.get().llamada ? this.timbra() : g.audio.sting('message')); Contacto.linea.libre = () => !this.busy && !this.cine.on && !ui.get().dialogo && ['base', 'mundo'].includes(this.phase); Contacto.linea.descuelga = (l) => this.conversa.llamada(l); setAsk((a) => this.pedir(a)); const m = this.marcha; m.alTurno = (id, r) => !!this.base && this.phase === 'base' && this.base.turnos(id, r); m.dormido = (id) => !!this.base?.duerme(id); m.averia = (id) => this.base?.averia(id); m.visita = () => !!this.base && (this.base.visita || !!this.base.alerta); m.suena = () => g.audio.sting('message'); m.alFin = () => (this.agotado = true);
  }
  /** Todas las personas presentes, una sola vez cada una. */
  private get todos() { return [...new Set(Object.values(this.cast))] as Actor[]; }
  /** A medio cambiar de sitio. */ get ocupado() { return this.busy; }
  private get manda() { return !isMirror() && (!this.g.coop.on || this.g.coop.host === this.g.coop.me); }

  async open() {
    const g = this.g; if (!this.h) { g.view.scene.add(this.fx.group); this.h = new Stage(g.ph, g.props, g.player, g.studio, g.audio, g.cam, this.fx, this.cast as Record<Who, Actor>, (w, t, o) => this.say(w, t, o?.g, o?.at, o?.now), (on) => (g.input.capture = on)); this.h.coop = g.coop; }
    this.guardado = null; this.agotado = false; this.busy = true; try { if (g.coop.on) await this.espera(); await this.local('cama'); } finally { this.busy = false; } this.ready = true; this.equip();
  }
  /** Todo lo comprado que cambia a quien juega. */
  equip() { const m = this.g.player.mods, k = this.cafe > 0 ? CAFE : 1; m.carry = (owns('gloves') ? 4.05 : 3.1) * k; m.throwing = owns('gloves') ? 1.15 : 1; m.sprint = (owns('boots') ? 7.3 : 6.6) * k; m.hard = owns('pads') ? 11.5 : 9; m.rise = owns('pads') ? 2 : 1; void this.g.viste(org.get().aspecto); }
  /** Hace venir a alguien (la primera vez hay que cargarlo). */
  traer(ids: PersonId[]) { return invite(this.g.ph, this.g.view.scene, this.cast, ids); }
  close() { this.abandon(); this.guardado = null; for (const a of this.todos) a.hide(); this.ready = false; watchOther(false); this.g.player.mods = { carry: 3.1, throwing: 1, sprint: 6.6, hard: 9, rise: 1 }; this.g.input.soft = false; if (this.handset) this.handset.visible = false; this.saca = 0; ui.set({ ...IDLE }); }
  /** La ciudad montada como decorado del menú: sin base, sin partida y sin nadie al mando. */
  async escenario() { this.ready = false; this.close(); await this.g.fetchPlace('pueblo', () => { this.cine.cuelga(); this.empuña(); }); this.empuña(); this.vacia('pueblo'); this.set(''); }
  private abandon() { this.cierra(true); if (this.base) this.guardado = { planta: this.obra, cells: this.h.hands.cells.all() }; this.mundo?.desmonta(); this.mundo = null; this.arma?.guarda(); this.arma?.restos.limpia(); this.h.strike(); this.base = null; this.set('travel'); this.g.audio.silence(); this.queue = []; this.lineT = 0; this.g.input.capture = false; this.g.player.face = null; if (this.g.player.s.mode === 'seat') this.g.player.seat(false); }
  /** Deja el escenario limpio antes de montar otro. */
  gestos = new Gestos(this);
  // ------------------------------------------------------------------ el portal
  portales: Partial<Record<PlaceId, Zaguan>> = {}; /** se está cruzando el portal: se cambia de sitio sin dejar de andar */ cruzando = false;
  private portal(id: 'trastienda' | 'warehouse') { return (this.portales[id] ??= (() => { const z = new Zaguan(this.g, this.g.ph, id, (a) => this.pasa_(id, a)); this.g.view.scene.add(z.grupo); return z; })()); }
  /** Los dos portales, en la calle; en casa, solo el suyo. */
  private plantaPortales(at: PlaceId) { for (const id of ['trastienda', 'warehouse'] as const) { const z = this.portal(id); z.coloca(at === id ? 'casa' : 'calle', this.cruzando && id === this.donde); z.se(at === 'pueblo' || at === id); } }
  /** Con las dos puertas del portal cerradas: fuera lo de un lado, dentro lo del otro. Se sigue andando y dibujando. */
  private corte_ = 0;
  /** Cruzando a pie, el montaje va a trozos: en cuanto lleva unos milisegundos cede el paso y el juego sigue dibujando. */
  aire(): Promise<void> | null { if (!this.cruzando || performance.now() - this.corte_ < 7) return null; return new Promise((ok) => setTimeout(() => { this.corte_ = performance.now(); ok(); }, 0)); }
  private async pasa_(id: PlaceId, a: 'calle' | 'casa') {
    if (this.busy || id !== this.donde) return; if (!this.g.pueblo) { if (a === 'calle') this.sale(); return; } const g = this.g, v = g.view, L = [g.crew.root, this.handset].filter((o) => o && (!g.primera || ui.get().phone)) as THREE.Object3D[]; this.busy = true; this.cruzando = true; this.bolsa(false); for (const o of L) o.traverse((q) => q.layers.enable(CAPA_PASO)); v.solo(true);
    try { if (a === 'calle') await this.calle(id === 'warehouse' ? 'nave' : 'casa'); else await this.local('puerta'); v.solo(true); await g.prepara(); } finally { v.solo(false); for (const o of L) o.traverse((q) => q.layers.disable(CAPA_PASO)); this.cruzando = false; this.busy = false; }
  }
  private vacia(at: PlaceId) { const g = this.g; this.abandon(); this.gestos.recoge(); g.goTo(at); this.plantaPortales(at); this.place = at; g.props.clear(); g.player.held = null; this.h.place = g.studioNow; this.h.hands.belt = owns('belt'); for (const a of this.todos) { a.suelo = false; a.hide(); } }
  private aqui(x: number, y: number, z: number, yaw: number) { const g = this.g; if (this.cruzando) return; g.player.teleport(x, y, z, yaw); g.cam.snap(yaw + Math.PI); g.anim.reset(); }

  // ------------------------------------------------------------------ hablar
  say(who: PersonId, text: string, g?: Gesture, at?: P3 | null, now = false) { if (!this.cast[who]) return; if (now) { this.queue = []; this.lineT = 0; } if (this.queue.length < 5) this.queue.push({ who, text, g, at }); }
  private talk(dt: number) { this.lineT -= dt; if (this.lineT > 0) return; const q = this.queue.shift(); if (!q) { if (ui.get().line) ui.set({ line: null }); return; } const a = this.cast[q.who]; if (!a) return; const N = NAMES[q.who], hold = Math.max(1.1 + q.text.length * 0.052, this.g.audio.habla(a, q.who, q.text, 0.9 + q.text.length * 0.042, a.s) + 0.3); this.lineT = hold + 0.25; if (q.g) a.gesture(q.g, hold, q.at); ui.set({ line: { id: ++this.lineId, who: N.name, role: N.nick, text: q.text, hold } }); }
  private timbra() { this.g.audio.sting('tick'); this.g.audio.sting('message'); }
  /** Algo que se oye al pasar. */
  murmura(text: string, id?: PersonId, habla = true) { const si = 1.4 + text.length * 0.05, N = id && NAMES[id], A = id && habla ? this.cast[id] : null, hold = Math.max(si, (A ? this.g.audio.habla(A, id!, text, si * 0.8, A.s) : id ? voces.dura(id, text, 0) : 0) + 0.4); const anon = id && VECINOS.includes(id) && !ficha(id).s; this.queue = []; this.lineT = hold + 0.2; ui.set({ line: { id: ++this.lineId, who: N && !anon ? N.name : 'Alguien del pueblo', role: N && !anon ? N.nick : 'Alguien que pasaba', text, hold } }); }
  banner(text: string, hot = false) { ui.set({ banner: { id: ++this.bannerId, text, hot } }); }
  toast(title: string, text: string, top = 'Nuevo rango') { ui.set({ toast: { id: ++this.toastId, top, title, text } }); this.g.audio.sting('good'); }
  private set(p: Phase) { this.phase = p; this.t = 0; if (p === 'travel' && this.cruzando) { ui.set({ prompts: [], meter: null }); return; } ui.set({ phase: p, prompts: [], meter: null, alert: '', arma: null, coche: null, tasks: [] }); }
  sube(n: number) { if (n < 1) return; this.toast(LEVELS[n].name, LEVELS[n].opens); this.historia.sube(n); }

  // ------------------------------------------------------------------ conversaciones cara a cara
  charla(who: string, role: string, text: string, ops: Op[]) { if (this.busy || this.cine.on) return; this.venta.suelta(); if (ui.get().phone) this.phone(false); if (this.h.hands.on) { this.h.hands.leave(true); this.vuelvoFP = true; } this.ops = ops; this.queue = []; this.lineT = 0; ui.set({ line: null, prompts: [], dialogo: { id: ++this.dialogoId, who, role, text, ops: ops.map(({ f: _f, ...o }) => o) } }); this.suave(true); }
  elige(i: number) { const o = this.ops[i]; if (!o || !ui.get().dialogo) return; if (o.off) { this.g.audio.sting('bad'); return; } this.g.audio.ui('select'); o.f(); }
  /** Se acaba la conversación. Sin elegir nada, se queda como estaba. */
  cierra(seco = false) { if (!ui.get().dialogo) return; this.ops = []; this.conversa.suelta(); this.venta.suelta(); ui.set({ dialogo: null }); this.g.player.face = null; this.g.audio.callaVoz(); if (!seco) { this.suave(false); if (this.vuelvoFP) this.h.hands.enter(); } this.vuelvoFP = false; }
  /** El ratón pasa a ser de una pantalla, o vuelve a la mirada. */
  private suave(on: boolean) { const i = this.g.input; if (i.soft === on) return; i.soft = on; if (on) i.release(); else if (i.enabled) i.lock(); }

  // ------------------------------------------------------------------ el local
  get donde(): 'trastienda' | 'warehouse' { return org.get().base === 'warehouse' && has('nave') ? 'warehouse' : 'trastienda'; }
  private planta() { const s = org.get(); return `${this.donde}:${s.day}:${Object.keys(s.machines).join('')}:${s.places.filter((p) => p === 'luna' || p === 'estante').join('')}:${s.staff.some((w) => w.id === 'julia' || w.task === 'repartir') ? 1 : 0}`; }
  private epoca() { return `b:${this.planta()}`; }
  /** Monta la base y se queda en ella: junto a la cama, en la puerta, o donde se estaba si solo ha habido obras. */
  async local(donde: 'cama' | 'puerta' | 'quieto' = 'cama') {
    const g = this.g, at = this.donde, s = org.get(), pose = { ...g.player.s }, antes = this.obra; await g.fetchPlace(at); await invite(g.ph, g.view.scene, this.cast, [...s.staff.map((w) => w.id), ...(s.done > 0 ? (['ledesma'] as PersonId[]) : [])]); this.vacia(at); this.obra = this.planta(); const G = this.guardado, mismo = !!G && (donde === 'quieto' ? G.planta === antes : G.planta === this.obra) && G.planta.split(':')[1] === String(s.day);
    if (mismo) { for (const [id, v, n, by] of G!.cells) if (!/^(own|at|x:|gone|w:)/.test(id)) this.h.hands.cells.hear(id, v, n, by); } else if (s.hold && this.manda && ![...g.coop.friends.values()].some((f) => f.e === this.epoca())) act({ t: 'soltar' }); this.guardado = null;
    const b = this.base = new Base(this.h, at, (id) => this.cast[id] ?? null, () => this.manda); b.sube = (n) => this.sube(n); b.guarda_ = (k, p) => { const o = this.g.studio.make(k); this.gestos.guarda(o, this.gestos.local(p.x, p.y, p.z)); }; b.socios = () => g.coop.here.map((f) => f.mate.s); b.dormir = () => this.noche(); b.luz = (on) => { this.g.claridad = on ? 1 : 0.16; }; b.salir = () => (this.g.pueblo ? this.portal(at as 'trastienda').llama() : this.sale()); b.abierta = () => !!this.portales[at] && !this.portales[at]!.dentro.cerrada; b.alInspector = (a) => this.historia.inspeccion(a); const P = b.P; b.build(); b.muebles.abre = (app, id) => this.phone(true, { app, id }); b.muebles.deja = (i) => this.deja(i); b.muebles.dinero = () => b.caudal.abre(true); b.caudal.charla = (w, r, t, ops) => this.charla(w, r, t, ops); b.caudal.cierra = () => this.cierra(); b.caudal.libro = () => this.phone(true, { app: 'finanzas' }); b.muebles.pasa = (min) => this.cabezada(min); this.h.hands.cells.on('x:e', (v, r) => { if (!r || this.t < 2) return; const pay = Number(String(v).split('|')[0]); share(Math.round(pay * 0.4), 4); this.g.audio.sting('good'); this.h.hands.pop(`Tu parte: +${Math.round(pay * 0.4)} €`); });
    for (const [k, x, z, y] of at === 'warehouse' ? ([['jaba', 6.2, -1.6, 0.2], ['jaba', 7.1, -1.2, 0.8]] as const) : ([['jaba', 6.4, 4.3, 0.3]] as const)) this.h.prop(k, x, z, y);
    const E = P.entrada, you = donde === 'quieto' ? pose : donde === 'puerta' ? { x: E.x + Math.sin(E.yaw) * 0.6, z: E.z + Math.cos(E.yaw) * 0.6, yaw: E.yaw } : P.you; this.aqui(you.x, 0.02, you.z, you.yaw); b.acomoda(true); this.set('base'); if (!this.cruzando) { g.settle(); /* lo que queda a la espalda, antes de que nadie se gire */ void g.prepara(); } g.coop.start(this.epoca()); ui.set({ night: null, clock: '', zone: '' }); this.equip();
  }
  /** Al entrar en la partida: la primera vez, la llegada a la ciudad. Después, a lo que se estaba. */
  saluda() { const P = this.g.portada; if (!this.base && (P.viva || P.montando)) { this.ready = true; this.busy = false; } else if (!this.base) return; if (!org.get().met && !isMirror()) void this.historia.llegada(); }
  /** Mirar lo que se vende, o verse en el espejo. Sin nada, se vuelve a la tienda. */
  escaparate(t: { id: TiendaId | 'autos'; sel: string } | null, p: { mio: boolean; cat: string } | null = null) { const on = !!(t || p); if (on) { if (ui.get().phone) this.phone(false); this.bolsa(false); this.h.leave(); this.g.player.drop(0); this.queue = []; this.lineT = 0; } ui.set({ tienda: t, probador: p && { ...p, n: 0 }, ...(on ? { prompts: [], line: null } : {}) }); this.suave(on); }
  /** Un corte a negro, corto, para llegar a otro sitio de la misma calle. */
  trans(f: () => void) { if (this.busy) return; this.busy = true; this.g.blackout(async () => { try { f(); this.g.settle(); } finally { this.busy = false; } }, 0.25); }
  /** Cruzar una puerta sin cambiar de sitio: a negro, lo que haga falta, y de vuelta. */
  pasaje(f: () => Promise<void>) { if (this.busy) return Promise.resolve(); this.busy = true; if (ui.get().phone) this.phone(false); this.bolsa(false); this.arma?.guarda(); this.g.player.drop(0); return new Promise<void>((ok) => this.g.blackout(async () => { try { await f(); } finally { this.busy = false; } ok(); }, 0.15)); }
  /** Todo lo que haya abierto se cierra: va a empezar una escena. */
  limpiaPantalla() { const g = this.g; this.cierra(true); this.vuelvoFP = false; if (ui.get().phone) ui.set({ phone: false, pagina: null }); if (ui.get().bolsa) ui.set({ bolsa: false }); this.mundo?.com.cierra(true); this.saca = 0; if (this.handset) this.handset.visible = false; this.suave(false); this.h.leave(); this.h.hands.leave(true); this.arma?.guarda(); g.player.drop(0); this.queue = []; this.lineT = 0; ui.set({ line: null, prompts: [], hand: null, banner: null }); }
  /** Monta un sitio a oscuras para una escena, y avisa cuando está. */
  escena(punto: string | null, antes: () => Promise<void> | void, card: { top: string; title: string; note: string } | null = null, hold = 0.3) { this.busy = true; this.phone(false); this.bolsa(false); if (card) ui.set({ card }); this.set('travel'); this.g.grab(true); return new Promise<void>((ok) => this.g.blackout(async () => { try { if (punto) await this.calle(punto); else await this.local('puerta'); await antes(); await this.g.prepara(); } finally { this.busy = false; this.g.enter = 1; ui.set({ entering: false }); } ok(); }, hold)); }
  /** Algo cambia de manos: de quien juega a otra persona (`ida`) o al revés. */
  pasa(a: Actor | null, o: THREE.Object3D, ida: boolean, espera = 0) {
    if (!a) return; this.h.fx.group.add(o); o.visible = false; const s = this.g.player.s; let t = -espera / 0.75, hecho = false; const fin = this.h.every((dt) => { t += dt / 0.75; if (t < 0) return; if (!hecho) { hecho = true; a.gesture('da', 1.5); o.visible = true; } const e = Math.min(1, Math.max(0, t)), q = e * e * (3 - 2 * e), k = ida ? q : 1 - q, l = Math.hypot(a.s.x - s.x, a.s.z - s.z) || 1, u = (0.3 + k * (l - 0.62)) / l; o.position.set(s.x + (a.s.x - s.x) * u, s.y + 1.1 + (a.s.y - s.y) * k + Math.sin(q * Math.PI) * 0.03, s.z + (a.s.z - s.z) * u); o.rotation.y = Math.atan2(a.s.x - s.x, a.s.z - s.z) + Math.PI / 2; s.handR = t < 1.7 && l < 3 ? [s.x + (a.s.x - s.x) * Math.min(u, 0.5 / l), o.position.y - 0.035, s.z + (a.s.z - s.z) * Math.min(u, 0.5 / l)] : null; if (t > 1.7) { this.h.fx.group.remove(o); s.handR = null; fin(); } });
    this.g.audio.papel();
  }
  /** Billetes de una mano a otra. */
  paga(a: Actor | null, n: number, ida = true, espera = 0) { this.pasa(a, puñado(n), ida, espera); }
  /** De la cama a la calle. */
  sale() { if (this.busy || this.phase !== 'base') return; this.cruza('Villagrís', clock(org.get().min), async () => this.calle(this.donde === 'warehouse' ? 'nave' : 'casa')); }
  /** De la calle a casa. */
  entra() { if (this.busy || this.phase !== 'mundo') return; this.cruza(PLACES[this.donde].name, 'Cierra al entrar', async () => this.local('puerta')); }
  private cruza(title: string, note: string, f: () => Promise<void>) { this.busy = true; this.phone(false); this.bolsa(false); if (this.g.player.s.mode === 'ground') this.gestos.alcanza([0.1, 1.04, 0.52]); this.g.audio.clunk(1); const lento = !this.g.pueblo; if (lento) ui.set({ card: { top: 'HAMPA', title, note } }); this.set('travel'); this.g.grab(true); this.g.blackout(async () => { await f(); await this.g.prepara(); this.busy = false; }, lento ? 0.4 : 0); }
  private empuña() { const g = this.g; if (this.arma) return; this.foco = g.pueblo!.foco; this.arma = new Arma(g, this.foco); this.arma.onTiro = (i) => this.mundo?.tiro(i); this.arma.gente = () => this.mundo?.cuerpos() ?? []; }
  /** La calle, entera. */
  private async calle(punto: string) {
    const g = this.g; await g.portada.quita(); ui.set({ ciudad: false }); await g.fetchPlace('pueblo', () => { /* fuera lo del local y dentro las luces de la calle: los materiales se hacen para las luces que hay */ this.abandon(); this.cine.cuelga(); this.empuña(); }); this.empuña(); this.vacia('pueblo'); ui.set({ night: null, clock: '' }); const m = new Calle(this); ui.set({ carga: 0.92 }); await m.monta(punto); /* hasta que está entera, para los demás no existe */ this.mundo = m; ui.set({ carga: 0.97 }); this.set('mundo'); if (!this.cruzando) g.settle(); g.coop.start('m'); this.equip();
  }
  /** Una obra pequeña: la compra aparece en su sitio. */
  private reforma(title: string, note: string) { if (this.busy) return; this.busy = true; this.phone(false); ui.set({ card: { top: 'Reforma', title, note } }); this.g.blackout(async () => { await this.local('quieto'); this.busy = false; this.g.grab(true); this.g.audio.clunk(1.6); }, 1.2); }
  /** Algo que despierta: se corre más durante un rato. */
  espabila(s: number) { this.cafe = Math.max(this.cafe, s); this.equip(); }
  /** Dormir, donde sea. */
  duerme(cama: Cama) { this.cama = cama; this.noche(); }
  private noche(rendido = false) {
    if ((this.phase !== 'base' && this.phase !== 'mundo') || this.busy) return; const g = this.g, guest = isMirror(); if (this.mundo?.conduce) this.mundo.baja(); this.busy = true; this.agotado = false; this.cierra(); this.h.hands.leave(true); if (ui.get().phone) this.phone(false); this.bolsa(false); g.grab(false); if (rendido) this.banner('NO PUEDES MÁS');
    g.blackout(async () => { let n: Night; if (guest) { for (let i = 0; i < 80 && !g.coop.flow.str('noche'); i++) await new Promise((r) => setTimeout(r, 60)); const v = g.coop.flow.str('noche'); n = v ? { ...(JSON.parse(v) as Night), books: [], guest: true } : { ...sinCuentas(), guest: true }; } else { n = closeNight(); if (g.coop.on) g.coop.flow.set('noche', JSON.stringify({ ...n, books: [] })); } this.gestos.amanece(); this.set('night'); ui.set({ night: n }); g.grab(false); this.busy = false; this.g.audio.sting(n.in >= n.out ? 'good' : 'bad'); }, 0.5);
  }
  /** Otro día. */
  siguiente() { if (this.phase !== 'night' || this.busy) return; const c = this.cama; this.cama = 'base'; this.busy = true; this.g.grab(true); ui.set({ night: null, card: { top: 'Villagrís', title: `Día ${org.get().day}`, note: clock(org.get().min) } }); this.g.blackout(async () => { if (c === 'hotel') { await this.calle('calle0'); await this.mundo?.salas.amanece('hotel_planta', 'hotel'); } else if (c !== 'base') await this.calle(c === 'caseta' ? 'mesa_caseta' : 'cama_' + c); else await this.local('cama'); this.busy = false; }, 1.4); }
  /** Cambiar de base. */
  mudar(to: PlaceId) { if ((this.phase !== 'base' && this.phase !== 'mundo') || this.busy || org.get().base === to || (to === 'warehouse' && !has('nave')) || isMirror()) return; if (org.get().hold) act({ t: 'soltar' }); org.set({ base: to }); this.guardado = null; this.busy = true; this.phone(false); ui.set({ card: { top: 'Mudanza', title: PLACES[to].name, note: 'Un viaje, de noche' } }); this.set('travel'); this.g.grab(true); this.g.blackout(async () => { await this.local('puerta'); this.busy = false; this.historia.mudanza(to); }, 1.4); }
  /** Lo que se compra con el móvil. Devuelve si se pudo. */
  hacer(a: Act) { if (isMirror()) { this.pedir(a); return true; } const ok = act(a); if (ok) this.trasCompra(a); return ok; }
  private trasCompra(a: Act) { if (['equipo', 'maquina', 'local', 'material', 'cajas', 'contratar'].includes(a.t)) this.g.audio.sting('coin'); if (a.t === 'local') this.historia.local(a.id); if (a.t === 'equipo') this.equip(); if (a.t === 'contratar' && this.base) void this.traer([a.id]).then(() => { this.base?.acomoda(); this.say(a.id, ({ teo: 'Gracias por la oportunidad. ¿Por dónde empiezo?', julia: 'Furgoneta fuera y depósito lleno. Tú dirás.', paco: 'Vale. Pero a mi ritmo.', nela: 'Dame material y déjame trabajar.', encarna: 'Bien. Desde hoy, esto se lleva en serio.' } as Record<string, string>)[a.id] ?? 'Cuando quieras.', 'wave'); }); if (a.t === 'despedir') this.cast[a.id]?.hide(); if (a.t === 'tarea') this.base?.acomoda(); }

  // ------------------------------------------------------------------ la bolsa
  bolsa(on: boolean) { if (on === ui.get().bolsa) return; if (on && (this.busy || !['base', 'mundo'].includes(this.phase) || ui.get().dialogo || ui.get().tienda || ui.get().probador || this.g.player.s.mode !== 'ground')) return; if (on) { if (ui.get().phone) this.phone(false); this.h.leave(); } ui.set({ bolsa: on }); this.g.audio.cloth(1.4); this.suave(on); }
  /** Usar lo que hay en un hueco: empuñar, encender, beber, leer. */
  usa(i: number) {
    const s = org.get(), b = s.bolsa[i]; if (!b) return; const O = OBJETOS[b.id]; if (b.id === 'glock' || b.id === 'linterna') { org.set({ mano: s.mano === i ? -1 : i }); if (this.phase !== 'mundo' && s.mano !== i) this.h.hands.pop(`${O.name}: lista para la calle`); return; }
    if ((b.id === 'cafe' || b.id === 'periodico') && (this.gestos.on || this.g.player.s.mode !== 'ground')) return; if (b.id === 'cafe') { this.bolsa(false); const o = this.gestos.modelo(b); saca(i); this.gestos.bebe(o, () => { this.cafe = 90; this.equip(); this.h.hands.pop('Café: corres más durante un rato'); }); return; } if (b.id === 'fruta' || b.id === 'comida' || b.id === 'bebida') { if (this.gestos.on || this.g.player.s.mode !== 'ground') return; const t = { fruta: 50, comida: 120, bebida: 70 }[b.id]; this.bolsa(false); const o = this.gestos.modelo(b); saca(i); this.gestos.bebe(o, () => { this.espabila(t); this.h.hands.pop(`${O.name}: corres más durante un rato`); }); return; } if (b.id === 'periodico') { this.bolsa(false); const o = this.gestos.modelo(b); saca(i); this.gestos.lee(o, () => { const m = this.marcha.sorpresa(Math.random() < 0.5 ? 'material' : 'nuevo') || this.marcha.sorpresa('material'); this.h.hands.pop(m ? 'Has leído algo útil' : 'Nada útil hoy'); }); return; }
    if (b.id === 'cargador') { this.h.hands.pop('Recarga con la pistola en la mano', false); return; } if (b.id === 'paquete') this.h.hands.pop(`Es para ${NAMES[b.de!]?.nick ?? 'alguien'}`); else if (b.id === 'bombones') this.h.hands.pop('Regálala a quien quieras tener contento'); else if (b.id === 'producto') this.h.hands.pop('Véndelo hablando con la gente'); else if (b.id === 'alijo') { saca(i); if (pide({ t: 'alijo' })) { this.g.audio.cloth(1.4); this.h.hands.pop('Material dentro. Ya está en tu almacén'); } }
  }
  /** Del almacén a la bolsa, para vender en la calle. */
  coge(p: ProductId, q: Quality) { if (this.phase !== 'base' || stockOf(p, q) < 1 || !cabe('producto', org.get(), { p, q })) { this.g.audio.sting('bad'); return; } if (pide({ t: 'sacar', p, q, n: 1 })) { mete('producto', 1, { p, q }); this.g.audio.cloth(0.8); } }
  /** Y vuelta: lo que no se vende, o un pedido que se queda en casa. */
  deja(i: number) { const b = org.get().bolsa[i]; if (!b || (this.phase !== 'base' && !this.mundo?.com.aqui)) return; if (b.id === 'producto') { saca(i); pide({ t: 'meter', p: b.p!, q: b.q ?? 0, n: 1 }); } else if (b.id === 'paquete') { saca(i); pide({ t: 'embolsar', o: b.o!, si: false }); } else return; this.g.audio.cloth(0.8); }
  /** Un rato en el sofá: el reloj corre y las plantas también. */
  private cabezada(min: number) { if (this.busy || this.phase !== 'base' || isMirror()) return; if (org.get().min + min > DIA - 60) { this.h.hands.pop('Para eso, la cama', false); return; } this.busy = true; this.h.leave(); ui.set({ card: { top: 'Una hora después', title: 'Has descansado', note: 'Todo sigue en su sitio' } }); this.g.grab(true); this.g.blackout(async () => { const s = org.get(); org.set({ min: s.min + min, heat: Math.max(0, s.heat - 3) }); crecen(min); this.busy = false; this.g.grab(false); }, 1); }
  /** Pone un mueble en su sitio con las manos. */
  coloca(id: number) { if (this.busy) return false; if (this.phase === 'mundo' && this.mundo?.com.aqui) { this.phone(false); this.bolsa(false); this.h.after(0.25, () => this.mundo?.com.coloca(id)); return true; } if (this.phase !== 'base' || !this.base) return false; this.phone(false); this.h.after(0.25, () => this.base?.muebles.empieza(id)); return true; }
  /** Al suelo y a otra cosa. */
  tira(i: number) { if (this.busy || !['base', 'mundo'].includes(this.phase)) return; this.bolsa(false); this.arma?.guarda(); this.h.hands.leave(); if (!this.gestos.deja(i)) this.g.audio.sting('bad'); }

  // ------------------------------------------------------------------ compañía
  private sent = new Map<string, string>(); private syncT = 0; private n = 0; private pedidos = new Map<string, number>(); private seen = ''; private dia = 0;
  arrived(name: string) { this.toast(name, 'ha llegado a Villagrís', 'Equipo'); }
  left(name: string) { this.toast(name, 'se ha ido de Villagrís', 'Equipo'); if (isMirror() && this.g.coop.host === this.g.coop.me) { watchOther(false); if ((this.phase === 'base' || this.phase === 'mundo') && !this.busy) { this.busy = true; this.guardado = null; this.g.blackout(async () => { await this.local('cama'); this.busy = false; }); } } }
  /** Quien se une espera a ver de quién es la organización. */
  private async espera() { const c = this.g.coop; for (let i = 0; i < 60 && !c.flow.str('host') && c.friends.size; i++) await new Promise((r) => setTimeout(r, 60)); if (!c.friends.size) await new Promise((r) => setTimeout(r, 900)); if (c.host !== c.me) { for (let i = 0; i < 120 && !c.flow.str('org:a'); i++) await new Promise((r) => setTimeout(r, 60)); watchOther(true); this.recibe(); } else c.flow.set('host', c.me); }
  /** Quien manda cuenta cómo va todo, a trozos, y solo lo que cambia. */
  private publica() { const c = this.g.coop, s = org.get(); c.flow.set('host', c.me); const put = (k: string, v: unknown) => { const j = JSON.stringify(v); if (this.sent.get(k) !== j) { this.sent.set(k, j); c.flow.set('org:' + k, j); } }; put('a', { money: s.money, rep: s.rep, guardado: s.guardado, hitos: s.hitos, day: s.day, min: Math.floor(s.min / 4) * 4, heat: Math.round(s.heat), done: s.done, active: s.active, base: s.base, packing: s.packing, earned: s.earned, control: s.control, met: true }); put('m', { muebles: s.muebles, apunto: s.apunto }); put('b', { macetas: s.macetas.map((m) => ({ ...m, g: Math.round(m.g * 200) / 200, agua: Math.round(m.agua * 20) / 20, mimo: Math.round(m.mimo * 20) / 20, vida: Math.round(m.vida * 50) / 50 })), stock: s.stock, raws: s.raws, boxes: s.boxes, made: s.made, today: s.today }); put('c', { machines: s.machines, places: s.places, staff: s.staff, hold: s.hold, coches: s.coches }); put('e', { prov: s.prov, gastado: s.gastado, fermin: s.fermin, obras: s.obras, neg: s.neg, util: s.util, cepas: s.cepas, pintura: s.pintura, acabados: s.acabados }); put('r', { rel: s.rel }); put('h', { hampa: { ...s.hampa, su: s.hampa.su.slice(0, 7), ley: { ...s.hampa.ley, inc: s.hampa.ley.inc.slice(0, 6) }, b: Object.fromEntries(Object.entries(s.hampa.b).map(([k, v]) => [k, { ...v, mem: v.mem.slice(0, 4) }])) } }); put('v', { conocidos: s.conocidos, barrios: s.barrios, ganga: s.ganga, alijos: s.alijos, lotes: s.lotes }); put('n', { notes: s.notes.slice(0, 6), ledger: s.ledger.slice(0, 10), hist: s.hist.slice(-7) }); for (let i = 0; i < 6; i++) { const o = s.orders[i]; put('o' + i, o ? { ...o, talk: o.talk.slice(-4) } : null); }
    for (const f of c.friends.keys()) { const v = c.flow.str('pide:' + f); if (!v) continue; try { for (const [k, a] of JSON.parse(v) as [number, Act][]) if (k > (this.pedidos.get(f) ?? 0)) { this.pedidos.set(f, k); if (act(a)) this.trasCompra(a); } } catch { /* a medias */ } } }
  private cola: [number, Act][] = [];
  private pedir(a: Act) { this.cola = [...this.cola, [++this.n + Date.now() % 1e9, a] as [number, Act]].slice(-8); this.g.coop.flow.set('pide:' + this.g.coop.me, JSON.stringify(this.cola)); }
  private recibe() { const c = this.g.coop; let all = ''; const parts: Partial<OrgState> = {}; for (const k of ['a', 'b', 'm', 'c', 'r', 'v', 'n', 'e']) { const v = c.flow.str('org:' + k); all += v; if (v) try { Object.assign(parts, JSON.parse(v)); } catch { /* a medias */ } } const orders = []; for (let i = 0; i < 6; i++) { const v = c.flow.str('org:o' + i); all += v; if (v && v !== 'null') try { orders.push(JSON.parse(v)); } catch { /* a medias */ } } if (all === this.seen) return; this.seen = all; const mine = org.get(); org.set({ ...parts, orders, owned: mine.owned, look: mine.look, aspecto: mine.aspecto, ropa: mine.ropa, acabado: mine.acabado, bolsa: mine.bolsa, mano: mine.mano, balas: mine.balas, mochila: mine.mochila }); }
  private company(dt: number) {
    const c = this.g.coop; if (!c.on) return; if ((this.syncT -= dt) <= 0) { this.syncT = 0.5; if (isMirror()) this.recibe(); else if (c.host === c.me) this.publica(); else { watchOther(true); this.recibe(); } } if (this.busy) return;
    // quien manda se ha ido a dormir: el día se acaba para todos
    const d = org.get().day; if (isMirror() && this.dia && d > this.dia && this.phase === 'mundo') { this.dia = d; this.noche(); return; } this.dia = d;
  }

  // ------------------------------------------------------------------ teclas y móvil
  key(code: string) {
    if (ui.get().screen !== 'play') return; if (this.cine.on) { if (code === 'Tab' || code === 'Enter') this.cine.salta(); return; } const u = ui.get(), pad = this.g.input.device === 'pad'; if (this.g.coop.friends.size) { const g = ({ Digit7: 'wave', Digit8: 'clap', Digit9: 'shrug', Digit0: 'facepalm' } as Record<string, Gesture>)[code]; if (g) { this.g.coop.gesture(g); return; } }
    if (u.parte) { ui.set({ parte: null }); return; } if (u.recibo) { ui.set({ recibo: false }); return; } if (u.llamada && !u.dialogo) { if (code === 'KeyY') return Contacto.contesta(); if (code === 'KeyN') return Contacto.cuelga(true); } if (u.dialogo || u.tienda || u.probador) return; if (code === 'Tab' || code === 'KeyM') { this.phone(!u.phone); return; } if (code === 'KeyI') { this.bolsa(!u.bolsa); return; } if (u.phone || u.bolsa) return;
    if (code === 'KeyG') { if (this.phase === 'base') { this.base!.embolsa(); return; } if (pad && this.phase === 'mundo') this.otra(); return; } if (code === 'KeyH') { if (this.phase === 'mundo') this.otra(); return; } const n = /^Digit([1-6])$/.exec(code); if (n && (this.phase === 'mundo' || this.phase === 'base')) { const b = org.get().bolsa[+n[1] - 1]; if (b) this.usa(+n[1] - 1); }
  }
  /** Pasa a lo siguiente que se puede llevar en la mano, y luego a nada. */
  private otra() { const s = org.get(), L = s.bolsa.map((b, i) => ({ b, i })).filter(({ b }) => b.id === 'glock' || b.id === 'linterna').map(({ i }) => i); if (!L.length) { this.h.hands.pop('No llevas nada que empuñar', false); return; } const k = L.indexOf(s.mano); org.set({ mano: k + 1 < L.length ? L[k + 1] : -1 }); }
  private handset: THREE.Object3D | null = null; private saca = 0;
  /** El móvil sale del bolsillo, sube hasta la vista y vuelve: `saca` va de 0 (guardado) a 1 (en la mano). */
  private mano(dt: number) {
    const on = ui.get().phone, was = this.saca; this.saca = clamp(this.saca + (on ? dt / 0.34 : -dt / 0.26)); const s = this.g.player.s; if (!this.saca) { if (was) { this.handset!.visible = false; if (!this.h.at && !this.h.hands.on) s.handL = s.handR = null; this.g.crew.palma.R = null; } return; }
    const o = (this.handset ??= (() => { const m = this.g.studio.make('movil'); m.scale.setScalar(1.15); this.g.view.scene.add(m); return m; })()), e = this.saca * this.saca * (3 - 2 * this.saca), sen = s.mode === 'seat', f = [Math.sin(s.yaw), Math.cos(s.yaw)], r = [-f[1], f[0]]; const F = 0.12 + 0.24 * e + Math.sin(e * Math.PI) * 0.07, R = 0.24 - 0.16 * e, y = s.y + 0.88 + 0.4 * e, x = s.x + f[0] * F + r[0] * R, z = s.z + f[1] * F + r[1] * R, tilt = (INCLINA - Math.PI / 2) * e - 1.2 * (1 - e); o.visible = e > 0.12 && !sen; o.position.set(x, y, z); o.rotation.set(tilt, s.yaw + Math.PI, 0, 'YXZ');
    // la palma detrás, los dedos por el canto izquierdo y el pulgar por el derecho
    const n = _a.set(0, -Math.sin(tilt), -Math.cos(tilt)).clone(), u = _b.set(0, Math.cos(tilt), -Math.sin(tilt)).clone(), P = (this.g.crew.palma.R ??= { n: new THREE.Vector3(), u: new THREE.Vector3(), curl: 0.55, k: 0 }); P.n.copy(n); P.u.copy(u).multiplyScalar(0.62).add(new THREE.Vector3(0.78, 0, 0)); P.k = sen ? 0 : e; const w = u.multiplyScalar(-0.06).addScaledVector(n, -0.034); w.x -= 0.075; const cy = f[1], sy = f[0]; s.handR = [x + w.x * cy + w.z * sy, y + w.y, z - w.x * sy + w.z * cy]; s.handL = null;
  }
  /** Se puede sacar en cualquier momento, menos rodando por el suelo. */
  private get libreMovil() { const m = this.g.player.s.mode; return !this.busy && ['base', 'mundo'].includes(this.phase) && (m !== 'seat' || Math.abs(this.mundo?.conduce?.car.speed ?? 9) < 1.5); }
  phone(on: boolean, page?: { app: string; id?: string }) { if (on === ui.get().phone || (on && (!this.libreMovil || ui.get().tienda || ui.get().probador || this.mundo?.com.sentado))) return; const g = this.g; if (on) { this.bolsa(false); this.h.leave(); this.h.hands.leave(); g.player.drop(0); } ui.set({ phone: on, pagina: on ? page ?? null : null }); g.audio.ui(on ? 'select' : 'back'); this.suave(on); }
  /** Con el móvil fuera, la vista baja hasta la mano y queda justo delante de la pantalla: lo que se toca es ese teléfono. Devuelve cuánto ha bajado. */
  asoma(cam: THREE.PerspectiveCamera) {
    const o = this.handset; if (!this.saca || !o?.visible) { this.enMano(''); return 0; } const e = this.saca * this.saca * (3 - 2 * this.saca), el = document.querySelector<HTMLElement>('.phone .device'); if (!el) return 0; const H = innerHeight, k = (MOVIL_ALTO * o.scale.y) / (el.offsetHeight / H), cx = (el.offsetLeft + el.offsetWidth / 2 - innerWidth / 2) / H, cy = (el.offsetTop - H / 2) / H, d = k / (2 * Math.tan((cam.fov * Math.PI) / 360));
    const q = _qm.copy(o.quaternion), P = _a.set(-cx * k, cy * k, d + 0.0049 * o.scale.y).applyQuaternion(q).add(o.position); const from = _b.copy(cam.position), qf = _qn.copy(cam.quaternion); cam.position.lerpVectors(from, P, e); cam.quaternion.slerpQuaternions(qf, q, Math.min(1, e * 1.25)); if (cam.near > 0.03) { cam.near = 0.03; cam.updateProjectionMatrix(); } this.enMano(e > 0.985 ? 'lista' : 'sube'); return e;
  }
  private enMano(v: '' | 'sube' | 'lista') { if (ui.get().enMano !== v) { ui.set({ enMano: v }); if (!v && this.g.view.camera.near < 0.08) { this.g.view.camera.near = 0.08; this.g.view.camera.updateProjectionMatrix(); } } }
  mirar(dx: number, dy = 0) { if (this.mundo?.conduce) this.mundo.mira(dx, dy); }
  /** Se ha cambiado entre ver con los ojos y ver por detrás. */
  vista() { this.mundo?.revista(); }

  // ------------------------------------------------------------------ simulación
  /** Algo en el suelo más cerca que cualquier otra cosa que hacer. */
  private get aMano() { const e = this.gestos.cerca, n = this.h.near; return e && (!n || this.h.dist(e.x, e.z) < this.h.dist(n.x, n.z) + 0.3) ? e : null; }
  before(c: Command): Command {
    if (!this.ready) return c; const u = ui.get(); if (this.cine.on && !this.busy) return this.cine.manda(c); if (this.cruzando) return { ...c, interact: false, action: false, hold: false }; if (this.phase === 'travel' || this.phase === 'night' || this.busy) return still(c); if (u.dialogo || u.bolsa || u.recibo || u.parte || u.tienda || u.probador) { this.arma?.antes(still(c), false); return still(c); } if (this.gestos.on) { this.arma?.antes(still(c), false); return still(c); } if (u.phone) { this.arma?.antes(still(c), false); return { ...still(c), x: c.x * 0.55, z: c.z * 0.55, walk: true }; }
    if (this.g.coop.here.length) { c = { ...c }; this.g.coop.aside(c); } if (this.mundo && this.phase === 'mundo') { c = this.mundo.antes(c); c = this.arma.antes(c, !this.mundo.conduce && !this.g.player.held && this.g.player.s.mode !== 'recover'); return this.h.before(c, true); }
    if (this.phase === 'base' && c.interact && !this.h.at) { const e = this.aMano; if (e) { this.gestos.levanta(e); return still(c); } }
    return this.h.before(c, this.phase === 'base');
  }
  after(vivo = true) {
    if (!this.ready) return; const dt = 1 / 60, p = this.g.player.s; if (!vivo && this.t > 1.5) { for (const a of this.todos) if (a.visible) a.tick(dt, p); if (this.g.coop.on) { this.company(dt); if (this.manda && ['base', 'mundo'].includes(this.phase)) this.marcha.tick(dt); } return; }
    this.suena(dt); this.t += dt; if (this.phase === 'base' || this.phase === 'mundo' || this.cruzando) for (const id in this.portales) { const z = this.portales[id as PlaceId]!; if (z.grupo.visible) z.tick(dt, id === this.donde && (this.cruzando || !this.busy), this.mundo && !this.cruzando ? this.mundo.cerca3(z.grupo.position.x, z.grupo.position.z) : []); } this.cine.tick(dt); if (vivo) this.historia.tick(dt); this.mano(dt); this.gestos.tick(dt); this.company(dt); for (const a of this.todos) if (a.visible) a.tick(dt, p); if (this.phase !== 'night' && this.phase !== 'travel') this.h.update(dt); if (this.mundo && this.phase === 'mundo') { this.mundo.despues(); this.mundo.tick(dt); this.arma.despues(dt); }
    this.conversa.tick(dt); this.venta.tick(dt); if (vivo && !this.busy && !this.cine.on && ['base', 'mundo'].includes(this.phase) && (this.gente += dt) >= 1) { this.gente -= 1; if (org.get().min < DIA) Contacto.pasa(0.9); if (this.manda && !ui.get().dialogo && !ui.get().toast) { const r = cobraReto(); if (r) this.toast(r.name, `${euro(r.paga)} y ${r.rep} de reputación`, 'Objetivo cumplido'); } if (ui.get().llamada && Math.floor(this.t) % 3 === 0) this.timbra(); } if (this.cafe > 0 && (this.cafe -= dt) <= 0) this.equip(); if (vivo && !this.busy && !this.cine.on && this.manda && ['base', 'mundo'].includes(this.phase)) this.marcha.tick(dt); if (this.agotado && !this.busy && !this.cine.on && (this.phase === 'base' || this.phase === 'mundo') && !ui.get().dialogo) this.noche(true);
    if (this.phase === 'base') this.enBase();
  }
  /** Lo que se oye alrededor. */
  private suena(dt: number) { const s = this.g.player.s, m = this.mundo; if (this.phase !== 'base' && !(m && this.phase === 'mundo')) { this.ambiente.tick(dt, null); return; } this.ambiente.tick(dt, { calle: !!m, nave: this.place === 'warehouse', hora: hora(), x: s.x, z: s.z, dentro: m?.dentro ?? '', sala: m?.salas.ficha ? { musica: m.salas.ficha.musica as Musica, rumor: m.salas.ficha.rumor } : undefined, gente: m ? m.peatones.filter((p) => p.a.visible && Math.hypot(p.a.s.x - s.x, p.a.s.z - s.z) < 22).length : 0, coches: m ? m.trafico.coches.map((q) => ({ d: Math.hypot(q.c.pos.x - s.x, q.c.pos.z - s.z), v: q.c.v })) : [], lluvia: this.g.pueblo?.lluvia ?? 0, luces: this.g.claridad > 0.5, conduce: !!m?.conduce, peligro: !!m && (m.ley === 'persigue' || !!m.bandas.pelea), escena: this.cine.on }); }
  private enBase() {
    if (this.busy || this.cine.on) return; if (!ui.get().phone && !ui.get().bolsa && this.planta() !== this.obra) { const dif = this.obra.split(':'), now = this.planta().split(':'); if (dif[1] !== now[1]) { if (isMirror()) this.noche(); return; } if (dif[0] !== now[0]) { this.busy = true; this.g.blackout(async () => { await this.local('puerta'); this.busy = false; }, 1); return; } this.reforma(now[3] !== dif[3] ? 'Sitio nuevo' : now[4] !== dif[4] ? 'Zona de reparto' : 'Máquina nueva', PLACES[this.place].name); return; }
  }

  // ------------------------------------------------------------------ pantalla
  /** Coloca a todo el mundo. */
  frame(dt: number, k: number) {
    if (!this.ready) return; if (!ui.get().card) this.talk(dt); const amb = (x: number, z: number) => clamp(this.g.studioNow.ambient(x, z) * (this.place === 'trastienda' ? 1.35 : 1), this.place === 'pueblo' ? 0.35 : 0.7, 1.7) * (this.cine.on ? (this.place === 'pueblo' ? 1.4 : 2.1) : 1); for (const a of this.todos) a.draw(dt, amb(a.s.x, a.s.z)); this.mundo?.pinta(k, dt, amb); this.g.coop.draw(dt, amb, false); this.h.hands.frame(k); this.fx.update(dt); this.historia.pinta(k, dt); this.hud();
  }
  camera(cam: THREE.PerspectiveCamera, dt: number) { if (!this.ready) return false; const st = this.h.at; if (st?.camera && this.g.player.docked) { st.camera(cam, dt); return true; } if (this.mundo?.camara(cam, dt) || this.base?.camara(cam, dt)) return true; return false; }
  /** El destino que quien juega se ha marcado en el mapa. */ meta: { p: P3; name: string; id?: PersonId } | null = null;
  marca(m: { p?: P3; name: string; id?: PersonId } | null) { this.meta = m ? { p: m.p ?? [0, 0, 0], name: m.name, id: m.id } : null; this.g.audio.ui('select'); ui.set({ meta: m?.name ?? '' }); }
  /** Una sola flecha: en casa, lo siguiente; en la calle, solo lo que tú hayas marcado. */
  target(): THREE.Vector3 | null {
    if (this.cine.on) return null; if (this.phase === 'base') { const d = org.get().day === 1 && settings.get().indica ? this.base?.destino() : null; return d ? this.pointer.set(...d) : null; } if (this.phase === 'mundo' && this.meta && this.mundo) { const m = this.meta, p = m.id ? this.mundo.busca(m.id) : m.p; if (!p) return null; const s = this.g.player.s; if (Math.hypot(p[0] - s.x, p[2] - s.z) < 2.6) { this.meta = null; ui.set({ meta: '' }); return null; } return this.pointer.set(...p); }
    return null;
  }
  private hud() {
    const u = ui.get(), out: Prompt[] = []; if (u.screen !== 'play') return; const L = this.h.hintsNow as Prompt[]; if (this.cine.on) { if (u.prompts.length) ui.set({ prompts: [] }); return; } const tapado = u.phone || !!u.parte || u.recibo || u.bolsa || !!u.dialogo || !!u.tienda || !!u.probador, estreno = org.get().day === 1 && !org.get().done;
    { const C = this.h.hands.centro, v = C.on ? C.vista : this.mundo?.salas.vista ?? null, w = u.centro, r = (m: typeof u.meter) => m && { ...m, v: Math.round(m.v * 200) / 200 }; if (v || w) { const a = v && { ...v, medida: r(v.medida) }; if (JSON.stringify(a) !== JSON.stringify(w)) ui.set({ centro: a }); } }
    if (this.h.hands.centro.on || this.mundo?.salas.sala?.mesa) { /* lo que hay que saber lo cuenta el propio trabajo */ } else if (!tapado && this.phase === 'base') { const y = this.base!.P.you, p = this.g.player.s; if (estreno && Math.hypot(p.x - y.x, p.z - y.z) < 1.4) out.push({ key: 'move', text: 'Andar' }, { key: 'look', text: 'Mirar' }); { const e = this.h.at || this.h.hands.held ? null : this.aMano; if (e) out.push({ key: 'interact', text: `Recoger ${nombreDe(e.b).toLowerCase()}` }); } if (this.base!.enMano) out.push({ key: 'guardar', text: 'A la bolsa' }); out.push(...(L.length ? L.filter((q) => q.key !== 'interact' || !this.aMano) : this.g.common())); if (!this.h.hands.busy) out.push({ key: 'phone', text: 'Móvil' }, ...(estreno ? [{ key: 'bolsa', text: 'Bolsa' } as Prompt] : [])); }
    else if (!tapado && this.phase === 'mundo') { const m = this.mundo!; if (m.com.sentado) out.push({ key: 'look', text: 'Mirar' }, { key: 'action', text: 'Probarlo' }, { key: 'interact', text: 'Salir del coche' }); else if (m.conduce) { if (this.t < 14 || Math.abs(m.conduce.car.speed) < 1) out.push({ key: 'drive', text: 'Conducir' }, { key: 'handbrake', text: 'Freno de mano' }); out.push({ key: 'interact', text: m.com.prueba ? 'Devolverlo' : 'Bajarse' }); } else { if (m.cerca) out.push({ key: 'interact', text: m.cerca.label() }); else out.push(...(L.length ? L : this.g.common())); if (this.arma.armado) { out.push({ key: 'aim', text: 'Apuntar' }); if (org.get().balas < 6 && !this.arma.recarga && lleva('cargador')) out.push({ key: 'recarga', text: 'Recargar' }); } else if (this.t < 12) out.push({ key: 'sprint', text: 'Correr' }, { key: 'phone', text: 'Móvil' }, { key: 'bolsa', text: 'Bolsa' }); } }
    else if (this.h.at) out.push(...L);
    const m = this.h.hands.centro.on ? null : this.h.meterNow; const meter = m && { ...m, v: Math.round(m.v * 100) / 100 }; const old = u.meter; const patch: Partial<typeof u> = {};
    if (out.length !== u.prompts.length || out.some((o, i) => o.text !== u.prompts[i].text || o.key !== u.prompts[i].key)) patch.prompts = out; if ((!meter) !== (!old) || (meter && old && (meter.v !== old.v || meter.label !== old.label || meter.lo !== old.lo))) patch.meter = meter;
    const reloj = this.phase === 'base' || this.phase === 'mundo' ? clock(Math.floor(org.get().min / 5) * 5) : ''; if (reloj !== u.clock) patch.clock = reloj; const al = this.phase === 'base' ? this.base!.alerta : this.phase === 'mundo' ? this.mundo!.alerta : ''; if (al !== u.alert) patch.alert = al;
    if (this.phase === 'base') { const T = this.base!.tareas(); if (T.length !== u.tasks.length || T.some((t, i) => t.id !== u.tasks[i].id || t.text !== u.tasks[i].text || t.done !== u.tasks[i].done || t.count !== u.tasks[i].count)) patch.tasks = T; }
    if (Object.keys(patch).length) ui.set(patch);
  }
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
const sinCuentas = (): Night => { const s = org.get(), b = dayBooks(s.day); return { day: s.day, in: 0, out: 0, made: 0, wages: 0, rent: 0, orders: 0, oops: 0, lost: 0, balance: s.money, books: b }; };
const idle: Command = { x: 0, z: 0, sprint: false, walk: false, jump: false, interact: false, action: false, lookYaw: 0, lookPitch: 0, hold: false, turn: 0, lift: 0, aimX: 0, aimY: 0, spin: 0, brake: false, quarter: false, tip: false, wheel: 0, view: false, aim: false, baja: false };
export const still = (c: Command): Command => ({ ...idle, lookYaw: c.lookYaw, lookPitch: c.lookPitch });
