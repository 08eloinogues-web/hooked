import * as THREE from 'three/webgpu';
import type { Difficulty, PlaceId, ProductionId } from '../org/catalog';
import { CONTRACTS, PLACES } from '../org/catalog';
import { org } from '../org/org';
import type { Outcome } from '../org/org';
import type { Game } from '../game/Game';
import { ui } from '../game/state';
import { KINDS, Prop } from '../physics/Props';
import { Gesture, gesturing } from '../play/Cast';
import { Cells, Value } from '../play/hands/Cells';
import type { P3 } from '../player/PlayerController';
import { Link, open, State } from './Link';
import { Body, GESTURES, Mate, MODES } from './Mate';

/** What one performer has to tell the others. `e` is the job or stretch of waiting it belongs to. */
type News = [seq: number, e: string, id: string, v: Value, n: number, by: string];
interface Friend { id: string; name: string; e: string; phase: string; heard: number; acked: number; mate: Mate; moving: Map<string, number[]>; at: number }
export interface Call { n: number; id: ProductionId; d: Difficulty; seed: number; by: string }
const FLOW = '*', ROOM = 2300, num = (v: unknown, d = 0, m = 1e6) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(-m, Math.min(m, v)) : d), text = (v: unknown, n: number) => (typeof v === 'string' ? v.slice(0, n) : ''), p3 = (v: unknown): P3 | null => (Array.isArray(v) && v.length === 3 ? [num(v[0]) / 1000, num(v[1]) / 1000, num(v[2]) / 1000] : null), mm = (v: number) => Math.round(v * 1000);
const _q = new THREE.Quaternion(), _p = new THREE.Vector3();

/**
 * Two to four people on one set. Everyone runs the whole game; this keeps the games agreeing.
 *  - What has been done (a strap, a screw, a plugged cable, a finished task) travels as cells: the newest hand wins.
 *  - Loose things belong to whoever touched them last. The owner's physics is the truth, and everyone else's follows it.
 *  - During a take each game runs its own physics, and the result everybody is paid for is agreed at the end.
 */
export class Coop {
  link: Link | null = null; code = ''; name = ''; friends = new Map<string, Friend>(); flow = new Cells(); epoch = ''; private seq = 1; private out: News[] = []; private pending = new Map<string, News[]>(); private t = 0; private age = 0; private streamT = 0; private live = new Set<string>(); private mine = new Set<string>(); private known = new Map<string, string>(); private stray = new Map<string, number>(); private gest = 0; private gestT = 0; private moving: [string, number[]][] = []; private set = new Map<string, number>(); private base_ = new Map<string, number[]>(); private lean = 0; private loose = false;
  constructor(private g: Game) {}
  get on() { return !!this.link; }
  get me() { return this.link?.me ?? 'a'; }
  /** The others who are where I am, doing what I am doing. */
  get here() { return [...this.friends.values()].filter((f) => f.e === this.epoch); }
  get cells() { return this.g.shoot!.h.hands.cells; }
  /** One person's word settles what physics cannot: whoever took the job, or failing that the first by name. */
  get lead() { const ids = [this.me, ...this.here.map((f) => f.id)].sort(), by = this.call?.by; return by && ids.includes(by) ? by : ids[0]; }
  /** De quién es la organización que se comparte. Quien la abrió, mientras siga aquí. */
  get host() { const h = this.flow.str('host'); return h === this.me || this.friends.has(h) ? h : [this.me, ...this.friends.keys()].sort()[0]; }
  who(id: string) { return this.friends.get(id)?.name ?? ''; }

  // ------------------------------------------------------------------ coming and going
  async join(code: string, name: string) { this.leave(); ui.set({ crew: { ...ui.get().crew, status: 'joining', code } }); const l = await open(code); this.link = l; this.code = code; this.name = name; this.flow = new Cells(); this.flow.me = l.me; if (this.g.shoot?.h) this.cells.me = l.me; this.show(); return l.reach; }
  leave() { if (!this.link) return; this.link.leave(); this.link = null; for (const f of this.friends.values()) f.mate.gone(); this.friends.clear(); this.out = []; this.pending.clear(); this.epoch = ''; this.flow = new Cells(); this.live.clear(); this.mine.clear(); this.known.clear(); for (const o of this.g.props.list) o.body.setGravityScale(1, true); this.show(); }
  private show() { ui.set({ crew: { status: this.link ? 'on' : 'off', code: this.code, reach: this.link?.reach ?? '', mates: [...this.friends.values()].map((f) => ({ id: f.id, name: f.name })) } }); }

  // ------------------------------------------------------------------ the job everyone is on
  get call(): Call | null { try { const c = JSON.parse(this.flow.str('call') || 'null') as Call | null; return c && Number.isInteger(c.n) && Number.isInteger(c.seed) && [0, 1, 2].includes(c.d) && CONTRACTS.some((q) => q.id === c.id) ? c : null; } catch { return null; } }
  /** Take a job on everybody's behalf. */
  book(id: ProductionId, d: Difficulty) { const c: Call = { n: (this.call?.n ?? 0) + 1, id, d, seed: (Math.random() * 1e6) | 0, by: this.me }; this.flow.set('call', JSON.stringify(c)); return c; }
  get over() { return this.flow.num('over'); }
  get base(): PlaceId | null { const b = this.flow.str('base'); return b in PLACES ? (b as PlaceId) : null; }
  /** Everything on set has just been put down: from here on, news is about this. */
  start(epoch: string) {
    if (!this.link) return; this.gather(); this.epoch = epoch; this.age = 0; this.live.clear(); this.mine.clear(); this.known.clear(); this.stray.clear(); this.set.clear(); this.base_.clear(); this.lean = 0; this.moving = []; this.cells.me = this.me; const n: Record<string, number> = {}, names = this.g.shoot!.h.hands.names;
    for (const o of this.g.props.list) { if (!o.net) { o.net = `${o.kind}.${(n[o.kind] = (n[o.kind] ?? 0) + 1)}`; names.set(o.net, o); } this.known.set(o.net, o.kind); }
    const w = this.pending.get(epoch); this.pending.clear(); if (w) for (const q of w) this.cells.hear(q[2], q[3], q[4], q[5]);
  }
  /** Hands tasks and marked places to everybody. */
  share() { const h = this.g.shoot!.h; h.tasks.forEach((t, i) => this.cells.on('task:' + i, (v, r) => { if (v && r && !t.done()) t.finish(); })); h.slots.forEach((s, i) => this.cells.on('slot:' + i, (v, r) => { if (!r) return; if (!v) { if (s.by) { s.by.body.setBodyType(0, true); s.by = null; } return; } if (s.by) return; const o = this.named(String(v)); h.fillFor(s, o ?? undefined); })); }
  private named(n: string) { return this.g.shoot!.h.hands.names.get(n) ?? null; }

  // ------------------------------------------------------------------ takes
  post(take: number, o: Outcome, why: string) { this.cells.set('res:' + take + ':' + this.me, JSON.stringify({ ok: o.ok, goals: o.goals, performance: o.performance, framing: o.framing, time: o.time, damage: o.damage, accidents: o.accidents, why })); }
  /** The one result everybody is paid for, once everybody has one. */
  verdict(take: number, work: boolean, own: Outcome & { why: string }): (Outcome & { why: string; whose: string }) | null {
    if (this.here.some((f) => !this.cells.get('res:' + take + ':' + f.id) && ['prep', 'places', 'slate', 'take', 'cut'].includes(f.phase))) return null;
    const all = [{ ...own, whose: this.me }]; for (const f of this.here) { try { const r = JSON.parse(this.cells.str('res:' + take + ':' + f.id)) as Record<string, unknown>; const goals: Record<string, boolean> = {}; for (const k in r.goals as object) if (k.length < 30) goals[k] = (r.goals as Record<string, unknown>)[k] === true; all.push({ ok: r.ok === true, goals, performance: num(r.performance, 0, 1), framing: num(r.framing, 0, 1), time: Math.max(0.1, num(r.time, 60, 3600)), damage: Math.max(0, num(r.damage)), accidents: Math.max(0, num(r.accidents)), takes: own.takes, why: text(r.why, 120), whose: f.id }); } catch { /* they left before it arrived */ } }
    if (work) return all.find((r) => r.whose === this.lead) ?? all[0]; const worth = (r: Outcome) => (r.ok ? 10 : 0) + Object.values(r.goals).filter(Boolean).length + r.performance; return all.sort((a, b) => worth(b) - worth(a) || (a.whose < b.whose ? -1 : 1))[0];
  }
  ready(what: string) { this.cells.set('ready:' + what + ':' + this.me, 1); return this.waiting(what).length === 0; }
  waiting(what: string) { return this.here.filter((f) => !this.cells.num('ready:' + what + ':' + f.id)).map((f) => f.name); }
  /** Two people cannot stand in the same place, but they can lean out of each other's way. */
  aside(c: { x: number; z: number }) { const s = this.g.player.s; if (s.mode !== 'ground' || this.g.shoot!.h.at || this.g.shoot!.h.hands.busy) return; for (const f of this.here) { if (!f.mate.visible) continue; const x = s.x - f.mate.s.x, z = s.z - f.mate.s.z, d = Math.hypot(x, z); if (d < 0.5) { const k = (0.7 * (1 - d / 0.5)) / Math.max(d, 0.05); c.x += x * k; c.z += z * k; } } }
  gesture(g: Gesture) { this.gest = GESTURES.indexOf(g); this.gestT = 2.2; }

  // ------------------------------------------------------------------ handing things over
  private near(eye: THREE.Vector3, dir: THREE.Vector3, cone: number) { let b: Friend | null = null, best = cone; for (const f of this.here) { if (!f.mate.visible) continue; _p.set(f.mate.s.x, f.mate.s.y + 1.15, f.mate.s.z).sub(eye); const d = _p.length(); if (d > 2) continue; const k = _p.dot(dir) / d; if (k > best) { best = k; b = f; } } return b; }
  /** Somebody within reach, being looked at. */
  taker(eye: THREE.Vector3, dir: THREE.Vector3, cone = 0.88) { const f = this.link && this.near(eye, dir, cone); return f ? { id: f.id, name: f.name } : null; }
  give(o: Prop, to: string) { if (!o.net) return; this.mine.delete(o.net); this.cells.set('own:' + o.net, to); this.stray.set(o.net, -90); }

  // ------------------------------------------------------------------ every tick
  /** Loose things, after physics. */
  tick(dt: number) {
    if (!this.link) return; this.t += dt; this.age += dt; this.gestT -= dt; for (const f of this.friends.values()) { f.mate.hear(f.e === this.epoch && this.epoch ? f.mateBody ?? null : null); f.mate.tick(dt); }
    const s = this.g.player.s; if (this.gestT > 0 && s.mode === 'ground' && !s.carrying && !this.g.shoot?.h.hands.on && s.speed < 0.4) gesturing(s, GESTURES[this.gest], 1, this.t, null); else if (this.gestT > -0.1 && this.gestT <= 0 && !this.g.shoot?.h.at) s.handL = s.handR = null;
    const ph = this.g.shoot?.phase; if (!this.g.shoot?.ready || !(ph === 'base' || ph === 'prep' || ph === 'meet') || !this.here.length) { if (this.loose) { this.loose = false; for (const o of this.g.props.list) if (o !== this.g.shoot?.h.hands.held && o.body.gravityScale() !== 1) o.body.setGravityScale(1, true); } return; } this.loose = true; this.things(dt);
  }
  private things(dt: number) {
    const sh = this.g.shoot!, H = sh.h.hands, P = this.g.player, C = this.cells, lead = this.lead, out: [string, number[], number][] = []; const seen = new Set<string>(), astray: [Prop, number[]][] = [];
    for (const o of [...this.g.props.list]) {
      if (!o.net) continue; const net = o.net; seen.add(net); if (!this.known.has(net)) this.known.set(net, o.kind);
      const held = H.held === o || P.held === o, own = C.str('own:' + net) || lead;
      if (held && own !== this.me) { if (this.mine.has(net)) { this.mine.delete(net); if (H.held === o) H.letGo(); else P.give(); sh.g.audio.cloth(1); H.pop(`${this.who(own) || 'Alguien'} lo tiene`, false); } else { this.mine.add(net); C.set('own:' + net, this.me); } continue; }
      if (held) { this.mine.add(net); this.live.add(net); out.push([net, pack(o), 1e3]); continue; }
      if (H.sockets.some((q) => q.by === o) || sh.h.slots.some((q) => q.by === o)) { this.live.delete(net); continue; }
      if (own === this.me) {
        if (!this.mine.has(net) && C.str('own:' + net) === this.me) { this.mine.add(net); this.caught(o); continue; } this.mine.add(net); const v = o.body.linvel(), sp = Math.hypot(v.x, v.y, v.z); if (o.body.gravityScale() !== 1) o.body.setGravityScale(1, true);
        if (!o.body.isSleeping() && sp > 0.03) { this.live.add(net); out.push([net, pack(o), sp]); } else { const w = this.base_.get(net); if (!w && this.age > 1.5 && !this.live.has(net)) this.base_.set(net, pack(o)); else if (this.live.has(net) || (w && apart(w, o) > 0.02)) { this.live.delete(net); const a = pack(o); this.base_.set(net, a); C.set('at:' + net, a.join()); } } continue;
      }
      this.mine.delete(net); const f = this.friends.get(own), m = f && f.e === this.epoch ? f.moving.get(net) : undefined;
      if (m) { this.set.set(net, -1); this.stray.delete(net); this.follow(o, m, dt); continue; } if (o.body.gravityScale() !== 1) { o.body.setGravityScale(1, true); }
      const rest = C.str('at:' + net), key = hash(rest); if (rest && this.set.get(net) !== key) { this.set.set(net, key); const a = rest.split(',').map(Number); if (a.length === 7 && a.every(Number.isFinite)) { this.rest(o, a); this.base_.set(net, a); } continue; }
      const w = this.base_.get(net); if (!w) { if (this.age > 1.5) this.base_.set(net, pack(o)); continue; }
      // it is moving here and nowhere else: the nearest person must have knocked it
      const v = o.body.linvel(); if (this.age > 2 && !o.body.isSleeping() && Math.hypot(v.x, v.y, v.z) > 0.35) { const n = (this.stray.get(net) ?? 0) + 1; this.stray.set(net, n); const d = (x: number, z: number) => Math.hypot(x - o.pos.x, z - o.pos.z), me = d(P.s.x, P.s.z); if (n > 4 && me < 3 && this.here.every((q) => me < d(q.mate.s.x, q.mate.s.z))) { this.stray.delete(net); this.mine.add(net); C.set('own:' + net, this.me); } } else if ((this.stray.get(net) ?? 0) >= 0) this.stray.delete(net); else this.stray.set(net, this.stray.get(net)! + 1);
      // it has settled somewhere else here: go by what its owner says
      if (apart(w, o) > 0.025) astray.push([o, w]);
    }
    // all at once, or a pile would keep pushing its own pieces back out of place
    if (!astray.length) this.lean = 0; else if (++this.lean > 40) { this.lean = 0; for (const [o, w] of astray) this.rest(o, w); }
    for (const [net, kind] of this.known) if (!seen.has(net)) { this.known.delete(net); if (kind === 'crate') C.set('gone:' + net, 1); } for (const o of [...this.g.props.list]) if (o.kind === 'crate' && o.net && C.num('gone:' + o.net)) { this.known.delete(o.net); this.g.props.shatter(o); }
    this.report();
    out.sort((a, b) => b[2] - a[2]); this.moving = out.slice(0, 22).map(([n, a]) => [n, a]);
  }
  /** What has been finished here. Also called on the way to a take, or the last thing done would stay a secret. */
  report() { if (!this.link || !this.here.length) return; const sh = this.g.shoot!, C = this.cells, P = this.g.player; sh.h.tasks.forEach((t, i) => { if (!C.num('task:' + i) && t.done()) C.set('task:' + i, 1); }); sh.h.slots.forEach((s, i) => { const n = s.by?.net ?? '', was = C.str('slot:' + i); if (n && !was) C.set('slot:' + i, n); else if (!n && was && P.held?.net === was) C.set('slot:' + i, ''); }); }
  private follow(o: Prop, m: number[], dt: number) { const b = o.body; b.setGravityScale(0, true); const x = m[0] / 1000 - o.pos.x, y = m[1] / 1000 - o.pos.y, z = m[2] / 1000 - o.pos.z; if (x * x + y * y + z * z > 1.4) { this.rest(o, m); return; } const k = 0.3 / dt; b.setLinvel({ x: x * k, y: y * k, z: z * k }, true); _q.set(m[3], m[4], m[5], m[6]).normalize(); b.setRotation(_q.slerp(o.quat, 0.65).normalize(), true); b.setAngvel({ x: 0, y: 0, z: 0 }, true); }
  private rest(o: Prop, m: number[]) { const b = o.body; b.setTranslation({ x: num(m[0]) / 1000, y: num(m[1]) / 1000, z: num(m[2]) / 1000 }, true); if (Math.abs(m[3]) + Math.abs(m[4]) + Math.abs(m[5]) + Math.abs(m[6]) > 100) b.setRotation(_q.set(m[3], m[4], m[5], m[6]).normalize(), true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true); o.moving = true; b.sleep(); }
  /** It has been put into my hands. If they are full, it lands on my feet. */
  private caught(o: Prop) { const sh = this.g.shoot!, H = sh.h.hands, P = this.g.player; o.body.setGravityScale(1, true); H.pop('¡Lo tengo!'); this.g.audio.cloth(1); if (H.on && !H.held) H.take(o, false); else if (!H.on && !P.held && KINDS[o.kind].carry && P.s.mode === 'ground') P.pickup(o); }

  // ------------------------------------------------------------------ every frame, playing or not
  private gather() { for (const [id, v, n, by] of this.flow.news()) this.push(FLOW, id, v, n, by); if (this.epoch && this.g.shoot?.h) for (const [id, v, n, by] of this.cells.news()) if (by === this.me) this.push(this.epoch, id, v, n, by); }
  private push(e: string, id: string, v: Value, n: number, by: string) { this.out = this.out.filter((q) => q[1] !== e || q[2] !== id); this.out.push([this.seq++, e, id, v, n, by]); }
  private everything() { for (const [id, v, n, by] of this.flow.all()) this.push(FLOW, id, v, n, by); if (this.epoch && this.g.shoot?.h) for (const [id, v, n, by] of this.cells.all()) this.push(this.epoch, id, v, n, by); }
  frame(dt: number) {
    const l = this.link; if (!l) return; this.read(l); if ((this.streamT -= dt) > 0) return; this.streamT = 0.05; this.gather(); const F = [...this.friends.values()], low = F.length ? Math.min(...F.map((f) => f.acked)) : this.seq; this.out = this.out.filter((q) => q[0] > low);
    const s = this.g.player.s, sh = this.g.shoot, H = sh?.h?.hands, w: News[] = []; let size = 0; for (const q of this.out) { size += JSON.stringify(q).length + 1; if (size > ROOM && w.length) break; w.push(q); }
    const h3 = (p: P3 | null) => (p ? p.map(mm) : 0), k: Record<string, number> = {}; for (const f of F) k[f.id] = f.heard; const room = Math.max(0, Math.floor((3600 - Math.min(size, ROOM)) / 62) - 6), body = [mm(s.x), mm(s.y), mm(s.z), mm(s.vx), mm(s.vz), mm(s.yaw), mm(s.speed), Math.max(0, MODES.indexOf(s.mode)), s.landCount, mm(s.landImpact), this.g.player.held ? 1 : 0, mm(s.lookYaw), mm(s.lookPitch), mm(Math.max(s.bend, H?.on ? H.drop : 0)), h3(s.handL), h3(s.handR), this.gestT > 0 ? this.gest : 0, s.softLanding ? 1 : 0];
    l.show({ v: 1, n: this.name, l: org.get().look, e: sh?.ready ? this.epoch : '', f: sh?.ready ? sh.phase : '', b: body, m: this.moving.slice(0, room), h: this.g.player.held?.net ?? '', o: w, k });
  }
  private read(l: Link) {
    const now = l.peers().filter((p) => p.state.v === 1).sort((a, b) => (a.id < b.id ? -1 : 1)).slice(0, 3); let changed = false;
    for (const f of [...this.friends.values()]) if (!now.some((p) => p.id === f.id)) { f.mate.gone(); this.friends.delete(f.id); changed = true; this.g.shoot?.left(f.name); }
    for (const p of now) {
      let f = this.friends.get(p.id); if (!f) { f = { id: p.id, name: '', e: '', phase: '', heard: 0, acked: 0, mate: this.g.double(), moving: new Map(), at: 0 }; this.friends.set(p.id, f); this.everything(); changed = true; f.name = text(p.state.n, 14).trim() || 'Alguien'; this.g.shoot?.arrived(f.name); }
      this.hear(f, p.state); const n = text(p.state.n, 14).trim() || 'Alguien'; if (n !== f.name) { f.name = n; changed = true; }
    } if (changed) this.show();
  }
  private hear(f: Friend, s: State) {
    f.e = text(s.e, 40); f.phase = text(s.f, 12); f.mate.name = f.name; f.mate.wear(text(s.l, 20) || ['look_navy', 'look_bone', 'look_red'][[...this.friends.keys()].indexOf(f.id) % 3]); f.acked = s.k && typeof s.k === 'object' ? num((s.k as State)[this.me], 0, 1e9) : 0;
    const b = s.b as unknown[]; if (Array.isArray(b) && b.length === 18) { const q = (i: number, d = 0) => num(b[i], d, 1e6) / 1000; f.mateBody = { x: q(0), y: q(1), z: q(2), vx: q(3), vz: q(4), yaw: q(5), speed: Math.max(0, q(6)), mode: num(b[7]) | 0, lands: num(b[8]), hit: q(9), carry: num(b[10]) ? 1 : 0, look: q(11), pitch: q(12), bend: Math.max(0, Math.min(1.2, q(13))), L: p3(b[14]), R: p3(b[15]), gest: num(b[16]) | 0, soft: !!b[17] }; const o = text(s.h, 40) && this.g.shoot?.h ? this.named(text(s.h, 40)) : null; if (o) f.mate.s.carryHalf = [...KINDS[o.kind].half]; }
    f.moving.clear(); if (Array.isArray(s.m)) for (const q of s.m.slice(0, 40) as unknown[]) if (Array.isArray(q) && typeof q[0] === 'string' && Array.isArray(q[1]) && q[1].length === 7 && q[1].every((v) => Number.isFinite(v))) f.moving.set(q[0], q[1] as number[]);
    if (Array.isArray(s.o)) for (const q of s.o.slice(0, 200) as News[]) { if (!Array.isArray(q) || q.length !== 6 || typeof q[0] !== 'number' || q[0] <= f.heard) continue; f.heard = q[0]; if (typeof q[1] !== 'string' || typeof q[2] !== 'string' || !['string', 'number', 'boolean'].includes(typeof q[3]) || typeof q[4] !== 'number' || typeof q[5] !== 'string' || q[5] === this.me && q[2].startsWith('res:')) continue;
      if (q[1] === FLOW) this.flow.hear(q[2], q[3], q[4], q[5]); else if (q[1] === this.epoch && this.epoch) this.cells.hear(q[2], q[3], q[4], q[5]); else { const w = this.pending.get(q[1]) ?? []; w.push(q); this.pending.set(q[1], w.slice(-900)); if (this.pending.size > 6) this.pending.delete(this.pending.keys().next().value!); } }
  }
  draw(dt: number, amb: (x: number, z: number) => number, hide: boolean) { for (const f of this.friends.values()) { if (hide) { const v = f.mate.visible; f.mate.visible = false; f.mate.draw(dt, 1); f.mate.visible = v; } else f.mate.draw(dt, amb(f.mate.s.x, f.mate.s.z), this.g.view.camera.position); } }
}
interface Friend { mateBody?: Body }
const apart = (a: number[], o: Prop) => Math.hypot(a[0] / 1000 - o.pos.x, a[1] / 1000 - o.pos.y, a[2] / 1000 - o.pos.z);
const pack = (o: Prop) => [mm(o.pos.x), mm(o.pos.y), mm(o.pos.z), mm(o.quat.x), mm(o.quat.y), mm(o.quat.z), mm(o.quat.w)];
const hash = (s: string) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; };
