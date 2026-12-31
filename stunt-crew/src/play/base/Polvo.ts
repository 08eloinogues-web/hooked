import type * as THREE from 'three/webgpu';
import { POLVOS, Polvo as PolvoId, PRODUCTS, Quality } from '../../org/catalog';
import { mach, org, useRaw, working } from '../../org/org';
import type { Prop } from '../../physics/Props';
import type { Handle, Socket } from '../hands/Hands';
import { clamp } from '../Stage';
import { Guia, halo, Modulo, nota, Q, V } from './Modulo';

const CARGA = { bruma: 'cargab', oxido: 'cargao', cobalto: 'cargac' } as const;
/** Dosificadora de columna: meter un cartucho, dar presión, abrir la válvula y parar en la marca, tapar y colocar. Una máquina inventada para un producto inventado. */
export class Polvo extends Modulo {
  p_: PolvoId = 'bruma'; presion = 0; valvula!: Handle; bomba!: Handle; peana!: Socket; private rejilla: Socket[] = []; nivel_: Record<string, number> = {}; tapados: Record<string, boolean> = {}; private vista: Record<string, THREE.Object3D> = {}; private aguja!: THREE.Object3D; private arriba = true; private piloto!: THREE.Sprite; private cerrando = false; private cartucho: THREE.Object3D | null = null; private sucio = ''; private derrames = 0;
  get banda(): [number, number] { return mach('dosificadora') >= 3 ? [0.68, 0.9] : [0.74, 0.87]; }
  build() {
    const H = this.H, h = this.h; this.fix('dosificadora', 0, 0, 0); this.solid(0, 0.43, 0, 0.52, 0.43, 0.33); this.solid(-0.2, 1.2, -0.12, 0.2, 0.34, 0.2); this.tapable = [0, 1.95, 0]; this.aguja = this.fix('aguja', -0.2, 1.06, 0.166); this.aguja.scale.setScalar(0.62); const caja = this.fix('cajatapones', 0.22, 0.862, -0.17); caja.scale.setScalar(0.75);
    const v = this.fix('palanca', 0.26, 1.28, 0.24), f = this.fix('palanca', -0.2, 1.5, 0.12); v.scale.setScalar(0.7); f.scale.setScalar(1.1); this.piloto = halo('#cfe0d4', 0.35); h.fx.group.add(this.piloto); h.movers.push(this.piloto); this.piloto.position.set(...this.p(-0.2, 1.06, 0.2));
    const brazo = (px: number, py: number, pz: number, L: number, a0: number, a1: number) => (k: number, o: THREE.Vector3) => { const a = a0 + k * (a1 - a0); return this.v(o, px, py + Math.cos(a) * L, pz + Math.sin(a) * L); };
    H.socket({ id: 'b.k', label: 'Meter el cartucho', takes: Object.values(CARGA), at: (o) => this.v(o, -0.2, 1.79, 0.12), quat: (q) => this.q(q), r: 0.3, on: () => this.fase === 'vacia' && !this.b.visita && working('dosificadora'), locked: () => true, seated: (o, remote) => { const p = POLVOS.find((q) => CARGA[q] === o.kind)!; h.audio.clunk(1); H.forget(o); H.cells.set('s:b.k', ''); if (!remote) this.va('llenar', p); } });
    this.bomba = H.handle({ id: 'b.f', label: () => (this.presion > 0.9 ? 'Presión al máximo' : 'Bomba: arriba y abajo'), r: 0.17, at: brazo(-0.2, 1.5, 0.12, 0.23, 0.35, 2.0), on: () => this.fase !== 'vacia' && !this.b.visita && working('dosificadora'), speed: 4, rest: (k, dt) => Math.max(0, k - dt * 2.4), changed: (k, remote) => { f.rotation.x = 0.35 + k * 1.65; if (remote) return; if (k > 0.85 && this.arriba) { this.arriba = false; this.sube(0.2); h.audio.hiss(0.8); } if (k < 0.3) this.arriba = true; } }); f.rotation.x = 0.35;
    this.valvula = H.handle({ id: 'b.v', label: 'Válvula', r: 0.15, at: brazo(0.26, 1.28, 0.24, 0.15, 0.0, 1.5), on: () => this.fase === 'llenar' && !!this.peana.by && !this.tapados[this.peana.by.net!] && !this.b.visita, speed: 3, rest: (k, dt) => Math.max(0, k - dt * 5), changed: (k) => { v.rotation.x = k * 1.5; } });
    H.cells.on('b:p', (q) => { this.presion = q as number; });
    this.peana = H.socket({ id: 'b.s', label: 'Bajo la boquilla', takes: POLVOS.map((p) => 'frasco_' + p), at: (o) => this.v(o, 0, 0.963, 0.29), quat: (q) => this.q(q), r: 0.17, on: () => this.fase === 'llenar' && !this.tapados[H.held?.net ?? ''], locked: () => { const n = this.peana.by?.net; return !!n && (this.nivel_[n] ?? 0) > 0.04 && !this.tapados[n]; } });
    H.socket({ id: 'b.c', label: 'Tapar', takes: ['tapon'], at: (o) => this.v(o, 0, 1.062, 0.29), quat: (q) => this.q(q), r: 0.12, on: () => { const n = this.peana.by?.net; return !!n && (this.nivel_[n] ?? 0) > 0.2 && !this.tapados[n] && this.valvula.v < 0.05; }, seated: (o, remote) => { const n = this.peana.by?.net; H.forget(o); if (n && !remote) { H.cells.set('b:k:' + n, 1); h.audio.pop(); H.pop(this.enMarca(n) ? 'En la marca' : 'Fuera de la marca', this.enMarca(n)); } } });
    for (let i = 0; i < 4; i++) this.rejilla.push(H.socket({ id: 'b.r' + i, label: 'Frasco terminado', takes: POLVOS.map((p) => 'frasco_' + p), at: (o) => this.v(o, -0.45 + i * 0.1, 0.953, 0.27), quat: (q) => this.q(q), r: 0.13, shy: true, on: () => !!this.tapados[H.held?.net ?? ''], locked: () => true }));
    this.abre('vacia'); this.surtir();
  }
  private enMarca(n: string) { const [a, b] = this.banda, l = this.nivel_[n] ?? 0; return l >= a && l <= b; }
  private sube(d: number) { this.H.cells.set('b:p', Math.round(clamp(this.presion + d) * 100) / 100); }
  protected entra(f: string, dato: string) {
    const H = this.H; if (this.cartucho) { this.h.fx.group.remove(this.cartucho); this.cartucho = null; }
    if (f === 'vacia') { for (const s of this.rejilla) { if (s.by) H.forget(s.by); H.cells.set('s:' + s.id, ''); } for (const k in this.vista) this.quita(k); for (const [k] of [...H.names]) if (k.startsWith('k.')) this.quita(k); this.nivel_ = {}; this.tapados = {}; this.vista = {}; this.surtir(); return; }
    this.p_ = POLVOS.includes(dato as PolvoId) ? (dato as PolvoId) : 'bruma'; this.derrames = 0; this.cartucho = this.fix(CARGA[this.p_], -0.2, 1.79, 0.12); for (const [k] of [...H.names]) if (k.startsWith('cart.') && H.names.get(k) !== H.held) this.quita(k); if (this.b.manda) { useRaw(PRODUCTS[this.p_].raw, 1); this.b.wear('dosificadora'); }
    for (let i = 0; i < 4; i++) { const n = `b.${this.n}.${i}`, o = this.thing(n, 'frasco_' + this.p_, 0.42 - (i % 2) * 0.1, 0.96, 0.24 - i * 0.12); this.nivel_[n] = 0; this.thing(`k.${this.n}.${i}`, 'tapon', 0.17 + i * 0.034, 0.9, -0.17); const m = this.h.studio.make('carga_' + this.p_); m.scale.set(1, 0.001, 1); this.vista[n] = H.attach(m, o, V(0, -0.084, 0), Q()); H.cells.on('b:l:' + n, (v) => { this.nivel_[n] = v as number; }); H.cells.on('b:k:' + n, (v) => { if (!v || this.tapados[n]) return; this.tapados[n] = true; const b = H.names.get(n); if (b) H.attach(this.h.studio.make('tapon'), b, V(0, 0.092, 0), Q()); }); }
  }
  /** Los cartuchos que haya, de pie en su bandeja. */
  surtir() { if (this.fase !== 'vacia') return; const s = org.get(); POLVOS.forEach((p, i) => { const id = `cart.${this.n}.${CARGA[p]}`; if (s.raws[PRODUCTS[p].raw] > 0 && !this.H.names.has(id)) this.thing(id, CARGA[p], 0.18 + i * 0.13, 0.95, 0.1, i); }); }
  tick(dt: number) {
    this.t += dt; const h = this.h, H = this.H, C = H.cells;
    if (this.b.manda && this.fase === 'llenar') { const pierde = mach('dosificadora') >= 2 ? 0.012 : 0.026; this.presion = clamp(this.presion - pierde * dt); if (Math.floor(this.t * 2) !== Math.floor((this.t - dt) * 2)) C.set('b:p', Math.round(this.presion * 100) / 100); }
    this.aguja.rotation.z = (0.5 - this.presion) * 2.6 + Math.sin(this.t * 29) * 0.03 * this.presion; (this.piloto.material as THREE.SpriteMaterial).opacity = this.presion * 0.4;
    const b = this.peana.by, n = b?.net ?? '', a = this.valvula.v; if (b && a > 0.12 && this.fase === 'llenar' && !this.tapados[n]) {
      const mine = H.busy?.t === 'handle' && H.busy.o === this.valvula, flujo = a * a * this.presion * (1 + Math.sin(this.t * 5) * 0.25) * 0.62; if (flujo > 0.01) h.audio.loop('water', 0.05 * a, 0.9); if (mine) { const l = (this.nivel_[n] ?? 0) + flujo * dt; this.nivel_[n] = l; this.sucio = n; this.presion = clamp(this.presion - flujo * dt * 0.35); if (l >= 1) this.rebosa(n, b); } h.meterNow = { label: this.presion < 0.15 ? 'Sin presión: usa la bomba' : 'Nivel', v: this.nivel_[n], lo: this.banda[0], hi: this.banda[1] };
    } else if (this.sucio) { h.audio.loop('water', 0); C.set('b:l:' + this.sucio, Math.round(this.nivel_[this.sucio] * 1000) / 1000); this.sucio = ''; }
    if (H.busy?.t === 'handle' && H.busy.o === this.bomba) h.meterNow = { label: 'Presión', v: this.presion, lo: 0.45, hi: 0.9 };
    for (const k in this.vista) this.vista[k].scale.y = Math.max(0.001, this.nivel_[k] * 0.128);
    if (this.fase === 'llenar' && this.rejilla.every((s) => s.by) && this.b.manda && !this.cerrando) { this.cerrando = true; h.after(1, () => { this.cerrando = false; const ks = Object.keys(this.nivel_), q = ks.filter((k) => this.enMarca(k)).length / 4 - (this.derrames ? 0.15 : 0) + (mach('dosificadora') - 1) * 0.06; this.b.produced(this.p_, nota(q) as Quality, 4 * this.b.doble, this.p(-0.3, 1.2, 0.2)); this.va('vacia'); }); }
  }
  private rebosa(n: string, b: Prop) { this.derrames++; this.nivel_[n] = 0; this.H.cells.set('b:l:' + n, 0); this.sucio = ''; this.h.fx.smoke(b.pos.x, b.pos.y + 0.1, b.pos.z, { n: 12, size: 0.45, spread: 0.35, rise: 0.25, life: 2.6 }); this.h.audio.pop(); this.h.audio.hiss(2); this.H.pop('Se ha desbordado', false); this.b.heat(2.5); this.b.say('teo', ['Eso era dinero.', 'Voy a por la escoba.'][this.derrames % 2], 'shrug'); }
  guia(): Guia | null {
    if (!working('dosificadora')) return null; const s = org.get(); if (this.fase === 'vacia') return POLVOS.some((p) => s.raws[PRODUCTS[p].raw]) ? { text: this.H.held?.kind.startsWith('carga') ? 'Encaja el cartucho en la columna' : 'Coge un cartucho', spot: this.H.held?.kind.startsWith('carga') ? this.p(-0.2, 2.1, 0.12) : this.p(0.3, 1.25, 0.1) } : { text: 'Compra cartuchos con el móvil', spot: null };
    const hechos = this.rejilla.filter((q) => q.by).length, c = `${hechos} / 4`, n = this.peana.by?.net; if (this.H.held && this.tapados[this.H.held.net ?? '']) return { text: 'Deja el frasco en la rejilla', spot: this.p(-0.3, 1.1, 0.27), count: c }; if (!n) return { text: 'Pon un frasco bajo la boquilla', spot: this.p(0, 1.2, 0.29), count: c }; if (this.tapados[n]) return { text: 'Guarda el frasco tapado', spot: this.p(0, 1.2, 0.29), count: c }; if ((this.nivel_[n] ?? 0) >= this.banda[0]) return { text: 'Ponle el tapón', spot: this.p(0.22, 1.05, -0.17), count: c }; return this.presion < 0.25 ? { text: 'Da presión con la bomba', spot: this.p(-0.2, 1.8, 0.12), count: c } : { text: 'Abre la válvula y para en la marca', spot: this.p(0.26, 1.5, 0.24), count: c };
  }
}
