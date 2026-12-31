import * as THREE from 'three/webgpu';
import { Contract, contract, Difficulty, DIFFICULTY, ProductionId } from '../org/catalog';
import type { Outcome } from '../org/org';
import type { Command, P3, PlayerState } from '../player/PlayerController';
import type { Prompt } from '../game/state';
import type { Who } from './Cast';
import { clamp, Stage, Station, Task, wrap } from './Stage';

export interface Spot { x: number; z: number; yaw: number }
export interface Frame { x: number; y: number; z: number; yaw: number; pitch: number; fov: number }

/** Una cámara de vigilancia: caja, visera, lente y un piloto rojo. */
function eye() { const g = new THREE.Group(), m = (c: number, r = 0.5, k = 0.2) => new THREE.MeshStandardNodeMaterial({ color: c, roughness: r, metalness: k }), add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; }; const cream = m(0xb9b4a8), dark = m(0x0d0d0f, 0.3); add(new THREE.CylinderGeometry(0.035, 0.045, 0.12, 16), dark, 0, 0.05, 0); add(new THREE.BoxGeometry(0.13, 0.12, 0.34), cream, 0, 0.17, 0); add(new THREE.BoxGeometry(0.16, 0.012, 0.42), cream, 0, 0.238, 0.05); add(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 24).rotateX(Math.PI / 2), dark, 0, 0.17, 0.19); add(new THREE.CylinderGeometry(0.03, 0.03, 0.006, 24).rotateX(Math.PI / 2), m(0x101c30, 0.05, 0.6), 0, 0.17, 0.216); add(new THREE.SphereGeometry(0.008, 10, 8), new THREE.MeshBasicNodeMaterial({ color: 0xff2a12 }), 0.045, 0.21, 0.172); return g; }

/** One contract, playable. Subclasses build the set, reset it for each take, and judge what happens. */
export abstract class Production {
  c: Contract; ease: number; t = 0; ok = false; over = false; why = ''; goals: Record<string, boolean> = {}; performance = 1; damage = 0; accidents = 0; clock = ''; hud: Prompt[] = []; meter: { label: string; v: number; lo?: number; hi?: number } | null = null; take = 0;
  abstract start: Spot; abstract camera: Spot & { h?: number; fov?: number }; abstract crew: Record<Who, Spot>;
  /** where the performer arrives, if not beside the camera */
  entry: Spot | null = null;
  /** what the camera ought to see */
  abstract interest: P3[];
  /** done with the hands: no slate, no second take */
  work = false; closing: [Who, string] | null = null; seed = 1;
  intro: [Who, string][] = []; frame: Frame | null = null; framing = 0; private used = 0;
  constructor(public h: Stage, id: ProductionId, public difficulty: Difficulty) { this.c = contract(id); this.ease = DIFFICULTY[difficulty].ease; }
  /** Set pieces, props and the preparation list. */
  abstract build(): void;
  /** Put everything in its opening position. Runs before every take, on a freshly restored set. */
  abstract arm(): void;
  /** Action. */
  go() {}
  abstract run(dt: number, c: Command): void;
  /** Called with the command before the player moves, during a take. */
  drive(c: Command): Command { return c; }
  after(_dt: number) {}
  render(_k: number, _dt: number) {}
  chase: ((cam: THREE.PerspectiveCamera, dt: number) => void) | null = null;
  /** a view the production chooses for someone on foot, while it is set */
  direct: ((cam: THREE.PerspectiveCamera, dt: number) => void) | null = null;
  /** how far playback may pan off the frame, in radians */
  slack = 0.22;
  clip(): [number, number] { return [Math.max(0, this.t - 13), this.t + 1.2]; }
  /** what the view follows */
  subject(s: PlayerState): P3 { return [s.x, s.y + 1.1, s.z]; }
  /** Clears the picture camera's own body out of the picture. */
  hideRig: (on: boolean) => void = () => {};
  dispose() {}
  look?(dx: number): void;
  /** seconds of warning, longer with a radio */
  lead(base: number) { return base * this.ease + (this.h.has('radio') ? 0.6 : 0); }

  begin(take: number) { this.take = take; this.t = 0; this.ok = this.over = false; this.why = ''; this.performance = 1; this.damage = this.accidents = 0; this.goals = {}; this.clock = ''; this.hud = []; this.meter = null; this.arm(); }
  /** The take is over. The first call wins. */
  end(ok: boolean, why: string) { if (this.over) return; this.over = true; this.ok = ok; this.why = why; }
  accident(cost = 0, n = 1) { this.accidents += n; this.damage += cost; }
  outcome(takes: number): Outcome { return { ok: this.ok, goals: this.goals, performance: clamp(this.performance), framing: this.framing, time: this.t, takes, damage: this.damage, accidents: this.accidents }; }

  // ------------------------------------------------------------------ framing the shot
  score(f: Frame): { score: number; hint: string } {
    const cam = this.probe; cam.position.set(f.x, f.y, f.z); cam.rotation.set(f.pitch, f.yaw + Math.PI, 0, 'YXZ'); cam.fov = f.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); let inside = 0, x0 = 9, x1 = -9, y0 = 9, y1 = -9; const v = new THREE.Vector3();
    for (const p of this.interest) { v.set(...p).project(cam); if (v.z < 1 && Math.abs(v.x) < 0.94 && Math.abs(v.y) < 0.92) inside++; if (v.z < 1) { x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } else x1 = 9; }
    const cover = inside / this.interest.length, size = Math.max((x1 - x0) / 2, (y1 - y0) / 1.7), cx = (x0 + x1) / 2; const fill = clamp(size / 0.6), centre = clamp(1.2 - Math.abs(cx) * 1.3); const score = clamp(cover * cover * (0.55 + 0.3 * fill + 0.15 * centre));
    return { score, hint: cover < 1 ? (cover < 0.4 ? 'Busca la calle' : 'Falta parte de la calle') : fill < 0.8 ? 'Demasiado lejos' : centre < 0.75 ? 'Descentrada' : 'Lo ve todo' };
  }
  private probe = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 400);
  /** The camera on its tripod: a station like any other, except that you look through it. */
  /** `desk` puts the controls somewhere other than the camera itself. */
  protected finderStation: Station | null = null;
  protected cameraJob(desk?: Spot): Task {
    const h = this.h, c = this.camera, H = c.h ?? 1.35; const legs = h.fixture('hero', c.x, 0, c.z, c.yaw); legs.scale.y = H / 1.35; const head = eye(); head.position.set(c.x, H, c.z); h.fx.group.add(head); h.movers.push(head); h.solid(c.x, 0.6, c.z, 0.22, 0.6, 0.22); const f: Frame = this.frame = { x: c.x, y: H + 0.16, z: c.z, yaw: c.yaw + 0.42, pitch: 0.12, fov: c.fov ?? 40 }; let slide = 0, locked = false; const rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw);
    const place = () => { f.x = c.x - rx * slide; f.z = c.z - rz * slide; head.position.set(f.x, H, f.z); legs.position.set(f.x, 0, f.z); head.rotation.set(-f.pitch, f.yaw, 0, 'YXZ'); }; place(); this.framing = 0.2; this.hideRig = (on) => { head.scale.setScalar(on ? 1e-4 : 1); legs.scale.set(on ? 1e-4 : 1, on ? 1e-4 : H / 1.35, on ? 1e-4 : 1); };
    const st: Station & { view: boolean } = { view: true, get x() { return desk ? desk.x : f.x - Math.sin(c.yaw) * 0.8; }, get z() { return desk ? desk.z : f.z - Math.cos(c.yaw) * 0.8; }, yaw: desk ? desk.yaw : c.yaw, label: desk ? 'Abrir la cámara' : 'Mirar por la cámara', reach: 1.3, enabled: () => true, step: (k) => { this.used += 1 / 60; f.yaw = c.yaw + clamp(wrap(f.yaw - c.yaw) - k.aimX * 0.0011 * (f.fov / 45), -1.3, 1.3); f.pitch = clamp(f.pitch - k.aimY * 0.0011 * (f.fov / 45), -0.6, 0.7); f.fov = clamp(f.fov - k.lift * 0.35, 18, 62); slide = clamp(slide + clamp(k.turn, -0.13, 0.13) * 0.14, -2.4, 2.4); place(); const s = this.score(f); this.framing = s.score; this.finder = s; if (desk) return false; const g = h.p, sn = Math.sin(f.yaw), cs = Math.cos(f.yaw); g.handR = [f.x - sn * 0.28 - cs * 0.12, H + 0.02, f.z - cs * 0.28 + sn * 0.12]; g.handL = [f.x - sn * 0.1 + cs * 0.16, H + 0.12, f.z - cs * 0.1 - sn * 0.16]; g.bend = 0.12; return false; }, end: () => { this.finder = null; if (this.used > 0.6) { locked = true; h.audio.clunk(0.6); } }, hints: () => [], camera: (cam) => { cam.position.set(f.x, f.y, f.z); cam.rotation.set(f.pitch, f.yaw + Math.PI, 0, 'YXZ'); cam.fov = f.fov; cam.updateProjectionMatrix(); head.visible = false; } };
    h.every(() => { if (h.at !== st) head.visible = true; }); h.stations.push(st); this.finderStation = st;
    return { id: 'camera', text: 'Orientar la cámara de vigilancia', done: () => locked, count: () => (locked ? Math.round(this.framing * 100) + '%' : ''), spot: () => (desk ? [desk.x, 1.4, desk.z] : [f.x, H + 0.4, f.z]), finish: () => { const [a, b] = this.best(f, c); f.yaw = a; f.pitch = b; f.fov = 50; place(); this.framing = this.score(f).score; locked = true; } };
  }
  private best(_f: Frame, c: Spot & { h?: number }): [number, number] { let x = 0, y = 0, z = 0; for (const p of this.interest) { x += p[0]; y += p[1]; z += p[2]; } const n = this.interest.length; x = x / n - c.x; y = y / n - (c.h ?? 1.35) - 0.16; z = z / n - c.z; return [Math.atan2(x, z), Math.atan2(y, Math.hypot(x, z))]; }
  finder: { score: number; hint: string } | null = null;
}
