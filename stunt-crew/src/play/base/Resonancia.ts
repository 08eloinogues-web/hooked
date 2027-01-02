import * as THREE from 'three/webgpu';
import type { Polvo } from '../../org/catalog';
import { clamp } from '../Stage';

const N = 460, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const TONO = { bruma: '#e9e4da', oxido: '#c0643a', cobalto: '#4f78c9' } as const;
/** La figura que dibuja el grano a cada tono. Cada polvo tiene su familia; ninguna existe fuera del juego. */
function onda(p: Polvo, x: number, y: number, f: number) {
  if (p === 'bruma') { const a = 2.2 + f * 5, b = 3.6 + f * 8.5; return Math.cos(a * x) * Math.cos(b * y) - Math.cos(b * x) * Math.cos(a * y); }
  if (p === 'oxido') { const r = Math.hypot(x, y), t = Math.atan2(y, x); return Math.sin((4 + f * 9) * r + 0.4) + 0.75 * Math.cos(5 * t + f * 6) * r; }
  const a = 4 + f * 8, h = 0.8660254; return Math.cos(a * x) + Math.cos(a * (-x / 2 + h * y)) + Math.cos(a * (-x / 2 - h * y)) - 0.35;
}
/** Tambor de resonancia: un dial, un puñado de grano y una figura grabada en el cristal. Cuando coinciden, el tono es el bueno. */
export class Resonancia {
  group = new THREE.Group(); f = 0.5; meta = 0.5; /** cuánto lleva clavada la figura, de 0 a 1 */ fija = 0; activo = false; private g = new Float32Array(N * 4); private mesh: THREE.InstancedMesh; private mat: THREE.MeshStandardNodeMaterial; private lamina: THREE.Mesh; private lienzo = document.createElement('canvas'); private tex: THREE.CanvasTexture; private trazo: THREE.MeshBasicNodeMaterial; private p: Polvo = 'bruma'; private t = 0; private deriva = 0;
  constructor(public R = 0.142) {
    this.mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.75 }); this.mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.0031, 0), this.mat, N); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false;
    this.lienzo.width = this.lienzo.height = 320; this.tex = new THREE.CanvasTexture(this.lienzo); this.trazo = new THREE.MeshBasicNodeMaterial({ map: this.tex, transparent: true, opacity: 0.5, depthWrite: false }); this.lamina = new THREE.Mesh(new THREE.CircleGeometry(R, 48), this.trazo); this.lamina.position.z = -0.002; this.lamina.renderOrder = 5; this.group.add(this.mesh, this.lamina); this.vacia();
  }
  vacia() { this.activo = false; this.mesh.visible = this.lamina.visible = false; this.fija = 0; }
  prepara(p: Polvo, azar: () => number, dificil: number) { this.p = p; this.meta = 0.16 + azar() * 0.68; do this.f = 0.08 + azar() * 0.84; while (Math.abs(this.f - this.meta) < 0.25); this.fija = 0; this.t = 0; this.deriva = 0.014 + dificil * 0.006; this.activo = true; this.mesh.visible = this.lamina.visible = true; this.mat.color.set(TONO[p]); for (let i = 0; i < N; i++) { const r = Math.sqrt(Math.random()) * 0.96, a = Math.random() * 6.283; this.g.set([Math.cos(a) * r, Math.sin(a) * r, 0, 0], i * 4); } this.graba(); }
  private graba() { const c = this.lienzo.getContext('2d')!, W = 320, d = c.createImageData(W, W); for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const x = (i / W) * 2 - 1, y = 1 - (j / W) * 2, h = 0.008; if (x * x + y * y > 0.9) continue; const v = onda(this.p, x, y, this.meta), gx = (onda(this.p, x + h, y, this.meta) - v) / h, gy = (onda(this.p, x, y + h, this.meta) - v) / h, e = Math.abs(v) / (Math.hypot(gx, gy) + 0.6), k = clamp(1.6 - e * 95), q = (j * W + i) * 4; d.data[q] = 255; d.data[q + 1] = 246; d.data[q + 2] = 230; d.data[q + 3] = k * 210; } c.putImageData(d, 0, 0); this.tex.needsUpdate = true; }
  /** la meta se mueve un poco: hay que acompañarla */
  get blanco() { return clamp(this.meta + Math.sin(this.t * 0.55) * this.deriva); }
  /** 1 cuando la figura es la grabada */
  get acierto() { return this.activo ? clamp(1 - Math.abs(this.f - this.blanco) / 0.09) : 0; }
  tick(dt: number, mano: boolean, ancho: number) {
    if (!this.activo) return; this.t += dt; const d = Math.abs(this.f - this.blanco); if (d < ancho) this.fija = Math.min(1, this.fija + dt / 1.5); else this.fija = Math.max(0, this.fija - dt * 0.9); void mano;
    const f = this.f + (this.meta - this.blanco), R = this.R, G = this.g, ag = 1.9, h = 0.012; for (let i = 0; i < N; i++) { const o = i * 4; let x = G[o], y = G[o + 1]; const v = onda(this.p, x, y, f), gx = (onda(this.p, x + h, y, f) - v) / h, gy = (onda(this.p, x, y + h, f) - v) / h, l = gx * gx + gy * gy + 1.2; const b = Math.min(1, Math.abs(v)); G[o + 2] += ((-v * gx * ag) / l * 6 - G[o + 2]) * 0.22 + (Math.random() - 0.5) * b * 0.55; G[o + 3] += ((-v * gy * ag) / l * 6 - G[o + 3]) * 0.22 + (Math.random() - 0.5) * b * 0.55; x += G[o + 2] * dt; y += G[o + 3] * dt; const r = Math.hypot(x, y); if (r > 0.96) { x *= 0.96 / r; y *= 0.96 / r; G[o + 2] *= -0.4; G[o + 3] *= -0.4; } G[o] = x; G[o + 1] = y; _m.compose(_p.set(x * R, y * R, 0.005 + b * Math.random() * 0.008), _q.set(Math.sin(i), Math.cos(i), 0.3, 0.7).normalize(), _s.setScalar(0.75 + ((i * 37) % 10) * 0.05)); this.mesh.setMatrixAt(i, _m); }
    this.mesh.instanceMatrix.needsUpdate = true; this.trazo.opacity = 0.3 + this.acierto * 0.25 + (this.fija > 0 ? Math.sin(this.t * 14) * 0.12 : 0);
  }
}
