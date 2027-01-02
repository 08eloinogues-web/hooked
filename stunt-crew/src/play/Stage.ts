import * as THREE from 'three/webgpu';
import type { Audio } from '../audio/Audio';
import type { ItemId, PersonId } from '../org/catalog';
import { owns } from '../org/org';
import { ui } from '../game/state';
import { Physics, RAPIER } from '../physics/Physics';
import { KINDS, Props } from '../physics/Props';
import type { Coop } from '../net/Coop';
import type { Command, P3, PlayerController } from '../player/PlayerController';
import type { PlayerCamera } from '../player/PlayerCamera';
import type { Place, Studio } from '../world/Studio';
import type { Actor, Gesture, Who } from './Cast';
import { Fx, Marker } from './Fx';
import { Hands } from './hands/Hands';

export type Key = 'interact' | 'action' | 'hold' | 'turn' | 'trazo' | 'updown' | 'pull' | 'rotate' | 'leave' | 'click' | 'quarter' | 'tip' | 'crouch' | 'view' | 'guardar' | 'bolsa' | 'vuelca' | 'endereza' | 'lados';
export interface Hint { key: Key; text: string }
export interface Meter { label: string; v: number; lo?: number; hi?: number; /** es una raya que se clava, no algo que se llena */ raya?: boolean }
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const DT = 1 / 60, _v = new THREE.Vector3(), _w = new THREE.Vector3();

/** Somewhere to stand and work with both hands. Every machine, valve, switch and pump in the game is one of these. */
export interface Station {
  x: number; z: number; yaw: number; label: string; enabled(): boolean; reach?: number; /** step aside when the thing in front of it is what is wanted */ yields?: () => boolean;
  begin?(): void; end?(): void;
  /** return true when the work is finished */
  step(c: Command, h: Stage): boolean; hints(): Hint[]; meter?(): Meter | null; camera?: (cam: THREE.PerspectiveCamera, dt: number) => void;
}

/** What a job is handed to work with. It owns everything it creates here; `strike` takes the lot away. */
export class Stage {
  stations: Station[] = []; at: Station | null = null; near: Station | null = null; solids: RAPIER.RigidBody[] = []; movers: THREE.Object3D[] = []; markers: Marker[] = []; private tick: ((dt: number) => void)[] = []; meterNow: Meter | null = null; hintsNow: Hint[] = []; private timers: { t: number; f: () => void }[] = [];
  constructor(public ph: Physics, public props: Props, public player: PlayerController, public studio: Studio, public audio: Audio, public cam: PlayerCamera, public fx: Fx, public cast: Record<Who, Actor>, public say: (who: PersonId, text: string, o?: { g?: Gesture; at?: P3 | null; now?: boolean }) => void, public capture: (on: boolean) => void) { this.hands = new Hands(this); }
  hands: Hands; /** quien más juega, si hay alguien */ coop: Coop | null = null; /** the location everyone is standing in */ place: Place | null = null;
  get p() { return this.player.s; }
  has(i: ItemId) { return owns(i); }
  dist(x: number, z: number) { return Math.hypot(this.p.x - x, this.p.z - z); }

  // ------------------------------------------------------------------ building
  fixture(kinds: string | string[], x: number, y: number, z: number, yaw = 0) { const g = this.studio.make(...(Array.isArray(kinds) ? kinds : [kinds])); g.position.set(x, y, z); g.rotation.set(0, yaw, 0, 'YXZ'); this.fx.group.add(g); this.movers.push(g); return g; }
  solid(x: number, y: number, z: number, hx: number, hy: number, hz: number, yaw = 0) { const b = this.ph.addSolid([x, y, z], [hx, hy, hz], yaw); this.solids.push(b); return b; }
  unsolid(b: RAPIER.RigidBody) { const i = this.solids.indexOf(b); if (i >= 0) { this.solids.splice(i, 1); this.ph.world.removeRigidBody(b); } }
  prop(kind: string, x: number, z: number, yaw = 0, y?: number) { return this.props.spawn(kind, [x, y ?? KINDS[kind].half[1] + 0.003, z], yaw)!; }
  mark<T extends Marker>(m: T) { this.markers.push(m); return m; }
  unmark(m: Marker) { const i = this.markers.indexOf(m); if (i >= 0) this.markers.splice(i, 1); this.fx.remove(m); }
  every(f: (dt: number) => void) { this.tick.push(f); return () => { const i = this.tick.indexOf(f); if (i >= 0) this.tick.splice(i, 1); }; }
  after(t: number, f: () => void) { this.timers.push({ t, f }); }
  /** Como `after`, pero sigue contando con una conversación abierta. */
  luego(t: number, f: () => void) { this.vivos.push({ t, f }); }
  private vivos: { t: number; f: () => void }[] = [];
  clearTimers() { this.timers.length = 0; this.vivos.length = 0; }
  /** Take everything back out. */
  strike() {
    this.leave(); this.hands.strike(); this.player.onUse = () => false; for (const b of this.solids) this.ph.world.removeRigidBody(b); for (const m of this.movers) this.fx.group.remove(m); for (const m of this.markers) this.fx.remove(m); this.fx.strike();
    this.solids = []; this.movers = []; this.markers = []; this.stations = []; this.tick = []; this.timers = []; this.vivos = []; this.meterNow = null;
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
    if (!held || !hints.length) hints.push(...fp.hints); this.hintsNow = hints; return p.held ? this.pass(c) : c;
  }
  /** Carrying something and facing somebody close by: it can go straight into their arms. */
  private pass(c: Command) { const p = this.player, s = p.s, to = p.held && this.coop?.taker(_v.set(s.x, s.y + 1.3, s.z), _w.set(Math.sin(s.yaw), -0.08, Math.cos(s.yaw)).normalize(), 0.7); if (!to) return c; this.hintsNow = [{ key: 'interact', text: 'Pásaselo a ' + to.name }]; if (!c.interact) return c; const o = p.give()!; this.coop!.give(o, to.id); this.audio.cloth(1); return { ...c, interact: false }; }
  update(dt: number) { for (let i = this.vivos.length - 1; i >= 0; i--) { const t = this.vivos[i]; if ((t.t -= dt) <= 0) { this.vivos.splice(i, 1); t.f(); } } for (const f of [...this.tick]) f(dt); }
}
export const phase = () => ui.get().phase;
