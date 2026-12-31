import * as THREE from 'three/webgpu';
import type { Game } from '../game/Game';
import { IDLE, Night, Opcion, Phase, Prompt, ui } from '../game/state';
import { contract, Difficulty, DIFFICULTY, LEVELS, NAMES, OBJETOS, PersonId, PlaceId, PLACES, ProductId, ProductionId, Quality } from '../org/catalog';
import { Act, act, bank, cabe, clock, closeNight, dayBooks, has, isMirror, level, levelOf, lleva, mete, org, OrgState, Outcome, owns, pide, resetOrg, saca, setAsk, share, stockOf, tell, watchOther , crecen, DIA} from '../org/org';
import { Marcha } from '../org/marcha';
import { G, RAPIER, groups } from '../physics/Physics';
import type { Command, P3 } from '../player/PlayerController';
import { Base } from './base/Base';
import { Actor, Gesture, invite, Who } from './Cast';
import { Fx } from './Fx';
import type { Production } from './Production';
import { trabajo } from './jobs';
import { Arma } from './mundo/Arma';
import { Calle } from './mundo/Calle';
import { clamp, Stage } from './Stage';

type V = [PersonId | 'jefe', string, Gesture?];
/** Una opción de una conversación, con lo que hace. */
export interface Op extends Opcion { f: () => void }
const pick = <T,>(a: readonly T[], n: number) => a[Math.abs(Math.floor(n)) % a.length];
const MAL: V[] = [['jefe', 'He visto mudanzas de caracoles con más control.', 'facepalm'], ['dov', 'Yo no he visto nada. Y mira que se veía.', 'shrug'], ['jefe', 'Voy a mirar el suelo un momento.', 'facepalm']];
const BIEN: V[] = [['jefe', 'Hecho. Que nadie sonría hasta la esquina.', 'cheer'], ['jefe', 'Eso ha sido elegante. No lo repitas, que se gasta.', 'cheer'], ['dov', 'Por esto madrugo. Por esto y porque me caí de la cama.', 'clap']];
const CHARLA: V[] = [['mara', 'No estoy enfadada. Esta es mi cara.', 'cross'], ['mara', 'La mercería va fatal. Es la tapadera perfecta.', 'shrug'], ['mara', 'Silencio. La Virelia es sensible. Yo también.', 'cross'], ['mara', 'Hoy ha entrado un cliente. Quería botones. Qué susto.', 'shrug'], ['mara', 'Si alguien pregunta, eres mi sobrino. O sobrina. O una lámpara.', 'shrug']];
/** Cuánto corre quien acaba de tomarse un café. */
const CAFE = 1.22;

/** El juego entero: tu local, la calle, los trabajos, la noche y lo que llevas encima. */
export class Flow {
  h!: Stage; fx = new Fx(); cast = {} as Partial<Record<Who | PersonId, Actor>>; job: Production | null = null; base: Base | null = null; mundo: Calle | null = null; arma!: Arma; foco!: THREE.SpotLight; marcha = new Marcha(); phase: Phase = 'base'; place: PlaceId = 'trastienda'; ready = false;
  private t = 0; private queue: { who: PersonId | 'jefe'; text: string; g?: Gesture; at?: P3 | null }[] = []; private lineT = 0; private lineId = 0; private bannerId = 0; private toastId = 0; private idle = 40; private idleN = 0; private pointer = new THREE.Vector3(); private busy = false; private cutAt = 0; /** fijada en las pruebas y en cooperativo; si no, una sorpresa */ seed: number | null = null; private obra = ''; private agotado = false; private cama: 'base' | 'caseta' = 'base'; private guardado: { planta: string; cells: ReturnType<Stage['hands']['cells']['all']> } | null = null; private ops: Op[] = []; private dialogoId = 0; private vuelvoFP = false; private cafe = 0;
  constructor(public g: Game) {
    setAsk((a) => this.pedir(a)); const m = this.marcha; m.alTurno = (id, r) => !!this.base && this.phase === 'base' && this.base.turnos(id, r); m.dormido = (id) => !!this.base?.duerme(id); m.averia = (id) => this.base?.averia(id); m.visita = () => !!this.base && (this.base.visita || !!this.base.alerta); m.suena = () => g.audio.sting('message'); m.alFin = () => (this.agotado = true);
  }
  /** Todas las personas presentes, una sola vez cada una. */
  private get todos() { return [...new Set(Object.values(this.cast))] as Actor[]; }
  private get manda() { return !isMirror() && (!this.g.coop.on || this.g.coop.host === this.g.coop.me); }

  async open() {
    const g = this.g; if (!this.h) { await invite(g.ph, g.view.scene, this.cast, ['mara']); g.view.scene.add(this.fx.group); this.h = new Stage(g.ph, g.props, g.player, g.studio, g.audio, g.cam, this.fx, this.cast as Record<Who, Actor>, (w, t, o) => this.say(w, t, o?.g, o?.at, o?.now), (on) => (g.input.capture = on)); this.h.coop = g.coop; }
    this.guardado = null; this.agotado = false; this.busy = true; try { if (g.coop.on) await this.espera(); await this.local('cama'); } finally { this.busy = false; } this.ready = true; this.equip();
  }
  /** Todo lo comprado que cambia a quien juega. */
  equip() { const m = this.g.player.mods, k = this.cafe > 0 ? CAFE : 1; m.carry = (owns('gloves') ? 4.05 : 3.1) * k; m.throwing = owns('gloves') ? 1.15 : 1; m.sprint = (owns('boots') ? 7.3 : 6.6) * k; m.hard = owns('pads') ? 11.5 : 9; m.rise = owns('pads') ? 2 : 1; const l = org.get().look, d = this.g.crewFx; if (l === 'look_bone') d.dye(0.42, 0.38, 0.31, true); else if (l === 'look_red') d.dye(0.3, 0.032, 0.012, true); else if (l === 'look_navy') d.dye(0.018, 0.034, 0.07, true); else d.dye(1, 1, 1, false); }
  /** Hace venir a alguien (la primera vez hay que cargarlo). */
  traer(ids: PersonId[]) { return invite(this.g.ph, this.g.view.scene, this.cast, ids); }
  close() { this.joined = 0; this.abandon(); this.guardado = null; for (const a of this.todos) a.hide(); this.ready = false; watchOther(false); this.g.player.mods = { carry: 3.1, throwing: 1, sprint: 6.6, hard: 9, rise: 1 }; this.g.crewFx.dye(1, 1, 1, false); this.g.input.soft = false; if (this.handset) this.handset.visible = false; this.saca = 0; ui.set({ ...IDLE }); }
  private abandon() { this.cierra(true); if (this.base) this.guardado = { planta: this.obra, cells: this.h.hands.cells.all() }; this.mundo?.desmonta(); this.mundo = null; this.arma?.guarda(); this.h.strike(); this.job?.dispose(); this.job = null; delete this.cast.jefe; this.base = null; this.set('travel'); this.g.audio.silence(); this.queue = []; this.lineT = 0; this.g.input.capture = false; this.g.player.face = null; if (this.g.player.s.mode === 'seat') this.g.player.seat(false); }
  /** Deja el escenario limpio antes de montar otro. */
  private vacia(at: PlaceId) { const g = this.g; this.abandon(); g.goTo(at); this.place = at; g.props.layout = () => {}; g.props.clear(); g.player.held = null; this.h.place = g.studioNow; this.h.hands.belt = owns('belt'); for (const a of this.todos) { a.suelo = false; a.hide(); } }
  private aqui(x: number, y: number, z: number, yaw: number) { const g = this.g; g.player.teleport(x, y, z, yaw); g.cam.snap(yaw + Math.PI); g.anim.reset(); }

  // ------------------------------------------------------------------ hablar
  say(who: PersonId | 'jefe', text: string, g?: Gesture, at?: P3 | null, now = false) { if (!this.cast[who]) return; if (now) { this.queue = []; this.lineT = 0; } if (this.queue.length < 5) this.queue.push({ who, text, g, at }); }
  private nombre(who: PersonId | 'jefe'): PersonId { return who === 'jefe' ? (this.job?.c.who ?? 'iker') : who; }
  private talk(dt: number) { this.lineT -= dt; if (this.lineT > 0) return; const q = this.queue.shift(); if (!q) { if (ui.get().line) ui.set({ line: null }); return; } const a = this.cast[q.who]; if (!a) return; const hold = 1.1 + q.text.length * 0.052, N = NAMES[this.nombre(q.who)]; this.lineT = hold + 0.25; a.speak(hold * 0.8); if (q.g) a.gesture(q.g, hold, q.at); ui.set({ line: { id: ++this.lineId, who: N.name, role: N.nick, text: q.text, hold } }); }
  /** Algo que se oye al pasar. */
  murmura(text: string, id?: PersonId) { const hold = 1.4 + text.length * 0.05, N = id && NAMES[id]; if (id) this.cast[id]?.speak(hold * 0.8); this.queue = []; this.lineT = hold + 0.2; ui.set({ line: { id: ++this.lineId, who: N ? N.name : 'Transeúnte', role: N ? N.nick : 'Alguien que pasaba', text, hold } }); }
  banner(text: string, hot = false) { ui.set({ banner: { id: ++this.bannerId, text, hot } }); }
  toast(title: string, text: string, top = 'Nuevo rango') { ui.set({ toast: { id: ++this.toastId, top, title, text } }); this.g.audio.sting('good'); }
  private set(p: Phase) { this.phase = p; this.t = 0; ui.set({ phase: p, prompts: [], meter: null, alert: '', arma: null, coche: null, tasks: p === 'prep' ? ui.get().tasks : [] }); }
  sube(n: number) { if (n < 1) return; this.toast(LEVELS[n].name, LEVELS[n].opens); if (this.phase === 'base') this.say('mara', pick(['Ya eres de confianza. No abuses. Bueno, abusa un poco.', 'Ahora tienes contactos. Lávate las manos.', 'Hablas bajo y te hacen caso. Da miedo.', 'Leyenda. Sigues sin saber plegar una caja.'], n - 1), 'clap'); }

  // ------------------------------------------------------------------ conversaciones cara a cara
  charla(who: string, role: string, text: string, ops: Op[]) { if (this.busy) return; if (ui.get().phone) this.phone(false); if (this.h.hands.on) { this.h.hands.leave(true); this.vuelvoFP = true; } this.ops = ops; this.queue = []; this.lineT = 0; ui.set({ line: null, prompts: [], dialogo: { id: ++this.dialogoId, who, role, text, ops: ops.map(({ f: _f, ...o }) => o) } }); this.suave(true); }
  elige(i: number) { const o = this.ops[i]; if (!o || !ui.get().dialogo) return; if (o.off) { this.g.audio.sting('bad'); return; } this.g.audio.ui('select'); o.f(); }
  /** Se acaba la conversación. Sin elegir nada, se queda como estaba. */
  cierra(seco = false) { if (!ui.get().dialogo) return; this.ops = []; ui.set({ dialogo: null }); this.g.player.face = null; if (!seco) { this.suave(false); if (this.vuelvoFP) this.h.hands.enter(); } this.vuelvoFP = false; }
  /** El ratón pasa a ser de una pantalla, o vuelve a la mirada. */
  private suave(on: boolean) { const i = this.g.input; if (i.soft === on) return; i.soft = on; if (on) i.release(); else if (i.enabled) i.lock(); }

  // ------------------------------------------------------------------ el local
  private get donde(): 'trastienda' | 'warehouse' { return org.get().base === 'warehouse' && has('nave') ? 'warehouse' : 'trastienda'; }
  private planta() { const s = org.get(); return `${this.donde}:${s.day}:${Object.keys(s.machines).join('')}:${s.places.filter((p) => p === 'luna' || p === 'estante').join('')}:${s.staff.some((w) => w.id === 'dov' || w.task === 'repartir') ? 1 : 0}`; }
  private epoca() { return `b${this.g.coop.over}:${this.planta()}`; }
  /** Monta la base y se queda en ella: junto a la cama, en la puerta, o donde se estaba si solo ha habido obras. */
  async local(donde: 'cama' | 'puerta' | 'quieto' = 'cama') {
    const g = this.g, at = this.donde, s = org.get(), pose = { ...g.player.s }, antes = this.obra; await g.fetchPlace(at); await invite(g.ph, g.view.scene, this.cast, ['mara', ...s.staff.map((w) => w.id), ...(s.done > 0 ? (['ledesma'] as PersonId[]) : [])]); this.vacia(at); this.obra = this.planta(); const G = this.guardado, mismo = !!G && (donde === 'quieto' ? G.planta === antes : G.planta === this.obra) && G.planta.split(':')[1] === String(s.day);
    if (mismo) { for (const [id, v, n, by] of G!.cells) if (!/^(own|at|x:|gone|w:)/.test(id)) this.h.hands.cells.hear(id, v, n, by); } else if (s.hold && this.manda && ![...g.coop.friends.values()].some((f) => f.e === this.epoca())) act({ t: 'soltar' }); this.guardado = null;
    const b = this.base = new Base(this.h, at, (id) => this.cast[id] ?? null, () => this.manda); b.sube = (n) => this.sube(n); b.socios = () => g.coop.here.map((f) => f.mate.s); b.dormir = () => this.noche(); b.luz = (on) => { this.g.claridad = on ? 1 : 0.16; }; b.salir = () => this.sale(); const P = b.P; b.build(); b.muebles.abre = (app, id) => this.phone(true, { app, id }); b.muebles.deja = (i) => this.deja(i); b.muebles.pasa = (min) => this.cabezada(min); this.h.hands.cells.on('x:e', (v, r) => { if (!r || this.t < 2) return; const pay = Number(String(v).split('|')[0]); share(Math.round(pay * 0.4), 4); this.g.audio.sting('good'); this.h.hands.pop(`Tu parte: +${Math.round(pay * 0.4)} €`); });
    if (at === 'warehouse') for (const [k, x, z, y] of [['carton_l', 6.2, -1.6, 0.2], ['carton_m', 7.1, -1.2, 0.8], ['carton_s', 6.5, -0.4, 0.4]] as const) this.h.prop(k, x, z, y); else for (const [k, x, z, y] of [['carton_s', 6.4, 4.3, 0.3], ['carton_m', 6.35, -0.9, 0.1]] as const) this.h.prop(k, x, z, y);
    const E = P.entrada, you = donde === 'quieto' ? pose : donde === 'puerta' ? { x: E.x + Math.sin(E.yaw) * 0.6, z: E.z + Math.cos(E.yaw) * 0.6, yaw: E.yaw } : P.you; this.aqui(you.x, 0.02, you.z, you.yaw); this.cast.mara!.put(P.mara.x, 0, P.mara.z, P.mara.yaw); b.acomoda(true); this.set('base'); this.idle = 45; g.settle(); g.coop.start(this.epoca()); ui.set({ job: '', verdict: null, slip: null, night: null, clock: '', zone: '' }); this.equip();
  }
  /** Las primeras palabras de Mara, o las de siempre. */
  saluda() {
    const s = org.get(), P = this.base?.P; if (!P) return; if (!s.met) { if (!isMirror()) { org.set({ met: true }); tell('mara', 'Este es mi número. El alquiler, cada noche. Lo demás, cuando quieras.'); } this.say('mara', 'Ya era hora. La cama es incómoda, pero el alquiler es bajo.', 'hail'); this.say('mara', 'Eso de ahí es Virelia. Brilla, canta y está prohibida. La Ordenanza 47.', 'point', [P.v.x, 1.2, P.v.z]); this.say('mara', 'Se vende sola. Bueno, no. La vendes tú. O no la vendas. Yo cobro igual.', 'shrug'); } else this.say('mara', pick(['Buenos días. Es una forma de hablar.', 'Has vuelto. Baja la voz.', 'Te ha crecido la cara de insomnio.'], s.day), 'hail');
  }
  /** De la cama a la calle. */
  sale() { if (this.busy || this.phase !== 'base') return; this.cruza('Villagrís', clock(org.get().min), async () => this.calle(this.donde === 'warehouse' ? 'nave' : 'casa')); }
  /** De la calle a casa. */
  entra() { if (this.busy || this.phase !== 'mundo') return; this.cruza(PLACES[this.donde].name, 'Cierra al entrar', async () => this.local('puerta')); }
  private cruza(title: string, note: string, f: () => Promise<void>) { this.busy = true; this.phone(false); this.bolsa(false); this.g.audio.clunk(1); const lento = !this.g.pueblo; if (lento) ui.set({ card: { top: 'Bajo mano', title, note } }); this.set('travel'); this.g.grab(true); this.g.blackout(async () => { await f(); this.busy = false; }, lento ? 0.4 : 0); }
  /** La calle, entera. */
  private async calle(punto: string) {
    const g = this.g; await g.fetchPlace('pueblo'); if (!this.arma) { this.foco = g.pueblo!.foco; this.arma = new Arma(g, this.foco); this.arma.onTiro = (i) => this.mundo?.tiro(i); } this.vacia('pueblo'); ui.set({ job: '', verdict: null, slip: null, night: null, clock: '' }); const m = this.mundo = new Calle(this); await m.monta(punto); this.set('mundo'); g.settle(); g.coop.start('m' + g.coop.over); this.equip();
  }
  /** Una obra pequeña: la compra aparece en su sitio. */
  private reforma(title: string, note: string) { if (this.busy) return; this.busy = true; this.phone(false); ui.set({ card: { top: 'Reforma', title, note } }); this.g.blackout(async () => { await this.local('quieto'); this.busy = false; this.g.grab(true); this.g.audio.clunk(1.6); this.say('mara', pick(['Montado. Han sobrado tornillos. Eso es bueno.', 'Ya está. Si vibra, es que vive.', 'Lo han subido dos señores. No han preguntado.'], org.get().ledger.length), 'shrug'); }, 1.2); }
  /** Dormir, donde sea. */
  duerme(cama: 'base' | 'caseta') { this.cama = cama; this.noche(); }
  private noche(rendido = false) {
    if ((this.phase !== 'base' && this.phase !== 'mundo') || this.busy) return; const g = this.g, guest = isMirror(); if (this.mundo?.conduce) this.mundo.baja(); this.busy = true; this.agotado = false; this.cierra(); this.h.hands.leave(true); if (ui.get().phone) this.phone(false); this.bolsa(false); g.grab(false); if (rendido) this.banner('TE DUERMES DE PIE');
    g.blackout(async () => { let n: Night; if (guest) { for (let i = 0; i < 80 && !g.coop.flow.str('noche'); i++) await new Promise((r) => setTimeout(r, 60)); const v = g.coop.flow.str('noche'); n = v ? { ...(JSON.parse(v) as Night), books: [], guest: true } : { ...sinCuentas(), guest: true }; } else { n = closeNight(); if (g.coop.on) g.coop.flow.set('noche', JSON.stringify({ ...n, books: [] })); } this.set('night'); ui.set({ night: n }); g.grab(false); this.busy = false; this.g.audio.sting(n.in >= n.out ? 'good' : 'bad'); }, 0.5);
  }
  /** Otro día. */
  siguiente() { if (this.phase !== 'night' || this.busy) return; const c = this.cama; this.cama = 'base'; this.busy = true; this.g.grab(true); ui.set({ night: null, card: { top: 'Villagrís', title: `Día ${org.get().day}`, note: clock(org.get().min) } }); this.g.blackout(async () => { if (c === 'caseta') await this.calle('mesa_caseta'); else await this.local('cama'); this.busy = false; if (this.phase === 'base') this.say('mara', pick(['Arriba. El sol ha salido sin permiso.', 'He dormido cuatro minutos. Estupendos.', 'Día nuevo. Mismos vecinos.'], org.get().day), 'hail'); }, 1.4); }
  /** Cambiar de base. */
  mudar(to: PlaceId) { if ((this.phase !== 'base' && this.phase !== 'mundo') || this.busy || org.get().base === to || (to === 'warehouse' && !has('nave')) || isMirror()) return; if (org.get().hold) act({ t: 'soltar' }); org.set({ base: to }); this.guardado = null; this.busy = true; this.phone(false); ui.set({ card: { top: 'Mudanza', title: PLACES[to].name, note: 'Todo cabe si no se mira' } }); this.set('travel'); this.g.grab(true); this.g.blackout(async () => { await this.local('puerta'); this.busy = false; this.say('mara', 'Lo han traído todo. Menos la caja de cosas importantes.', 'shrug'); }, 1.4); }
  /** Lo que se compra con el móvil. Devuelve si se pudo. */
  hacer(a: Act) { if (isMirror()) { this.pedir(a); return true; } const ok = act(a); if (ok) this.trasCompra(a); return ok; }
  private trasCompra(a: Act) { if (['equipo', 'maquina', 'local', 'material', 'cajas', 'contratar'].includes(a.t)) this.g.audio.sting('coin'); if (a.t === 'equipo') this.equip(); if (a.t === 'contratar' && this.base) void this.traer([a.id]).then(() => { this.base?.acomoda(); this.say(a.id, ({ teo: '¡Contratado! ¡No tocaré nada! ¿Qué toco?', dov: 'Ya estoy. La furgoneta también, pero respira peor.', paco: 'Empiezo ya. En cuanto me siente.', nela: 'Ya he terminado. ¿Qué era?', encarna: 'Bien. Que se enderece todo el mundo.' } as Record<string, string>)[a.id] ?? 'Aquí estoy.', 'wave'); }); if (a.t === 'despedir') this.cast[a.id]?.hide(); if (a.t === 'tarea') this.base?.acomoda(); }

  // ------------------------------------------------------------------ la bolsa
  bolsa(on: boolean) { if (on === ui.get().bolsa) return; if (on && (this.busy || !['base', 'mundo'].includes(this.phase) || ui.get().dialogo || this.g.player.s.mode !== 'ground')) return; if (on) { if (ui.get().phone) this.phone(false); this.h.leave(); } ui.set({ bolsa: on }); this.g.audio.cloth(1.4); this.suave(on); }
  /** Usar lo que hay en un hueco: empuñar, encender, beber, leer. */
  usa(i: number) {
    const s = org.get(), b = s.bolsa[i]; if (!b) return; const O = OBJETOS[b.id]; if (b.id === 'glock' || b.id === 'linterna') { org.set({ mano: s.mano === i ? -1 : i }); if (this.phase !== 'mundo' && s.mano !== i) this.h.hands.pop(`${O.name}: lista para la calle`); return; }
    if (b.id === 'cafe') { saca(i); this.cafe = 90; this.equip(); this.g.audio.cloth(1); this.h.hands.pop('Café: corres más durante un rato'); return; } if (b.id === 'periodico') { saca(i); const m = this.marcha.sorpresa(Math.random() < 0.5 ? 'material' : 'nuevo') || this.marcha.sorpresa('material'); this.h.hands.pop(m ? 'Has leído algo útil' : 'Nada útil. El crucigrama, sí'); return; }
    if (b.id === 'cargador') { this.h.hands.pop('Recarga con la pistola en la mano', false); return; } if (b.id === 'paquete') this.h.hands.pop(`Es para ${NAMES[b.de!]?.nick ?? 'alguien'}`); else if (b.id === 'bombones') this.h.hands.pop('Regálalos a quien quieras contentar'); else if (b.id === 'producto') this.h.hands.pop('Véndelo hablando con la gente'); else if (b.id === 'perdido') this.h.hands.pop('Devuélveselo a Iker, en Transportes Norte');
  }
  /** Del almacén a la bolsa, para vender en la calle. */
  coge(p: ProductId, q: Quality) { if (this.phase !== 'base' || stockOf(p, q) < 1 || !cabe('producto', org.get(), { p, q })) { this.g.audio.sting('bad'); return; } if (pide({ t: 'sacar', p, q, n: 1 })) { mete('producto', 1, { p, q }); this.g.audio.cloth(0.8); } }
  /** Y vuelta: lo que no se vende, o un pedido que se queda en casa. */
  deja(i: number) { const b = org.get().bolsa[i]; if (!b || this.phase !== 'base') return; if (b.id === 'producto') { saca(i); pide({ t: 'meter', p: b.p!, q: b.q ?? 0, n: 1 }); } else if (b.id === 'paquete') { saca(i); pide({ t: 'embolsar', o: b.o!, si: false }); } else return; this.g.audio.cloth(0.8); }
  /** Un rato en el sofá: el reloj corre y las plantas también. */
  private cabezada(min: number) { if (this.busy || this.phase !== 'base' || isMirror()) return; if (org.get().min + min > DIA - 60) { this.h.hands.pop('Para eso, la cama', false); return; } this.busy = true; this.h.leave(); ui.set({ card: { top: 'Una hora después', title: 'La cabezada', note: 'Nadie ha preguntado por ti' } }); this.g.grab(true); this.g.blackout(async () => { const s = org.get(); org.set({ min: s.min + min, heat: Math.max(0, s.heat - 3) }); crecen(min); this.busy = false; this.g.grab(false); }, 1); }
  /** Pone un mueble en su sitio con las manos. */
  coloca(id: number) { if (this.busy || this.phase !== 'base' || !this.base) return false; this.phone(false); this.h.after(0.25, () => this.base?.muebles.empieza(id)); return true; }
  /** Al suelo y a otra cosa. */
  tira(i: number) { const b = org.get().bolsa[i]; if (!b) return; if (b.id === 'paquete') { saca(i); pide({ t: 'embolsar', o: b.o!, si: false }); this.h.hands.pop('El pedido vuelve a la balda'); return; } saca(i, b.n); this.g.audio.impact('card', 3, this.g.player.s); }

  // ------------------------------------------------------------------ compañía
  private joined = 0; private agreed: (Outcome & { why: string }) | null = null; private judged = false; private sent = new Map<string, string>(); private syncT = 0; private n = 0; private pedidos = new Map<string, number>(); private seen = ''; private dia = 0;
  arrived(name: string) { this.toast(name, 'ha llegado a Villagrís', 'Equipo'); }
  left(name: string) { this.toast(name, 'se ha ido de Villagrís', 'Equipo'); if (isMirror() && this.g.coop.host === this.g.coop.me) { watchOther(false); if ((this.phase === 'base' || this.phase === 'mundo') && !this.busy) { this.busy = true; this.guardado = null; this.g.blackout(async () => { await this.local('cama'); this.busy = false; }); } } }
  /** Quien se une espera a ver de quién es la organización. */
  private async espera() { const c = this.g.coop; for (let i = 0; i < 60 && !c.flow.str('host') && c.friends.size; i++) await new Promise((r) => setTimeout(r, 60)); if (!c.friends.size) await new Promise((r) => setTimeout(r, 900)); if (c.host !== c.me) { for (let i = 0; i < 120 && !c.flow.str('org:a'); i++) await new Promise((r) => setTimeout(r, 60)); watchOther(true); this.recibe(); } else c.flow.set('host', c.me); }
  /** Quien manda cuenta cómo va todo, a trozos, y solo lo que cambia. */
  private publica() { const c = this.g.coop, s = org.get(); c.flow.set('host', c.me); const put = (k: string, v: unknown) => { const j = JSON.stringify(v); if (this.sent.get(k) !== j) { this.sent.set(k, j); c.flow.set('org:' + k, j); } }; put('a', { money: s.money, rep: s.rep, day: s.day, min: Math.floor(s.min / 4) * 4, heat: Math.round(s.heat), done: s.done, active: s.active, base: s.base, packing: s.packing, earned: s.earned, control: s.control, met: true }); put('m', { muebles: s.muebles, apunto: s.apunto }); put('b', { macetas: s.macetas.map((m) => ({ ...m, g: Math.round(m.g * 200) / 200, agua: Math.round(m.agua * 20) / 20, mimo: Math.round(m.mimo * 20) / 20, vida: Math.round(m.vida * 50) / 50 })), stock: s.stock, raws: s.raws, boxes: s.boxes, made: s.made, today: s.today }); put('c', { machines: s.machines, places: s.places, staff: s.staff, hold: s.hold, coches: s.coches }); put('r', { rel: s.rel }); put('v', { conocidos: s.conocidos, barrios: s.barrios, ganga: s.ganga, bultos: s.bultos }); put('n', { notes: s.notes.slice(0, 6), ledger: s.ledger.slice(0, 10), hist: s.hist.slice(-7) }); for (let i = 0; i < 6; i++) { const o = s.orders[i]; put('o' + i, o ? { ...o, talk: o.talk.slice(-4) } : null); }
    for (const f of c.friends.keys()) { const v = c.flow.str('pide:' + f); if (!v) continue; try { for (const [k, a] of JSON.parse(v) as [number, Act][]) if (k > (this.pedidos.get(f) ?? 0)) { this.pedidos.set(f, k); if (act(a)) this.trasCompra(a); } } catch { /* a medias */ } } }
  private cola: [number, Act][] = [];
  private pedir(a: Act) { this.cola = [...this.cola, [++this.n + Date.now() % 1e9, a] as [number, Act]].slice(-8); this.g.coop.flow.set('pide:' + this.g.coop.me, JSON.stringify(this.cola)); }
  private recibe() { const c = this.g.coop; let all = ''; const parts: Partial<OrgState> = {}; for (const k of ['a', 'b', 'm', 'c', 'r', 'v', 'n']) { const v = c.flow.str('org:' + k); all += v; if (v) try { Object.assign(parts, JSON.parse(v)); } catch { /* a medias */ } } const orders = []; for (let i = 0; i < 6; i++) { const v = c.flow.str('org:o' + i); all += v; if (v && v !== 'null') try { orders.push(JSON.parse(v)); } catch { /* a medias */ } } if (all === this.seen) return; this.seen = all; const mine = org.get(); org.set({ ...parts, orders, owned: mine.owned, look: mine.look, bolsa: mine.bolsa, mano: mine.mano, balas: mine.balas, mochila: mine.mochila }); }
  private company(dt: number) {
    const c = this.g.coop; if (!c.on) return; if ((this.syncT -= dt) <= 0) { this.syncT = 0.5; if (isMirror()) this.recibe(); else if (c.host === c.me) this.publica(); else { watchOther(true); this.recibe(); } } if (this.busy) return;
    // quien manda se ha ido a dormir: el día se acaba para todos
    const d = org.get().day; if (isMirror() && this.dia && d > this.dia && this.phase === 'mundo') { this.dia = d; this.noche(); return; } this.dia = d; const k = c.call; if (k && k.n > this.joined && c.over < k.n) { if (c.who(k.by)) this.toast(contract(k.id).title, `${c.who(k.by)} ha aceptado un trabajo`, 'Equipo'); this.travel(k.id, k.d); }
  }

  // ------------------------------------------------------------------ trabajos por encargo
  accept(id: ProductionId, difficulty: Difficulty = 0) { if ((this.phase !== 'base' && this.phase !== 'mundo') || this.busy || this.base?.visita || contract(id).level > level() || DIFFICULTY[difficulty].level > level()) return false; if (this.g.coop.on) this.g.coop.book(id, difficulty); this.travel(id, difficulty); return true; }
  private travel(id: ProductionId, difficulty: Difficulty) {
    this.busy = true; this.queue = []; this.lineT = 0; let c = contract(id); this.cierra(); if (ui.get().phone) this.phone(false); this.bolsa(false); ui.set({ job: id, difficulty, card: { top: c.company, title: c.title, note: c.brief } }); this.g.audio.sting('good'); this.set('travel'); this.g.grab(true);
    this.g.blackout(async () => { const k = this.g.coop.on ? this.g.coop.call : null; if (k) { this.joined = k.n; if (k.id !== id || k.d !== difficulty) { id = k.id; difficulty = k.d; c = contract(id); ui.set({ job: id, difficulty, card: { top: c.company, title: c.title, note: c.brief } }); } } await this.g.fetchPlace('warehouse'); await this.traer([c.who, 'teo', 'dov']); this.vacia('warehouse'); this.monta(id, difficulty, k?.seed); }, 1.6);
  }
  private monta(id: ProductionId, difficulty: Difficulty, seed = this.seed) {
    const g = this.g, w = contract(id).who; this.cast.jefe = this.cast[w]; const j = this.job = trabajo(id, this.h, difficulty, seed ?? (Math.random() * 1e6) | 0); this.agreed = null; this.judged = false; j.build(); const s = j.start, e = j.entry ?? s; this.aqui(e.x, 0.02, e.z, e.yaw); for (const k of ['jefe', 'teo', 'dov'] as Who[]) { const q = j.crew[k]; this.cast[k]!.put(q.x, 0, q.z, q.yaw); } g.coop.start('j' + this.joined); if (g.coop.on) g.coop.share();
    g.settle(); this.busy = false; this.set('prep'); for (const [q, t] of j.intro) this.say(q, t, q === 'jefe' ? 'point' : '', q === 'jefe' ? [s.x, 1, s.z] : null);
  }
  /** Se pone a prueba en cuanto se termina: sin vuelta atrás. */
  private test() { const g = this.g, j = this.job!, was = j.goals; this.h.leave(); this.h.hands.leave(true); g.player.drop(0); this.h.clearTimers(); this.agreed = null; this.judged = false; this.queue = []; this.lineT = 0; j.begin(); j.goals = was; ui.set({ verdict: null, clock: '' }); this.set('faena'); j.go(); }
  private acaba() { const j = this.job!, g = this.g; this.set('cierre'); this.cutAt = 1.5; this.banner(j.ok ? 'HECHO' : 'SE ACABÓ'); g.audio.loop('engine', 0); g.audio.loop('chase', 0); g.audio.loop('skid', 0); g.audio.sting(j.ok ? 'good' : 'bad'); const L: V = j.closing ? [j.closing[0], j.closing[1], j.ok ? 'clap' : 'facepalm'] : pick(j.ok ? BIEN : MAL, org.get().ledger.length); this.say(L[0], L[1], L[2], null, true); if (j.ok) { this.cast.teo!.gesture('cheer', 3); this.cast.dov!.gesture('clap', 3); } }
  /** Un solo veredicto para todos. */
  private judging() {
    const j = this.job!, c = this.g.coop; if (!this.judged) { this.judged = true; if (c.on) c.post(j.outcome(), j.why); }
    if (!this.agreed) { const own = { ...j.outcome(), why: j.why }, r = c.on ? c.verdict(own) : own; if (!r) return; this.agreed = r; ui.set({ verdict: { ok: r.ok, title: r.ok ? 'Trabajo hecho' : 'Trabajo terminado', note: r.why, score: Math.round((r.ok ? 40 : 0) + (j.c.goals.filter((q) => r.goals[q.id]).length / j.c.goals.length) * 60 * clamp(r.performance * 0.5 + 0.5)) } }); }
    if (c.here.length && !this.busy && c.cells.str('next') === 'print') this.print();
  }
  /** Dar por bueno el resultado y cobrar. */
  print() { if (this.phase !== 'cierre' || this.busy || !this.agreed) return; if (this.g.coop.here.length) this.g.coop.cells.set('next', 'print'); this.pay(); }
  private pay() { const j = this.job!, c = this.g.coop, o = this.agreed ?? j.outcome(); ui.set({ verdict: null }); let r: ReturnType<typeof bank>; if (isMirror()) { r = { slip: { lines: [{ label: 'Tu parte del trabajo', amount: Math.round(j.c.base * 0.4), kind: 'base' }], total: o.ok ? Math.round(j.c.base * 0.4) : 20, rep: 4, score: Math.round((o.ok ? 60 : 20) + o.performance * 40) }, record: false, levelUp: -1 }; r.slip.lines[0].amount = r.slip.total; share(r.slip.total, r.slip.rep); } else r = bank(j.c.id, j.difficulty, o, c.here.length); if (c.on) c.flow.set('over', Math.max(c.over, this.joined)); this.set('slip'); ui.set({ slip: { ...r.slip, title: j.c.title, record: r.record, levelUp: r.levelUp } }); this.g.audio.sting(r.slip.total > 0 ? 'good' : 'bad'); this.g.grab(false); }
  /** Cerrar el recibo y salir a la calle. */
  done() { if (this.phase !== 'slip' || this.busy) return; const up = ui.get().slip?.levelUp ?? -1; this.volver(() => this.sube(up)); }
  private volver(f?: () => void) { const w = this.job?.c.who; this.busy = true; this.g.grab(true); this.g.blackout(async () => { await this.calle(w === 'tono' ? 'taller' : 'patio'); this.busy = false; f?.(); }); }
  walkOff() { if (this.busy || !this.job) return; const c = this.g.coop; if (c.on && !c.here.length) c.flow.set('over', Math.max(c.over, this.joined)); const w = this.job.c.who; this.volver(() => { if (!isMirror()) tell(w, 'Te has ido. En mitad. Lo respeto, pero no se cobra.'); }); }

  // ------------------------------------------------------------------ teclas y móvil
  key(code: string) {
    if (ui.get().screen !== 'play') return; const u = ui.get(), pad = this.g.input.device === 'pad'; if (this.g.coop.friends.size) { const g = ({ Digit7: 'wave', Digit8: 'clap', Digit9: 'shrug', Digit0: 'facepalm' } as Record<string, Gesture>)[code]; if (g) { this.g.coop.gesture(g); return; } }
    if (u.dialogo) return; if (code === 'Tab' || code === 'KeyM') { this.phone(!u.phone); return; } if (code === 'KeyI') { this.bolsa(!u.bolsa); return; } if (u.phone || u.bolsa) return; if (this.phase === 'cierre' && u.verdict) { if (code === 'KeyY' || code === 'Enter' || code === 'KeyG') this.print(); return; }
    if (code === 'KeyG') { if (this.phase === 'base') { this.base!.embolsa(); return; } if (pad && this.phase === 'mundo') this.otra(); return; } if (code === 'KeyH') { if (this.phase === 'mundo') this.otra(); return; } const n = /^Digit([1-6])$/.exec(code); if (n && (this.phase === 'mundo' || this.phase === 'base')) { const b = org.get().bolsa[+n[1] - 1]; if (b) this.usa(+n[1] - 1); }
  }
  /** Pasa a lo siguiente que se puede llevar en la mano, y luego a nada. */
  private otra() { const s = org.get(), L = s.bolsa.map((b, i) => ({ b, i })).filter(({ b }) => b.id === 'glock' || b.id === 'linterna').map(({ i }) => i); if (!L.length) { this.h.hands.pop('No llevas nada que empuñar', false); return; } const k = L.indexOf(s.mano); org.set({ mano: k + 1 < L.length ? L[k + 1] : -1 }); }
  private handset: THREE.Object3D | null = null; private saca = 0;
  /** El móvil sale del bolsillo, sube hasta la vista y vuelve: `saca` va de 0 (guardado) a 1 (en la mano). */
  private mano(dt: number) {
    const on = ui.get().phone, was = this.saca; this.saca = clamp(this.saca + (on ? dt / 0.34 : -dt / 0.26)); const s = this.g.player.s; if (!this.saca) { if (was) { this.handset!.visible = false; if (!this.h.at && !this.h.hands.on) s.handL = s.handR = null; } return; }
    const o = (this.handset ??= (() => { const m = this.g.studio.make('movil'); m.scale.setScalar(1.15); this.g.view.scene.add(m); return m; })()), e = this.saca * this.saca * (3 - 2 * this.saca), f = [Math.sin(s.yaw), Math.cos(s.yaw)], r = [-f[1], f[0]]; const F = 0.12 + 0.21 * e + Math.sin(e * Math.PI) * 0.07, R = 0.24 - 0.19 * e, y = s.y + 0.9 + 0.4 * e, x = s.x + f[0] * F + r[0] * R, z = s.z + f[1] * F + r[1] * R; o.visible = e > 0.12 && s.mode !== 'seat'; o.position.set(x, y, z); o.rotation.set((0.95 - Math.PI / 2) * e - 1.2 * (1 - e), s.yaw + Math.PI, 0, 'YXZ'); s.handR = [x + r[0] * 0.03, y - 0.05, z + r[1] * 0.03]; s.handL = e > 0.75 ? [x - r[0] * 0.03, y - 0.06, z - r[1] * 0.03] : null;
  }
  /** Se puede sacar en cualquier momento, menos rodando por el suelo. */
  private get libreMovil() { const m = this.g.player.s.mode; return !this.busy && ['base', 'mundo', 'prep'].includes(this.phase) && (m !== 'seat' || Math.abs(this.mundo?.conduce?.car.speed ?? 9) < 1.5); }
  phone(on: boolean, page?: { app: string; id?: string }) { if (on === ui.get().phone || (on && !this.libreMovil)) return; const g = this.g; if (on) { this.bolsa(false); this.h.leave(); this.h.hands.leave(); g.player.drop(0); } ui.set({ phone: on, pagina: on ? page ?? null : null }); g.audio.ui(on ? 'select' : 'back'); this.suave(on); }
  /** Con el móvil fuera, la cámara se asoma por encima del hombro para verlo en la mano. */
  asoma(cam: THREE.PerspectiveCamera, x: number, y: number, z: number) {
    if (!this.saca || !this.handset?.visible || this.g.player.s.mode === 'seat') return; const e = this.saca * this.saca * (3 - 2 * this.saca), w = this.g.yaw, f = [Math.sin(w), Math.cos(w)], r = [-f[1], f[0]]; const P = _a.set(x - f[0] * 0.3 - r[0] * 0.5, y + 1.86, z - f[1] * 0.3 - r[1] * 0.5), L = _b.set(x + f[0] * 0.62 + r[0] * 0.44, y + 1.2, z + f[1] * 0.62 + r[1] * 0.44), q = cam.quaternion.clone(), d = this.g.ph.world.castShape({ x, y: y + 1.6, z }, { x: 0, y: 0, z: 0, w: 1 }, { x: P.x - x, y: P.y - y - 1.6, z: P.z - z }, new RAPIER.Ball(0.12), 0, 1, true, undefined, groups(G.PLAYER, G.WORLD));
    if (d) P.set(x, y + 1.6, z).lerp(_c.set(x - f[0] * 0.3 - r[0] * 0.5, y + 1.86, z - f[1] * 0.3 - r[1] * 0.5), Math.max(0.15, d.time_of_impact - 0.05)); const from = cam.position.clone(); cam.position.copy(P); cam.lookAt(L); const to = cam.quaternion.clone(); cam.position.lerpVectors(from, P, e); cam.quaternion.slerpQuaternions(q, to, e);
  }
  mirar(dx: number) { if (this.mundo?.conduce) this.mundo.mira(dx); }

  // ------------------------------------------------------------------ simulación
  before(c: Command): Command {
    if (!this.ready) return c; const u = ui.get(); if (this.phase === 'travel' || this.phase === 'slip' || this.phase === 'night' || this.busy) return still(c); if (u.dialogo || u.bolsa) { this.arma?.antes(still(c), false); return still(c); } if (u.phone) { this.arma?.antes(still(c), false); return { ...still(c), x: c.x * 0.55, z: c.z * 0.55, walk: true }; }
    if (this.phase === 'cierre' && this.t > 0.6) c = still(c); if (this.g.coop.here.length) { c = { ...c }; this.g.coop.aside(c); } if (this.mundo && this.phase === 'mundo') { c = this.mundo.antes(c); c = this.arma.antes(c, !this.mundo.conduce && !this.g.player.held && this.g.player.s.mode !== 'recover'); return this.h.before(c, true); }
    return this.h.before(c, this.phase === 'base' || this.phase === 'prep');
  }
  after(vivo = true) {
    if (!this.ready) return; const dt = 1 / 60, p = this.g.player.s, j = this.job; if (!vivo && this.t > 1.5) { for (const a of this.todos) if (a.visible) a.tick(dt, p); if (this.g.coop.on) { this.company(dt); if (this.manda && ['base', 'mundo', 'prep'].includes(this.phase)) this.marcha.tick(dt); } return; }
    this.t += dt; this.mano(dt); this.company(dt); for (const a of this.todos) if (a.visible) a.tick(dt, p); if (this.phase !== 'night' && this.phase !== 'travel') this.h.update(dt); j?.after(dt); if (this.mundo && this.phase === 'mundo') { this.mundo.despues(); this.mundo.tick(dt); this.arma.despues(dt); }
    if (this.cafe > 0 && (this.cafe -= dt) <= 0) this.equip(); if (vivo && !this.busy && this.manda && ['base', 'mundo', 'prep', 'faena', 'cierre'].includes(this.phase)) this.marcha.tick(dt); if (this.agotado && !this.busy && (this.phase === 'base' || this.phase === 'mundo') && !ui.get().dialogo) this.noche(true);
    if (this.phase === 'base') this.enBase(dt); else if (this.phase === 'prep') { if ((j as unknown as { sent: boolean }).sent) this.test(); } else if (this.phase === 'faena') { j!.t += dt; j!.run(dt, idle); if (this.phase === 'faena' && j!.over) this.acaba(); } else if (this.phase === 'cierre' && !this.busy && this.t > this.cutAt) this.judging();
  }
  private enBase(dt: number) {
    if (this.busy) return; const s = this.g.player.s, b = this.base!; if (!ui.get().phone && !ui.get().bolsa && this.planta() !== this.obra) { const dif = this.obra.split(':'), now = this.planta().split(':'); if (dif[1] !== now[1]) { if (isMirror()) this.noche(); return; } if (dif[0] !== now[0]) { this.busy = true; this.g.blackout(async () => { await this.local('puerta'); this.busy = false; }, 1); return; } this.reforma(now[3] !== dif[3] ? 'Sitio nuevo' : now[4] !== dif[4] ? 'Zona de reparto' : 'Máquina nueva', PLACES[this.place].name); return; }
    if ((this.idle -= dt) <= 0 && !b.alerta) { this.idle = 60; const L = pick(CHARLA, this.idleN++); if (!this.queue.length) this.say(L[0], L[1], L[2]); } const a = this.cast.mara!; if (!a.busy) a.watch(Math.hypot(a.s.x - s.x, a.s.z - s.z) < 3.4 ? s : null);
  }

  // ------------------------------------------------------------------ pantalla
  /** Coloca a todo el mundo. */
  frame(dt: number, k: number) {
    if (!this.ready) return; if (!ui.get().card) this.talk(dt); const amb = (x: number, z: number) => clamp(this.g.studioNow.ambient(x, z) * (this.place === 'trastienda' ? 1.35 : 1), this.place === 'pueblo' ? 0.35 : 0.7, 1.7); for (const a of this.todos) a.draw(dt, amb(a.s.x, a.s.z)); this.mundo?.pinta(k, dt, amb); this.g.coop.draw(dt, amb, false); this.job?.render(k, dt); this.h.hands.frame(k); this.fx.update(dt); this.hud();
  }
  camera(cam: THREE.PerspectiveCamera, dt: number) { if (!this.ready) return false; const st = this.h.at; if (st?.camera && this.g.player.docked) { st.camera(cam, dt); return true; } if (this.mundo?.camara(cam, dt)) return true; if (this.job?.direct && (this.phase === 'faena' || this.phase === 'cierre')) { this.job.direct(cam, dt); return true; } return false; }
  /** El destino que quien juega se ha marcado en el mapa. */ meta: { p: P3; name: string; id?: PersonId } | null = null;
  marca(m: { p?: P3; name: string; id?: PersonId } | null) { this.meta = m ? { p: m.p ?? [0, 0, 0], name: m.name, id: m.id } : null; this.g.audio.ui('select'); ui.set({ meta: m?.name ?? '' }); }
  /** Una sola flecha: en casa, lo siguiente; en la calle, solo lo que tú hayas marcado. */
  target(): THREE.Vector3 | null {
    if (this.phase === 'base') { const d = this.base?.destino(); return d ? this.pointer.set(...d) : null; } if (this.phase === 'mundo' && this.meta && this.mundo) { const m = this.meta, p = m.id ? this.mundo.busca(m.id) : m.p; if (!p) return null; const s = this.g.player.s; if (Math.hypot(p[0] - s.x, p[2] - s.z) < 2.6) { this.meta = null; ui.set({ meta: '' }); return null; } return this.pointer.set(...p); }
    if (this.phase !== 'prep' || this.h.at) return null; const t = this.h.tasks.find((q) => !q.done() && !q.optional), s = t?.spot(); return s ? this.pointer.set(s[0], s[1], s[2]) : null;
  }
  private hud() {
    const u = ui.get(), j = this.job, out: Prompt[] = []; if (u.screen !== 'play') return; const L = this.h.hintsNow as Prompt[], tapado = u.phone || u.bolsa || !!u.dialogo, estreno = org.get().day === 1 && !org.get().done;
    if (!tapado && this.phase === 'base') { const y = this.base!.P.you, p = this.g.player.s; if (estreno && Math.hypot(p.x - y.x, p.z - y.z) < 1.4) out.push({ key: 'move', text: 'Andar' }, { key: 'look', text: 'Mirar' }); if (this.base!.enMano) out.push({ key: 'guardar', text: 'A la bolsa' }); out.push(...(L.length ? L : this.g.common())); if (!this.h.hands.busy) out.push({ key: 'phone', text: 'Móvil' }, ...(estreno ? [{ key: 'bolsa', text: 'Bolsa' } as Prompt] : [])); }
    else if (!tapado && this.phase === 'mundo') { const m = this.mundo!; if (m.conduce) { if (this.t < 14 || Math.abs(m.conduce.car.speed) < 1) out.push({ key: 'drive', text: 'Conducir' }, { key: 'handbrake', text: 'Freno de mano' }); out.push({ key: 'interact', text: 'Bajarse' }); } else { if (m.cerca) out.push({ key: 'interact', text: m.cerca.label() }); else out.push(...(L.length ? L : this.g.common())); if (this.arma.armado) { out.push({ key: 'aim', text: 'Apuntar' }); if (org.get().balas < 6 && !this.arma.recarga && lleva('cargador')) out.push({ key: 'recarga', text: 'Recargar' }); } else if (this.t < 12) out.push({ key: 'sprint', text: 'Correr' }, { key: 'phone', text: 'Móvil' }, { key: 'bolsa', text: 'Bolsa' }); } }
    else if (this.h.at) out.push(...L); else if (this.phase === 'prep' || this.phase === 'faena') out.push(...(L.length ? L : this.phase === 'faena' && j!.hud.length ? j!.hud : this.g.common()));
    const m = this.h.meterNow ?? (this.phase === 'faena' ? j!.meter : null); const meter = m && { ...m, v: Math.round(m.v * 100) / 100 }; const old = u.meter; const patch: Partial<typeof u> = {};
    if (out.length !== u.prompts.length || out.some((o, i) => o.text !== u.prompts[i].text || o.key !== u.prompts[i].key)) patch.prompts = out; if ((!meter) !== (!old) || (meter && old && (meter.v !== old.v || meter.label !== old.label || meter.lo !== old.lo))) patch.meter = meter;
    const reloj = this.phase === 'base' || this.phase === 'mundo' ? clock(Math.floor(org.get().min / 5) * 5) : this.phase === 'faena' || this.phase === 'prep' ? j!.clock : ''; if (reloj !== u.clock) patch.clock = reloj; const al = this.phase === 'base' ? this.base!.alerta : this.phase === 'mundo' ? this.mundo!.alerta : ''; if (al !== u.alert) patch.alert = al;
    if (this.phase === 'prep' || this.phase === 'base') { const T = this.phase === 'base' ? this.base!.tareas() : this.h.tasks.map((t) => ({ id: t.id, text: t.text, count: t.count?.() ?? '', done: t.done() })); if (T.length !== u.tasks.length || T.some((t, i) => t.id !== u.tasks[i].id || t.text !== u.tasks[i].text || t.done !== u.tasks[i].done || t.count !== u.tasks[i].count)) { if (this.phase === 'prep' && T.some((t, i) => t.done && u.tasks[i] && !u.tasks[i].done)) this.g.audio.sting('coin'); patch.tasks = T; } }
    if (Object.keys(patch).length) ui.set(patch);
  }
}
void levelOf; void resetOrg; const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
const sinCuentas = (): Night => { const s = org.get(), b = dayBooks(s.day); return { day: s.day, in: 0, out: 0, made: 0, wages: 0, rent: 0, orders: 0, oops: 0, lost: 0, balance: s.money, books: b }; };
const idle: Command = { x: 0, z: 0, sprint: false, walk: false, jump: false, interact: false, action: false, lookYaw: 0, lookPitch: 0, hold: false, turn: 0, lift: 0, aimX: 0, aimY: 0, spin: 0, brake: false, quarter: false, tip: false, wheel: 0, view: false, aim: false };
const still = (c: Command): Command => ({ ...idle, lookYaw: c.lookYaw, lookPitch: c.lookPitch });
