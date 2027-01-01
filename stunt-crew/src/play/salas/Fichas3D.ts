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
