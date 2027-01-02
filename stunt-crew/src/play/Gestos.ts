import * as THREE from 'three/webgpu';
import { G, RAPIER, groups } from '../physics/Physics';
import { OBJETOS, PRODUCTS } from '../org/catalog';
import { cabe, Hueco, mete, org, pide, saca, Suelto } from '../org/org';
import type { Flow } from './Flow';

type P3 = [number, number, number];
/** Un tramo del gesto: adónde va la mano (derecha, arriba, delante), cuánto tarda, cuánto se dobla el cuerpo. */
interface Paso { t: number; a: P3; baja?: number; al?: () => void }
const BOLSILLO: P3 = [0.21, 0.93, 0.02], DELANTE: P3 = [0.13, 1.08, 0.36], CARA: P3 = [0.05, 1.5, 0.2];
/** Cómo se llama lo que hay en un hueco. */
export const nombreDe = (b: Hueco) => (b.id === 'producto' ? PRODUCTS[b.p!].name : OBJETOS[b.id].name);

/** Lo que hacen las manos fuera del trabajo: sacar, dejar en el suelo, recoger, beber, empujar una puerta. Nada aparece ni desaparece por su cuenta. */
export class Gestos {
  o: THREE.Object3D | null = null; private L: Paso[] = []; private i = 0; private k = 0; private de: P3 = [...BOLSILLO]; private deBaja = 0; private suelta = 0; private medio = new THREE.Vector3(); private piezas = new Map<number, THREE.Object3D>(); private vuela = new Set<number>(); private fin: (() => void) | null = null;
  constructor(private f: Flow) {}
  get on() { return this.L.length > 0; }
  private get g() { return this.f.g; } private get s() { return this.f.g.player.s; }

  modelo(b: Hueco) { return this.g.studio.make(...(b.id === 'producto' ? [b.p! + (b.q ?? 0)] : b.id === 'glock' ? ['glock', 'glock_corredera', 'glock_cargador'] : [OBJETOS[b.id].model])); }
  /** La mano recorre los tramos con lo que lleve cogido por arriba. */
  /** lo que se hace al paso, como empujar una puerta, no deja clavado a nadie */ private paso_ = false; /** ¿hay que estarse quieto? */ get ata() { return this.on && !this.paso_; }
  corre(o: THREE.Object3D | null, L: Paso[], de: P3 = BOLSILLO, fin?: () => void) { this.corta(); this.paso_ = false; this.coge(o); this.L = L; this.i = this.k = 0; this.de = [...de]; this.deBaja = this.g.player.pone; this.fin = fin ?? null; }
  private coge(o: THREE.Object3D | null) { this.o = o; if (!o) return; const p = o.position.clone(), q = o.rotation.clone(); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o, true); this.medio.set((b.min.x + b.max.x) / 2, Math.min(b.max.y, b.min.y + 0.16) - 0.012, (b.min.z + b.max.z) / 2); o.position.copy(p); o.rotation.copy(q); }
  /** Se deja a medias: lo que faltaba por pasar, pasa. */
  corta() { const L = this.L, i = this.i, fin = this.fin; this.L = []; this.fin = null; for (let k = i; k < L.length; k++) L[k].al?.(); if (this.o) this.g.view.scene.remove(this.o); this.o = null; if (L.length) { fin?.(); this.s.handR = null; this.g.player.pone = 0; } }
  mundo(p: P3): P3 { const s = this.s, f = [Math.sin(s.yaw), Math.cos(s.yaw)]; return [s.x - f[1] * p[0] + f[0] * p[2], s.y + p[1], s.z + f[0] * p[0] + f[1] * p[2]]; }
  local(x: number, y: number, z: number): P3 { const s = this.s, dx = x - s.x, dz = z - s.z, f = [Math.sin(s.yaw), Math.cos(s.yaw)]; return [-dx * f[1] + dz * f[0], y - s.y, dx * f[0] + dz * f[1]]; }
  tick(dt: number) {
    this.enSuelo(); if (!this.L.length) { if (this.suelta > 0 && (this.suelta -= dt) <= 0) this.s.handR = null; return; } if (this.s.mode !== 'ground') { this.corta(); return; }
    const q = this.L[this.i]; this.k = Math.min(1, this.k + dt / q.t); const e = this.k * this.k * (3 - 2 * this.k), p = this.de.map((v, i) => v + (q.a[i] - v) * e) as P3; this.g.player.pone = this.deBaja + ((q.baja ?? 0) - this.deBaja) * e; const w = this.mundo(p); this.s.handR = w;
    if (this.o) { if (!this.o.parent) this.g.view.scene.add(this.o); const y = this.s.yaw, c = Math.cos(y), n = Math.sin(y), m = this.medio; this.o.rotation.set(0, y, 0); this.o.position.set(w[0] - m.x * c - m.z * n, w[1] - m.y, w[2] + m.x * n - m.z * c); }
    if (this.k >= 1) { this.de = [...q.a]; this.deBaja = q.baja ?? 0; this.k = 0; this.i++; q.al?.(); if (this.i >= this.L.length) { const fin = this.fin; this.L = []; this.fin = null; if (this.o) this.g.view.scene.remove(this.o); this.o = null; this.g.player.pone = 0; this.suelta = 0.05; fin?.(); } }
  }

  // ------------------------------------------------------------------ gestos sueltos
  /** Alargar la mano a un tirador, un pomo o una estantería. */
  alcanza(p: P3 | null, al?: () => void) { const a = p ?? DELANTE; this.corre(null, [{ t: 0.26, a, al }, { t: 0.14, a }, { t: 0.24, a: BOLSILLO }]); this.paso_ = true; }
  bebe(o: THREE.Object3D, al: () => void) { this.corre(o, [{ t: 0.35, a: DELANTE }, { t: 0.38, a: CARA, al: () => this.g.audio.cloth(0.4) }, { t: 0.9, a: [0.05, 1.53, 0.17], al }, { t: 0.35, a: DELANTE }, { t: 0.3, a: BOLSILLO }]); }
  lee(o: THREE.Object3D, al: () => void) { this.corre(o, [{ t: 0.4, a: [0.06, 1.3, 0.34], al: () => this.g.audio.papel() }, { t: 1.3, a: [0.05, 1.32, 0.34], al }, { t: 0.4, a: BOLSILLO }]); }
  /** De donde esté a la bolsa. */
  guarda(o: THREE.Object3D, p: P3) { this.corre(o, [{ t: 0.16, a: [p[0], p[1] + 0.05, p[2] * 0.8] }, { t: 0.34, a: BOLSILLO, al: () => this.g.audio.cloth(1) }], p); }

  // ------------------------------------------------------------------ el suelo
  private get aqui() { return this.f.phase === 'mundo' ? 'calle' : this.f.phase === 'base' ? this.f.donde : ''; }
  private get mios() { const a = this.aqui; return a ? org.get().suelto.filter((e) => e.en === a) : []; }
  /** Lo que hay dejado a mano, o nada. */
  get cerca() { if (this.on || this.s.mode !== 'ground' || this.g.player.held) return null; const s = this.s; let best = 1.35, r = null as Suelto | null; const L = this.mios; for (const e of L) { const dx = e.x - s.x, dz = e.z - s.z, d = Math.hypot(dx, dz), k = this.f.h.hands.on ? this.g.cam.yaw + Math.PI : s.yaw; if (d < best && Math.abs(e.y - s.y) < 1 && (d < 0.4 || (dx * Math.sin(k) + dz * Math.cos(k)) / d > 0.2)) { best = d; r = e; } } return r; }
  private clave = '';
  private enSuelo() {
    const L = this.mios, k = this.aqui + L.map((e) => e.n0).join(); if (k !== this.clave) { this.clave = k; for (const [e, o] of this.piezas) if (!L.some((q) => q.n0 === e)) { this.g.view.scene.remove(o); this.piezas.delete(e); } for (const e of L) if (!this.piezas.has(e.n0)) { const o = this.modelo(e.b); o.position.set(e.x, e.y, e.z); o.rotation.y = e.g; o.visible = !this.vuela.has(e.n0); this.g.view.scene.add(o); this.piezas.set(e.n0, o); } }
  }
  /** Al cambiar de sitio se recoge la escena; lo dejado sigue apuntado donde estaba. */
  recoge() { this.corta(); for (const o of this.piezas.values()) this.g.view.scene.remove(o); this.piezas.clear(); this.clave = ''; this.vuela.clear(); }
  /** Suelta un hueco entero delante, en el suelo. */
  deja(i: number) {
    const b = org.get().bolsa[i], s = this.s, w = this.g.ph.world; if (!b || !this.aqui || s.mode !== 'ground' || this.on) return false; const f = { x: Math.sin(s.yaw), y: 0, z: Math.cos(s.yaw) }, D = 0.5, t = w.castShape({ x: s.x, y: s.y + 0.5, z: s.z }, { x: 0, y: 0, z: 0, w: 1 }, f, new RAPIER.Ball(0.14), 0, D, true, undefined, groups(G.PLAYER, G.WORLD | G.PROP)), d = Math.max(0.26, t ? t.time_of_impact : D);
    const P = this.mundo([0.1, 0, d]), h = w.castRay(new RAPIER.Ray({ x: P[0], y: s.y + 0.7, z: P[2] }, { x: 0, y: -1, z: 0 }), 1.6, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, groups(G.PLAYER, G.WORLD)), y = h ? s.y + 0.7 - h.timeOfImpact : s.y; const n0 = Date.now() % 1e9 + Math.round(Math.random() * 1e3), o = this.modelo(b); saca(i, b.n);
    const e: Suelto = { n0, b, en: this.aqui as Suelto['en'], x: P[0], y, z: P[2], g: s.yaw }; const S = [...org.get().suelto, e]; this.vuela.add(n0); org.set({ suelto: S.slice(-24) }); this.coge(o); const alto = this.medio.y; this.g.audio.cloth(1);
    this.corre(o, [{ t: 0.34, a: DELANTE }, { t: 0.5, a: [0.1, y - s.y + alto, d], baja: 2, al: () => { this.vuela.delete(n0); const m = this.piezas.get(n0); if (m) m.visible = true; if (this.o) this.g.view.scene.remove(this.o); this.o = null; this.g.audio.impact('cloth', 1.6, { x: e.x, y: e.y, z: e.z }); } }, { t: 0.42, a: BOLSILLO }]); return true;
  }
  /** Se agacha, lo agarra y se lo echa a la bolsa. */
  levanta(e: Suelto) {
    if (!cabe(e.b.id, org.get(), e.b)) { this.f.h.hands.pop('En la bolsa no cabe', false); return; } const o = this.modelo(e.b); this.coge(o); const alto = this.medio.y; this.agarra(e.x, e.y + alto, e.z, o, () => { const { n, ...h } = e.b, k = mete(e.b.id, n, h); org.set({ suelto: org.get().suelto.flatMap((q) => (q.n0 !== e.n0 ? [q] : k < n ? [{ ...q, b: { ...q.b, n: n - k } }] : [])) }); this.f.h.hands.pop(`${nombreDe(e.b)}, a la bolsa`); });
  }
  /** La mano baja hasta un punto, coge lo que haya y vuelve a la cadera. */
  agarra(x: number, y: number, z: number, o: THREE.Object3D, al: () => void) { const p = this.local(x, y, z), bajo = p[1] < 0.75 ? 2 : p[1] < 1 ? 1 : 0; this.corre(null, [{ t: 0.46, a: p, baja: bajo, al: () => { al(); this.coge(o); this.g.audio.cloth(0.8); } }, { t: 0.4, a: DELANTE }, { t: 0.32, a: BOLSILLO, al: () => this.g.audio.cloth(0.7) }]); }
  /** Lo que se queda en la calle no amanece; los pedidos vuelven a la balda. */
  amanece() { const s = org.get(), sirve = (e: Suelto) => e.en !== 'calle' && (e.b.id !== 'paquete' || s.orders.some((o) => o.id === e.b.o)), fuera = s.suelto.filter((e) => !sirve(e)); if (!fuera.length) return; org.set({ suelto: s.suelto.filter(sirve) }); for (const e of fuera) if (e.b.id === 'paquete') pide({ t: 'embolsar', o: e.b.o!, si: false }); }
}
