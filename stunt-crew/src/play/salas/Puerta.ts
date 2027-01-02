/** Una puerta de la calle: dos hojas con bisagras que se empujan, se paran si hay alguien en medio y se cierran solas cuando se ha pasado. */
import * as THREE from 'three/webgpu';
import { G, RAPIER, groups } from '../../physics/Physics';
import type { Game } from '../../game/Game';

interface Hoja { g: THREE.Group; s: number; a: number; v: number; b: RAPIER.RigidBody; c: RAPIER.Collider }
type P = { x: number; z: number };
const TOPE = 1.62;
/** El paso de las puertas a la calle, y dónde cae en cada fachada. */
export const PASO = 1.9, ALTURA = 2.34, vano = (f: { ancho: number; lado?: number }) => (f.ancho > 9 ? 0 : (f.ancho / 2 - 1.45) * (f.lado ?? 1));
/** Dónde está plantada: sus medidas van sin girar, y esto las lleva al mundo. */
export interface Sitio2 { x: number; y: number; z: number; yaw: number }
const AQUI: Sitio2 = { x: 0, y: 0, z: 0, yaw: 0 };
export class Puerta {
  /** por el lado de −z apenas hay sitio: se cierra en cuanto se ha pasado */ corta = 0;
  private hojas: Hoja[] = []; /** 0 cerrada; +1 abierta hacia la calle, −1 hacia dentro */ quiere = 0; /** segundos desde que pasó el último */ private nadie = 0; private sonado = true;
  /** `x, z`: el centro del paso. La calle está hacia +z. */
  constructor(private g: Game, public x: number, public z: number, public ancho: number, private alto: number, hojas: THREE.Group[], private y = 0.02, private en: Sitio2 = AQUI) {
    const hl = ancho / hojas.length / 2; this.hl = hl; hojas.forEach((h, i) => { const s = i ? 1 : -1, b = g.ph.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()), c = g.ph.world.createCollider(RAPIER.ColliderDesc.cuboid(hl - 0.01, alto / 2, 0.03).setFriction(0.2).setCollisionGroups(groups(G.WORLD, 0xffff)), b); const o: Hoja = { g: h, s, a: 0, v: 0, b, c }; h.matrixAutoUpdate = true; this.hojas.push(o); this.pone(o, true); });
  }
  private hl = 0;
  /** La puerta se ha mudado con lo que la rodea. */
  muda() { for (const o of this.hojas) this.pone(o, true); }
  private al(x: number, z: number): [number, number] { const c = Math.cos(this.en.yaw), s = Math.sin(this.en.yaw); return [this.en.x + x * c + z * s, this.en.z - x * s + z * c]; }
  private suena(si: boolean) { const [x, z] = this.al(this.x, this.z); this.g.audio.puerta(si, { x, y: this.en.y + 1.2, z }); }
  private pone(o: Hoja, ya = false) { const x = this.x + o.s * this.ancho / 2; o.g.rotation.y = o.a * o.s; const l = -o.s * this.hl, an = o.a * o.s, [px, pz] = this.al(x + Math.cos(an) * l, this.z - Math.sin(an) * l), p = { x: px, y: this.en.y + this.y + this.alto / 2, z: pz }, gi = (an + this.en.yaw) / 2, q = { x: 0, y: Math.sin(gi), z: 0, w: Math.cos(gi) }; if (ya) { o.b.setTranslation(p, true); o.b.setRotation(q, true); } else { o.b.setNextKinematicTranslation(p); o.b.setNextKinematicRotation(q); } }
  get abierta() { return Math.abs(this.hojas[0].a) > 1.1; } get cerrada() { return !this.quiere && this.hojas.every((h) => Math.abs(h.a) < 0.004); } /** cuánto se ve por ella */ get rendija() { return Math.max(...this.hojas.map((h) => Math.abs(h.a))); }
  /** Se empuja hacia el lado contrario al de quien llega. */
  abre(p: P) { if (!this.quiere) { this.quiere = p.z > this.z ? -1 : 1; this.sonado = false; this.suena(false); } this.nadie = -1.5; }
  cierra() { this.quiere = 0; }
  /** ¿Se anda contra ella? `iz`: cuánto se quiere ir hacia la calle. Basta un instante: nadie se queda delante de una puerta porque se haya perdido una tecla. */
  empuja(dt: number, yo: P, iz: number) { const d = this.z - yo.z, si = !this.quiere && Math.abs(yo.x - this.x) < this.ancho / 2 && Math.abs(d) < 0.62 && iz * d > 0 && Math.abs(iz) > 0.5; this.ansia = si ? this.ansia + dt : 0; return this.ansia > 0.12; } private ansia = 0;
  /** Cerrada con llave: las hojas ceden un dedo y vuelven. */
  tantea() { for (const h of this.hojas) h.v += 0.34; this.g.audio.clunk(0.6); }
  /** ¿Hay alguien en el camino de la hoja si gira hacia `d`? */
  private estorba(o: Hoja, d: number, gente: P[]) { const x = this.x + o.s * this.ancho / 2, an = o.a * o.s, l = -o.s, ux = Math.cos(an) * l, uz = -Math.sin(an) * l, da = d * o.s, vx = -Math.sin(an) * l * da, vz = -Math.cos(an) * l * da; for (const p of gente) { const px = p.x - x, pz = p.z - this.z, t = px * ux + pz * uz, e = px * vx + pz * vz; if (t > -0.1 && t < this.hl * 2 + 0.26 && e > -0.05 && e < 0.37) return true; } return false; }
  /** `gente`: quien anda cerca. Los que van a pie la abren solos al llegar; quien juega decide. */
  paso(dt: number, gente: (P & { va?: boolean })[], yo: P) {
    let cerca = false; const todos = [yo, ...gente]; for (const p of todos) { const dx = Math.abs(p.x - this.x), dz = Math.abs(p.z - this.z); if (dx < this.ancho / 2 + 0.5 && dz < (this.corta && (p.z - this.z) * this.corta > 0 ? 0.55 : 1.5) && (p === yo || (p as { va?: boolean }).va)) { cerca = true; if (p !== yo && dz < 1.3) this.abre(p); } }
    if (this.quiere) { this.nadie = cerca ? Math.min(0, this.nadie + dt) : this.nadie + dt; if (this.nadie > (this.corta ? 0.12 : 0.9)) this.cierra(); }
    /* la hoja que se está abriendo cede: no frena a quien la empuja */ for (const o of this.hojas) { const si = !this.quiere || Math.abs(o.a) > 1.45; if (o.c.isEnabled() !== si) o.c.setEnabled(si); }
    for (const o of this.hojas) {
      const meta = this.quiere * TOPE, e = meta - o.a; if (Math.abs(e) < 0.002 && Math.abs(o.v) < 0.01) { if (o.a !== meta) { o.a = meta; this.pone(o); } o.v = 0; continue; }
      // se abre de un empujón y se cierra con freno, como con un muelle en el suelo
      const k = this.quiere ? 30 : this.corta ? 30 : 16, c = this.quiere ? 9.6 : this.corta ? 9.4 : 7.8; o.v += (e * k - o.v * c) * dt; o.v = THREE.MathUtils.clamp(o.v, -4.2, 4.2); if (this.estorba(o, Math.sign(o.v), todos)) { o.v = 0; continue; } const antes = o.a; o.a = THREE.MathUtils.clamp(o.a + o.v * dt, -1.75, 1.75); if (!this.quiere && antes * o.a < 0) { o.a = 0; o.v = 0; } this.pone(o);
    }
    if (!this.quiere && !this.sonado && this.hojas.every((h) => Math.abs(h.a) < 0.03)) { this.sonado = true; this.suena(true); }
  }
  quita() { for (const o of this.hojas) this.g.ph.world.removeRigidBody(o.b); this.hojas = []; }
}
