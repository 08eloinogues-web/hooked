import * as THREE from 'three/webgpu';

/** [clase (0 caja, 1 lata, 2 bote), x, y, z, hacia x, hacia z, ancho o radio, alto, luz de cielo, luz de lámpara] */
type Pieza = [number, number, number, number, number, number, number, number, number, number];
/** Marcas inventadas: fondo, tinta, franja, nombre y letra pequeña. */
const MARCAS: [string, string, string, string, string][] = [
  ['#e5dfcd', '#22252a', '#8d2f23', 'HERMES', 'Tornillo 4 × 40'], ['#1f3a4d', '#eee8d8', '#c9a24a', 'NÁCAR', 'Esmalte al agua'], ['#c9a24a', '#1d1c1a', '#1d1c1a', 'TORO', 'Cola de contacto'], ['#7c2a21', '#f0e9da', '#e5dfcd', 'BREZO', 'Barniz satinado'],
  ['#dcdcd6', '#2d4a3a', '#2d4a3a', 'ALBA', 'Jabón neutro'], ['#2c3630', '#e6e2d2', '#9db08a', 'MONTE', 'Sustrato fino'], ['#efe9dc', '#20384f', '#20384f', 'LUMEN', 'Bombilla 60 W'], ['#3a3532', '#e9dfca', '#b8612e', 'FRAGUA', 'Grasa de litio'],
  ['#d9d2bd', '#5a2a1e', '#5a2a1e', 'SOLERA', 'Cera de muebles'], ['#24282b', '#dfe2e2', '#7c8b93', 'NORTE', 'Arandela plana'], ['#b9c4c4', '#17262e', '#17262e', 'ISLA', 'Sellante'], ['#e9e3d3', '#3b3b38', '#9a7b35', 'CANTO', 'Lija grano 120'],
  ['#4a2230', '#eadfd5', '#c59a8b', 'VELA', 'Tinte textil'], ['#e2e0d8', '#7a2018', '#7a2018', 'CHISPA', 'Fusible 10 A'], ['#30404a', '#e4e6e2', '#d1a33c', 'RÍO', 'Masilla blanca'], ['#cfc6b0', '#2b2a26', '#476152', 'PINAR', 'Aguarrás'],
];
/** El papel de las estanterías: una sola malla con todas las etiquetas, a la luz que ya tenía cada pieza. */
export function etiquetas(D: Pieza[]): THREE.BufferGeometry {
  const P: number[] = [], N: number[] = [], U: number[] = [], L: number[] = [], I: number[] = []; let s = 5; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; let marca = 0;
  for (const [k, x, y, z, fx, fz, w, h, a, b] of D) {
    if (r() > 0.35) marca = Math.floor(r() * 16); if (r() < 0.06) continue; const u0 = (marca % 4) / 4, v0 = 1 - Math.floor(marca / 4) / 4, pon = (px: number, py: number, pz: number, nx: number, nz: number, u: number, v: number) => { P.push(px, py, pz); N.push(nx, 0, nz); U.push(u0 + 0.004 + u * 0.242, v0 - 0.246 + v * 0.242); L.push(a / 255, b / 255, 0, 1); };
    if (k === 0) { const W = w * 0.39, H = Math.min(h * 0.3, W * 0.72), n = P.length / 3, t = (r() - 0.5) * 0.02, c = y + h * 0.06; for (const [q, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pon(x + fz * W * q + fx * 0.0045, c + H * v + t * q * 0.1, z - fx * W * q + fz * 0.0045, fx, fz, (q + 1) / 2, (v + 1) / 2); I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); continue; }
    const S = 8, A = 1.15, H = h * (k === 1 ? 0.34 : 0.3), n = P.length / 3, g0 = (r() - 0.5) * 0.7, yaw = Math.atan2(fx, fz) + g0; for (let i = 0; i <= S; i++) { const g = yaw + (i / S - 0.5) * 2 * A, nx = Math.sin(g), nz = Math.cos(g); for (const v of [-1, 1]) { const R = (k === 2 ? w * (0.9 + 0.1 * (0.5 + 0.3 * v) * 2) : w) * 1.045 + 0.001; pon(x + nx * R, y + H * v, z + nz * R, nx, nz, i / S, (v + 1) / 2); } if (i) { const q = n + i * 2; I.push(q - 2, q, q - 1, q, q + 1, q - 1); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(L, 4)); g.setIndex(I); return g;
}
export function papel() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d')!; MARCAS.forEach(([f, t, l, n, d], i) => {
    const X = (i % 4) * 256, Y = Math.floor(i / 4) * 256; x.save(); x.translate(X, Y); x.beginPath(); x.rect(0, 0, 256, 256); x.clip(); x.fillStyle = f; x.fillRect(0, 0, 256, 256); x.fillStyle = l; if (i % 3 === 0) { x.fillRect(0, 0, 256, 34); x.fillRect(0, 214, 256, 8); } else if (i % 3 === 1) x.fillRect(0, 168, 256, 88); else { x.fillRect(16, 16, 224, 5); x.fillRect(16, 150, 224, 5); }
    x.textAlign = 'center'; x.fillStyle = t; x.font = '800 54px "Archivo Variable", sans-serif'; x.fillText(n, 128, 110, 226); x.font = '500 23px "Archivo Variable", sans-serif'; x.fillText(d, 128, 145, 220); x.fillStyle = i % 3 === 1 ? f : t; x.font = '500 15px "Archivo Variable", sans-serif'; x.textAlign = 'left'; x.fillText('Cont. ' + (i % 2 ? '500 ml' : '100 ud.'), 20, 204); for (let b = 0, q = 156; b < 22; b++) { const w = 1 + ((b * 7 + i) % 3); if (q + w > 238) break; x.fillRect(q, 184, w, 28); q += w + 1 + ((b * 5 + i) % 2); } x.restore();
  }); const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 8; return T;
}
