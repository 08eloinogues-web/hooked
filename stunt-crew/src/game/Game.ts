import { huecaLocales } from '../play/salas/Salas';
import { Showroom } from '../render/Showroom';
import { LOOKS } from '../world/places';
import { abrePortal } from '../play/Zaguan';
import * as THREE from 'three/webgpu';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { Audio } from '../audio/Audio';
import { Input } from '../core/Input';
import { ligero, ponLigero, Quality, SAFARI, settings, TIERS } from '../core/settings';
import { Physics, RAPIER, STEP, G, groups } from '../physics/Physics';
import { KINDS, Props } from '../physics/Props';
import { Animator } from '../player/Animator';
import { Cara } from '../player/Cara';
import { CrewModel } from '../player/CrewModel';
import { dressCrew } from '../player/crewMaterials';
import { Vestuario } from '../player/Vestuario';
import type { Aspecto } from '../org/ropa';
import { PlayerCamera } from '../player/PlayerCamera';
import { Command, idleCommand, PlayerController } from '../player/PlayerController';
import { sat, smooth } from '../player/pose';
import { View } from '../render/View';
import { fluor } from '../world/taller';
import { Assets, loadAssets, loadPlace, loadPueblo, PlaceAssets } from '../world/assets';
import { Pueblo } from '../world/Pueblo';
import { cartel } from '../world/Interiores';
import { registra } from '../world/Piezas';
import { org } from '../org/org';
import { barrioDe, type PlaceId } from '../org/catalog';
import { Coop } from '../net/Coop';
import { Mate } from '../net/Mate';
import { Flow } from '../play/Flow';
import { occluders } from '../world/materials';
import { Mover, Place, Studio } from '../world/Studio';
import { ShotCamera } from './shots';
import { Portada } from './Portada';
import { Prompt, ui } from './state';

const ORDER: Quality[] = ['low', 'medium', 'high', 'ultra'];
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Owns the loop. The simulation runs at a fixed 60 Hz from Commands; everything visual interpolates. */
export class Game {
  view: View; input: Input; audio = new Audio(); ph!: Physics; props!: Props; player!: PlayerController; crew!: CrewModel; anim!: Animator; cam!: PlayerCamera; studio!: Studio; shots = new ShotCamera(); /** la ciudad detrás del menú */ portada = new Portada(this);
  /** dónde está quien juega; `studio` stays the warehouse, which also owns the shared prop models */
  studioNow!: Place; /** la calle, una vez cargada */ pueblo: Pueblo | null = null; coop = new Coop(this); private spare!: THREE.Object3D; shoot: Flow | null = null; private places = new Map<PlaceId, { studio: Place; colliders: PlaceAssets['world']['colliders'] }>(); private assets!: Assets; at: PlaceId = 'warehouse'; private light = 1;
  /** la cara de quien juega */ cara!: Cara; /** velo negro de las escenas: 1 se ve, 0 no */ velo = 1;
  crewFx!: ReturnType<typeof dressCrew>; private last = 0; private acc = 0; enter = 1; private enterFrom = { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 46, focus: 8, shift: 0 }; yaw = 0; private ambient = 1; private fadeV = 0; private fadeTo = 1; private autoTier: Quality = 'high'; manual = false; private shift = -1; 
  /** test hook: replaces device input when set */
  script: ((s: PlayerController['s']) => Partial<Command>) | null = null;

  constructor(canvas: HTMLCanvasElement) { this.view = new View(canvas); this.input = new Input(canvas); }

  async start() {
    const q = new URLSearchParams(location.search); this.manual = q.has('manual'); this.view.onLost = () => this.sinTarjeta(); const lig = ligero(); await this.view.init(q.has('webgl') || lig);
    ui.set({ backend: this.view.backend }); this.autoTier = lig ? 'low' : this.view.backend === 'WebGPU' && !SAFARI ? 'high' : 'medium';
    const forced = q.get('quality'); if (forced && forced in TIERS) this.autoTier = forced as Quality;
    const a = await loadAssets((p) => ui.set({ progress: p * 0.86 })); const scene = this.view.scene;
    this.assets = a; a.studio.updateMatrixWorld(true); a.world.colliders = abrePortal(a.studio, a.world.colliders, 'warehouse', 'casa'); this.ph = await Physics.create(a.world.colliders); this.studio = this.studioNow = new Studio(a, scene); registra(this.studio, cartel); this.places.set('warehouse', { studio: this.studio, colliders: a.world.colliders }); this.props = new Props(this.ph, this.studio.propParts); scene.add(this.props.group);
    this.player = new PlayerController(this.ph, this.props); this.spare = clone(a.crew); this.crewFx = dressCrew(a.crew, a.crewTex); this.ropa = new Vestuario(a.crew, this.crewFx); const viste = this.viste(org.get().aspecto); this.cara = new Cara(a.crew); this.crew = new CrewModel(a.crew); scene.add(this.crew.root); this.cam = new PlayerCamera(this.ph);
    this.anim = new Animator(this.crew, (x, y, z) => { const h = this.ph.world.castRay(new RAPIER.Ray({ x, y: y + 0.55, z }, { x: 0, y: -1, z: 0 }), 1.1, true, undefined, groups(G.PLAYER, G.WORLD | G.SOFT)); return h ? y + 0.55 - h.timeOfImpact : null; });
    this.wire(); this.applyQuality(); this.shoot = new Flow(this); await Promise.all([this.shoot.open(), viste]); ui.set({ progress: 0.9 });
    let cal = settings.get().quality; settings.subscribe(() => { const c = settings.get().quality; if (c !== cal) { cal = c; ponLigero(false); } this.applyQuality(); }); this.shots.at = this.at; this.shots.cut('cover'); this.view.exposure.value = 0; this.fadeTo = 1; this.frame(1 / 60); await this.view.compile(); ui.set({ progress: 0.97 }); for (let i = 0; i < 3; i++) { this.frame(1 / 60); if (i === 0) this.view.blur.value = 0; this.view.render(); await new Promise((r) => setTimeout(r)); }
    ui.set({ progress: 1, screen: 'cover' }); this.last = performance.now(); if (!this.manual) void this.ciudad(); if (!this.manual) this.view.renderer.setAnimationLoop(() => this.loop());
  }

  /** El vestuario de quien juega. */ ropa!: Vestuario; private llevo = '';
  /** Ponerse algo, comprado o de prueba. */
  async viste(a: Aspecto) { const k = JSON.stringify(a); if (k === this.llevo) return; this.llevo = k; await this.ropa.pon(a).catch((e) => { this.llevo = ''; console.warn('prenda', e); }); }
  /** el cuerpo sin vestir, para copiarlo */ get cuerpo() { return this.spare; } get texturas() { return this.assets.crewTex; }
  /** Otro cuerpo, para quien se una. */
  double() { return new Mate(this.spare, this.assets.crewTex, this.ph, this.view.scene); }
  private tierName(): Quality { const s = settings.get().quality; return s === 'auto' ? this.autoTier : s; }
  private applyQuality() { const n = this.tierName(); if (this.view.tier === TIERS[n]) return; const t = TIERS[n]; for (const p of this.places.values()) p.studio.configure(t); this.view.configure(t); ui.set({ quality: n }); }

  private wire() {
    const inp = this.input, p = this.player;
    inp.onLook = (x, y) => { if (this.player.s.mode === 'seat' && this.shoot?.mundo?.conduce) this.shoot.mirar(x, y); else this.cam.look(x, y); }; inp.onKey = (c) => this.shoot?.ready && this.shoot.key(c); inp.onZoom = (d) => this.cam.zoom(d); inp.onSwap = () => { if (this.shoot?.h?.hands.centro.on) return; this.cam.swap(); this.shoot?.vista(); }; inp.onPause = () => { const H = this.shoot?.h?.hands; /* Esc deja el trabajo, no el juego */ if (ui.get().screen === 'play' && H?.centro.on) { H.leave(); return; } this.pause(); }; inp.onDevice = (device) => ui.set({ device });
    this.view.onSlow = () => { if (settings.get().quality !== 'auto') return; const i = ORDER.indexOf(this.autoTier); if (i > 0) { this.autoTier = ORDER[i - 1]; this.applyQuality(); } };
    this.props.onImpact = (i) => this.audio.impact(i.sound, i.energy, i);
    this.anim.onFootstep = (_s, v) => { const z = this.at === 'trastienda' ? 'wood' : this.at === 'warehouse' && p.s.y > 0.25 ? 'metal' : this.at === 'pueblo' && this.pueblo ? this.pueblo.piso(p.s.x, p.s.z) : 'concrete'; this.audio.step(v, z, ui.get().screen === 'play' ? 1 : 0.25, this.at === 'pueblo' && z !== 'wood' ? this.pueblo?.mojado ?? 0 : 0); };
    p.onEvent = (e, k) => { if (e === 'land') this.audio.land(k); else if (e === 'jump' || e === 'pickup' || e === 'drop') this.audio.cloth(1.2); else if (e === 'throw' || e === 'shove') { this.audio.whoosh(1); if (e === 'shove') { const b = this.shoot?.mundo?.bandas; if (b) this.shoot!.h.after(0.11, () => b.golpeas()); if (k) this.cam.shake(0.14); } } };
  }

  // ------------------------------------------------------------------ flow
  get ligera() { return this.tierName() === 'low'; }
  /** Monta la calle detrás de la lámina y, cuando está lista, la lámina se funde con ella. En el arranque ligero se queda la lámina. */
  async ciudad() {
    if (ligero() || this.portada.viva || this.portada.montando) return; try { await this.portada.monta(); } catch (e) { console.warn('portada', e); return; } if (!this.portada.viva || !['cover', 'menu'].includes(ui.get().screen)) return;
    this.shots.cut(ui.get().screen === 'menu' ? (ui.get().settings || ui.get().coop || ui.get().hoja ? 'settings' : 'menu') : 'cover'); this.fadeV = this.fadeTo = 1; for (let i = 0; i < 3; i++) { this.frame(1 / 60); this.view.render(); await new Promise((r) => setTimeout(r)); } ui.set({ ciudad: true });
  }
  /** Solo lo que mueve el decorado. */
  tick0() { this.tick(idleCommand()); }
  /** Las hojas del menú: la cámara se aparta a otro lado de la calle. */
  hoja(h: '' | 'partidas' | 'creditos') { this.audio.ui(h ? 'select' : 'back'); ui.set({ hoja: h }); this.shots.go(h ? 'settings' : 'menu', 1.4); }
  toMenu() { this.audio.start(); this.audio.musica('menu'); this.audio.firma(); ui.set({ screen: 'menu' }); this.shots.go('menu', 3.2); }
  toCover() { this.audio.ui('back');  ui.set({ screen: 'cover' }); this.shots.go('cover', 1.6); }
  openSettings() { this.audio.ui('select'); ui.set({ settings: true }); if (ui.get().screen === 'menu') this.shots.go('settings', 1.2); }
  closeSettings() { this.audio.ui('back'); ui.set({ settings: false }); if (ui.get().screen === 'menu') this.shots.go('menu', 1.2); }
  /** La portada ya es el local. Jugar es acercarse. */
  career() { if (this.black_ || ui.get().screen === 'play') return; if (this.portada.viva || this.portada.montando) { this.entra(); return; } this.audio.start(); this.audio.musica(''); this.audio.ui('select'); this.takeOver(); this.shoot?.saluda(); void this.precarga(); }
  /** De la calle del menú a la partida: se recoge el decorado y se entra en el local con la misma cámara que se acerca. */
  private entra() { this.audio.start(); this.audio.musica(''); this.audio.ui('select'); /* quien empieza de cero ya está en la calle: de aquí, a la llegada */ if (!org.get().met) { ui.set({ hoja: '', screen: 'play', entering: false, zone: '', prompts: [] }); this.enter = 1; this.grab(true); this.shoot!.saluda(); return; } const espera = this.portada.montando; ui.set({ hoja: '', ...(espera ? { card: { top: 'HAMPA', title: 'Villagrís', note: 'Las farolas se están encendiendo' } } : {}) }); this.input.lock(); this.blackout(async () => { await this.portada.quita(); ui.set({ screen: 'play', entering: true, ciudad: false }); await this.shoot!.open(); this.shots.at = this.at; this.shots.cut('menu'); this.shots.update(0, this.view.camera); this.takeOver(); this.shoot!.saluda(); }); }
  /** Empezar de cero, o entrar en el local de otra persona. */
  again() { if (this.black_) return; if (!org.get().met && !this.coop.on && (this.portada.viva || this.portada.montando)) { this.entra(); return; } this.audio.start(); this.audio.musica(''); this.blackout(async () => { await this.portada.quita(); ui.set({ screen: 'play', entering: true, ciudad: false, hoja: '' }); await this.shoot!.open(); this.takeOver(); this.enter = 1; ui.set({ entering: false }); this.shoot!.saluda(); }); }
  private takeOver() {
    const c = this.view.camera; this.enterFrom.p.copy(c.position); this.enterFrom.q.copy(c.quaternion); this.enterFrom.fov = c.fov; this.enterFrom.focus = this.shots.focus; this.enterFrom.shift = this.shots.shift; this.enter = 0; this.cam.snap(this.player.s.yaw + Math.PI); ui.set({ screen: 'play', entering: true, zone: '', prompts: [] }); this.input.enabled = true; this.input.lock();
  }
  pause() { if (ui.get().screen !== 'play') return; this.input.enabled = false; this.input.release(); this.audio.ui('back'); this.audio.duck(true); ui.set({ screen: 'paused', prompts: [] }); }
  resume() { this.audio.ui('select'); this.audio.duck(false); ui.set({ screen: 'play', settings: false }); this.input.enabled = true; this.input.lock(); }
  /** La partida, en compañía. */
  async together(code: string, name: string) { ui.set({ coop: false }); await this.coop.join(code, name); while (this.black_) await new Promise((r) => setTimeout(r, 50)); if (this.coop.on) this.again(); }
  quit() { this.coop.leave(); this.blackout(async () => { this.player.drop(0); this.shoot!.close(); this.audio.duck(false); this.input.enabled = false; this.audio.musica('menu'); const c = this.conCiudad && !ligero(); if (!c) await this.shoot!.open(); ui.set({ screen: 'menu', settings: false, prompts: [], zone: '', ciudad: false }); this.shots.at = this.at; this.shots.cut('menu'); if (c) void this.ciudad(); }); }
  /** ¿Hay ciudad en el menú? En las pruebas a mano, solo si se pide. */ get conCiudad() { return !this.manual || /[?&]portada/.test(location.search); }
  /** Lo que acaba de entrar en escena, listo antes de abrir el ojo. */
  /** el reflejo de serie, para lo que no tiene el suyo */ get reflejo() { return this.assets.probe; }
  async prepara() { if (this.manual) return; await this.view.texturas(); await this.view.compile(() => {}, true); }
  settle() { for (let i = 0; i < 45; i++) this.tick(idleCommand()); }
  private pending: (() => void) | null = null;
  private black_ = false; private hold = 0;
  /** Fade out, do something that may take time, stay dark at least `hold` seconds, fade back. */
  blackout(f: () => Promise<void>, hold = 0) { this.black_ = true; this.fadeTo = 0; this.pending = () => { this.hold = hold; this.black_ = true; f().catch((e) => { console.error(e); ui.set({ screen: 'error', error: 'Algo se ha roto en el local. Recarga la página para seguir: tu partida está guardada.' }); }).finally(() => { this.black_ = false; ui.set({ carga: 0 }); }); }; }
  /** Give the mouse to the game, or back to the person. */
  grab(on: boolean) { this.input.enabled = on; if (on) this.input.lock(); else this.input.release(); }
  private pre: ReturnType<typeof loadPueblo> | null = null;
  /** La calle se va trayendo mientras se está en casa. */
  /** cuánta luz de día hay fuera */ get dia() { return this.pueblo ? 1 - this.pueblo.oscuro : 1; }
  precarga() { return (this.pre ??= loadPueblo(() => {}).then((p) => { this.mapa = p.world.plano; return p; })); }
  /** El plano del pueblo, en cuanto baja: el mapa del móvil no tiene que esperar a que salgas. */
  mapa: import('../play/mundo/Plano').Datos | null = null;
  async fetchPlace(id: PlaceId, antes: () => void = () => {}) { if (this.places.has(id)) return; if (id === 'pueblo') { ui.set({ carga: 0.05 }); const p = await this.precarga(); ui.set({ carga: 0.2 }); await new Promise((r) => setTimeout(r, 30)); const s = this.pueblo = new Pueblo(this.assets, this.view.scene, p, this.studio); huecaLocales(s); for (const k of ['trastienda', 'warehouse'] as const) s.data.colliders = abrePortal(s.escena, s.data.colliders, k, 'calle'); s.configure(TIERS[this.tierName()]); this.places.set(id, { studio: s, colliders: s.data.colliders }); const old = this.at; this.goTo(id); antes(); s.refreshShadows([{ x: -74, y: 0, z: -4 }]); if (!this.manual) { await this.view.compile((k) => ui.set({ carga: 0.3 + k * 0.45 }), true); await this.view.calienta((k) => ui.set({ carga: 0.75 + k * 0.15 })); } this.goTo(old); return; } const p = await loadPlace(id, () => {}); if (id === 'trastienda') p.world.colliders = abrePortal(p.studio, p.world.colliders, id, 'casa'); const s = new Studio(this.assets, this.view.scene, p, id === 'warehouse' ? undefined : LOOKS[id]); s.leave(); s.configure(TIERS[this.tierName()]); this.places.set(id, { studio: s, colliders: p.world.colliders }); const old = this.at; this.goTo(id); await this.view.compile(); this.goTo(old); }
  /** The turntable, made the first time something is looked at. */
  get table() { return (this.table_ ??= (this.view.other = new Showroom(this.studio, this.assets.probe))); } private table_: Showroom | null = null;
  hideTable() { this.table_?.hide(); }
  /** cuánta luz hay encendida dentro, de 0 a 1 */ claridad = 1; private tenue = 1;
  goTo(id: PlaceId) { this.claridad = this.tenue = 1; if (id === this.at) return; const p = this.places.get(id)!; this.studioNow.leave(); this.studioNow = p.studio; this.at = id; p.studio.enter(); this.ph.setStatic(p.colliders); const look = id === 'warehouse' ? null : id === 'pueblo' ? { light: 0.8, far: 700, sea: 0.03 } : LOOKS[id]; this.light = look?.light ?? 1; this.view.camera.far = look?.far ?? 120; this.view.camera.updateProjectionMatrix(); }

  // ------------------------------------------------------------------ loop
  /** Con la lámina delante no hace falta dibujar lo de detrás. */ private get lamina() { const s = ui.get(); return this.portada.montando || (!s.ciudad && !this.black_ && (s.screen === 'cover' || s.screen === 'menu')); }
  private loop() { const n = performance.now(), ms = n - this.last; this.last = n; if (document.hidden) return; this.frame(Math.min(ms / 1000, 0.1)); const t = this.black_ && !this.pending && this.fadeV < 0.03; if (t !== this.tapado) { this.tapado = t; this.view.renderer.domElement.style.opacity = t ? '0' : ''; this.espera = 0; } /* detrás del negro no se dibuja: toda la tarjeta, para preparar lo que viene */ if (t) { this.espera += ms; if (this.espera > 25000 && !ui.get().tarda) { ui.set({ tarda: true }); this.input.release(); } return; } if (this.lamina) return; if (ui.get().tarda) { ui.set({ tarda: false }); if (this.input.enabled) this.input.lock(); } this.view.render(); this.view.govern(ms, ms / 1000); }
  private tapado = false; private espera = 0;
  /** La tarjeta gráfica ha soltado la página: se dice, y la próxima vez se arranca con menos. */
  private sinTarjeta() { ponLigero(true); this.view.renderer.setAnimationLoop(null); this.input.release(); ui.set({ screen: 'error', error: 'El navegador ha cortado los gráficos, casi siempre por falta de memoria. Tu partida está guardada.', tarda: true }); }

  /** Mide el espacio con el oído: techo, paredes y a qué distancia están. */
  private oido = 0;
  /** El ojo se hace a la luz: abre en la sombra y cierra al sol, sin prisa. */
  private abre = 1; private mide = 0;
  private diafragma(dt: number, x: number, z: number) { const fuera = this.at === 'pueblo' && x < 600 && !!this.pueblo && !this.pueblo.enSala; if (!fuera) this.abre = 1; else if (this.mide-- <= 0) { this.mide = 14; const w = this.ph.world, c = this.view.camera, d = c.getWorldDirection(this.haz); this.abre = this.pueblo!.abre(c.position.x, c.position.z, Math.atan2(d.x, d.z), (px, y, pz, v) => !w.castRay(new RAPIER.Ray({ x: px, y, z: pz }, v), 60, true, undefined, groups(G.PLAYER, G.WORLD))); } const o = this.view.ojo; o.value += (this.abre - o.value) * (this.view.exposure.value < 0.05 ? 1 : 1 - Math.exp(-dt * (this.abre < o.value ? 2.6 : 1.5))); }
  private haz = new THREE.Vector3();
  private escucha() {
    if ((this.oido = (this.oido + 1) % 24)) return; const s = this.player.s, w = this.ph.world, o = { x: s.x, y: s.y + 1.6, z: s.z }, R = (x: number, y: number, z: number, l: number) => w.castRay(new RAPIER.Ray(o, { x, y, z }), l, true, undefined, groups(G.PLAYER, G.WORLD))?.timeOfImpact ?? l; const alto = R(0, 1, 0, 14); let d = 0; for (let i = 0; i < 8; i++) d += R(Math.cos(i * 0.785), 0, Math.sin(i * 0.785), 26); d /= 8; const techo = alto < 13 && (d < 14 || this.at !== 'pueblo');
    const b = this.at === 'pueblo' ? barrioDe(s.x, s.z) : ''; this.audio.acustica(this.at === 'trastienda' ? 'cuarto' : this.at === 'warehouse' ? 'nave' : techo ? (alto < 4.6 ? 'tienda' : 'nave') : b === 'muelle' ? 'puerto' : b === 'afueras' && d > 16 ? 'campo' : d < 15 ? 'calle' : 'plaza');
  }
  tick(c: Command) { this.escucha(); const sh = this.shoot?.ready ? this.shoot : null; this.props.capture(); if (sh) c = sh.before(c); { const p = this.player, si = this.primera && p.s.mode !== 'seat' && !p.dock; if (si) { p.pasea = true; p.cauto = !!sh?.arma?.ojea; p.face = wrap(this.cam.yaw + Math.PI); } else if (p.pasea) { p.pasea = false; if (!ui.get().dialogo) p.face = null; } } this.player.step(c); this.ph.world.step(this.ph.events); this.props.afterStep(); sh?.after(ui.get().screen === 'play'); this.portada.tick(); if (sh) this.coop.tick(STEP); }

  /** Advance and pose everything for one displayed frame, without drawing it. */
  frame(dt: number) {
    const st = ui.get(), playing = st.screen === 'play' && !this.portada.viva, live = st.screen !== 'paused'; this.input.poll(dt); this.tenue += (this.claridad - this.tenue) * Math.min(1, dt * 9); this.coop.frame(dt); this.fadeV += (this.fadeTo - this.fadeV) * (1 - Math.exp(-dt * (this.fadeTo ? 2.6 : 9))); if (this.pending && this.fadeV < 0.02) { const f = this.pending; this.pending = null; f(); if (!this.black_) this.fadeTo = 1; } else if (!this.pending && !this.fadeTo) { this.hold -= dt; if (!this.black_ && this.hold <= 0) { this.fadeTo = 1; if (ui.get().card) ui.set({ card: null }); } } this.view.exposure.value = this.fadeV * this.velo * (st.cine ? 1.28 : 1) * (this.table_?.open ? 1 : this.light * this.tenue); this.table_?.frame(dt); fluor.value = this.at === 'pueblo' && !this.table_?.open ? 1 : 0;
    const sh = this.shoot?.ready ? this.shoot : null; this.mira_(playing, sh);
    { const fp = playing && this.enter >= 1 && !st.cine && (!!sh?.h.hands.on || this.primera); if (fp !== this.ojos) { this.ojos = fp; if (live && playing && this.enter >= 1 && !sh?.cine.on && !ui.get().dialogo) this.funde(sh?.arma?.ojea || this.ojeaba ? 0.3 : fp ? 0.75 : 0.6, true); this.ojeaba = !!sh?.arma?.ojea; } }
    if (live && playing) { const s = this.player.s, c = s.mode === 'ground' && s.speed > 5.2; this.fatiga = THREE.MathUtils.clamp(this.fatiga + (c ? dt / 7 : -dt / 6), 0, 1); if (this.fatiga > 0.45 && (this.soplo -= dt) < 0) { this.dentroAire = !this.dentroAire; this.soplo = (this.dentroAire ? 0.52 : 0.74) + (1 - this.fatiga) * 0.5; this.audio.aliento(this.fatiga, !this.dentroAire); } }
    if (live) {
      if (this.enter < 1 && !this.primera) this.cam.sale();
      this.acc = Math.min(this.acc + dt, 0.1); while (this.acc >= STEP) { this.acc -= STEP; let c = playing && this.enter > 0.55 ? this.input.command(this.cam.yaw, this.cam.pitch) : idleCommand(); if (!playing || this.enter <= 0.55) c.lookYaw = this.player.s.yaw; if (this.script) c = { ...c, ...this.script(this.player.s) }; this.tick(c); }
      const s = this.player.s, p = this.player.prev, a = this.acc / STEP; const x = p.x + (s.x - p.x) * a, y = p.y + (s.y - p.y) * a, z = p.z + (s.z - p.z) * a; this.yaw = p.yaw + wrap(s.yaw - p.yaw) * a; sh?.frame(dt, a); this.portada.frame(dt, a); { this.props.render(a); const fp = sh?.h.hands.on ? sh.h.hands : null, pr = !fp && this.primera; if (pr) { const sube = s.mode === 'seat', J = this.crew.joint.head, cy = Math.cos(this.yaw), sy = Math.sin(this.yaw); if (!sube) this.yaw = wrap(this.cam.yaw + Math.PI); this.cam.ojos(s, x, y, z, dt, this.view.camera, this.anim.phase, sube ? sh?.mundo?.subir.ojo(dt) ?? this._c.set(x + J.x * cy + (J.z + 0.1) * sy, y + J.y + 0.07, z - J.x * sy + (J.z + 0.1) * cy) : null); } else this.cam.sale(); const enc = fp?.centro.on ? fp.centro.cuerpo(this.crew.joint) : null; this.ropa.soloBrazos(!!enc); const dy = enc ? enc.y : fp ? y - fp.drop : y, lean = fp ? 0.06 + Math.max(0, this.cam.pitch - 0.2) * 0.34 : pr && s.mode !== 'seat' ? 0.06 + Math.max(0, this.cam.pitch - 0.5) * 0.08 + this.echa : 0, bx = enc ? enc.x : x + Math.sin(this.cam.yaw) * lean, bz = enc ? enc.z : z + Math.cos(this.cam.yaw) * lean; if (enc) this.yaw = enc.yaw; this.echa += ((pr ? Math.min(0.17, Math.max(0, s.speed - 2.2) * 0.042) + s.agacha * 0.1 : 0) - this.echa) * (1 - Math.exp(-dt * 7)); if (pr) { if (sh?.arma && this.at === 'pueblo') sh.arma.visto(this.view.camera, dt, { x: bx, y: dy, z: bz, yaw: this.yaw }); } else this.anim.firme = false; this.reach(!!fp || (pr && this.enter > 0.85), s, bx, dy, bz); this.crew.exacta = this.anim.firme; this.anim.update({ ...s, x: bx, y: dy, z: bz, yaw: this.yaw }, dt); this.crew.root.position.set(bx, dy, bz); this.crew.root.rotation.set(0, this.yaw, 0); } this.contacts(x, y, z);
      this.diafragma(dt, x, z); this.cara.update(dt); this.ambient += (THREE.MathUtils.clamp(this.studioNow.ambient(x, z), 0.55, 1.5) - this.ambient) * Math.min(1, dt * 5); this.crewFx.setAmbient(this.ambient * 0.85 * (st.cine ? (this.at === 'pueblo' ? 1.4 : 2.1) : 1));
      if (playing && this.enter >= 1 && sh?.cine.on && sh.cine.camara(this.view.camera, dt)) { this.offset(0); this.crewFx.fade.value = 1; this.crew.root.visible = s.mode !== 'seat'; this.away = true; }
      else if (playing && this.enter >= 1 && sh?.h.hands.on) { sh.h.hands.view(this.view.camera, x, y, z, dt); this.offset(0); this.crewFx.fade.value = 1; this.crew.root.visible = true; this.away = true; }
      else if (playing && this.enter >= 1 && sh?.camera(this.view.camera, dt)) { this.ajena = true; this.offset(0); this.crewFx.fade.value = 1; this.crew.root.visible = s.mode !== 'seat' && (!sh.h.at || sh.h.hands.on); this.away = true; }
      else if (playing) { this.ajena = false; if (this.away) { this.away = false; if (!this.primera) this.cam.snap(this.cam.yaw); } this.playCamera(x, y, z, dt); } else { this.shots.update(dt, this.view.camera); this.offset(this.shots.shift); }
      this.desliza(dt); const cine = playing && sh?.cine.on ? sh.cine : null; this.view.focus.value = cine ? cine.foco : playing ? 6 : this.shots.focus; this.view.blur.value = cine ? cine.blur : playing ? Math.max(0, this.view.blur.value - dt * 0.9) : 0.9; const movers: Mover[] = [{ x, y, z }]; for (const o of this.props.list) if (o.moving && movers.length < 40) movers.push(o.pos); if (sh?.mundo) movers.push(...sh.mundo.sombras); movers.push(...this.portada.sombras); if (sh) for (const o of Object.values(sh.cast)) if (o?.visible) movers.push(o.s); if (sh) for (const o of this.coop.friends.values()) if (o.mate.visible) movers.push(o.mate.s); this.studioNow.refreshShadows(movers);
      const c = this.view.camera.position; this.audio.listener(c.x, c.y, c.z, this.cam.yaw);
    }
  }

  /** La cámara no salta: de donde está ahora se desliza a la siguiente. */
  funde(t: number, ojos = false) { const c = this.view.camera; this.paso = { ojos, p: c.position.clone(), q: c.quaternion.clone(), f: c.fov, k: 0, t }; }
  private ojos = false; private paso: { ojos: boolean; p: THREE.Vector3; q: THREE.Quaternion; f: number; k: number; t: number } | null = null;
  private desliza(dt: number) { const b = this.paso, c = this.view.camera; if (!b) return; b.k += dt / b.t; if (b.k >= 1) { this.paso = null; return; } const e = smooth(b.k); c.position.lerpVectors(b.p, this._p.copy(c.position), e); c.quaternion.slerpQuaternions(b.q, this._q.copy(c.quaternion), e); c.fov = b.f + (c.fov - b.f) * e; c.updateProjectionMatrix(); }
  private away = false; private first = false;
  /** First person: no head in the way, and arms long enough to meet the work. */
  private reach(on: boolean, s: PlayerController['s'], x: number, y: number, z: number) {
    const cruza = this.paso && this.paso.ojos ? this.paso.k : -1; if (cruza >= 0 && on !== this.first && (on ? cruza < 0.5 : cruza < 0.3)) return; if (on !== this.first) { this.first = on; this.crew.headless(on); if (!on) { this.crew.stretch.L = this.crew.stretch.R = 1; this.view.camera.near = 0.08; this.view.camera.updateProjectionMatrix(); } } if (!on) return;
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw); for (const [k, t] of [['L', s.handL], ['R', s.handR]] as const) { let w = 1; if (t) { const j = this.crew.joint['upperarm' + k], d = Math.hypot(t[0] - x - j.x * cy - j.z * sy, t[1] - y - j.y, t[2] - z + j.x * sy - j.z * cy); w = THREE.MathUtils.clamp(d / (this.crew.reach * (this.anim.firme ? 0.88 : 0.96)), 1, 2.1); } this.crew.stretch[k] += (w - this.crew.stretch[k]) * (this.anim.firme ? 1 : 0.3); }
  }
  /** ¿Toca ver con los ojos del personaje? Siempre que nadie más lleve la cámara. Apuntando, también desde la vista por detrás: las miras son las del arma. */
  private fatiga = 0; private soplo = 0; private dentroAire = false; primera = false; private ajena = false; private ojeaba = false; private echa = 0; private _c = new THREE.Vector3();
  private mira_(playing: boolean, sh: Flow | null) {
    const st = ui.get(), s = this.player.s, p = this.player, subiendo = !!sh?.mundo?.subir.on, si = playing && !!sh && this.enter > 0 && !sh.h.hands.on && !st.cine && !sh.cine.on && !st.dialogo && !st.tienda && !st.probador && !this.ajena && (s.mode !== 'seat' || subiendo) && (settings.get().vista === 'primera' || !!sh.arma?.ojea || (this.primera && (sh.arma?.apunta ?? 0) > 0.25));
    if (si === this.primera) return; this.primera = si; if (!si) { p.pasea = false; if (!sh?.h.hands.on && !st.dialogo) p.face = null; if (!sh?.h.hands.on) { this.cam.eye = false; this.cam.pitch = THREE.MathUtils.clamp(this.cam.pitch, -0.75, 1.25); } this.cam.sale(); }
  }
  private playCamera(x: number, y: number, z: number, dt: number) {
    const c = this.view.camera; if (this.enter < 1) { c.fov = this.enterFrom.fov; }
    if (!this.primera) this.cam.update(this.player.s, x, y, z, dt, c); const mano = this.enter >= 1 ? this.shoot?.asoma(c) ?? 0 : 0;
    if (this.enter < 1) { this.enter = Math.min(1, this.enter + dt / 1.9); const e = smooth(this.enter); c.position.lerpVectors(this.enterFrom.p, this._p.copy(c.position), e); c.quaternion.slerpQuaternions(this.enterFrom.q, this._q.copy(c.quaternion), e); c.fov = this.enterFrom.fov + (settings.get().fov + (this.primera ? 4 : 0) - this.enterFrom.fov) * e; this.offset(this.enterFrom.shift * (1 - e)); c.updateProjectionMatrix(); if (this.enter > 0.7 && ui.get().entering) ui.set({ entering: false }); } else this.offset(0);
    if (this.primera) { this.crewFx.fade.value = 1; this.crew.root.visible = !this.shoot?.mundo?.subir.cruza; return; }
    this.crewFx.fade.value = mano > 0.02 ? 1 : this.cam.near; const near = this.cam.near > 0.15 || this.enter < 1 || mano > 0.02; if (this.crew.root.visible !== near) this.crew.root.visible = near;
  }
  private _p = new THREE.Vector3(); private _q = new THREE.Quaternion();
  /** Lens shift, so menu text and subject share the frame without tilting the room. */
  private offset(k: number) { const c = this.view.camera, w = innerWidth, h = innerHeight; if (k) { c.setViewOffset(w, h, -w * k, 0, w, h); this.shift = k; } else if (this.shift) { c.clearViewOffset(); this.shift = 0; } c.updateProjectionMatrix(); }

  private contacts(x: number, y: number, z: number) {
    const j = this.crew.joint, cy = Math.cos(this.yaw), sy = Math.sin(this.yaw); const put = (i: number, n: string, r: number, dy = 0) => { const q = j[n]; occluders[i].set(x + q.x * cy + q.z * sy, y + q.y + dy, z - q.x * sy + q.z * cy, r); }; put(0, 'toeL', 0.12, 0.03); put(1, 'toeR', 0.12, 0.03); put(2, 'shinL', 0.13); put(3, 'shinR', 0.13); put(4, 'hips', 0.24); const o = this.player.held; if (o) occluders[5].set(o.pos.x, o.pos.y, o.pos.z, 0.34); else put(5, 'chest', 0.24);
  }

  /** The prompts that apply anywhere, whatever the job. */
  common(): Prompt[] { const p = this.player; if (p.held) return [{ key: 'interact', text: 'Soltar' }, { key: 'action', text: 'Lanzar' }]; if (p.target) return [{ key: 'interact', text: 'Coger ' + KINDS[p.target.kind].label.toLowerCase() }]; return []; }
  get debug() { return { sat, state: this.player.s, ms: this.view.frameMs, scale: this.view.scale }; }
}
