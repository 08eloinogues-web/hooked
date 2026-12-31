import * as THREE from 'three/webgpu';
import type { Audio } from '../audio/Audio';
import { ItemId } from '../career/catalog';
import { owns } from '../career/career';
import { ui } from '../game/state';
import { Physics, RAPIER } from '../physics/Physics';
import { KINDS, Prop, Props } from '../physics/Props';
import type { Coop } from '../net/Coop';
import type { Command, P3, PlayerController } from '../player/PlayerController';
import type { PlayerCamera } from '../player/PlayerCamera';
import type { Studio } from '../world/Studio';
import type { Actor, Gesture, Who } from './Cast';
import { Cable, Fx, Marker } from './Fx';
import { Hands } from './hands/Hands';
import type { Rushes } from './Rushes';

export type Key = 'aim' | 'interact' | 'action' | 'hold' | 'turn' | 'updown' | 'pull' | 'rotate' | 'leave' | 'click' | 'quarter' | 'tip' | 'crouch' | 'view';
export interface Hint { key: Key; text: string }
export interface Meter { label: string; v: number; lo?: number; hi?: number }
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const DT = 1 / 60, _v = new THREE.Vector3(), _w = new THREE.Vector3();

/** One job on the preparation list. */
export interface Task { id: string; text: string; done: () => boolean; count?: () => string; /** where to go next */ spot: () => P3 | null; /** what a hired hand does to finish it */ finish: () => void; optional?: boolean }

/** Somewhere to stand and work with both hands. Every machine, valve, switch and pump in the game is one of these. */
export interface Station {
  x: number; z: number; yaw: number; label: string; enabled(): boolean; reach?: number; /** step aside when the thing in front of it is what is wanted */ yields?: () => boolean;
  begin?(): void; end?(): void;
  /** return true when the work is finished */
  step(c: Command, h: Stage): boolean; hints(): Hint[]; meter?(): Meter | null; camera?: (cam: THREE.PerspectiveCamera, dt: number) => void;
}

/** What a production is handed to work with. It owns everything it creates here; `strike` takes the lot away. */
export class Stage {
  stations: Station[] = []; at: Station | null = null; near: Station | null = null; tasks: Task[] = []; solids: RAPIER.RigidBody[] = []; movers: THREE.Object3D[] = []; markers: Marker[] = []; cables: { c: Cable; a: () => THREE.Vector3; b: () => THREE.Vector3 }[] = []; vessels: Carry[] = []; slots: Slot[] = []; private tick: ((dt: number) => void)[] = []; meterNow: Meter | null = null; hintsNow: Hint[] = []; spilled = 0; private timers: { t: number; f: () => void }[] = [];
  constructor(public ph: Physics, public props: Props, public player: PlayerController, public studio: Studio, public audio: Audio, public cam: PlayerCamera, public fx: Fx, public cast: Record<Who, Actor>, public rushes: Rushes, public say: (who: Who, text: string, o?: { g?: Gesture; at?: P3 | null; now?: boolean }) => void, public capture: (on: boolean) => void) { this.hands = new Hands(this); }
  hands: Hands; /** the other performers, when there are any */ coop: Coop | null = null; /** the location everyone is standing in */ place: Studio | null = null;
  get p() { return this.player.s; }
  has(i: ItemId) { return owns(i); }
  dist(x: number, z: number) { return Math.hypot(this.p.x - x, this.p.z - z); }

  // ------------------------------------------------------------------ building
  fixture(kinds: string | string[], x: number, y: number, z: number, yaw = 0) { const g = this.studio.make(...(Array.isArray(kinds) ? kinds : [kinds])); g.position.set(x, y, z); g.rotation.set(0, yaw, 0, 'YXZ'); this.fx.group.add(g); this.movers.push(g); this.rushes.track(g); return g; }
  solid(x: number, y: number, z: number, hx: number, hy: number, hz: number, yaw = 0) { const b = this.ph.addSolid([x, y, z], [hx, hy, hz], yaw); this.solids.push(b); return b; }
  unsolid(b: RAPIER.RigidBody) { const i = this.solids.indexOf(b); if (i >= 0) { this.solids.splice(i, 1); this.ph.world.removeRigidBody(b); } }
  prop(kind: string, x: number, z: number, yaw = 0, y?: number) { return this.props.spawn(kind, [x, y ?? KINDS[kind].half[1] + 0.003, z], yaw)!; }
  mark<T extends Marker>(m: T) { this.markers.push(m); return m; }
  unmark(m: Marker) { const i = this.markers.indexOf(m); if (i >= 0) this.markers.splice(i, 1); this.fx.remove(m); }
  every(f: (dt: number) => void) { this.tick.push(f); return () => { const i = this.tick.indexOf(f); if (i >= 0) this.tick.splice(i, 1); }; }
  after(t: number, f: () => void) { this.timers.push({ t, f }); }
  clearTimers() { this.timers.length = 0; }
  /** Take everything back out. */
  strike() {
    this.leave(); this.hands.strike(); this.player.onUse = () => false; for (const b of this.solids) this.ph.world.removeRigidBody(b); for (const m of this.movers) this.fx.group.remove(m); for (const m of this.markers) this.fx.remove(m); for (const c of this.cables) { this.fx.group.remove(c.c.mesh); c.c.mesh.geometry.dispose(); }
    this.solids = []; this.movers = []; this.markers = []; this.cables = []; this.vessels = []; this.slots = []; this.stations = []; this.tasks = []; this.tick = []; this.timers = []; this.spilled = 0; this.meterNow = null;
  }

  // ------------------------------------------------------------------ working
  leave() { if (!this.at) return; const s = this.at; this.at = null; s.end?.(); this.player.dock = null; this.player.docked = false; this.player.s.handL = this.player.s.handR = null; this.player.s.bend = 0; this.capture(false); }
  /** Before the player's own step: hands-on work gets the first say on every button. */
  /** Step up to a machine from first person, and back into it afterwards. */
  use(st: Station) { this.leave(); this.hands.leave(true); this.back = true; this.at = st; this.player.dock = { x: st.x, z: st.z, yaw: st.yaw }; this.player.docked = false; st.begin?.(); this.capture(true); this.audio.cloth(1); }
  private back = false;
  before(c: Command, work: boolean) {
    const p = this.player, s = p.s; this.near = null; let hints: Hint[] = []; this.meterNow = null; for (let i = this.timers.length - 1; i >= 0; i--) { const t = this.timers[i]; if ((t.t -= DT) <= 0) { this.timers.splice(i, 1); t.f(); } }
    if (!work) { this.leave(); this.hands.leave(true); this.hintsNow = []; return this.pass(c); }
    if (this.at) {
      const st = this.at; if (c.interact || !st.enabled()) { this.leave(); if (this.back) { this.back = false; this.hands.enter(); } return { ...c, interact: false }; }
      if (p.docked) { if (st.step(c, this)) { this.leave(); } else { hints = st.hints(); this.meterNow = st.meter?.() ?? null; } } this.hintsNow = hints; return { ...c, x: 0, z: 0, interact: false, action: false, jump: false };
    }
    const fp = this.hands.before(c); c = fp.c; if (this.hands.on) { this.hintsNow = fp.hints; return c; }
    const held = p.held; let best = 1e9;
    if (!held && s.mode === 'ground') for (const st of this.stations) { if (!st.enabled()) continue; const d = Math.hypot(st.x - s.x, st.z - s.z); if (d < (st.reach ?? 1.0) && d < best) { best = d; this.near = st; } }
    // a loose prop right in front wins over a machine to one side
    if (this.near && !(p.target && (best > 0.7 || this.near.yields?.()))) { hints.push({ key: 'interact', text: this.near.label }); if (c.interact) { this.at = this.near; p.dock = { x: this.near.x, z: this.near.z, yaw: this.near.yaw }; p.docked = false; this.near.begin?.(); this.capture(true); this.audio.cloth(1); c = { ...c, interact: false }; this.near = null; } } else this.near = null;
    for (const v of this.vessels) { const h = v.step(c, this); if (h) { hints = h; c = { ...c, action: false }; if (v.meter) this.meterNow = v.meter; } }
    if (p.held) { const r = this.offerSlot(p.held); if (r) { hints = r.hints; if (c.interact) { c = { ...c, interact: false }; this.fill(r.slot); } } else if (this.slots.some((q) => q.kind === p.held!.kind && !q.by)) hints.push({ key: 'rotate', text: 'Rotate' }); }
    if (!held || !hints.length) hints.push(...fp.hints); this.hintsNow = hints; return p.held && !this.slots.some((q) => q.kind === p.held!.kind && !q.by && this.miss(p.held!, q) < 1) ? this.pass(c) : c;
  }
  /** Carrying something and facing somebody close by: it can go straight into their arms. */
  private pass(c: Command) { const p = this.player, s = p.s, to = p.held && this.coop?.taker(_v.set(s.x, s.y + 1.3, s.z), _w.set(Math.sin(s.yaw), -0.08, Math.cos(s.yaw)).normalize(), 0.7); if (!to) return c; this.hintsNow = [{ key: 'interact', text: 'Hand it to ' + to.name }]; if (!c.interact) return c; const o = p.give()!; this.coop!.give(o, to.id); this.audio.cloth(1); return { ...c, interact: false }; }
  update(dt: number) { for (const f of [...this.tick]) f(dt); this.pulse += dt; for (const s of this.slots) { if (s.by && (s.by === this.player.held || !s.by.alive)) s.by = null; this.drawSlot(s); } for (const v of this.vessels) v.draw(this); for (const { c, a, b } of this.cables) c.update(a(), b(), dt); }
  private pulse = 0;

  // ------------------------------------------------------------------ placing things exactly
  slot(kind: string, x: number, y: number, z: number, yaw = 0, sym = Math.PI / 2, onFill: () => void = () => {}): Slot { const h = KINDS[kind].half, m = this.mark(this.fx.corners(h[0] * 2 + 0.08, h[2] * 2 + 0.08)); m.at(x, y, z); m.group.rotation.y = yaw; const s: Slot = { kind, x, y, z, yaw, sym, by: null, err: 1, m, onFill }; this.slots.push(s); return s; }
  private open(s: Slot) { return !s.by && (!s.after || !!s.after.by); }
  private drawSlot(s: Slot) { const show = this.open(s); s.m.group.visible = show; if (show) { const mine = this.player.held?.kind === s.kind; const good = mine && this.miss(this.player.held!, s) < 0.35; s.m.tint(good ? 'good' : 'accent', mine ? 0.75 + Math.sin(this.pulse * 5) * 0.25 : 0.4); } }
  /** 0 is perfect, 1 is as bad as is allowed. */
  private miss(o: Prop, s: Slot) { const d = Math.hypot(o.pos.x - s.x, o.pos.z - s.z), y = this.p.yaw + this.player.heldYaw - s.yaw, a = Math.abs(wrap((y * Math.PI * 2) / s.sym)) / (Math.PI * 2) * s.sym; return Math.max(d / 0.55, a / 0.7); }
  private offerSlot(o: Prop) { let slot: Slot | null = null, best = 1; for (const s of this.slots) if (s.kind === o.kind && this.open(s)) { const m = this.miss(o, s); if (m < best) { best = m; slot = s; } } return slot ? { slot, hints: [{ key: 'interact', text: best < 0.35 ? 'Place, on the mark' : 'Place' }, { key: 'rotate', text: 'Rotate' }] as Hint[] } : null; }
  private fill(s: Slot, by?: Prop) {
    const o = by ?? this.player.held!; const err = by ? 0 : clamp(this.miss(o, s)); const yaw = by ? s.yaw : this.p.yaw + this.player.heldYaw; if (!by) this.player.give(); const k = err < 0.35 ? 0.1 : 0.6; const q = s.yaw + (wrap(((yaw - s.yaw) * Math.PI * 2) / s.sym) / (Math.PI * 2)) * s.sym * k;
    this.props.place(o, s.x + (o.pos.x - s.x) * k * (by ? 0 : 1), s.y + KINDS[o.kind].half[1] + 0.004, s.z + (o.pos.z - s.z) * k * (by ? 0 : 1), q); o.body.setBodyType(RAPIER.RigidBodyType.Fixed, false); s.by = o; s.err = err; if (!by) { this.audio.impact(KINDS[o.kind].sound, 2.4, this.p as { x: number; y: number; z: number }); this.audio.clunk(0.5); } s.onFill();
  }
  /** Someone else puts it in place. */
  fillFor(s: Slot, o?: Prop) { if (s.by) return; const q = o ?? this.props.list.find((u) => u.kind === s.kind && u !== this.player.held && !this.slots.some((t) => t.by === u)) ?? this.props.spawn(s.kind, [s.x, s.y + 1, s.z])!; if (this.player.held === q) this.player.give(); this.fill(s, q); }
  slotScore(ss: Slot[]) { const f = ss.filter((s) => s.by); return f.length ? f.reduce((a, s) => a + 1 - Math.max(0, s.err - 0.35) / 0.65, 0) / f.length : 0; }
  cable(length: number, a: () => THREE.Vector3, b: () => THREE.Vector3) { const c = new Cable(this.studio.materials.get('dyn__rubber'), length); c.lay(a(), b()); this.fx.group.add(c.mesh); this.cables.push({ c, a, b }); return c; }

  // ------------------------------------------------------------------ machines
  private grip(s: Station) { return (r: number, u: number, f: number): P3 => { const c = Math.cos(s.yaw), n = Math.sin(s.yaw); return [s.x + r * c + f * n, u, s.z - r * n + f * c]; }; }
  /** A wheel or crank to turn. `done` decides when it is finished; `gain` is told how far it moved. */
  wheel(o: { x: number; z: number; yaw: number; label: string; hub: P3; radius: number; axle: 'z' | 'x'; obj: THREE.Object3D; text: string; gain: (turn: number) => boolean; enabled?: () => boolean; meter?: () => Meter | null; speed?: number; crank?: boolean }): Station {
    let ang = 0, slow = 0, click = 0; const s: Station = { x: o.x, z: o.z, yaw: o.yaw, label: o.label, enabled: o.enabled ?? (() => true), step: (c, h) => {
      const t = clamp(c.turn, -0.45, 0.45); slow += (t - slow) * 0.3; ang += slow; o.obj.rotation[o.axle] = o.axle === 'z' ? -ang : ang; const g = this.grip(s), dx = Math.cos(ang) * o.radius, dy = -Math.sin(ang) * o.radius; const hub = _v.set(...o.hub); void g;
      const cy = Math.cos(o.yaw), sy = Math.sin(o.yaw); const at = (a: number, b: number): P3 => (o.axle === 'z' ? [hub.x - a * cy - sy * 0.03, hub.y + b, hub.z + a * sy - cy * 0.03] : [hub.x - sy * a, hub.y + b, hub.z - cy * a]);
      if (o.crank) { const q = at(Math.sin(ang) * o.radius, Math.cos(ang) * o.radius); h.p.handR = [q[0] - cy * 0.1, q[1], q[2] + sy * 0.1]; h.p.handL = [q[0] + cy * 0.02, q[1], q[2] - sy * 0.02]; h.p.bend = 0.35 + Math.cos(ang) * -0.2; } else { h.p.handR = at(dx, dy); h.p.handL = at(-dx, -dy); h.p.bend = 0.18; }
      const k = Math.floor(ang / 0.5); if (k !== click) { click = k; this.audio.ratchet(o.meter?.()?.v ?? 0); } return o.gain(slow * (o.speed ?? 1)); }, hints: () => [{ key: 'turn', text: o.text }, { key: 'leave', text: 'Let go' }], meter: o.meter }; this.stations.push(s); return s;
  }
  /** A handle driven up and down. */
  pumpAt(o: { x: number; z: number; yaw: number; label: string; bar: THREE.Object3D; top: number; add: (stroke: number) => boolean; enabled?: () => boolean; meter?: () => Meter | null }): Station {
    let u = 1, dir = 0; const s: Station = { x: o.x, z: o.z, yaw: o.yaw, label: o.label, enabled: o.enabled ?? (() => true), step: (c, h) => { const old = u; u = clamp(u + clamp(c.lift * 0.075 - c.aimY * 0.006, -0.12, 0.12)); const d = u - old; if (d < 0 && dir >= 0) { this.audio.hiss(1); dir = -1; } else if (d > 0 && dir <= 0) { this.audio.hiss(0.4); dir = 1; } o.bar.position.y = o.top - (1 - u) * 0.3; const g = this.grip(s), y = o.bar.position.y; const f = Math.hypot(o.bar.position.x - s.x, o.bar.position.z - s.z); h.p.handL = g(0.14, y, f); h.p.handR = g(-0.14, y, f); h.p.bend = 0.45 + (1 - u) * 0.5; return o.add(Math.max(0, -d)); }, hints: () => [{ key: 'updown', text: 'Up and down' }, { key: 'leave', text: 'Let go' }], meter: o.meter }; this.stations.push(s); return s;
  }
  /** A big switch: pull it down and it stays down. */
  leverAt(o: { x: number; z: number; yaw: number; label: string; obj: THREE.Object3D; pivot: P3; pulled: () => void; enabled?: () => boolean }): Station & { reset(): void } {
    let a = 0, done = false; const s = { x: o.x, z: o.z, yaw: o.yaw, label: o.label, enabled: () => !done && (o.enabled?.() ?? true), reset: () => { a = 0; done = false; o.obj.rotation.x = -0.35; }, step: (c: Command, h: Stage) => { a = clamp(a + clamp(-c.lift * 0.05 + c.aimY * 0.004, -0.09, 0.09) - (a < 0.6 ? 0.008 : 0)); o.obj.rotation.x = -0.35 + a * 2.5; const L = 0.21, t = o.obj.rotation.x; const f = Math.sin(t) * L, y = Math.cos(t) * L, sy = Math.sin(o.obj.rotation.y), cy = Math.cos(o.obj.rotation.y); h.p.handR = [o.pivot[0] + sy * f - cy * 0.03, o.pivot[1] + y, o.pivot[2] + cy * f + sy * 0.03]; h.p.handL = [h.p.handR[0] + cy * 0.07, h.p.handR[1], h.p.handR[2] - sy * 0.07]; h.p.bend = a * 0.35; if (a > 0.97) { done = true; this.audio.clunk(1.4); o.pulled(); return true; } return false; }, hints: () => [{ key: 'pull', text: 'Pull down' }, { key: 'leave', text: 'Let go' }] as Hint[] } as Station & { reset(): void }; o.obj.rotation.x = -0.35; this.stations.push(s); return s;
  }
}
/** A held object with its own idea of what the buttons do. */
export interface Carry { meter: Meter | null; step(c: Command, h: Stage): Hint[] | null; draw(h: Stage): void }
export interface Slot { kind: string; x: number; y: number; z: number; yaw: number; sym: number; by: Prop | null; err: number; m: Marker; onFill: () => void; after?: Slot }

/** Something that holds liquid, gets carried, and pours when tipped. */
export class Vessel implements Carry {
  level = 0; pouring = 0; meter: Meter | null = null; private spout = new THREE.Vector3(); private hit = new THREE.Vector3(); private flow = 0;
  /** `targets` drink what lands on them; return false when they cannot take any more. */
  constructor(public prop: Prop, private lip: P3, private rate: number, private label: string, public targets: { x: number; y: number; z: number; r: number; drink: (q: number) => void }[], private spill: (q: number) => void) {}
  step(c: Command, h: Stage): Hint[] | null {
    const p = h.player; if (p.held !== this.prop) { this.pouring = this.flow = 0; this.meter = null; return null; }
    const want = c.hold && h.p.mode === 'ground' ? 1 : 0; this.pouring += (want - this.pouring) * 0.1; p.tilt = this.pouring * 0.85; this.flow = this.level > 0 && this.pouring > 0.55 ? clamp((this.pouring - 0.55) * 2.6) : 0; this.meter = { label: this.label, v: this.level };
    if (this.flow > 0) { const q = Math.min(this.level, this.rate * this.flow * DT); this.level -= q; const t = this.aim(); if (t) t.drink(q); else this.spill(q); }
    return this.level > 0 ? [{ key: 'hold', text: 'Pour' }, { key: 'interact', text: 'Put down' }] : [{ key: 'interact', text: 'Put down, empty' }];
  }
  private aim() { const o = this.prop; this.spout.set(...this.lip).applyQuaternion(o.quat).add(o.pos); const f = 0.16, dx = Math.sin(this.yaw) * f, dz = Math.cos(this.yaw) * f; let best = null, bd = 1e9; for (const t of this.targets) { const d = Math.hypot(this.spout.x + dx - t.x, this.spout.z + dz - t.z); if (d < t.r && this.spout.y > t.y && d < bd) { bd = d; best = t; } } if (best) this.hit.set(best.x + (this.spout.x + dx - best.x) * 0.4, best.y, best.z + (this.spout.z + dz - best.z) * 0.4); else this.hit.set(this.spout.x + dx * 1.4, 0.01, this.spout.z + dz * 1.4); return best; }
  private get yaw() { return Math.atan2(2 * (this.prop.quat.w * this.prop.quat.y), 1 - 2 * this.prop.quat.y ** 2); }
  draw(h: Stage) { if (this.flow > 0.02) { this.aim(); h.fx.pour(this.spout, this.hit, this.flow, Math.sin(this.yaw) * 0.3, Math.cos(this.yaw) * 0.3); h.audio.loop('water', 0.12 * this.flow, 1 - this.level); this.was = true; } else if (this.was) { this.was = false; h.audio.loop('water', 0); } }
  private was = false;
}

/** A plug on the end of a real cable. It only reaches as far as the cable does. */
export class Plug implements Carry {
  meter: Meter | null = null; done = false; private end = new THREE.Vector3(); private told = false;
  constructor(h: Stage, public prop: Prop, private from: THREE.Vector3, private len: number, private socket: P3, private yaw: number, private onPlug: () => void) { h.cable(len, () => this.from, () => (this.done ? this.end.set(...this.socket) : this.end.set(0, 0, -0.1).applyQuaternion(this.prop.quat).add(this.prop.pos))); }
  private room(h: Stage) { return Math.hypot(h.p.x - this.socket[0], h.p.z - this.socket[2]) < 1.15; }
  step(c: Command, h: Stage): Hint[] | null {
    if (this.done || h.player.held !== this.prop) return null; if (this.room(h)) { if (c.interact) { h.player.give(); this.plugIn(h); c.interact = false; } return [{ key: 'interact', text: 'Plug in' }]; }
    if (Math.hypot(h.p.x - this.from.x, h.p.y + 1.1 - this.from.y, h.p.z - this.from.z) > this.len) { h.player.drop(0); if (!this.told) h.say('dov', 'That is all the cable there is. It has always been that long.', { g: 'shrug' }); this.told = true; } return [{ key: 'interact', text: 'Put down' }];
  }
  plugIn(h: Stage) { if (this.done) return; if (h.player.held === this.prop) h.player.give(); this.done = true; h.props.remove(this.prop); h.fixture('plug', ...this.socket, this.yaw); h.audio.clunk(1); h.fx.spark(...this.socket, 14, 2.4); this.onPlug(); }
  draw() {}
}

/** Tap, tray and valve. Something has to be standing underneath, and someone has to turn it off again. */
export class Tap {
  open = 0; private valve: THREE.Object3D; station: Station; private a: P3; tray: { x: number; z: number };
  constructor(h: Stage, x: number, z: number, yaw: number, vessel: () => Vessel, onOverflow: (q: number) => void) {
    h.fixture('tap', x, 0, z, yaw); h.solid(x, 0.5, z, 0.06, 0.5, 0.06, yaw); const sy = Math.sin(yaw), cy = Math.cos(yaw); this.tray = { x: x + sy * 0.32, z: z + cy * 0.32 }; const hub: P3 = [x + sy * 0.12, 1.0, z + cy * 0.12]; this.valve = h.fixture('valve', ...hub, yaw); this.a = [x + sy * 0.32, 0.54, z + cy * 0.32]; const rate = h.has('tap') ? 0.42 : 0.21;
    this.station = h.wheel({ x: x + sy * 0.95, z: z + cy * 0.95, yaw: yaw + Math.PI, label: 'Turn the tap', hub, radius: 0.11, axle: 'z', obj: this.valve, text: 'Turn', gain: (t) => { this.open = clamp(this.open + t * 0.16); return false; }, meter: () => { const v = vessel(); return this.under(v) ? { label: this.open > 0.03 ? 'Watering can' : 'Tap closed', v: v.level, lo: 0.8, hi: 1 } : { label: 'Nothing under the tap', v: this.open }; } }); this.station.reach = 1.25; this.station.yields = () => this.open < 0.03 && vessel().level > 0.6;
    const slot = h.slot('can', this.tray.x, 0.045, this.tray.z, yaw + Math.PI / 2, Math.PI * 2 / 1); slot.sym = Math.PI / 2; this.slot = slot; const from = new THREE.Vector3(), to = new THREE.Vector3(); let warned = 0;
    h.every((dt) => { if (slot.by && Math.hypot(slot.by.pos.x - slot.x, slot.by.pos.z - slot.z) > 0.2) slot.by = null; if (this.open < 0.03) { if (warned >= 0) { h.audio.loop('water', 0); warned = -1; } return; } warned = Math.max(warned, 0); const v = vessel(), on = this.under(v); if (on) { v.level += rate * this.open * dt; if (v.level > 1) { onOverflow(v.level - 1); v.level = 1; } } else onOverflow(rate * this.open * dt); from.set(...this.a); to.set(this.a[0], on ? 0.1 + v.level * 0.2 : 0.03, this.a[2]); h.fx.pour(from, to, this.open); h.audio.loop('water', 0.13 * this.open, on ? v.level : 0.2); });
  }
  slot: Slot;
  under(v: Vessel) { return Math.hypot(v.prop.pos.x - this.tray.x, v.prop.pos.z - this.tray.z) < 0.2 && v.prop.pos.y < 0.5; }
}
export const phase = () => ui.get().phase;
