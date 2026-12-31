import * as THREE from 'three/webgpu';

/** Lo que sabe hacer una cara. Los nombres son los de las formas que trae cada modelo. */
export type Rasgo = 'abre' | 'ancha' | 'redonda' | 'cierra' | 'sonrie' | 'parpadea' | 'cejas' | 'ceno';
export type Animo = '' | 'alegre' | 'serio' | 'sorpresa' | 'enfado' | 'duda' | 'dolor' | 'miedo';
type Boca = [abre: number, ancha: number, redonda: number, cierra: number];
const ANIMO: Record<Animo, Partial<Record<Rasgo, number>>> = { '': {}, alegre: { sonrie: 0.75, cejas: 0.18 }, serio: { ceno: 0.32 }, sorpresa: { cejas: 0.95, abre: 0.12 }, enfado: { ceno: 0.95 }, duda: { cejas: 0.45, ceno: 0.3 }, dolor: { ceno: 1, abre: 0.22, parpadea: 0.55 }, miedo: { cejas: 1, abre: 0.3 } };
const REPOSO: Boca = [0, 0, 0, 0];
/** La forma de los labios para cada letra: vocales abiertas o redondas, labiales cerradas y el resto apenas entreabierto. */
const LETRA: Record<string, Boca> = { a: [0.95, 0.12, 0, 0], e: [0.5, 0.5, 0, 0], i: [0.22, 0.85, 0, 0], o: [0.62, 0, 0.7, 0], u: [0.22, 0, 1, 0], m: [0, 0, 0, 1], b: [0, 0, 0, 0.9], p: [0, 0, 0, 1], v: [0.05, 0.1, 0, 0.7], f: [0.08, 0.15, 0, 0.55], l: [0.32, 0.2, 0, 0], r: [0.26, 0.15, 0.1, 0], s: [0.1, 0.45, 0, 0] };
const SUAVE: Boca = [0.17, 0.14, 0, 0];
/** De un texto a lo que hace la boca, letra a letra, repartido en lo que dura la frase. */
export function visemas(texto: string, dura: number) {
  const q = texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), L: { f: Boca; n: number }[] = [];
  for (let i = 0; i < q.length; i++) { const c = q[i]; if (c === 'h' || (c === 'u' && q[i - 1] === 'q')) continue; const v = 'aeiou'.includes(c), f = /[a-zñ]/.test(c) ? LETRA[c === 'y' ? 'i' : c] ?? SUAVE : REPOSO, n = v ? 1.25 : c === ' ' ? 0.35 : /[.!?…]/.test(c) ? 4 : /[,;:]/.test(c) ? 2.4 : f === REPOSO ? 0.2 : 0.6; const u = L.at(-1); if (u && u.f === f) u.n += n * 0.5; else L.push({ f, n }); }
  const s = L.reduce((a, l) => a + l.n, 0) || 1; let t = 0; return L.map((l) => ({ f: l.f, t: (t += (l.n / s) * dura) }));
}

/** Mueve la cara: habla, parpadea, mira y siente. Cada persona lleva la suya. */
export class Cara {
  private piezas: { m: THREE.Mesh; i: Partial<Record<Rasgo, number>>; ojos: boolean; dientes: boolean }[] = []; private v: Record<Rasgo, number> = { abre: 0, ancha: 0, redonda: 0, cierra: 0, sonrie: 0, parpadea: 0, cejas: 0, ceno: 0 };
  private voz: ReturnType<typeof visemas> = []; private vt = 0; private k = 0; private pestaneo = 1 + Math.random() * 3; private cierre = 0; private doble = false; private mx = 0; private my = 0; private sx = 0; private sy = 0; private st = 0; private t = Math.random() * 20;
  animo: Animo = ''; /** ojos cerrados del todo */ duerme = false; /** hacia dónde van los ojos, de -1 a 1 */ mira = { x: 0, y: 0 };
  constructor(scene: THREE.Object3D) { scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !m.morphTargetInfluences?.length || !m.morphTargetDictionary) return; const n = (m.material as THREE.Material).name; this.piezas.push({ m, i: m.morphTargetDictionary as Partial<Record<Rasgo, number>>, ojos: n.includes('eyes'), dientes: n.includes('teeth') }); }); }
  get tiene() { return this.piezas.length > 0; }
  get hablando() { return this.k < this.voz.length; }
  /** Para las pruebas y los retratos: cómo está cada rasgo. */
  get estado() { return { ...this.v, x: this.sx, y: this.sy }; }
  di(texto: string, dura: number) { this.voz = visemas(texto, dura); this.vt = this.k = 0; }
  calla() { this.voz = []; this.k = 0; }
  update(dt: number) {
    if (!this.piezas.length) return; this.t += dt; const v = this.v, A = ANIMO[this.animo]; let b = REPOSO;
    if (this.k < this.voz.length) { this.vt += dt; while (this.k < this.voz.length && this.voz[this.k].t < this.vt) this.k++; b = this.voz[this.k]?.f ?? REPOSO; }
    const habla = this.hablando, r = 1 - Math.exp(-dt * (habla ? 24 : 12)), s = 1 - Math.exp(-dt * 5), enf = habla ? 0.82 + 0.18 * Math.sin(this.t * 5.1) : 1;
    v.abre += (b[0] * 0.72 * enf + (A.abre ?? 0) - v.abre) * r; v.ancha += (b[1] * 0.7 - v.ancha) * r; v.redonda += (b[2] - v.redonda) * r; v.cierra += (b[3] - v.cierra) * r;
    // al hablar, la cara entera acompaña: cejas que suben con el énfasis
    const golpe = habla ? Math.max(0, Math.sin(this.t * 1.7) * Math.sin(this.t * 0.63 + 1)) * 0.45 : 0; v.sonrie += ((A.sonrie ?? 0) * (habla ? 0.65 : 1) - v.sonrie) * s; v.cejas += ((A.cejas ?? 0) + golpe - v.cejas) * s; v.ceno += ((A.ceno ?? 0) - v.ceno) * s;
    if ((this.pestaneo -= dt) <= 0) { this.cierre = 1; this.pestaneo = this.doble ? 0.22 : 1.8 + Math.random() * 3.6; this.doble = !this.doble && Math.random() < 0.18; } if (this.cierre > 0) this.cierre = Math.max(0, this.cierre - dt / 0.17); v.parpadea = this.duerme ? Math.min(1, v.parpadea + dt * 4) : Math.max(A.parpadea ?? 0, Math.sin(this.cierre * Math.PI) ** 0.7 || 0);
    // la mirada salta de punto en punto, como la de cualquiera
    if ((this.st -= dt) <= 0) { this.st = 0.5 + Math.random() * 1.9; this.mx = (Math.random() - 0.5) * 0.22; this.my = (Math.random() - 0.5) * 0.12; } const j = 1 - Math.exp(-dt * 28); this.sx += (Math.max(-1, Math.min(1, this.mira.x + this.mx)) - this.sx) * j; this.sy += (Math.max(-1, Math.min(1, this.mira.y + this.my)) - this.sy) * j;
    for (const p of this.piezas) { const w = p.m.morphTargetInfluences!; if (p.ojos) { w[p.i.ancha!] = this.sx; w[p.i.redonda!] = this.sy; continue; } if (p.dientes) { p.m.visible = v.abre + v.ancha > 0.06; if (!p.m.visible) continue; } for (const q in p.i) w[p.i[q as Rasgo]!] = v[q as Rasgo]; }
  }
}
