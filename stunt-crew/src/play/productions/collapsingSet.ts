import * as THREE from 'three/webgpu';
import type { Difficulty } from '../../career/catalog';
import type { P3 } from '../../player/PlayerController';
import type { Who } from '../Cast';
import { Facade, Falling, slots, winch } from '../kit';
import { Production, Spot } from '../Production';
import { clamp, Stage } from '../Stage';

const FX = -7.6, FZ = 8.2;
/** A two tonne joke from 1928. The player decides where to stand, and can test it on a mannequin first. */
export class CollapsingSet extends Production {
  start: Spot = { x: FX + 4.3, z: FZ, yaw: Math.PI / 2 }; camera = { x: 0.6, z: 5.0, yaw: -1.05, fov: 52 }; crew: Record<Who, Spot> = { mara: { x: 1.8, z: 3.9, yaw: -0.9 }, theo: { x: 5.6, z: 5.4, yaw: -1 }, dov: { x: -10.8, z: 11, yaw: 1.6 } }; slack = 1.5;
  interest: P3[] = [[FX, 0, FZ - 2.2], [FX, 4.9, FZ - 2.2], [FX, 4.9, FZ + 2.2], [FX + 2.7, 0, FZ], [FX + 2.7, 1.8, FZ]]; intro: [Who, string][] = [['mara', 'The house falls. The window goes over you. This is a real thing people do.'], ['dov', 'Bottom of the window is one eighty-five up. Top is four metres. So stand somewhere in that.'], ['dov', 'Or put Derek there first. Derek does not mind.']];
  private f!: Facade; private fall!: Falling; private set = false; private at = 0; private exit = { x: 13.2, z: 8.2 }; private stage = 0; private through = false; private hit = false; private warned = false; private tested = 0;
  constructor(h: Stage, d: Difficulty) { super(h, 'collapsing_set', d); }
  build() {
    const h = this.h, f = this.f = new Facade(h, FX, FZ, Math.PI / 2, [-11.4, 1.0, 5.86]); f.set(9); winch(h, -11.4, 5.6, Math.PI, f); h.every((dt) => f.step(dt)); const derek = h.prop('dummy', -3.4, 11.2, -2.2); const bags = [-1.7, 1.7].map((s) => h.slot('sandbag', FX - 0.42, 0, FZ + s, Math.PI / 2)); for (const [x, z] of [[-9.6, 12.2], [-9.1, 12.6]]) h.prop('sandbag', x, z, 0.5);
    f.onHit = (o) => { if (o) { this.tested++; h.audio.impact('cloth', 9, o.pos); h.say('dov', this.tested === 1 ? 'Derek says not there.' : 'Derek is asking for his agent.', { g: 'point', at: [o.pos.x, 0.4, o.pos.z] }); } else { h.player.knock(5, 0); h.say('mara', 'You are supposed to be IN the window. Test it on the mannequin!', { g: 'facepalm', now: true }); } }; f.onDown = () => { const o = derek; if (o.alive && this.tested >= 0 && f.local(o.pos.x, o.pos.z).d < 5 && Math.abs(f.local(o.pos.x, o.pos.z).s) < 1 && o.body.linvel().y > -1 && Math.abs(o.quat.x) + Math.abs(o.quat.z) < 0.2) h.say('dov', 'Derek lives. Stand where Derek stood.', { g: 'clap' }); };
    h.tasks.push({ id: 'raise', text: 'Winch up the house front', done: () => f.standing, count: () => (f.standing || f.flat ? '' : Math.round((1 - f.lean / 1.571) * 100) + '%'), spot: () => [-11.4, 1.3, 5.3], finish: () => f.up() }); slots(h, 'bags', 'Weigh down the braces', bags);
    // the release line: a real test, with a real mess afterwards
    h.fixture('switchbox', -9.4, 0, 4.9, Math.PI / 2); h.solid(-9.4, 0.7, 4.9, 0.1, 0.7, 0.18); const lever = h.fixture('lever', -9.31, 1.12, 4.9, Math.PI / 2); const line = h.leverAt({ x: -8.72, z: 4.9, yaw: -Math.PI / 2, label: 'Drop it, to test', obj: lever, pivot: [-9.31, 1.12, 4.9], pulled: () => { f.drop(); h.after(2.5, () => line.reset()); }, enabled: () => f.standing }); let test = false; h.every(() => { if (f.falling) test = true; });
    h.tasks.push({ id: 'test', text: 'Test the fall on Derek', optional: true, done: () => test, spot: () => null, finish: () => {} });
    const T = h.mark(h.fx.tee()); T.group.visible = false; const zone = h.mark(h.fx.corners(4.4, 4.8)); zone.at(FX + 2.6, 0, FZ); zone.group.rotation.y = Math.PI / 2; zone.tint('paper', 0.32);
    h.vessels.push({ meter: null, draw: () => {}, step: (c, s) => { const l = f.local(s.p.x, s.p.z); if (s.player.held || s.near || !f.standing || l.d < 0.4 || l.d > 5.2 || Math.abs(l.s) > 2.4) return null; if (c.interact && !s.player.target) { this.set = true; this.start = { x: s.p.x, z: s.p.z, yaw: Math.PI / 2 }; T.at(s.p.x, 0, s.p.z); T.group.rotation.y = Math.PI / 2; T.group.visible = true; T.tint('accent', 0.95); h.audio.cloth(1); h.say('theo', `${l.d.toFixed(1)} metres from the wall! I wrote it on my hand!`, { g: 'wave' }); } return [{ key: 'interact', text: `Tape your mark here, ${l.d.toFixed(1)} m from the wall` }]; } });
    h.tasks.push({ id: 'mark', text: 'Tape your own mark', done: () => this.set, count: () => (this.set ? f.local(this.start.x, this.start.z).d.toFixed(1) + ' m' : ''), spot: () => [FX + 2.6, 0.6, FZ], finish: () => { this.set = true; this.start = { x: FX + 2.72, z: FZ, yaw: Math.PI / 2 }; } }); h.tasks.push(this.cameraJob());
  }
  arm() { const h = this.h; this.direct = this.watch; this.swing = 0; this.f.up(); for (const o of h.props.list.filter((q) => q.kind === 'dummy')) h.props.remove(o); for (const [x, z] of [[2.6, 9.8], [6.2, 6.6], [9.4, 9.6]]) h.prop('crate', x, z, x); this.fall = new Falling(h, (o) => { this.accident(35, 2); h.say('mara', o.kind === 'beam' ? 'It is foam! Get up!' : 'That lamp was borrowed!', { now: true }); }); this.stage = 0; this.hit = this.through = this.warned = false; this.at = 2.7 + ((this.take * 37) % 10) * 0.11; const m = h.mark(h.fx.corners(1.6, 1.6)); m.at(this.exit.x, 0, this.exit.z); m.tint('paper', 0.6);
    this.f.onHit = (o) => { if (o) return; this.hit = true; h.player.knock(3.4, 0); h.cam.shake(1); this.accident(150, 6); }; this.f.onDown = () => { if (this.hit) { h.after(0.9, () => this.end(false, 'The house won')); return; } const l = this.f.local(h.p.x, h.p.z); this.through = l.d < 5.1; this.at = this.t; if (this.through) { this.goals.main = true; h.say('mara', 'He is alive! Run!', { g: 'point', at: [this.exit.x, 1, this.exit.z], now: true }); } else h.after(0.5, () => this.end(false, 'You left before the house did')); }; }
  /** From in front until the house is down, or the player would be watching the back of a wall. Then round behind them for the run. */
  private swing = 0; private eye = new THREE.Vector3(); private aim = new THREE.Vector3();
  private watch = (cam: THREE.PerspectiveCamera, dt: number) => {
    const p = this.h.p; if (this.through || this.hit || this.over) this.swing = Math.min(1, this.swing + dt / 0.85); const k = this.swing * this.swing * (3 - 2 * this.swing), a = Math.PI / 2 - Math.PI * k + 0.5 * (1 - k), d = 5.6 - 2 * k;
    this.eye.set(p.x + Math.sin(a) * d, 1.35 + 0.65 * k, p.z + Math.cos(a) * d); this.aim.set(p.x - (1 - k) * 0.6 + k * 1.6, 1.75 - 0.4 * k, p.z); cam.position.copy(this.eye); cam.up.set(0, 1, 0); cam.lookAt(this.aim); cam.fov = 56 - 4 * k; cam.updateProjectionMatrix(); if (this.swing >= 1) { this.direct = null; this.h.cam.snap(-Math.PI / 2); }
  };
  go() { this.h.say('mara', 'Stand still. Stand very, very still.', { g: 'cross', now: true }); }
  private static RUN: [number, string, number, number][] = [[-3.4, 'beam', 2.1, 0.3], [-1.2, 'par', 2.4, -0.2], [1.4, 'beam', 2.3, 0.4], [3.8, 'beam', 2.2, -0.5], [5.8, 'par', 2.5, 0.3], [8, 'beam', 2.2, 0]];
  run(dt: number) {
    const h = this.h, p = h.p, pre = this.lead(0.55); if (!this.warned && this.t > this.at - pre) { this.warned = true; h.audio.burstCreak(); h.cam.shake(0.18); this.f.set(0.03); } if (this.warned && !this.f.falling && !this.through && !this.hit && this.t > this.at) { if (!this.f.flat) this.f.drop(); } this.fall.step(); void dt;
    if (!this.through) return; const R = CollapsingSet.RUN; while (this.stage < R.length && p.x > R[this.stage][0]) { const [, k, ahead, dz] = R[this.stage++]; this.fall.send(k, p.x + ahead + Math.max(0, p.vx) * 0.25, clamp(p.z + dz, 5.4, 10.8), this.lead(0.72)); }
    const since = this.t - this.at; this.clock = Math.max(0, 12 * (0.55 + this.ease * 0.45) - since).toFixed(1); if (since > 1.5 && this.stage === R.length && !this.boomed) { this.boomed = true; } if (Math.hypot(p.x - this.exit.x, p.z - this.exit.z) < 1.1 && p.mode !== 'recover') this.finish(true); else if (+this.clock <= 0) this.finish(false);
  }
  private boomed = false;
  private finish(out: boolean) { this.goals.out = out; this.goals.clean = out && this.fall.hits === 0; this.performance = clamp(1 - this.fall.hits * 0.22 - (out ? 0 : 0.4)); this.end(out, out ? (this.fall.hits ? `Out, after ${this.fall.hits === 1 ? 'one knock' : this.fall.hits + ' knocks'}` : 'Out without a scratch') : 'The set came down before you got off it'); }
  clip(): [number, number] { return [Math.max(0, this.at - 5), this.t + 1.2]; }
}
