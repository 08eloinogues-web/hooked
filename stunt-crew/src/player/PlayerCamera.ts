import * as THREE from 'three/webgpu';
import { G, Physics, RAPIER, groups } from '../physics/Physics';
import { settings } from '../core/settings';
import type { PlayerState } from './PlayerController';
import { damp, sat, smooth } from './pose';

/** Third-person camera: over the shoulder, spring-lagged, never inside geometry. */
export class PlayerCamera {
  yaw = Math.PI; pitch = 0.12; dist = 3.3; private want = 3.3; private free = 3.3; private piv = new THREE.Vector3(); private shoulder = 1; private side = 0.42; private fov = 58; private trauma = 0; private dip = 0; private dipV = 0; private lands = 0; private t = 0; private still = 0; private ball = new RAPIER.Ball(0.19); private frame = 0; private init = false;
  pos = new THREE.Vector3(); target = new THREE.Vector3(); roll = 0; private rollT = 0;
  constructor(private ph: Physics) {}
  /** first person can look almost straight down */
  eye = false;
  look(dx: number, dy: number) { const s = settings.get(), k = 0.0021 * s.sensitivity; this.yaw -= dx * k; this.pitch = THREE.MathUtils.clamp(this.pitch + dy * k * (s.invertY ? -1 : 1), this.eye ? -1.3 : -0.75, this.eye ? 1.42 : 1.25); if (Math.abs(dx) + Math.abs(dy) > 0.5) this.still = 0; }
  zoom(d: number) { this.want = THREE.MathUtils.clamp(this.want * (1 + d * 0.0011), 1.7, 6.2); }
  swap() { this.shoulder *= -1; }
  shake(a: number) { this.trauma = Math.min(1, this.trauma + a); }
  snap(yaw: number) { this.yaw = yaw; this.pitch = 0.12; this.init = false; this.trauma = this.dip = this.dipV = 0; }

  update(s: PlayerState, x: number, y: number, z: number, dt: number, cam: THREE.PerspectiveCamera) {
    this.t += dt; this.still += dt; const cfg = settings.get(); const run = sat((s.speed - 3.4) / 3.2), moving = s.speed > 1;
    // drift gently behind a moving player when the mouse is left alone
    if (moving && this.still > 1.6) { const e = Math.atan2(Math.sin(s.yaw + Math.PI - this.yaw), Math.cos(s.yaw + Math.PI - this.yaw)); if (Math.abs(e) < 2.3) this.yaw += e * damp(0.75 * sat((this.still - 1.6) / 1.2), dt); }
    if (s.landCount !== this.lands) { this.lands = s.landCount; const k = Math.min(s.landImpact, 13) * (s.softLanding ? 0.55 : 1); this.dipV -= k * 0.085; if (k > 6) this.shake((k - 5) * 0.085); }
    this.dipV += (-this.dip * 120 - this.dipV * 15) * dt; this.dip += this.dipV * dt;
    // contextual framing: open up inside the lit set, tighten while carrying
    const onSet = sat(1 - Math.max(Math.abs(x - 4) - 5.5, Math.abs(z + 7.5) - 4, 0) / 3); this.frame += (onSet - this.frame) * damp(1.6, dt);
    const hx = x, hy = y + 1.5, hz = z; if (!this.init) { this.piv.set(hx, hy, hz); this.free = this.want; this.init = true; } const fx = damp(16, dt); this.piv.x += (hx + s.vx * 0.045 - this.piv.x) * fx; this.piv.z += (hz + s.vz * 0.045 - this.piv.z) * fx; this.piv.y += (hy - this.piv.y) * damp(s.mode === 'air' ? 8 : 11, dt);
    this.side += (this.shoulder * (0.44 - 0.12 * run + (s.carrying ? 0.12 : 0)) - this.side) * damp(5, dt);
    const D = this.want * (1 + 0.13 * run + 0.12 * this.frame - (s.carrying ? 0.1 : 0)); const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch); const bx = Math.sin(this.yaw) * cp, by = sp, bz = Math.cos(this.yaw) * cp; const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    // shoulder offset first (it can hit walls too), then back along the view
    const sideOk = this.cast(this.piv.x, this.piv.y, this.piv.z, rx * Math.sign(this.side), 0, rz * Math.sign(this.side), Math.abs(this.side)); const so = sideOk * Math.sign(this.side); const ox = this.piv.x + rx * so, oz = this.piv.z + rz * so, oy = this.piv.y + this.dip * 0.6; const hit = this.cast(ox, oy, oz, bx, by, bz, D);
    this.free += (hit - this.free) * (hit < this.free ? 1 - Math.exp(-dt * 40) : damp(3.4, dt)); this.dist = Math.min(this.free, hit);
    cam.position.set(ox + bx * this.dist, Math.max(oy + by * this.dist, 0.16), oz + bz * this.dist); this.target.set(ox - bx * 3, oy - by * 3, oz - bz * 3);
    // handheld breath + impact shake
    this.trauma = Math.max(0, this.trauma - dt * 1.7); const q = this.trauma * this.trauma * cfg.cameraShake, n = (f: number, o: number) => Math.sin(this.t * f + o) * 0.6 + Math.sin(this.t * f * 1.73 + o * 2.1) * 0.4; const br = 0.0035 * cfg.cameraShake + run * 0.004 * cfg.cameraShake;
    this.rollT += (THREE.MathUtils.clamp(-s.yawRate * s.speed * 0.0016, -0.03, 0.03) - this.rollT) * damp(4, dt); cam.up.set(0, 1, 0); cam.lookAt(this.target); cam.rotateX(n(0.9, 0) * br + n(31, 1) * q * 0.03); cam.rotateY(n(0.7, 2) * br + n(27, 4) * q * 0.03); cam.rotateZ(this.rollT + n(23, 7) * q * 0.035);
    const f = cfg.fov + run * 7 + sat(-s.vy / 14) * 6 * smooth(s.airTime * 2); this.fov += (f - this.fov) * damp(4, dt); if (Math.abs(cam.fov - this.fov) > 0.01) { cam.fov = this.fov; cam.updateProjectionMatrix(); } this.pos.copy(cam.position);
  }
  private cast(x: number, y: number, z: number, dx: number, dy: number, dz: number, d: number) {
    const h = this.ph.world.castShape({ x, y, z }, { x: 0, y: 0, z: 0, w: 1 }, { x: dx, y: dy, z: dz }, this.ball, 0, d, true, undefined, groups(G.PLAYER, G.WORLD)); return h ? Math.max(0, h.time_of_impact - 0.02) : d;
  }
  /** Fade factor for the character when the camera is forced very close. */
  get near() { return sat((this.dist - 0.45) / 0.45); }
}
