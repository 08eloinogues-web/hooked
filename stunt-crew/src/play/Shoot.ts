import type { Outcome } from '../career/career';
import * as THREE from 'three/webgpu';
import { bank, career, hold, level, nextOffer, owns, trusted } from '../career/career';
import { contract, Difficulty, DIFFICULTY, LEVELS, PlaceId, PLACES, ProductionId } from '../career/catalog';
import type { Game } from '../game/Game';
import { IDLE, Phase, Prompt, ui } from '../game/state';
import type { Command, P3, PlayerState } from '../player/PlayerController';
import type { Animator } from '../player/Animator';
import { damp } from '../player/pose';
import { Actor, gatherCast, Gesture, PEOPLE, Who } from './Cast';
import { Fx, Marker } from './Fx';
import type { Frame, Production } from './Production';
import { Rushes } from './Rushes';
import { clamp, Stage, wrap } from './Stage';
import { produce } from './productions';

type V = [Who, string, Gesture?];
const pick = <T,>(a: T[], n: number) => a[Math.min(a.length - 1, n)];
/** Mara runs out of patience in a fixed order. */
const CUT: V[] = [
  ['mara', 'Cut. Good energy. Wrong everything. Again.', 'cross'], ['mara', 'Cut! Who told you to do that? Nobody told you to do that.', 'shrug'], ['mara', 'Cut. I am going to look at the floor for a moment.', 'facepalm'],
  ['mara', 'Theo, write down that I was calm on take four.', 'cross'], ['mara', 'I once worked with a horse. The horse hit its mark.', 'facepalm'], ['mara', 'Cut. Lunch was a mistake. This was all a mistake.', 'facepalm'], ['mara', 'I have stopped counting. Theo has stopped counting. Again.', 'shrug'],
];
const YES: V[] = [['mara', 'Cut! That is the one. Nobody touch anything.', 'cheer'], ['mara', 'Cut! I believed that. I hate that I believed that.', 'clap'], ['mara', 'Cut! Print it before somebody ruins it.', 'clap']];
const LATE: V[] = [['mara', 'Cut! Finally. I aged four years on this.', 'facepalm'], ['mara', 'Cut! We got it. I am never speaking of the others.', 'clap']];
const IDLE_LINES: V[] = [['theo', 'I alphabetised the tape. All of it is under T.', 'shrug'], ['dov', 'That lamp is fine. It only looks like it wants to fall.', 'point'], ['theo', 'Mara says I can hold the good clipboard next month.', 'wave'], ['dov', 'If you hear a crack, that is the floor settling. Probably.', 'shrug'], ['mara', 'I am not angry. This is my face.', 'cross']];
type Base = Record<Who | 'you', [number, number, number]>;
/** Where everybody stands between jobs, wherever the crew has set up. */
const OFFICE: Record<PlaceId, Base> = { warehouse: { mara: [-5.3, 0.4, -0.4], theo: [-8.3, -0.2, 0.3], dov: [-4.0, -1.4, -0.6], you: [0, 0, 0] }, alder: { mara: [-2.6, 7.2, 0.3], theo: [-5.0, 7.8, 0.6], dov: [1.4, 6.4, -0.3], you: [-1.2, 11.8, Math.PI] }, port: { mara: [2.4, 10.2, 0.3], theo: [0.4, 10.9, 0.5], dov: [6.4, 9.4, -0.3], you: [4, 15, Math.PI] } };

/** Runs a career: offers, travel, preparation, takes, playback, pay. The whole flow is this one machine. */
export class Shoot {
  h!: Stage; fx = new Fx(); cast!: Record<Who, Actor>; rushes: Rushes; job: Production | null = null; phase: Phase = 'office'; place: PlaceId = 'warehouse'; ready = false;
  private t = 0; private take = 0; private snap: { kind: string; p: THREE.Vector3; q: THREE.Quaternion }[] = []; private queue: { who: Who; text: string; g?: Gesture; at?: P3 | null }[] = []; private lineT = 0; private lineId = 0; private bannerId = 0; private toastId = 0; private offerIn = 5; private declined: ProductionId[] = []; private play = 0; private mark!: Marker; private slate!: THREE.Object3D; private clap!: THREE.Object3D; private idle = 24; private idleN = 0; private still = 0; private falseStarts = 0; private pointer = new THREE.Vector3(); private pointed = false; private busy = false; private runner = -1; private slow = 1; private viewYaw = 0; private viewPitch = 0; private cutAt = 0; /** fixed by tests and by co-op, otherwise a surprise */ seed: number | null = null;
  constructor(public g: Game) { this.rushes = new Rushes(g.props); }

  async open() {
    const g = this.g; if (!this.cast) { this.cast = await gatherCast(g.ph, g.view.scene); g.view.scene.add(this.fx.group); this.h = new Stage(g.ph, g.props, g.player, g.studio, g.audio, g.cam, this.fx, this.cast, this.rushes, (w, t, o) => this.say(w, t, o?.g, o?.at, o?.now), (on) => (g.input.capture = on)); this.h.coop = g.coop; this.mark = this.fx.tee(); this.slate = g.studio.make('slate'); this.clap = g.studio.make('clap'); this.clap.position.set(-0.15, 0.112, 0); this.slate.add(this.clap); g.view.scene.add(this.slate); this.slate.visible = false; this.cast.theo.prop = this.slate; }
    await g.fetchPlace(this.base); this.ready = true; this.equip(); this.office(true);
  }
  /** Everything owned that changes the performer. */
  equip() { const m = this.g.player.mods; m.carry = owns('gloves') ? 4.05 : 3.1; m.throwing = owns('gloves') ? 1.15 : 1; m.sprint = owns('boots') ? 7.3 : 6.6; m.hard = owns('pads') ? 11.5 : 9; m.rise = owns('pads') ? 2 : 1; const l = career.get().look, d = this.g.crewFx; if (l === 'look_bone') d.dye(0.42, 0.38, 0.31, true); else if (l === 'look_red') d.dye(0.3, 0.032, 0.012, true); else if (l === 'look_navy') d.dye(0.018, 0.034, 0.07, true); else d.dye(1, 1, 1, false); }
  close() { this.joined = 0; this.abandon(); for (const a of Object.values(this.cast)) a.hide(); this.mark.group.visible = false; this.ready = false; this.g.player.mods = { carry: 3.1, throwing: 1, sprint: 6.6, hard: 9, rise: 1 }; this.g.crewFx.dye(1, 1, 1, false); ui.set({ ...IDLE }); }
  private abandon() { if (this.rushes.recording) this.rushes.stop(); if (this.phase === 'rushes') this.rushes.close(); this.h.strike(); this.job?.dispose(); this.job = null; this.set('office'); this.g.audio.silence(); this.queue = []; this.lineT = 0; this.g.input.capture = false; if (this.g.player.s.mode === 'seat') this.g.player.seat(false); this.g.studioNow.group.visible = true; }

  // ------------------------------------------------------------------ talking
  say(who: Who, text: string, g?: Gesture, at?: P3 | null, now = false) { if (now) { this.queue = []; this.lineT = 0; } this.queue.push({ who, text, g, at }); }
  private talk(dt: number) { this.lineT -= dt; if (this.lineT > 0) return; const q = this.queue.shift(); if (!q) { if (ui.get().line) ui.set({ line: null }); return; } const hold = 1.1 + q.text.length * 0.052; this.lineT = hold + 0.25; const a = this.cast[q.who]; a.speak(hold * 0.8); if (q.g) a.gesture(q.g, hold, q.at); ui.set({ line: { id: ++this.lineId, who: PEOPLE[q.who].name, role: PEOPLE[q.who].role, text: q.text, hold } }); }
  banner(text: string, hot = false) { ui.set({ banner: { id: ++this.bannerId, text, hot } }); }
  toast(title: string, text: string, top = 'Promoted') { ui.set({ toast: { id: ++this.toastId, top, title, text } }); this.g.audio.sting('good'); }
  private set(p: Phase) { this.phase = p; this.t = 0; ui.set({ phase: p, prompts: [], meter: null, finder: null, tasks: p === 'prep' ? ui.get().tasks : [] }); }

  // ------------------------------------------------------------------ between jobs
  office(first = false) {
    const g = this.g; const base = this.base, spots = OFFICE[base]; g.goTo(base); this.place = base; g.props.layout = () => (base === 'warehouse' ? g.props.dress() : g.props.camp(spots.you[0], spots.you[1])); g.props.reset(); g.toMark(); if (base !== 'warehouse') { const [x, z, y] = spots.you; g.player.teleport(x, 0.02, z, y); g.cam.snap(y + Math.PI); g.anim.reset(); } this.job = null; this.mark.group.visible = false; for (const k of Object.keys(this.cast) as Who[]) { const [x, z, y] = spots[k]; this.cast[k].put(x, 0, z, y); } this.set('office'); this.offerIn = first ? 2.5 : 4; this.idle = 26; ui.set({ job: '', offer: null, verdict: null, slip: null, clock: '', card: null, take: 0 }); g.coop.start(this.waitingEpoch());
    if (first && !career.get().met) { career.set({ met: true }); this.say('mara', 'You are the new stunt person. You look breakable. Good.', 'cross'); this.say('mara', 'Work comes in on your phone. Take the job, do not die, get paid.', 'point', [g.player.s.x, 1, g.player.s.z]); this.say('theo', 'I am Theo! I do the clipboard!', 'wave'); this.offerIn = 13; } else if (first) this.say('mara', pick(['You came back. Brave.', 'There you are. We have work.'], career.get().history.length % 2), 'hail');
  }
  // ------------------------------------------------------------------ company
  /** where the crew has set up; on a shared set it is the same for everybody */
  get base(): PlaceId { return (this.g.coop.on && this.g.coop.base) || career.get().base; }
  private waitingEpoch() { return `o${this.g.coop.over}:${this.base}`; }
  private joined = 0; private agreed: (Outcome & { why: string }) | null = null; private judged = false;
  arrived(name: string) { this.toast(name, 'is on set', 'Crew'); if (this.phase === 'office') this.say('theo', `${name} is here! I made a name badge!`, 'wave'); }
  left(name: string) { this.toast(name, 'went home', 'Crew'); }
  /** Between jobs, keep up with what the others have decided. */
  private company() {
    const c = this.g.coop; if (!c.on || this.busy) return; if (!c.base && c.lead === c.me && this.t > 1.5) c.flow.set('base', career.get().base); const k = c.call; if (k && k.n > this.joined && c.over < k.n) { if (c.who(k.by)) this.toast(contract(k.id).title, `${c.who(k.by)} took the job`, 'Crew'); this.travel(k.id, k.d); return; }
    if (this.t > 0.5 && c.epoch !== this.waitingEpoch() && c.here.length < c.friends.size) { this.busy = true; if (ui.get().phone) this.phone(false); this.g.blackout(async () => { await this.g.fetchPlace(this.base); this.office(); this.busy = false; }); }
  }
  private names(l: string[]) { return l.length ? 'Waiting for ' + l.join(' and ') : ''; } private waiting = '';
  accept(id = ui.get().offer?.id, difficulty: Difficulty = ui.get().offer?.difficulty ?? 0) {
    if (!id || this.phase !== 'office' || this.busy) return false; if (contract(id).level > level() || !trusted(contract(id)) || DIFFICULTY[difficulty].level > level()) return false; if (this.g.coop.on) this.g.coop.book(id, difficulty); this.travel(id, difficulty); return true;
  }
  private travel(id: ProductionId, difficulty: Difficulty) {
    this.busy = true; this.declined = []; this.queue = []; this.lineT = 0; const c = contract(id), place = PLACES[c.place]; if (ui.get().phone) this.phone(false); ui.set({ offer: null, phone: false, job: id, difficulty, card: { top: place.name, title: c.title, note: place.slate } }); this.g.audio.sting('good'); this.set('travel'); this.g.grab(true);
    this.g.blackout(async () => { const k = this.g.coop.on ? this.g.coop.call : null; if (k) { this.joined = k.n; if (k.id !== id || k.d !== difficulty) { id = k.id; difficulty = k.d; const q = contract(id), p = PLACES[q.place]; ui.set({ job: id, difficulty, card: { top: p.name, title: q.title, note: p.slate } }); } } const at = contract(id).place; await this.g.fetchPlace(at); this.g.goTo(at); this.place = at; await this.set_up(id, difficulty, k?.seed); }, 1.6);
  }
  /** Pack up and wait for the phone somewhere else. */
  move(base: PlaceId) { if (this.phase !== 'office' || this.busy || PLACES[base].level > level() || this.base === base) return; if (this.g.coop.on) this.g.coop.flow.set('base', base); this.busy = true; const p = PLACES[base]; ui.set({ phone: false, offer: null, card: { top: 'Moving the crew', title: p.name, note: p.slate } }); this.queue = []; this.lineT = 0; this.set('travel'); this.g.grab(true); this.g.blackout(async () => { await this.g.fetchPlace(base); if (!this.g.coop.on || !this.g.coop.friends.size) career.set({ base }); this.office(); this.g.settle(); this.busy = false; this.say('dov', pick(['I brought everything. Except the box of important things.', 'New place, same tape.'], career.get().day % 2), 'shrug'); }, 1.4); }
  /** Promise it for another day. */
  later() { const o = ui.get().offer; if (!o || !hold(o.id, o.difficulty)) return; this.declined.push(o.id); ui.set({ offer: null }); this.g.audio.sting('coin'); this.offerIn = 9; this.say('theo', 'I wrote it in the schedule! In pen!', 'wave'); }
  private offerN = 0;
  decline() { const o = ui.get().offer; if (!o) return; this.declined.push(o.id); if (this.declined.length >= 3) this.declined = []; ui.set({ offer: null }); this.g.audio.ui('back'); this.offerIn = 7; if (Math.random() < 0.5) this.say('mara', 'Picky. I like it. I do not like it.', 'shrug'); }
  private async set_up(id: ProductionId, difficulty: Difficulty, seed = this.seed) {
    const g = this.g; g.props.layout = () => {}; g.props.clear(); this.h.place = g.studioNow; this.h.hands.belt = owns('belt'); const j = this.job = produce(id, this.h, difficulty, seed ?? (Math.random() * 1e6) | 0); this.take = 0; this.falseStarts = 0; this.runner = -1; this.agreed = null; this.judged = false; this.waiting = ''; j.build(); const s = j.start, c = j.camera, e = j.entry ?? { x: c.x - Math.sin(c.yaw) * 2.6, z: c.z - Math.cos(c.yaw) * 2.6, yaw: c.yaw }; g.player.teleport(e.x, 0.02, e.z, e.yaw); g.cam.snap(e.yaw + Math.PI); g.anim.reset(); for (const k of Object.keys(this.cast) as Who[]) { const q = j.crew[k]; this.cast[k].put(q.x, 0, q.z, q.yaw); } this.mark.at(s.x, 0, s.z); this.mark.group.rotation.y = s.yaw; this.mark.group.visible = !j.work; this.mark.tint('paper', 0.7); this.g.coop.start('j' + this.joined); if (this.g.coop.on) this.g.coop.share();
    if (owns('store') && !j.work) { const open = this.h.slots.filter((q) => q.kind !== 'can' && !q.by); open.slice(0, Math.ceil(open.length / 2)).forEach((q) => this.h.fillFor(q)); }
    g.settle(); this.busy = false; this.set('prep'); for (const [w, t] of j.intro) this.say(w, t, w === 'mara' ? 'point' : '', w === 'mara' ? [s.x, 1, s.z] : null); if (owns('runner') && !j.work) this.sendTheo();
  }
  private sendTheo() { const T = this.h.tasks.findIndex((t) => t.id !== 'camera' && !t.done()); if (T < 0) return; const t = this.h.tasks[T], at = t.spot(); if (!at) return; this.runner = T; this.say('theo', `I will do this one. ${t.text}, right?`, 'wave'); this.cast.theo.go(at[0] + 0.7, at[2] + 0.7, true, () => { this.cast.theo.watch({ x: at[0], z: at[2] }); this.cast.theo.gesture('work', 5); this.h.after(5, () => { if (this.phase === 'prep' && !t.done()) { t.finish(); this.say('theo', 'Done! I think. Done!', 'cheer'); } this.cast.theo.watch(null); const q = this.job!.crew.theo; this.cast.theo.go(q.x, q.z); }); }); }

  // ------------------------------------------------------------------ takes
  private snapshot() { this.snap = this.g.props.list.map((o) => ({ kind: o.kind, p: o.pos.clone(), q: o.quat.clone() })); }
  private toTake(first: boolean) {
    const g = this.g, j = this.job!; if (first) { this.g.coop.report(); this.h.leave(); g.player.drop(0); this.snapshot(); } this.take++; g.props.clear(); for (const o of this.snap) g.props.spawn(o.kind, [o.p.x, o.p.y, o.p.z], 0, o.q); this.h.clearTimers(); this.h.slots = []; this.h.stations = []; this.h.vessels = []; for (const m of this.h.markers) m.group.visible = false; g.audio.silence(); g.player.onUse = () => false; for (const k of Object.keys(this.cast) as Who[]) { const q = j.crew[k]; this.cast[k].put(q.x, 0, q.z, q.yaw); } j.begin(this.take); this.still = 0; this.agreed = null; this.judged = false; ui.set({ take: this.take, verdict: null, clock: '' });
  }
  private again() { if (this.busy) return; this.busy = true; ui.set({ verdict: null }); const g = this.g; this.queue = []; this.lineT = 0; g.blackout(async () => { this.toTake(false); const s = this.job!.start; if (g.player.s.mode === 'seat' && !this.job!.chase) g.player.seat(false); if (!this.job!.chase) { g.player.teleport(s.x, 0.02, s.z, s.yaw); g.cam.snap(s.yaw + Math.PI); g.anim.reset(); } g.settle(); this.busy = false; this.rollSoon(); }); }
  private rollSoon() { this.set('slate'); const j = this.job!, th = this.cast.theo; const s = j.start; th.watch({ x: s.x, z: s.z }); th.gesture('hail', 2.6); this.say('theo', `${j.c.title.toLowerCase().replace(/^./, (c) => c.toUpperCase())}, take ${this.take}.`, 'hail', null, true); }
  private action() { const j = this.job!; this.set('take'); this.cast.theo.watch(null); this.banner('ACTION', true); this.g.audio.clap(); this.rushes.begin([...this.h.movers]); j.go(); }
  private wrapTake() {
    const j = this.job!, g = this.g; this.set('cut'); this.cutAt = 1.5; this.banner(j.work ? 'DONE' : 'CUT'); g.audio.loop('engine', 0); g.audio.loop('chase', 0); g.audio.loop('skid', 0); g.audio.sting(j.ok ? 'good' : 'bad'); const L: V = j.closing ? [j.closing[0], j.closing[1], j.ok ? 'clap' : 'facepalm'] : j.ok ? (this.take > 3 ? LATE[this.take % 2] : YES[(this.take + career.get().history.length) % 3]) : pick(CUT, this.take - 1); this.say(L[0], L[1], L[2], null, true); if (!j.ok && this.take % 3 === 0) this.say('theo', 'I thought it was good!', 'shrug'); if (j.ok) { this.cast.theo.gesture('cheer', 3); this.cast.dov.gesture('clap', 3); }
  }
  /** Keep the take, whatever it was. */
  print() {
    if (this.phase !== 'cut' || this.busy || !this.agreed) return; this.tell('print'); this.busy = true; this.rushes.stop(); ui.set({ verdict: null }); const g = this.g; this.queue = []; this.lineT = 0; g.blackout(async () => { this.g.player.dock = null; if (this.rushes.length < 1.5 || !this.job!.frame) { this.busy = false; this.pay(); return; } this.set('rushes'); this.job!.hideRig(true); this.play = this.job!.clip()[0]; this.rushes.open(); this.slow = 1; const f = this.job!.frame; this.viewYaw = f.yaw; this.viewPitch = f.pitch; ui.set({ line: null }); this.mark.group.visible = false; this.busy = false; });
  }
  private tell(v: string) { if (this.g.coop.here.length) this.g.coop.cells.set('next:' + this.take, v); }
  retake() { if (this.phase === 'cut' && ui.get().verdict && !this.job!.work && !this.busy) { this.tell('again'); this.rushes.stop(); this.again(); } }
  private skip() { if (this.phase !== 'rushes' || this.busy) return; this.busy = true; this.g.blackout(async () => { this.rushes.close(); this.job!.hideRig(false); this.busy = false; this.pay(); }); }
  private pay() { const j = this.job!, r = bank(j.c.id, j.difficulty, this.agreed ?? j.outcome(this.take), this.g.coop.here.length); if (this.g.coop.on) this.g.coop.flow.set('over', Math.max(this.g.coop.over, this.joined)); this.set('slip'); ui.set({ slip: { ...r.slip, title: j.c.title, record: r.record, levelUp: r.levelUp, takes: this.take } }); this.g.audio.sting(r.slip.total > 0 ? 'good' : 'bad'); this.g.grab(false); }
  /** Leave the pay slip and go home. */
  done() { if (this.phase !== 'slip' || this.busy) return; this.busy = true; const up = ui.get().slip?.levelUp ?? -1; this.g.grab(true); this.g.blackout(async () => { this.abandon(); this.office(); this.busy = false; if (up > 0) { this.toast(LEVELS[up].name, LEVELS[up].opens); this.say('mara', pick(['You have been promoted. Nobody asked me.', 'Specialist. That means you fall down on purpose.', 'Elite. Theo cried. Do not mention it.', 'Legend. I still have notes.'], up - 1), 'clap'); } }); }
  walkOff() { if (this.busy || !this.job) return; if (this.g.coop.on && !this.g.coop.here.length) this.g.coop.flow.set('over', Math.max(this.g.coop.over, this.joined)); this.busy = true; this.g.blackout(async () => { this.abandon(); this.office(); this.busy = false; this.say('mara', 'You left. In the middle. I respect it, but no money.', 'cross'); }); }
  key(code: string) {
    if (ui.get().screen !== 'play') return; const u = ui.get(); if (this.g.coop.friends.size) { const g = ({ Digit1: 'wave', Digit2: 'clap', Digit3: 'shrug', Digit4: 'facepalm' } as Record<string, Gesture>)[code]; if (g) this.g.coop.gesture(g); } if (code === 'Tab' && this.phase === 'office') { this.phone(!u.phone); return; } if (u.offer && !u.phone) { if (code === 'KeyY') this.accept(); else if (code === 'KeyN') this.decline(); else if (code === 'KeyB') this.later(); return; }
    if (this.phase === 'cut' && u.verdict) { if (code === 'KeyY') this.print(); else if (code === 'KeyN') this.retake(); }
  }
  private handset: THREE.Object3D | null = null;
  /** The performer really is holding it. */
  private hold_() { const s = this.g.player.s, on = ui.get().phone, o = (this.handset ??= (() => { const m = this.g.studio.make('phone'); m.scale.setScalar(0.72); this.g.view.scene.add(m); return m; })()); o.visible = on; if (!on) return; const f = [Math.sin(s.yaw), Math.cos(s.yaw)], r = [-f[1], f[0]]; const x = s.x + f[0] * 0.33 + r[0] * 0.05, y = s.y + 1.3, z = s.z + f[1] * 0.33 + r[1] * 0.05; o.position.set(x, y, z); o.rotation.set(0.95, s.yaw + Math.PI, 0, 'YXZ'); s.handR = [x + r[0] * 0.03, y - 0.05, z + r[1] * 0.03]; s.handL = [x - r[0] * 0.03, y - 0.06, z - r[1] * 0.03]; }
  phone(on: boolean) { if (this.phase !== 'office') return; if (!on) { this.g.player.s.handL = this.g.player.s.handR = null; if (this.handset) this.handset.visible = false; } ui.set({ phone: on }); this.g.audio.ui(on ? 'select' : 'back'); this.g.grab(!on); }

  // ------------------------------------------------------------------ simulation hooks
  before(c: Command): Command {
    if (!this.ready) return c; const g = this.g, p = g.player, j = this.job; if (this.phase === 'rushes') { if (c.interact || c.jump) this.skip(); return c; } if (this.phase === 'travel' || this.phase === 'slip' || ui.get().phone) { if (ui.get().phone && p.s.mode === 'ground') this.hold_(); return still(c); }
    if (this.phase === 'slate' || (this.phase === 'cut' && this.t > 0.6)) { const s = j!.start; if (this.phase === 'slate' && Math.hypot(c.x, c.z) > 0.3 && this.t > 0.8 && this.falseStarts < 2 && !j!.chase) { this.falseStarts++; this.say('mara', this.falseStarts === 1 ? 'I have not said it yet. I say it, then you go.' : 'The word is ACTION. You will know it. It is loud.', 'facepalm', null, true); this.t = -1.2; } c = still(c); if (this.phase === 'slate' && !j!.chase) p.dock = s; }
    if (this.phase === 'take') { p.dock = this.h.at ? p.dock : null; this.last = c; c = j!.drive(c); }
    if (this.g.coop.here.length && this.phase !== 'slate') { c = { ...c }; this.g.coop.aside(c); } return this.h.before(c, this.phase === 'prep' || (this.phase === 'take' && !j!.work) || this.phase === 'places');
  }
  after() {
    if (!this.ready || this.phase === 'rushes') return; const dt = 1 / 60, p = this.g.player.s, j = this.job; this.t += dt; for (const a of Object.values(this.cast)) a.tick(dt, p); this.h.update(dt); j?.after(dt);
    if (this.phase === 'office') this.idling(dt); else if (this.phase === 'prep') this.preparing(); else if (this.phase === 'places') this.placing(dt);
    else if (this.phase === 'slate') { if (this.t > 2.5 && this.t - dt <= 2.5) this.say('mara', 'And...', '', null, true); if (this.t > 3.3) this.action(); }
    else if (this.phase === 'take') { j!.t += dt; j!.run(dt, { ...idle, ...this.last }); if (this.phase === 'take' && j!.over) this.wrapTake(); }
    else if (this.phase === 'cut' && !this.busy && this.t > this.cutAt) this.judging();
    if (this.rushes.recording) this.rushes.sample([p, ...Object.values(this.cast).map((a) => a.s)]);
  }
  /** One verdict for everybody on set, whoever's take it was. */
  private judging() {
    const j = this.job!, c = this.g.coop; if (!this.judged) { this.judged = true; if (this.rushes.recording) this.rushes.stop(); if (c.on) c.post(this.take, j.outcome(this.take), j.why); }
    if (!this.agreed) { const own = { ...j.outcome(this.take), why: j.why }, r = c.on ? c.verdict(this.take, j.work, own) : own; this.waiting = r ? '' : 'Waiting for the others'; if (!r) return; this.agreed = r; const who = 'whose' in r ? c.who(r.whose as string) : ''; ui.set({ verdict: { ok: r.ok, title: j.work ? (r.ok ? 'Job done' : 'Job over') : r.ok ? 'Good take' : 'No good', final: j.work, note: !j.work && !r.ok ? own.why : who && !j.work ? `${who} got it. ${r.why}` : r.why, score: Math.round((r.ok ? 40 : 0) + (j.c.goals.filter((q) => r.goals[q.id]).length / j.c.goals.length) * 60 * clamp(r.performance * 0.5 + 0.5)) } }); }
    const n = c.here.length && !this.busy ? c.cells.str('next:' + this.take) : ''; if (n === 'print') this.print(); else if (n === 'again') this.retake();
  }
  last: Partial<Command> = {};
  private idling(dt: number) {
    this.company(); if (this.busy) return;
    const u = ui.get(); if (!u.offer && !u.phone && !this.busy && (this.offerIn -= dt) <= 0) { const id = nextOffer(this.declined); let d: Difficulty = 0; if (career.get().best[id]) for (const k of [1, 2] as Difficulty[]) if (DIFFICULTY[k].level <= level() && (career.get().best[id]!.score ?? 0) >= 60) d = k; ui.set({ offer: { n: ++this.offerN, id, difficulty: d } }); this.g.audio.sting('message'); this.offerIn = 1e9; }
    if ((this.idle -= dt) <= 0) { this.idle = 34; const L = IDLE_LINES[this.idleN++ % IDLE_LINES.length]; this.say(L[0], L[1], L[2], [8, 5, -8]); }
    const s = this.g.player.s; for (const a of Object.values(this.cast)) a.watch(Math.hypot(a.s.x - s.x, a.s.z - s.z) < 3.2 ? s : null);
  }
  /** The job is tested the moment it is finished: no reset, no second go. */
  private test() { const g = this.g; this.h.leave(); this.h.hands.leave(true); g.player.drop(0); this.take = 1; this.h.clearTimers(); this.agreed = null; this.judged = false; this.waiting = ''; this.queue = []; this.lineT = 0; const j = this.job!, was = j.goals; j.begin(1); j.goals = was; ui.set({ take: 1, verdict: null, clock: '' }); this.set('take'); j.go(); }
  private preparing() { const T = this.h.tasks; if (this.job!.work) { if ((this.job as unknown as { sent: boolean }).sent) this.test(); return; } if (T.every((t) => t.done() || t.optional) && !this.h.at) { this.set('places'); this.toTake(true); this.g.settle(); this.t = this.still = 0; this.say('mara', this.job!.chase ? 'Get in the car. Places, everyone.' : 'Good. Places, everyone. Yours is the T on the floor.', 'point', [this.job!.start.x, 0.5, this.job!.start.z]); this.mark.group.visible = true; } }
  private placing(dt: number) { const p = this.g.player.s, s = this.job!.start; const d = Math.hypot(p.x - s.x, p.z - s.z); this.mark.tint(d < 0.55 ? 'good' : 'accent', 0.7 + Math.sin(this.t * 5) * 0.25); if (this.job!.chase ? p.mode === 'seat' : d < 0.5 && p.speed < 0.4 && !p.carrying) this.still += dt; else this.still = 0; this.waiting = ''; if (this.still > 0.35) { if (this.g.coop.here.length && !this.g.coop.ready('go' + this.take)) { this.waiting = this.names(this.g.coop.waiting('go' + this.take)); return; } this.mark.tint('paper', 0.35); this.rollSoon(); } }

  // ------------------------------------------------------------------ display
  /** Poses the cast and effects. Returns true when it has drawn the performer itself (playback). */
  frame(dt: number, k: number, crew: { anim: Animator; root: THREE.Object3D }) {
    if (!this.ready) return false; if (!ui.get().card) this.talk(dt); const amb = (x: number, z: number) => clamp(this.g.studioNow.ambient(x, z), 0.55, 1.5); let done = false;
    if (this.phase === 'rushes') { this.play += dt * this.slow; const [, end] = this.job!.clip(); const S = this.rushes.seek(this.play); if (S) { this.shown = S; crew.anim.update(S[0], dt); crew.root.position.set(S[0].x, S[0].y, S[0].z); crew.root.rotation.y = S[0].yaw; crew.root.visible = S[0].mode !== 'seat'; Object.values(this.cast).forEach((a, i) => a.draw(dt, amb(a.s.x, a.s.z), S[i + 1])); done = true; } this.g.coop.draw(dt, amb, true); if (this.play > Math.min(end, this.rushes.length) && !this.busy) this.skip(); }
    else { for (const a of Object.values(this.cast)) a.draw(dt, amb(a.s.x, a.s.z)); this.g.coop.draw(dt, amb, false); this.job?.render(k, dt); this.h.hands.frame(k); }
    if (this.slate.visible) this.clap.rotation.z = this.phase === 'slate' && this.t < 1.7 ? 0.45 : 0; this.fx.update(dt); this.hud(); return done;
  }
  private shown: PlayerState[] | null = null;
  /** Takes the camera when a production or playback needs it. */
  camera(cam: THREE.PerspectiveCamera, dt: number) {
    if (!this.ready) return false; if (this.phase === 'rushes' && this.shown) { this.operate(cam, dt); return true; } const st = this.h.at; if (st?.camera && this.g.player.docked) { st.camera(cam, dt); return true; } if (this.job?.chase && this.g.player.s.mode === 'seat') { this.job.chase(cam, dt); return true; } if (this.job?.direct && (this.phase === 'slate' || this.phase === 'take' || this.phase === 'cut')) { this.job.direct(cam, dt); return true; } return false;
  }
  /** Someone competent is on the camera now, but they can only work with the frame they were given. */
  private operate(cam: THREE.PerspectiveCamera, dt: number) { const f: Frame = this.job!.frame!, q = this.job!.subject(this.shown![0]); const slack = this.job!.chase ? 2.7 : this.job!.slack; const y = Math.atan2(q[0] - f.x, q[2] - f.z), d = Math.hypot(q[0] - f.x, q[2] - f.z), pt = Math.atan2(q[1] - f.y, d); const wy = f.yaw + clamp(wrap(y - f.yaw), -slack, slack), wp = f.pitch + clamp(pt - f.pitch, -0.12, 0.12); this.viewYaw += wrap(wy - this.viewYaw) * damp(3, dt); this.viewPitch += (wp - this.viewPitch) * damp(3, dt); cam.position.set(f.x, f.y, f.z); cam.rotation.set(this.viewPitch, this.viewYaw + Math.PI, 0, 'YXZ'); cam.fov = this.job!.chase ? clamp(2 * Math.atan(5 / Math.max(6, d)) * 57.3, 12, 48) : f.fov; cam.updateProjectionMatrix(); }
  /** One small arrow to the next job, for the interface to draw. */
  target(): THREE.Vector3 | null { if (this.phase === 'places') { const s = this.job!.start; return this.pointer.set(s.x, 1.3, s.z); } if (this.phase !== 'prep' || this.h.at) return null; const t = this.h.tasks.find((q, i) => !q.done() && !q.optional && i !== this.runner) ?? this.h.tasks.find((q) => !q.done() && !q.optional), s = t?.spot(); this.pointed = !!s; void this.pointed; return s ? this.pointer.set(s[0], s[1], s[2]) : null; }
  private hud() {
    const u = ui.get(), j = this.job, out: Prompt[] = []; if (u.screen !== 'play') return; const L = this.h.hintsNow;
    if (this.phase === 'office') { if (!u.offer && !u.phone) out.push(...(L.length ? (L as Prompt[]) : this.g.common()), { key: 'phone', text: 'Phone' }); } else if (this.phase === 'rushes') out.push({ key: 'interact', text: 'Skip' }); else if (this.h.at) out.push(...(j?.finder ? [{ key: 'aim', text: 'Aim' }, { key: 'slide', text: 'Slide' }, { key: 'zoom', text: 'Zoom' }, { key: 'leave', text: 'Lock it' }] as Prompt[] : (L as Prompt[]))); else if (this.phase === 'prep' || this.phase === 'take' || this.phase === 'places') out.push(...(L.length ? (L as Prompt[]) : this.phase === 'take' && j!.hud.length ? j!.hud : this.g.common()));
    const m = this.h.meterNow ?? (this.phase === 'take' ? j!.meter : null); const meter = m && { ...m, v: Math.round(m.v * 100) / 100 }; const old = u.meter; const patch: Partial<typeof u> = {};
    if (out.length !== u.prompts.length || out.some((o, i) => o.text !== u.prompts[i].text || o.key !== u.prompts[i].key)) patch.prompts = out; if ((!meter) !== (!old) || (meter && old && (meter.v !== old.v || meter.label !== old.label))) patch.meter = meter; const f = j?.finder && this.h.at ? { score: Math.round(j.finder.score * 100) / 100, hint: j.finder.hint } : null; if ((!f) !== (!u.finder) || (f && u.finder && (f.score !== u.finder.score || f.hint !== u.finder.hint))) patch.finder = f; const clock = (this.phase === 'places' || this.phase === 'cut') && this.waiting ? this.waiting : this.phase === 'take' || (this.phase === 'prep' && j!.work) ? j!.clock : ''; if (clock !== u.clock) patch.clock = clock;
    if (this.phase === 'prep') { const T = this.h.tasks.map((t) => ({ id: t.id, text: t.text, count: t.count?.() ?? '', done: t.done() })); if (T.length !== u.tasks.length || T.some((t, i) => t.done !== u.tasks[i].done || t.count !== u.tasks[i].count)) { if (T.some((t, i) => t.done && u.tasks[i] && !u.tasks[i].done)) this.g.audio.sting('coin'); patch.tasks = T; } }
    if (Object.keys(patch).length) ui.set(patch);
  }
}
const idle: Command = { x: 0, z: 0, sprint: false, walk: false, jump: false, interact: false, action: false, lookYaw: 0, lookPitch: 0, hold: false, turn: 0, lift: 0, aimX: 0, aimY: 0, spin: 0, brake: false, quarter: false, tip: false, wheel: 0, view: false };
const still = (c: Command): Command => ({ ...idle, lookYaw: c.lookYaw, lookPitch: c.lookPitch });
