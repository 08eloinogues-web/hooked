import * as THREE from 'three/webgpu';
import type { Difficulty, ProductionId } from '../../career/catalog';
import { G, RAPIER, groups } from '../../physics/Physics';
import type { P3 } from '../../player/PlayerController';
import type { Who } from '../Cast';
import { Dice, dice } from '../hands/Cells';
import { Production, Spot } from '../Production';
import { clamp, Stage } from '../Stage';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), UP = V(0, 1, 0);
/** A job done with the hands. No marks, no slate: the last thing you do sets off the test, and the test is the take. */
export abstract class Work extends Production {
  work = true; interest: P3[] = []; camera: Spot & { h?: number; fov?: number } = { x: 0, z: 0, yaw: 0 }; rng: Dice; sent = false; grades: { name: string; v: number }[] = []; protected shot: ((t: number, eye: THREE.Vector3, look: THREE.Vector3) => void) | null = null; protected fov = 42; private eyeV = V(); private lookV = V(); private lookS = V(); private rolled = false; closing: [Who, string] | null = null;
  constructor(h: Stage, id: ProductionId, d: Difficulty, public seed: number) {
    super(h, id, d); this.rng = dice(seed); this.direct = (cam, dt) => { if (!this.shot) return; this.shot(this.t, this.eyeV, this.lookV); if (!this.rolled) { this.rolled = true; this.lookS.copy(this.lookV); } this.lookS.lerp(this.lookV, 1 - Math.exp(-dt * 9)); cam.position.copy(this.eyeV); cam.up.set(0, 1, 0); cam.lookAt(this.lookS); cam.fov = this.fov; cam.updateProjectionMatrix(); };
  }
  get H() { return this.h.hands; }
  grade(name: string, v: number) { this.grades = this.grades.filter((g) => g.name !== name); this.grades.push({ name, v: clamp(v) }); }
  arm() { /* a job is only tested once */ }
  begin(take: number) { const g = this.grades; super.begin(take); this.grades = g; this.rolled = false; }
  protected settleUp(ok: boolean, why: string) { this.performance = this.grades.length ? this.grades.reduce((a, g) => a + g.v, 0) / this.grades.length : 0.5; this.framing = this.performance; this.end(ok, why); }
  /** Knocks, buttons and signals: one deliberate press. */
  /** seconds before the job goes ahead without you; 0 means take your time */ limit = 0; left = 0;
  protected race(sec: number, soon: () => void, late: () => void) { this.limit = this.left = Math.round(sec); let warned = false; this.h.every((dt) => { if (this.sent || !this.limit) return; this.left -= dt; const s = Math.max(0, Math.ceil(this.left)); this.clock = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (!warned && this.left < 60) { warned = true; soon(); } if (this.left <= 0) { this.left = 0; late(); } }); }
  protected button(id: string, label: string, prompt: string, at: P3, dir: P3, on: () => boolean, f: () => void, r = 0.14) { this.H.cells.on('b:' + id, () => f()); const o = this.H.point({ id, label, prompt, tool: null, mode: 'hold', at: (v) => v.set(...at), dir: (v) => v.set(...dir), r, on: () => on() && !this.H.cells.num('b:' + id), work: (_h, _t, dt) => { const v = o.v + dt * 3.2; if (v >= 1) this.H.cells.set('b:' + id, 1); return v; }, rest: () => { if (o.v < 1) o.v = 0; } }); return o; }
}

/** Paper on an easel. The text is drawn, so it can change when the director does. */
export class Board {
  private c = document.createElement('canvas'); private tex: THREE.CanvasTexture; mesh: THREE.Mesh;
  constructor(h: Stage, x: number, z: number, yaw: number) {
    h.fixture('easel', x, 0, z, yaw); this.c.width = 512; this.c.height = 640; this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8; const m = new THREE.MeshStandardNodeMaterial({ map: this.tex, roughness: 0.92 }); m.envMapIntensity = 1; const g = new THREE.Group(); g.position.set(x, 1.29, z); g.rotation.set(0, yaw, 0); this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.8), m); this.mesh.position.z = 0.03; this.mesh.rotation.x = -0.05; this.mesh.receiveShadow = true; g.add(this.mesh); h.fx.group.add(g); h.movers.push(g);
  }
  /** Struck-out lines start with a minus, handwriting with a tilde. */
  write(top: string, title: string, lines: string[], foot = '') {
    const g = this.c.getContext('2d')!; g.fillStyle = '#e9e4d8'; g.fillRect(0, 0, 512, 640); g.fillStyle = '#141414'; g.fillRect(0, 0, 512, 92); g.fillStyle = '#e9e4d8'; g.font = '700 34px "Archivo Variable", sans-serif'; g.textBaseline = 'middle'; g.fillText(top, 34, 48); g.fillStyle = '#141414'; const fit = (s: string, px: number, w: number, k: string) => { let q = px; do { g.font = `${k} ${q}px "Archivo Variable", sans-serif`; q -= 2; } while (g.measureText(s).width > 444 && q > 14); void w; }; fit(title, 68, 444, '800'); g.fillText(title, 34, 158);
    lines.forEach((l, i) => { const y = 246 + i * 62, hand = l[0] === '~', cut = l[0] === '-', s = hand || cut ? l.slice(1) : l; g.fillStyle = hand ? '#c93a1a' : cut ? '#8d887d' : '#141414'; g.save(); if (hand) { g.translate(34, y); g.rotate(-0.035); fit(s, 44, 444, 'italic 700'); g.fillText(s, 0, 0); } else { fit(s, 42, 444, '560'); g.fillText(s, 34, y); if (cut) { g.strokeStyle = '#c93a1a'; g.lineWidth = 6; g.beginPath(); g.moveTo(26, y + 4); g.lineTo(44 + g.measureText(s).width, y - 6); g.stroke(); } } g.restore(); }); if (foot) { fit(foot, 40, 444, '760'); g.fillStyle = '#141414'; g.fillRect(34, 556, 444, 3); g.fillText(foot, 34, 596); } this.tex.needsUpdate = true;
  }
}

/** The flatbed. A kinematic body, so whatever is on the deck rides on friction, straps and luck. */
export class Truck {
  static DECK = 0.92; g = new THREE.Group(); body: RAPIER.RigidBody; x: number; z: number; pitch = 0; heave = 0; v = 0; private wheels: THREE.Object3D[] = [];
  constructor(private h: Stage, x: number, z: number) {
    this.x = x; this.z = z; const s = h.studio; this.g.add(s.make('truck')); for (const [wx, wz] of [[1.55, 0.82], [1.55, -0.82], [-1.95, 0.82], [-1.95, -0.82]]) { const w = s.make('truckwheel'); w.position.set(wx, 0.38, wz); if (wz < 0) w.rotation.y = Math.PI; this.g.add(w); this.wheels.push(w); } h.fx.group.add(this.g); h.movers.push(this.g);
    const b = this.body = h.ph.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, 0, z)); h.solids.push(b); const add = (hx: number, hy: number, hz: number, px: number, py: number, pz: number) => h.ph.world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(px, py, pz).setFriction(0.75).setCollisionGroups(groups(G.WORLD, 0xffff)), b);
    add(1.775, 0.09, 1.05, -1.225, Truck.DECK - 0.09, 0); add(0.9, 0.8, 0.96, 1.62, 1.25, 0); add(0.03, 0.24, 1.05, 0.57, 1.16, 0); for (const w of this.wheels) add(0.36, 0.3, 0.12, w.position.x, 0.38, w.position.z); this.pose();
  }
  /** From the truck's own space to the room. */
  world(p: THREE.Vector3) { return p.applyQuaternion(this.g.quaternion).add(this.g.position); }
  local(p: THREE.Vector3) { return p.sub(this.g.position).applyQuaternion(_q.copy(this.g.quaternion).invert()); }
  pose() { this.g.position.set(this.x, this.heave, this.z); this.g.rotation.set(0, 0, this.pitch); this.g.updateMatrixWorld(); this.body.setNextKinematicTranslation(this.g.position); this.body.setNextKinematicRotation(this.g.quaternion); }
  drive(dx: number) { this.x += dx; for (const w of this.wheels) w.rotateZ(-dx / 0.38 * (w.rotation.y ? -1 : 1)); this.pose(); }
  on(p: THREE.Vector3) { const l = this.local(V().copy(p)); return l.x > -3.05 && l.x < 0.6 && Math.abs(l.z) < 1.1 && l.y > Truck.DECK; }
  shake(t: number) { this.h.cam.shake(t); }
}
const _q = Q();
