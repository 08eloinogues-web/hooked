import * as THREE from 'three/webgpu';
import { BOX_IDS, BoxId, BOXES, PRODUCT_IDS, PRODUCTS } from '../../org/catalog';
import { boss, current, mach, order, Order, org, packed, startPacking, stockOf, stopPacking, useBox, working } from '../../org/org';
import { KINDS, Prop } from '../../physics/Props';
import { Handle, inside, Socket } from '../hands/Hands';
import { clamp } from '../Stage';
import { Guia, Modulo, Q, V } from './Modulo';

const q3 = (v: number) => Math.round(v * 1000) / 1000;

const HUECOS: Record<BoxId, [number, number, number][]> = {
  bolsa: [[-0.036, 0.0, 0.01], [0.036, 0.01, -0.01]], tarro: [[-0.04, -0.03, 0.022], [0.04, -0.03, 0.022], [0, -0.02, -0.042]], estuche: [[-0.062, 0, -0.043], [0.062, 0, -0.043], [-0.062, 0, 0.043], [0.062, 0, 0.043]], cofre: [[-0.115, 0, -0.06], [0, 0, -0.06], [0.115, 0, -0.06], [-0.115, 0, 0.06], [0, 0, 0.06], [0.115, 0, 0.06]] };
const TAPA: Record<BoxId, [number, number]> = { bolsa: [0.062, 0], tarro: [0.088, 0], estuche: [0.062, -0.1], cofre: [0.085, -0.14] }, TOP = 0.826, MX = -0.04, MZ = 0.12;
interface Cerrada { box: BoxId; n: number; bien: boolean; tilt: number }
/** La mesa de envasado: elegir recipiente, llenarlo, cerrarlo, precintarlo y meterlo todo en un petate. */
export class Envasado extends Modulo {
  mat!: Socket; tapa!: Socket; huecos: Socket[] = []; pedido: Order | null = null; restan = 0; k = 0; cerradas: Cerrada[] = []; petate: Prop | null = null; cremallera!: Handle; private lona!: THREE.Object3D; private tirador!: THREE.Object3D; private sellado = 0; private parts: number[] = []; private et = 0; private espera = 0; private lleno = 0;
  build() {
    const H = this.H; this.fix('packbench', 0, 0, 0); this.solid(0, 0.41, 0, 1.35, 0.412, 0.43); this.solid(0, 1.266, -0.47, 1.35, 0.07, 0.13);
    if (mach('etiquetadora')) this.fix('etiquetadora', -0.62, TOP, -0.2); if (mach('selladora')) { this.fix('selladora', 1.0, TOP, -0.06); this.solid(1.0, 1.0, -0.06, 0.26, 0.17, 0.17); }
    this.mat = H.socket({ id: 'e.m', label: 'Tapete', takes: [...BOX_IDS], shy: true, ghost: false, at: (o) => this.v(o, MX, TOP + 0.004 + KINDS[this.mat?.by?.kind ?? (H.held && BOX_IDS.includes(H.held.kind as BoxId) ? H.held.kind : 'bolsa')].half[1], MZ), quat: (q) => this.q(q), r: 0.26, on: () => this.fase === 'pedido' && this.restan > 0, locked: () => this.huecos.some((s) => s.by) || !!this.tapa.by, seated: (o) => this.puesta(o.kind as BoxId), freed: () => this.quita('tapa.' + this.k) });
    const dentro = (o: THREE.Vector3, p: [number, number, number]) => { const b = this.mat.by; if (!b) return this.v(o, 0, -9, 0); return o.set(...p).applyQuaternion(b.quat).add(b.pos); };
    for (let i = 0; i < 6; i++) this.huecos.push(H.socket({ id: 'e.h' + i, label: 'Dentro', takes: PRODUCT_IDS.flatMap((p) => PRODUCTS[p].units), ghost: false, at: (o) => dentro(o, HUECOS[this.box][i] ?? [0, -5, 0]), quat: (q) => this.q(q, i * 1.3), r: 0.15, on: () => !!this.mat.by && !this.tapa.by && i < this.toca && !this.huecos.slice(0, i).some((s) => !s.by), locked: () => !!this.tapa.by || this.huecos.slice(i + 1).some((s) => s.by), seated: () => this.b.h.audio.bell(500 + i * 90, 0.35) }));
    this.tapa = H.socket({ id: 'e.t', label: 'Cerrar', takes: ['cordon', 'tapa', 'estuche_t', 'cofre_t'], shy: true, at: (o) => dentro(o, [0, ...TAPA[this.box]]), quat: (q) => this.q(q), r: 0.24, on: () => !!this.mat.by && this.metidos >= this.toca, locked: () => true, seated: () => { this.h.audio.clunk(0.7); if (working('etiquetadora') && this.b.manda) this.h.after(0.7, () => this.sola()); } });
    H.stickers.push({ kinds: PRODUCT_IDS.map((p) => PRODUCTS[p].label), onto: (o) => (o === this.mat.by || o === this.tapa.by) && !!this.tapa.by, stuck: (l, _on, p, q) => { const b = this.mat.by!, on = _on; const w = V().copy(p).applyQuaternion(on.quat).add(on.pos).sub(b.pos).applyQuaternion(Q().copy(b.quat).invert()), wq = Q().copy(b.quat).invert().multiply(on.quat).multiply(q); const s = V(0, 0, -1).applyQuaternion(wq), up = V(0, 1, 0).applyQuaternion(wq); const tilt = Math.abs(up.y) > 0.7 ? Math.min(...[0, 1, 2, 3].map((i) => Math.abs(Math.atan2(Math.sin(Math.atan2(s.x, s.z) - (i * Math.PI) / 2), Math.cos(Math.atan2(s.x, s.z) - (i * Math.PI) / 2))))) : Math.acos(clamp(s.y, -1, 1)); this.etiqueta(l.kind, tilt, w, wq); } });
    this.lona = this.fix('petate_c', 0, -5, 0); this.tirador = this.fix('petate_z', 0, -5, 0); this.h.movers.push(this.lona, this.tirador); const h2 = KINDS.petate_a.half, borde = (k: number, o: THREE.Vector3) => { const b = this.petate; return b ? o.set(-h2[0] * 0.86 + k * h2[0] * 1.72, h2[1] + 0.012, 0).applyQuaternion(b.quat).add(b.pos) : this.v(o, 0, -9, 0); };
    this.cremallera = H.handle({ id: 'e.z', label: 'Cremallera del petate', r: 0.17, at: borde, on: () => !!this.petate?.alive && !this.restan && this.enBolsa() === this.cerradas.length && H.held !== this.petate, speed: 1.6, rest: (k) => k, changed: (k, remote) => { if (!remote && Math.floor(k * 12) !== Math.floor(this.zip * 12)) this.h.audio.rip(0.25); this.zip = k; if (k >= 0.97 && !remote) this.H.cells.set(`e:z:${this.n}`, 1); } });
    this.abre('nada');
  }
  private zip = 0;
  get box(): BoxId { return (this.mat?.by?.kind as BoxId) ?? 'bolsa'; }
  get metidos() { return this.huecos.filter((s) => s.by).length; }
  get toca() { return Math.min(BOXES[this.box].cap, this.restan); }
  protected entra(f: string, dato: string) {
    const H = this.H; if (f === 'nada') { this.recoge(); this.pedido = null; this.restan = 0; return; }
    this.recoge(); const [id, parts] = dato.split('|'); this.pedido = order(+id) ?? null; if (!this.pedido) return; this.parts = [...parts].map(Number); this.restan = this.parts.length; this.k = 0; this.cerradas = []; const P = PRODUCTS[this.pedido.p], esc = P.fam === 'polvo' ? 0.62 : P.fam === 'cristal' ? 0.8 : 0.72;
    this.parts.forEach((q, i) => { const kind = P.units[q], p = this.p(-1.2 + (i % 4) * 0.135, TOP + KINDS[kind].half[1] * esc + 0.004, 0.02 + Math.floor(i / 4) * 0.15); H.thing(`u.${this.n}.${i}`, kind, ...p, i, [esc, esc, esc]); });
    this.petate = this.thing(`pt.${this.n}`, 'petate_a', 1.36, KINDS.petate_a.half[1] + 0.005, 0.86, 0.1); this.zip = 0; this.cremallera.v = 0; H.cells.set('h:e.z', 0); H.cells.on(`e:z:${this.n}`, (v) => { if (v) this.cargado(); }); for (let i = 0; i < 6; i++) H.cells.on(`e:l:${this.n}:${i}`, (v) => { if (v) this.cierra(JSON.parse(String(v))); }); this.repisa();
    this.b.say('mara', ['Elige bien el envase. También se paga.', 'Sin huellas y sin prisas.', 'Cierra, precinta y al petate.'][this.n % 3]);
  }
  /** Lo que hay para elegir en la balda. */
  private repisa() { if (this.fase !== 'pedido' || this.restan <= 0) return; const s = org.get(), gastadas = (b: BoxId) => this.cerradas.filter((c) => c.box === b).length; BOX_IDS.forEach((b, i) => { const id = `caja.${this.n}.${this.k}.${b}`; if ((this.b.manda ? s.boxes[b] : s.boxes[b] - gastadas(b)) > 0 && !this.H.names.has(id)) this.thing(id, b, [-0.95, -0.62, -0.2, 0.32][i], 1.34 + KINDS[b].half[1], -0.45); }); const usa = PRODUCT_IDS.filter((p) => p === this.pedido?.p || s.made[p] > 0).slice(-5); if (this.pedido && !usa.includes(this.pedido.p)) usa.push(this.pedido.p); usa.map((p) => PRODUCTS[p].label).forEach((l, i) => { if (![...this.H.names.values()].some((o) => o.kind === l)) this.thing(`et.${l}.${this.et++}`, l, 0.34 + (i % 3) * 0.1, TOP + 0.008, 0.02 + (i % 2) * 0.03 + Math.floor(i / 3) * 0.09, (i - 1) * 0.1); }); }
  surtir() { this.repisa(); }
  private puesta(b: BoxId) { const [k] = [{ bolsa: 'cordon', tarro: 'tapa', estuche: 'estuche_t', cofre: 'cofre_t' }[b]]; this.thing('tapa.' + this.k, k, 0.42, TOP + 0.03, b === 'cofre' || b === 'estuche' ? 0.12 : 0.2); }
  private etiqueta(kind: string, tilt: number, p: THREE.Vector3, q: THREE.Quaternion) { const n = this.metidos; if (!n || !this.pedido) return; const ok = kind === PRODUCTS[this.pedido.p].label; this.H.pop(!ok ? 'Ese precinto es de otro producto' : tilt < 0.06 ? 'Precinto recto' : tilt < 0.25 ? 'Precintado' : 'Precinto torcido', ok && tilt < 0.25); this.H.cells.set(`e:l:${this.n}:${this.k}`, JSON.stringify([this.box, n, kind, q3(tilt), ...p.toArray().map(q3), ...q.toArray().map(q3)])); }
  /** La máquina precinta por ti. */
  private sola() { if (!this.mat.by || !this.tapa.by || !this.pedido) return; const b = this.box, h = KINDS[b].half, l = mach('etiquetadora'), tilt = [0, 0.2, 0.04, 0][l] * (Math.random() - 0.5); this.b.wear('etiquetadora', 0.5); this.h.audio.hiss(1); this.etiqueta(PRODUCTS[this.pedido.p].label, Math.abs(tilt), V(0, -0.01, h[2] + 0.003), Q().setFromAxisAngle(V(1, 0, 0), Math.PI / 2).multiply(Q().setFromAxisAngle(V(0, 1, 0), tilt))); }
  private cierra([box, n, label, tilt, ...r]: [BoxId, number, string, number, ...number[]]) {
    const H = this.H; for (const s of this.huecos) { if (s.by) H.forget(s.by); H.cells.set('s:' + s.id, ''); } if (this.tapa.by) H.forget(this.tapa.by); H.cells.set('s:e.t', ''); if (this.mat.by) H.forget(this.mat.by); H.cells.set('s:e.m', ''); for (const b of BOX_IDS) this.quita(`caja.${this.n}.${this.k}.${b}`); if (this.b.manda) useBox(box);
    const ok = !!this.pedido && PRODUCTS[this.pedido.p].label === label; const o = this.thing(`cc.${this.n}.${this.k}`, box + '_c', MX, TOP + KINDS[box + '_c'].half[1] + 0.004, MZ); H.attach(this.h.studio.make(label), o, V(r[0], r[1], r[2]), Q().set(r[3], r[4], r[5], r[6])); const usada = [...H.names].find(([, q]) => q.kind === label && q !== H.held); if (usada) H.forget(usada[1]); this.cerradas.push({ box, n, bien: ok, tilt }); this.restan -= n; this.k++; this.h.audio.sting('coin'); this.h.after(0.05, () => this.repisa());
  }
  // --- el petate
  enBolsa() { const b = this.petate; return b ? this.h.props.list.filter((o) => o.net?.startsWith('cc.') && o !== this.H.held && inside(b, o.pos, 0.06)).length : 0; }
  /** Cremallera cerrada: el pedido ya se puede coger. */
  private cargado() {
    const o = this.pedido; if (!o) return; const total = this.parts.length, grade = this.parts.reduce((a, q) => a + q, 0) / total; const look = this.cerradas.reduce((a, q) => a + q.n * (BOXES[q.box].look + (q.box === o.box ? 0.05 : BOXES[q.box].look < BOXES[o.box].look ? -0.08 : 0) + (q.bien ? 0.04 - Math.min(0.08, q.tilt * 0.2) : -0.16)), 0) / total + (mach('selladora') >= 3 ? 0.05 : 0);
    if (this.b.manda) { packed(o.id, total, grade, look); this.h.after(0.35, () => this.va('nada')); } this.h.audio.sting('good'); this.H.pop('Pedido listo');
  }
  private recoge() {
    const H = this.H, c = this.petate, cerrado = this.zip >= 0.97; for (const s of [...this.huecos, this.tapa, this.mat]) { if (s.by) H.forget(s.by); H.cells.set('s:' + s.id, ''); } for (const [k] of [...H.names]) if (/^(u|caja|cc|tapa)\./.test(k)) this.quita(k); this.zip = 0; this.cremallera.v = 0; if (!c) return; this.petate = null; const id = this.pedido?.id, pos = c.pos.toArray() as [number, number, number], yaw = 2 * Math.atan2(c.quat.y, c.quat.w); H.forget(c);
    if (cerrado && id && !H.names.has('pk.' + id)) H.thing('pk.' + id, 'petate', pos[0], pos[1] - KINDS.petate_a.half[1] + KINDS.petate.half[1], pos[2], yaw);
  }
  /** El pedido que toca, si se puede empezar. */
  listo() { const o = current(); return o && o.state === 'aceptado' && stockOf(o.p, o.q) >= o.n && this.cajas(o.n) ? o : null; }
  private cajas(n: number) { const s = org.get(); return BOX_IDS.reduce((a, b) => a + s.boxes[b] * BOXES[b].cap, 0) >= n; }
  tick(dt: number) {
    this.t += dt; const b = this.petate, h2 = KINDS.petate_a.half; this.lona.visible = !!b && this.zip > 0.02; this.tirador.visible = !!b; if (b) { this.lona.position.set(-h2[0] * 0.9, h2[1] - 0.004, 0).applyQuaternion(b.quat).add(b.pos); this.lona.quaternion.copy(b.quat); this.lona.scale.set(Math.max(0.01, this.zip) * h2[0] * 1.8, 1, 1); this.cremallera.at(this.zip, this.tirador.position); this.tirador.quaternion.copy(b.quat); }
    if (this.b.manda && this.fase === 'pedido' && this.mat.by && !this.tapa.by && this.metidos >= this.toca && working('selladora')) { if ((this.sellado += dt) > [1, 1.1, 0.6, 0.6][mach('selladora')]) { this.sellado = 0; const t = this.H.names.get('tapa.' + this.k); if (t && t !== this.H.held) { this.H.seat(this.tapa, t, false); this.h.audio.hiss(1.2); this.b.wear('selladora', 0.6); } } } else this.sellado = 0;
    if (this.b.manda) { if (this.fase === 'nada' && (this.espera -= dt) <= 0) { this.espera = 1; const o = this.listo(), cerca = this.b.cerca(this.s) < 3.4; if (o && cerca && !this.b.visita) { const g = startPacking(o); if (g) this.va('pedido', `${o.id}|${g.parts.join('')}`); } } else if (this.fase === 'pedido' && !this.cerradas.length && !this.mat.by && this.b.cerca(this.s) > 6.5 && (this.lleno += dt) > 8) { this.lleno = 0; stopPacking(); this.va('nada'); } else if (this.fase === 'pedido' && this.pedido && !order(this.pedido.id)) this.va('nada'); }
  }
  guia(): Guia | null {
    const p = this.p(0, 1.25, 0.1); if (this.fase === 'nada') { const o = this.listo(); if (o) return { text: 'Envasa el pedido', spot: p }; const c = current(); return c && c.state === 'aceptado' && stockOf(c.p, c.q) >= c.n ? { text: 'Compra recipientes con el móvil', spot: null } : null; }
    const c = `${this.parts.length - this.restan} / ${this.parts.length}`; if (this.restan > 0) { if (!this.mat.by) return { text: 'Elige un recipiente y ponlo en el tapete', spot: this.H.held ? p : this.p(-0.4, 1.5, -0.4), count: c }; if (this.metidos < this.toca) return { text: `Mete ${PRODUCTS[this.pedido!.p].unit[1]}`, spot: p, count: `${this.metidos} / ${this.toca}` }; if (!this.tapa.by) return { text: 'Ciérralo', spot: p, count: c }; return { text: `Pon el precinto de ${PRODUCTS[this.pedido!.p].name}`, spot: p, count: c }; }
    const c2 = this.petate?.pos, at: [number, number, number] | null = c2 ? [c2.x, c2.y + 0.5, c2.z] : null; return this.enBolsa() < this.cerradas.length ? { text: 'Mételo todo en el petate', spot: this.H.held ? at : p, count: `${this.enBolsa()} / ${this.cerradas.length}` } : { text: 'Cierra la cremallera', spot: at };
  }
}
void boss; export type { Prop };
