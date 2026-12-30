import type { Difficulty } from '../../career/catalog';
import type { P3 } from '../../player/PlayerController';
import type { Who } from '../Cast';
import { Catch, Facade, lamp, slots, winch } from '../kit';
import { Marker } from '../Fx';
import { Production, Spot } from '../Production';
import { clamp, Slot, Stage } from '../Stage';

const FX = 3.0, FZ = 7.2;
const BEATS = ['Break through the crates', 'Pull the switch', 'Stand under the window', 'Catch the plant', 'Set it on the mark', 'Run the ramp and jump'];
/** Six beats, no cuts. Everything the player has learned, in one line across the studio. */
export class PerfectTake extends Production {
  start: Spot = { x: -8.6, z: 7.2, yaw: Math.PI / 2 }; camera = { x: 3.6, z: 3.4, yaw: 0.05, fov: 60 }; slack = 1.35; crew: Record<Who, Spot> = { mara: { x: 6.6, z: 3.4, yaw: 0.1 }, theo: { x: 9.6, z: 4.6, yaw: -0.6 }, dov: { x: -3.4, z: 11.4, yaw: 2.6 } };
  interest: P3[] = [[FX + 2.7, 0, FZ], [FX + 2.7, 1.8, FZ], [7.9, 0, 7.9], [7.9, 1.8, 7.9], [7.4, 2.6, 12.4]]; intro: [Who, string][] = [['mara', 'One take. No cuts. If you sneeze we start again from the beginning of time.'], ['theo', 'I have practised throwing the plant! I have broken four plants!']];
  private f!: Facade; private lever!: ReturnType<Stage['leverAt']>; private beat = 0; private got: boolean[] = []; private bt = 0; private catcher!: Catch; private put!: Slot; private crates = 0; private struck = false; private pulled = false; private aim!: Marker; private quality = 1; private pre: Slot[] = []; private late = 0; private leverObj!: ReturnType<Stage['fixture']>;
  constructor(h: Stage, d: Difficulty) { super(h, 'perfect_take', d); }
  build() {
    const h = this.h, f = this.f = new Facade(h, FX, FZ, Math.PI / 2, [-2.4, 1.0, 4.94]); f.set(9); winch(h, -2.4, 4.7, Math.PI, f); h.every((dt) => f.step(dt)); f.onHit = () => {}; h.tasks.push({ id: 'raise', text: 'Winch up the house front', done: () => f.standing, count: () => (f.standing || f.flat ? '' : Math.round((1 - f.lean / 1.571) * 100) + '%'), spot: () => [-2.4, 1.3, 4.4], finish: () => f.up() });
    this.pre = [[-5.4, 6.75], [-5.4, 7.65]].map(([x, z]) => h.slot('crate', x, 0, z, 0)); const top = h.slot('crate', -5.4, 0.87, 7.2, 0); top.after = this.pre[1]; this.pre.push(top); for (const [x, z] of [[-7, 11.4], [-5.8, 11.8], [-6.6, 12.7]]) h.prop('crate', x, z, x); slots(h, 'wall', 'Build the crate wall', this.pre); lamp(h, 9.8, 9.6, -Math.PI / 2 - 0.55, { x: FX + 2.7, z: FZ }, 'lamp', 'Light the mark'); this.box(); h.tasks.push(this.cameraJob()); h.prop('mat', 12.4, 12.4, Math.PI / 2); h.prop('mat', 13.9, 12.4, Math.PI / 2);
  }
  private box() { const h = this.h; h.fixture('switchbox', 0.6, 0, 9.4, Math.PI); h.solid(0.6, 0.7, 9.4, 0.18, 0.7, 0.1); this.leverObj = h.fixture('lever', 0.6, 1.12, 9.31, Math.PI); this.leverObj.rotation.x = -0.35; }
  arm() {
    const h = this.h; if (this.take === 1) this.quality = h.slotScore(this.pre) || 1; this.f.up(); this.beat = 0; this.bt = 0; this.late = 0; this.got = BEATS.map(() => false); this.struck = this.pulled = false; this.crates = h.props.list.filter((o) => o.kind === 'crate').length; this.aim = h.mark(h.fx.ring(0.6)); this.aim.group.visible = false; this.lever = h.leverAt({ x: 0.6, z: 8.72, yaw: 0, label: 'Pull it', obj: this.leverObj, pivot: [0.6, 1.12, 9.31], pulled: () => { this.pulled = true; h.fx.spark(0.6, 1.5, 9.2, 30, 4); h.after(this.lead(1.55), () => { if (!this.over) { h.audio.burstCreak(); this.f.drop(); } }); } }); this.lever.reach = 1.25;
    this.f.onHit = (o) => { if (o) return; this.struck = true; h.player.knock(3, 0); h.cam.shake(1); this.accident(180, 6); h.after(1.2, () => this.end(false, 'The window missed you, and the wall did not')); }; this.f.onDown = () => { if (this.struck) return; const l = this.f.local(h.p.x, h.p.z); this.next(l.d > 1.4 && l.d < 4.2 && Math.abs(l.s) < 1); };
    this.catcher = new Catch(h, () => this.beat === 3 && this.next(true), () => { this.accident(18, 1); if (this.beat === 3) this.next(false); else if (this.beat === 4) this.next(false); }); this.put = h.slot('pot', 9.2, 0, 7.4, 0, Math.PI * 2 / 8, () => this.beat === 4 && this.next(true)); this.put.m.group.visible = false;
  }
  go() { this.tell(); }
  private tell() { const h = this.h; const P: ([number, number] | null)[] = [[-5.4, 7.2], [0.6, 8.7], [FX + 2.7, FZ], null, [9.2, 7.4], [5, 12.4]]; const at = P[this.beat]; this.aim.group.visible = !!at; if (at) { this.aim.at(at[0], 0, at[1]); this.aim.tint('accent', 0.9); } h.say('mara', ['Through the wall!', 'The switch! Throw it!', 'Window! Get under the window!', 'Plant!', 'Set it down. Gently. It is an actor.', 'Ramp! Finish it!'][this.beat], { now: true, g: 'point', at: at ? [at[0], 1, at[1]] : null }); }
  private next(ok: boolean) { if (this.beat > 5) return; this.got[this.beat] = ok; this.h.audio.sting(ok ? 'coin' : 'bad'); if (!ok) this.late++; this.beat++; this.bt = 0; if (this.beat < 6) { this.tell(); if (this.beat === 3) { this.h.cast.theo.gesture('cheer', 2); this.catcher.toss([9.6, 1.9, 4.6], 7.9, 7.9, this.lead(0.7), 1.15); } } }
  run(dt: number) {
    const h = this.h, p = h.p, n = this.beat; this.bt += dt; this.f.step(0); this.catcher.step(); this.clock = `${this.got.filter(Boolean).length}/6`; this.hud = n < 6 && n !== 1 ? [] : []; const lim = [6.5, 6, 9, 9, 6, 9][Math.min(5, n)] * (0.6 + 0.4 * this.ease); this.meter = n < 6 ? { label: BEATS[n], v: clamp(1 - this.bt / lim) } : null;
    if (n === 0) { if (h.props.list.filter((o) => o.kind === 'crate').length < this.crates && p.x > -5.6) this.next(true); else if (p.x > -4.4 || this.bt > lim) this.next(false); }
    else if (n === 1) { if (this.pulled) this.next(true); else if (this.bt > lim) { h.leave(); this.next(false); h.after(this.lead(1.55), () => { if (!this.over) this.f.drop(); }); } }
    else if (n === 4 && this.bt > lim) this.next(false);
    else if (n === 5) { if (p.x > 10.2 && p.y > 0.9 && p.mode === 'air') this.jumped = true; if (this.jumped && p.mode !== 'air' && p.x > 10.3) { this.jumped = false; this.next(p.x > 11.3); this.finish(); } else if (this.bt > lim) { this.next(false); this.end(false, 'You ran out of film'); } }
  }
  private jumped = false;
  private finish() { const hits = this.got.filter(Boolean).length; const ok = hits >= 4; this.goals = { main: ok, beats: hits === 6, clean: this.accidents === 0 }; this.performance = clamp((hits / 6) * 0.85 + this.quality * 0.15); this.h.after(0.6, () => this.end(ok, hits === 6 ? 'Six beats, one take' : `${hits} of six beats landed`)); }
  clip(): [number, number] { return [Math.max(0, this.t - 22), this.t + 1]; }
}
