import * as THREE from 'three/webgpu';
import { BOX_IDS, BoxId, BOXES, PRODUCT_IDS, PRODUCTS } from '../../org/catalog';
import { boss, current, mach, order, Order, org, packed, startPacking, stockOf, stopPacking, useBox, working } from '../../org/org';
import { KINDS, Prop } from '../../physics/Props';
import { Carton, Cartero, q3 } from '../hands/Carton';
import type { Socket } from '../hands/Hands';
import { clamp } from '../Stage';
import { Guia, Modulo, Q, V } from './Modulo';

const HUECOS: Record<BoxId, [number, number, number][]> = {
  bolsa: [[-0.036, 0.0, 0.01], [0.036, 0.01, -0.01]], tarro: [[-0.04, -0.03, 0.022], [0.04, -0.03, 0.022], [0, -0.02, -0.042]], estuche: [[-0.062, 0, -0.043], [0.062, 0, -0.043], [-0.062, 0, 0.043], [0.062, 0, 0.043]], cofre: [[-0.115, 0, -0.06], [0, 0, -0.06], [0.115, 0, -0.06], [-0.115, 0, 0.06], [0, 0, 0.06], [0.115, 0, 0.06]] };
const TAPA: Record<BoxId, [number, number]> = { bolsa: [0.062, 0], tarro: [0.088, 0], estuche: [0.062, -0.1], cofre: [0.085, -0.14] }, TOP = 0.826, MX = -0.04, MZ = 0.12;
interface Cerrada { box: BoxId; n: number; bien: boolean; tilt: number }
/** La mesa de envasado: elegir recipiente, llenarlo, cerrarlo, etiquetarlo y embalarlo todo. */
export class Envasado extends Modulo implements Cartero {
  mat!: Socket; tapa!: Socket; huecos: Socket[] = []; pedido: Order | null = null; restan = 0; k = 0; cerradas: Cerrada[] = []; carton: Carton | null = null; taping: Carton | null = null; ringing: Carton | null = null; private parts: number[] = []; private et = 0; private brazo!: THREE.Object3D; private golpe = 0; private espera = 0; private lleno = 0;
  build() {
    const H = this.H; this.fix('packbench', 0, 0, 0); this.solid(0, 0.41, 0, 1.35, 0.412, 0.43); this.solid(0, 1.266, -0.47, 1.35, 0.07, 0.13);
    if (mach('etiquetadora')) this.fix('etiquetadora', -0.62, TOP, -0.2); if (mach('precintadora')) { this.brazo = this.fix('precintadora', 1.0, TOP, -0.06); this.solid(1.0, 1.0, -0.06, 0.26, 0.17, 0.17); }
    this.mat = H.socket({ id: 'e.m', label: 'Tapete', takes: [...BOX_IDS], shy: true, ghost: false, at: (o) => this.v(o, MX, TOP + 0.004 + KINDS[this.mat?.by?.kind ?? (H.held && BOX_IDS.includes(H.held.kind as BoxId) ? H.held.kind : 'bolsa')].half[1], MZ), quat: (q) => this.q(q), r: 0.26, on: () => this.fase === 'pedido' && this.restan > 0, locked: () => this.huecos.some((s) => s.by) || !!this.tapa.by, seated: (o) => this.puesta(o.kind as BoxId), freed: () => this.quita('tapa.' + this.k) });
    const dentro = (o: THREE.Vector3, p: [number, number, number]) => { const b = this.mat.by; if (!b) return this.v(o, 0, -9, 0); return o.set(...p).applyQuaternion(b.quat).add(b.pos); };
    for (let i = 0; i < 6; i++) this.huecos.push(H.socket({ id: 'e.h' + i, label: 'Dentro', takes: PRODUCT_IDS.flatMap((p) => PRODUCTS[p].units), ghost: false, at: (o) => dentro(o, HUECOS[this.box][i] ?? [0, -5, 0]), quat: (q) => this.q(q, i * 1.3), r: 0.15, on: () => !!this.mat.by && !this.tapa.by && i < this.toca && !this.huecos.slice(0, i).some((s) => !s.by), locked: () => !!this.tapa.by || this.huecos.slice(i + 1).some((s) => s.by), seated: () => this.b.h.audio.bell(500 + i * 90, 0.35) }));
    this.tapa = H.socket({ id: 'e.t', label: 'Cerrar', takes: ['cordon', 'tapa', 'estuche_t', 'cofre_t'], shy: true, at: (o) => dentro(o, [0, ...TAPA[this.box]]), quat: (q) => this.q(q), r: 0.24, on: () => !!this.mat.by && this.metidos >= this.toca, locked: () => true, seated: () => { this.h.audio.clunk(0.7); if (working('etiquetadora') && this.b.manda) this.h.after(0.7, () => this.sola()); } });
    H.stickers.push({ kinds: PRODUCT_IDS.map((p) => PRODUCTS[p].label), onto: (o) => (o === this.mat.by || o === this.tapa.by) && !!this.tapa.by, stuck: (l, _on, p, q) => { const b = this.mat.by!, on = _on; const w = V().copy(p).applyQuaternion(on.quat).add(on.pos).sub(b.pos).applyQuaternion(Q().copy(b.quat).invert()), wq = Q().copy(b.quat).invert().multiply(on.quat).multiply(q); const s = V(0, 0, -1).applyQuaternion(wq), up = V(0, 1, 0).applyQuaternion(wq); const tilt = Math.abs(up.y) > 0.7 ? Math.min(...[0, 1, 2, 3].map((i) => Math.abs(Math.atan2(Math.sin(Math.atan2(s.x, s.z) - (i * Math.PI) / 2), Math.cos(Math.atan2(s.x, s.z) - (i * Math.PI) / 2))))) : Math.acos(clamp(s.y, -1, 1)); this.etiqueta(l.kind, tilt, w, wq); } });
    this.boton('auto', 'Precintadora', 'Aparta los dedos', (o) => this.v(o, 1.0, 1.14, 0.16), () => working('precintadora') && !!this.carton?.bin && !this.restan && this.enCaja() === this.cerradas.length, () => { this.golpe = 1; this.h.after(0.25, () => { if (this.carton?.auto([0.02, 0.02, 0.008, 0][mach('precintadora')])) { this.h.cam.shake(0.25); this.b.wear('precintadora', 0.7); } }); }, 0.13, 5);
    this.H.thing('tape', 'tapegun', ...this.p(0.62, TOP + 0.07, 0.26), this.s.yaw + 2.6); this.abre('nada');
  }
  get box(): BoxId { return (this.mat?.by?.kind as BoxId) ?? 'bolsa'; }
  get metidos() { return this.huecos.filter((s) => s.by).length; }
  get toca() { return Math.min(BOXES[this.box].cap, this.restan); }
  protected entra(f: string, dato: string) {
    const H = this.H; if (f === 'nada') { this.recoge(); this.pedido = null; this.restan = 0; return; }
    this.recoge(); const [id, parts] = dato.split('|'); this.pedido = order(+id) ?? null; if (!this.pedido) return; this.parts = [...parts].map(Number); this.restan = this.parts.length; this.k = 0; this.cerradas = []; const P = PRODUCTS[this.pedido.p], esc = P.id === 'bruma' ? 0.62 : P.id === 'noctis' ? 0.8 : P.id === 'escarcha' ? 0.62 : P.id === 'duermevela' ? 0.72 : 0.82;
    this.parts.forEach((_q, i) => { const kind = P.units[i % P.units.length], p = this.p(-1.2 + (i % 4) * 0.135, TOP + KINDS[kind].half[1] * esc + 0.004, 0.02 + Math.floor(i / 4) * 0.15); H.thing(`u.${this.n}.${i}`, kind, ...p, i, [esc, esc, esc]); });
    this.carton = new Carton(this, `cz${this.n}`, 'l', this.thing(`cz${this.n}`, 'box_l', 1.36, 0.245, 0.86, 0.1)); for (let i = 0; i < 6; i++) H.cells.on(`e:l:${this.n}:${i}`, (v) => { if (v) this.cierra(JSON.parse(String(v))); }); this.repisa();
    this.b.say('mara', [`Pedido para ${this.pedido.who === 'remedios' ? 'la Reina del Bingo' : 'un amigo'}. Elige recipiente.`, 'Que quede bonito. La fealdad deja rastro.', 'Dentro, tapa, etiqueta. Como la vida.'][this.n % 3]);
  }
  /** Lo que hay para elegir en la balda. */
  private repisa() { if (this.fase !== 'pedido' || this.restan <= 0) return; const s = org.get(), gastadas = (b: BoxId) => this.cerradas.filter((c) => c.box === b).length; BOX_IDS.forEach((b, i) => { const id = `caja.${this.n}.${this.k}.${b}`; if ((this.b.manda ? s.boxes[b] : s.boxes[b] - gastadas(b)) > 0 && !this.H.names.has(id)) this.thing(id, b, [-0.95, -0.62, -0.2, 0.32][i], 1.34 + KINDS[b].half[1], -0.45); }); const usa = PRODUCT_IDS.filter((p) => p === this.pedido?.p || s.made[p] > 0 || p === 'virelia').slice(-5); if (this.pedido && !usa.includes(this.pedido.p)) usa.push(this.pedido.p); usa.map((p) => PRODUCTS[p].label).forEach((l, i) => { if (![...this.H.names.values()].some((o) => o.kind === l)) this.thing(`et.${l}.${this.et++}`, l, 0.34 + (i % 3) * 0.1, TOP + 0.008, 0.02 + (i % 2) * 0.03 + Math.floor(i / 3) * 0.09, (i - 1) * 0.1); }); }
  surtir() { this.repisa(); }
  private puesta(b: BoxId) { const [k] = [{ bolsa: 'cordon', tarro: 'tapa', estuche: 'estuche_t', cofre: 'cofre_t' }[b]]; this.thing('tapa.' + this.k, k, 0.42, TOP + 0.03, b === 'cofre' || b === 'estuche' ? 0.12 : 0.2); }
  private etiqueta(kind: string, tilt: number, p: THREE.Vector3, q: THREE.Quaternion) { const n = this.metidos; if (!n || !this.pedido) return; const ok = kind === PRODUCTS[this.pedido.p].label; this.H.pop(!ok ? 'Esa etiqueta miente' : tilt < 0.06 ? 'Recta. Da gusto' : tilt < 0.25 ? 'Etiquetado' : 'Etiqueta con personalidad', ok && tilt < 0.25); this.H.cells.set(`e:l:${this.n}:${this.k}`, JSON.stringify([this.box, n, kind, q3(tilt), ...p.toArray().map(q3), ...q.toArray().map(q3)])); }
  /** La máquina etiqueta por ti. */
  private sola() { if (!this.mat.by || !this.tapa.by || !this.pedido) return; const b = this.box, h = KINDS[b].half, l = mach('etiquetadora'), tilt = [0, 0.2, 0.04, 0][l] * (Math.random() - 0.5); this.b.wear('etiquetadora', 0.5); this.h.audio.hiss(1); this.etiqueta(PRODUCTS[this.pedido.p].label, Math.abs(tilt), V(0, -0.01, h[2] + 0.003), Q().setFromAxisAngle(V(1, 0, 0), Math.PI / 2).multiply(Q().setFromAxisAngle(V(0, 1, 0), tilt))); }
  private cierra([box, n, label, tilt, ...r]: [BoxId, number, string, number, ...number[]]) {
    const H = this.H; for (const s of this.huecos) { if (s.by) H.forget(s.by); H.cells.set('s:' + s.id, ''); } if (this.tapa.by) H.forget(this.tapa.by); H.cells.set('s:e.t', ''); if (this.mat.by) H.forget(this.mat.by); H.cells.set('s:e.m', ''); for (const b of BOX_IDS) this.quita(`caja.${this.n}.${this.k}.${b}`); if (this.b.manda) useBox(box);
    const ok = !!this.pedido && PRODUCTS[this.pedido.p].label === label; const o = this.thing(`cc.${this.n}.${this.k}`, box + '_c', MX, TOP + KINDS[box + '_c'].half[1] + 0.004, MZ); H.attach(this.h.studio.make(label), o, V(r[0], r[1], r[2]), Q().set(r[3], r[4], r[5], r[6])); const usada = [...H.names].find(([, q]) => q.kind === label && q !== H.held); if (usada) H.forget(usada[1]); this.cerradas.push({ box, n, bien: ok, tilt }); this.restan -= n; this.k++; this.h.audio.sting('coin'); this.h.after(0.05, () => this.repisa());
  }
  // --- el cartón
  newLabel() {} slip() { return null; } unsealed() {}
  wrongInside(c: Carton) { return this.fase === 'pedido' && c.load.filter((i) => i.n.startsWith('cc.')).length < this.cerradas.length + (this.restan > 0 ? 1 : 0); }
  enCaja() { return this.carton?.bin ? this.carton.contents().filter((o) => o.net?.startsWith('cc.')).length : 0; }
  sealed(c: Carton) {
    if (this.wrongInside(c)) { this.H.pop('Falta género en la caja', false); return; } const o = this.pedido; if (!o) return; const total = this.parts.length, grade = this.parts.reduce((a, q) => a + q, 0) / total; const look = this.cerradas.reduce((a, q) => a + q.n * (BOXES[q.box].look + (q.box === o.box ? 0.05 : BOXES[q.box].look < BOXES[o.box].look ? -0.08 : 0) + (q.bien ? 0.04 - Math.min(0.08, q.tilt * 0.2) : -0.16)), 0) / total + (c.crooked < 0.014 ? 0.03 : c.crooked > 0.05 ? -0.05 : 0);
    if (this.b.manda) { packed(o.id, total, grade, look); this.h.after(0.4, () => this.va('nada')); } this.h.audio.sting('good'); this.H.pop('Pedido listo');
  }
  private recoge() {
    const H = this.H, c = this.carton; for (const s of [...this.huecos, this.tapa, this.mat]) { if (s.by) H.forget(s.by); H.cells.set('s:' + s.id, ''); } for (const [k] of [...H.names]) if (/^(u|caja|cc|tapa)\./.test(k)) this.quita(k); if (!c) return; this.carton = null; const id = this.pedido?.id, p = c.pack; H.handles = H.handles.filter((q) => !q.id.startsWith(c.id + '.')); H.points = H.points.filter((q) => !q.id.startsWith(c.id + '.')); for (const f of c.flaps) this.h.fx.group.remove(f.g);
    if (p && id) { const pos = p.pos.toArray() as [number, number, number], yaw = 2 * Math.atan2(p.quat.y, p.quat.w), tenia = H.held === p, brazos = this.h.player.held === p; if (brazos) this.h.player.give(); const strips = c.strips.map((s) => s.mesh).filter((m): m is THREE.Mesh => !!m); H.forget(p); const q = H.thing('pk.' + id, 'pack_l', ...pos, yaw); for (const m of strips) H.attach(m, q, V(), Q()); if (tenia) H.take(q, false); else if (brazos) this.h.player.pickup(q); } else { for (const s of c.strips) if (s.mesh) this.h.fx.group.remove(s.mesh); if (p) H.forget(p); if (c.bin) H.forget(c.bin); }
  }
  /** El pedido que toca, si se puede empezar. */
  listo() { const o = current(); return o && o.state === 'aceptado' && stockOf(o.p, o.q) >= o.n && this.cajas(o.n) ? o : null; }
  private cajas(n: number) { const s = org.get(); return BOX_IDS.reduce((a, b) => a + s.boxes[b] * BOXES[b].cap, 0) >= n; }
  tick(dt: number) {
    this.t += dt; this.carton?.draw(); if (this.golpe > 0) { this.golpe = Math.max(0, this.golpe - dt * 3); if (this.brazo) this.brazo.position.y = TOP - Math.sin(this.golpe * Math.PI) * 0.05; }
    if (this.b.manda) { if (this.fase === 'nada' && (this.espera -= dt) <= 0) { this.espera = 1; const o = this.listo(), cerca = this.b.cerca(this.s) < 3.4; if (o && cerca && !this.b.visita) { const g = startPacking(o); if (g) this.va('pedido', `${o.id}|${g.parts.join('')}`); } } else if (this.fase === 'pedido' && !this.cerradas.length && !this.mat.by && this.b.cerca(this.s) > 6.5 && (this.lleno += dt) > 8) { this.lleno = 0; stopPacking(); this.va('nada'); } else if (this.fase === 'pedido' && this.pedido && !order(this.pedido.id)) this.va('nada'); }
  }
  guia(): Guia | null {
    const p = this.p(0, 1.25, 0.1); if (this.fase === 'nada') { const o = this.listo(); if (o) return { text: 'Envasa el pedido', spot: p }; const c = current(); return c && c.state === 'aceptado' && stockOf(c.p, c.q) >= c.n ? { text: 'Compra recipientes con el móvil', spot: null } : null; }
    const c = `${this.parts.length - this.restan} / ${this.parts.length}`; if (this.restan > 0) { if (!this.mat.by) return { text: 'Elige un recipiente y ponlo en el tapete', spot: this.H.held ? p : this.p(-0.4, 1.5, -0.4), count: c }; if (this.metidos < this.toca) return { text: `Mete ${PRODUCTS[this.pedido!.p].unit[1]}`, spot: p, count: `${this.metidos} / ${this.toca}` }; if (!this.tapa.by) return { text: 'Ciérralo', spot: p, count: c }; return { text: `Pega la etiqueta de ${PRODUCTS[this.pedido!.p].name}`, spot: p, count: c }; }
    const caja = this.carton?.prop.pos, at: [number, number, number] | null = caja ? [caja.x, caja.y + 0.45, caja.z] : null; if (this.carton?.bin && this.enCaja() < this.cerradas.length) return { text: 'Mételo todo en la caja de cartón', spot: this.H.held ? at : p, count: `${this.enCaja()} / ${this.cerradas.length}` }; if (this.carton?.bin) return working('precintadora') ? { text: 'Usa la precintadora', spot: this.p(1, 1.35, 0.1) } : { text: this.carton.shut ? 'Precinta la junta' : 'Cierra las cuatro solapas', spot: at }; return { text: 'Abre la caja: falta género', spot: at };
  }
}
void boss; export type { Prop };
