import * as THREE from 'three/webgpu';
import { mach, org, useRaw, working } from '../../org/org';
import type { Handle, Point, Socket } from '../hands/Hands';
import { clamp } from '../Stage';
import { Guia, halo, Modulo, nota, Q, Sitio, V } from './Modulo';

const COPAS = [-0.72, 0, 0.72], GANCHO = [[-0.19, 0.47, 0], [0.02, 0.61, 0.03], [0.2, 0.42, 0]] as const, TONO = [523, 392, 659], COLOR = ['#ffb55a', '#4dffa8', '#b98aff'];
/** Virelia: colocar, afinar, recoger al compás y clasificar. */
export class Virelia extends Modulo {
  g = 0; ok = 0; luz = -1; bien = 0; hechos = 0; afinado = 1; perilla!: Point; private copas: Socket[] = []; private ganchos: Socket[] = []; private plantas: THREE.Object3D[] = []; private aguja!: THREE.Object3D; private zona!: THREE.Object3D; private pomo!: THREE.Object3D; private halos: THREE.Sprite[] = []; private luzT = 0; private dentro = 0; private fuera = 0; private son = 0; private cuencos: THREE.Object3D[] = []; private fallo = 0; tipos: number[] = [];
  constructor(b: ConstructorParameters<typeof Modulo>[0], s: Sitio, private mesa: Sitio) { super(b, 'v', s); }
  private mw = (x: number, y: number, z: number, o = V()) => o.set(x, y, z).applyAxisAngle(V(0, 1, 0), this.mesa.yaw).add(V(this.mesa.x, 0, this.mesa.z));
  /** hacia dónde quiere ir la aguja */
  meta(t = this.t) { const a = (this.seed % 100) / 9, w = 0.62 + this.b.nivel * 0.1; return clamp(0.5 + 0.3 * Math.sin(t * w + a) + 0.1 * Math.sin(t * w * 2.3 + a * 2), 0.08, 0.92); }
  get ancho() { return [0.095, 0.095, 0.125, 0.18][mach('resonador')] ?? 0.095; }
  build() {
    const h = this.h, H = this.H; this.fix('cuna', 0, 0, 0); this.solid(0, 0.42, 0, 1.15, 0.42, 0.3); this.fix('resonador', -1.62, 0, 0.02); this.solid(-1.62, 0.68, 0.02, 0.28, 0.68, 0.21); this.tapable = [0, 1.85, 0.05];
    const m = this.mesa; h.fixture('cuencos', m.x, 0, m.z, m.yaw); h.solid(m.x, 0.41, m.z, 1, 0.415, 0.31, m.yaw); { const q = this.mw(0, 1.12, -0.27); h.solid(q.x, q.y, q.z, 1, 0.17, 0.02, m.yaw); }
    if (mach('clasificadora')) { const q = this.mw(0.84, 0.826, 0.05); h.fixture('clasificadora', q.x, q.y, q.z, m.yaw).scale.setScalar(0.62); const l = this.mw(0.72, 0.95, 0.12); h.fixture('piloto', l.x, l.y, l.z, m.yaw); }
    this.aguja = this.fix('aguja', -1.62, 1.18, 0.236); this.zona = this.fix('zona', -1.62, 1.18, 0.234); this.pomo = this.fix('perilla', -1.62, 0.9, 0.222); this.pomo.scale.setScalar(1.25);
    COPAS.forEach((x, i) => { this.copas.push(H.socket({ id: 'v.c' + i, label: 'Hueco para el bulbo', takes: ['bulbo'], at: (o) => this.v(o, x, 0.975, 0), quat: (q) => this.q(q), r: 0.2, on: () => this.fase === 'vacia', seated: () => h.audio.bell(TONO[i] / 2, 0.5) })); const p = this.fix(['tallo', 'tallo1', 'tallo2'][i], x, 0.94, 0, i * 0.5 - 0.5); p.visible = false; this.plantas.push(p); });
    COPAS.forEach((x, i) => GANCHO.forEach(([gx, gy, gz], j) => { const a = i * 0.5 - 0.5, c = Math.cos(a), s = Math.sin(a), k = i * 3 + j; this.ganchos.push(H.socket({ id: 'v.g' + k, label: 'Campanilla', takes: [], ghost: false, at: (o) => this.v(o, x + gx * c + gz * s, 0.94 + gy, -gx * s + gz * c), quat: (q) => this.q(q, k), r: 0.1, on: () => false, locked: () => this.fase !== 'cantar', freed: (_o, remote) => { if (!remote) this.coge(k); } })); const l = halo(COLOR[0], 0.34); l.visible = false; this.halos.push(l); h.fx.group.add(l); h.movers.push(l); }));
    for (let i = 0; i < 3; i++) H.socket({ id: 'v.b' + i, label: ['Campanillas lisas', 'Campanillas largas', 'Campanillas anchas'][i], takes: ['campana0', 'campana1', 'campana2'], ghost: false, at: (o) => this.mw((i - 1) * 0.55, 0.93, 0.06, o), quat: (q) => q.setFromAxisAngle(V(0, 1, 0), 0), r: 0.24, on: () => true, seated: (o, remote) => { const net = o.net!, tipo = +o.kind.slice(7); if (!remote) this.guarda(net, tipo, i); H.forget(o); } });
    this.perilla = H.point({ id: 'v.p', v: 0.5, label: () => (this.t - this.fallo < 0.6 ? 'Desafina' : 'Resonador'), prompt: 'Gira y sigue la zona verde', tool: null, mode: 'turn', r: 0.13, at: (o) => this.v(o, -1.62, 0.9, 0.27), dir: (o) => this.d(o, 0, 0, -1), on: () => this.fase === 'brotar' && working('resonador') && !this.b.visita, work: (_h, turn, dt) => this.afina(turn, dt) });
    H.cells.on('v:g', (v) => { this.g = v as number; }); H.cells.on('v:l', (v) => { this.luz = v as number; if (this.luz >= 0 && this.fase === 'cantar') h.audio.bell(TONO[this.tipos[this.luz]] ?? 523, 0.9, { x: this.s.x, y: 1.4, z: this.s.z }); }); H.cells.on('v:ok', (v) => { this.ok = v as number; });
    this.abre('vacia');
  }
  protected entra(f: string) {
    const H = this.H, h = this.h; for (const l of this.halos) l.visible = false;
    if (f === 'vacia') { for (const c of this.copas) { if (c.by) H.forget(c.by); H.cells.set('s:' + c.id, ''); } for (let i = 0; i < 9; i++) this.quita(`v.${this.n - 1}.${i}`); this.g = 0; this.ok = this.hechos = this.bien = 0; for (const p of this.plantas) p.visible = false; for (const c of this.cuencos) h.fx.group.remove(c); this.cuencos = []; this.surtir(); }
    else if (f === 'brotar') { this.dentro = this.fuera = 0; this.g = 0; H.cells.set('v:g', 0); for (const p of this.plantas) p.visible = true; for (const c of this.copas) { if (c.by) H.forget(c.by); } if (this.b.manda) { useRaw('bulbo', 3); this.b.wear('resonador'); } this.b.say('mara', ['Ahora música. Persigue la zona verde.', 'Afina. Despacio. Con amor o con método.'][this.n % 2]); }
    else if (f === 'cantar') { this.g = 1; this.ok = this.hechos = this.bien = 0; this.luz = -1; this.luzT = 0.8; this.tipos = this.rng.shuffle([0, 0, 0, 1, 1, 1, 2, 2, 2]); for (const p of this.plantas) p.visible = true; this.tipos.forEach((k, i) => { if (H.cells.get(`v:h:v.${this.n}.${i}`)) return; const s = this.ganchos[i], p = s.at(V()); const o = this.H.thing(`v.${this.n}.${i}`, 'campana' + k, p.x, p.y, p.z); H.seat(s, o, !this.b.manda); (this.halos[i].material as THREE.SpriteMaterial).color.set(COLOR[k]); h.after(i * 0.09, () => h.audio.bell(TONO[k] * (1 + i / 12), 0.5)); }); H.cells.set('v:ok', 0); }
  }
  /** Bulbos listos para plantar, si los hay. */
  surtir() { if (this.fase !== 'vacia') return; const n = Math.min(3, org.get().raws.bulbo); for (let i = 0; i < 3; i++) { const id = `bulbo.${this.n}.${i}`; if (i < n && !this.H.names.has(id)) this.thing(id, 'bulbo', [-0.42, -0.32, 0.36][i], 0.89, [0.16, 0.24, 0.2][i]); } }
  private afina(turn: number, dt: number) {
    const v = clamp(this.perilla.v + turn * 0.17 + Math.sin(this.t * 3.1) * 0.0006), e = Math.abs(v - this.meta()), a = this.h.audio; if (e < this.ancho) { this.dentro += dt; const g = this.g + dt / 9; this.g = g; if ((this.son -= dt) <= 0) { this.son = 0.42; a.bell([392, 440, 523, 587, 659, 784][Math.floor(g * 6) % 6], 0.55); } this.H.cells.set('v:g', Math.min(1, Math.round(g * 50) / 50)); if (g >= 1 && this.fase === 'brotar') { this.afinado = this.dentro / (this.dentro + this.fuera * 0.8 + 0.01); this.va('cantar', String(Math.round(this.afinado * 100))); } } else { this.fuera += dt; this.fallo = this.t; if ((this.son -= dt) <= 0) { this.son = 0.5; a.sour(180 + e * 300); this.b.heat(0.25); } } return v;
  }
  private coge(k: number) { const lit = k === this.luz, a = this.h.audio; a.bell(TONO[this.tipos[k]] * (lit ? 2 : 0.5), 1); if (lit) { this.H.cells.set('v:ok', this.ok + 1); this.H.pop(['¡A tiempo!', '¡Justo!', '¡Din don!'][this.ok % 3]); } else { this.H.pop('Se ha ofendido', false); a.sour(150); } this.luzT = 0.25; if (working('clasificadora')) { const net = `v.${this.n}.${k}`, tipo = this.tipos[k]; this.h.after(0.4, () => { const o = this.H.names.get(net); if (!o) return; this.H.forget(o); const mal = Math.random() < [0, 0.14, 0.05, 0][mach('clasificadora')]; this.guarda(net, tipo, mal ? (tipo + 1) % 3 : tipo); }); } }
  /** Una campanilla cae en un cuenco. */
  private guarda(net: string, tipo: number, cuenco: number) { const id = 'v:h:' + net; if (this.H.cells.get(id)) return; this.H.cells.set(id, `${tipo},${cuenco}`); this.cuenta(tipo, cuenco); if (tipo === cuenco) this.h.audio.bell(TONO[tipo] * 1.5, 0.6); else { this.h.audio.sour(210); this.H.pop('Ese cuenco no era', false); } }
  private vistos = new Set<string>();
  private cuenta(tipo: number, cuenco: number) { const k = this.cuencos.length, a = k * 2.4, q = this.mw((cuenco - 1) * 0.55 + Math.cos(a) * 0.055, 0.9 + (k % 3) * 0.018, 0.06 + Math.sin(a) * 0.055); const o = this.h.fixture('campana' + tipo, q.x, q.y, q.z, a); o.rotation.x = 0.7; this.cuencos.push(o); this.hechos++; if (tipo === cuenco) this.bien++; }
  private faltan() { let n = 0; for (let i = 0; i < 9; i++) if (!this.H.cells.get(`v:h:v.${this.n}.${i}`)) n++; return n; }
  tick(dt: number) {
    this.t += dt; const h = this.h, C = this.H.cells;
    if (this.fase === 'vacia' && this.copas.every((c) => c.by) && this.t > 0.5 && this.b.manda && working('resonador')) this.va('brotar');
    const g = this.fase === 'cantar' ? 1 : this.g; this.plantas.forEach((p, i) => { if (!p.visible) return; const s = 0.12 + 0.88 * Math.min(1, g * 1.02), w = Math.sin(this.t * 2.2 + i * 2) * 0.03 * (this.fase === 'brotar' && this.t - this.fallo > 0.4 ? 2 : 1); p.scale.set(s, s, s); p.rotation.z = w; });
    const v = this.perilla.v, giro = (q: number) => (0.5 - q) * 2.4; this.aguja.rotation.z = giro(v) + Math.sin(this.t * 31) * (this.t - this.fallo < 0.3 && this.fase === 'brotar' ? 0.03 : 0.004); this.pomo.rotation.z = -v * 5; const on = this.fase === 'brotar'; this.zona.visible = on; if (on) { this.zona.rotation.z = giro(this.meta()); this.zona.scale.x = this.ancho * 14; }
    if (this.H.busy?.t === 'point' && this.H.busy.o === this.perilla) h.meterNow = { label: 'Crecimiento', v: this.g };
    if (this.fase === 'cantar') {
      if (this.b.manda) { this.luzT -= dt; if (this.luzT <= 0) { this.luzT = Math.max(1.5, 2.7 - this.b.nivel * 0.25); const libres = this.ganchos.flatMap((s, i) => (s.by && i !== this.luz ? [i] : [])); const n = libres.length ? libres[Math.floor(this.rng() * libres.length)] : this.ganchos.findIndex((s) => s.by); if (n !== this.luz) C.set('v:l', n); } }
      this.halos.forEach((l, i) => { const b = this.ganchos[i].by, on2 = !!b && i === this.luz; l.visible = !!b; if (b) { l.position.copy(b.pos); const s = on2 ? 0.52 + Math.sin(this.t * 9) * 0.06 : 0.17; l.scale.setScalar(l.scale.x + (s - l.scale.x) * 0.2); (l.material as THREE.SpriteMaterial).opacity = on2 ? 1 : 0.35; } });
      for (let i = 0; i < 9; i++) { const id = `v:h:v.${this.n}.${i}`, q = C.str(id); if (q && !this.vistos.has(id)) { this.vistos.add(id); if (this.hechos < 9 - this.faltan()) { const [a, b] = q.split(',').map(Number); this.cuenta(a, b); } this.quita(`v.${this.n}.${i}`); } }
      if (!this.faltan() && this.b.manda && !this.cerrando) { this.cerrando = true; h.after(1.1, () => { this.cerrando = false; const tune = (+C.str('m:v').split('|')[3] || 60) / 100, q = tune * 0.35 + (this.ok / 9) * 0.4 + (this.bien / 9) * 0.25; const n = (9 + (mach('resonador') >= 3 ? 3 : 0)) * this.b.doble; const at = this.mw(0, 1.1, 0.1); this.b.produced('virelia', nota(q + (mach('resonador') - 1) * 0.03), n, [at.x, at.y, at.z]); this.va('vacia'); }); }
    }
  }
  private cerrando = false;
  guia(): Guia | null {
    const p = this.p(0, 1.3, 0); if (!working('resonador')) return null; if (this.fase === 'vacia') { const n = this.copas.filter((c) => c.by).length; return org.get().raws.bulbo >= 3 || n ? { text: 'Coloca los bulbos en sus cuencos', spot: p, count: `${n} / 3` } : { text: 'Compra bulbos con el móvil', spot: null }; }
    if (this.fase === 'brotar') return { text: 'Afina el resonador para que crezcan', spot: this.p(-1.62, 1.2, 0.2), count: Math.round(this.g * 100) + '%' }; const col = this.ganchos.filter((g) => g.by).length; const m = this.mw(0, 1.2, 0); return col ? { text: 'Coge la campanilla que brilla y échala a su cuenco', spot: this.H.held ? [m.x, m.y, m.z] : p, count: `${9 - this.faltan()} / 9` } : { text: 'Clasifica las campanillas por su forma', spot: [m.x, m.y, m.z], count: `${9 - this.faltan()} / 9` };
  }
}
void Q; export type { Handle };
