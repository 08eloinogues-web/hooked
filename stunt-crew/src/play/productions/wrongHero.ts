import type { Difficulty } from '../../career/catalog';
import { KINDS, Prop } from '../../physics/Props';
import type { P3 } from '../../player/PlayerController';
import type { Who } from '../Cast';
import { lamp, slots } from '../kit';
import { Marker } from '../Fx';
import { Production, Spot } from '../Production';
import { clamp, Stage } from '../Stage';

type Act = 'cross' | 'circle' | 'square' | 'jump' | 'freeze' | 'shove' | 'grab' | 'throw' | 'hide';
const SAY: Record<Act, string[]> = {
  cross: ['Go to the cross!', 'The cross. Now. Meaningfully.'], circle: ['Move to the circle!', 'Circle! Find your light!'], square: ['Get to the square!', 'Square! Like you own a square!'], jump: ['Jump! With feeling!', 'Leap! He is made of lava!'], freeze: ['Freeze! Nobody breathe!', 'Hold it. Hold it. Perfectly still.'], shove: ['Shove Derek!', 'Derek insulted your mother. Push him!'], grab: ['Pick up the box!', 'The box! Hold the box!'], throw: ['Throw it! Now!', 'Throw the box! Anywhere!'], hide: ['Hide behind Derek!', 'Get behind the mannequin!'],
};
const THEO: Record<Act, string> = { cross: 'No, the cross! The cross!', circle: 'She means the circle!', square: 'Square! Definitely square!', jump: 'Jump! I think she said jump!', freeze: 'Stop! Stop moving!', shove: 'Push Derek! Push him!', grab: 'Get the box! Quick!', throw: 'Throw it!', hide: 'Hide! Hide behind Derek!' };
const SCRIPT: [Act, Act | null][][] = [
  [['circle', null], ['jump', 'cross'], ['shove', null], ['freeze', 'jump'], ['grab', 'shove'], ['throw', null], ['cross', 'circle'], ['hide', 'freeze'], ['jump', 'square'], ['square', 'jump']],
  [['square', null], ['grab', null], ['circle', 'throw'], ['throw', 'jump'], ['hide', 'cross'], ['freeze', 'shove'], ['cross', null], ['shove', 'freeze'], ['jump', 'circle'], ['freeze', 'jump']],
  [['jump', null], ['shove', 'circle'], ['cross', null], ['grab', 'jump'], ['freeze', 'throw'], ['throw', 'freeze'], ['hide', 'square'], ['circle', 'cross'], ['square', null], ['jump', 'shove']],
];
const SPOTS: Record<'cross' | 'circle' | 'square', [number, number]> = { cross: [1.2, -6.4], circle: [4.3, -4.9], square: [7.4, -6.6] }; const Y = 0.1;

/** Two people shouting directions. One of them is the director. */
export class WrongHero extends Production {
  start: Spot = { x: 4, z: -6.6, yaw: 0 }; camera = { x: -0.9, z: -0.3, yaw: 2.5, fov: 48 }; crew: Record<Who, Spot> = { mara: { x: -1.6, z: 1.2, yaw: 2.6 }, theo: { x: 8.9, z: 1.6, yaw: -2.6 }, dov: { x: 12.6, z: -6, yaw: -1.6 } };
  interest: P3[] = [[1, 0.1, -6.4], [7.4, 0.1, -6.6], [4.3, 0.1, -4.9], [4.2, 2, -8.6], [1.2, 1.8, -6.4], [7.4, 1.8, -6.6]]; intro: [Who, string][] = [['mara', 'Our lead has walked out, so now it is you. Do what I say, when I say it.'], ['theo', 'And I will help! I will shout helpful things!'], ['mara', 'Do not listen to him.']];
  private n = 0; private phase = 0; private pt = 0; private good = 0; private obeyed = 0; private derek!: Prop; private box!: Prop; private j0 = 0; private still = 0; private wasCarry = 0; private th: 'wait' | 'none' | 'done' = 'none'; private derekAt = [0, 0]; private marks: Marker[] = []; private seen = 0; private from = { x: 0, z: 0 };
  constructor(h: Stage, d: Difficulty) { super(h, 'wrong_hero', d); }
  build() {
    const h = this.h, F = (id: string, text: string, kind: string, x: number, z: number, yaw: number, sx: number, sz: number) => { const s = h.slot(kind, x, Y, z, yaw, kind === 'dummy' ? Math.PI * 2 : Math.PI / 2); h.prop(kind, sx, sz, 1.9, Y + KINDS[kind].half[1] + 0.04); slots(h, id, text, [s]); return s; }; F('derek', 'Put Derek on his mark, facing the camera', 'dummy', 4.2, -8.6, -0.5, 8.7, -4.0); F('box', 'Place the prop box', 'carton_m', 2.6, -8.4, 0, 7.2, -3.6); lamp(h, 11.2, -3, -1.6 - 0.35, { x: 4.3, z: -4.9 }, 'lamp', 'Light the circle');
    h.tasks.push(this.cameraJob()); this.layMarks(0.35);
  }
  private layMarks(k: number) { const h = this.h; this.marks = [h.mark(h.fx.cross()), h.mark(h.fx.ring(0.42)), h.mark(h.fx.corners(0.8, 0.8))]; (['cross', 'circle', 'square'] as const).forEach((n, i) => { this.marks[i].at(SPOTS[n][0], Y, SPOTS[n][1]); this.marks[i].group.scale.setScalar(1.35); this.marks[i].tint('paper', k); }); }
  arm() { const h = this.h; this.derek = h.props.list.find((o) => o.kind === 'dummy')!; this.box = h.props.list.find((o) => o.kind === 'carton_m')!; this.layMarks(0.75); this.n = this.good = this.obeyed = 0; this.phase = 0; this.pt = 0; this.th = 'none'; this.seen = 0; }
  private get script() { return SCRIPT[(this.take - 1 + this.difficulty) % 3]; }
  private get win() { return 1.5 + 2.3 * this.ease; }
  /** Has this been done since it was asked for? */
  private did(a: Act): boolean {
    const h = this.h, p = h.p; if (a === 'jump') return p.jumpCount > this.j0; if (a === 'freeze') return this.still > 1.25; if (a === 'grab') return h.player.held === this.box; if (a === 'throw') return this.wasCarry > 0 && !p.carrying && Math.hypot(this.box.body.linvel().x, this.box.body.linvel().z) > 3; if (a === 'shove') return Math.hypot(this.derek.pos.x - this.derekAt[0], this.derek.pos.z - this.derekAt[1]) > 0.14 && p.shove > 0; if (a === 'hide') { const d = this.derek.pos, c = this.camera, ax = d.x - c.x, az = d.z - c.z, bx = p.x - d.x, bz = p.z - d.z, l = Math.hypot(ax, az); return Math.hypot(bx, bz) < 1.35 && (ax * bx + az * bz) / l > 0.3; } const s = SPOTS[a]; return Math.hypot(p.x - s[0], p.z - s[1]) < 0.62;
  }
  private reset() { const p = this.h.p; this.j0 = p.jumpCount; this.still = 0; this.derekAt = [this.derek.pos.x, this.derek.pos.z]; this.from = { x: p.x, z: p.z }; }
  run(dt: number) {
    const h = this.h, p = h.p, [a, wrong] = this.script[Math.min(9, this.n)]; this.pt += dt; this.still = p.speed < 0.15 && p.mode === 'ground' && !p.shove ? this.still + dt : 0; this.clock = `${this.good}/${this.n}`; void this.from;
    if (this.phase === 0 && this.pt > (this.n ? 0.75 : 0.3)) { this.phase = 1; this.pt = 0; this.reset(); this.wasCarry = p.carrying; h.say('mara', SAY[a][(this.n + this.take) % 2], { g: 'point', at: this.where(a), now: true }); this.th = wrong ? 'wait' : 'none'; if (a === 'cross' || a === 'circle' || a === 'square') this.marks.forEach((m, i) => m.tint(i === ['cross', 'circle', 'square'].indexOf(a) && h.has('radio') ? 'accent' : 'paper', 0.8)); }
    else if (this.phase === 1) {
      const lim = this.win + (h.has('radio') ? 0.6 : 0) + (a === 'freeze' ? 0.4 : 0); this.meter = { label: 'Direction', v: clamp(1 - this.pt / lim) }; this.hud = a === 'shove' ? [{ key: 'action', text: 'Push' }] : a === 'throw' ? [{ key: 'action', text: 'Throw' }] : a === 'grab' ? [{ key: 'interact', text: 'Pick up' }] : a === 'jump' ? [{ key: 'jump', text: 'Jump' }] : []; if (p.carrying) this.wasCarry = p.carrying; if (this.th === 'wait' && this.pt > 0.75) { this.th = 'done'; h.cast.theo.speak(1.5); h.cast.theo.gesture('cheer', 1.6); h.say('theo', THEO[wrong!], { g: 'cheer', now: true }); }
      const right = this.did(a) && (a !== 'hide' || p.speed < 1); const fooled = !right && wrong && this.th === 'done' && this.pt > 1 && wrong !== 'freeze' && wrong !== 'throw' && this.did(wrong) && !['cross', 'circle', 'square'].includes(wrong);
      if (right) { this.good++; h.audio.sting('coin'); this.close(); if (this.good % 3 === 0) this.chaos(); } else if (fooled) { this.obeyed++; h.say('mara', ['That was Theo. That was not me.', 'Why would you do that? Who hurt you?', 'He holds the clipboard! That is all he does!'][Math.min(2, this.obeyed - 1)], { g: 'facepalm', now: true }); this.accident(0, 1); this.chaos(); this.close(0.9); } else if (this.pt > lim) { h.audio.sting('bad'); this.accident(0, 1); this.close(); }
    }
  }
  private where(a: Act): P3 { if (a in SPOTS) { const s = SPOTS[a as 'cross']; return [s[0], 0.2, s[1]]; } if (a === 'shove' || a === 'hide') return [this.derek.pos.x, 1.2, this.derek.pos.z]; if (a === 'grab') return [this.box.pos.x, 0.3, this.box.pos.z]; return [this.h.p.x, 1.2, this.h.p.z]; }
  private close(wait = 0) { this.n++; this.phase = 0; this.pt = -wait; this.meter = null; if (this.n >= 10) { this.goals = { main: this.good >= 7, theo: this.obeyed === 0 }; this.performance = this.good / 10; this.n = 10; this.phase = 2; this.h.after(0.7, () => this.end(this.good >= 7, `${this.good} of ten directions followed${this.obeyed ? `, ${this.obeyed} of them Theo's` : ''}`)); } }
  /** The set has opinions too. */
  private chaos() { const h = this.h, k = this.seen++; if (k === 0) { const o = h.props.spawn('par', [6.4, 5, -9.2], 0.4); o?.body.setAngvel({ x: 2, y: 1, z: 1 }, true); h.after(0.8, () => { h.fx.spark(6.4, 0.3, -9.2, 30, 4); h.rushes.cue(() => h.fx.spark(6.4, 0.3, -9.2, 30, 4)); h.cast.dov.gesture('shrug', 2); }); this.accident(20, 1); } else if (k === 1) { const o = h.props.spawn('flat', [2.2, 1.5, -10.6], 0); o?.body.applyImpulseAtPoint({ x: 0, y: 0, z: 14 }, { x: 2.2, y: 2.6, z: -10.6 }, true); this.accident(20, 1); } else if (k === 2) { this.derek.body.applyImpulseAtPoint({ x: 9, y: 0, z: 14 }, { x: this.derek.pos.x, y: 1.7, z: this.derek.pos.z }, true); h.after(0.9, () => { if (!this.over) { h.cast.dov.gesture('shrug', 2); h.props.place(this.derek, 4.2, 0.96, -8.6, -0.5); } }); this.accident(0, 1); } }
}
