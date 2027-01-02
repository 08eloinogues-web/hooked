import * as THREE from 'three/webgpu';
import { attribute, cameraPosition, dot, max, mix, mx_noise_float, normalize, positionLocal, positionWorld, sin, smoothstep, texture, time, uv, vec2, vec3 } from 'three/tsl';
import type { Horas } from './materials';
/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** Dónde está en la lámina del pueblo la hoja de los árboles de copa redonda: esas cartas son las que se cambian. */
const HOJA = [0.5, 0.11, 0.7215, 0.335];
const azar = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;

/** Cuatro ramitas distintas, hoja a hoja, con su nervio, su brillo y su envés. */
function lamina() {
  const T = 1024, c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d')!, r = azar(4711), H = T / 2;
  const hoja = (x: number, y: number, a: number, l: number, tono: number) => {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(1, 0.72 + r() * 0.5); const h = 78 + tono * 26 + r() * 10, s = 34 + r() * 16, v = 17 + tono * 20 + r() * 5, w = l * 0.36, q = g.createLinearGradient(0, -w, 0, w); q.addColorStop(0, `hsl(${h} ${s}% ${v + 7}%)`); q.addColorStop(0.5, `hsl(${h} ${s}% ${v}%)`); q.addColorStop(1, `hsl(${h + 6} ${s + 4}% ${v - 6}%)`); g.fillStyle = q;
    g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.12, -w * 1.25, l * 0.6, -w * 1.1, l, 0); g.bezierCurveTo(l * 0.6, w * 1.1, l * 0.12, w * 1.25, 0, 0); g.fill(); g.strokeStyle = `hsl(${h - 8} ${s - 4}% ${v + 15}% / .7)`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * 0.96, 0); g.stroke(); g.lineWidth = 0.8; for (let i = 1; i < 5; i++) for (const k of [-1, 1]) { g.beginPath(); g.moveTo(l * i * 0.18, 0); g.lineTo(l * (i * 0.18 + 0.13), k * w * (0.78 - i * 0.1)); g.stroke(); } g.restore();
  };
  for (let n = 0; n < 4; n++) { const ox = (n % 2) * H + H / 2, oy = Math.floor(n / 2) * H + H / 2; g.save(); g.beginPath(); g.rect(ox - H / 2 + 3, oy - H / 2 + 3, H - 6, H - 6); g.clip();
    for (let b = 0; b < 7; b++) { const a = b * 0.9 + r() * 0.5, L = H * (0.28 + r() * 0.14); g.strokeStyle = '#3a2c1c'; g.lineWidth = 3; g.beginPath(); g.moveTo(ox, oy); g.quadraticCurveTo(ox + Math.cos(a + 0.2) * L * 0.5, oy + Math.sin(a + 0.2) * L * 0.5, ox + Math.cos(a) * L, oy + Math.sin(a) * L); g.stroke(); }
    for (let i = 0; i < 84; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * H * 0.37, prof = i / 84; hoja(ox + Math.cos(a) * d, oy + Math.sin(a) * d, a + (r() - 0.5) * 1.7, H * (0.085 + r() * 0.045), prof * 0.75 + r() * 0.25); } g.restore(); }
  // debajo de lo transparente, verde: si no, de lejos sale un borde oscuro
  const im = g.getImageData(0, 0, T, T), D = im.data; for (let i = 0; i < D.length; i += 4) if (D[i + 3] < 40) { D[i] = 58; D[i + 1] = 76; D[i + 2] = 32; } const t = new THREE.DataTexture(new Uint8Array(D.buffer), T, T, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
function material(H: Horas) {
  const m: N = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.62 }), t: N = (texture as N)(lamina(), uv()).bias(-0.8), a: N = (attribute as N)('copa', 'vec3'), k: N = (mx_noise_float as N)((positionWorld as N).mul(0.45)).mul(0.16).add(1), Hh = H as N;
  // x: cuánto queda metida en la copa; y: el tono de ese árbol; z: el punto del balanceo
  const verde: N = mix(vec3(0.92, 0.86, 0.72), vec3(1.2, 0.95, 0.7), a.y); m.colorNode = t.rgb.mul(verde).mul(k).mul(mix(0.34, 1.12, a.x)); m.opacityNode = t.a; m.alphaTest = 0.4; m.envMapIntensity = 0.8;
  const con: N = max(dot(normalize((positionWorld as N).sub(cameraPosition)), Hh.sol), 0).pow(3); m.emissiveNode = t.rgb.mul(vec3(1.25, 1.3, 0.42)).mul(Hh.solC).mul(con.mul(0.24).add(0.035)).mul(a.x).add(t.rgb.mul(Hh.sky).mul(0.14).mul(a.x));
  const p: N = positionLocal, s: N = time.mul(1.25).add(a.z), racha: N = (mx_noise_float as N)(vec3(p.x.mul(0.05).add(time.mul(0.2)), 0, p.z.mul(0.05))).mul(0.5).add(0.8); m.positionNode = p.add(vec3(sin(s), sin(s.mul(1.7)).mul(0.5), sin(s.mul(1.3).add(2))).mul(0.028).mul(racha)).add(vec3(sin(time.mul(0.7).add(p.x.mul(0.08))), 0, 0).mul(0.04).mul(racha).mul(smoothstep(2, 6, p.y))); void vec2; return m as THREE.Material;
}

/** Quita las copas de bola y les pone otras con ramas, huecos y volumen. Las palmeras, los pinos y los cipreses se quedan como están. */
export function copas(escena: THREE.Object3D, arboles: [number, number][], H: Horas): THREE.Group {
  const G = new THREE.Group(), C = arboles.map(() => ({ x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9, n: 0 })), v = new THREE.Vector3(); escena.updateMatrixWorld(true);
  escena.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || m.userData.fronda !== true) return; const g = m.geometry, P = g.attributes.position, U = g.attributes.uv, I = g.index!, queda: number[] = []; for (let i = 0; i < I.count; i += 3) { const q = [I.getX(i), I.getX(i + 1), I.getX(i + 2)], u = U.getX(q[0]), w = U.getY(q[0]); if (!(u > HOJA[0] && u < HOJA[2] && w > HOJA[1] && w < HOJA[3])) { queda.push(...q); continue; } let k = -1, d = 30; v.fromBufferAttribute(P, q[0]).applyMatrix4(m.matrixWorld); arboles.forEach(([x, z], j) => { const e = (x - v.x) ** 2 + (z - v.z) ** 2; if (e < d) { d = e; k = j; } }); if (k < 0) { queda.push(...q); continue; } const c = C[k]; c.n++; c.x0 = Math.min(c.x0, v.x); c.x1 = Math.max(c.x1, v.x); c.y0 = Math.min(c.y0, v.y); c.y1 = Math.max(c.y1, v.y); c.z0 = Math.min(c.z0, v.z); c.z1 = Math.max(c.z1, v.z); } g.setIndex(queda); });
  const mat = material(H), celdas = new Map<string, { p: number[]; n: number[]; u: number[]; c: number[]; i: number[] }>();
  C.forEach((c, j) => { if (c.n < 20) return; const r = azar(97 + j * 1319), cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2, cy = (c.y0 + c.y1) / 2, rx = Math.min(3.1, (c.x1 - c.x0 + c.z1 - c.z0) / 4) * (0.92 + r() * 0.22), ry = (c.y1 - c.y0) / 2 * (0.95 + r() * 0.2), k = `${Math.floor(cx / 44)},${Math.floor(cz / 44)}`; let B = celdas.get(k); if (!B) celdas.set(k, (B = { p: [], n: [], u: [], c: [], i: [] })); const tono = r(), fase = r() * 6.28;
    // la copa son ramas que salen cada una por su lado, no una bola: unas cuantas masas de distinto tamaño con aire entre medias
    const L = Array.from({ length: 11 }, (_, i) => { const a = i * 2.4 + r() * 0.8, e = -0.45 + (i / 10) * 1.45 + (r() - 0.5) * 0.3, s = 0.34 + r() * 0.17, q = Math.cos(e) * (0.62 + r() * 0.16); return [Math.cos(a) * q * rx, Math.sin(e) * ry * 0.72, Math.sin(a) * q * rx, s * rx, s * ry * 1.05]; }); L.push([0, 0, 0, rx * 0.5, ry * 0.55]);
    for (const [lx, ly, lz, lr, lh] of L) { const n = Math.round(30 * Math.max(0.7, lr)); for (let i = 0; i < n; i++) { const z = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996 + r() * 0.5, q = Math.sqrt(1 - z * z), f = 0.62 + Math.sqrt(r()) * 0.45, dx = Math.cos(a) * q, dz = Math.sin(a) * q, ox = lx + dx * lr * f, oy = ly + z * lh * f, oz = lz + dz * lr * f; const lejos = Math.min(1, Math.hypot(ox / rx, oy / ry, oz / rx)), den = Math.min(1, Math.max(0, (lejos - 0.35) * 1.5)) * (0.62 + 0.38 * Math.min(1, Math.max(0, (oy / ry + 0.9) * 0.9)));
      const N = new THREE.Vector3(dx, z * 1.1, dz).multiplyScalar(0.55).add(new THREE.Vector3(ox / rx, oy / ry, oz / rx).multiplyScalar(0.75)).add(new THREE.Vector3(0, 0.25, 0)).normalize(), R = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), e = new THREE.Vector3(dx, z, dz).addScaledVector(R, 0.9).normalize(), U = new THREE.Vector3().crossVectors(e, new THREE.Vector3(r() - 0.5, r() - 0.2, r() - 0.5)).normalize(), V = new THREE.Vector3().crossVectors(e, U), s = (0.3 + r() * 0.2) * Math.min(1.15, 0.62 + rx * 0.2), b = B.p.length / 3, ce = Math.floor(r() * 4), u0 = (ce % 2) / 2, v0 = Math.floor(ce / 2) / 2;
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { B.p.push(cx + ox + (U.x * sx + V.x * sy) * s, cy + oy + (U.y * sx + V.y * sy) * s, cz + oz + (U.z * sx + V.z * sy) * s); B.n.push(N.x + U.x * sx * 0.25, N.y, N.z + U.z * sx * 0.25); B.u.push(u0 + (sx + 1) / 4, v0 + (sy + 1) / 4); B.c.push(den, tono, fase + ox); } B.i.push(b, b + 1, b + 2, b, b + 2, b + 3); } }
  });
  for (const B of celdas.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2)); g.setAttribute('copa', new THREE.Float32BufferAttribute(B.c, 3)); g.setIndex(B.i); g.computeBoundingSphere(); const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; G.add(o); } return G;
}
