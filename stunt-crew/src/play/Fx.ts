import { recogeBombillas } from '../render/bombilla';
import * as THREE from 'three/webgpu';
import { smoothstep, uniform, uv } from 'three/tsl';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const Y = new THREE.Vector3(0, 1, 0), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = new THREE.Vector3();
const ACCENT = new THREE.Color(0.9, 0.16, 0.05), PAPER = new THREE.Color(0.85, 0.82, 0.76), GOOD = new THREE.Color(0.8, 0.78, 0.72);

export interface Marker { group: THREE.Group; tint(c: 'accent' | 'paper' | 'good', k?: number): void; at(x: number, y: number, z: number): void }
interface Puff { s: THREE.Sprite; o: { value: number }; v: THREE.Vector3; life: number; max: number; size: number; grow: number }
interface Spark { p: THREE.Vector3; v: THREE.Vector3; life: number }

/** Everything drawn to guide or reward the player: tape marks, warnings, water, sparks, smoke, cables. */
export class Fx {
  group = new THREE.Group(); private puffs: Puff[] = []; private sparks: Spark[] = []; private sparkMesh: THREE.InstancedMesh; private drops: THREE.InstancedMesh; private dropMat: THREE.MeshStandardNodeMaterial; private t = 0;
  constructor() {
    const sm = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(7, 3.2, 0.9) }); this.sparkMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.014, 0.014, 0.09), sm, 90); this.sparkMesh.frustumCulled = false; this.sparkMesh.visible = false; for (let i = 0; i < 90; i++) this.sparks.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0 });
    this.dropMat = new THREE.MeshStandardNodeMaterial({ color: 0x9fb4bd, roughness: 0.04, metalness: 0.0, transparent: true, opacity: 0.62 }); this.drops = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), this.dropMat, 14); this.drops.frustumCulled = false; this.drops.visible = false;
    for (let i = 0; i < 26; i++) { const o = uniform(0); const m: N = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false }); m.colorNode = uniform(new THREE.Color(0.3, 0.29, 0.28)); m.opacityNode = (smoothstep as N)(0.5, 0.02, (uv() as N).sub(0.5).length()).mul(o); const s = new THREE.Sprite(m); s.visible = false; s.renderOrder = 18; this.group.add(s); this.puffs.push({ s, o, v: new THREE.Vector3(), life: 0, max: 1, size: 1, grow: 1 }); }
    this.group.add(this.sparkMesh, this.drops); for (const o of this.group.children) this.fijo.add(o);
  }
  /** Lo que es del propio sistema y no se recoge nunca. */
  private fijo = new Set<THREE.Object3D>();
  /** Se va todo lo que alguien haya dejado puesto: antes se quedaba allí, encendido y pesando, viaje tras viaje. */
  strike() { for (const o of [...this.group.children]) if (!this.fijo.has(o)) this.group.remove(o); recogeBombillas(); this.drops.visible = false; }
  private flatMat() { const c = uniform(PAPER.clone()), k = uniform(0.9); const m: N = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }); m.colorNode = c; m.opacityNode = k; m.polygonOffset = true; m.polygonOffsetFactor = -4; m.polygonOffsetUnits = -4; return { m: m as THREE.Material, c, k }; }
  private marker(build: (add: (w: number, d: number, x: number, z: number, r?: number) => void) => void): Marker {
    const { m, c, k } = this.flatMat(), group = new THREE.Group(); build((w, d, x, z, r = 0) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); q.position.set(x, 0, z); q.rotation.y = r; q.renderOrder = 3; group.add(q); }); this.group.add(group);
    return { group, tint: (n, a = 0.9) => { c.value.copy(n === 'accent' ? ACCENT : n === 'good' ? GOOD : PAPER); k.value = a; }, at: (x, y, z) => group.position.set(x, y + 0.012, z) };
  }
  /** Corner brackets, like tape around a prop's position. */
  corners(w: number, d: number) { return this.marker((add) => { const l = Math.min(w, d) * 0.3, t = 0.035; for (const x of [-1, 1]) for (const z of [-1, 1]) { add(l, t, x * (w / 2 - l / 2), z * d / 2); add(t, l, x * w / 2, z * (d / 2 - l / 2)); } }); }
  /** A mark on the floor. */
  tee() { return this.marker((add) => { add(0.42, 0.055, 0, 0.14); add(0.055, 0.34, 0, -0.03); }); }
  cross() { return this.marker((add) => { add(0.5, 0.06, 0, 0, Math.PI / 4); add(0.5, 0.06, 0, 0, -Math.PI / 4); }); }
  ring(r: number): Marker { const { m, c, k } = this.flatMat(); const group = new THREE.Group(); const q = new THREE.Mesh(new THREE.RingGeometry(r * 0.9, r, 48).rotateX(-Math.PI / 2), m); q.renderOrder = 3; group.add(q); this.group.add(group); return { group, tint: (n, a = 0.9) => { c.value.copy(n === 'accent' ? ACCENT : PAPER); k.value = a; }, at: (x, y, z) => group.position.set(x, y + 0.014, z) }; }

  /** Water falling from a to b under gravity. Call every frame it runs. */
  pour(a: THREE.Vector3, b: THREE.Vector3, flow: number, vx = 0, vz = 0) {
    const n = 10; this.drops.visible = flow > 0.02; if (!this.drops.visible) return; const drop = Math.max(0.03, a.y - b.y), T = Math.sqrt((2 * drop) / 9.8); const at = (u: number, o: THREE.Vector3) => { const t = u * T; return o.set(a.x + vx * t + (b.x - a.x - vx * T) * u, a.y - 4.9 * t * t, a.z + vz * t + (b.z - a.z - vz * T) * u); };
    for (let i = 0; i < 14; i++) {
      if (i < n) { at(i / n, _a); at((i + 1) / n, _b); const l = _d.subVectors(_b, _a).length(); _q.setFromUnitVectors(Y, _d.divideScalar(l)); const r = (0.006 + 0.011 * flow) * (1 - 0.35 * (i / n)) * (1 + 0.16 * Math.sin(this.t * 40 + i * 1.9)); _m.compose(_a.lerp(_b, 0.5), _q, _s.set(r, l * 1.04, r)); }
      else { const h = (this.t * 3 + i * 0.31) % 1, an = i * 2.1 + Math.floor(this.t * 3 + i * 0.31) * 1.7; _m.compose(_a.set(b.x + Math.cos(an) * h * 0.09, b.y + 0.03 + h * (1 - h) * 0.25 * flow, b.z + Math.sin(an) * h * 0.09), _q.identity(), _s.set(0.006, 0.012, 0.006)); }
      this.drops.setMatrixAt(i, _m);
    }
    this.drops.instanceMatrix.needsUpdate = true; this.pourT = 0.05;
  }
  private pourT = 0;
  smoke(x: number, y: number, z: number, o: { n?: number; size?: number; rise?: number; spread?: number; life?: number; dark?: number; k?: number } = {}) {
    for (let i = 0; i < (o.n ?? 4); i++) { const p = this.puffs.reduce((a, b) => (b.life < a.life ? b : a)); const sp = o.spread ?? 0.4; p.s.position.set(x + (Math.random() - 0.5) * sp, y + (Math.random() - 0.3) * sp, z + (Math.random() - 0.5) * sp); p.v.set((Math.random() - 0.5) * sp * 1.6, (o.rise ?? 0.6) * (0.5 + Math.random()), (Math.random() - 0.5) * sp * 1.6); p.max = p.life = (o.life ?? 1.6) * (0.7 + Math.random() * 0.6); p.size = (o.size ?? 0.6) * (0.7 + Math.random() * 0.6); p.grow = 1.5; const g = o.dark ?? 0.3; ((p.s.material as N).colorNode.value as THREE.Color).setRGB(g, g * 0.97, g * 0.93); (p as N).k = o.k ?? 0.42; p.s.visible = true; }
  }
  spark(x: number, y: number, z: number, n = 24, power = 4) { let k = 0; for (const s of this.sparks) if (s.life <= 0 && k < n) { k++; s.p.set(x, y, z); const a = Math.random() * 6.28, e = Math.random() * 1.4 - 0.2; s.v.set(Math.cos(a) * Math.cos(e), Math.sin(e) + 0.4, Math.sin(a) * Math.cos(e)).multiplyScalar(power * (0.4 + Math.random())); s.life = 0.35 + Math.random() * 0.7; } }
  update(dt: number) {
    this.t += dt; if (this.pourT > 0) this.pourT -= dt; else this.drops.visible = false;
    let any = false; this.sparks.forEach((s, i) => { if (s.life > 0) { any = true; s.life -= dt; s.v.y -= 11 * dt; s.p.addScaledVector(s.v, dt); if (s.p.y < 0.01) { s.p.y = 0.01; s.v.y *= -0.35; s.v.x *= 0.6; s.v.z *= 0.6; } _m.compose(s.p, _q.setFromUnitVectors(_a.set(0, 0, 1), _b.copy(s.v).normalize()), _s.setScalar(Math.min(1, s.life * 3))); } else _m.makeScale(0, 0, 0); this.sparkMesh.setMatrixAt(i, _m); }); this.sparkMesh.visible = any; this.sparkMesh.instanceMatrix.needsUpdate = true;
    for (const p of this.puffs) { if (p.life <= 0) { if (p.s.visible) p.s.visible = false; continue; } p.life -= dt; const u = 1 - p.life / p.max; p.v.multiplyScalar(1 - dt * 1.4); p.s.position.addScaledVector(p.v, dt); p.s.scale.setScalar(p.size * (1 + u * p.grow)); p.o.value = Math.min(1, u * 8) * (1 - u) * (1 - u) * ((p as N).k ?? 0.42); }
  }
  remove(m: { group: THREE.Object3D }) { this.group.remove(m.group); }
}

/** A slack cable between two points: verlet, drawn as instanced segments. */
export class Cable {
  mesh: THREE.InstancedMesh; private p: THREE.Vector3[] = []; private o: THREE.Vector3[] = []; private seg: number; private rest = 0;
  constructor(mat: THREE.Material, length: number, private n = 26, r = 0.012) { this.seg = length / n; this.mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(r, r, 1, 7, 1, true), mat, n); this.mesh.frustumCulled = false; this.mesh.castShadow = true; }
  lay(a: THREE.Vector3, b: THREE.Vector3) { this.p = []; this.o = []; for (let i = 0; i <= this.n; i++) { const u = i / this.n; const v = new THREE.Vector3().lerpVectors(a, b, u); v.x += Math.sin(u * 9) * 0.25 * Math.sin(u * Math.PI); v.z += Math.cos(u * 7) * 0.25 * Math.sin(u * Math.PI); v.y = Math.max(0.015, v.y); this.p.push(v); this.o.push(v.clone()); } this.rest = 0; }
  update(a: THREE.Vector3, b: THREE.Vector3, dt: number, floor = 0.014) {
    if (!this.p.length) this.lay(a, b); const P = this.p, still = P[0].distanceToSquared(a) + P[this.n].distanceToSquared(b) < 1e-6; this.rest = still ? this.rest + dt : 0; if (this.rest > 2) return; dt = Math.min(dt, 1 / 30);
    for (let i = 0; i <= this.n; i++) { const q = P[i], o = this.o[i]; const fr = q.y <= floor + 0.002 ? 0.55 : 0.985; const x = (q.x - o.x) * fr, y = (q.y - o.y) * 0.985, z = (q.z - o.z) * fr; o.copy(q); q.x += x; q.y += y - 9.8 * dt * dt; q.z += z; if (q.y < floor) q.y = floor; }
    for (let k = 0; k < 14; k++) { P[0].copy(a); P[this.n].copy(b); for (let i = 0; i < this.n; i++) { const d = _d.subVectors(P[i + 1], P[i]), l = d.length() || 1e-5, e = (l - this.seg) / l * 0.5; if (l > this.seg) { P[i].addScaledVector(d, e); P[i + 1].addScaledVector(d, -e); } } }
    P[0].copy(a); P[this.n].copy(b); this.draw();
  }
  private draw() { for (let i = 0; i < this.n; i++) { const a = this.p[i], b = this.p[i + 1], l = _d.subVectors(b, a).length() || 1e-4; _m.compose(_a.addVectors(a, b).multiplyScalar(0.5), _q.setFromUnitVectors(Y, _d.divideScalar(l)), _s.set(1, l * 1.05, 1)); this.mesh.setMatrixAt(i, _m); } this.mesh.instanceMatrix.needsUpdate = true; }
  get length() { return this.seg * this.n; }
}
