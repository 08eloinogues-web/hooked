/** Las puertas de las tiendas, los pisos y los almacenes: dos hojas de verdad en cada hueco, que se abren con la mano, de un empujón o cuando pasa un vecino. */
import * as THREE from 'three/webgpu';
import type { Game } from '../../game/Game';
import type { Interiores } from '../../world/Interiores';
import { Obra } from '../salas/Obra';
import { Puerta } from '../salas/Puerta';
import type { Cosa } from './Calle';

/** Dónde está el hueco a lo ancho de la fachada, dónde acaba y cómo son las hojas. Los portones de garaje y de varadero no llevan. */
interface Hueco { a: number; b: number; alto: number; c: number; ciega?: boolean; nombre: string }
const T = (u: number, c: number, nombre: string, ciega = false): Hueco => ({ a: u - 0.8, b: u + 0.8, alto: 2.63, c, nombre, ciega });
const HUECOS: Record<string, Hueco> = {
  bar: T(7.3, 0x3a2418, 'La Gamba'), lavanderia: T(6.38, 0x2c4a54, 'Lavandería'), ultra: T(7.45, 0x23402e, 'Ultramarinos'), ferreteria: T(7.14, 0x17243a, 'Ferretería'), tiro: T(6.38, 0x26292c, 'Galería de tiro', true), cultivo: T(9.58, 0x1f3a2c, 'Raíz y Metal'),
  ropa: T(9.27, 0x1b1e24, 'Vesta'), empeno: T(8.28, 0x1f3f2e, 'Empeños'), oculta: T(7.3, 0x3a2618, 'Relojería Tic'), piso: T(7.14, 0x3b2a1e, 'Bajo de la Ronda', true), cafe: T(7.45, 0x17243a, 'Café Central'), oficina: T(7.45, 0x2a2e33, 'Gestoría'),
  concesionario: { a: 15.6, b: 17.8, alto: 2.7, c: 0x1d2024, nombre: 'Autos Bruno' }, delta: { a: 4.2, b: 5.9, alto: 2.6, c: 0x3a4248, nombre: 'Frío Industrial Delta', ciega: true }, villa: { a: 6.4, b: 8, alto: 2.6, c: 0x46301f, nombre: 'la villa', ciega: true },
  laboratorio: { a: 1, b: 3, alto: 2.6, c: 0x59626a, nombre: 'Laboratorio' }, olmeda: { a: 5.1, b: 6.9, alto: 2.5, c: 0x2f4a38, nombre: 'Viveros Olmeda' }, invernadero: { a: 5.6, b: 7.6, alto: 2.6, c: 0x2f4a38, nombre: 'Invernadero' },
};
/** Se hacen una vez: volver a la calle las cuelga otra vez, no las fabrica. */
const HECHAS = new Map<string, { g: THREE.Group; hojas: THREE.Group[] }>();
const HOJA = 2.16, LATON = 0xb08f52, JUNTA = 0.006;

interface Puesta { id: string; P: Puerta; g: THREE.Group; c: number; s: number; x: number; z: number; L: { x: number; z: number; yaw: number }; yo: { x: number; z: number } }
export class Entradas {
  puertas: Puesta[] = []; private grupo = new THREE.Group();
  constructor(private g: Game, private D: Interiores, private gente: () => Iterable<{ visible: boolean; s: { x: number; z: number; vx: number; vz: number } }>) {}
  /** Una hoja, con la bisagra en el origen y el vuelo hacia el centro del hueco. */
  private hoja(h: Hueco, s: number): THREE.Group {
    const A = (h.b - h.a) / 2 - JUNTA, c = -s * A / 2, q = new Obra({ x: 0, z: 0, yaw: 0, w: 1, d: 1, h: HOJA, y: 0 }), m = h.c;
    const marco = 0.095; for (const e of [-1, 1]) q.caja(m, [c + e * (A / 2 - marco / 2), HOJA / 2, 0], [marco, HOJA, 0.048], [0, 0, 0], 0.45, 0.1); q.caja(m, [c, HOJA - 0.055, 0], [A - marco * 2, 0.11, 0.046], [0, 0, 0], 0.45, 0.1);
    if (h.ciega) { /* de cuarterones: dos entrepaños hundidos y su moldura */ q.caja(m, [c, HOJA / 2, 0], [A - marco * 2, HOJA - 0.2, 0.022], [0, 0, 0], 0.4, 0.08); for (const y of [0.1, 0.98]) q.caja(m, [c, y, 0], [A - marco * 2, y < 0.5 ? 0.2 : 0.14, 0.046], [0, 0, 0], 0.45, 0.1); for (const [y, a] of [[0.55, 0.56], [1.55, 0.8]]) q.caja(m, [c, y, 0], [A - marco * 2 - 0.13, a, 0.036], [0, 0, 0], 0.5, 0.1); }
    else { /* acristalada, con zócalo para los pies */ q.caja(m, [c, 0.17, 0], [A - marco * 2, 0.34, 0.046], [0, 0, 0], 0.45, 0.1); q.caja(LATON, [c, 0.12, 0], [A - marco * 2 - 0.02, 0.16, 0.05], [0, 0, 0], 0.55, 0.9); q.vidrio([c, (0.34 + HOJA - 0.11) / 2, 0], [A - marco * 2, HOJA - 0.45, 0.01]); }
    const x = c - s * (A / 2 - marco / 2); for (const z of [-1, 1]) { if (h.ciega) { q.tubo(LATON, [x + s * 0.045, 1.03, z * 0.055], 0.0095, 0.11, [0, 0, Math.PI / 2], 0.0095, 12, 0.75, 0.95); q.tubo(LATON, [x, 1.03, z * 0.038], 0.011, 0.045, [Math.PI / 2, 0, 0], 0.011, 12, 0.75, 0.95); q.caja(LATON, [x, 1.0, z * 0.026], [0.038, 0.2, 0.006], [0, 0, 0], 0.7, 0.95); } else { q.tubo(LATON, [x, 1.1, z * 0.068], 0.0125, 0.42, [0, 0, 0], 0.0125, 14, 0.75, 0.95); for (const y of [0.93, 1.27]) q.tubo(LATON, [x, y, z * 0.045], 0.008, 0.05, [Math.PI / 2, 0, 0], 0.008, 10, 0.75, 0.95); } }
    if (s < 0) /* el tapajuntas: entre las dos hojas no pasa la luz */ q.caja(m, [A + JUNTA / 2, HOJA / 2, -0.03], [0.035, HOJA - 0.02, 0.014], [0, 0, 0], 0.45, 0.1);
    for (const y of [0.25, 1.1, 1.93]) q.tubo(LATON, [0, y, 0.02], 0.011, 0.1, [0, 0, 0], 0.011, 10, 0.6, 0.9); return q.cierra(null as never);
  }
  /** El marco clavado a la pared y el montante de cristal que llena lo que queda hasta el dintel. */
  private cerco(h: Hueco): THREE.Group {
    const w = h.b - h.a, q = new Obra({ x: 0, z: 0, yaw: 0, w: 1, d: 1, h: h.alto, y: 0 }), y0 = HOJA + 0.02, m = h.c; for (const e of [-1, 1]) q.caja(m, [e * (w / 2 + 0.012), h.alto / 2, 0], [0.05, h.alto, 0.11], [0, 0, 0], 0.45, 0.1);
    q.caja(m, [0, y0 + 0.03, 0], [w, 0.055, 0.1], [0, 0, 0], 0.45, 0.1); q.caja(m, [0, h.alto - 0.025, 0], [w, 0.05, 0.1], [0, 0, 0], 0.45, 0.1); q.vidrio([0, (y0 + 0.055 + h.alto - 0.05) / 2, 0], [w, h.alto - y0 - 0.1, 0.01]); q.caja(m, [0, (y0 + h.alto) / 2, 0], [0.04, h.alto - y0 - 0.06, 0.05], [0, 0, 0], 0.45, 0.1); q.caja(0x6a675f, [0, 0.005, 0], [w, 0.012, 0.16], [0, 0, 0], 0.35, 0.6); return q.cierra(null as never);
  }
  async monta(cosas: Cosa[], alcanza: () => void, aire: () => Promise<void> | null = () => null) {
    for (const [id, h] of Object.entries(HUECOS)) {
      const S = this.D.salas[id]; if (!S) continue; const L = S.L, u = (h.a + h.b) / 2, y = (L.y ?? 0) + 0.014; let O = HECHAS.get(id); if (!O) { await aire(); const g = new THREE.Group(); g.position.set(L.x, y, L.z); g.rotation.y = L.yaw; const hojas = [-1, 1].map((s) => { const q = this.hoja(h, s); q.position.set(u + s * ((h.b - h.a) / 2 - JUNTA / 2), 0.012, -0.09); return q; }), c = this.cerco(h); c.position.set(u, 0, -0.09); g.add(c, ...hojas); HECHAS.set(id, (O = { g, hojas })); } const { g, hojas } = O; this.grupo.add(g); g.updateMatrixWorld(true);
      const P = new Puerta(this.g, u, -0.09, h.b - h.a, HOJA, hojas, 0.012, { x: L.x, y: y, z: L.z, yaw: L.yaw }), co = Math.cos(L.yaw), si = Math.sin(L.yaw), q: Puesta = { id, P, g, c: co, s: si, x: L.x + u * co - 0.09 * si, z: L.z - u * si - 0.09 * co, L, yo: { x: 0, z: 9 } }; this.puertas.push(q);
      const d = { x: 0, z: 0 }; cosas.push({ at: () => { if (P.quiere) return null; const l = this.trae(q, this.g.player.s, q.yo), k = l.z > P.z ? 0.45 : -0.45; d.x = q.x + k * si; d.z = q.z + k * co; return d; }, r: 1.55, label: () => `Abrir la puerta · ${q.yo.z > P.z ? h.nombre : 'Calle'}`, f: () => { alcanza(); P.abre(this.trae(q, this.g.player.s, q.yo)); } });
    }
    this.g.view.scene.add(this.grupo);
  }
  private trae(q: Puesta, w: { x: number; z: number }, a: { x: number; z: number }) { const x = w.x - q.L.x, z = w.z - q.L.z; a.x = x * q.c - z * q.s; a.z = x * q.s + z * q.c; return a; }
  tick(dt: number) {
    const s = this.g.player.s, an = this.g.player.ansia;
    for (const q of this.puertas) {
      const d = Math.hypot(q.x - s.x, q.z - s.z); q.g.visible = d < 46; if (d > 32 && q.P.cerrada) continue;
      const yo = this.trae(q, s, q.yo), P = q.P, L: { x: number; z: number; va: boolean }[] = [];
      for (const a of this.gente()) { if (!a.visible || Math.abs(a.s.x - q.x) > 2.5 || Math.abs(a.s.z - q.z) > 2.5) continue; const l = this.trae(q, a.s, { x: 0, z: 0 }), vx = a.s.vx * q.c - a.s.vz * q.s, vz = a.s.vx * q.s + a.s.vz * q.c, dz = P.z - l.z; L.push({ ...l, va: Math.abs(dz) < 0.25 || (vz * dz > 0 && Math.abs(vz) > 0.25 && Math.abs(vz) > Math.abs(vx) * 0.55) }); }
      /* quien juega también la abre empujando: andar contra ella un instante basta */
      if (s.mode === 'ground' && P.empuja(dt, yo, an.x * q.s + an.z * q.c)) P.abre(yo);
      P.paso(dt, L, yo);
    }
  }
  quita() { for (const q of this.puertas) q.P.quita(); this.puertas = []; this.grupo.removeFromParent(); }
}
