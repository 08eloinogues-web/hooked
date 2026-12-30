import * as THREE from 'three/webgpu';
import { smooth } from '../player/pose';

/** Camera setups for the screens that sit over the studio. `shift` moves the subject right, clear of the text column. */
export interface Shot { pos: [number, number, number]; look: [number, number, number]; fov: number; focus: number; shift: number }
export const SHOTS = {
  cover: { pos: [-12.6, 1.55, 9.7], look: [2.4, 2.75, -6.0], fov: 46, focus: 8.6, shift: 0.1 },
  menu: { pos: [-11.2, 1.5, 7.6], look: [1.0, 2.1, -6.4], fov: 40, focus: 6, shift: 0.15 },
  settings: { pos: [-10.0, 2.1, 8.6], look: [4.0, 2.4, -6.0], fov: 38, focus: 6.6, shift: 0.19 },
} satisfies Record<string, Shot>;

interface Pose { p: THREE.Vector3; q: THREE.Quaternion; fov: number; focus: number; shift: number }
const mk = (): Pose => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 46, focus: 9, shift: 0 });
const M = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), L = new THREE.Vector3();

/** Moves between shots, and hands over to (or takes over from) the gameplay camera without a cut. */
export class ShotCamera {
  private from = mk(); private to = mk(); private now = mk(); private k = 1; private dur = 1; private t = 0; name: keyof typeof SHOTS = 'cover'; focus = 9; shift = 0;
  private read(n: keyof typeof SHOTS, o: Pose) { const s: Shot = SHOTS[n]; o.p.set(...s.pos); o.q.setFromRotationMatrix(M.lookAt(o.p, L.set(...s.look), UP)); o.fov = s.fov; o.focus = s.focus; o.shift = s.shift; return o; }
  private copy(a: Pose, b: Pose) { a.p.copy(b.p); a.q.copy(b.q); a.fov = b.fov; a.focus = b.focus; a.shift = b.shift; }
  cut(n: keyof typeof SHOTS) { this.name = n; this.read(n, this.to); this.copy(this.from, this.to); this.copy(this.now, this.to); this.k = 1; }
  go(n: keyof typeof SHOTS, dur: number) { this.copy(this.from, this.now); this.name = n; this.read(n, this.to); this.k = 0; this.dur = dur; }
  /** Start from wherever the gameplay camera is. */
  capture(cam: THREE.PerspectiveCamera) { this.now.p.copy(cam.position); this.now.q.copy(cam.quaternion); this.now.fov = cam.fov; this.now.shift = 0; }
  update(dt: number, cam: THREE.PerspectiveCamera) {
    this.t += dt; this.k = Math.min(1, this.k + dt / this.dur); const e = smooth(smooth(this.k) * 0.5 + this.k * 0.5), n = this.now; n.p.lerpVectors(this.from.p, this.to.p, e); n.q.slerpQuaternions(this.from.q, this.to.q, e); n.fov = this.from.fov + (this.to.fov - this.from.fov) * e; n.focus = this.from.focus + (this.to.focus - this.from.focus) * e; n.shift = this.from.shift + (this.to.shift - this.from.shift) * e;
    // slow dolly drift: enough parallax to feel the depth of the room
    const t = this.t; cam.position.copy(n.p); cam.quaternion.copy(n.q); cam.translateX(Math.sin(t * 0.11) * 0.34); cam.translateY(Math.sin(t * 0.083 + 1) * 0.09); cam.translateZ(Math.sin(t * 0.067 + 2) * 0.22); cam.rotateY(Math.sin(t * 0.11) * 0.022); cam.rotateX(Math.sin(t * 0.21) * 0.002); cam.fov = n.fov; this.focus = n.focus; this.shift = n.shift;
  }
}
