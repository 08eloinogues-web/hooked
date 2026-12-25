import * as THREE from '../vendor/three.module.min.js';
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const H = new Float32Array(65536); { const r = rng(91); for (let i = 0; i < 65536; i++) H[i] = r(); }
// Ruido de valor 2D; per>0 lo hace repetible en mosaico.
export function noise(x, y, per = 256) { const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * fx * (fx * (fx * 6 - 15) + 10); fy = fy * fy * fy * (fy * (fy * 6 - 15) + 10); const m = v => ((v % per) + per) % per, a = m(xi), b = m(xi + 1), c = m(yi) * 256, d = m(yi + 1) * 256; return lerp(lerp(H[a + c], H[b + c], fx), lerp(H[a + d], H[b + d], fx), fy); }
export function fbm(x, y, o = 4, per = 256) { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x + i * 17, y + i * 31, per); n += a; a *= 0.5; x *= 2; y *= 2; per = Math.min(256, per * 2); } return s / n; }
export function ridged(x, y, o = 5) { let s = 0, a = 0.5, n = 0, w = 1; for (let i = 0; i < o; i++) { let v = 1 - Math.abs(noise(x + i * 13, y + i * 7) * 2 - 1); v *= v; s += a * v * w; w = clamp(v * 1.6); n += a; a *= 0.5; x *= 2.05; y *= 2.05; } return s / n; }
export const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
export const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
export function tex(c, srgb = true, rep = false) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
// Acumulador de geometría: posiciones, uv, color y atributos extra en un solo buffer.
export class Geo {
  constructor(extra = {}) { this.p = []; this.n = []; this.uv = []; this.c = []; this.i = []; this.x = {}; for (const k in extra) this.x[k] = []; }
  v(x, y, z, u = 0, v = 0, c = 1, n = null, ex = null) { this.p.push(x, y, z); this.uv.push(u, v); if (typeof c === 'number') this.c.push(c, c, c); else this.c.push(...c); if (n) this.n.push(...n); for (const k in this.x) this.x[k].push(ex ? ex[k] || 0 : 0); return this.p.length / 3 - 1; }
  q(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  add(g, m, col = 1) { g = g.index ? g : g; const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, o = this.p.length / 3, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); const n = new THREE.Vector3().fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.v(v.x, v.y, v.z, U ? U.getX(i) : 0, U ? U.getY(i) : 0, col, [n.x, n.y, n.z]); } if (g.index) for (const k of g.index.array) this.i.push(k + o); else for (let i = 0; i < P.count; i++) this.i.push(i + o); return this; }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); for (const k in this.x) g.setAttribute(k, new THREE.Float32BufferAttribute(this.x[k], 1)); g.setIndex(this.i); if (this.n.length === this.p.length) g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); else g.computeVertexNormals(); return g; }
}
export const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
export function dispose(root) { root.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { for (const k in m) if (m[k]?.isTexture && !m[k].userData.shared) m[k].dispose(); m.dispose(); } }); }

// Suma a un color otro escalado (THREE.Color no lo ofrece encadenado).
export const addC = (a, b, k) => { a.r += b.r * k; a.g += b.g * k; a.b += b.b * k; return a; };
