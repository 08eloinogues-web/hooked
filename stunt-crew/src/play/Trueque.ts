/** Cosas que pasan de una mano a otra. Todo lo que se da se ve salir del bolsillo, encontrarse a medio camino y acabar en el bolsillo de quien lo recibe. */
import * as THREE from 'three/webgpu';
import type { CrewModel } from '../player/CrewModel';
import { Actor, enMano, gesturing, posaManos } from './Cast';
import type { Flow } from './Flow';

type P3 = [number, number, number];
interface Tramo { t: number; /** adónde va tu mano y adónde la suya; sin nada, cuelgan */ yo?: () => P3; su?: () => P3; su2?: () => P3; al?: () => void; cada?: (u: number) => void }
const BOLSILLO: P3 = [0.21, 0.93, 0.02], OFRECE: P3 = [0.08, 1.14, 0.46];
const suave = (u: number) => u * u * (3 - 2 * u), mezcla = (a: P3, b: P3, u: number): P3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const _b = new THREE.Box3(), _c = new THREE.Vector3();

export class Trueque {
  private L: Tramo[] = []; private i = 0; private k = 0; private a: Actor | null = null; private o: THREE.Object3D | null = null; private medio = new THREE.Vector3(); private de: 'yo' | 'su' | '' = ''; private ve = false; private y0: P3 | null = null; private s0: P3 | null = null; private z0: P3 | null = null; private gira = 0; private t = 0; private fin: (() => void) | null = null; private movil: THREE.Object3D | null = null; private tel = false; /** ya ha cambiado de manos: lo que falte, se cumple */ private hecho = false;
  constructor(private f: Flow) {}
  get on() { return this.L.length > 0; }
  /** Mientras algo cruza de una mano a otra conviene verlo de lado; cuando lo examina, de cara. */
  get cruza() { return this.L.length > 0 && !this.L[this.i]?.su2 && !this.tel; }
  private get s() { return this.f.g.player.s; }
  private yo = (p: P3) => () => this.f.gestos.mundo(p);
  private su = (p: P3) => () => this.a!.lugar(...p);
  /** Donde se encuentran las manos: a medio camino, a la altura del pecho. */
  private cruce = (atras = 0) => (): P3 => { const s = this.s, q = this.a!.s, sen = q.sentado ?? 0, dx = q.x - Math.sin(q.yaw) * 0.36 * sen - s.x, dz = q.z - Math.cos(q.yaw) * 0.36 * sen - s.z, l = Math.hypot(dx, dz) || 1, d = Math.min(0.66, l * 0.5) + atras; return [s.x + (dx / l) * d, (s.y + q.y) / 2 + 1.12 - sen * 0.16 - (atras ? 0.025 : 0), s.z + (dz / l) * d]; };
  private empieza(a: Actor, o: THREE.Object3D | null, L: Tramo[], fin: () => void) {
    this.corta(); this.modo = 'da'; this.a = a; /* para dar algo en mano, un paso más cerca */ { const dx = a.s.x - this.s.x, dz = a.s.z - this.s.z, l = Math.hypot(dx, dz); if (l > 1.12 && (a.s.sentado ?? 0) < 0.02) a.go(this.s.x + (dx / l) * 1.06, this.s.z + (dz / l) * 1.06); } this.L = L; this.i = this.k = 0; this.hecho = false; this.fin = fin; this.y0 = this.s0 = this.z0 = null; this.gira = 0; this.o = o; this.ve = false; this.de = ''; if (o) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.updateMatrixWorld(true); _b.setFromObject(o, true).getCenter(this.medio); o.visible = false; this.f.g.view.scene.add(o); }
  }
  /** Tú a la otra persona. Si no la quiere, tu mano vuelve con ella. `mira` son los segundos que pasa examinándola. */
  da(a: Actor, o: THREE.Object3D, q: { coge: boolean; mira?: number; ofrece?: () => void; alCoger?: () => void; alMirar?: () => void; fin: () => void }) {
    const A = this.f.g.audio, saca: Tramo[] = [{ t: 0.3, yo: this.yo(BOLSILLO), al: () => { this.de = 'yo'; this.ve = true; A.cloth(0.8); } }, { t: 0.55, yo: this.yo(OFRECE), cada: () => (a.ojos = this.punto()), al: q.ofrece }, { t: 0.3, yo: this.yo([0.06, 1.15, 0.47]), cada: () => (a.ojos = this.punto()) }];
    const no: Tramo[] = [{ t: 0.95, yo: this.yo(OFRECE), al: () => { a.ojos = this.s; } }, { t: 0.5, yo: this.yo(BOLSILLO), al: () => { this.ve = false; A.cloth(0.6); } }];
    const m = q.mira ?? 0, si: Tramo[] = [{ t: 0.55, yo: this.cruce(-0.075), su: this.cruce(0.09), cada: () => (a.ojos = this.punto()), al: () => { this.de = 'su'; this.hecho = true; q.alCoger?.(); A.papel(); } }, { t: 0.16, yo: this.cruce(-0.11), su: this.cruce(0.12) },
      ...(m ? [{ t: 0.55, yo: this.yo(BOLSILLO), su: this.su([-0.07, 1.27, 0.31]), al: q.alMirar } as Tramo, { t: m * 0.55, su: this.su([-0.05, 1.33, 0.29]), su2: this.su([0.05, 1.26, 0.27]), cada: (u) => { a.ojos = this.punto(); a.baja = 0.3; this.gira = Math.sin(u * 5) * 0.9; } } as Tramo, { t: m * 0.45, su: this.su([-0.02, 1.4, 0.25]), su2: this.su([0.04, 1.29, 0.26]), cada: (u) => { a.ojos = this.punto(); a.baja = 0.16; this.gira = 0.6 + u * 1.6; } } as Tramo] : []),
      { t: 0.6, ...(m ? {} : { yo: this.yo(BOLSILLO) }), su: this.su([-0.2, 0.93, 0.05]), cada: () => { a.baja = 0; a.ojos = this.s; }, al: () => { this.ve = false; A.cloth(0.7); } }, { t: 0.12 }];
    this.empieza(a, o, [...saca, ...(q.coge ? si : no)], q.fin);
  }
  /** La otra persona a ti: billetes, casi siempre. */
  recibe(a: Actor, o: THREE.Object3D, q: { alCoger?: () => void; fin: () => void }) {
    const A = this.f.g.audio; this.empieza(a, o, [{ t: 0.4, su: this.su([-0.2, 0.93, 0.05]), cada: (u) => { const y = a.s.yaw + (this.t % 2 < 1 ? 1 : -1) * 1.1 * Math.sin(Math.PI * u); a.ojos = { x: a.s.x + Math.sin(y) * 5, z: a.s.z + Math.cos(y) * 5 }; }, al: () => { this.de = 'su'; this.ve = true; A.cloth(0.7); } }, { t: 0.62, su: this.su([-0.04, 1.14, 0.29]), su2: () => this.a!.lugar(0.02 + Math.sin(this.k * 15) * 0.022, 1.16, 0.3), cada: () => { a.ojos = this.punto(); a.baja = 0.26; }, al: () => { a.baja = 0; A.papel(); } }, { t: 0.55, yo: this.cruce(-0.09), su: this.cruce(0.075), cada: () => (a.ojos = this.punto()), al: () => { this.de = 'yo'; A.papel(); q.alCoger?.(); } }, { t: 0.18, yo: this.cruce(-0.12), su: this.cruce(0.11) }, { t: 0.45, yo: this.yo([0.1, 1.16, 0.33]), su: this.su([-0.24, 0.86, 0.08]), cada: () => (a.ojos = this.s) }, { t: 0.4, yo: this.yo(BOLSILLO), al: () => { this.ve = false; A.cloth(0.7); } }], q.fin); this.hecho = true;
  }
  /** Cada cual con su móvil: los números se guardan. */
  telefonos(a: Actor, fin: () => void) { this.empieza(a, null, [{ t: 0.25, yo: this.yo(BOLSILLO), al: () => { this.tel = true; a.gesture('pantalla', 2.3); } }, { t: 2.1, cada: () => { gesturing(this.s, 'pantalla', 1, this.t, null); a.baja = 0.25; } }, { t: 0.3, al: () => { this.tel = false; a.baja = 0; } }], fin); }
  /** Trato hecho: un apretón de manos, con su par de sacudidas. */
  aprieta(a: Actor, fin: () => void) {
    const mano = (k: number) => (): P3 => { const p = this.cruce(k)(); p[1] += -0.07 + (this.i === 1 ? Math.sin(this.k * Math.PI * 4) * 0.022 : 0); return p; };
    this.empieza(a, null, [{ t: 0.5, yo: mano(-0.075), su: mano(0.075), cada: () => (a.ojos = this.s), al: () => this.f.g.audio.cloth(0.9) }, { t: 0.72, yo: mano(-0.075), su: mano(0.075), cada: () => (a.ojos = this.s) }, { t: 0.3, yo: this.yo([0.14, 1.02, 0.28]), su: this.su([-0.2, 0.98, 0.16]) }], fin); this.hecho = true; this.modo = 'estrecha';
  }
  private modo: 'da' | 'estrecha' = 'da'; private palmas: Parameters<typeof posaManos>[1] = {};
  private punto() { const p = this.o?.position; return p ? { x: p.x, z: p.z, y: p.y } : this.s; }
  /** La cosa va en la palma de quien la lleve, con el centro entre la muñeca y los nudillos. */
  private coloca() { const o = this.o; if (!o) return; o.visible = this.ve && !!this.de; if (!o.visible) { this.tuvo = ''; return; } const A = this.a!, yo = this.de === 'yo', m: CrewModel = yo ? this.f.g.crew : A.model, s = yo ? this.s : A.s, h = m.joint.handR, d = m.joint.f31R ?? h, c = Math.cos(s.yaw), n = Math.sin(s.yaw), x = h.x * 0.25 + d.x * 0.75, y = h.y * 0.25 + d.y * 0.75 + 0.035, z = h.z * 0.25 + d.z * 0.75 + 0.02; o.rotation.set(0, s.yaw + this.gira, 0); _c.copy(this.medio).applyEuler(o.rotation); o.position.set(s.x + x * c + z * n - _c.x, s.y + y - _c.y, s.z - x * n + z * c - _c.z);
    // al cambiar de mano resbala de una palma a la otra, sin saltar
    if (this.tuvo && this.tuvo !== this.de) this.resto.copy(this.antes).sub(o.position); else if (!this.tuvo) this.resto.set(0, 0, 0); else this.resto.multiplyScalar(0.84); this.tuvo = this.de; o.position.add(this.resto); this.antes.copy(o.position); }
  private tuvo: '' | 'yo' | 'su' = ''; private resto = new THREE.Vector3(); private antes = new THREE.Vector3();
  tick(dt: number) {
    const T = this.L[this.i], a = this.a; if (!T || !a) { if (this.palmas.R || this.palmas.L) posaManos(this.f.g.crew, this.palmas, '', this.s, null, dt); return; } this.t += dt; if (!a.visible || a.golpe.activo || this.s.mode !== 'ground') { this.corta(); return this.f.cierra(); } this.k = Math.min(1, this.k + dt / T.t); const u = suave(this.k);
    // cada mano va de donde estaba a donde toca; si no toca nada, baja sola
    const y1 = T.yo?.(), s1 = T.su?.(), z1 = T.su2?.(); this.s.handR = y1 ? mezcla(this.y0 ?? this.f.gestos.mundo([0.24, 0.84, 0.06]), y1, u) : null; a.tiende = s1 ? mezcla(this.s0 ?? a.lugar(-0.25, 0.84, 0.05), s1, u) : null; a.tiendeL = z1 ? mezcla(this.z0 ?? a.lugar(0.22, 0.86, 0.06), z1, u) : null; a.palma = this.modo; T.cada?.(this.k); posaManos(this.f.g.crew, this.palmas, this.tel ? '' : this.modo, this.s, null, dt); this.coloca();
    if (this.tel) { const o = (this.movil ??= (() => { const m = this.f.g.studio.make('movil'); this.f.g.view.scene.add(m); return m; })()), r = this.f.g.crew.root; o.visible = true; enMano(o, this.f.g.crew, { x: r.position.x, y: r.position.y, z: r.position.z, yaw: r.rotation.y }); } else if (this.movil) this.movil.visible = false;
    if (this.k >= 1) { this.y0 = y1 ?? null; this.s0 = s1 ?? null; this.z0 = z1 ?? null; this.k = 0; this.i++; T.al?.(); if (this.i >= this.L.length) { const f = this.fin; this.limpia(); f?.(); } }
  }
  private limpia() { const a = this.a; this.L = []; this.fin = null; if (this.o) this.f.g.view.scene.remove(this.o); this.o = null; if (this.movil) this.movil.visible = false; this.tel = false; if (a) { a.tiende = a.tiendeL = null; a.palma = ''; a.baja = 0; a.ojos = this.s; } this.s.handR = null; this.a = null; }
  /** Se interrumpe. Si aún no había cambiado de manos, no ha pasado nada; si ya estaba dado, lo que faltaba se cumple. */
  corta() { let n = 0; while (this.L.length && n++ < 4) { const L = this.L, i = this.i, f = this.fin, h = this.hecho; this.L = []; this.fin = null; if (h) for (let k = i; k < L.length; k++) L[k].al?.(); this.limpia(); if (h) f?.(); } }
}
