import * as THREE from 'three/webgpu';
import type { Prop } from '../physics/Props';
import type { P3 } from '../player/PlayerController';
import { clamp, Stage, Station } from './Stage';

/** A house front that stands up, falls over, and has a window you can survive in. Base centre at (x, z), falling towards `yaw`. */
export class Facade {
  static W0 = 1.85; static W1 = 4; static HALF = 0.9; g: THREE.Group; lean = Math.PI / 2; falling = false; private w = 0; private done = false; private bits: ReturnType<Stage['solid']>[] = []; private rope: THREE.Mesh; onDown: () => void = () => {}; onHit: (what: Prop | null) => void = () => {};
  constructor(private h: Stage, public x: number, public z: number, public yaw: number, private anchor: P3 | null) { this.g = h.fixture('facade', x, 0, z, yaw); this.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6), h.studio.materials.get('dyn__canvas_rope')); h.fx.group.add(this.rope); h.movers.push(this.rope); this.set(Math.PI / 2); }
  set(a: number) { this.lean = clamp(a, 0, Math.PI / 2 - 0.018); this.g.rotation.x = this.lean; if (this.anchor) { const top = new THREE.Vector3(0, 4.9, 0.05).applyEuler(this.g.rotation).add(this.g.position), b = new THREE.Vector3(...this.anchor), d = b.clone().sub(top); this.rope.visible = !this.falling && !this.done; this.rope.position.copy(top).addScaledVector(d, 0.5); this.rope.scale.y = d.length(); this.rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); } else this.rope.visible = false; }
  up() { this.reset(); this.set(0); }
  reset() { this.falling = this.done = false; this.w = 0; this.floor(false); }
  get standing() { return this.lean < 0.02 && !this.falling; }
  get flat() { return this.lean > 1.5; }
  /** Local position of a point: d metres in front of the base, s metres to the side. */
  local(px: number, pz: number) { const dx = px - this.x, dz = pz - this.z, c = Math.cos(this.yaw), n = Math.sin(this.yaw); return { d: dx * n + dz * c, s: dx * c - dz * n }; }
  /** Would someone standing here live? */
  safe(px: number, pz: number, r = 0.27) { const { d, s } = this.local(px, pz); if (d < 0.15 || d > 5.5 || Math.abs(s) > 2.6) return true; return Math.abs(s) < Facade.HALF - r && d - r > Facade.W0 && Math.hypot(d + r, 1.78) < Facade.W1; }
  drop() { if (this.falling || this.done) return; this.falling = true; this.w = 0.22; this.h.audio.burstCreak(); }
  step(dt: number) {
    if (!this.falling) return; this.w += 2.75 * Math.sin(Math.max(0.05, this.lean)) * dt; const a = this.lean + this.w * dt; this.hits(this.lean, a); this.set(a); if (a >= Math.PI / 2 - 0.02) { this.falling = false; this.done = true; const n = Math.sin(this.yaw), c = Math.cos(this.yaw); this.h.audio.boom(); const puff = () => { for (let i = 0; i < 7; i++) this.h.fx.smoke(this.x + n * (0.6 + i * 0.75), 0.15, this.z + c * (0.6 + i * 0.75), { n: 2, size: 1.3, spread: 3.4, rise: 0.5, life: 2.2, dark: 0.34, k: 0.3 }); }; puff(); this.h.rushes.cue(puff); this.h.cam.shake(0.6); this.floor(true); this.onDown(); }
  }
  private crossed(px: number, py: number, pz: number, h: number, r: number, a0: number, a1: number): 'hit' | 'through' | '' {
    const { d, s } = this.local(px, pz); if (d < 0.1 || Math.abs(s) > 2.3 + r) return ''; const top = Math.atan2(d, py + h), foot = Math.atan2(d, Math.max(0.02, py)); if (a1 < top || a0 > foot) return ''; const y = clamp(d / Math.tan(Math.max(0.05, a1)), py, py + h), L = Math.hypot(d, y); if (L > 5) return ''; const open = Math.abs(s) < Facade.HALF - r * 0.7 && L > Facade.W0 + r * 0.5 && L < Facade.W1 - r * 0.3; return open ? 'through' : 'hit';
  }
  private struck = new Set<Prop | null>();
  private hits(a0: number, a1: number) {
    if (a0 < 0.1) this.struck.clear(); const p = this.h.p; if (!this.struck.has(null) && p.mode !== 'seat' && this.crossed(p.x, p.y, p.z, 1.76, 0.24, a0, a1) === 'hit') { this.struck.add(null); this.onHit(null); }
    for (const o of this.h.props.list) if (o.kind === 'dummy' && !this.struck.has(o) && this.crossed(o.pos.x, 0, o.pos.z, 1.7, 0.2, a0, a1) === 'hit') { this.struck.add(o); const n = Math.sin(this.yaw), c = Math.cos(this.yaw); o.body.applyImpulseAtPoint({ x: n * 46, y: -10, z: c * 46 }, { x: o.pos.x, y: 1.6, z: o.pos.z }, true); this.onHit(o); }
  }
  /** Once down it is a floor you can trip across. */
  private floor(on: boolean) { for (const b of this.bits) this.h.unsolid(b); this.bits = []; if (!on) return; const n = Math.sin(this.yaw), c = Math.cos(this.yaw); const add = (s: number, d: number, hs: number, hd: number) => this.bits.push(this.h.solid(this.x + n * d + c * s, 0.03, this.z + c * d - n * s, hs, 0.045, hd, this.yaw)); add(-1.6, 2.5, 0.7, 2.5); add(1.6, 2.5, 0.7, 2.5); add(0, 0.92, 0.9, 0.92); add(0, 4.5, 0.9, 0.5); }
}

/** The winch that raises it. */
export function winch(h: Stage, x: number, z: number, yaw: number, f: Facade): Station {
  h.fixture('winch', x, 0, z, yaw); h.solid(x, 0.5, z, 0.3, 0.5, 0.3, yaw); const n = Math.sin(yaw), c = Math.cos(yaw), hub: P3 = [x + n * 0.13, 0.95, z + c * 0.13]; const crank = h.fixture('crank', ...hub, yaw); const per = (h.has('winch') ? 2 : 1) * 0.066; let wind = 0;
  return h.wheel({ x: x + n * 0.72, z: z + c * 0.72, yaw: yaw + Math.PI, label: 'Work the winch', hub: [hub[0] + n * 0.1, hub[1], hub[2] + c * 0.1], radius: 0.26, axle: 'z', obj: crank, crank: true, text: 'Wind it up', enabled: () => !f.standing && !f.falling, gain: (t) => { wind += (Math.abs(t) - wind) * 0.2; if (f.flat) f.reset(); f.set(f.lean - Math.abs(t) * per); if (f.standing) { h.audio.clunk(1.2); return true; } return false; }, meter: () => ({ label: 'House front', v: 1 - f.lean / (Math.PI / 2), lo: 0.985, hi: 1 }) });
}

/** Things that arrive from above, with a ring where they will land. */
export class Falling {
  list: { o: Prop; t: number; hit: boolean }[] = []; hits = 0;
  constructor(private h: Stage, private onHit: (o: Prop) => void) {}
  send(kind: string, x: number, z: number, lead: number, from = 7.2) { const r = kind === 'beam' ? 0.95 : 0.55, m = this.h.mark(this.h.fx.ring(r)); const fall = Math.sqrt((2 * (from - 0.3)) / 13.5); let t = 0; const total = Math.max(lead, fall); let sent = false; m.at(x, 0, z); this.h.audio.clunk(0.5); const off = this.h.every((dt) => { t += dt; m.tint('accent', 0.35 + 0.6 * Math.min(1, t / total)); m.group.scale.setScalar(1.5 - 0.5 * Math.min(1, t / total)); if (!sent && t >= total - fall) { sent = true; const o = this.h.props.spawn(kind, [x, from, z], t * 7); if (o) { o.body.setLinearDamping(0); o.body.setLinvel({ x: 0, y: -0.2, z: 0 }, true); o.body.setAngvel({ x: 0.5, y: 0.7, z: 0.3 }, true); this.list.push({ o, t: 0, hit: false }); } } if (t >= total + 0.1) { this.h.unmark(m); off(); } }); }
  step() { const p = this.h.p; for (const q of this.list) { if (q.hit || !q.o.alive) continue; const v = q.o.body.linvel(); if (v.y < -3 && q.o.pos.y < p.y + 1.95 && q.o.pos.y > p.y + 0.2 && Math.hypot(q.o.pos.x - p.x, q.o.pos.z - p.z) < (q.o.kind === 'beam' ? 0.75 : 0.5)) { q.hit = true; this.hits++; this.h.player.knock(p.vx * 0.2, p.vz * 0.2); this.h.cam.shake(0.6); this.onHit(q.o); } } }
}

/** A plant in the air, a ring under it, and someone who ought to be there. */
export class Catch {
  live: { o: Prop; caught: boolean; dead: boolean; t: number }[] = [];
  constructor(private h: Stage, private onCatch: () => void, private onSmash: () => void) {}
  toss(from: P3, x: number, z: number, lead: number, flight = 1.35, off = () => {}) {
    const m = this.h.mark(this.h.fx.ring(0.75)); m.at(x, 0, z); let t = 0, o: Prop | null = null; const total = lead + flight; const end = this.h.every((dt) => { t += dt; const u = Math.min(1, t / total); m.tint('accent', 0.4 + u * 0.6); m.group.scale.setScalar(1.7 - 0.7 * u); if (!o && t >= lead) { off(); o = this.h.props.spawn('pot', from, 0); if (o) { o.body.setLinearDamping(0); o.body.setLinvel({ x: (x - from[0]) / flight, y: (1.2 - from[1]) / flight + 0.5 * 13.5 * flight, z: (z - from[2]) / flight }, true); o.body.setAngvel({ x: 1.6, y: 2, z: 0.8 }, true); this.live.push({ o, caught: false, dead: false, t: 0 }); this.h.audio.whistle(); } } if (t > total + 0.25) { this.h.unmark(m); end(); } });
  }
  step() {
    const pl = this.h.player, p = pl.s; for (const q of this.live) { if (q.dead) continue; if (!q.o.alive) { q.dead = true; continue; } q.t += 1 / 60; if (pl.held === q.o) { q.caught = true; continue; } const v = q.o.body.linvel(), o = q.o.pos;
      if (!q.caught && q.t > 0.4 && v.y < 0 && o.y < p.y + 1.95 && o.y > p.y + 0.35 && !pl.held && p.mode !== 'recover' && Math.hypot(o.x - p.x - Math.sin(p.yaw) * 0.25, o.z - p.z - Math.cos(p.yaw) * 0.25) < 0.82) { q.caught = true; pl.pickup(q.o); this.h.audio.impact('clay', 1.2, o); this.h.audio.sting('coin'); this.onCatch(); continue; }
      if (o.y < 0.3 && (!q.caught ? q.t > 0.5 : Math.hypot(v.x, v.z) > 3.4)) { q.dead = true; this.h.props.smash(q.o); this.h.cam.shake(0.12); this.onSmash(); } }
  }
  get saved() { return this.live.filter((q) => q.caught && !q.dead).length; }
}

/** A lamp on a stand: aim the pool of light at a mark. */
export function lamp(h: Stage, x: number, z: number, yaw: number, target: { x: number; z: number }, id: string, text: string) {
  h.fixture('hero', x, 0, z, yaw).scale.y = 1.45; const head = h.fixture('par', x, 2.05, z, yaw); h.solid(x, 1, z, 0.2, 1, 0.2); const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(0.17, 0.135, 0.09), polygonOffset: true, polygonOffsetFactor: -3 }); const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), m); h.fx.group.add(pool); h.movers.push(pool); pool.renderOrder = 4; const ring = h.mark(h.fx.ring(0.95)); ring.at(target.x, 0, target.z); ring.tint('accent', 0.6);
  let a = yaw + 0.5, b = 0.28, lit = false; const n = { x: 0, z: 0 }; const put = () => { const L = 2.05 / Math.tan(b); n.x = x + Math.sin(a) * L; n.z = z + Math.cos(a) * L; pool.position.set(n.x, 0.03, n.z); const r = 0.42 + L * 0.06; pool.scale.set(r * 1.1, 1, r * 1.5); pool.rotation.y = a; head.rotation.set(b, a, 0, 'YXZ'); }; put(); const miss = () => Math.hypot(n.x - target.x, n.z - target.z);
  h.stations.push({ x: x - Math.sin(yaw) * 0.78, z: z - Math.cos(yaw) * 0.78, yaw, label: 'Aim the lamp', enabled: () => !lit, step: (c, s) => { a += -c.aimX * 0.0013 - clamp(c.turn, -0.13, 0.13) * 0.1; b = clamp(b + c.aimY * 0.0009 - c.lift * 0.006, 0.16, 1.1); put(); const q = Math.sin(a), k = Math.cos(a); s.p.handR = [x - q * 0.16 - k * 0.2, 1.62, z - k * 0.16 + q * 0.2]; s.p.handL = [x - q * 0.16 + k * 0.2, 1.62, z - k * 0.16 - q * 0.2]; if (miss() < 0.28) { lit = true; h.audio.clunk(1); ring.group.visible = false; return true; } return false; }, hints: () => [{ key: 'aim', text: 'Move the light onto the ring' }, { key: 'leave', text: 'Let go' }], meter: () => ({ label: 'Lamp', v: clamp(1 - miss() / 5), lo: 0.94, hi: 1 }) });
  h.tasks.push({ id, text, done: () => lit, spot: () => [x, 2.3, z], finish: () => { a = Math.atan2(target.x - x, target.z - z); b = Math.atan2(2.05, Math.hypot(target.x - x, target.z - z)); put(); lit = true; ring.group.visible = false; } }); return { get lit() { return lit; } };
}
export const slots = (h: Stage, id: string, text: string, ss: Stage['slots']) => h.tasks.push({ id, text, done: () => ss.every((s) => !!s.by), count: () => `${ss.filter((s) => s.by).length}/${ss.length}`, spot: () => { const held = h.player.held?.kind === ss[0].kind; if (!held) { const o = h.props.list.filter((q) => q.kind === ss[0].kind && !h.slots.some((s) => s.by === q)).sort((a, b) => h.dist(a.pos.x, a.pos.z) - h.dist(b.pos.x, b.pos.z))[0]; if (o) return [o.pos.x, o.pos.y + 0.45, o.pos.z]; } const s = ss.find((q) => !q.by && (!q.after || q.after.by)); return s ? [s.x, s.y + 0.5, s.z] : null; }, finish: () => { for (const s of ss) h.fillFor(s); } });
