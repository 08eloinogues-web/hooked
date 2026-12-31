import { Showroom } from '../render/Showroom';
import { LOOKS } from '../world/places';
import * as THREE from 'three/webgpu';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { Audio } from '../audio/Audio';
import { Input } from '../core/Input';
import { Quality, settings, TIERS } from '../core/settings';
import { Physics, RAPIER, STEP, G, groups } from '../physics/Physics';
import { KINDS, Props } from '../physics/Props';
import { Animator } from '../player/Animator';
import { CrewModel } from '../player/CrewModel';
import { dressCrew } from '../player/crewMaterials';
import { PlayerCamera } from '../player/PlayerCamera';
import { Command, idleCommand, PlayerController } from '../player/PlayerController';
import { sat, smooth } from '../player/pose';
import { View } from '../render/View';
import { Assets, loadAssets, loadPlace, PlaceAssets } from '../world/assets';
import type { PlaceId } from '../org/catalog';
import { Coop } from '../net/Coop';
import { Mate } from '../net/Mate';
import { Flow } from '../play/Flow';
import { occluders } from '../world/materials';
import { Mover, Studio } from '../world/Studio';
import { ShotCamera } from './shots';
import { Prompt, ui } from './state';
import { zoneAt } from './zones';

const MARK = { x: -6.9, y: 0, z: 3.7, yaw: 2.5 };          // where the performer waits on the cover
const ORDER: Quality[] = ['low', 'medium', 'high', 'ultra'];
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Owns the loop. The simulation runs at a fixed 60 Hz from Commands; everything visual interpolates. */
export class Game {
  view: View; input: Input; audio = new Audio(); ph!: Physics; props!: Props; player!: PlayerController; crew!: CrewModel; anim!: Animator; cam!: PlayerCamera; studio!: Studio; shots = new ShotCamera();
  /** the location the crew is at; `studio` stays the warehouse, which also owns the shared prop models */
  studioNow!: Studio; coop = new Coop(this); private spare!: THREE.Object3D; shoot: Flow | null = null; private places = new Map<PlaceId, { studio: Studio; colliders: PlaceAssets['world']['colliders'] }>(); private assets!: Assets; private at: PlaceId = 'warehouse'; private light = 1;
  crewFx!: ReturnType<typeof dressCrew>; private last = 0; private acc = 0; private enter = 1; private enterFrom = { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 46, focus: 8, shift: 0 }; private yaw = 0; private ambient = 1; private fadeV = 0; private fadeTo = 1; private zone = ''; private taught: Record<string, number> = {}; private guided = false; private autoTier: Quality = 'high'; private manual = false; private shift = -1; private playT = 0;
  /** test hook: replaces device input when set */
  script: ((s: PlayerController['s']) => Partial<Command>) | null = null;

  constructor(canvas: HTMLCanvasElement) { this.view = new View(canvas); this.input = new Input(canvas); }

  async start() {
    const q = new URLSearchParams(location.search); this.manual = q.has('manual'); await this.view.init(q.has('webgl'));
    ui.set({ backend: this.view.backend }); this.autoTier = this.view.backend === 'WebGPU' ? 'high' : 'medium';
    const forced = q.get('quality'); if (forced && forced in TIERS) this.autoTier = forced as Quality;
    const a = await loadAssets((p) => ui.set({ progress: p * 0.86 })); const scene = this.view.scene;
    this.assets = a; this.ph = await Physics.create(a.world.colliders); this.studio = this.studioNow = new Studio(a, scene); this.places.set('warehouse', { studio: this.studio, colliders: a.world.colliders }); this.props = new Props(this.ph, this.studio.propParts); scene.add(this.props.group);
    this.player = new PlayerController(this.ph, this.props); this.spare = clone(a.crew); this.crewFx = dressCrew(a.crew, a.crewTex); this.crew = new CrewModel(a.crew); scene.add(this.crew.root); this.cam = new PlayerCamera(this.ph);
    this.anim = new Animator(this.crew, (x, y, z) => { const h = this.ph.world.castRay(new RAPIER.Ray({ x, y: y + 0.55, z }, { x: 0, y: -1, z: 0 }), 1.1, true, undefined, groups(G.PLAYER, G.WORLD | G.SOFT)); return h ? y + 0.55 - h.timeOfImpact : null; });
    this.wire(); this.applyQuality(); this.shoot = new Flow(this); await this.shoot.open(); ui.set({ progress: 0.9 });
    settings.subscribe(() => this.applyQuality()); this.shots.at = this.at; this.shots.cut('cover'); this.view.exposure.value = 0; this.fadeTo = 1; this.frame(1 / 60); await this.view.compile(); ui.set({ progress: 0.97 }); for (let i = 0; i < 3; i++) { this.frame(1 / 60); if (i === 0) this.view.blur.value = 0; this.view.render(); await new Promise((r) => setTimeout(r)); }
    ui.set({ progress: 1, screen: 'cover' }); this.last = performance.now(); if (!this.manual) this.view.renderer.setAnimationLoop(() => this.loop());
  }

  /** Another performer, for somebody else to be. */
  double() { return new Mate(this.spare, this.assets.crewTex, this.ph, this.view.scene); }
  private placeOnMark() { this.player.teleport(MARK.x, MARK.y, MARK.z, MARK.yaw); this.anim.reset(); }
  private tierName(): Quality { const s = settings.get().quality; return s === 'auto' ? this.autoTier : s; }
  private applyQuality() { const n = this.tierName(); if (this.view.tier === TIERS[n]) return; const t = TIERS[n]; for (const p of this.places.values()) p.studio.configure(t); this.view.configure(t); ui.set({ quality: n }); }

  private wire() {
    const inp = this.input, p = this.player;
    inp.onLook = (x, y) => { if (this.player.s.mode === 'seat') this.shoot?.job?.look?.(x); else this.cam.look(x, y); }; inp.onKey = (c) => this.shoot?.ready && this.shoot.key(c); inp.onZoom = (d) => this.cam.zoom(d); inp.onSwap = () => this.cam.swap(); inp.onPause = () => this.pause(); inp.onDevice = (device) => ui.set({ device });
    this.view.onSlow = () => { if (settings.get().quality !== 'auto') return; const i = ORDER.indexOf(this.autoTier); if (i > 0) { this.autoTier = ORDER[i - 1]; this.applyQuality(); } };
    this.props.onImpact = (i) => this.audio.impact(i.sound, i.energy, i);
    this.anim.onFootstep = (_s, v) => { const z = this.at === 'trastienda' ? 'wood' : this.at === 'warehouse' && p.s.y > 0.25 ? (p.s.x > 17 && p.s.z < 0 ? 'metal' : 'wood') : 'concrete'; this.audio.step(v, z, ui.get().screen === 'play' ? 1 : 0.25); };
    p.onEvent = (e, k) => { if (e === 'land') this.audio.land(k); else if (e === 'jump' || e === 'pickup' || e === 'drop') this.audio.cloth(1.2); else if (e === 'throw' || e === 'shove') { this.audio.whoosh(1); if (e === 'shove' && k) this.cam.shake(0.14); } };
  }

  // ------------------------------------------------------------------ flow
  toMenu() { this.audio.start(); this.audio.ui('select'); ui.set({ screen: 'menu' }); this.shots.go('menu', 1.6); }
  toCover() { this.audio.ui('back'); ui.set({ screen: 'cover' }); this.shots.go('cover', 1.6); }
  openSettings() { this.audio.ui('select'); ui.set({ settings: true }); if (ui.get().screen === 'menu') this.shots.go('settings', 1.2); }
  closeSettings() { this.audio.ui('back'); ui.set({ settings: false }); if (ui.get().screen === 'menu') this.shots.go('menu', 1.2); }
  /** La portada ya es el local. Jugar es acercarse. */
  career() { if (this.black_ || ui.get().screen === 'play') return; this.audio.start(); this.audio.ui('select'); this.takeOver(false); this.shoot?.saluda(); }
  /** Empezar de cero, o entrar en el local de otra persona. */
  again() { if (this.black_) return; this.audio.start(); this.blackout(async () => { ui.set({ screen: 'play', entering: true }); await this.shoot!.open(); this.takeOver(false); this.enter = 1; ui.set({ entering: false }); this.shoot!.saluda(); }); }
  /** La nave vacía, con rampa, colchonetas y todo por tirar. Sin reloj y sin dinero. */
  libre() { if (this.black_) return; this.audio.start(); this.audio.ui('select'); this.blackout(async () => { this.shoot!.close(); await this.fetchPlace('warehouse'); this.goTo('warehouse'); this.props.layout = () => this.props.dress(); this.player.drop(0); this.props.reset(); this.placeOnMark(); this.settle(); this.takeOver(true); this.enter = 1; ui.set({ entering: false }); }); }
  private takeOver(guided: boolean) {
    this.guided = guided; this.taught = {}; this.playT = 0; const c = this.view.camera; this.enterFrom.p.copy(c.position); this.enterFrom.q.copy(c.quaternion); this.enterFrom.fov = c.fov; this.enterFrom.focus = this.shots.focus; this.enterFrom.shift = this.shots.shift; this.enter = 0; this.cam.snap(this.player.s.yaw + Math.PI); ui.set({ screen: 'play', entering: true, zone: '', prompts: [] }); this.zone = ''; this.input.enabled = true; this.input.lock();
  }
  pause() { if (ui.get().screen !== 'play') return; this.input.enabled = false; this.input.release(); this.audio.ui('back'); this.audio.duck(true); ui.set({ screen: 'paused', prompts: [] }); }
  resume() { this.audio.ui('select'); this.audio.duck(false); ui.set({ screen: 'play', settings: false }); this.input.enabled = true; this.input.lock(); }
  resetSet() { if (this.shoot?.ready) return; this.black(() => { this.player.drop(0); this.player.held = null; this.props.reset(); this.placeOnMark(); this.cam.snap(MARK.yaw + Math.PI); this.settle(); this.resume(); }); }
  /** A set shared with other people: the career, with company. */
  async together(code: string, name: string) { ui.set({ coop: false }); await this.coop.join(code, name); while (this.black_) await new Promise((r) => setTimeout(r, 50)); if (this.coop.on) this.again(); }
  quit() { this.coop.leave(); this.blackout(async () => { this.player.drop(0); this.shoot!.close(); await this.shoot!.open(); this.audio.duck(false); this.input.enabled = false; ui.set({ screen: 'menu', settings: false, prompts: [], zone: '' }); this.shots.at = this.at; this.shots.cut('menu'); }); }
  settle() { for (let i = 0; i < 45; i++) this.tick(idleCommand()); }
  private pending: (() => void) | null = null;
  private black(f: () => void) { this.fadeTo = 0; this.pending = f; }
  private black_ = false; private hold = 0;
  /** Fade out, do something that may take time, stay dark at least `hold` seconds, fade back. */
  blackout(f: () => Promise<void>, hold = 0) { this.black_ = true; this.fadeTo = 0; this.pending = () => { this.hold = hold; this.black_ = true; f().catch((e) => { console.error(e); ui.set({ screen: 'error', error: 'Algo se ha roto en el local. Recarga la página para seguir: tu organización está guardada.' }); }).finally(() => (this.black_ = false)); }; }
  /** Give the mouse to the game, or back to the person. */
  grab(on: boolean) { this.input.enabled = on; if (on) this.input.lock(); else this.input.release(); }
  toMark() { this.placeOnMark(); this.cam.snap(MARK.yaw + Math.PI); this.settle(); }
  async fetchPlace(id: PlaceId) { if (this.places.has(id)) return; const p = await loadPlace(id, () => {}); const s = new Studio(this.assets, this.view.scene, p, id === 'warehouse' ? undefined : LOOKS[id]); s.leave(); s.configure(TIERS[this.tierName()]); this.places.set(id, { studio: s, colliders: p.world.colliders }); const old = this.at; this.goTo(id); await this.view.compile(); this.goTo(old); }
  /** Move the whole production somewhere else. */
  /** The turntable, made the first time something is looked at. */
  get table() { return (this.table_ ??= (this.view.other = new Showroom(this.studio, this.assets.probe))); } private table_: Showroom | null = null;
  hideTable() { this.table_?.hide(); }
  goTo(id: PlaceId) { if (id === this.at) return; const p = this.places.get(id)!; this.studioNow.leave(); this.studioNow = p.studio; this.at = id; p.studio.enter(); this.ph.setStatic(p.colliders); const look = id === 'warehouse' ? null : LOOKS[id]; this.light = look?.light ?? 1; this.view.camera.far = look?.far ?? 120; this.view.camera.updateProjectionMatrix(); this.audio.loop('sea', look?.sea ?? 0); this.zone = ''; }

  // ------------------------------------------------------------------ loop
  private loop() { const n = performance.now(), ms = n - this.last; this.last = n; if (document.hidden) return; this.frame(Math.min(ms / 1000, 0.1)); this.view.render(); this.view.govern(ms, ms / 1000); }

  tick(c: Command) { const sh = this.shoot?.ready ? this.shoot : null; this.props.capture(); if (sh) c = sh.before(c); this.player.step(c); this.ph.world.step(this.ph.events); this.props.afterStep(); sh?.after(ui.get().screen === 'play'); if (sh) this.coop.tick(STEP); }

  /** Advance and pose everything for one displayed frame, without drawing it. */
  frame(dt: number) {
    const st = ui.get(), playing = st.screen === 'play', live = st.screen !== 'paused'; this.input.poll(dt); this.coop.frame(dt); this.fadeV += (this.fadeTo - this.fadeV) * (1 - Math.exp(-dt * (this.fadeTo ? 2.6 : 9))); if (this.pending && this.fadeV < 0.02) { const f = this.pending; this.pending = null; f(); if (!this.black_) this.fadeTo = 1; } else if (!this.pending && !this.fadeTo) { this.hold -= dt; if (!this.black_ && this.hold <= 0) { this.fadeTo = 1; if (ui.get().card) ui.set({ card: null }); } } this.view.exposure.value = this.fadeV * (this.table_?.open ? 1 : this.light); this.table_?.frame(dt);
    const sh = this.shoot?.ready ? this.shoot : null;
    if (live) {
      this.acc = Math.min(this.acc + dt, 0.1); while (this.acc >= STEP) { this.acc -= STEP; let c = playing && this.enter > 0.55 ? this.input.command(this.cam.yaw, this.cam.pitch) : idleCommand(); if (!playing || this.enter <= 0.55) c.lookYaw = this.player.s.yaw; if (this.script) c = { ...c, ...this.script(this.player.s) }; this.tick(c); }
      const s = this.player.s, p = this.player.prev, a = this.acc / STEP; const x = p.x + (s.x - p.x) * a, y = p.y + (s.y - p.y) * a, z = p.z + (s.z - p.z) * a; this.yaw = p.yaw + wrap(s.yaw - p.yaw) * a; const shown = sh?.frame(dt, a, { anim: this.anim, root: this.crew.root }) ?? false; if (!shown) { this.props.render(a); const fp = sh?.h.hands.on ? sh.h.hands : null, dy = fp ? y - fp.drop : y, lean = fp ? 0.06 + Math.max(0, this.cam.pitch - 0.2) * 0.34 : 0, bx = x + Math.sin(this.cam.yaw) * lean, bz = z + Math.cos(this.cam.yaw) * lean; this.reach(!!fp, s, bx, dy, bz); this.anim.update({ ...s, x: bx, y: dy, z: bz, yaw: this.yaw }, dt); this.crew.root.position.set(bx, dy, bz); this.crew.root.rotation.y = this.yaw; } this.contacts(x, y, z);
      this.ambient += (THREE.MathUtils.clamp(this.studioNow.ambient(x, z), 0.55, 1.5) - this.ambient) * Math.min(1, dt * 5); this.crewFx.setAmbient(this.ambient * 0.85);
      if (playing && this.enter >= 1 && sh?.h.hands.on) { sh.h.hands.view(this.view.camera, x, y, z, dt); this.offset(0); this.crewFx.fade.value = 1; this.crew.root.visible = true; this.away = true; }
      else if (playing && this.enter >= 1 && sh?.camera(this.view.camera, dt)) { this.offset(0); this.crewFx.fade.value = 1; this.crew.root.visible = s.mode !== 'seat' && (!sh.h.at || sh.h.hands.on); this.away = true; }
      else if (playing) { if (this.away) { this.away = false; this.cam.snap(this.cam.yaw); } this.playCamera(x, y, z, dt); } else { this.shots.update(dt, this.view.camera); this.offset(this.shots.shift); }
      this.view.focus.value = playing ? 6 : this.shots.focus; this.view.blur.value = playing ? Math.max(0, this.view.blur.value - dt * 0.9) : 0.9; const movers: Mover[] = [{ x, y, z }]; for (const o of this.props.list) if (o.moving && movers.length < 40) movers.push(o.pos); if (sh) for (const o of Object.values(sh.cast)) if (o?.visible) movers.push(o.s); if (sh) for (const o of this.coop.friends.values()) if (o.mate.visible) movers.push(o.mate.s); this.studioNow.refreshShadows(movers);
      if (playing) this.context(dt); const c = this.view.camera.position; this.audio.listener(c.x, c.y, c.z, this.cam.yaw);
    }
  }

  private away = false; private first = false;
  /** First person: no head in the way, and arms long enough to meet the work. */
  private reach(on: boolean, s: PlayerController['s'], x: number, y: number, z: number) {
    if (on !== this.first) { this.first = on; this.crew.headless(on); if (!on) { this.crew.stretch.L = this.crew.stretch.R = 1; this.view.camera.near = 0.08; this.view.camera.updateProjectionMatrix(); } } if (!on) return;
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw); for (const [k, t] of [['L', s.handL], ['R', s.handR]] as const) { let w = 1; if (t) { const j = this.crew.joint['upperarm' + k], d = Math.hypot(t[0] - x - j.x * cy - j.z * sy, t[1] - y - j.y, t[2] - z + j.x * sy - j.z * cy); w = THREE.MathUtils.clamp(d / (this.crew.reach * 0.96), 1, 2.1); } this.crew.stretch[k] += (w - this.crew.stretch[k]) * 0.3; }
  }
  private playCamera(x: number, y: number, z: number, dt: number) {
    const c = this.view.camera; if (this.enter < 1) { c.fov = this.enterFrom.fov; }
    this.cam.update(this.player.s, x, y, z, dt, c);
    if (this.enter < 1) { this.enter = Math.min(1, this.enter + dt / 1.9); const e = smooth(this.enter); c.position.lerpVectors(this.enterFrom.p, this._p.copy(c.position), e); c.quaternion.slerpQuaternions(this.enterFrom.q, this._q.copy(c.quaternion), e); c.fov = this.enterFrom.fov + (settings.get().fov - this.enterFrom.fov) * e; this.offset(this.enterFrom.shift * (1 - e)); c.updateProjectionMatrix(); if (this.enter > 0.7 && ui.get().entering) ui.set({ entering: false }); } else this.offset(0);
    this.crewFx.fade.value = this.cam.near; const near = this.cam.near > 0.15 || this.enter < 1; if (this.crew.root.visible !== near) this.crew.root.visible = near;
  }
  private _p = new THREE.Vector3(); private _q = new THREE.Quaternion();
  /** Lens shift, so menu text and subject share the frame without tilting the room. */
  private offset(k: number) { const c = this.view.camera, w = innerWidth, h = innerHeight; if (k) { c.setViewOffset(w, h, -w * k, 0, w, h); this.shift = k; } else if (this.shift) { c.clearViewOffset(); this.shift = 0; } c.updateProjectionMatrix(); }

  private contacts(x: number, y: number, z: number) {
    const j = this.crew.joint, cy = Math.cos(this.yaw), sy = Math.sin(this.yaw); const put = (i: number, n: string, r: number, dy = 0) => { const q = j[n]; occluders[i].set(x + q.x * cy + q.z * sy, y + q.y + dy, z - q.x * sy + q.z * cy, r); }; put(0, 'toeL', 0.12, 0.03); put(1, 'toeR', 0.12, 0.03); put(2, 'shinL', 0.13); put(3, 'shinR', 0.13); put(4, 'hips', 0.24); const o = this.player.held; if (o) occluders[5].set(o.pos.x, o.pos.y, o.pos.z, 0.34); else put(5, 'chest', 0.24);
  }

  /** What the HUD should say right now: nearly always nothing. */
  private context(dt: number) {
    if (this.shoot?.ready) { this.playT += dt; return; }
    if (this.enter < 1) return; const s = this.player.s, p = this.player, out: Prompt[] = []; this.playT += dt; const z = zoneAt(s.x, s.y, s.z); if (z && z !== this.zone) { this.zone = z; ui.set({ zone: z, zoneId: ui.get().zoneId + 1 }); }
    const L = this.taught, did = (k: string, on: boolean) => { if (on) L[k] = (L[k] ?? 0) + dt; }; did('move', s.speed > 1); did('sprint', s.speed > 5.4); did('jump', s.mode === 'air' && s.vy > 0);
    if (p.held) { out.push({ key: 'interact', text: 'Soltar' }, { key: 'action', text: 'Lanzar' }); } else if (p.target) { out.push({ key: 'interact', text: 'Coger ' + KINDS[p.target.kind].label.toLowerCase() }); if (p.target.kind === 'crate') out.push({ key: 'action', text: 'Romper' }); }
    else if (this.guided) { if ((L.move ?? 0) < 0.7) out.push({ key: 'move', text: 'Andar' }, { key: 'look', text: 'Mirar' }); else if ((L.sprint ?? 0) < 0.8 && this.playT > 3) out.push({ key: 'sprint', text: 'Correr' }); else if ((L.jump ?? 0) < 0.05 && (L.sprint ?? 0) >= 0.8) out.push({ key: 'jump', text: 'Saltar' }); }
    const old = ui.get().prompts; if (old.length !== out.length || old.some((o, i) => o.text !== out[i].text)) ui.set({ prompts: out });
  }
  /** The prompts that apply anywhere, whatever the job. */
  common(): Prompt[] { const p = this.player; if (p.held) return [{ key: 'interact', text: 'Soltar' }, { key: 'action', text: 'Lanzar' }]; if (p.target) return [{ key: 'interact', text: 'Coger ' + KINDS[p.target.kind].label.toLowerCase().replace('derek', 'Derek') }, ...(p.target.kind === 'crate' ? [{ key: 'action', text: 'Romper' } as Prompt] : [])]; return []; }
  get debug() { return { sat, state: this.player.s, ms: this.view.frameMs, scale: this.view.scale }; }
}
