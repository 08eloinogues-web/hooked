import * as THREE from 'three/webgpu';
import { mach, org, useRaw, working } from '../../org/org';
import type { Prop } from '../../physics/Props';
import type { Handle, Socket } from '../hands/Hands';
import { clamp } from '../Stage';
import { Guia, halo, Modulo, nota, Q, V } from './Modulo';

/** Bruma: dar presión, llenar hasta la línea, encorchar y colocar. */
export class Bruma extends Modulo {
  presion = 0; valvula!: Handle; fuelle!: Handle; peana!: Socket; private rejilla: Socket[] = []; nivel_: Record<string, number> = {}; tapados: Record<string, boolean> = {}; private vista: Record<string, THREE.Object3D> = {}; private aguja!: THREE.Object3D; private aro!: THREE.Object3D; private arriba = true; private brillo!: THREE.Sprite; private cerrando = false;
  get banda(): [number, number] { return mach('nebulizadora') >= 3 ? [0.68, 0.9] : [0.74, 0.87]; }
  build() {
    const H = this.H, h = this.h; this.fix('nebulizadora', 0, 0, 0); this.solid(0, 0.43, 0, 0.52, 0.43, 0.33); this.solid(-0.2, 1.2, -0.12, 0.2, 0.34, 0.2); this.tapable = [0, 1.95, 0]; this.aguja = this.fix('aguja', -0.2, 1.06, 0.166); this.aguja.scale.setScalar(0.62); const caja = this.fix('cajoncorchos', 0.22, 0.862, -0.17); caja.scale.setScalar(0.75);
    const v = this.fix('lever', 0.26, 1.28, 0.24), f = this.fix('lever', -0.2, 1.5, 0.12); v.scale.setScalar(0.7); f.scale.setScalar(1.1); this.aro = v; this.brillo = halo('#8fe4ff', 0.5); h.fx.group.add(this.brillo); h.movers.push(this.brillo); this.brillo.position.set(...this.p(-0.2, 1.06, 0.2));
    const brazo = (px: number, py: number, pz: number, L: number, a0: number, a1: number) => (k: number, o: THREE.Vector3) => { const a = a0 + k * (a1 - a0); return this.v(o, px, py + Math.cos(a) * L, pz + Math.sin(a) * L); };
    this.fuelle = H.handle({ id: 'b.f', label: () => (this.presion > 0.9 ? 'A punto de silbar' : 'Fuelle: arriba y abajo'), r: 0.17, at: brazo(-0.2, 1.5, 0.12, 0.23, 0.35, 2.0), on: () => this.fase !== 'vacia' && !this.b.visita && working('nebulizadora'), speed: 4, rest: (k, dt) => Math.max(0, k - dt * 2.4), changed: (k, remote) => { f.rotation.x = 0.35 + k * 1.65; if (remote) return; if (k > 0.85 && this.arriba) { this.arriba = false; this.sube(0.2); h.audio.hiss(0.8); } if (k < 0.3) this.arriba = true; } }); f.rotation.x = 0.35;
    this.valvula = H.handle({ id: 'b.v', label: 'Válvula', r: 0.15, at: brazo(0.26, 1.28, 0.24, 0.15, 0.0, 1.5), on: () => this.fase === 'llenar' && !!this.peana.by && !this.tapados[this.peana.by.net!] && !this.b.visita, speed: 3, rest: (k, dt) => Math.max(0, k - dt * 5), changed: (k) => { v.rotation.x = k * 1.5; } });
    H.cells.on('b:p', (q) => { this.presion = q as number; });
    this.peana = H.socket({ id: 'b.s', label: 'Bajo la boquilla', takes: ['botella'], at: (o) => this.v(o, 0, 0.963, 0.29), quat: (q) => this.q(q), r: 0.17, on: () => this.fase === 'llenar' && !this.tapados[H.held?.net ?? ''], locked: () => { const n = this.peana.by?.net; return !!n && (this.nivel_[n] ?? 0) > 0.04 && !this.tapados[n]; } });
    H.socket({ id: 'b.c', label: 'Tapar', takes: ['corcho'], at: (o) => this.v(o, 0, 1.062, 0.29), quat: (q) => this.q(q), r: 0.12, on: () => { const n = this.peana.by?.net; return !!n && (this.nivel_[n] ?? 0) > 0.2 && !this.tapados[n] && this.valvula.v < 0.05; }, seated: (o, remote) => { const n = this.peana.by?.net; H.forget(o); if (n && !remote) { H.cells.set('b:k:' + n, 1); h.audio.pop(); H.pop(this.enMarca(n) ? 'Hasta la línea' : 'Bueno... tiene niebla', this.enMarca(n)); } } });
    for (let i = 0; i < 4; i++) this.rejilla.push(H.socket({ id: 'b.r' + i, label: 'Frasco terminado', takes: ['botella'], at: (o) => this.v(o, -0.45 + i * 0.1, 0.953, 0.27), quat: (q) => this.q(q), r: 0.13, shy: true, on: () => !!this.tapados[H.held?.net ?? ''], locked: () => true }));
    this.abre('vacia');
  }
  private enMarca(n: string) { const [a, b] = this.banda, l = this.nivel_[n] ?? 0; return l >= a && l <= b; }
  private sube(d: number) { this.H.cells.set('b:p', Math.round(clamp(this.presion + d) * 100) / 100); }
  protected entra(f: string) {
    const H = this.H; if (f === 'vacia') { for (const s of this.rejilla) { if (s.by) H.forget(s.by); H.cells.set('s:' + s.id, ''); } for (const k in this.vista) this.quita(k); this.nivel_ = {}; this.tapados = {}; this.vista = {}; }
    else { if (this.b.manda) { useRaw('frasco', 4); this.b.wear('nebulizadora'); } for (let i = 0; i < 4; i++) { const n = `b.${this.n}.${i}`, o = this.thing(n, 'botella', 0.42 - (i % 2) * 0.1, 0.96, 0.24 - i * 0.12); this.nivel_[n] = 0; this.thing(`k.${this.n}.${i}`, 'corcho', 0.17 + i * 0.034, 0.9, -0.17); const m = this.h.studio.make('niebla'); m.scale.set(1, 0.001, 1); this.vista[n] = H.attach(m, o, V(0, -0.084, 0), Q()); H.cells.on('b:l:' + n, (v) => { this.nivel_[n] = v as number; }); H.cells.on('b:k:' + n, (v) => { if (!v || this.tapados[n]) return; this.tapados[n] = true; const b = H.names.get(n); if (b) H.attach(this.h.studio.make('corcho'), b, V(0, 0.092, 0), Q()); }); } }
  }
  tick(dt: number) {
    this.t += dt; const h = this.h, H = this.H, C = H.cells; if (this.fase === 'vacia' && this.t > 0.8 && this.b.manda && org.get().raws.frasco >= 4 && working('nebulizadora')) this.va('llenar');
    if (this.b.manda && this.fase === 'llenar') { const pierde = mach('nebulizadora') >= 2 ? 0.012 : 0.026; this.presion = clamp(this.presion - pierde * dt); if (Math.floor(this.t * 2) !== Math.floor((this.t - dt) * 2)) C.set('b:p', Math.round(this.presion * 100) / 100); }
    this.aguja.rotation.z = (0.5 - this.presion) * 2.6 + Math.sin(this.t * 29) * 0.03 * this.presion; (this.brillo.material as THREE.SpriteMaterial).opacity = this.presion * 0.8; void this.aro;
    const b = this.peana.by, n = b?.net ?? '', a = this.valvula.v; if (b && a > 0.12 && this.fase === 'llenar' && !this.tapados[n]) {
      const mine = H.busy?.t === 'handle' && H.busy.o === this.valvula, flujo = a * a * this.presion * (1 + Math.sin(this.t * 5) * 0.25) * 0.62; if (flujo > 0.01) { if (Math.floor(this.t * 14) % 2) h.fx.smoke(b.pos.x, b.pos.y + 0.12, b.pos.z, { n: 1, size: 0.05, spread: 0.02, rise: 0.05, life: 0.4 }); h.audio.loop('water', 0.09 * a, this.nivel_[n]); } if (mine) { const l = (this.nivel_[n] ?? 0) + flujo * dt; this.nivel_[n] = l; this.sucio = n; this.presion = clamp(this.presion - flujo * dt * 0.35); if (l >= 1) this.revienta(n, b); } h.meterNow = { label: this.presion < 0.15 ? 'Sin presión: dale al fuelle' : 'Niebla', v: this.nivel_[n], lo: this.banda[0], hi: this.banda[1] };
    } else { if (this.sucio) { h.audio.loop('water', 0); C.set('b:l:' + this.sucio, Math.round(this.nivel_[this.sucio] * 1000) / 1000); this.sucio = ''; } }
    if (H.busy?.t === 'handle' && H.busy.o === this.fuelle) h.meterNow = { label: 'Presión', v: this.presion, lo: 0.45, hi: 0.9 };
    for (const k in this.vista) this.vista[k].scale.y = Math.max(0.001, this.nivel_[k] * 0.128);
    if (this.fase === 'llenar' && this.rejilla.every((s) => s.by) && this.b.manda && !this.cerrando) { this.cerrando = true; h.after(1, () => { this.cerrando = false; const ks = Object.keys(this.nivel_), q = ks.filter((k) => this.enMarca(k)).length / 4 - (this.humos ? 0.15 : 0) + (mach('nebulizadora') - 1) * 0.06; this.humos = 0; this.b.produced('bruma', nota(q), 4 * this.b.doble, this.p(-0.3, 1.2, 0.2)); this.va('vacia'); }); }
  }
  private sucio = ''; private humos = 0;
  /** Demasiada niebla para tan poco frasco. */
  private revienta(n: string, b: Prop) { this.humos++; this.nivel_[n] = 0; this.H.cells.set('b:l:' + n, 0); this.sucio = ''; this.h.fx.smoke(b.pos.x, b.pos.y + 0.1, b.pos.z, { n: 26, size: 0.9, spread: 0.7, rise: 0.35, life: 5 }); this.h.audio.pop(); this.h.audio.hiss(2); this.H.pop('Se ha escapado una mañana entera', false); this.b.heat(4); this.b.say('teo', ['¡No veo! ¡Pero huele a vacaciones!', '¿Alguien ha dejado abierta la costa?'][this.humos % 2], 'shrug'); }
  guia(): Guia | null {
    if (!mach('nebulizadora') || !working('nebulizadora')) return null; if (this.fase === 'vacia') return org.get().raws.frasco >= 4 ? null : { text: 'Compra frascos con el móvil', spot: null }; const hechos = this.rejilla.filter((s) => s.by).length, c = `${hechos} / 4`, n = this.peana.by?.net; if (this.H.held && this.tapados[this.H.held.net ?? '']) return { text: 'Deja el frasco en la rejilla', spot: this.p(-0.3, 1.1, 0.27), count: c }; if (!n) return { text: 'Pon un frasco bajo la boquilla', spot: this.p(0, 1.2, 0.29), count: c }; if (this.tapados[n]) return { text: 'Guarda el frasco tapado', spot: this.p(0, 1.2, 0.29), count: c }; if ((this.nivel_[n] ?? 0) >= this.banda[0]) return { text: 'Ponle un corcho', spot: this.p(0.22, 1.05, -0.17), count: c }; return this.presion < 0.25 ? { text: 'Dale al fuelle para tener presión', spot: this.p(-0.2, 1.8, 0.12), count: c } : { text: 'Abre la válvula y para en la línea', spot: this.p(0.26, 1.5, 0.24), count: c };
  }
}
