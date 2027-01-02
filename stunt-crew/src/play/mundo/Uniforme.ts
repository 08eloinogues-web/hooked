/** Lo que distingue a cada cual por fuera: el chaleco y el cinturón de la policía, el emblema de cada casa. Todo se corta de la propia ropa, así que se dobla con ella. */
import * as THREE from 'three/webgpu';
import type { DeMolde } from '../../render/plantilla';
import { normalView, texture, uv } from 'three/tsl';
import type { Actor } from '../Cast';
import { pliegues } from '../../player/crewMaterials';
import { BandaId, BANDAS } from '../../org/hampa';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** Una segunda piel sobre un trozo de la ropa: `donde` decide qué puntos, `grosor` cuánto se separa. El borde se mete hacia dentro para que no se vea hueco. */
function capa(ropa: THREE.SkinnedMesh, donde: (x: number, y: number, z: number) => boolean, grosor: number, pinta: (x: number, y: number, z: number, nz: number) => [number, number], mat: THREE.Material) {
  const g = ropa.geometry, P = g.attributes.position, R = g.attributes.reposo, NO = g.attributes.normal, I = g.index!; if (!R) return null; const si = new Uint8Array(P.count); for (let i = 0; i < P.count; i++) si[i] = +donde(R.getX(i), R.getY(i), R.getZ(i)); const T: number[] = []; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2); if (si[a] && si[b] && si[c]) T.push(a, b, c); } if (!T.length) return null;
  // el borde se reconoce por el sitio y no por el índice, que en las costuras cambia
  const clave = (i: number) => `${Math.round(R.getX(i) * 4000)},${Math.round(R.getY(i) * 4000)},${Math.round(R.getZ(i) * 4000)}`, K = new Map<number, string>(); for (const i of T) if (!K.has(i)) K.set(i, clave(i)); const E = new Map<string, number>(); for (let i = 0; i < T.length; i += 3) for (let j = 0; j < 3; j++) { const a = K.get(T[i + j])!, b = K.get(T[i + ((j + 1) % 3)])!, k = a < b ? a + '|' + b : b + '|' + a; E.set(k, (E.get(k) ?? 0) + 1); } const borde = new Set<string>(); for (const [k, n] of E) if (n === 1) for (const q of k.split('|')) borde.add(q);
  const nuevo = new Map<number, number>(), L: number[] = []; for (const i of T) if (!nuevo.has(i)) { nuevo.set(i, L.length); L.push(i); } const n = L.length, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), u = new Float32Array(n * 2), re = new Float32Array(n * 4), sw = new Float32Array(n * 4), sx = new Uint16Array(n * 4), SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, v = new THREE.Vector3(), w = new THREE.Vector3(); /* cuántas unidades de la malla son un metro: la ropa viene comprimida a otra escala */ let cru = 0, met = 0; for (let j = 0; j + 40 < n; j += 40) { const a = L[j], b = L[j + 40]; cru += v.fromBufferAttribute(P, a).distanceTo(w.fromBufferAttribute(P, b)); met += Math.hypot(R.getX(a) - R.getX(b), R.getY(a) - R.getY(b), R.getZ(a) - R.getZ(b)); } const esc = met > 0 ? cru / met : 1;
  // las normales se suavizan entre puntos que comparten sitio, o la capa se abriría por las costuras
  const suma = new Map<string, THREE.Vector3>(); for (const i of L) { const q = K.get(i)!; if (!suma.has(q)) suma.set(q, new THREE.Vector3()); suma.get(q)!.add(v.fromBufferAttribute(NO, i)); }
  L.forEach((i, j) => { const q = K.get(i)!, d = suma.get(q)!.clone().normalize(), f = (borde.has(q) ? 0.002 : grosor) * esc; v.fromBufferAttribute(P, i).addScaledVector(d, f).toArray(pos, j * 3); v.fromBufferAttribute(NO, i).toArray(nor, j * 3); u.set(pinta(R.getX(i), R.getY(i), R.getZ(i), d.z), j * 2); for (let c = 0; c < 4; c++) { re[j * 4 + c] = R.getComponent(i, c); sw[j * 4 + c] = SW.getComponent(i, c); sx[j * 4 + c] = SI.getComponent(i, c); } });
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.BufferAttribute(u, 2)); G.setAttribute('reposo', new THREE.BufferAttribute(re, 4)); G.setAttribute('skinIndex', new THREE.BufferAttribute(sx, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); G.setIndex(T.map((i) => nuevo.get(i)!));
  const m = new THREE.SkinnedMesh(G, mat); m.bind(ropa.skeleton, ropa.bindMatrix); m.position.copy(ropa.position); m.quaternion.copy(ropa.quaternion); m.scale.copy(ropa.scale); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; (ropa.parent ?? ropa).add(m); return m;
}
const lienzo = (w: number, h: number, f: (x: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
let TELA: THREE.Material | null = null, CUERO: THREE.Material | null = null; const MARCAS = new Map<BandaId, THREE.Material>();
/** El chaleco: pecho en la mitad izquierda, espalda en la derecha. */
function tela() {
  if (TELA) return TELA; const t = lienzo(1024, 512, (x) => { for (const o of [0, 512]) { x.fillStyle = '#121a27'; x.fillRect(o, 0, 512, 512); x.fillStyle = 'rgba(255,255,255,.035)'; for (let y = 0; y < 512; y += 46) x.fillRect(o, y, 512, 2); x.fillStyle = '#9fa7ab'; x.fillRect(o, 330, 512, 26); x.fillStyle = '#c9ced0'; x.fillRect(o, 338, 512, 10); x.fillStyle = '#0b111b'; x.fillRect(o, 430, 512, 82); }
    x.fillStyle = '#e4e7e8'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 92px "Arial Narrow", "Liberation Sans Narrow", Arial, sans-serif'; x.fillText('POLICÍA', 512 + 256, 190, 330); x.font = '600 30px Arial, sans-serif'; x.fillText('VILLAGRÍS', 512 + 256, 262, 200); x.font = '700 40px "Arial Narrow", Arial, sans-serif'; x.fillText('POLICÍA', 330, 176, 130); /* bolsillos y placa */ x.strokeStyle = 'rgba(0,0,0,.55)'; x.lineWidth = 4; x.strokeRect(96, 372, 130, 110); x.strokeRect(286, 372, 130, 110); x.fillStyle = 'rgba(255,255,255,.05)'; x.fillRect(96, 372, 130, 30); x.fillRect(286, 372, 130, 30); x.fillStyle = '#b9a365'; x.beginPath(); x.moveTo(164, 148); x.lineTo(196, 160); x.lineTo(192, 196); x.lineTo(164, 214); x.lineTo(136, 196); x.lineTo(132, 160); x.closePath(); x.fill(); x.fillStyle = '#16202f'; x.font = '700 22px Arial'; x.fillText('V', 164, 182); x.fillStyle = '#080d15'; x.fillRect(254, 0, 5, 512); });
  const m = new THREE.MeshStandardNodeMaterial(); m.colorNode = (texture(t, uv()) as N).rgb.mul(0.85); m.normalNode = pliegues(normalView, 0.3); m.roughness = 0.86; m.name = 'uniforme'; return (TELA = m);
}
const cuero = () => (CUERO ??= new THREE.MeshStandardNodeMaterial({ color: 0x0c0d0f, roughness: 0.86 }));
/** Las marcas de cada casa: un ancla, un nueve romano tachado y una llave. Nada que exista fuera del juego. */
function marca(b: BandaId) {
  let m = MARCAS.get(b); if (m) return m; const t = lienzo(256, 256, (x) => { const B = BANDAS[b]; x.clearRect(0, 0, 256, 256); x.strokeStyle = x.fillStyle = b === 'orvalle' ? '#b9a6c2' : b === 'novena' ? '#c05a42' : '#7fb0b2'; x.lineWidth = 13; x.lineCap = 'round'; x.lineJoin = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle'; void B;
    if (b === 'salitre') { x.beginPath(); x.arc(128, 52, 17, 0, 6.3); x.moveTo(128, 70); x.lineTo(128, 196); x.moveTo(88, 100); x.lineTo(168, 100); x.moveTo(56, 146); x.quadraticCurveTo(66, 200, 128, 204); x.quadraticCurveTo(190, 200, 200, 146); x.stroke(); }
    else if (b === 'novena') { x.beginPath(); x.moveTo(66, 60); x.lineTo(66, 190); x.moveTo(106, 60); x.lineTo(190, 190); x.moveTo(190, 60); x.lineTo(106, 190); x.stroke(); x.lineWidth = 9; x.beginPath(); x.moveTo(40, 216); x.lineTo(216, 216); x.stroke(); }
    else { x.lineWidth = 11; x.beginPath(); x.arc(128, 74, 32, 0, 6.3); x.moveTo(128, 106); x.lineTo(128, 210); x.moveTo(128, 206); x.lineTo(164, 206); x.moveTo(128, 176); x.lineTo(156, 176); x.stroke(); } });
  const q = new THREE.MeshStandardNodeMaterial(); const c: N = texture(t, uv()); q.colorNode = c.rgb.mul(0.62); q.opacityNode = c.a; q.alphaTest = 0.35; q.normalNode = pliegues(normalView, 0.8); q.roughness = 0.9; q.name = 'marca_' + b; MARCAS.set(b, q); return q;
}
const ropaDe = (a: Actor) => { let r: THREE.SkinnedMesh | null = null; a.model.root.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh && (m.material as THREE.Material).name === 'crew_outfit') r = m; }); return r as THREE.SkinnedMesh | null; };
const hechos = new WeakSet<Actor>();
/** Cadera, hombros y cuello en la ropa con el cuerpo en reposo. */
const talla = (a: Actor) => { const J = a.model.rest; return { cad: J.hips.y, hom: J.upperarmL.y, cue: J.neck.y, an: Math.abs(J.upperarmL.x) }; };
const calzados = new WeakSet<Actor>();
/** Zapato o bota oscura: nadie va de uniforme ni de traje con zapatillas blancas. */
export function calza(a: Actor, k = 0.1) {
  if (calzados.has(a)) return; calzados.add(a); a.model.root.traverse((o) => { const m = o as THREE.Mesh, q = m.material as THREE.MeshStandardNodeMaterial; if (!m.isMesh || q.name !== 'crew_shoes') return; const n = q.clone() as DeMolde; n.name = 'crew_shoes'; n._v = { ...(q as DeMolde)._v, k, o: 0.006 }; n.roughness = 0.5; m.material = n; });
}
export function uniforma(a: Actor) {
  if (hechos.has(a)) return; hechos.add(a); const r = ropaDe(a); if (!r) return; const t = talla(a), y0 = t.cad + 0.06, y1 = t.hom + 0.055, an = t.an * 1.03, alto = y1 - y0;
  capa(r, (x, y, z) => { const u = Math.abs(x); if (y < y0 || y > y1 || u > an) return false; /* la sisa y el escote */ if (y > t.hom - 0.16 && u > t.an * 0.87) return false; const cu = (y - (t.hom - (z > 0 ? 0.075 : -0.01))) / 0.13; return !(cu > 0 && u < 0.075 + cu * 0.012); }, 0.016, (x, y, _z, nz) => [nz > 0 ? 0.25 + (x / (an * 2)) * 0.5 * 0.96 : 0.75 - (x / (an * 2)) * 0.5 * 0.96, (y - y0) / alto], tela());
  const cin = t.cad + 0.035; capa(r, (x, y) => Math.abs(y - cin) < 0.034 && Math.abs(x) < an * 1.1, 0.013, () => [0, 0], cuero());
  /* el ancho de verdad de la cadera, a la altura del cinturón: lo que cuelga va pegado a él */ const R = r.geometry.attributes.reposo; let lado = 0.15; if (R) { lado = 0; for (let i = 0; i < R.count; i++) if (Math.abs(R.getY(i) - cin) < 0.025 && Math.abs(R.getX(i)) < 0.24) lado = Math.max(lado, Math.abs(R.getX(i))); } calza(a);
  const B = a.model.bones, caja = (en: string, w: number, h: number, d: number, p: [number, number, number]) => { const b = B[en]; if (!b) return; const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d, 2, 2, 2), cuero()); o.castShadow = true; a.model.root.updateMatrixWorld(true); const q = new THREE.Vector3(...p); o.position.copy(b.worldToLocal(a.model.root.localToWorld(q))); const wq = new THREE.Quaternion(); b.getWorldQuaternion(wq); const rq = new THREE.Quaternion(); a.model.root.getWorldQuaternion(rq); o.quaternion.copy(wq.invert().multiply(rq)); const es = new THREE.Vector3(); b.getWorldScale(es); o.scale.setScalar(1 / (es.x || 1)); b.add(o); };
  caja('chest', 0.05, 0.085, 0.026, [t.an * 0.66, t.hom - 0.055, 0.115]); caja('hips', 0.035, 0.07, 0.05, [lado + 0.018, cin - 0.012, 0.02]); caja('hips', 0.032, 0.13, 0.055, [-lado - 0.016, cin - 0.05, 0.0]);
}
export function emblema(a: Actor, b: BandaId) {
  if (hechos.has(a)) return; hechos.add(a); if (b !== 'salitre') calza(a); const r = ropaDe(a); if (!r) return; const t = talla(a), espalda = b !== 'orvalle', l = espalda ? 0.115 : 0.033, cx = espalda ? 0 : t.an * 0.5, cy = espalda ? t.hom - 0.15 : t.hom - 0.1;
  capa(r, (x, y, z) => Math.abs(x - cx) < l * 1.25 && Math.abs(y - cy) < l * 1.25 && (espalda ? z < 0.0 : z > 0.0), 0.0035, (x, y) => [0.5 + ((espalda ? -1 : 1) * (x - cx)) / (l * 2), 0.5 + (y - cy) / (l * 2)], marca(b));
}
