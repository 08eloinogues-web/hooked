import * as THREE from 'three/webgpu';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { G, groups, Physics, RAPIER } from '../physics/Physics';
import type { Vehiculo } from '../play/Vehiculo';
import { Gesture, gesturing, blank } from '../play/Cast';
import { Animator } from '../player/Animator';
import { Cara } from '../player/Cara';
import { CrewModel } from '../player/CrewModel';
import { dressCrew } from '../player/crewMaterials';
import { Vestuario } from '../player/Vestuario';
import { Aspecto, DE_SERIE } from '../org/ropa';
import type { Mode, P3 } from '../player/PlayerController';

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const MODES: Mode[] = ['ground', 'air', 'recover', 'seat'];
export const GESTURES: Gesture[] = ['', 'wave', 'clap', 'shrug', 'facepalm', 'cheer', 'point'];
export interface Body { x: number; y: number; z: number; vx: number; vz: number; yaw: number; speed: number; mode: number; lands: number; hit: number; carry: number; look: number; pitch: number; bend: number; L: P3 | null; R: P3 | null; gest: number; soft: boolean; /** el coche que lleva: número, sitio, giro, velocidad y volante */ auto: number[] | null }

/** Otra persona en la partida: the same body and the same animator, led by what their own game says they are doing. */
export class Mate {
  s = blank(); private m: CrewModel; private cara: Cara; private anim: Animator; private fx: ReturnType<typeof dressCrew>; private to: Body | null = null; private fresh = true; private t = 0; private look = ''; private ropa: Vestuario; visible = false; name = '';
  constructor(crew: THREE.Object3D, tex: Record<string, THREE.Texture>, ph: Physics, private scene: THREE.Object3D) {
    const c = clone(crew); this.fx = dressCrew(c as THREE.Group, tex); this.ropa = new Vestuario(c, this.fx); void this.ropa.pon(DE_SERIE()); this.cara = new Cara(c); this.m = new CrewModel(c); this.anim = new Animator(this.m, (x, y, z) => { const h = ph.world.castRay(new RAPIER.Ray({ x, y: y + 0.55, z }, { x: 0, y: -1, z: 0 }), 1.1, true, undefined, groups(G.PLAYER, G.WORLD | G.SOFT)); return h ? y + 0.55 - h.timeOfImpact : null; });
    this.m.root.visible = false; scene.add(this.m.root);
  }
  /** Se viste como diga su partida. */
  wear(a: Aspecto) { const k = JSON.stringify(a); if (k === this.look) return; this.look = k; void this.ropa.pon(a); }
  hear(b: Body | null) { if (!b) { this.to = null; this.fresh = true; return; } this.to = b; if (this.fresh || Math.hypot(b.x - this.s.x, b.z - this.s.z) > 4) { Object.assign(this.s, { x: b.x, y: b.y, z: b.z, yaw: b.yaw }); this.anim.reset(); this.fresh = false; } }
  tick(dt: number) {
    const b = this.to, s = this.s; this.t += dt; this.visible = !!b && MODES[b.mode] !== 'seat'; if (!b) return;
    const k = 0.24; s.x += (b.x + b.vx * 0.06 - s.x) * k; s.z += (b.z + b.vz * 0.06 - s.z) * k; s.y += (b.y - s.y) * 0.4; const e = wrap(b.yaw - s.yaw); s.yawRate = e * k / dt * 0.6; s.yaw = wrap(s.yaw + e * k); const v = s.speed; s.speed += (b.speed - s.speed) * 0.25; s.accel = (s.speed - v) / dt; s.vx = b.vx; s.vz = b.vz;
    const mode = MODES[b.mode] ?? 'ground'; if (mode !== s.mode) { s.mode = mode; s.modeTime = 0; } else s.modeTime += dt; if (b.lands !== s.landCount) { s.landCount = b.lands; s.landImpact = b.hit; } s.softLanding = b.soft; s.airTime = mode === 'air' ? s.airTime + dt : 0; s.carrying = b.carry; s.lookYaw = b.look; s.lookPitch = b.pitch; s.bend += (b.bend - s.bend) * 0.15;
    const near = (o: P3 | null, n: P3 | null): P3 | null => (n ? (o ? [o[0] + (n[0] - o[0]) * 0.35, o[1] + (n[1] - o[1]) * 0.35, o[2] + (n[2] - o[2]) * 0.35] : n) : null); s.handL = near(s.handL, b.L); s.handR = near(s.handR, b.R); if (!b.L && !b.R && b.gest) gesturing(s, GESTURES[b.gest] ?? '', 1, this.t, null);
  }
  draw(dt: number, ambient: number, eye?: THREE.Vector3) { this.m.root.visible = this.visible && !(eye && Math.hypot(eye.x - this.s.x, eye.z - this.s.z) < 0.42 && Math.abs(eye.y - this.s.y - 1) < 1); if (!this.visible) return; this.cara.update(dt); this.anim.update(this.s, dt); this.m.root.position.set(this.s.x, this.s.y, this.s.z); this.m.root.rotation.y = this.s.yaw; this.fx.setAmbient(ambient * 0.85); }
  /** Se sienta al volante de un coche de aquí. Devuelve cómo levantarle. */
  sienta(v: Vehiculo) { return v.sienta(this.m); }
  gone() { this.scene.remove(this.m.root); }
}
