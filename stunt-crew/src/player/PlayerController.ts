import * as THREE from 'three/webgpu';
import { G, Physics, RAPIER, STEP, groups } from '../physics/Physics';
import { KINDS, Prop, Props } from '../physics/Props';

/** One tick of intent. This is what a client would send to a server. */
export interface Command { x: number; z: number; sprint: boolean; walk: boolean; jump: boolean; interact: boolean; action: boolean; lookYaw: number; lookPitch: number;
  /** hands-on input: action held, signed turn (radians this tick), push/pull -1..1, and raw aim movement */
  hold: boolean; turn: number; lift: number; aimX: number; aimY: number; spin: number; brake: boolean;
  /** first person: quarter turns, wheel notches, view toggle */
  quarter: boolean; tip: boolean; wheel: number; view: boolean; /** apuntar */ aim: boolean; /** ir agachado */ baja: boolean;
  /** modo centrado: E menos Q, A y D, y dónde está el ratón si el navegador no lo presta */ ladeo?: number; lado?: number; abs?: { x: number; y: number } | null }
export const idleCommand = (): Command => ({ x: 0, z: 0, sprint: false, walk: false, jump: false, interact: false, action: false, lookYaw: 0, lookPitch: 0, hold: false, turn: 0, lift: 0, aimX: 0, aimY: 0, spin: 0, brake: false, quarter: false, tip: false, wheel: 0, view: false, aim: false, baja: false });

export type Mode = 'ground' | 'air' | 'recover' | 'seat';
export type P3 = [number, number, number];
/** Everything the animator, camera and (later) remote clients need. Plain data, no references. */
export interface PlayerState {
  x: number; y: number; z: number; vx: number; vy: number; vz: number; yaw: number; yawRate: number; speed: number; accel: number;
  mode: Mode; modeTime: number; landImpact: number; landCount: number; jumpCount: number; carrying: number; carryHalf: [number, number, number]; pushing: number; shove: number; lookYaw: number; lookPitch: number; airTime: number; softLanding: boolean;
  /** where the hands are working, in world space; null leaves them to the body language */
  handL: P3 | null; handR: P3 | null; bend: number; /** de pie 0, sentado 1 */ sentado?: number; /** cabeza aparte de la mirada: asentir, negar, ladearla */ cab?: [number, number, number]; /** espalda vencida y vuelo de los brazos al andar */ porte?: [number, number]; /** de pie 0, agachado 1, rodilla a tierra 2 */ agacha: number;
}
const HALF = 0.59, R = 0.3, FOOT = HALF + R;
const WALK = 1.65, RUN = 4.3, SPRINT = 6.6, JUMP = 5.35;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export class PlayerController {
  s: PlayerState = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, yawRate: 0, speed: 0, accel: 0, mode: 'ground', modeTime: 0, landImpact: 0, landCount: 0, jumpCount: 0, carrying: 0, carryHalf: [0.3, 0.3, 0.3], pushing: 0, shove: 0, lookYaw: 0, lookPitch: 0, airTime: 0, softLanding: false, handL: null, handR: null, bend: 0, agacha: 0 };
  /** un gesto que pide doblar las rodillas: 1 agachado, 2 hasta el suelo */ pone = 0;
  /** what equipment changes about the player */
  mods = { carry: 3.1, throwing: 1, sprint: SPRINT, hard: 9, rise: 1 };
  /** a workstation to stand at; walking there and turning to it is automatic */
  dock: { x: number; z: number; yaw: number } | null = null; docked = false;
  /** tilt of the held object (pouring) and its extra yaw */
  tilt = 0; heldYaw = 0;
  /** first person: the body faces where the eyes do and steps sideways instead of turning */
  face: number | null = null; /** se vive desde los ojos: se anda, se corre y se salta sin dejar de mirar al frente */ pasea = false; /** apuntando se anda más despacio */ cauto = false;
  /** set to veto the usual throw or put-down for special props */
  onUse: (o: Prop, what: 'interact' | 'action') => boolean = () => false;
  prev = { x: 0, y: 0, z: 0, yaw: 0 };
  body: RAPIER.RigidBody; col: RAPIER.Collider; held: Prop | null = null; target: Prop | null = null;
  private cc: RAPIER.KinematicCharacterController;
  private vf = 0; private coyote = 0; private buffer = 0; private shoveT = 0; private softT = 0; private sphere = new RAPIER.Ball(0.45);
  private capsule = new RAPIER.Capsule(HALF + 0.05, R + 0.12);
  onEvent: (e: 'jump' | 'land' | 'pickup' | 'drop' | 'throw' | 'shove' | 'boxes', power: number) => void = () => {};

  constructor(private ph: Physics, private props: Props) {
    this.body = ph.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
    this.col = ph.world.createCollider(RAPIER.ColliderDesc.capsule(HALF, R).setFriction(0.2).setCollisionGroups(groups(G.PLAYER, 0xffff)), this.body);
    const c = this.cc = ph.world.createCharacterController(0.02);
    c.enableAutostep(0.32, 0.18, false); c.enableSnapToGround(0.35); c.setMaxSlopeClimbAngle(0.95); c.setMinSlopeSlideAngle(1.0); c.setApplyImpulsesToDynamicBodies(true); c.setCharacterMass(70); c.setUp({ x: 0, y: 1, z: 0 });
  }

  teleport(x: number, y: number, z: number, yaw: number) {
    this.drop(0); Object.assign(this.s, { x, y, z, vx: 0, vy: 0, vz: 0, yaw, speed: 0, mode: 'ground', modeTime: 0, airTime: 0 }); this.dock = null; this.docked = false; this.col.setEnabled(true); this.prev = { x, y, z, yaw }; this.body.setTranslation({ x, y: y + FOOT, z }, true); this.body.setNextKinematicTranslation({ x, y: y + FOOT, z });
  }

  /** El suelo que se pisa ha cambiado de sitio, y quien juega con él: sigue andando igual, girado `d`. */
  muda(x: number, y: number, z: number, d: number) { const s = this.s, c = Math.cos(d), q = Math.sin(d), dx = x - s.x, dy = y - s.y, dz = z - s.z, r = { x: this.prev.x - s.x, z: this.prev.z - s.z }; void dx; void dz; this.prev = { x: x + r.x * c + r.z * q, y: this.prev.y + dy, z: z - r.x * q + r.z * c, yaw: this.prev.yaw + d }; const vx = s.vx * c + s.vz * q, vz = -s.vx * q + s.vz * c; Object.assign(s, { x, y, z, vx, vz, yaw: s.yaw + d, lookYaw: s.lookYaw + d }); if (this.face !== null) this.face += d; this.body.setTranslation({ x, y: y + FOOT, z }, true); this.body.setNextKinematicTranslation({ x, y: y + FOOT, z }); }

  /** Advance one fixed tick. */
  /** hacia dónde se está queriendo ir, se pueda o no */ ansia = { x: 0, z: 0 };
  step(c: Command) {
    this.ansia.x = c.x; this.ansia.z = c.z;
    if (this.s.mode === 'seat') { Object.assign(this.prev, { x: this.s.x, y: this.s.y, z: this.s.z, yaw: this.s.yaw }); return; }
    if (this.dock) c = this.approach(c, this.dock);
    const s = this.s, dt = STEP; Object.assign(this.prev, { x: s.x, y: s.y, z: s.z, yaw: s.yaw }); s.modeTime += dt; s.lookYaw = c.lookYaw; s.lookPitch = c.lookPitch; this.shoveT = Math.max(0, this.shoveT - dt); s.shove = this.shoveT;
    const grounded = s.mode !== 'air'; const carry = !!this.held; const quiere = Math.max(this.pone, c.baja && s.mode === 'ground' && !carry && (this.face === null || this.pasea) ? 1 : 0); s.agacha += (quiere - s.agacha) * Math.min(1, dt * (this.pone > 1 ? 11 : 9)); if (s.agacha < 0.002) s.agacha = 0;
    // --- desired velocity
    let mag = Math.min(1, Math.hypot(c.x, c.z)); if (s.mode === 'recover') mag *= Math.max(0, (s.modeTime * this.mods.rise - 0.55) / 0.5);
    let top = c.walk ? WALK : c.sprint && !carry ? this.mods.sprint : RUN; if (carry) top = Math.min(top, this.mods.carry); if (s.agacha > 0.3) top = Math.min(top, 1.35); top *= mag; if (this.shoveT > 0.25) top *= 0.35;
    const want = mag > 0.02 ? Math.atan2(c.x, c.z) : s.yaw; const sp = Math.hypot(s.vx, s.vz);
    if (this.face !== null && this.pasea) {
      // de lado y hacia atrás se va más despacio, y sólo se corre de frente
      const e = wrap(this.face - s.yaw); s.yawRate += (THREE.MathUtils.clamp(e / dt, -7, 7) - s.yawRate) * 0.3; s.yaw = this.face; const al = Math.cos(wrap(want - s.yaw)); if (c.sprint && al < 0.5) top = Math.min(top, RUN * mag); top *= (al >= 0 ? 0.86 + 0.14 * al : 0.86 + 0.16 * al) * (this.cauto ? 0.62 : 1);
      const tx = Math.sin(want) * top, tz = Math.cos(want) * top, dx = tx - s.vx, dz = tz - s.vz, l = Math.hypot(dx, dz), acc = (grounded ? (mag > 0.02 ? 13 : 15) : mag > 0.02 ? 5 : 0) * dt, k = l > 1e-4 ? Math.min(1, acc / l + (grounded ? dt * 4 : 0)) : 0; s.vx += dx * k; s.vz += dz * k; const f = s.vx * Math.sin(s.yaw) + s.vz * Math.cos(s.yaw); s.accel += ((f - this.vf) / dt - s.accel) * Math.min(1, dt * 12); this.vf = f;
    } else if (this.face !== null && grounded) {
      const e = wrap(this.face - s.yaw); s.yawRate = e * 14; s.yaw = wrap(s.yaw + e * Math.min(1, dt * 14)); const tx = Math.sin(want) * top * 0.62, tz = Math.cos(want) * top * 0.62, a = Math.min(1, dt * 12); s.vx += (tx - s.vx) * a; s.vz += (tz - s.vz) * a; s.accel = 0;
    }
    // --- turning: quick at rest, wider at speed, and a hard turn bleeds speed instead of snapping
    const free = !this.pasea && (this.face === null || !grounded); const err = free && mag > 0.02 ? wrap(want - s.yaw) : 0; const rate = grounded ? THREE.MathUtils.lerp(13, 6.2, Math.min(sp / SPRINT, 1)) : 2.4; const turn = THREE.MathUtils.clamp(err * rate, -rate * 0.95, rate * 0.95);
    if (free) { s.yawRate += (turn - s.yawRate) * Math.min(1, dt * 22); s.yaw = wrap(s.yaw + s.yawRate * dt); } if (Math.abs(err) > 1.9 && sp > 2) top *= 0.25; else if (Math.abs(err) > 0.9) top *= 0.75;
    // --- acceleration along facing on the ground, limited steering in the air
    if (!free) { /* handled above */ } else if (grounded) {
      const acc = top > sp ? (sp < 1.2 ? 15 : 11.5 - sp * 0.9) : mag > 0.02 ? 12 : 14; const ns = sp + THREE.MathUtils.clamp(top - sp, -acc * dt, acc * dt); s.accel += ((ns - sp) / dt - s.accel) * Math.min(1, dt * 12);
      const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw); const k = Math.min(1, dt * 14), ux = sp > 0.05 ? s.vx / sp : fx, uz = sp > 0.05 ? s.vz / sp : fz; const dx = ux + (fx - ux) * k, dz = uz + (fz - uz) * k, dl = Math.hypot(dx, dz) || 1; s.vx = (dx / dl) * ns; s.vz = (dz / dl) * ns;
    } else if (mag > 0.02) { s.vx += (Math.sin(want) * top - s.vx) * dt * 1.6; s.vz += (Math.cos(want) * top - s.vz) * dt * 1.6; s.accel *= 0.9; }
    // --- jump with a short buffer and coyote time
    this.buffer = c.jump ? 0.13 : this.buffer - dt; this.coyote = grounded ? 0.1 : this.coyote - dt;
    if (this.buffer > 0 && this.coyote > 0 && s.mode !== 'recover') { s.vy = JUMP * (carry ? 0.75 : 1) + sp * 0.06; s.jumpCount++; this.set('air'); this.buffer = this.coyote = 0; this.onEvent('jump', sp); }
    s.vy = grounded && s.mode !== 'air' ? -2.5 : Math.max(s.vy - 13.5 * dt, -28);
    // --- cardboard gives way: falling or charging through a box rig is resisted, not blocked
    const fast = s.mode === 'air' && s.vy < -3.2; const charge = sp > 5; if (fast || charge) this.softT = 0.3; else this.softT -= dt; const through = this.softT > 0;
    if (through) {
      let hits = 0; const p = { x: s.x, y: s.y + FOOT - 0.05, z: s.z };
      for (const o of this.touching(p, this.capsule, groups(G.PLAYER, G.SOFT))) {
        if (o === this.held) continue; hits++; const t = o.body.translation(); let dx = t.x - s.x, dz = t.z - s.z; const l = Math.hypot(dx, dz) + 0.05; dx /= l; dz /= l; const m = o.body.mass(); const w = Math.min(1.1, 0.12 * Math.abs(s.vy) + 0.09 * sp);
        o.body.applyImpulse({ x: (dx * w + s.vx * 0.12) * m, y: s.vy * 0.05 * m, z: (dz * w + s.vz * 0.12) * m }, true);
      }
      if (hits) { this.softT = 0.3; s.softLanding = true; const k = Math.min(hits, 8); if (s.vy < -2) { this.onEvent('boxes', Math.abs(s.vy)); s.vy *= 1 - Math.min(0.34, k * 0.045); } s.vx *= 1 - k * 0.006; s.vz *= 1 - k * 0.006; }
    }
    // --- move
    const filter = groups(G.PLAYER, through ? G.WORLD | G.PROP : G.WORLD | G.PROP | G.SOFT); const vy0 = s.vy;
    if (grounded) this.cc.enableSnapToGround(0.35); else this.cc.disableSnapToGround();
    // climbing: aim the step along the slope just ahead of the feet, or the solver spends it all pushing into the ramp
    let climb = false, cs = 1, into = 0, ny = 1; const hs = Math.hypot(s.vx, s.vz);
    if (grounded && s.vy <= 0 && hs > 0.1) for (const k of [0.23, 0.08]) {
      const hit = this.ph.world.castRayAndGetNormal(new RAPIER.Ray({ x: s.x + (s.vx / hs) * k, y: s.y + 0.6, z: s.z + (s.vz / hs) * k }, { x: 0, y: -1, z: 0 }), 0.75, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, groups(G.PLAYER, G.WORLD));
      if (hit && hit.normal.y > 0.58 && hit.normal.y < 0.995) { into = s.vx * hit.normal.x + s.vz * hit.normal.z; if (into < -0.02) { climb = true; ny = hit.normal.y; cs = 0.35 + 0.65 * ny; break; } }
    }
    const sweep = (y: number) => this.cc.computeColliderMovement(this.col, { x: s.vx * dt * cs, y, z: s.vz * dt * cs }, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, filter, (k) => !this.held || this.props.byCollider.get(k.handle) !== this.held);
    sweep(climb ? (-into / ny) * dt * cs : s.vy * dt);
    // now and then the solver swallows a whole step against a floor that is merely flat; the same step without the downward press goes through
    if (grounded && s.vy <= 0 && hs > 0.3) { const m0 = this.cc.computedMovement(); if (Math.hypot(m0.x, m0.z) < hs * dt * cs * 0.6) { let wall = false; for (let i = 0; i < this.cc.numComputedCollisions(); i++) if (this.cc.computedCollision(i)!.normal1.y < 0.95) wall = true; if (!wall) sweep(0.002); } }
    // a kerb or a doorstep: the round foot rests on the edge and the solver stalls there, so lift it the last centimetres
    let kerb = false; if (grounded && !climb && s.vy <= 0 && hs > 0.25) { const m0 = this.cc.computedMovement(); if (Math.hypot(m0.x, m0.z) < hs * dt * 0.75) { const h = this.ph.world.castRayAndGetNormal(new RAPIER.Ray({ x: s.x + (s.vx / hs) * 0.36, y: s.y + 0.5, z: s.z + (s.vz / hs) * 0.36 }, { x: 0, y: -1, z: 0 }), 0.49, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, groups(G.PLAYER, G.WORLD)), up = h && h.timeOfImpact > 0.16 && h.normal.y > 0.97 ? 0.5 - h.timeOfImpact : 0; if (up > 0.015) { kerb = true; sweep(Math.min(up + 0.012, 0.034)); } } }
    const mv = this.cc.computedMovement(), g = this.cc.computedGrounded() || kerb; s.x += mv.x; s.y += mv.y; s.z += mv.z; this.body.setNextKinematicTranslation({ x: s.x, y: s.y + FOOT, z: s.z });
    const rvx = mv.x / dt, rvz = mv.z / dt; const block = sp > 0.6 && !(climb && (rvx * s.vx + rvz * s.vz) / (sp * sp) > cs - 0.3) ? 1 - Math.min(1, (rvx * s.vx + rvz * s.vz) / (sp * sp)) : 0; if (block > 0.05) { s.vx = THREE.MathUtils.lerp(s.vx, rvx, 0.5); s.vz = THREE.MathUtils.lerp(s.vz, rvz, 0.5); }
    if (!grounded && s.vy > 0 && mv.y < s.vy * dt * 0.4) s.vy = 0;
    // pushing: contact with a loose prop ahead while driving forward
    let push = 0; if (g && mag > 0.1) for (let i = 0; i < this.cc.numComputedCollisions(); i++) { const k = this.cc.computedCollision(i); const o = k?.collider && this.props.byCollider.get(k.collider.handle); if (o && o.body.mass() > 12 && Math.abs(k!.normal1.y) < 0.4) { push = 1; const f = Math.min(260, o.body.mass() * 9); o.body.applyImpulse({ x: Math.sin(s.yaw) * f * dt, y: 0, z: Math.cos(s.yaw) * f * dt }, true); } } s.pushing += (push - s.pushing) * Math.min(1, dt * 7);
    // --- ground / air transitions
    if (s.mode === 'air') {
      s.airTime += dt; s.y < -5 && this.teleport(0, 0, 9, Math.PI);
      if (g && s.vy <= 0.1) { s.landImpact = Math.abs(vy0); s.landCount++; const hard = s.landImpact > this.mods.hard && !s.softLanding; this.set(hard ? 'recover' : 'ground'); if (hard) { s.vx *= 0.35; s.vz *= 0.35; this.drop(1); } this.onEvent('land', s.softLanding ? s.landImpact * 0.4 : s.landImpact); }
    } else { if (!g) { this.airGrace += dt; if (this.airGrace > 0.07) { s.vy = Math.min(s.vy, -0.6); this.set('air'); } } else this.airGrace = 0; if (s.mode === 'recover' && s.modeTime * this.mods.rise > 1.05) this.set('ground'); if (s.modeTime > 0.4) s.softLanding = false; }
    s.speed = Math.hypot(s.vx, s.vz);
    this.interact(c);
  }
  private dockT = 0;
  private approach(c: Command, d: { x: number; z: number; yaw: number }): Command {
    const s = this.s, dx = d.x - s.x, dz = d.z - s.z, l = Math.hypot(dx, dz); const out = { ...c, x: 0, z: 0, jump: false, interact: false, action: false, sprint: false, walk: l < 0.6 };
    if (!this.docked) this.dockT += STEP; if (l > 0.07 && !this.docked && !(this.dockT > 0.8 && l < 0.4)) { const k = Math.min(1, l * 2.4 + 0.12); out.x = (dx / l) * k; out.z = (dz / l) * k; } else { this.docked = true; this.dockT = 0; s.vx *= 0.7; s.vz *= 0.7; s.yaw = wrap(s.yaw + wrap(d.yaw - s.yaw) * 0.16); }
    return out;
  }
  /** Something has hit the player. */
  knock(x: number, z: number) { const s = this.s; if (s.mode === 'recover' || s.mode === 'seat') return; this.drop(1); s.vx = x; s.vz = z; s.landImpact = 10; s.landCount++; this.set('recover'); }
  launch(x: number, y: number, z: number) { const s = this.s; this.drop(1); s.vx = x; s.vy = y; s.vz = z; this.set('air'); }
  seat(on: boolean) { this.drop(0); this.s.mode = on ? 'seat' : 'ground'; this.s.modeTime = 0; this.s.speed = this.s.vx = this.s.vy = this.s.vz = 0; this.col.setEnabled(!on); }
  private airGrace = 0;
  private set(m: Mode) { const s = this.s; if (m === 'air' && s.mode !== 'air') { s.airTime = 0; s.softLanding = false; } s.mode = m; s.modeTime = 0; this.airGrace = 0; }

  private interact(c: Command) {
    // lo que llevaba en brazos ha dejado de existir (ya se lo han llevado, por ejemplo): brazos libres
    if (this.held && !this.held.alive) { this.held = null; this.s.carrying = 0; }
    const s = this.s, fx = Math.sin(s.yaw), fz = Math.cos(s.yaw); let best: Prop | null = null, score = 1e9;
    if (!this.held && s.mode === 'ground') this.ph.world.intersectionsWithShape({ x: s.x + fx * 0.62, y: s.y + 0.75, z: s.z + fz * 0.62 }, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Capsule(0.45, 0.45), (h) => {
      const o = this.props.byCollider.get(h.handle); if (!o || !KINDS[o.kind].carry) return true; const d = Math.hypot(o.pos.x - s.x - fx * 0.6, (o.pos.y - s.y - 0.8) * 0.7, o.pos.z - s.z - fz * 0.6); if (d < score) { score = d; best = o; } return true; }, undefined, groups(G.PLAYER, G.PROP | G.SOFT));
    this.target = best;
    if (this.held && c.spin) this.heldYaw = wrap(this.heldYaw + c.spin * STEP * 2.6);
    if (c.interact) { if (this.held) { if (!this.onUse(this.held, 'interact')) this.drop(0); } else if (best) this.pickup(best); }
    if (c.action && s.mode !== 'recover') { if (this.held) { if (!this.onUse(this.held, 'action')) this.throwHeld(c); } else if (this.shoveT <= 0) this.shove(); }
    if (this.held) this.carryBody(this.held);
  }
  pickup(o: Prop) {
    this.held = o; this.tilt = this.heldYaw = 0; this.target = null; this.s.carrying = o.id; const h = KINDS[o.kind].half; this.s.carryHalf = [...h]; o.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true); for (let i = 0; i < o.body.numColliders(); i++) o.body.collider(i).setCollisionGroups(groups(G.DEBRIS, 0)); o.moving = true; this.grab = 0; this.from.copy(o.pos); this.fromQ.copy(o.quat); this.onEvent('pickup', 1);
  }
  private grab = 0; private from = new THREE.Vector3(); private fromQ = new THREE.Quaternion(); private _v = new THREE.Vector3(); private _q = new THREE.Quaternion();
  private carryBody(o: Prop) {
    const s = this.s, h = s.carryHalf; this.grab = Math.min(1, this.grab + STEP / 0.32); const k = this.grab * this.grab * (3 - 2 * this.grab); const d = 0.3 + h[2] + 0.04;
    this._v.set(s.x + Math.sin(s.yaw) * d, s.y + 1.12 + Math.min(0, 0.24 - h[1]) * 0.4, s.z + Math.cos(s.yaw) * d); this._q.setFromEuler(this._e.set(this.tilt, s.yaw + this.heldYaw, 0, 'YXZ')); this._v.y += this.tilt * 0.12; const p = this._v.lerpVectors(this.from, this._v.clone(), k), q = this._q.slerpQuaternions(this.fromQ, this._q.clone(), k); o.body.setNextKinematicTranslation(p); o.body.setNextKinematicRotation(q);
  }
  private _e = new THREE.Euler();
  /** Let go without dropping: the caller decides where it goes. */
  give() { const o = this.held; if (o) this.release(o); return o; }
  private release(o: Prop) { o.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true); const k = KINDS[o.kind]; for (let i = 0; i < o.body.numColliders(); i++) o.body.collider(i).setCollisionGroups(groups(k.soft ? G.SOFT : G.PROP, 0xffff)); this.held = null; this.s.carrying = 0; }
  drop(_hard: number) { const o = this.held; if (!o) return; this.release(o); o.body.setLinvel({ x: this.s.vx, y: 0, z: this.s.vz }, true); this.onEvent('drop', 1); }
  private throwHeld(c: Command) {
    const o = this.held!; this.release(o); const s = this.s; const m = o.body.mass(); const v = THREE.MathUtils.clamp(11 - m * 0.12, 5.5, 10) * this.mods.throwing; const up = 0.34 + THREE.MathUtils.clamp(c.lookPitch, -0.3, 0.6) * 0.8; const yaw = Math.abs(wrap(c.lookYaw - s.yaw)) < 1.2 ? c.lookYaw : s.yaw;
    o.body.setLinvel({ x: s.vx + Math.sin(yaw) * v, y: v * up + 1, z: s.vz + Math.cos(yaw) * v }, true); o.body.setAngvel({ x: Math.cos(yaw) * 3, y: 0.6, z: -Math.sin(yaw) * 3 }, true); this.shoveT = 0.42; this.onEvent('throw', v);
  }
  private shove() {
    const s = this.s, fx = Math.sin(s.yaw), fz = Math.cos(s.yaw); this.shoveT = 0.5; const hit = this.touching({ x: s.x + fx * 0.75, y: s.y + 0.95, z: s.z + fz * 0.75 }, this.sphere, groups(G.PLAYER, G.PROP | G.SOFT));
    for (const o of hit) { const m = o.body.mass(), j = Math.min(150, m * 6), t = o.body.translation(); o.body.applyImpulseAtPoint({ x: fx * j, y: j * 0.14, z: fz * j }, { x: t.x, y: Math.max(t.y, s.y + 0.9), z: t.z }, true); }
    this.onEvent('shove', hit.length);
  }
  /** Loose props overlapping a shape. Collected before anything is changed: bodies must not be touched while a query holds the world. */
  private touching(p: { x: number; y: number; z: number }, shape: RAPIER.Shape, filter: number) {
    const out: Prop[] = []; this.ph.world.intersectionsWithShape(p, { x: 0, y: 0, z: 0, w: 1 }, shape, (h) => { const o = this.props.byCollider.get(h.handle); if (o && !out.includes(o)) out.push(o); return true; }, undefined, filter); return out;
  }
}
