// La barra de pesca: un visor de cristal bajo el agua donde se ve al pez moverse. Pintada en 2D, muy barata.
import { LOOK } from './fish.js';
import { splitFish, VARIANTS } from './variants.js';
import { clamp, lerp, sm, mix3, canvas, fbm } from './util.js';

// Perfil del pez visto de lado, sacado de los mismos datos que su modelo 3D. dark: solo la silueta.
const W = 320, H = 152, store = new Map();
export function fishSprite(key, dark) {
  const id = key + (dark ? '-' : ''); let c = store.get(id); if (c) return c; if (store.size > 8) store.clear(); store.set(id, c = paint(key, dark)); return c;
}
function paint(key, dark) {
  const [id, v] = splitFish(key), L = LOOK[id], P = L?.p || [[0, .02, .02], [.3, .08, .06], [.7, .05, .05], [1, .02, .02]], len = L?.len || .8, big = Math.max(...P.map(p => p[1] + p[2])), S = Math.min(W * .96, H * .56 / big), X = t => W * .98 - t * len * S, my = H * .52;
  const at = (t, k) => { let i = 1; while (i < P.length - 1 && P[i][0] < t) i++; const a = P[i - 1], b = P[i]; return lerp(a[k], b[k], sm(0, 1, clamp((t - a[0]) / (b[0] - a[0])))) * S * (t < .03 ? Math.sqrt(clamp(t / .03)) * .7 + .3 : 1); }, col = L?.col || [[40, 60, 70], [120, 140, 150], [230, 230, 220]];
  return canvas(W, H, g => {
    const ink = c => dark ? '#04141c' : c; g.lineJoin = 'round';
    // Cola y aletas
    for (const F of L?.fins || []) {
      if (F[0] === 'd' || F[0] === 'a') { const [, a, b, h, sh, cc] = F, s = F[0] === 'd' ? 1 : -1, k = s > 0 ? 1 : 2; g.fillStyle = ink(cc); g.beginPath(); g.moveTo(X(a), my - s * at(a, k) * .8); const n = 9; for (let i = 0; i <= n; i++) { const q = i / n, t = lerp(a, b, q), e = sh === 'sickle' ? (1 - q) ** 1.4 : sh === 'long' || sh === 'mane' ? 1 - q * .4 : sh === 'sail' ? Math.sin(q * 2.6) : Math.sin(Math.PI * (q * .75 + .2)); g.lineTo(X(t) - h * S * e * .5, my - s * (at(t, k) + h * S * Math.max(0, e))); } g.lineTo(X(b), my - s * at(b, k) * .8); g.fill(); }
      else if (F[0] === 'c') { const [, ty, l, h, cc] = F, x = X(1) + 4, b = at(1, 1), q = l * S, e = h * S, d = { fork: .5, lunate: .25, trunc: .92, round: 1.15, veil: .75, hetero: .5, tri: 1.05 }[ty] ?? .8; g.fillStyle = ink(cc); g.beginPath(); g.moveTo(x, my - b); g.quadraticCurveTo(x - q * .4, my - e * .45, x - q, my - e); g.quadraticCurveTo(x - q * d, my - e * .3, x - q * d, my); g.quadraticCurveTo(x - q * d, my + e * .3, x - q * (ty === 'hetero' ? .6 : 1), my + e * (ty === 'hetero' ? .5 : 1)); g.quadraticCurveTo(x - q * .4, my + e * .45, x, my + b); g.fill(); }
    }
    g.beginPath(); for (let i = 0; i <= 40; i++) g.lineTo(X(i / 40), my - at(i / 40, 1)); for (let i = 40; i >= 0; i--) g.lineTo(X(i / 40), my + at(i / 40, 2)); g.closePath();
    if (dark) { g.fillStyle = '#04141c'; g.fill(); return; }
    // Piel: la misma pintura que en 3D, a poca resolución.
    const w = 176, h = 60, skin = canvas(w, h, q => { const im = q.createImageData(w, h), tint = VARIANTS[v]?.color, tc = tint && [1, 3, 5].map(i => parseInt(tint.slice(i, i + 2), 16)); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = 1 - x / w, vv = y / h; let c = vv < .45 ? mix3(col[0], col[1], sm(.08, .42, vv)) : mix3(col[1], col[2], sm(.5, .84, vv)); if (L?.pat) c = L.pat(u, vv, c); if (tc) c = mix3(c, tc, .55); const k = .78 + .5 * Math.exp(-(((vv - .28) / .16) ** 2)) - .3 * sm(.6, 1, vv); im.data.set([c[0] * k, c[1] * k, c[2] * k, 255], (y * w + x) * 4); } q.putImageData(im, 0, 0); });
    g.save(); g.clip(); for (let i = 0; i < 44; i++) { const t = (i + .5) / 44, a = at(t, 1), b = at(t, 2), xw = len * S / 44; g.drawImage(skin, w * (1 - t) - 1, 0, 2, h, X(t) - xw / 2 - .5, my - a, xw + 1, a + b); } g.restore();
    const e = L?.eye || [.1, .4, .012], ex = X(e[0]), ey = my - at(e[0], 1) + (at(e[0], 1) + at(e[0], 2)) * e[1], r = Math.max(4, e[2] * S * 1.2); g.fillStyle = e[3] || '#d8c060'; g.beginPath(); g.arc(ex, ey, r, 0, 7); g.fill(); g.fillStyle = '#05080a'; g.beginPath(); g.arc(ex, ey, r * .55, 0, 7); g.fill();
    g.strokeStyle = 'rgba(8,16,20,.4)'; g.lineWidth = 2.4; g.beginPath(); g.ellipse(X(L?.gill || .235) + 5, my, 7, at(.23, 1) * .8, 0, -1.4, 1.4); g.stroke();
  });
}

const SEA = { lago: ['#1d6f7a', '#0c3a48', '#06212c'], rio: ['#2b8089', '#124653', '#08262f'], manglar: ['#4d6f3e', '#23402c', '#101f18'], costa: ['#23a6b8', '#0b6484', '#063550'], abismo: ['#143a6a', '#0a1c42', '#040a1e'], fiordo: ['#3d7f98', '#173f58', '#0a2234'], volcan: ['#5a3730', '#2c1c22', '#140c12'] };
let caus, weed;
// Redes de luz del fondo, en mosaico.
const mesh = () => caus ||= canvas(192, 96, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = fbm(x / 16, y / 16, 3, 12), b = fbm(x / 16 + 7, y / 16 + 3, 3, 12), k = Math.max(0, 1 - Math.abs(a - .5) * 13) ** 2 + Math.max(0, 1 - Math.abs(b - .5) * 15) ** 2 * .7; im.data.set([215, 255, 240, 255 * Math.min(1, k) * .5 * sm(0, 10, y) * sm(0, 14, h - y)], (y * w + x) * 4); } g.putImageData(im, 0, 0); });

export class Visor {
  constructor(c) { this.c = c; this.g = c.getContext('2d'); this.t = 0; this.dir = 1; this.flip = 1; this.x = .5; this.b = Array.from({ length: 9 }, (_, i) => ({ x: Math.random(), y: Math.random(), s: .4 + Math.random() })); this.foam = 0; this.size(); }
  size() { const r = Math.min(1.75, devicePixelRatio || 1), w = this.c.clientWidth, h = this.c.clientHeight; if (!w) return false; if (this.w !== w || this.h !== h) { this.w = w; this.h = h; this.c.width = w * r; this.c.height = h * r; this.r = r; } return true; }
  draw(f, key, zone, dt) {
    if (!this.size()) return; const g = this.g, w = this.w, h = this.h, t = this.t += dt, C = SEA[zone] || SEA.lago, X = f.pos * w, air = f.jump > 0, pull = f.surge > 0; g.setTransform(this.r, 0, 0, this.r, 0, 0);
    if (this.bgk !== zone + h) { this.bgk = zone + h; const q = this.bg = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, C[0]); q.addColorStop(.45, C[1]); q.addColorStop(1, C[2]); }
    g.fillStyle = this.bg; g.fillRect(0, 0, w, h);
    const m = mesh(), k = h / 96 * 1.5, mw = 192 * k; g.globalCompositeOperation = 'lighter'; g.globalAlpha = .34; for (let x = -((t * 9) % mw); x < w; x += mw) g.drawImage(m, x, 0, mw, h); g.globalAlpha = .22; for (let x = -mw + ((t * 6) % mw); x < w; x += mw) g.drawImage(m, x, h * .1, mw, h);
    // La zona buena: un haz de luz verde que entra en el agua.
    const a = (f.zoneC - f.zoneW / 2) * w, zw = f.zoneW * w, inn = Math.abs(f.pos - f.zoneC) <= f.zoneW / 2 && !air; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, inn ? 'rgba(120,255,180,.95)' : 'rgba(84,232,150,.86)'); q.addColorStop(1, inn ? 'rgba(46,190,120,.8)' : 'rgba(26,140,90,.68)'); g.fillStyle = q; g.fillRect(a, 0, zw, h); g.fillStyle = 'rgba(235,255,225,.42)'; g.fillRect(a + zw * .35, 0, zw * .3, h);
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = .4; g.save(); g.beginPath(); g.rect(a, 0, zw, h); g.clip(); for (let x = -((t * 14) % mw); x < w; x += mw) g.drawImage(m, x, 0, mw, h); g.restore(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = 'rgba(240,255,235,.95)'; g.fillRect(a - 1, 0, 2, h); g.fillRect(a + zw - 1, 0, 2, h);
    // Marcas grabadas
    g.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 1; i < 20; i++) g.fillRect(w * i / 20, h - (i % 5 ? 4 : 8), 1, 8);
    // Burbujas y estela
    this.foam += ((pull ? 1 : 0) - this.foam) * Math.min(1, dt * 6); g.fillStyle = 'rgba(225,250,255,.7)'; for (const b of this.b) { b.y -= dt * (.35 + b.s * .4); if (b.y < 0) { b.y = 1; b.x = clamp(f.pos - this.dir * (.03 + Math.random() * .06)); b.s = .3 + Math.random() * (.6 + this.foam); } g.beginPath(); g.arc(b.x * w + Math.sin(t * 5 + b.s * 9) * 2, b.y * h, b.s * 1.9, 0, 7); g.fill(); }
    // El pez: la boca está en el sedal; el cuerpo queda detrás. Hasta que asoma solo se adivina su sombra.
    const dx = f.pos - this.x; this.x = f.pos; if (Math.abs(dx) > .0004) this.dir = Math.sign(dx); this.flip += (this.dir - this.flip) * Math.min(1, dt * 14); const fl = Math.abs(this.flip) < .16 ? .16 * (this.dir || 1) : this.flip, big = clamp(.86 + f.force * .75, .9, 1.55), fh = h * 1.12 * big, fw = fh * W / H, s = fishSprite(key, !f.seen), n = 11, amp = h * (pull ? .085 : .045), sp = pull ? 21 : 11, up = air ? -h * .2 : Math.sin(t * 2.1) * h * .03;
    g.save(); g.translate(X, h * .5 + up); g.scale(fl, 1); if (air) g.rotate(-.25 + Math.sin(t * 24) * .22); for (let i = 0; i < n; i++) { const e = 1 - (i + .5) / n; g.drawImage(s, W * i / n, 0, W / n + .6, H, -fw * (1 - i / n), -fh * .52 + Math.sin(t * sp - e * 3.4) * amp * e, fw / n + 1, fh); } g.restore(); g.globalAlpha = 1;
    // Sedal y anzuelo: la referencia exacta para acertar.
    g.fillStyle = 'rgba(4,12,18,.85)'; g.fillRect(X - 3, 0, 6, h); g.fillStyle = air ? '#9fb4bf' : '#fffef6'; g.fillRect(X - 1.5, 0, 3, h);
    if (pull) { g.fillStyle = `rgba(255,70,60,${.1 + .08 * Math.sin(t * 18)})`; g.fillRect(0, 0, w, h); }
    if (air) { g.fillStyle = 'rgba(4,18,28,.5)'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd98a'; g.fillRect(0, h - 4, w * f.jump / 1.05, 4); }
    // Cristal
    if (this.glk !== h) { this.glk = h; const l = this.gl = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(0,8,14,.55)'); l.addColorStop(.1, 'rgba(255,255,255,.34)'); l.addColorStop(.24, 'rgba(255,255,255,.05)'); l.addColorStop(.8, 'rgba(0,0,0,0)'); l.addColorStop(1, 'rgba(0,8,14,.6)'); } g.fillStyle = this.gl; g.fillRect(0, 0, w, h);
  }
}
