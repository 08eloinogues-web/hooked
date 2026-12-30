import * as THREE from 'three/webgpu';
import { G, Physics, RAPIER, STEP, groups } from './Physics';

type V3 = [number, number, number];
interface Kind {
  shape: 'box' | 'cyl' | 'cone'; half: V3; density: number; friction: number; bounce: number; damping: number;
  /** weight class for the player: liftable by hand, or push only */
  carry?: boolean; soft?: boolean; label: string; sound: 'card' | 'wood' | 'metal' | 'rubber' | 'cloth' | 'clay';
}
export const KINDS: Record<string, Kind> = {
  carton_l: { shape: 'box', half: [0.31, 0.31, 0.31], density: 22, friction: 0.55, bounce: 0.04, damping: 0.5, carry: true, soft: true, label: 'Stunt box', sound: 'card' },
  carton_m: { shape: 'box', half: [0.3, 0.21, 0.21], density: 40, friction: 0.55, bounce: 0.04, damping: 0.5, carry: true, soft: true, label: 'Prop box', sound: 'card' },
  carton_s: { shape: 'box', half: [0.21, 0.15, 0.16], density: 50, friction: 0.55, bounce: 0.05, damping: 0.5, carry: true, soft: true, label: 'Small box', sound: 'card' },
  crate: { shape: 'box', half: [0.43, 0.43, 0.43], density: 48, friction: 0.6, bounce: 0.05, damping: 0.2, carry: true, label: 'Breakaway crate', sound: 'wood' },
  drum: { shape: 'cyl', half: [0.29, 0.44, 0.29], density: 110, friction: 0.45, bounce: 0.12, damping: 0.15, label: 'Drum', sound: 'metal' },
  cone: { shape: 'cone', half: [0.2, 0.36, 0.2], density: 70, friction: 0.7, bounce: 0.15, damping: 0.4, carry: true, label: 'Cone', sound: 'rubber' },
  tyre: { shape: 'cyl', half: [0.33, 0.11, 0.33], density: 120, friction: 0.9, bounce: 0.35, damping: 0.3, carry: true, label: 'Tyre', sound: 'rubber' },
  mat: { shape: 'box', half: [1.2, 0.17, 0.7], density: 30, friction: 0.9, bounce: 0, damping: 0.8, soft: true, label: 'Crash mat', sound: 'cloth' },
  barricade: { shape: 'box', half: [0.85, 0.5, 0.26], density: 42, friction: 0.6, bounce: 0.08, damping: 0.2, label: 'Barricade', sound: 'metal' },
  case: { shape: 'box', half: [0.4, 0.42, 0.275], density: 120, friction: 0.18, bounce: 0.05, damping: 0.25, label: 'Flight case', sound: 'metal' },
  can: { shape: 'cyl', half: [0.14, 0.15, 0.14], density: 250, friction: 0.7, bounce: 0.05, damping: 0.6, carry: true, label: 'Watering can', sound: 'metal' },
  pot: { shape: 'cyl', half: [0.16, 0.15, 0.16], density: 260, friction: 0.7, bounce: 0.02, damping: 0.6, carry: true, label: 'Plant', sound: 'clay' },
  plug: { shape: 'box', half: [0.05, 0.05, 0.11], density: 900, friction: 0.8, bounce: 0.05, damping: 1, carry: true, label: 'Power cable', sound: 'rubber' },
  sandbag: { shape: 'box', half: [0.2, 0.08, 0.2], density: 470, friction: 1, bounce: 0, damping: 1, carry: true, label: 'Sandbag', sound: 'cloth' },
  jerry: { shape: 'box', half: [0.085, 0.24, 0.17], density: 430, friction: 0.7, bounce: 0.05, damping: 0.5, carry: true, label: 'Fuel can', sound: 'metal' },
  dummy: { shape: 'cyl', half: [0.2, 0.85, 0.2], density: 70, friction: 0.7, bounce: 0.05, damping: 0.5, carry: true, label: 'Derek', sound: 'cloth' },
  flat: { shape: 'box', half: [0.9, 1.35, 0.04], density: 60, friction: 0.7, bounce: 0.02, damping: 0.3, label: 'Scenery', sound: 'wood' },
  beam: { shape: 'box', half: [1.2, 0.085, 0.085], density: 110, friction: 0.7, bounce: 0.1, damping: 0.3, label: 'Foam beam', sound: 'wood' },
  par: { shape: 'box', half: [0.17, 0.2, 0.2], density: 220, friction: 0.6, bounce: 0.1, damping: 0.4, label: 'Lamp', sound: 'metal' },
  bumper: { shape: 'box', half: [0.075, 0.075, 0.8], density: 300, friction: 0.5, bounce: 0.15, damping: 0.3, label: 'Bumper', sound: 'metal' },
  shard: { shape: 'box', half: [0.055, 0.012, 0.05], density: 900, friction: 0.7, bounce: 0.1, damping: 0.5, label: '', sound: 'clay' },
  slat_a: { shape: 'box', half: [0.39, 0.01, 0.075], density: 480, friction: 0.6, bounce: 0.15, damping: 0.3, label: '', sound: 'wood' },
  slat_b: { shape: 'box', half: [0.2, 0.01, 0.075], density: 480, friction: 0.6, bounce: 0.15, damping: 0.3, label: '', sound: 'wood' },
  slat_c: { shape: 'box', half: [0.042, 0.011, 0.4], density: 480, friction: 0.6, bounce: 0.15, damping: 0.3, label: '', sound: 'wood' },
};
const CAP: Record<string, number> = { shard: 90, pot: 14, can: 2, plug: 2, sandbag: 6, dummy: 2, beam: 12, flat: 8, par: 6, carton_l: 90, carton_m: 40, carton_s: 24, crate: 8, drum: 12, cone: 44, tyre: 24, mat: 4, barricade: 4, case: 4, slat_a: 90, slat_b: 90, slat_c: 60 };

export interface Prop { id: number; kind: string; body: RAPIER.RigidBody; slot: number; prev: THREE.Vector3; prevQ: THREE.Quaternion; pos: THREE.Vector3; quat: THREE.Quaternion; home: { p: V3; ry: number }; alive: boolean; born: number; lastHit: number; moving: boolean }
export interface Impact { kind: string; sound: Kind['sound']; energy: number; x: number; y: number; z: number }

const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

/** Loose objects: Rapier bodies plus instanced meshes. Sleeping bodies cost nothing. */
export class Props {
  list: Prop[] = [];
  byCollider = new Map<number, Prop>();
  onImpact: (i: Impact) => void = () => {};
  group = new THREE.Group();
  /** Every pose that reaches the screen passes through here, so a take can be recorded and shown again. */
  onWrite: ((kind: string, slot: number, p: THREE.Vector3 | null, q: THREE.Quaternion | null) => void) | null = null;
  private meshes: Record<string, THREE.InstancedMesh[]> = {};
  private used: Record<string, number> = {};
  private free: Record<string, number[]> = {};
  private nextId = 1;
  private clock = 0;
  private broken: Prop[] = [];

  constructor(private ph: Physics, parts: Record<string, { geo: THREE.BufferGeometry; mat: THREE.Material }[]>) {
    for (const k in parts) {
      this.meshes[k] = parts[k].map(({ geo, mat }) => {
        const m = new THREE.InstancedMesh(geo, mat, CAP[k] ?? 8); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = !mat.transparent; m.receiveShadow = true;
        for (let i = 0; i < m.count; i++) m.setMatrixAt(i, ZERO); this.group.add(m); return m;
      });
      this.used[k] = 0; this.free[k] = [];
    }
  }

  spawn(kind: string, p: V3, ry = 0, q?: THREE.Quaternion): Prop | null {
    const k = KINDS[kind]; const slot = this.free[kind].pop() ?? this.used[kind]++; if (slot >= (CAP[kind] ?? 8)) { this.used[kind]--; return null; }
    const rot = q ?? _q.setFromAxisAngle(_p.set(0, 1, 0), ry).clone(); const debris = kind.startsWith('slat') || kind === 'shard';
    const body = this.ph.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(...p).setRotation(rot).setLinearDamping(k.damping * 0.4).setAngularDamping(k.damping).setCcdEnabled(!debris && kind !== 'mat').setSleeping(!debris));
    const [x, y, z] = k.half; const r = 0.012;
    const d = k.shape === 'box' ? (debris ? RAPIER.ColliderDesc.cuboid(x, y, z) : RAPIER.ColliderDesc.roundCuboid(x - r, y - r, z - r, r)) : k.shape === 'cyl' ? RAPIER.ColliderDesc.cylinder(y, x) : RAPIER.ColliderDesc.cylinder(0.02, x).setTranslation(0, -y + 0.02, 0);
    const mem = debris ? G.DEBRIS : k.soft ? G.SOFT : G.PROP, filt = debris ? G.WORLD | G.PROP | G.SOFT : 0xffff;
    const make = (c: RAPIER.ColliderDesc) => this.ph.world.createCollider(c.setDensity(k.density).setFriction(k.friction).setRestitution(k.bounce).setCollisionGroups(groups(mem, filt)).setActiveEvents(debris ? 0 : RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(60), body);
    const cols = [make(d)]; if (k.shape === 'cone') cols.push(make(RAPIER.ColliderDesc.cone(y - 0.02, 0.16).setTranslation(0, 0.02, 0)));
    const o: Prop = { id: this.nextId++, kind, body, slot, prev: new THREE.Vector3(...p), prevQ: rot.clone(), pos: new THREE.Vector3(...p), quat: rot.clone(), home: { p, ry }, alive: true, born: this.clock, lastHit: -1, moving: false };
    for (const c of cols) this.byCollider.set(c.handle, o);
    this.list.push(o); this.write(o, o.pos, o.quat); return o;
  }

  remove(o: Prop) {
    if (!o.alive) return; o.alive = false;
    for (let i = 0; i < o.body.numColliders(); i++) this.byCollider.delete(o.body.collider(i).handle);
    this.ph.world.removeRigidBody(o.body); this.onWrite?.(o.kind, o.slot, null, null); this.free[o.kind].push(o.slot); for (const m of this.meshes[o.kind]) { m.setMatrixAt(o.slot, ZERO); m.instanceMatrix.needsUpdate = true; } this.list.splice(this.list.indexOf(o), 1);
  }

  /** Splits a crate into its own planks, inheriting its motion. */
  shatter(o: Prop, power = 1) {
    if (!o.alive || o.kind !== 'crate') return; const v = o.body.linvel(), c = o.pos.clone(), q = o.quat.clone(); this.remove(o); const n = new THREE.Vector3(), t = new THREE.Vector3(), rq = new THREE.Quaternion(), fq = new THREE.Quaternion();
    this.onImpact({ kind: 'crate', sound: 'wood', energy: 9, x: c.x, y: c.y, z: c.z });
    for (let f = 0; f < 6; f++) {
      n.set(f === 0 ? 1 : f === 1 ? -1 : 0, f === 2 ? 1 : f === 3 ? -1 : 0, f === 4 ? 1 : f === 5 ? -1 : 0); fq.setFromUnitVectors(t.set(0, 1, 0), n);
      for (let i = 0; i < 5; i++) {
        const half = Math.random() < 0.45, kinds = half ? ['slat_b', 'slat_b'] : ['slat_a'];
        kinds.forEach((kind, j) => {
          const lp = new THREE.Vector3(half ? (j ? 0.2 : -0.2) : 0, 0.4, -0.32 + i * 0.16).applyQuaternion(fq).applyQuaternion(q).add(c); const s = this.spawn(kind, [lp.x, Math.max(lp.y, 0.02), lp.z], 0, rq.copy(q).multiply(fq).clone()); if (!s) return;
          const dir = lp.clone().sub(c).normalize(); const w = 0.8 + Math.random() * 1.8 * power;
          s.body.setLinvel({ x: v.x * 0.55 + dir.x * w, y: v.y * 0.4 + dir.y * w + 1, z: v.z * 0.55 + dir.z * w }, true); s.body.setAngvel({ x: (Math.random() - 0.5) * 9, y: (Math.random() - 0.5) * 9, z: (Math.random() - 0.5) * 9 }, true);
        });
      }
    }
  }

  /** Queue a break for the end of the current tick (bodies must not be removed mid-query). */
  breakSoon(o: Prop) { if (!this.broken.includes(o)) this.broken.push(o); }

  capture() { for (const o of this.list) if (o.moving || !o.body.isSleeping()) { o.prev.copy(o.pos); o.prevQ.copy(o.quat); } }

  /** Runs after each physics step: read back poses, turn contact forces into sound and breakage. */
  afterStep() {
    this.clock += STEP;
    this.ph.events.drainContactForceEvents((e) => {
      const f = e.totalForceMagnitude();
      for (const h of [e.collider1(), e.collider2()]) {
        const o = this.byCollider.get(h); if (!o || !o.alive) continue; const m = o.body.mass(); const g = f / (m * 13.5);
        const v = o.body.linvel(); const speed = Math.hypot(v.x, v.y, v.z);
        if (o.kind === 'crate' && g > 26 && this.clock - o.born > 0.4) this.broken.push(o);
        if (g > 5 && this.clock - o.lastHit > 0.12 && this.clock > 0.5) { o.lastHit = this.clock; this.onImpact({ kind: o.kind, sound: KINDS[o.kind].sound, energy: Math.min(g * 0.18 + speed * 0.4, 10), x: o.pos.x, y: o.pos.y, z: o.pos.z }); }
      }
    });
    for (const o of this.broken) this.shatter(o); this.broken.length = 0;
    for (const o of [...this.list]) {
      const asleep = o.body.isSleeping(); if (asleep && !o.moving) { if ((o.kind.startsWith('slat') || o.kind === 'shard') && this.clock - o.born > 45) this.remove(o); continue; }
      o.moving = !asleep; const t = o.body.translation(), r = o.body.rotation(); o.pos.set(t.x, t.y, t.z); o.quat.set(r.x, r.y, r.z, r.w); if (asleep) { o.prev.copy(o.pos); o.prevQ.copy(o.quat); this.write(o, o.pos, o.quat); }
      if (t.y < -4) { o.body.setTranslation({ x: o.home.p[0], y: o.home.p[1] + 0.5, z: o.home.p[2] }, true); o.body.setLinvel({ x: 0, y: 0, z: 0 }, true); }
    }
  }

  /** Terracotta gives up all at once. */
  smash(o: Prop) {
    if (!o.alive) return; const v = o.body.linvel(), c = o.pos.clone(); this.remove(o); this.onImpact({ kind: 'pot', sound: 'clay', energy: 9, x: c.x, y: c.y, z: c.z });
    for (let i = 0; i < 11; i++) { const a = i * 2.4, s = this.spawn('shard', [c.x + Math.cos(a) * 0.1, Math.max(c.y - 0.05 + (i % 3) * 0.06, 0.05), c.z + Math.sin(a) * 0.1], a); if (!s) return; s.body.setLinvel({ x: v.x * 0.4 + Math.cos(a) * (1 + Math.random() * 1.6), y: 1 + Math.random() * 2, z: v.z * 0.4 + Math.sin(a) * (1 + Math.random() * 1.6) }, true); s.body.setAngvel({ x: Math.random() * 14 - 7, y: Math.random() * 14 - 7, z: Math.random() * 14 - 7 }, true); }
  }
  /** Put a prop somewhere exactly, at rest. */
  place(o: Prop, x: number, y: number, z: number, yaw = 0) { _q.setFromAxisAngle(_p.set(0, 1, 0), yaw); o.body.setTranslation({ x, y, z }, true); o.body.setRotation(_q, true); o.body.setLinvel({ x: 0, y: 0, z: 0 }, true); o.body.setAngvel({ x: 0, y: 0, z: 0 }, true); o.pos.set(x, y, z); o.quat.copy(_q); o.prev.copy(o.pos); o.prevQ.copy(o.quat); o.moving = true; this.write(o, o.pos, o.quat); }
  /** Raw pose for playback; null hides the slot. */
  show(kind: string, slot: number, p: THREE.Vector3 | null, q: THREE.Quaternion | null) { const m4 = p && q ? _m.compose(p, q, ONE) : ZERO; for (const m of this.meshes[kind] ?? []) { m.setMatrixAt(slot, m4); m.instanceMatrix.needsUpdate = true; } }
  /** Poses of everything alive right now. */
  poses() { return this.list.map((o) => ({ kind: o.kind, slot: o.slot, p: o.pos.clone(), q: o.quat.clone() })); }
  refresh() { for (const o of this.list) this.write(o, o.pos, o.quat); }
  private write(o: Prop, p: THREE.Vector3, q: THREE.Quaternion) { this.onWrite?.(o.kind, o.slot, p, q); _m.compose(p, q, ONE); for (const m of this.meshes[o.kind]) { m.setMatrixAt(o.slot, _m); m.instanceMatrix.needsUpdate = true; } }
  render(alpha: number) { for (const o of this.list) if (o.moving) this.write(o, _p.lerpVectors(o.prev, o.pos, alpha), _q.slerpQuaternions(o.prevQ, o.quat, alpha)); }

  /** What this place looks like before anyone has touched it. */
  layout: () => void = () => this.dress();
  clear() { for (const o of [...this.list]) this.remove(o); }
  reset() { this.clear(); this.layout(); }

  /** Opening layout of the studio. */
  dress() {
    let n = 0; const j = (a: number) => (Math.sin(++n * 91.7) * a);
    // box rig under the jump platform
    for (let y = 0; y < 3; y++) for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) this.spawn('carton_l', [17.06 + i * 0.632 + j(0.004), 0.311 + y * 0.622, 6.93 + k * 0.632 + j(0.004)], j(0.012));
    this.spawn('mat', [15.2, 0.171, 8.2], Math.PI / 2); this.spawn('mat', [13.7, 0.171, 8.2], Math.PI / 2 + 0.04);
    // breakaway wall ahead of the ramp
    for (let y = 0; y < 4; y++) for (let i = 0; i < 5 - y; i++) this.spawn('carton_m', [-0.4 + j(0.01), 0.211 + y * 0.422, 11.1 + y * 0.315 + i * 0.63], Math.PI / 2 + j(0.03));
    for (let y = 0; y < 2; y++) for (let i = 0; i < 2 - y; i++) this.spawn('crate', [-5.6 + i * 0.95 + y * 0.45, 0.433 + y * 0.866, 7.2 + j(0.03)], j(0.08)); this.spawn('crate', [-6.4, 0.433, 8.3], 0.5); this.spawn('crate', [8.1, 0.433, 5.2], 0.25);
    for (const [x, z] of [[-9.4, 15.7], [-9.4, 15.05], [-8.8, 15.4], [6.9, 15.6], [7.5, 15.35]]) this.spawn('drum', [x, 0.441, z], j(3)); this.spawn('drum', [-9.15, 1.323, 15.4], 0.4);
    for (let i = 0; i < 6; i++) { this.spawn('cone', [-1.5 - i * 2.6, 0.37, 10.1], j(1)); this.spawn('cone', [-1.5 - i * 2.6, 0.37, 14.7], j(1)); }
    for (let s = 0; s < 3; s++) for (let y = 0; y < 4 - (s % 2); y++) this.spawn('tyre', [12.4 + s * 0.7, 0.111 + y * 0.222, 11.2 - 0.0 + j(0.03)], j(1));
    this.spawn('barricade', [-2.8, 0.5, 9.2], 0.12); this.spawn('barricade', [-2.6, 0.5, 15.9], -0.1);
    this.spawn('case', [-1.2, 0.43, 3.9], 0.35); this.spawn('case', [9.2, 0.43, 0.9], -0.2);
    for (const [x, z, r] of [[-11.2, -7.4, 0.3], [-10.6, -6.5, 1.1], [-11.9, -6.2, 0.7]]) this.spawn('carton_s', [x, 0.151, z], r); this.spawn('carton_l', [-12.1, 0.311, -7.6], 0.4); this.spawn('carton_m', [-10.4, 0.211, -8], 0.2);
  }
}
