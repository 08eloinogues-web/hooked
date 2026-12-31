import * as THREE from 'three/webgpu';

interface Pieza { p: THREE.Vector3; v: THREE.Vector3; q: THREE.Quaternion; w: THREE.Vector3; s: number; t: number; suelo: (x: number, z: number) => number; hoja: boolean; quieto: boolean; toca: (() => void) | null }
export interface Suelta { v?: [number, number, number]; s?: number; t?: number; suelo: (x: number, z: number) => number; /** planea al caer, como una hoja */ hoja?: boolean; toca?: () => void }
const _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _a = new THREE.Vector3();
/** Cosas pequeñas que caen, botan y se quedan: terrones, hojas secas, esquirlas. Se dibujan todas de una vez. */
export class Trozos {
  mesh: THREE.InstancedMesh; private l: Pieza[] = []; private i = 0;
  constructor(geo: THREE.BufferGeometry, mat: THREE.Material, private n: number) { const m = (this.mesh = new THREE.InstancedMesh(geo, mat, n)); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.visible = false; _m.makeScale(0, 0, 0); for (let i = 0; i < n; i++) m.setMatrixAt(i, _m); }
  get vivos() { return this.l.filter((o) => o && o.t > 0).length; }
  get quietos() { return this.l.filter((o) => o && o.t > 0 && o.quieto).length; }
  suelta(p: THREE.Vector3, o: Suelta) { const r = Math.random, k = this.i++ % this.n; this.l[k] = { p: p.clone(), v: new THREE.Vector3(...(o.v ?? [0, 0, 0])), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)), w: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(o.hoja ? 5 : 22), s: o.s ?? 1, t: o.t ?? 14, suelo: o.suelo, hoja: !!o.hoja, quieto: false, toca: o.toca ?? null }; this.mesh.visible = true; }
  tick(dt: number) {
    if (!this.mesh.visible) return; let hay = false;
    for (let k = 0; k < this.l.length; k++) {
      const o = this.l[k]; if (!o || o.t <= 0) continue; o.t -= dt; hay = true;
      if (!o.quieto) {
        if (o.hoja) { const c = Math.exp(-dt * 3.2); o.v.x = o.v.x * c + Math.sin(o.t * 5.1) * dt * 1.5; o.v.z = o.v.z * c + Math.cos(o.t * 4.3) * dt * 1.1; o.v.y = Math.max(-0.85, o.v.y - 5 * dt); } else o.v.y -= 9.8 * dt;
        o.p.addScaledVector(o.v, dt); const y = o.suelo(o.p.x, o.p.z) + 0.004 * o.s; if (o.p.y < y) { o.p.y = y; if (o.toca) { o.toca(); o.toca = null; } if (o.hoja || o.v.y > -0.5) { o.quieto = true; } else { o.v.y *= -0.3; o.v.x *= 0.55; o.v.z *= 0.55; o.w.multiplyScalar(0.5); } }
        const l = o.w.length() * dt; if (l > 1e-5) o.q.premultiply(_q.setFromAxisAngle(_a.copy(o.w).normalize(), l)); if (o.quieto && o.hoja) { _a.set(0, 1, 0).applyQuaternion(o.q); o.q.premultiply(_q.setFromUnitVectors(_a, _s.set(0, 1, 0))); }
      }
      const e = o.s * Math.min(1, Math.max(0, o.t) * 1.6); _m.compose(o.p, o.q, _s.setScalar(e)); this.mesh.setMatrixAt(k, _m);
    }
    this.mesh.instanceMatrix.needsUpdate = true; if (!hay) this.mesh.visible = false;
  }
}
/** Un terrón o una esquirla: un canto irregular. */
export function canto(r: number, alarga = 1) { const g = new THREE.IcosahedronGeometry(r, 0), p = g.attributes.position; const h = (x: number, y: number, z: number) => { const v = Math.sin(x * 9e3 + y * 7e3 + z * 5e3) * 43.7; return v - Math.floor(v); }; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.7 + h(Math.round(x * 1e4), Math.round(y * 1e4), Math.round(z * 1e4)) * 0.5; p.setXYZ(i, x * k, y * k * alarga, z * k); } g.computeVertexNormals(); return g; }
