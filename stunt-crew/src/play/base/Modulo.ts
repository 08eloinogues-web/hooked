import { bombilla } from '../../render/bombilla';
import * as THREE from 'three/webgpu';
import type { MachineId, ProductId, Quality } from '../../org/catalog';
import { ensucia, estorbo } from '../../org/org';
import { Mugre, Zona } from './Mugre';
import type { P3 } from '../../player/PlayerController';
export type { P3 };
import type { PersonId } from '../../org/catalog';
import type { Gesture } from '../Cast';
import { dice, Dice } from '../hands/Cells';
import type { Meter, Stage } from '../Stage';
import type { Faena, Marco, Paso } from '../hands/Centro';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), UP = V(0, 1, 0), X = V(1, 0, 0);
export interface Sitio { x: number; z: number; yaw: number }
/** Lo que un puesto necesita saber del sitio en el que está. */
export interface Local {
  h: Stage; /** quien lleva las cuentas: siempre una sola persona */ manda: boolean; nivel: number; doble: number; visita: boolean; /** hay que tapar las máquinas: se acerca una inspección */ avisado: boolean; /** la máquina que se ha parado */ parada: MachineId | ''; /** ya tiene fusible nuevo */ puesto: boolean; /** rearmar la máquina parada, si es de este puesto */ rearme: (m: Modulo) => Paso | null; /** qué decir si aquí no hay nada que hacer */ consejo: () => string; ocupado: (id: string) => boolean;
  /** A cuánto está de un puesto la persona más cercana. */ cerca(s: { x: number; z: number }): number;
  produced(p: ProductId, q: Quality, n: number, at: P3): void; wear(m: MachineId, k?: number): void; heat(d: number): void; say(w: PersonId, t: string, g?: Gesture, now?: boolean): void; di(t: string, g?: Gesture, now?: boolean): void;
}
export interface Guia { text: string; spot: P3 | null; count?: string }

/** Un puesto de trabajo: un mueble, sus piezas y una fase compartida por todos los que están en la sala. */
export abstract class Modulo {
  fase = ''; seed = 1; n = 0; rng: Dice = dice(1); t = 0; private rot: THREE.Quaternion;
  constructor(public b: Local, public id: string, public s: Sitio) { this.rot = Q().setFromAxisAngle(UP, s.yaw); }
  get h() { return this.b.h; }
  get H() { return this.b.h.hands; }
  abstract build(): void;
  /** Empieza una fase. Lo oye todo el mundo, incluido quien la anuncia. */
  protected abstract entra(f: string, dato: string): void;
  tick(_dt: number) {}
  /** qué toca hacer aquí */
  guia(): Guia | null { return null; }
  /** el género ha cambiado: puede que ahora haya con qué empezar */
  surtir() {}
  /** por qué no se puede empezar */ vacio = 'falta material';
  /** el trabajo está hecho y solo queda recogerlo */ get acabada() { return false; }
  /** tapa lo que brilla, de 0 a 1 */
  tapado = 0; tapable: P3 | null = null;

  protected abre(f: string) { this.H.cells.on('m:' + this.id, (v) => { const [n, fase, seed, ...d] = String(v).split('|'); if (!fase) return; this.n = +n || 0; this.seed = +seed || 1; this.rng = dice(this.seed); this.fase = fase; this.t = 0; this.entra(fase, d.join('|')); }); if (!this.fase) this.va(f); }
  va(f: string, dato = '') { this.H.cells.set('m:' + this.id, `${this.n + 1}|${f}|${(Math.random() * 1e6) | 0}|${dato}`); }
  // --- el trabajo, centrado en la pantalla
  /** las fases que se leen arriba */ fases: string[] = [];
  /** qué toca ahora, con su encuadre. Nada, si no hay nada */
  protected paso(): Paso | null { return null; }
  /** Encuadre mirando a un punto del puesto: a qué distancia, cuánto por encima y cuánto de lado. */
  marco(x: number, y: number, z: number, d = 0.7, alto = 0.5, fov = 46, lado = 0): Marco { return { f: this.p(x, y, z), p: this.p(x + lado, y + alto, z + d), fov }; }
  pies(x = 0, z = this.lejos): [number, number] { const a = this.p(x, 0, z); return [a[0], a[2]]; }
  /** una mesa muy sucia se limpia antes de empezar lo siguiente */ protected reposo() { return true; } private limpiando = false;
  cambia?: (d: number) => void;
  /** se está trabajando aquí, con la cámara puesta */ get enMarcha() { const C = this.H.centro; return C.on && C.q === this.faena; }
  faena: Faena = { oficio: '', fases: () => (this.paso0?.id === 'limpia' ? ['Limpiar la mesa'] : this.paso0?.id === 'tapa' ? ['Cubrir la máquina'] : this.paso0?.id === 'rearma' ? ['Rearmar'] : this.fases), paso: () => (this.paso0 = this.siguiente()), nada: () => this.guia()?.text ?? this.b.consejo() };
  private paso0: Paso | null = null;
  private siguiente(): Paso | null {
    if (this.b.visita) return null; const T = this.tapable, M = this.tablero; if (this.b.avisado) return T && !this.H.cells.num('tap:' + this.id) ? { id: 'tapa', texto: 'Tira de la lona hacia ti', i: 0, usa: /^tap\./, marco: this.marco(T[0], 1.1, T[2], 1.25, 0.5, 50), pies: this.pies(T[0], 1.05) } : null;
    const R = this.b.rearme(this); if (R) return R; if (M && this.reposo() && (this.limpiando ? M.v > 0.05 : M.v > 0.4)) { this.limpiando = true; const a = M.zona, c = M.punto_(a.x, a.y, a.z), e = M.punto_(a.x, a.y + 0.62 + a.w * 0.14, a.z + 0.5 + a.w * 0.17), s = M.punto_(a.x, 0, a.z + 0.72); return { id: 'limpia', texto: 'Frota la mesa hasta que no quede mancha', i: 0, tool: 'bayeta', usa: /^mg\./, count: Math.round((1 - M.v) * 100) + '%', marco: { f: c, p: e, fov: 50 }, pies: [s[0], s[2]] }; } this.limpiando = false; return this.paso();
  }
  // --- la mesa se ensucia
  /** Luz de faena: la justa para verse las manos. La nave ya tiene luz de día. */
  protected flexo(x: number, y: number, z: number, fuerza: number, color = '#ffdfb8') { if (this.b.doble > 1) return; const l = bombilla(color, fuerza, 3.2, 1.5); l.position.copy(this.v(V(), x, y, z)); l.castShadow = false; this.h.fx.group.add(l); this.h.movers.push(l); }
  tablero: Mugre | null = null; /** cómo se llama el trabajo que se hace aquí, y hacia dónde se mira al empezar */ oficio = 'Trabajar con las manos'; encara: P3 = [0, 0.95, 0]; /** a qué distancia del mueble se trabaja */ lejos = 0.82; protected superficie(a: Zona) { this.tablero = new Mugre(this, this.id, a); }
  /** Trabajar deja rastro. Solo lo apunta quien lleva las cuentas. */
  ensucia(k: number) { if (this.b.manda) ensucia(this.id, k); }
  /** De 0 a 1 a calidad, contando el estado de la mesa. */
  nota(q: number): Quality { return nota(q - estorbo(this.id)); }
  // --- del mueble a la sala
  v(o: THREE.Vector3, x: number, y: number, z: number) { return o.set(x, y, z).applyQuaternion(this.rot).add(_o.set(this.s.x, 0, this.s.z)); }
  p(x: number, y: number, z: number): P3 { const o = this.v(V(), x, y, z); return [o.x, o.y, o.z]; }
  d(o: THREE.Vector3, x: number, y: number, z: number) { return o.set(x, y, z).applyQuaternion(this.rot); }
  q(o: THREE.Quaternion, yaw = 0) { return o.setFromAxisAngle(UP, this.s.yaw + yaw); }
  fix(k: string | string[], x: number, y: number, z: number, yaw = 0) { const [a, b, c] = this.p(x, y, z); return this.h.fixture(k, a, b, c, this.s.yaw + yaw); }
  solid(x: number, y: number, z: number, hx: number, hy: number, hz: number) { const [a, b, c] = this.p(x, y, z); return this.h.solid(a, b, c, hx, hy, hz, this.s.yaw); }
  thing(net: string, kind: string, x: number, y: number, z: number, yaw = 0) { const [a, b, c] = this.p(x, y, z); return this.H.names.get(net) ?? this.H.thing(net, kind, a, b, c, this.s.yaw + yaw); }
  quita(net: string) { const o = this.H.names.get(net); if (o) this.H.forget(o); }
  /** Un botón: se aprieta una vez y se nota. */
  boton(id: string, label: string | (() => string), prompt: string, at: (o: THREE.Vector3) => THREE.Vector3, on: () => boolean, f: () => void, r = 0.07, k = 7) { let armed = true; const o = this.H.point({ id: this.id + '.' + id, label, prompt, tool: null, mode: 'hold', at, dir: (q) => this.d(q, 0, 0, -1), r, on, work: (_h, _t, dt) => { if (!armed) return 0; const v = o.v + dt * k; if (v >= 1) { armed = false; f(); return 0; } return v; }, rest: () => { o.v = 0; armed = true; } }); return o; }
}
const _o = V();
let glow: THREE.Texture | null = null;
/** Un halo de luz sin gastar una luz. */
export function halo(color: THREE.ColorRepresentation, size: number) {
  if (!glow) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(0.1, 'rgba(255,255,255,.45)'); r.addColorStop(0.26, 'rgba(255,255,255,.13)'); r.addColorStop(0.55, 'rgba(255,255,255,.03)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); glow = new THREE.CanvasTexture(c); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(size); s.renderOrder = 6; return s;
}
/** La raya que va y viene y su zona verde. Se clava con un clic. */
export class Raya {
  t = 0; centro = 0.5; constructor(public label: string, public vel = 0.75, public ancho = 0.2) {}
  tick(dt: number) { this.t += dt * this.vel; }
  get v() { const u = this.t % 1; return u < 0.5 ? u * 2 : 2 - u * 2; }
  /** 1 en lo verde, y se va perdiendo al alejarse */ get q() { return Math.max(0, 1 - Math.max(0, Math.abs(this.v - this.centro) - this.ancho / 2) / 0.28); }
  get medida(): Meter { return { label: this.label, v: this.v, lo: Math.max(0, this.centro - this.ancho / 2), hi: Math.min(1, this.centro + this.ancho / 2), raya: true }; }
  /** otra vez, en otro sitio */ mueve(r: number) { this.centro = 0.28 + r * 0.56; }
}
export const nota = (q: number): Quality => (q >= 0.84 ? 2 : q >= 0.55 ? 1 : 0);
