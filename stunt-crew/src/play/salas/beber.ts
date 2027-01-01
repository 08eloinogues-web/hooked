import * as THREE from 'three/webgpu';
import type { Sala } from './Sala';
export type Vaso = 'copa' | 'vaso' | 'chupito' | 'taza' | 'jarra' | 'refresco';
const M = new Map<string, THREE.Material>(); const mat = (k: string, f: () => THREE.Material) => { let m = M.get(k); if (!m) M.set(k, (m = f())); return m; };
const cristal = () => mat('cristal', () => new THREE.MeshStandardNodeMaterial({ color: 0xffffff, transparent: true, opacity: 0.26, roughness: 0.04, metalness: 0, side: THREE.DoubleSide, depthWrite: false }));
/** Un vaso con lo suyo dentro. */
export function vaso(k: Vaso, c: number) {
  const g = new THREE.Group(), L = (P: [number, number][], m: THREE.Material) => { const o = new THREE.Mesh(new THREE.LatheGeometry(P.map((q) => new THREE.Vector2(...q)), 28), m); o.castShadow = m !== cristal(); g.add(o); return o; }, liq = mat('l' + c, () => new THREE.MeshStandardNodeMaterial({ color: c, roughness: 0.08, transparent: true, opacity: 0.9 })), loza = mat('loza', () => new THREE.MeshStandardNodeMaterial({ color: 0xeee8dc, roughness: 0.25, side: THREE.DoubleSide }));
  if (k === 'copa') { L([[0, 0], [0.032, 0.001], [0.03, 0.004], [0.004, 0.009], [0.004, 0.075], [0.02, 0.088], [0.036, 0.115], [0.037, 0.14], [0.031, 0.17]], cristal()); L([[0, 0.084], [0.019, 0.09], [0.034, 0.115], [0.034, 0.128], [0, 0.128]], liq); }
  else if (k === 'taza') { L([[0, 0], [0.022, 0], [0.036, 0.02], [0.04, 0.058], [0.037, 0.058], [0.033, 0.022], [0, 0.006]], loza); L([[0, 0.05], [0.037, 0.05]], liq); const a = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0036, 8, 20), loza); a.position.set(0.05, 0.03, 0); g.add(a); }
  else { const [r, h] = ({ vaso: [0.036, 0.095], chupito: [0.021, 0.055], jarra: [0.042, 0.14], refresco: [0.033, 0.14] } as const)[k]; L([[0, 0], [r * 0.86, 0], [r, h], [r * 0.95, h], [r * 0.82, 0.008], [0, 0.008]], cristal()); L([[0, 0.009], [r * 0.81, 0.009], [r * 0.93, h * 0.8], [0, h * 0.8]], liq); if (k === 'jarra') { L([[0, h * 0.8], [r * 0.94, h * 0.8], [r * 0.97, h * 0.99], [0, h * 1.03]], loza); const a = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.006, 8, 22), cristal()); a.scale.y = 1.25; a.position.set(r + 0.02, h * 0.5, 0); g.add(a); } if (k === 'vaso' || k === 'refresco') for (let i = 0; i < 3; i++) { const q = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.02), cristal()); q.position.set(Math.sin(i * 2.2) * 0.012, h * 0.62 + i * 0.01, Math.cos(i * 2.2) * 0.012); q.rotation.set(i, i * 2, 0); g.add(q); } } return g;
}
/** Beberse algo de pie: el mismo gesto que el café, con el vaso que toque. */
export function bebe(S: Sala, k: Vaso, c: number, luego?: () => void) { const o = vaso(k, c); S.S.f.gestos.bebe(o, () => { luego?.(); }); }
