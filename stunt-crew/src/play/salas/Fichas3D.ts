import * as THREE from 'three/webgpu';
import { estampa, letra, lienzo } from './Obra';
import { liso } from '../../world/Interiores';
export const VALORES = [5, 25, 100, 500] as const; const COLOR = ['#8e1f1f', '#1f5a34', '#17181c', '#4a2668'];
let geo: THREE.CylinderGeometry | null = null; const mats: THREE.Material[][] = [];
/** Una ficha de verdad: canto con muescas y su valor en las dos caras. */
export function ficha(i: number) {
  geo ??= new THREE.CylinderGeometry(0.0215, 0.0215, 0.0062, 28); if (!mats[i]) { const cara = lienzo(128, 128, (c, w) => { c.fillStyle = COLOR[i]; c.fillRect(0, 0, w, w); c.fillStyle = '#e9e2d0'; for (let k = 0; k < 8; k++) { c.save(); c.translate(w / 2, w / 2); c.rotate((k * Math.PI) / 4); c.fillRect(-7, -w / 2, 14, 14); c.restore(); } c.beginPath(); c.arc(w / 2, w / 2, w * 0.3, 0, 7); c.fill(); c.strokeStyle = COLOR[i]; c.lineWidth = 3; c.beginPath(); c.arc(w / 2, w / 2, w * 0.26, 0, 7); c.stroke(); letra(c, String(VALORES[i]), w / 2, w / 2 + 2, VALORES[i] > 99 ? 32 : 42, COLOR[i], { f: '900' }); }), canto = lienzo(256, 16, (c, w, h) => { c.fillStyle = COLOR[i]; c.fillRect(0, 0, w, h); c.fillStyle = '#e9e2d0'; for (let k = 0; k < 8; k++) c.fillRect(k * 32 + 8, 0, 14, h); }); mats[i] = [estampa(canto, 0, 0.45), estampa(cara, 0, 0.45), estampa(cara, 0, 0.45)]; } const m = new THREE.Mesh(geo, mats[i]); m.castShadow = true; m.receiveShadow = true; m.userData.propia = false; return m;
}
/** Un montón que suma `n`, con las fichas más grandes debajo. */
export function monton(g: THREE.Object3D, n: number, x: number, y: number, z: number, max = 20) { let q = 0; for (let i = 3; i >= 0 && q < max; i--) while (n >= VALORES[i] && q < max) { const f = ficha(i); f.position.set(x + Math.sin(q * 7.3) * 0.0012, y + 0.0031 + q * 0.0063, z + Math.cos(q * 5.1) * 0.0012); f.rotation.y = q * 1.7; g.add(f); n -= VALORES[i]; q++; } return q; }
export const limpio = (g: THREE.Object3D) => { for (const c of [...g.children]) c.removeFromParent(); };
/** Un tirador sencillo de mallas que se mueven. */
export const pieza = (g: THREE.BufferGeometry, c: number, r = 0.4, metal = 0) => { const k = [c, r, metal].join(); let m = CACHE.get(k); if (!m) { m = liso(c, r) as THREE.MeshStandardNodeMaterial; (m as THREE.MeshStandardNodeMaterial).metalness = metal; CACHE.set(k, m); } const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
const CACHE = new Map<string, THREE.Material>();

/** Algo que va de un sitio a otro por el aire y avisa al llegar. */
interface Va { o: THREE.Object3D; de: THREE.Vector3; a: THREE.Vector3; t: number; dura: number; alto: number; gira: number; fin?: () => void }
export class Vuelos {
  private L: Va[] = [];
  manda(o: THREE.Object3D, a: [number, number, number], dura = 0.32, alto = 0.12, espera = 0, fin?: () => void, gira = 0) { this.L = this.L.filter((v) => v.o !== o); this.L.push({ o, de: o.position.clone(), a: new THREE.Vector3(...a), t: -espera, dura, alto, gira, fin }); }
  tick(dt: number) { if (!this.L.length) return; const H: Va[] = []; for (const v of this.L) { v.t += dt; if (v.t <= 0) continue; const k = Math.min(1, v.t / v.dura), e = k * k * (3 - 2 * k); v.o.position.lerpVectors(v.de, v.a, e); v.o.position.y += Math.sin(k * Math.PI) * v.alto; if (v.gira) v.o.rotation.y = e * v.gira; if (k >= 1) H.push(v); } if (H.length) { this.L = this.L.filter((v) => !H.includes(v)); for (const v of H) v.fin?.(); } }
  get n() { return this.L.length; }
  /** Lo que estuviera en el aire llega ya. */ acaba() { const L = this.L; this.L = []; for (const v of L) { v.o.position.copy(v.a); v.fin?.(); } }
}
/** Un chorro de monedas que salta, rebota y se queda. */
export class Monedas {
  private m: THREE.InstancedMesh; private P: { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; w: number; vivo: number }[] = []; private M = new THREE.Matrix4(); private Q = new THREE.Quaternion(); private U = new THREE.Vector3(1, 1, 1); private k = 0;
  constructor(g: THREE.Object3D, private suelo: number, private n = 40) { const o = pieza(new THREE.CylinderGeometry(0.017, 0.017, 0.003, 18), 0xe2b24a, 0.25, 0.95); this.m = new THREE.InstancedMesh(o.geometry, o.material as THREE.Material, n); this.m.frustumCulled = false; this.m.count = 0; g.add(this.m); }
  suelta(k: number, x: number, y: number, z: number, vz: number, vy = 1.3) { for (let i = 0; i < k; i++) { const q = { p: new THREE.Vector3(x + (Math.random() - 0.5) * 0.16, y, z), v: new THREE.Vector3((Math.random() - 0.5) * 0.9, vy * (0.6 + Math.random() * 0.7), vz * (0.5 + Math.random() * 0.8)), r: new THREE.Euler(Math.random() * 6, Math.random() * 6, 0), w: 6 + Math.random() * 12, vivo: -i * 0.035 }; if (this.P.length < this.n) this.P.push(q); else this.P[this.k++ % this.n] = q; } }
  tick(dt: number) { if (!this.P.length) return; dt = Math.min(dt, 0.04); let n = 0; for (const q of this.P) { q.vivo += dt; if (q.vivo < 0) continue; if (q.p.y > this.suelo || q.v.y > 0) { q.v.y -= 9.8 * dt; q.p.addScaledVector(q.v, dt); q.r.x += q.w * dt; if (q.p.y < this.suelo) { q.p.y = this.suelo; if (q.v.y < -0.7) { q.v.y *= -0.35; q.v.x *= 0.6; q.v.z *= 0.6; } else { q.v.set(0, 0, 0); q.r.set(0, q.r.y, 0); } } } this.m.setMatrixAt(n++, this.M.compose(q.p, this.Q.setFromEuler(q.r), this.U)); } this.m.count = n; this.m.instanceMatrix.needsUpdate = true; if (this.P.every((q) => q.vivo > 4.5)) { this.P = []; this.m.count = 0; } }
}
