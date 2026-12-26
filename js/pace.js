// Fluidez: elige con qué calidad empezar según la tarjeta gráfica y, en Automática, ajusta el detalle mientras se juega.
// Nunca toca la partida: lo aprendido se guarda aparte, en este navegador.
const KEY = 'hondo.fluidez', STEPS = [[1, 0], [.86, 0], [.86, 1], [.74, 1], [.7, 2], [.6, 2], [.5, 2]], WIN = 45;
export function gpuName(gl) { try { const e = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''); } catch { return ''; } }
export function startQ(gpu, touch, mem, cores) {
  const g = gpu.toLowerCase(), n = +(/(?:adreno|mali-g|xclipse)\D*(\d+)/.exec(g)?.[1] || 0); if (/swiftshader|llvmpipe|basic render|software/.test(g)) return 0;
  if (touch) { if (/apple/.test(g)) return cores >= 4 ? 1 : 0; if (/adreno/.test(g)) return n >= 650 && mem >= 6 ? 1 : 0; if (/mali-g/.test(g)) return (n >= 77 && n < 100 || n >= 610) && mem >= 6 ? 1 : 0; if (/xclipse/.test(g)) return 1; return 0; }
  if (/intel/.test(g) && !/arc/.test(g)) return /iris|xe/.test(g) && cores >= 8 ? 1 : 0; if (/apple|nvidia|geforce|rtx|radeon rx/.test(g)) return cores >= 6 ? 2 : 1; return cores >= 8 ? 1 : 0;
}
export class Pace {
  constructor(app) { this.app = app; this.i = 0; this.q = null; this.t = []; this.good = 0; this.bad = {}; this.now = 0; this.skip = 60; try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && [0, 1, 2].includes(o.q)) { this.q = o.q; this.i = Math.max(0, Math.min(STEPS.length - 1, o.i | 0)); } } catch { /* sin almacenamiento */ } }
  get auto() { return this.app.store.s.settings.quality === 'auto'; }
  get scale() { return this.auto ? STEPS[this.i][0] : 1; } get lite() { return this.auto ? STEPS[this.i][1] : 0; }
  reset() { this.t = []; this.skip = 60; this.good = 0; this.try = null; }
  save(q) { try { localStorage.setItem(KEY, JSON.stringify({ q, i: this.i })); } catch { /* sin almacenamiento */ } }
  set(i) { const a = this.app; this.i = i; a.scale = this.scale; a.world.lite(this.lite); a.resize(); this.t = []; this.skip = 20; this.good = 0; this.save(a.world.q); }
  frame(raw) {
    const a = this.app; this.now += Math.min(raw, 1); if (this.down != null) { this.later(); return; } if (!this.auto || a.frozen || a.studio.active || raw > .4) { this.t = []; return; } if (this.skip > 0) { this.skip--; return; }
    this.t.push(raw); if (this.t.length < WIN) return; const m = this.t.sort((x, y) => x - y)[WIN >> 1]; this.t = []; this.judge(m);
  }
  // m: segundos por fotograma (mediana). Baja un paso si no llega; sube despacio si va sobrado.
  judge(m) {
    const a = this.app, last = STEPS.length - 1;
    if (this.cap && m < this.cap * 1.12) return; this.cap = 0;
    if (m > 1 / 47) {
      this.good = 0; const T = this.try ||= { m, i: this.i, n: 0 };
      // Un móvil en ahorro de batería va siempre a 30: bajar el detalle no sirve de nada, así que se deshace.
      if (T.n >= 2 && m > T.m * .94 && Math.abs(m - 1 / 30) < .0022) { this.cap = m; this.try = null; if (this.i !== T.i) this.set(T.i); return; }
      this.bad[this.i] = this.now; if (this.i < last) { T.n++; this.set(this.i + 1); } else if (a.world.q > 0) { this.down = a.world.q - 1; }
    } else { this.try = null; if (m < 1 / 54 && this.i > 0 && ++this.good >= 8 && !(this.now - this.bad[this.i - 1] < 120)) this.set(this.i - 1); }
  }
  // Cambiar de calidad rehace el mundo: solo en el título o en el menú, nunca en mitad de una partida.
  later() { const a = this.app; if (!this.auto) { this.down = null; return; } if (!['titulo', 'menu'].includes(a.screen) || a.wipe || !a.ready || a.open.on || a.online.on) return; this.q = this.down; this.down = null; this.i = 1; this.save(this.q); this.why = 'Ajustando a tu dispositivo'; a.reloadWorld(); }
}
