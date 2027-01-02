import * as THREE from 'three/webgpu';
import { casa, euro, isMirror, org, ponCasa } from '../../org/org';
import type { Command } from '../../player/PlayerController';
import type { Hint } from '../Stage';
import { cobra, ingresa } from './fondo';
import { estampa, letra, lienzo, Obra } from './Obra';
import { Puesto } from './Puesto';
import { Persona, Sala, Zona } from './Sala';
import type { Salas } from './Salas';

/** Algo que se vende en un local: cómo es, cuánto vale y qué pasa al comprarlo. */
export interface Art { id: string; t: string; n: number; nota: string; /** ancho, alto y fondo */ m: [number, number, number]; /** cómo se construye, apoyado en y = 0 */ f: (k: Obra) => void; /** cuántos hay al día */ hay?: number; /** se queda con ello. Si devuelve un texto, es que no puede */ da: () => string | null }
const azar = (a: number, b: number) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
const semilla = (t: string) => { let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 9973; return h; };
/** En oferta hoy: una de cada siete cosas, y cambia cada día. */
export const oferta = (a: Art) => azar(org.get().day, semilla(a.id)) < 0.14;
export const vale = (a: Art) => (oferta(a) ? Math.max(1, Math.round(a.n * 0.72)) : a.n);
const vendidos = (a: Art) => { const q = casa('v_' + a.id); return Math.floor(q / 1000) === org.get().day ? q % 1000 : 0; };
export const quedan = (a: Art) => Math.max(0, (a.hay ?? 12) - vendidos(a));
const MOD = new Map<string, THREE.Group>();
/** La pieza suelta, para tenerla delante o sobre un mostrador. */
export function suelta(S: Sala, a: Pick<Art, 'id' | 'f'>) { let g = MOD.get(a.id); if (!g) { const k = new Obra({ x: 0, z: 0, yaw: 0, w: 1, d: 1, h: 3 }); k.s = 17 + semilla(a.id); a.f(k); g = k.cierra(S.g.studio); g.traverse((o) => { o.userData.propia = false; o.matrixAutoUpdate = true; if ((o as THREE.Mesh).isMesh) o.castShadow = !(o as THREE.Mesh & { material: THREE.Material }).material.transparent; }); MOD.set(a.id, g); } return g.clone(); }
/** La etiqueta del precio, que se pinta según la oferta del día. */
export function precio(a: Art) { const o = oferta(a); return lienzo(256, 120, (c, W, H) => { c.fillStyle = o ? '#d8281e' : '#f6f3ea'; c.fillRect(0, 0, W, H); const t = o ? '#fff' : '#17181a'; letra(c, a.t, W / 2, 24, 23, t, { f: '700', max: W - 16 }); letra(c, euro(vale(a)), o ? W * 0.64 : W / 2, 78, 58, t, { f: '900' }); if (o) { letra(c, euro(a.n), W * 0.24, 80, 30, '#ffd0c8', { f: '700' }); c.strokeStyle = '#ffd0c8'; c.lineWidth = 3; c.beginPath(); c.moveTo(W * 0.1, 80); c.lineTo(W * 0.38, 76); c.stroke(); } }); }

/** Un sitio de la balda en el que se ve un artículo. */
export interface Sitio { a: Art; p: [number, number, number]; yaw?: number; /** tamaño de la zona que se señala */ r?: number }
/** Ponerse delante de una balda: se señala, se coge para mirarlo de cerca y se echa a la cesta. */
export class Balda extends Puesto {
  tiene = -1; private giro = 0; private alza = 0; private e = 0; private D: THREE.Group[] = []; private foco_: [number, number, number]; private caza = '';
  constructor(S: Tienda, nombre: string, u: number, v: number, r: number, public L: Sitio[], public vista_: { p: [number, number, number]; f: [number, number, number]; fov?: number }, pie: [number, number] = [0, 1.1], label = 'Mirar de cerca') {
    super(S, nombre, u, v, r, label, pie); this.foco_ = vista_.f; for (const q of L) { const o = suelta(S, q.a); o.position.set(...q.p); o.rotation.y = q.yaw ?? 0; this.G.add(o); this.D.push(o); } S.baldas.push(this);
  }
  private get T() { return this.S as Tienda; }
  override empieza() { this.tiene = -1; this.e = 0; this.caza = ''; this.repone(); }
  override acaba() { this.suelta_(); }
  /** vuelve a haber género delante */ repone() { this.L.forEach((q, i) => { if (i !== this.tiene) this.D[i].visible = quedan(q.a) - this.T.enCesta(q.a) > 0; }); }
  private suelta_() { if (this.tiene >= 0) { const q = this.L[this.tiene], o = this.D[this.tiene]; o.position.set(...q.p); o.rotation.set(0, q.yaw ?? 0, 0); o.scale.setScalar(1); } this.tiene = -1; this.e = 0; this.repone(); }
  zonas(): Zona[] { if (this.tiene >= 0) return []; return this.L.map((q, i) => { const a = q.a; return { id: String(i), label: quedan(a) - this.T.enCesta(a) > 0 ? `${a.t}, ${euro(vale(a))}` : `${a.t}, agotado`, c: this.at(q.p[0], q.p[1] + a.m[1] / 2, q.p[2]), r: q.r ?? Math.max(0.07, Math.max(a.m[0], a.m[1]) * 0.62) }; }); }
  clic(z: Zona | null) { if (this.tiene >= 0) { this.echa(); return; } if (!z) return; const i = Number(z.id), a = this.L[i].a; if (quedan(a) - this.T.enCesta(a) <= 0) { this.S.audio.sting('bad'); this.caza = 'Ya no queda. Mañana reponen'; return; } this.tiene = i; this.e = 0; this.giro = this.alza = 0; this.caza = ''; this.S.audio.cloth(0.8); }
  private echa() { const a = this.L[this.tiene].a, t = this.T.coge(a); if (t) { this.S.audio.sting('bad'); this.caza = t; return; } this.suelta_(); }
  override manda(c: Command) { if (this.tiene < 0) return; this.giro += (c.lado ?? 0) * 0.045; this.alza = THREE.MathUtils.clamp(this.alza + (c.ladeo ?? 0) * 0.03, -0.9, 0.9); if (c.tip) this.suelta_(); }
  override teclas(): Hint[] { return this.tiene >= 0 ? [{ key: 'click', text: this.T.verbo }, { key: 'lados', text: 'Girarlo' }, { key: 'tip', text: 'Dejarlo' }] : []; }
  override tick(dt: number) { if (this.tiene < 0) return; this.e = Math.min(1, this.e + dt * 2.6); const q = this.L[this.tiene], a = q.a, o = this.D[this.tiene], k = this.e * this.e * (3 - 2 * this.e), T = this.vista_, s = Math.max(...a.m), d = Math.max(0.2, s * 2.1), l = new THREE.Vector3(...T.f).sub(new THREE.Vector3(...T.p)).normalize(), c = new THREE.Vector3(...T.p).addScaledVector(l, d); this.giro += dt * 0.35 * k; o.rotation.set(this.alza * k, (q.yaw ?? 0) * (1 - k) + (this.giro + Math.atan2(-l.x, -l.z)) * k, 0, 'YXZ'); const h = new THREE.Vector3(0, a.m[1] / 2, 0).applyEuler(o.rotation).multiplyScalar(k); o.position.set(...q.p).lerp(c, k).sub(h); }
  toma() { return { p: this.at(...this.vista_.p), f: this.at(...this.foco_), fov: this.vista_.fov ?? 50 }; }
  texto() { if (this.caza) return this.caza; if (this.tiene < 0) return 'Señala algo y haz clic para cogerlo'; const a = this.L[this.tiene].a; return `${a.t}. ${a.nota}`; }
  override cuenta() { if (this.tiene >= 0) { const a = this.L[this.tiene].a; return `${euro(vale(a))}${oferta(a) ? ', en oferta' : ''}, quedan ${quedan(a) - this.T.enCesta(a)}`; } return this.T.resumen(); }
}

/** Un local en el que se compra: lo que se coge va a la cesta y se paga al salir. */
export abstract class Tienda extends Sala {
  cesta: { a: Art; n: number }[] = []; baldas: Balda[] = []; verbo = 'A la cesta'; private tr = 9;
  constructor(S: Salas, L: ConstructorParameters<typeof Sala>[1]) { super(S, L); }
  enCesta(a: Art) { return this.cesta.find((q) => q.a.id === a.id)?.n ?? 0; }
  get total() { return this.cesta.reduce((s, q) => s + vale(q.a) * q.n, 0); } get piezas() { return this.cesta.reduce((s, q) => s + q.n, 0); }
  resumen() { return this.piezas ? `${this.piezas} en la cesta, ${euro(this.total)}` : ''; }
  /** Echar algo a la cesta. */ coge(a: Art): string | null { const q = this.cesta.find((x) => x.a.id === a.id); if (q) q.n++; else this.cesta.push({ a, n: 1 }); this.audio.cloth(0.6); this.pop(`${a.t}, a la cesta`); return null; }
  vacia() { this.cesta = []; for (const b of this.baldas) b.repone(); }
  /** Cobrar lo que hay en la cesta. Lo que no cabe se queda en la tienda y no se cobra. */
  liquida(p: Persona | null = null): boolean {
    if (isMirror()) { this.pop('En esta partida manda otra persona', false); return false; } if (!this.piezas) return false; if (this.total > org.get().money) { this.audio.sting('bad'); this.pop(`No llevas ${euro(this.total)} encima`, false); return false; } let n = 0, no = ''; const V: Record<string, number> = {}, d = org.get().day;
    for (const q of this.cesta) for (let i = 0; i < q.n; i++) { const e = q.a.da(); if (e) { no = `${q.a.t}: ${e}`; continue; } n += vale(q.a); V['v_' + q.a.id] = d * 1000 + (V['v_' + q.a.id] !== undefined ? V['v_' + q.a.id] % 1000 : vendidos(q.a)) + 1; } ponCasa(V); this.vacia(); if (!n) { this.pop(no, false); return false; } cobra(this.S.f, `${this.S.nombre}: compra`, n, p?.a); this.audio.sting('coin'); this.pop(no || `Pagado, ${euro(n)}`, !no); return true;
  }
  ingreso(t: string, n: number) { ingresa(this.S.f, t, n); }
  override sale() { if (this.piezas) this.S.f.h.hands.pop('Dejas la cesta en la entrada'); this.cesta = []; }
  /** Pagar hablando con quien atiende la caja. */
  enCaja(p: Persona | null, hola: string, mas: { text: string; note?: string; f: () => void }[] = []) { if (!this.piezas) { this.dice(p, hola, [...mas, { text: 'Solo miraba', f: () => this.cierra() }]); return; } this.dice(p, `Son ${euro(this.total)}. ${this.cesta.slice(0, 3).map((q) => (q.n > 1 ? `${q.n} de ${q.a.t.toLowerCase()}` : q.a.t)).join(', ')}${this.cesta.length > 3 ? ' y lo demás' : ''}.`, [{ text: 'Pagar', precio: euro(this.total), off: this.total > org.get().money, f: () => { this.cierra(); this.liquida(p); } }, { text: 'Dejarlo todo', note: 'Se queda en la tienda', f: () => { this.cierra(); this.vacia(); this.pop('Cesta vacía'); } }, { text: 'Sigo mirando', f: () => this.cierra() }]); }
  /** Quien repone va de una balda a otra con una caja en brazos. */
  protected repasa(p: Persona | null, sitios: [number, number, number, number][], dt: number) { if (!p || p.ocupado || p.a.hablando || (this.tr -= dt) > 0) return; this.tr = 7 + Math.random() * 8; const [u, v, mu, mv] = sitios[Math.floor(Math.random() * sitios.length)]; p.ocupado = true; const k = new THREE.Group(), c = new THREE.Mesh(CARTON.g ??= new THREE.BoxGeometry(0.38, 0.26, 0.3), CARTON.m ??= new THREE.MeshStandardNodeMaterial({ color: 0x9a7248, roughness: 0.9 })); c.castShadow = true; c.userData.propia = false; k.add(c); p.manos = k; this.recado(p, u, v, () => { p.manos?.removeFromParent(); p.manos = null; p.a.gesture('work', 3.4); for (const b of this.baldas) if (!b.on) b.repone(); this.luego(3.8, () => { p.ocupado = false; }); }, [mu, mv]); }
}
const CARTON: { g?: THREE.BufferGeometry; m?: THREE.Material } = {};

/** Un aparato de verdad en la mesa: la compra pasa por el lector, artículo a artículo. Con `turno`, es la de otros y se cobra por ello. */
export class Lector extends Puesto {
  fase: 'lista' | 'pasa' | 'paga' | 'fin' = 'lista'; private P: { a: Art; o: THREE.Group; e: number; t: number }[] = []; n = 0; suma = 0; bien = 0; cobro = 0; private tt = 0; private pan: THREE.CanvasTexture; private ultimo = ''; private cli = 0; static CLIENTES = 4; private haz: THREE.Mesh; private brillo = 0;
  constructor(S: Tienda, u: number, v: number, r: number, public turno: Art[] | null, label: string, public id = '') {
    super(S, turno ? 'En la caja' : 'Caja rápida', u, v, r, label, [0, 0.66]); const k = S.k; k.en(u, v, r / (Math.PI / 2), () => { k.caja(0xd4d2ca, [0, 0.43, 0], [2.1, 0.86, 0.6], [0, 0, 0], 0.4); k.caja(0x24272a, [0, 0.88, 0], [2.16, 0.05, 0.66], [0, 0, 0], 0.6); k.caja(0x0e0f11, [-0.62, 0.908, 0], [0.86, 0.012, 0.46], [0, 0, 0], 0.15); for (let i = 0; i < 14; i++) k.caja(0x1c1e20, [-1.02 + i * 0.062, 0.915, 0], [0.006, 0.004, 0.45]); k.caja(0xa8acb0, [0.08, 0.91, 0], [0.34, 0.014, 0.4], [0, 0, 0], 0.8, 0.9); k.caja(0x0a0a0c, [0.08, 0.918, 0], [0.18, 0.004, 0.18], [0, 0, 0], 0.95); k.caja(0xa8acb0, [0.68, 0.906, 0], [0.62, 0.01, 0.5], [0, 0, 0], 0.7, 0.8); k.tubo(0x24272a, [0.16, 1.04, -0.26], 0.018, 0.3, [0, 0, 0], 0.018, 12, 0.6, 0.6); k.caja(0x17191c, [0.16, 1.3, -0.26], [0.5, 0.32, 0.03], [-0.12, 0, 0], 0.6); k.caja(0x17191c, [0.62, 0.99, -0.22], [0.1, 0.17, 0.05], [-0.4, 0, 0], 0.5); k.brilla(0x8ad0a8, [0.62, 1.035, -0.19], [0.07, 0.035, 0.004]); for (let i = 0; i < 9; i++) k.caja(0xc8c8c4, [0.595 + (i % 3) * 0.025, 1.0 - Math.floor(i / 3) * 0.022, -0.19 + Math.floor(i / 3) * 0.01], [0.017, 0.012, 0.008], [-0.4, 0, 0]); k.ocupa([0, 0], [2.16, 0.92, 0.66]); });
    this.pan = lienzo(480, 300, () => {}) as THREE.CanvasTexture; const q = new THREE.Mesh(new THREE.PlaneGeometry(0.47, 0.29), estampa(this.pan, 1)); q.position.set(0.16, 1.314, -0.243); q.rotation.x = -0.12; this.G.add(q); this.haz = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17).rotateX(-Math.PI / 2), new THREE.MeshBasicNodeMaterial({ color: 0xff2a20, transparent: true, opacity: 0, depthWrite: false })); this.haz.position.set(0.08, 0.937, 0); this.G.add(this.haz); this.pinta_();
  }
  private get T() { return this.S as Tienda; }
  override disponible() { if (this.turno) { if (casa('t_' + this.id) === org.get().day) { this.S.pop('Hoy ya has hecho tu turno', false); return false; } return true; } if (!this.T.piezas) { this.S.pop('Primero echa algo a la cesta', false); return false; } return true; }
  override empieza() { this.n = this.suma = this.bien = this.cobro = this.cli = 0; this.ultimo = ''; this.fase = this.turno ? 'lista' : 'pasa'; if (!this.turno) this.carga(this.T.cesta.flatMap((q) => Array.from({ length: q.n }, () => q.a)).slice(0, 24)); this.pinta_(); }
  override acaba() { this.quita(); if (this.turno && (this.fase === 'pasa') && this.cobro) this.cobraTurno(); }
  private quita() { for (const q of this.P) q.o.removeFromParent(); this.P = []; }
  private carga(L: Art[]) { this.quita(); L.forEach((a) => { const o = suelta(this.S, a); this.G.add(o); this.P.push({ a, o, e: 0, t: 0 }); }); this.fila(1); }
  private fila(k: number) { let x = -0.3; for (const q of this.P) { if (q.e) continue; const w = Math.max(0.09, q.a.m[0]); q.o.position.x += (x - w / 2 - q.o.position.x) * k; q.o.position.y = 0.916; q.o.position.z = 0; q.o.rotation.set(0, 0, 0); q.o.visible = q.o.position.x > -1.06; x -= w + 0.03; } }
  private cliente() { const L = this.turno!; this.cli++; this.fase = 'pasa'; this.suma = 0; this.carga(Array.from({ length: 3 + Math.floor(Math.random() * 3) }, () => L[Math.floor(Math.random() * L.length)])); }
  get sig() { return this.P.find((q) => !q.e) ?? null; } /** el código mira al lector cuando la raya está en lo verde */ get raya() { return 0.5 + 0.5 * Math.sin(this.tt * 2.9); }
  zonas(): Zona[] { if (this.fase === 'paga') return [{ id: 'paga', label: 'Pagar', c: this.at(0.62, 1.0, -0.2), r: 0.13 }]; if (this.fase !== 'pasa') return []; const q = this.sig; return q ? [{ id: 'pasa', label: q.a.t, c: this.at(q.o.position.x, 0.95 + q.a.m[1] / 2, 0), r: Math.max(0.15, q.a.m[1]) }] : []; }
  clic(z: Zona | null) {
    if (this.fase === 'lista') { this.cliente(); return; } if (this.fase === 'fin') { this.S.S.levanta(); return; } if (this.fase === 'paga') { if (z || !this.turno) { if (this.T.liquida()) this.fase = 'fin'; this.S.S.levanta(); } return; }
    const q = this.sig; if (!q || this.P.some((p) => p.e === 1 && p.t < 0.5)) return; if (!z && !this.turno) return; if (this.turno && Math.abs(this.raya - 0.5) > 0.2) { this.ultimo = 'No lee. Espera a que el código mire al cristal'; this.S.audio.sting('bad'); return; } q.e = 1; q.t = 0; this.n++; if (this.turno) this.bien++; this.suma += vale(q.a); this.ultimo = ''; 
  }
  override tick(dt: number) {
    if (!this.on) return; this.tt += dt; this.brillo = Math.max(0, this.brillo - dt * 3); (this.haz.material as THREE.MeshBasicMaterial).opacity = this.brillo * 0.8;
    for (const q of this.P) if (q.e === 1) { const a = q.t; q.t = Math.min(1, q.t + dt * 1.9); const x = THREE.MathUtils.lerp(-0.3, 0.5 + ((this.P.indexOf(q) * 7) % 5) * 0.09, q.t); q.o.position.set(x, 0.925 + Math.sin(q.t * Math.PI) * 0.1, Math.sin(q.t * Math.PI) * -0.02 + (((this.P.indexOf(q) * 5) % 3) - 1) * 0.13 * q.t); q.o.rotation.set(Math.sin(q.t * Math.PI) * 0.5, q.t * 1.4, 0); if (a < 0.45 && q.t >= 0.45) { this.brillo = 1; this.S.audio.bell(1900, 0.22); this.pinta_(); } if (q.t >= 1) { q.e = 2; if (!this.turno && this.P.filter((p) => p.e === 2).length > 9) q.o.visible = false; } }
    this.fila(Math.min(1, dt * 7)); if (this.turno && this.sig) { this.sig.o.rotation.y = (this.raya - 0.5) * 2.4; }
    if (this.fase === 'pasa' && this.P.length && this.P.every((q) => q.e === 2)) { if (!this.turno) { this.fase = 'paga'; this.pinta_(); } else { const p = 4 + this.P.length * 2; this.cobro += p; this.ultimo = `Cliente servido, +${p} €`; this.S.audio.sting('coin'); if (this.cli >= Lector.CLIENTES) { this.fase = 'fin'; this.quita(); this.cobraTurno(); } else this.cliente(); this.pinta_(); } }
  }
  private cobraTurno() { ponCasa({ ['t_' + this.id]: org.get().day }); if (this.cobro) { this.T.ingreso(`${this.S.S.nombre}: turno en caja`, this.cobro); } this.cobro = 0; }
  private pinta_() { const c = (this.pan.image as HTMLCanvasElement).getContext('2d')!, W = 480, H = 300; c.fillStyle = '#f2efe6'; c.fillRect(0, 0, W, H); c.fillStyle = '#1f5a44'; c.fillRect(0, 0, W, 46); letra(c, this.S.S.nombre.toUpperCase(), 18, 25, 24, '#fff', { al: 'left', f: '900' }); const L = this.P.filter((q) => q.e).slice(-5); L.forEach((q, i) => { letra(c, q.a.t, 18, 74 + i * 32, 23, '#17181a', { al: 'left', f: '600', max: 320 }); letra(c, euro(vale(q.a)), W - 18, 74 + i * 32, 23, oferta(q.a) ? '#c8281e' : '#17181a', { al: 'right', f: '800' }); }); c.fillStyle = '#17181a'; c.fillRect(0, H - 62, W, 62); letra(c, this.fase === 'paga' ? 'ACERQUE LA TARJETA' : 'TOTAL', 18, H - 30, this.fase === 'paga' ? 24 : 28, '#fff', { al: 'left', f: '800' }); letra(c, euro(this.suma), W - 18, H - 30, 42, '#8ae0b0', { al: 'right', f: '900' }); this.pan.needsUpdate = true; }
  toma() { return { p: this.at(0.05, 1.68, 0.86), f: this.at(0.04, 0.98, -0.06), fov: 56 }; }
  texto() { return this.ultimo || { lista: 'Cuatro clientes. Haz clic para empezar', pasa: this.turno ? 'Haz clic cuando el código mire al cristal' : 'Haz clic en la compra para pasarla por el lector', paga: 'Haz clic en el datáfono para pagar', fin: 'Turno terminado' }[this.fase]; }
  override cuenta() { return this.turno ? (this.fase === 'pasa' ? `Cliente ${this.cli} de ${Lector.CLIENTES}, ${euro(this.cobro)}` : '') : `Total ${euro(this.suma)}`; }
  override medida() { return this.turno && this.fase === 'pasa' ? { label: 'Código', v: this.raya, lo: 0.3, hi: 0.7, raya: true } : null; }
}
