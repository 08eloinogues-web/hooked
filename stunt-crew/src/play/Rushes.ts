import * as THREE from 'three/webgpu';
import type { Props } from '../physics/Props';
import type { PlayerState } from '../player/PlayerController';

interface PropMove { f: number; kind: string; slot: number; p: THREE.Vector3 | null; q: THREE.Quaternion | null }
interface Frame { m: Float32Array }
const EVERY = 2, _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _a = new THREE.Vector3(), _b = new THREE.Quaternion();
const copy = (s: PlayerState): PlayerState => ({ ...s, handL: s.handL && [...s.handL], handR: s.handR && [...s.handR] });

/** Records a take as plain data, then plays it back through the camera the player set up. */
export class Rushes {
  recording = false; length = 0; private tick = 0; private people: PlayerState[][] = []; private objects: THREE.Object3D[] = []; private frames: Frame[] = []; private moves: PropMove[] = []; private start: { kind: string; slot: number; p: THREE.Vector3; q: THREE.Quaternion }[] = []; private cues: { f: number; run: () => void }[] = []; private cursor = 0; private cueAt = 0; private touched = new Map<string, [string, number]>(); private live: { vis: boolean; p: THREE.Vector3; q: THREE.Quaternion }[] = [];
  constructor(private props: Props) {}
  begin(objects: THREE.Object3D[]) {
    this.recording = true; this.tick = 0; this.length = 0; this.people = []; this.frames = []; this.moves = []; this.cues = []; this.touched.clear(); this.objects = objects; this.start = this.props.poses();
    this.props.onWrite = (kind, slot, p, q) => { if (!this.recording) return; this.moves.push({ f: Math.floor(this.tick / EVERY), kind, slot, p: p && p.clone(), q: q && q.clone() }); this.touched.set(kind + slot, [kind, slot]); };
  }
  /** Fixtures that turn up mid-take. */
  track(o: THREE.Object3D) { if (this.recording && !this.objects.includes(o)) this.objects.push(o); }
  /** Something that should happen again on playback: a burst of smoke, a bang. */
  cue(run: () => void) { if (this.recording) this.cues.push({ f: Math.floor(this.tick / EVERY), run }); }
  sample(people: PlayerState[]) {
    if (!this.recording) return; if (this.tick++ % EVERY) return; if (this.frames.length > 30 * 100) { this.stop(); return; }
    this.people.push(people.map(copy)); const m = new Float32Array(this.objects.length * 8); this.objects.forEach((o, i) => { m.set([o.position.x, o.position.y, o.position.z, o.quaternion.x, o.quaternion.y, o.quaternion.z, o.quaternion.w, o.visible ? 1 : 0], i * 8); }); this.frames.push({ m }); this.length = (this.frames.length * EVERY) / 60;
  }
  stop() { this.recording = false; this.props.onWrite = null; }
  open() { this.cursor = 0; this.cueAt = 0; this.live = this.objects.map((o) => ({ vis: o.visible, p: o.position.clone(), q: o.quaternion.clone() })); for (const [k, s] of this.touched.values()) this.props.show(k, s, null, null); for (const o of this.start) this.props.show(o.kind, o.slot, o.p, o.q); }
  /** Pose everything for time t; returns the people to draw. */
  seek(t: number): PlayerState[] | null {
    const n = this.frames.length; if (!n) return null; const x = Math.min(n - 1, (t * 60) / EVERY), i = Math.floor(x), k = x - i, a = this.frames[i], b = this.frames[Math.min(n - 1, i + 1)];
    while (this.cursor < this.moves.length && this.moves[this.cursor].f <= i) { const m = this.moves[this.cursor++]; this.props.show(m.kind, m.slot, m.p, m.q); } while (this.cueAt < this.cues.length && this.cues[this.cueAt].f <= i) this.cues[this.cueAt++].run();
    this.objects.forEach((o, j) => { const u = j * 8; if (u + 7 >= a.m.length) { o.visible = false; return; } _p.fromArray(a.m, u); _q.fromArray(a.m, u + 3); if (u + 7 < b.m.length) { _p.lerp(_a.fromArray(b.m, u), k); _q.slerp(_b.fromArray(b.m, u + 3), k); } o.position.copy(_p); o.quaternion.copy(_q); o.visible = a.m[u + 7] > 0.5; });
    const A = this.people[i], B = this.people[Math.min(n - 1, i + 1)]; return A.map((s, j) => { const q = B[j] ?? s, dy = Math.atan2(Math.sin(q.yaw - s.yaw), Math.cos(q.yaw - s.yaw)); return { ...s, x: s.x + (q.x - s.x) * k, y: s.y + (q.y - s.y) * k, z: s.z + (q.z - s.z) * k, yaw: s.yaw + dy * k }; });
  }
  /** Put the present back. */
  close() { this.objects.forEach((o, i) => { const l = this.live[i]; if (!l) return; o.visible = l.vis; o.position.copy(l.p); o.quaternion.copy(l.q); }); for (const [k, s] of this.touched.values()) this.props.show(k, s, null, null); for (const o of this.start) this.props.show(o.kind, o.slot, null, null); this.props.refresh(); }
}
