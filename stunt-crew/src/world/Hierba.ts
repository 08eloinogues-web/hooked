import * as THREE from 'three/webgpu';
import { cameraPosition, cameraViewMatrix, float, max, dot, mix, mx_noise_float, normalize, positionLocal, positionWorld, sin, smoothstep, time, uv, vec3 } from 'three/tsl';
import type { Horas } from './materials';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const CELDA = 7;

/** Briznas sobre los trozos de césped que ya tenía el pueblo. No choca con nada ni cambia el plano: sólo se ve de cerca. */
export class Hierba {
  group = new THREE.Group(); private trozos: { o: THREE.InstancedMesh; x: number; z: number; n: number }[] = []; private pisa = new Set<number>(); private max = 1;
  /** `tapan`: caminos, aceras y calzadas que van por encima; `salas`: interiores. Ahí no crece. */
  constructor(mallas: THREE.Mesh[], tapan: THREE.Mesh[], salas: { x0: number; z0: number; x1: number; z1: number }[], H: Horas) {
    const C = new Map<string, number[]>(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(); let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const X0 = -300, Z0 = -200, NX = 2000, NZ = 1400, R = 0.25, no = new Uint8Array(NX * NZ); for (const m of tapan) {
      m.updateWorldMatrix(true, false); const P = m.geometry.attributes.position, I = m.geometry.index; if (!I) continue; for (let i = 0; i < I.count; i += 3) {
        a.fromBufferAttribute(P, I.getX(i)).applyMatrix4(m.matrixWorld); b.fromBufferAttribute(P, I.getX(i + 1)).applyMatrix4(m.matrixWorld); c.fromBufferAttribute(P, I.getX(i + 2)).applyMatrix4(m.matrixWorld); if (Math.max(a.y, b.y, c.y) > 0.6) continue; const D = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z); if (Math.abs(D) < 1e-5) continue;
        const i0 = Math.max(0, Math.floor((Math.min(a.x, b.x, c.x) - X0) / R)), i1 = Math.min(NX - 1, Math.ceil((Math.max(a.x, b.x, c.x) - X0) / R)), j0 = Math.max(0, Math.floor((Math.min(a.z, b.z, c.z) - Z0) / R)), j1 = Math.min(NZ - 1, Math.ceil((Math.max(a.z, b.z, c.z) - Z0) / R)); for (let j = j0; j <= j1; j++) for (let q = i0; q <= i1; q++) { const x = X0 + (q + 0.5) * R - a.x, z = Z0 + (j + 0.5) * R - a.z, s1 = (x * (c.z - a.z) - (c.x - a.x) * z) / D, t1 = ((b.x - a.x) * z - x * (b.z - a.z)) / D; if (s1 > -0.02 && t1 > -0.02 && s1 + t1 < 1.02) no[j * NX + q] = 1; }
      }
    }
    const crece = (x: number, z: number) => { const q = Math.floor((x - X0) / R), j = Math.floor((z - Z0) / R); return !(q >= 0 && j >= 0 && q < NX && j < NZ && no[j * NX + q]) && !salas.some((k) => x > k.x0 - 0.2 && x < k.x1 + 0.2 && z > k.z0 - 0.2 && z < k.z1 + 0.2); };
    for (const m of mallas) {
      m.updateWorldMatrix(true, false); const P = m.geometry.attributes.position, I = m.geometry.index!; for (let i = 0; i < I.count; i += 3) {
        a.fromBufferAttribute(P, I.getX(i)).applyMatrix4(m.matrixWorld); b.fromBufferAttribute(P, I.getX(i + 1)).applyMatrix4(m.matrixWorld); c.fromBufferAttribute(P, I.getX(i + 2)).applyMatrix4(m.matrixWorld); u.subVectors(b, a); v.subVectors(c, a); const k = u.clone().cross(v), area = k.length() / 2; if (area < 1e-4 || k.y / (area * 2) < 0.8) continue;
        for (let n = area * 20, j = 0; j < n; j++) { if (n - j < 1 && r() > n - j) break; let p = r(), q = r(); if (p + q > 1) { p = 1 - p; q = 1 - q; } const x = a.x + u.x * p + v.x * q, y = a.y + u.y * p + v.y * q, z = a.z + u.z * p + v.z * q; if (!crece(x, z)) continue; this.pisa.add(this.llave(x, z)); const g = Math.floor(x / CELDA) + ',' + Math.floor(z / CELDA); let L = C.get(g); if (!L) C.set(g, (L = [])); L.push(x, y, z); }
      }
    }
    const geo = this.mata(), mat = this.material(H), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), e = new THREE.Vector3(); for (const L of C.values()) {
      const n = L.length / 3; if (n < 4) continue; const o = new THREE.InstancedMesh(geo, mat, n); let X = 0, Z = 0; for (let i = 0; i < n; i++) { const k = 0.65 + r() * 0.75; a.set(L[i * 3], L[i * 3 + 1] - 0.005, L[i * 3 + 2]); X += a.x; Z += a.z; o.setMatrixAt(i, M.compose(a, q.setFromAxisAngle(Y, r() * 6.283), e.set(0.8 + r() * 0.5, k, 0.8 + r() * 0.5))); } o.computeBoundingSphere(); o.receiveShadow = true; o.visible = false; this.group.add(o); this.trozos.push({ o, x: X / n, z: Z / n, n });
    }
  }
  private llave(x: number, z: number) { return Math.round(x * 2) * 4096 + Math.round(z * 2); }
  /** ¿Se pisa hierba aquí? */ en(x: number, z: number) { return this.pisa.has(this.llave(x, z)); }
  /** Cuánta se dibuja: 0 la quita, 1 toda. */ densidad(k: number) { this.max = k; }
  cerca(x: number, z: number) { const A = 24; for (const t of this.trozos) { const d = Math.hypot(t.x - x, t.z - z), k = this.max * Math.min(1, Math.max(0, (A + 3 - d) / 12)); t.o.visible = k > 0.03; if (t.o.visible) t.o.count = Math.max(1, Math.floor(t.n * k)); } }
  /** Seis briznas dobladas en una mata. */
  private mata() {
    const P: number[] = [], U: number[] = [], I: number[] = []; for (let i = 0; i < 6; i++) { const a = i * 1.07 + 0.3, r = 0.018 + (i % 3) * 0.03, x = Math.cos(a * 2.3) * r, z = Math.sin(a * 2.3) * r, w = 0.0055, h = 0.075 + ((i * 7) % 5) * 0.016, l = 0.02 + (i % 4) * 0.014, dx = Math.cos(a), dz = Math.sin(a), n = P.length / 3; P.push(x - dz * w, 0, z + dx * w, x + dz * w, 0, z - dx * w, x - dz * w * 0.7 + dx * l * 0.35, h * 0.55, z + dx * w * 0.7 + dz * l * 0.35, x + dz * w * 0.7 + dx * l * 0.35, h * 0.55, z - dx * w * 0.7 + dz * l * 0.35, x + dx * l, h, z + dz * l); U.push(0, 0, 1, 0, 0, 0.55, 1, 0.55, 0.5, 1); I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2, n + 2, n + 3, n + 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
  }
  private material(H: Horas) {
    const m: N = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.82 }), noise = mx_noise_float as N, p: N = positionLocal, y: N = uv().y, racha: N = noise(vec3(p.x.mul(0.22).add(time.mul(0.5)), 0, p.z.mul(0.22))).mul(0.5).add(0.5);
    m.positionNode = p.add(vec3(sin(time.mul(2.1).add(p.x.mul(3))).mul(0.5).add(1), 0, sin(time.mul(1.7).add(p.z.mul(3.4))).mul(0.5)).mul(racha).mul(0.016).mul(y.mul(y)));
    const w: N = positionWorld, big: N = noise(vec3(w.x.mul(0.16), 0, w.z.mul(0.16))).mul(0.5).add(0.5), seca: N = smoothstep(0.55, 0.8, noise(vec3(w.x.mul(2.1), 6, w.z.mul(2.1))).mul(0.5).add(0.5)); m.colorNode = mix(mix(vec3(0.05, 0.1, 0.02), vec3(0.13, 0.19, 0.055), big), vec3(0.27, 0.25, 0.11), seca.mul(0.45)).mul(mix(float(0.5), float(1.5), y));
    // la normal de un prado mira hacia arriba; a contraluz se enciende
    m.normalNode = (vec3(0, 1, 0) as N).transformDirection(cameraViewMatrix); m.emissiveNode = vec3(0.2, 0.3, 0.05).mul(H.solC).mul(max(dot(normalize(w.sub(cameraPosition)), H.sol), 0).pow(3)).mul(y).mul(0.35); m.envMapIntensity = 0.8; return m;
  }
}
