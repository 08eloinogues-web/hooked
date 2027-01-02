import * as THREE from 'three/webgpu';
import { G, Physics, RAPIER, groups } from '../physics/Physics';
import { settings } from '../core/settings';
import type { PlayerState } from './PlayerController';
import { damp, sat, smooth } from './pose';

/** La vista: desde los ojos, o por encima del hombro con muelles y sin atravesar nada. */
export class PlayerCamera {
  yaw = Math.PI; pitch = 0.12; dist = 3.3; private want = 3.3; private free = 3.3; private piv = new THREE.Vector3(); private shoulder = 1; private side = 0.42; private fov = 58; private trauma = 0; private dip = 0; private dipV = 0; private lands = 0; private t = 0; private still = 0; private ball = new RAPIER.Ball(0.19); private init = false;
  pos = new THREE.Vector3(); target = new THREE.Vector3(); roll = 0; private rollT = 0;
  constructor(private ph: Physics) {}
  /** first person can look almost straight down */
  eye = false; /** apuntando: más cerca y con menos ángulo */ aim = 0; /** lo que acerca de más una mira */ lupa = 0;
  look(dx: number, dy: number) { const s = settings.get(), k = 0.0021 * s.sensitivity * (this.eye ? 1 - this.aim * 0.42 : 1); this.yaw -= dx * k; this.pitch = THREE.MathUtils.clamp(this.pitch + dy * k * (s.invertY ? -1 : 1), this.eye ? -1.3 : -0.75, this.eye ? 1.42 : 1.25); if (Math.abs(dx) + Math.abs(dy) > 0.5) this.still = 0; }
  zoom(d: number) { this.want = THREE.MathUtils.clamp(this.want * (1 + d * 0.0011), 1.7, 6.2); }
  /** primera persona, un hombro, el otro, y vuelta */ swap() { const v = settings.get().vista; if (v === 'primera') { settings.set({ vista: 'tercera' }); this.shoulder = 1; } else if (this.shoulder > 0) this.shoulder = -1; else { this.shoulder = 1; settings.set({ vista: 'primera' }); } }
  shake(a: number) { this.trauma = Math.min(1, this.trauma + a); }
  /** El mundo ha girado `d` alrededor de quien juega: se sigue mirando a lo mismo. */
  muda(d: number) { this.yaw = Math.atan2(Math.sin(this.yaw + d), Math.cos(this.yaw + d)); this.init = false; }
  snap(yaw: number) { this.yaw = yaw; this.pitch = 0.12; this.init = false; this.trauma = this.dip = this.dipV = 0; }

  update(s: PlayerState, x: number, y: number, z: number, dt: number, cam: THREE.PerspectiveCamera) {
    this.t += dt; this.still += dt; const cfg = settings.get(); const run = sat((s.speed - 3.4) / 3.2), moving = s.speed > 1;
    // drift gently behind a moving player when the mouse is left alone
    if (moving && this.still > 1.6) { const e = Math.atan2(Math.sin(s.yaw + Math.PI - this.yaw), Math.cos(s.yaw + Math.PI - this.yaw)); if (Math.abs(e) < 2.3) this.yaw += e * damp(0.75 * sat((this.still - 1.6) / 1.2), dt); }
    this.aterriza(s, dt);
    const hx = x, hy = y + 1.5, hz = z; if (!this.init) { this.piv.set(hx, hy, hz); this.free = this.want; this.init = true; } const fx = damp(16, dt); this.piv.x += (hx + s.vx * 0.045 - this.piv.x) * fx; this.piv.z += (hz + s.vz * 0.045 - this.piv.z) * fx; this.piv.y += (hy - this.piv.y) * damp(s.mode === 'air' ? 8 : 11, dt);
    this.side += (this.shoulder * (0.44 - 0.12 * run + (s.carrying ? 0.12 : 0) + this.aim * 0.1) - this.side) * damp(5, dt);
    const D = THREE.MathUtils.lerp(this.want * (1 + 0.13 * run - (s.carrying ? 0.1 : 0)), 1.35, this.aim); const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch); const bx = Math.sin(this.yaw) * cp, by = sp, bz = Math.cos(this.yaw) * cp; const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    // shoulder offset first (it can hit walls too), then back along the view
    const sideOk = this.cast(this.piv.x, this.piv.y, this.piv.z, rx * Math.sign(this.side), 0, rz * Math.sign(this.side), Math.abs(this.side)); const so = sideOk * Math.sign(this.side); const ox = this.piv.x + rx * so, oz = this.piv.z + rz * so, oy = this.piv.y + this.dip * 0.6; const hit = this.cast(ox, oy, oz, bx, by, bz, D);
    this.free += (hit - this.free) * (hit < this.free ? 1 - Math.exp(-dt * 40) : damp(3.4, dt)); this.dist = Math.min(this.free, hit);
    cam.position.set(ox + bx * this.dist, Math.max(oy + by * this.dist, 0.16), oz + bz * this.dist); this.target.set(ox - bx * 3, oy - by * 3, oz - bz * 3);
    // handheld breath + impact shake
    this.trauma = Math.max(0, this.trauma - dt * 1.7); const q = this.trauma * this.trauma * cfg.cameraShake, n = (f: number, o: number) => Math.sin(this.t * f + o) * 0.6 + Math.sin(this.t * f * 1.73 + o * 2.1) * 0.4; const br = 0.0035 * cfg.cameraShake + run * 0.004 * cfg.cameraShake;
    this.rollT += (THREE.MathUtils.clamp(-s.yawRate * s.speed * 0.0016, -0.03, 0.03) - this.rollT) * damp(4, dt); cam.up.set(0, 1, 0); cam.lookAt(this.target); cam.rotateX(n(0.9, 0) * br + n(31, 1) * q * 0.03); cam.rotateY(n(0.7, 2) * br + n(27, 4) * q * 0.03); cam.rotateZ(this.rollT + n(23, 7) * q * 0.035);
    const f = cfg.fov - this.aim * (13 + this.lupa) + run * 7 + sat(-s.vy / 14) * 6 * smooth(s.airTime * 2); this.fov += (f - this.fov) * damp(4, dt); if (Math.abs(cam.fov - this.fov) > 0.01) { cam.fov = this.fov; cam.updateProjectionMatrix(); } this.pos.copy(cam.position);
  }
  private aterriza(s: PlayerState, dt: number) {
    if (s.landCount !== this.lands) { this.lands = s.landCount; const k = Math.min(s.landImpact, 13) * (s.softLanding ? 0.55 : 1); this.dipV -= k * 0.085; if (k > 6) this.shake((k - 5) * 0.085); }
    const n = Math.max(1, Math.ceil(dt * 90)), h = Math.min(dt, 0.1) / n; for (let i = 0; i < n; i++) { this.dipV += (-this.dip * 120 - this.dipV * 15) * h; this.dip += this.dipV * h; }
  }
  // ------------------------------------------------------------------ desde los ojos
  private suelo = 0; private baja = 0; private bajaV = 0; private ritmo = 0; private ladea = 0; private frena = 0; private cabeza = 0; private cp = new THREE.Vector3(); private e = new THREE.Euler(0, 0, 0, 'YXZ'); private dentro = false;
  /** lo hundida que está la vista al caer de un salto */ get hunde() { return this.dip; } /** cuánto se nota el paso, de 0 a 1 */ get compas() { return this.ritmo; }
  sale() { this.dentro = false; }
  /** La vista de quien juega. El balanceo sale del mismo paso que mueve las piernas. `cab` es dónde está la cabeza cuando el cuerpo lo lleva una escena (subir al coche). */
  ojos(s: PlayerState, x: number, y: number, z: number, dt: number, cam: THREE.PerspectiveCamera, fase: number, cab: THREE.Vector3 | null) {
    const cfg = settings.get(), K = cfg.cameraShake, quieta = 1 - this.aim * 0.72, aire = s.mode === 'air'; this.t += dt; this.eye = true; this.aterriza(s, dt); if (!this.dentro || Math.abs(y - this.suelo) > 0.9) { this.dentro = true; this.suelo = y; this.fov = cam.fov; this.cabeza = cab ? 1 : 0; if (cab) this.cp.copy(cab); } this.suelo += (y - this.suelo) * damp(aire ? 46 : 15, dt);
    const a1 = smooth(Math.min(1, s.agacha)), a2 = smooth(Math.max(0, s.agacha - 1)); { const m = 0.47 * a1 + 0.24 * a2, n = Math.max(1, Math.ceil(dt * 90)), h = Math.min(dt, 0.1) / n; for (let i = 0; i < n; i++) { this.bajaV += ((m - this.baja) * 210 - this.bajaV * 29) * h; this.baja += this.bajaV * h; } } const run = sat((s.speed - 3.6) / 2.8), pisa = aire ? 0 : sat(s.speed / 2.2) * (0.6 + 0.4 * sat(s.speed / 4.3)); this.ritmo += (pisa - this.ritmo) * damp(pisa > this.ritmo ? 6 : 8, dt);
    const P = fase * Math.PI * 2, w = this.ritmo * K * quieta, by = -Math.cos(P * 2 - 0.5) * (0.0095 + 0.0125 * run) * w, bx = Math.sin(P) * (0.0065 + 0.008 * run) * w, resp = Math.sin(this.t * 1.25) * 0.0022 * quieta * K;
    const Y = this.yaw, sy = Math.sin(Y), cy = Math.cos(Y), lat = s.vx * cy - s.vz * sy; this.ladea += (THREE.MathUtils.clamp(-lat * 0.0042, -0.02, 0.02) * quieta - this.ladea) * damp(5, dt); this.frena += (THREE.MathUtils.clamp(s.accel * 0.0011, -0.014, 0.014) * quieta * K - this.frena) * damp(5, dt);
    cam.position.set(x - sy * 0.1 + cy * bx, this.suelo + 1.6 - this.baja + by + resp + this.dip * 0.75, z - cy * 0.1 - sy * bx); if (cab) this.cp.lerp(cab, this.cabeza < 0.02 ? 1 : damp(30, dt)); this.cabeza += ((cab ? 1 : 0) - this.cabeza) * damp(cab ? 7 : 9, dt); if (this.cabeza > 0.002) cam.position.lerp(this.cp, smooth(this.cabeza)); else this.cabeza = 0;
    this.trauma = Math.max(0, this.trauma - dt * 1.7); const q = this.trauma * this.trauma * K, n = (f: number, o: number) => Math.sin(this.t * f + o) * 0.6 + Math.sin(this.t * f * 1.73 + o * 2.1) * 0.4;
    this.e.set(-this.pitch + Math.cos(P * 2 - 0.2) * 0.0019 * (1 + run) * w + this.dip * 0.22 - this.frena + n(0.83, 0) * 0.0016 * quieta * K + n(31, 1) * q * 0.03, Y + Math.sin(P) * 0.0013 * (1 + run) * w + n(0.61, 2) * 0.0014 * quieta * K + n(27, 4) * q * 0.03, this.ladea + Math.sin(P) * 0.0024 * (1 + run) * w + n(23, 7) * q * 0.035); cam.up.set(0, 1, 0); cam.quaternion.setFromEuler(this.e);
    const f = cfg.fov + 4 - this.aim * (15 + this.lupa) + run * 5 * (1 - this.aim) + sat(-s.vy / 16) * 4 * smooth(s.airTime * 2); this.fov += (f - this.fov) * damp(this.aim > 0.02 ? 13 : 6, dt); cam.fov = this.fov; cam.near = 0.05; cam.updateProjectionMatrix(); this.pos.copy(cam.position); this.init = false; this.dist = 9;
  }
  private cast(x: number, y: number, z: number, dx: number, dy: number, dz: number, d: number) {
    const h = this.ph.world.castShape({ x, y, z }, { x: 0, y: 0, z: 0, w: 1 }, { x: dx, y: dy, z: dz }, this.ball, 0, d, true, undefined, groups(G.PLAYER, G.WORLD)); return h ? Math.max(0, h.time_of_impact - 0.02) : d;
  }
  /** Fade factor for the character when the camera is forced very close. */
  get near() { return sat((this.dist - 0.45) / 0.45); }
}
