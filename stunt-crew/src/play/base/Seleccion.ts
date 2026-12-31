import type * as THREE from 'three/webgpu';
import { Especie, PRODUCTS, Quality, QUALITY } from '../../org/catalog';
import { enMesa, mach, org, porSeleccionar, tomaLote, working } from '../../org/org';
import { KINDS } from '../../physics/Props';
import type { Socket } from '../hands/Hands';
import { Guia, halo, Modulo, V } from './Modulo';

const TOP = 0.86, LUPA = [0, TOP + 0.03, 0.02] as const, BANDEJA = [-0.74, 0.74, 1.2] as const;
/** Bandejas: la corriente a la izquierda del todo no: van seguidas, de peor a mejor, al otro lado de la mesa de luz. */
const DESTINO = [0.46, 0.78, 1.1], OJO = [['Abierta', 'color apagado'], ['Compacta', 'buen color'], ['Muy compacta', 'color vivo, resina']];
/** Mesa de selección: cada cosecha se mira flor a flor bajo la lámpara y se reparte por calidad. */
export class Seleccion extends Modulo {
  p_: Especie | '' = ''; piezas: number[] = []; private lupa!: Socket; private hechas: THREE.Object3D[] = []; private vistos = new Set<string>(); private mira = 0; private cerrando = false; private espera = 0; private maquina = 0; private luz!: THREE.Sprite; private leida = '';
  build() {
    const h = this.h, H = this.H; this.fix('seleccion', 0, 0, 0); this.solid(0.08, 0.42, 0, 1.24, 0.43, 0.33); this.solid(0.08, 1.02, -0.3, 1.24, 0.14, 0.03); void BANDEJA; this.tapable = [0.05, 1.32, 0.02];
    if (mach('clasificadora')) { this.fix('clasificadora', -0.36, TOP, -0.12); this.fix('piloto', -0.2, TOP + 0.2, 0.06); }
    this.luz = halo('#e9efff', 0.55); this.luz.position.copy(this.v(V(), LUPA[0], TOP + 0.03, LUPA[2])); (this.luz.material as THREE.SpriteMaterial).opacity = 0.25; h.fx.group.add(this.luz);
    const flores = (['rescoldo', 'escarcha', 'duermevela'] as Especie[]).flatMap((p) => PRODUCTS[p].units);
    this.lupa = H.socket({ id: 's.l', label: 'Mirarla sobre la luz', takes: flores, ghost: false, at: (o) => this.v(o, LUPA[0], TOP + 0.012 + KINDS[this.lupa?.by?.kind ?? 'rescoldo1'].half[1], LUPA[2]), quat: (q) => this.q(q), r: 0.17, on: () => this.fase === 'lote', seated: () => { this.mira = 0; h.audio.clunk(0.25); } });
    for (let i = 0; i < 3; i++) H.socket({ id: 's.b' + i, label: `Bandeja ${QUALITY[i].name}`, takes: flores, ghost: false, at: (o) => this.v(o, DESTINO[i], TOP + 0.09, 0.05), quat: (q) => this.q(q), r: 0.17, on: () => this.fase === 'lote', seated: (o, remote) => { const net = o.net!, k = +net.split('.')[2]; H.forget(o); if (!remote) this.guarda(k, i); } });
    this.abre('vacia');
  }
  protected entra(f: string, dato: string) {
    const H = this.H; if (f === 'vacia') { for (const [k] of [...H.names]) if (k.startsWith('s.')) this.quita(k); H.cells.set('s:s.l', ''); for (const o of this.hechas) this.h.fx.group.remove(o); this.hechas = []; this.vistos.clear(); this.piezas = []; this.p_ = ''; this.espera = 0.6; if (this.b.manda) enMesa(false); return; }
    const [p, q] = dato.split('|'); this.p_ = p as Especie; this.piezas = [...q].map(Number); this.maquina = 1.2; if (this.b.manda) enMesa(true);
    this.piezas.forEach((v, i) => { if (!H.cells.get(this.cel(i))) this.thing(`s.${this.n}.${i}`, PRODUCTS[this.p_ as Especie].units[v], -1.0 + (i % 4) * 0.135, TOP + 0.09, -0.07 + Math.floor(i / 4) * 0.16, i * 1.9); });
  }
  private cel = (i: number) => `s:h:${this.n}.${i}`;
  /** Una flor queda en una bandeja. Se apunta una vez y la oyen todos. */
  private guarda(i: number, b: number) { const id = this.cel(i); if (this.H.cells.get(id)) return; this.H.cells.set(id, `b${b}`); const ok = b === this.piezas[i]; this.h.audio.cloth(0.6); this.H.pop(ok ? QUALITY[b].name : b > this.piezas[i] ? 'No llega a esa calidad' : 'Valía más que eso', ok); }
  private faltan() { return this.piezas.filter((_q, i) => !this.H.cells.get(this.cel(i))).length; }
  private coloca() { this.piezas.forEach((v, i) => { const id = this.cel(i), c = this.H.cells.str(id); if (!c || this.vistos.has(id)) return; this.vistos.add(id); this.quita(`s.${this.n}.${i}`); const b = +c[1], k = this.hechas.length, a = k * 2.4, o = this.fix(PRODUCTS[this.p_ as Especie].units[v], DESTINO[b] + Math.cos(a) * 0.055, TOP + 0.045 + (k % 3) * 0.012, 0.05 + Math.sin(a) * 0.075, a); o.rotation.x = 1.35; this.hechas.push(o); }); }
  tick(dt: number) {
    this.t += dt; const m = this.lupa.by; if (this.fase === 'vacia') { if (this.b.manda && (this.espera -= dt) <= 0) { this.espera = 0.8; const l = org.get().lotes[0]; if (l && !this.b.visita && (this.b.cerca(this.s) < 4 || working('clasificadora'))) this.va('lote', `${l.p}|${l.q.join('')}`); } return; }
    this.coloca(); (this.luz.material as THREE.SpriteMaterial).opacity = m ? 0.5 : 0.22;
    if (m?.net) { this.mira = Math.min(1, this.mira + dt * 1.5); const v = this.piezas[+m.net.split('.')[2]] ?? 0; if (this.h.dist(this.s.x, this.s.z) < 2.4) this.h.meterNow = { label: this.mira < 1 ? 'Mirándola a contraluz' : `${OJO[v][0]}, ${OJO[v][1]}`, v: this.mira * [0.2, 0.55, 0.92][v], lo: 0.36, hi: 0.76 }; if (this.mira >= 1 && this.leida !== m.net) { this.leida = m.net; this.h.audio.bell(520 + v * 160, 0.3); } } else this.leida = '';
    if (!this.b.manda) return; if (working('clasificadora') && !this.b.visita && (this.maquina -= dt) <= 0) { this.maquina = [9, 1.7, 1.3, 0.9][mach('clasificadora')]; const i = this.piezas.findIndex((_q, k) => !this.H.cells.get(this.cel(k)) && this.H.held?.net !== `s.${this.n}.${k}` && m?.net !== `s.${this.n}.${k}`); if (i >= 0) { const mal = Math.random() < [0, 0.16, 0.06, 0][mach('clasificadora')]; this.guarda(i, mal ? Math.max(0, this.piezas[i] - 1) : this.piezas[i]); if (i === 0) this.b.wear('clasificadora', 0.7); } }
    if (!this.faltan() && !this.cerrando) { this.cerrando = true; const p = this.p_ as Especie, n = [0, 0, 0]; this.piezas.forEach((v, i) => { const b = +this.H.cells.str(this.cel(i))[1]; n[b <= v ? b : Math.max(0, v - 1)]++; }); this.h.after(0.9, () => { tomaLote(); let d = 0; ([2, 1, 0] as Quality[]).forEach((q) => { if (n[q]) { this.h.after(d, () => this.b.produced(p, q, n[q], this.p(0.78, 1.15, 0.05))); d += 0.55; } }); this.h.after(d, () => { this.cerrando = false; this.va('vacia'); }); }); }
  }
  guia(): Guia | null {
    if (this.fase === 'vacia') return porSeleccionar() ? { text: 'Hay cosecha sin seleccionar', spot: this.p(0, 1.3, 0.1), count: String(porSeleccionar()) } : null; const c = `${this.piezas.length - this.faltan()} / ${this.piezas.length}`, o = this.H.held; if (this.lupa.by) return { text: 'Decide su bandeja: Corriente, Selecta o Reserva', spot: this.p(0.78, 1.25, 0.05), count: c }; return o?.net?.startsWith('s.') ? { text: 'Ponla sobre la mesa de luz', spot: this.p(LUPA[0], 1.15, 0.02), count: c } : { text: 'Coge una flor de la cosecha', spot: this.p(-0.8, 1.15, 0), count: c };
  }
}
