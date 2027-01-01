import * as THREE from 'three/webgpu';
import { Especie, PRODUCTS, Quality, QUALITY } from '../../org/catalog';
import { enMesa, estorbo, mach, org, porSeleccionar, tomaLote, working } from '../../org/org';
import { KINDS } from '../../physics/Props';
import type { Paso } from '../hands/Centro';
import type { Point, Socket } from '../hands/Hands';
import { clamp } from '../Stage';
import { Guia, halo, Modulo, Q, V, P3 } from './Modulo';

const TOP = 0.86, LUPA = [0, TOP + 0.03, 0.02] as const, BANDEJA = [-0.74, 0.74, 1.2] as const;
/** Bandejas: la corriente a la izquierda del todo no: van seguidas, de peor a mejor, al otro lado de la mesa de luz. */
const DESTINO = [0.46, 0.78, 1.1], OJO = [['Abierta', 'color apagado'], ['Compacta', 'buen color'], ['Muy compacta', 'color vivo, resina']];
/** Una hoja seca pegada a una flor: hacia dónde queda y cuánto se ha tirado ya de ella. */
interface Pega { d: THREE.Vector3; g: THREE.Object3D; p: Point; tira: number; fuera: boolean }
const CARAS = Array.from({ length: 10 }, (_, i) => { const a = i * 2.399, y = 1 - (i + 0.5) / 5, r = Math.sqrt(1 - y * y); return V(Math.cos(a) * r, y, Math.sin(a) * r); });
/** Mesa de selección: cada flor se gira a contraluz hasta verla entera, se le quitan las hojas secas y se manda a su bandeja. */
export class Seleccion extends Modulo {
  oficio = 'Seleccionar la cosecha'; encara: P3 = [0, 0.92, 0]; lejos = 0.78;
  p_: Especie | '' = ''; piezas: number[] = []; private lupa!: Socket; private hechas: THREE.Object3D[] = []; private vistos = new Set<string>(); private mira = 0; private cerrando = false; private espera = 0; private maquina = 0; /** cómo está girada la que se mira, y qué caras se le han visto */ private giro = Q(); private caras = new Set<number>(); private cual = ''; pegas: Pega[] = []; girar!: Point; private sucias: boolean[] = []; private luz!: THREE.Sprite; private caja!: THREE.Object3D; /** del centro del cuerpo al centro de lo que se ve */ private medio = V(); private leida = '';
  fases = ['Coger', 'Mirar', 'Limpiar', 'Bandeja'];
  protected reposo() { return this.fase === 'vacia'; }
  protected paso(): Paso | null {
    if (this.fase === 'vacia' || this.cerrando) return null; const c = `${this.piezas.length - this.faltan()} / ${this.piezas.length}`, m = this.lupa.by, n = this.n, cerca = this.marco(LUPA[0], TOP + 0.1, LUPA[2], 0.44, 0.24, 40), b = { count: c, pies: this.pies(0) };
    if (this.H.held && !this.lupa.by && this.caraVista === this.H.held.net) return { ...b, id: 'bandeja', i: 3, texto: 'Suéltala en su bandeja', usa: /^s\.b/, marco: this.marco(0.62, TOP + 0.05, 0.03, 0.72, 0.56, 48), pies: this.pies(0.45) };
    if (!m) return this.faltan() ? { ...b, id: 'coge', i: 0, texto: 'Lleva una flor a la luz', usa: new RegExp(`^s\\.(${n}\\.|l$)`), marco: this.marco(-0.42, TOP + 0.05, 0.02, 0.72, 0.56, 48), pies: this.pies(-0.35) } : null;
    if (this.mira < 1) return { ...b, id: 'mira', i: 1, texto: 'Arrastra para girarla y verla entera', usa: /^s\.g$/, marco: cerca, medida: { label: 'Vista', v: this.mira } };
    if (this.pegas.some((P) => !P.fuera)) return { ...b, id: 'pela', i: 2, texto: 'Tira despacio de las hojas secas', usa: /^s\.(h|g)/, marco: cerca };
    const v = this.vale(this.i_(m)); return { ...b, id: 'elige', i: 3, texto: `${OJO[v][0]}, ${OJO[v][1]}: ¿a qué bandeja va?`, usa: new RegExp(`^s\\.(${n}\\.${this.i_(m)}$|b)`), marco: this.marco(0.55, TOP + 0.06, 0.02, 0.76, 0.56, 50), pies: this.pies(0.4) };
  }
  /** la que se ha mirado ya y va camino de su bandeja */ private caraVista = '';
  build() {
    const h = this.h, H = this.H; const mesa = this.fix('seleccion', 0, 0, 0); mesa.userData.luce = 1; this.caja = mesa; this.flexo(0.16, TOP + 0.5, 0.42, 1.1, '#fff1dc'); this.solid(0.08, 0.42, 0, 1.24, 0.43, 0.33); this.solid(0.08, 1.02, -0.3, 1.24, 0.14, 0.03); void BANDEJA; this.tapable = [0.05, 1.32, 0.02];
    if (mach('clasificadora')) { this.fix('clasificadora', -0.36, TOP, -0.12); this.fix('piloto', -0.2, TOP + 0.2, 0.06); }
    this.luz = halo('#e9efff', 0.55); this.luz.position.copy(this.v(V(), LUPA[0], TOP + 0.03, LUPA[2])); (this.luz.material as THREE.SpriteMaterial).opacity = 0.25; h.fx.group.add(this.luz);
    const flores = (['rescoldo', 'escarcha', 'duermevela'] as Especie[]).flatMap((p) => PRODUCTS[p].units);
    this.lupa = H.socket({ id: 's.l', label: 'Mirarla sobre la luz', takes: flores, ghost: false, at: (o) => this.v(o, LUPA[0], TOP + 0.012 + KINDS[this.lupa?.by?.kind ?? 'rescoldo1'].half[1], LUPA[2]).add(this.sube).sub(V().copy(this.medio).applyQuaternion(this.giro)), quat: (q) => this.q(q).premultiply(this.giro), r: 0.17, on: () => this.fase === 'lote', seated: () => { this.mira = 0; h.audio.clunk(0.25); }, freed: (o) => { this.caraVista = this.mira >= 1 ? o.net ?? '' : ''; this.suelta(); } });
    this.girar = H.point({ id: 's.g', label: () => (this.mira >= 1 ? 'Ya la has visto entera' : 'Flor a contraluz'), prompt: 'Gírala y mírala por todas partes', tool: null, mode: 'trazo', mudo: true, cerca: 1, r: 0.05, at: (o) => (this.lupa.by ? o.copy(this.medio).applyQuaternion(this.lupa.by.quat).add(this.lupa.by.pos) : this.v(o, 0, -9, 0)), dir: (o) => o.set(0, -1, 0), on: () => this.fase === 'lote' && !!this.lupa.by && (this.mira < 1 || H.busy?.o === this.girar || this.pegas.some((P) => !P.fuera)), manos: (d, i) => { const o = this.lupa.by; if (!o) return false; const w = KINDS[o.kind].half[0] + 0.03; this.v(d, w, o.pos.y - 0.03, 0.05); this.v(i, -w, o.pos.y - 0.02, 0.05); return true; }, work: (k) => { const y = h.cam.yaw; this.giro.premultiply(Q().setFromAxisAngle(V(0, 1, 0), k.dx * 0.011)).premultiply(Q().setFromAxisAngle(V(Math.cos(y), 0, -Math.sin(y)), k.dy * 0.011)).normalize(); if (Math.abs(k.dx) + Math.abs(k.dy) > 6 && Math.random() < 0.05) h.audio.cloth(0.3); return this.mira; } });
    for (let j = 0; j < 3; j++) { const g = h.studio.make('hojaseca'); g.visible = false; g.scale.setScalar(0.62); h.fx.group.add(g); h.movers.push(g); const P: Pega = { d: V(0, 0, 1), g, tira: 0, fuera: true, p: null! }; P.p = H.point({ id: 's.h' + j, label: 'Hoja seca', prompt: 'Tira de ella sin llevarte la flor', tool: null, mode: 'trazo', mudo: true, cerca: 1, r: 0.03, at: (o) => o.copy(g.position), dir: (o) => o.set(0, -1, 0), on: () => !P.fuera && !!this.lupa.by && this.deCara(P.d) > 0.15, work: (k, _t, dt) => { const l = Math.hypot(k.dx, k.dy); if (l > 42) { P.tira = 0; h.audio.crujido(0.7); this.H.pop('Con cuidado: se rompe', false); H.deja(); return 0; } P.tira = Math.min(1, P.tira + l / 170 - dt * 0.12); if (P.tira < 0) P.tira = 0; if (P.tira >= 1) { P.fuera = true; h.audio.crujido(0.4); H.deja(); this.pelada(); return 0; } return P.tira; }, rest: () => { P.tira = 0; } }); this.pegas.push(P); }
    for (let i = 0; i < 3; i++) H.socket({ id: 's.b' + i, label: `Bandeja ${QUALITY[i].name}`, takes: flores, ghost: false, at: (o) => this.v(o, DESTINO[i], TOP + 0.09, 0.05), quat: (q) => this.q(q), r: 0.17, on: () => this.fase === 'lote', seated: (o, remote) => { const net = o.net!, k = +net.split('.')[2]; H.forget(o); if (!remote) this.guarda(k, i); } });
    this.superficie({ x: 0.08, z: -0.03, w: 2.36, d: 0.58, y: 0.8692, trapo: [1.2, 0.27], tono: '#5b4a2c' }); this.abre('vacia');
  }
  private get sube() { return V(0, this.H.busy?.t === 'point' && (this.H.busy.o === this.girar || this.H.busy.o.id.startsWith('s.h')) ? 0.075 : 0, 0); }
  /** Cuánto mira hacia los ojos una cara de la flor. */
  private deCara(d: THREE.Vector3) { const o = this.lupa.by; if (!o) return 0; return V().copy(d).applyQuaternion(o.quat).dot(V().copy(this.H.eye).sub(o.pos).normalize()); }
  /** La calidad de una pieza, contando lo que se ha limpiado. */
  vale(i: number) { return Math.min(2, this.piezas[i] + (this.H.cells.num(`s:q:${this.n}.${i}`) ? 1 : 0)); }
  private i_(o: { net?: string } | null) { return o?.net?.startsWith('s.') ? +o.net.split('.')[2] : -1; }
  private suelta() { for (const P of this.pegas) { P.fuera = true; P.g.visible = false; } this.cual = ''; this.giro.identity(); this.medio.set(0, 0, 0); }
  /** Al dejarla sobre la luz se ve por dónde tiene hojas secas. */
  private examina(net: string) { this.cual = net; this.caras.clear(); this.mira = 0; this.giro.identity(); { const o = this.lupa.by!, c = new THREE.Box3().setFromObject(this.h.studio.make(o.kind)).getCenter(V()); this.medio.copy(c); } if (this.caraVista === net) { this.mira = 1; this.giro.identity(); return; } const i = +net.split('.')[2], r = this.seed + i * 37; this.giro.identity(); if (this.sucias[i] && !this.H.cells.num(`s:q:${this.n}.${i}`)) this.pegas.forEach((P, j) => { P.fuera = j >= 1 + (r % 3); P.tira = 0; const a = r * 1.3 + j * 2.3, y = -0.35 + ((r * 7 + j * 5) % 10) / 14; P.d.set(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)); }); }
  private pelada() { if (this.pegas.some((P) => !P.fuera)) return; const i = this.i_(this.lupa.by); if (i < 0) return; this.H.cells.set(`s:q:${this.n}.${i}`, 1); this.H.pop('Limpia: sube de calidad'); this.h.audio.bell(760, 0.35); }
  protected entra(f: string, dato: string) {
    const H = this.H; if (f === 'vacia') { for (const [k] of [...H.names]) if (k.startsWith('s.')) this.quita(k); H.cells.set('s:s.l', ''); for (const o of this.hechas) this.h.fx.group.remove(o); this.hechas = []; this.vistos.clear(); this.piezas = []; this.p_ = ''; this.espera = 0.6; if (this.b.manda) enMesa(false); return; }
    const [p, q] = dato.split('|'); this.p_ = p as Especie; this.piezas = [...q].map(Number); this.sucias = this.piezas.map((v) => this.rng() < 0.4 && v < 2); this.maquina = 1.2; if (this.b.manda) enMesa(true);
    this.piezas.forEach((v, i) => { if (!H.cells.get(this.cel(i))) this.thing(`s.${this.n}.${i}`, PRODUCTS[this.p_ as Especie].units[v], -1.0 + (i % 4) * 0.135, TOP + 0.09, -0.01 + Math.floor(i / 4) * 0.14, i * 1.9); });
  }
  private cel = (i: number) => `s:h:${this.n}.${i}`;
  /** Una flor queda en una bandeja. Se apunta una vez y la oyen todos. */
  private guarda(i: number, b: number) { const id = this.cel(i); if (this.H.cells.get(id)) return; this.H.cells.set(id, `b${b}`); const ok = b === this.vale(i); this.h.audio.cloth(0.6); this.H.pop(ok ? QUALITY[b].name : b > this.vale(i) ? 'No llega a esa calidad' : 'Valía más que eso', ok); }
  private faltan() { return this.piezas.filter((_q, i) => !this.H.cells.get(this.cel(i))).length; }
  private coloca() { this.piezas.forEach((v, i) => { const id = this.cel(i), c = this.H.cells.str(id); if (!c || this.vistos.has(id)) return; this.vistos.add(id); this.quita(`s.${this.n}.${i}`); void v; const b = +c[1], k = this.hechas.length, a = k * 2.4, o = this.fix(PRODUCTS[this.p_ as Especie].units[this.vale(i)], DESTINO[b] + Math.cos(a) * 0.055, TOP + 0.045 + (k % 3) * 0.012, 0.05 + Math.sin(a) * 0.075, a); o.rotation.x = 1.35; this.hechas.push(o); }); }
  tick(dt: number) {
    this.t += dt; const m = this.lupa.by; if (this.fase === 'vacia') { if (this.b.manda && (this.espera -= dt) <= 0) { this.espera = 0.8; const l = org.get().lotes[0]; if (l && !this.b.visita && (this.b.cerca(this.s) < 4 || working('clasificadora'))) this.va('lote', `${l.p}|${l.q.join('')}`); } return; }
    this.coloca(); { const L = this.caja.userData; L.luce += ((m ? 0.2 : 1) - L.luce) * Math.min(1, dt * 5); (this.luz.material as THREE.SpriteMaterial).opacity = 0.05 + 0.17 * L.luce; }
    if (m?.net) {
      if (this.cual !== m.net) this.examina(m.net); const i = this.i_(m), h2 = KINDS[m.kind].half; for (let k = 0; k < CARAS.length; k++) if (!this.caras.has(k) && this.deCara(CARAS[k]) > 0.62) { this.caras.add(k); this.mira = clamp((this.caras.size - 2) / (CARAS.length - 5)); }
      /* ya vista, la flor se vuelve sola hacia la siguiente hoja seca */ if (this.enMarcha && this.mira >= 1 && !this.H.busy) { const P = this.pegas.filter((q) => !q.fuera).sort((a, b) => this.deCara(b.d) - this.deCara(a.d))[0]; if (P && this.deCara(P.d) < 0.88) { const a = V().copy(P.d).applyQuaternion(m.quat), b = V().copy(this.H.eye).sub(m.pos).normalize(); this.giro.premultiply(Q().slerp(Q().setFromUnitVectors(a, b), Math.min(1, dt * 3.2))).normalize(); } }
      for (const P of this.pegas) { P.g.visible = !P.fuera; if (P.fuera) continue; const n = V().copy(P.d).applyQuaternion(m.quat), pos = V(P.d.x * h2[0] * 0.8, P.d.y * h2[1] * 0.62, P.d.z * h2[2] * 0.8).add(this.medio).applyQuaternion(m.quat).add(m.pos).addScaledVector(n, P.tira * 0.02); P.g.position.copy(pos); P.g.quaternion.setFromUnitVectors(V(0, 1, 0), n); P.g.rotateZ(Math.sin(this.t * 40) * 0.12 * P.tira); }
      if (this.mira >= 1 && this.leida !== m.net + this.vale(i)) { this.leida = m.net + this.vale(i); const v = this.vale(i); this.h.audio.bell(520 + v * 160, 0.3); this.H.pop(this.pegas.some((P) => !P.fuera) ? `Tiene hojas secas. ${OJO[v][0]}, ${OJO[v][1]}` : `${OJO[v][0]}, ${OJO[v][1]}`); }
    } else { if (this.cual) this.suelta(); this.leida = ''; }
    if (!this.b.manda) return; if (working('clasificadora') && !this.b.visita && (this.maquina -= dt) <= 0) { this.maquina = [9, 1.7, 1.3, 0.9][mach('clasificadora')]; const i = this.piezas.findIndex((_q, k) => !this.H.cells.get(this.cel(k)) && this.H.held?.net !== `s.${this.n}.${k}` && m?.net !== `s.${this.n}.${k}`); if (i >= 0) { const mal = Math.random() < [0, 0.16, 0.06, 0][mach('clasificadora')]; this.guarda(i, mal ? Math.max(0, this.piezas[i] - 1) : this.vale(i)); if (i === 0) this.b.wear('clasificadora', 0.7); } }
    if (!this.faltan() && !this.cerrando) { this.cerrando = true; const p = this.p_ as Especie, n = [0, 0, 0]; this.piezas.forEach((v, i) => { const b = +this.H.cells.str(this.cel(i))[1]; v = this.vale(i); n[b <= v ? b : Math.max(0, v - 1)]++; }); this.h.after(0.9, () => { tomaLote(); this.ensucia(0.05 + this.piezas.length * 0.015); let d = 0; if (estorbo('v') > 0.05 && n[2]) { n[2]--; n[1]++; this.H.pop('Se ha pegado polvo de la mesa a una', false); } ([2, 1, 0] as Quality[]).forEach((q) => { if (n[q]) { this.h.after(d, () => this.b.produced(p, q, n[q], this.p(0.78, 1.15, 0.05))); d += 0.55; } }); this.h.after(d, () => { this.cerrando = false; this.va('vacia'); }); }); }
  }
  override get acabada() { return this.fase === 'lote' && !this.faltan(); }
  guia(): Guia | null {
    if (this.fase === 'vacia') return porSeleccionar() ? { text: 'Hay cosecha sin seleccionar', spot: this.p(0, 1.3, 0.1), count: String(porSeleccionar()) } : null; const c = `${this.piezas.length - this.faltan()} / ${this.piezas.length}`, o = this.H.held; if (this.lupa.by && this.mira < 1) return { text: 'Gírala a contraluz para verla entera', spot: this.p(LUPA[0], 1.15, 0.02), count: c }; if (this.lupa.by && this.pegas.some((P) => !P.fuera)) return { text: 'Quítale las hojas secas, o déjala como está', spot: this.p(LUPA[0], 1.15, 0.02), count: c }; if (this.lupa.by) return { text: 'Decide su bandeja: Corriente, Selecta o Reserva', spot: this.p(0.78, 1.25, 0.05), count: c }; return o?.net?.startsWith('s.') ? { text: 'Ponla sobre la mesa de luz', spot: this.p(LUPA[0], 1.15, 0.02), count: c } : { text: 'Coge una flor de la cosecha', spot: this.p(-0.8, 1.15, 0), count: c };
  }
}
