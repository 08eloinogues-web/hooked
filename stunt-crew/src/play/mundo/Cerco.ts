/** El cerco de una detención: un anillo pegado al suelo que sigue al agente y se va cerrando. Se ve dónde empieza, y cuánto falta. */
import * as THREE from 'three/webgpu';
import { attribute, float, mix, smoothstep, uniform, vec3 } from 'three/tsl';
import { G, Physics, RAPIER, groups } from '../../physics/Physics';
/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
export const RADIO = 2.6, TIEMPO = 4;
const A = 72, R = [0, 0.5, 0.82, 0.93, 1], RAYOS = 24;
export class Cerco {
  m: THREE.Mesh; private hecho: N = uniform(0); private fuerza: N = uniform(0); private dentro: N = uniform(0); private alto = new Float32Array(RAYOS * 2).fill(0); private i = 0; private ver = 0; on = false; private x = 0; private z = 0;
  constructor(private ph: Physics, padre: THREE.Object3D) {
    const n = (A + 1) * R.length, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), c = new Float32Array(n * 2), I: number[] = []; for (let a = 0; a <= A; a++) for (let r = 0; r < R.length; r++) { const k = a * R.length + r, an = (a / A) * Math.PI * 2; p[k * 3] = Math.sin(an) * R[r] * RADIO; p[k * 3 + 2] = Math.cos(an) * R[r] * RADIO; c[k * 2] = a / A; c[k * 2 + 1] = R[r]; if (a < A && r < R.length - 1) { const b = k + R.length; I.push(k, k + 1, b, b, k + 1, b + 1); } } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('anillo', new THREE.BufferAttribute(c, 2)); g.setIndex(I);
    const q: N = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }), s: N = (attribute as N)('anillo', 'vec2'), borde: N = (smoothstep as N)(0.945, 0.955, s.y).mul(float(1).sub((smoothstep as N)(0.992, 1, s.y))), arco: N = (smoothstep as N)(0.845, 0.855, s.y).mul(float(1).sub((smoothstep as N)(0.925, 0.935, s.y))).mul(s.x.step(this.hecho)), fondo: N = (smoothstep as N)(0.1, 1, s.y).pow(3).mul(0.16); q.colorNode = mix(vec3(0.95, 0.93, 0.9), vec3(0.9, 0.07, 0.035), this.dentro.mul(0.85).add(arco).clamp(0, 1)).mul(1.35); q.opacityNode = borde.mul(0.85).add(arco.mul(0.95)).add(fondo.mul(this.dentro.mul(0.8).add(0.5))).clamp(0, 0.95).mul(this.fuerza);
    this.m = new THREE.Mesh(g, q as THREE.Material); this.m.renderOrder = 3; this.m.frustumCulled = false; this.m.visible = false; padre.add(this.m);
  }
  private suelo(k: number) { const a = ((k % RAYOS) / RAYOS) * Math.PI * 2, r = (k < RAYOS ? 0.96 : 0.5) * RADIO, x = this.x + Math.sin(a) * r, z = this.z + Math.cos(a) * r, h = this.ph.world.castRay(new RAPIER.Ray({ x, y: this.y + 1.2, z }, { x: 0, y: -1, z: 0 }), 2.6, true, undefined, groups(G.PLAYER, G.WORLD)); return h ? Math.min(0.5, this.y + 1.2 - h.timeOfImpact - this.y) : 0; } private y = 0;
  pon(x: number, y: number, z: number, hecho: number, dentro: boolean, dt: number) {
    const nuevo = !this.on; this.on = true; this.x = x; this.y = y; this.z = z; this.m.visible = true; for (let j = 0; j < (nuevo ? RAYOS * 2 : 8); j++) { this.i = (this.i + 1) % (RAYOS * 2); this.alto[this.i] = this.suelo(this.i); }
    const P = this.m.geometry.attributes.position as THREE.BufferAttribute, en = (b: number, a: number) => { const u = (a / A) * RAYOS, i = Math.floor(u) % RAYOS, f = u - Math.floor(u); return this.alto[b + i] * (1 - f) + this.alto[b + ((i + 1) % RAYOS)] * f; }; for (let a = 0; a <= A; a++) { const f = en(0, a), m = en(RAYOS, a); for (let r = 0; r < R.length; r++) { const k = a * R.length + r, h = R[r] === 0 ? 0 : R[r] <= 0.5 ? m : f, v = P.getY(k); P.setY(k, nuevo ? h + 0.035 : v + (h + 0.035 - v) * Math.min(1, dt * 9)); } } P.needsUpdate = true;
    this.m.position.set(x, y, z); this.hecho.value = hecho / TIEMPO; this.dentro.value += ((dentro ? 1 : 0) - this.dentro.value) * Math.min(1, dt * 8); this.ver += (1 - this.ver) * Math.min(1, dt * 5); this.fuerza.value = this.ver;
  }
  quita(dt: number) { this.on = false; if (!this.m.visible) return; this.ver -= dt * 3; this.fuerza.value = Math.max(0, this.ver); if (this.ver <= 0) { this.m.visible = false; this.ver = 0; } }
  get vale() { return this.m.visible; }
}
