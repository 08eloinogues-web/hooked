import * as THREE from 'three/webgpu';
import { G, Physics, RAPIER, STEP, groups } from '../physics/Physics';
import type { Command } from '../player/PlayerController';
import type { Studio } from '../world/Studio';
import { Modelo, Pintura, Vehiculo } from './Vehiculo';

export interface CarSpec { mass: number; power: number; top: number; grip: number; armour: number; /** carrocería */ modelo: Modelo; pintura: Pintura }
const RIDE = 0.55, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)); const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _v = new THREE.Vector3();
const damp = (r: number, dt: number) => 1 - Math.exp(-r * dt);

/** El coche propio. Model space is +x forward; heading `yaw` uses the same convention as people (0 faces +z). */
export class Car {
  root = new THREE.Group(); auto: Vehiculo; luces = false; private frena = false; volante = 0; body: RAPIER.RigidBody; col: RAPIER.Collider; health = 1; speed = 0; slip = 0; airborne = 0; airTime = 0; bestAir = 0; hits = 0; yaw = 0; wet = false; throttle = 0; onHit: (dv: number) => void = () => {}; onLand: (t: number) => void = () => {};
  private vc: RAPIER.DynamicRayCastVehicleController; private steer = 0; private v0 = { x: 0, y: 0, z: 0 }; private settle = 0; private spin = [0, 0, 0, 0]; private prev = { p: new THREE.Vector3(), q: new THREE.Quaternion() }; private now = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  constructor(private ph: Physics, studio: Studio, public spec: CarSpec) {
    const V = (this.auto = new Vehiculo(studio, spec.modelo, spec.pintura)), D = V.d; V.root.position.y = -RIDE; this.root.add(V.root);
    const m = spec.mass; this.body = ph.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setCcdEnabled(true).setCanSleep(false).setAngularDamping(0.35).setLinearDamping(0.02).setAdditionalMassProperties(m, { x: 0.05, y: -0.28, z: 0 }, { x: m * 0.42, y: m * 1.7, z: m * 1.5 }, { x: 0, y: 0, z: 0, w: 1 }));
    this.col = ph.world.createCollider(RAPIER.ColliderDesc.roundCuboid(D.L / 2 - 0.12, 0.2, D.W - 0.14, 0.08).setTranslation((D.xn + D.xt) / 2, 0.03, 0).setDensity(0).setFriction(0.25).setRestitution(0.12).setCollisionGroups(groups(G.PROP, 0xffff)), this.body); ph.world.createCollider((spec.modelo === 'camion' ? RAPIER.ColliderDesc.cuboid(1.75, 1.05, 1.05).setTranslation(-1.65, 1.35, 0) : RAPIER.ColliderDesc.cuboid(spec.modelo === 'furgoneta' ? 1.9 : 1.0, (D.H - 0.85) / 2, D.W * 0.7).setTranslation(spec.modelo === 'furgoneta' ? -0.6 : -0.4, (D.H + 0.85) / 2 - RIDE, 0)).setDensity(0).setFriction(0.25).setCollisionGroups(groups(G.PROP, 0xffff)), this.body);
    const vc = this.vc = ph.world.createVehicleController(this.body); vc.indexUpAxis = 1; vc.setIndexForwardAxis = 0;
    for (const [x, z] of [[D.xf, D.y], [D.xf, -D.y], [D.xr, D.y], [D.xr, -D.y]]) vc.addWheel({ x, y: D.RW - 0.27, z }, { x: 0, y: -1, z: 0 }, { x: 0, y: 0, z: 1 }, 0.32, D.RW);
    for (let i = 0; i < 4; i++) { vc.setWheelSuspensionStiffness(i, 34); vc.setWheelSuspensionCompression(i, 2.6); vc.setWheelSuspensionRelaxation(i, 3.4); vc.setWheelMaxSuspensionTravel(i, 0.28); vc.setWheelMaxSuspensionForce(i, m * 40); vc.setWheelFrictionSlip(i, (i < 2 ? 2.0 : 1.85) * spec.grip); vc.setWheelSideFrictionStiffness(i, i < 2 ? 1.0 : 0.92); }
  }
  /** Put it somewhere, whole again if `fresh`. */
  put(x: number, z: number, yaw: number, fresh = true, y = 0) {
    const q = _q.setFromEuler(_e.set(0, yaw - Math.PI / 2, 0)); this.body.setTranslation({ x, y: y + RIDE + 0.03, z }, true); this.body.setRotation(q, true); this.body.setLinvel({ x: 0, y: 0, z: 0 }, true); this.body.setAngvel({ x: 0, y: 0, z: 0 }, true); this.now.p.set(x, y + RIDE + 0.03, z); this.now.q.copy(q); this.prev.p.copy(this.now.p); this.prev.q.copy(q); this.v0 = { x: 0, y: 0, z: 0 }; this.settle = 0.5; this.steer = this.speed = this.airTime = this.bestAir = this.airborne = 0; this.wet = false; this.yaw = yaw; if (fresh) { this.health = 1; this.hits = 0; }
  }
  get pos() { return this.now.p; }
  /** Driver input: `z` is throttle/brake, `x` steering, jump is the handbrake. Null leaves the car parked. */
  step(c: { throttle: number; steer: number; brake: boolean } | null) {
    const b = this.body, vc = this.vc, S = this.spec; this.prev.p.copy(this.now.p); this.prev.q.copy(this.now.q); const f = _v.set(1, 0, 0).applyQuaternion(this.now.q), v = b.linvel(); { /* si algo lo pellizca contra un muro, no sale despedido */ const t = Math.hypot(v.x, v.y, v.z), M = S.top * 1.35 + 6; if (t > M) { const k = M / t; v.x *= k; v.y *= k; v.z *= k; b.setLinvel(v, true); } } const along = f.x * v.x + f.y * v.y + f.z * v.z; this.speed = along; let engine = 0, brake = 0; const a = Math.abs(along);
    if (c) { this.throttle += (Math.max(0, c.throttle) - this.throttle) * 0.2; if (c.throttle > 0.02) { if (along < -1) brake = 34; else engine = S.power * c.throttle * Math.max(0, 1 - (a / S.top) ** 2); } else if (c.throttle < -0.02) { if (along > 1.2) brake = 40; else if (along > -7) engine = S.power * 0.55 * c.throttle; } else brake = 1.4; const lim = 0.58 / (1 + (a / (13 * S.grip)) ** 1.5); this.steer += (c.steer * lim - this.steer) * (Math.abs(c.steer) > 0.05 ? 0.11 : 0.18); } else { brake = 60; this.throttle *= 0.9; }
    this.frena = brake > 10 && (!!c || a > 0.5); const pull = 1 - (1 - this.health) * 0.3; for (let i = 0; i < 4; i++) { const front = i < 2; vc.setWheelSteering(i, front ? -this.steer : 0); vc.setWheelEngineForce(i, front ? 0 : (engine * pull) / 2); vc.setWheelBrake(i, (front ? 1.2 : 0.8) * brake * (S.mass / 1150) + (c?.brake && !front ? 55 : 0)); vc.setWheelFrictionSlip(i, (front ? 2.0 : c?.brake ? 1.05 : 1.85) * S.grip); }
    vc.updateVehicle(STEP, undefined, groups(G.PLAYER, G.WORLD)); let down = 0; for (let i = 0; i < 4; i++) if (vc.wheelIsInContact(i)) down++; this.airborne = down === 0 ? 1 : 0;
    if (down <= 1) { this.airTime += STEP; if (this.airTime > 0.12) { const w = b.angvel(), e = _e.setFromQuaternion(this.now.q, 'YXZ'); b.setAngvel({ x: w.x * 0.97, y: w.y * 0.985, z: w.z * 0.97 }, true); const up = _v.set(0, 1, 0).applyQuaternion(this.now.q); b.applyTorqueImpulse({ x: up.z * -S.mass * 0.035, y: 0, z: up.x * S.mass * 0.035 }, true); void e; } } else { if (this.airTime > 0.25) { this.bestAir = Math.max(this.bestAir, this.airTime); this.onLand(this.airTime); } this.airTime = 0; }
    // a car pressed onto the road by its own shape, so it stays planted at speed
    if (down > 2) b.applyImpulse({ x: 0, y: -a * a * 0.35 * STEP * (S.mass / 1150), z: 0 }, true);
  }
  /** Lo lleva otra persona desde su partida: aquí sigue su sitio, sólido y sin motor propio. */
  guia(a: number[] | null) {
    const b = this.body; if (!a) { b.setBodyType(0, true); this.settle = 0.5; this.v0 = { x: 0, y: 0, z: 0 }; return; } this.prev.p.copy(this.now.p); this.prev.q.copy(this.now.q); if (!b.isKinematic()) b.setBodyType(2, true);
    const p = _v.set(a[1] + a[8] * 0.08, a[2], a[3] + a[9] * 0.08), lejos = p.distanceTo(this.now.p) > 6, q = _q.set(a[4], a[5], a[6], a[7]).normalize(); if (!lejos) { p.lerpVectors(this.now.p, p, 0.22); q.slerpQuaternions(this.now.q, q.clone(), 0.22); } if (lejos) { b.setTranslation(p, true); b.setRotation(q, true); } b.setNextKinematicTranslation(p); b.setNextKinematicRotation(q); this.speed += (a[10] - this.speed) * 0.2; this.steer += (a[11] - this.steer) * 0.2; this.settle = 0.5; this.frena = false; this.vc.updateVehicle(STEP, undefined, groups(G.PLAYER, G.WORLD));
  }
  after() {
    const t = this.body.translation(), r = this.body.rotation(), v = this.body.linvel(); this.now.p.set(t.x, t.y, t.z); this.now.q.set(r.x, r.y, r.z, r.w); const f = _v.set(1, 0, 0).applyQuaternion(this.now.q); this.yaw = Math.atan2(f.x, f.z); const lat = Math.abs(-f.z * v.x + f.x * v.z); this.slip += (Math.min(1, Math.max(0, lat - 1.6) / 5) * (this.airborne ? 0 : 1) - this.slip) * 0.2;
    if (this.settle > 0) this.settle -= STEP; else { const dv = Math.hypot(v.x - this.v0.x, (v.y - this.v0.y) * 0.45, v.z - this.v0.z); if (dv > 1.7) { this.hits++; this.health = Math.max(0, this.health - Math.min(0.34, (dv - 1.1) * 0.034) / this.spec.armour); this.onHit(dv); } } this.v0 = { x: v.x, y: v.y, z: v.z }; if (t.y < -0.9) this.wet = true;
  }
  render(k: number, dt: number) {
    this.root.position.lerpVectors(this.prev.p, this.now.p, k); this.root.quaternion.slerpQuaternions(this.prev.q, this.now.q, k);
    this.volante = this.steer; this.auto.gira(this.steer); const R = this.auto.d.RW; for (let i = 0; i < 4; i++) { const l = this.vc.wheelSuspensionLength(i) ?? 0.3; this.spin[i] -= (this.speed / R) * dt; this.auto.rueda(i, this.spin[i], -this.steer, R - 0.27 - l + RIDE); } this.auto.luces(this.luces, this.frena);
  }
  dispose() { this.ph.world.removeVehicleController(this.vc); this.ph.world.removeRigidBody(this.body); }
}
/** Camera that chases a car: low, wide, and slow to swing so slides read as slides. */
export class ChaseCamera {
  private yaw = 0; private p = new THREE.Vector3(); private fov = 60; private look = 0; private t = 0; private init = false;
  reset(c: Car) { this.yaw = c.yaw; this.init = false; this.look = 0; }
  nudge(dx: number, dy = 0, ojos = false) { this.look = THREE.MathUtils.clamp(this.look - dx * (ojos ? 0.0022 : 0.003), ojos ? -2.1 : -1.6, ojos ? 2.1 : 1.6); this.alza = THREE.MathUtils.clamp(this.alza - dy * 0.0018, -0.7, 0.45); this.t = 0; }
  get mirada() { return this.look; } private alza = 0; private g = new THREE.Vector3(); private v0 = 0;
  /** Desde el asiento: la vista va con el coche y el cuello amortigua frenazos y curvas. */
  dentro(c: Car, dt: number, cam: THREE.PerspectiveCamera, shake: number) {
    this.t += dt; if (this.t > 1.1 && Math.abs(c.speed) > 2) { this.look *= 1 - damp(3.2, dt); this.alza *= 1 - damp(3.2, dt); } const r = c.auto.root, [x, y, z] = c.auto.d.asiento, a = dt > 0 ? THREE.MathUtils.clamp((c.speed - this.v0) / dt, -12, 12) : 0; this.v0 = c.speed; r.updateWorldMatrix(true, false); const giro = THREE.MathUtils.clamp(wrap(c.yaw - this.yaw) / Math.max(dt, 1e-3), -2, 2) * c.speed; this.yaw = c.yaw; const k = damp(5, dt); this.g.x += (-a * 0.0032 - this.g.x) * k; this.g.z += (THREE.MathUtils.clamp(giro * 0.0022, -0.045, 0.045) - this.g.z) * k;
    const asoma = Math.min(1, Math.abs(this.look) / 1.6); cam.position.copy(r.localToWorld(_v.set(x + 0.03 + this.g.x, y + 0.63, -z + this.g.z - Math.sin(this.look) * asoma * 0.05))); r.getWorldQuaternion(cam.quaternion).multiply(_q.setFromEuler(_e.set(this.alza - 0.075 + Math.sin(this.t * 61) * shake * 0.012, this.look - Math.PI / 2, this.g.z * 0.5, 'YXZ'))); _e.order = 'XYZ'; const f = 66 + Math.min(1, Math.abs(c.speed) / 30) * 5; this.fov += (f - this.fov) * damp(4, dt); cam.fov = this.fov; cam.near = 0.05; cam.updateProjectionMatrix(); this.init = false;
  }
  update(c: Car, dt: number, cam: THREE.PerspectiveCamera, shake: number, blocked: (a: THREE.Vector3, d: THREE.Vector3, l: number) => number) {
    this.t += dt; if (this.t > 0.8) this.look *= 1 - damp(3, dt); const o = c.root.position, sp = Math.min(1, Math.abs(c.speed) / 26); this.yaw = wrap(this.yaw + wrap(c.yaw - this.yaw) * damp(4.2, dt)); const a = this.yaw + this.look; const D = 5.4 + sp * 1.0; const dir = _v.set(-Math.sin(a) * D, 1.55 + sp * 0.2, -Math.cos(a) * D); const l = dir.length(); dir.divideScalar(l); const from = new THREE.Vector3(o.x, o.y + 0.75, o.z); const d = blocked(from, dir, l); const want = from.addScaledVector(dir, d); if (!this.init) { this.p.copy(want); this.init = true; } this.p.x += (want.x - this.p.x) * damp(22, dt); this.p.z += (want.z - this.p.z) * damp(22, dt); this.p.y += (want.y - this.p.y) * damp(9, dt); cam.position.copy(this.p); if (cam.position.y < 0.4) cam.position.y = 0.4; cam.up.set(0, 1, 0); cam.lookAt(o.x + Math.sin(c.yaw) * 1.6, o.y + 0.62, o.z + Math.cos(c.yaw) * 1.6); const q = shake * shake * 0.03 + sp * 0.0012; cam.rotateX((Math.random() - 0.5) * q); cam.rotateY((Math.random() - 0.5) * q); this.fov += (56 + sp * 13 - this.fov) * damp(3, dt); cam.fov = this.fov; cam.updateProjectionMatrix();
  }
}

/** Un coche que sigue una línea: el tráfico. Sólido, pero sin simular. */
export class LineCar {
  root = new THREE.Group(); auto: Vehiculo; luces = false; private frena = false; private gira = 0; body: RAPIER.RigidBody; s = 0; v = 0; yaw = 0; readonly length: number; pos = new THREE.Vector3(); private spin = 0; private prev = new THREE.Vector3(); private prevYaw = 0; side = 0;
  constructor(private ph: Physics, studio: Studio, modelo: Modelo, pintura: Pintura, public curve: THREE.CatmullRomCurve3) { const D = (this.auto = new Vehiculo(studio, modelo, pintura)).d; this.auto.root.position.y = -RIDE; this.root.add(this.auto.root); this.length = curve.getLength(); this.body = ph.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()); ph.world.createCollider(RAPIER.ColliderDesc.cuboid(D.L / 2, D.H * 0.42, D.W).setTranslation((D.xn + D.xt) / 2, D.H * 0.5 - RIDE + 0.08, 0).setFriction(0.2).setCollisionGroups(groups(G.PROP, 0xffff)), this.body); this.at(0); this.prev.copy(this.pos); this.prevYaw = this.yaw; }
  at(s: number) { this.s = s; const L = this.length, u = this.curve.closed ? ((s % L) + L) % L / L : Math.min(1, Math.max(0, s / L)); const p = this.curve.getPointAt(u), t = this.curve.getTangentAt(u); this.yaw = Math.atan2(t.x, t.z); this.pos.set(p.x + t.z * this.side, RIDE, p.z - t.x * this.side); const q = _q.setFromEuler(_e.set(0, this.yaw - Math.PI / 2, 0)); this.body.setNextKinematicTranslation(this.pos); this.body.setNextKinematicRotation(q); }
  warp(s: number) { this.at(s); this.body.setTranslation(this.pos, true); this.prev.copy(this.pos); this.prevYaw = this.yaw; this.v = 0; }
  step(target: number, acc = 7) { this.frena = target < this.v - 0.25 || this.v < 0.3; this.v += Math.max(-10 * STEP, Math.min(acc * STEP, target - this.v)); this.prev.copy(this.pos); this.prevYaw = this.yaw; this.at(this.s + this.v * STEP); }
  render(k: number, dt: number) { const y = this.prevYaw + wrap(this.yaw - this.prevYaw) * k; this.root.position.lerpVectors(this.prev, this.pos, k); this.root.rotation.set(0, y - Math.PI / 2, 0); const L = this.length, t = this.curve.getTangentAt((((this.s + 3) % L) + L) % L / L), w = wrap(Math.atan2(t.x, t.z) - this.yaw); this.gira += (Math.max(-0.5, Math.min(0.5, w * 1.1)) - this.gira) * damp(7, dt); this.spin -= (this.v / this.auto.d.RW) * dt; for (let i = 0; i < 4; i++) this.auto.rueda(i, this.spin, this.gira); this.auto.luces(this.luces, this.frena); }
  dispose() { this.ph.world.removeRigidBody(this.body); }
}
export const driver = (c: Command, camYaw: number, carYaw: number) => { /* commands are camera-relative on foot; for a car, undo that */ const s = Math.sin(camYaw), k = Math.cos(camYaw); void carYaw; const x = c.x * k - c.z * s, y = -c.x * s - c.z * k; return { throttle: Math.max(-1, Math.min(1, y)), steer: Math.max(-1, Math.min(1, x)), brake: c.brake }; };
