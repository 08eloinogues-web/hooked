/** Una puerta de la calle: dos hojas con bisagras que se empujan, se paran si hay alguien en medio y se cierran solas cuando se ha pasado. */
import * as THREE from 'three/webgpu';
import { G, RAPIER, groups } from '../../physics/Physics';
import type { Game } from '../../game/Game';

interface Hoja { g: THREE.Group; s: number; a: number; v: number; b: RAPIER.RigidBody; c: RAPIER.Collider }
type P = { x: number; z: number };
const TOPE = 1.62;
/** El paso de las puertas a la calle, y dónde cae en cada fachada. */
export const PASO = 1.9, ALTURA = 2.34, vano = (f: { ancho: number; lado?: number }) => (f.ancho > 9 ? 0 : (f.ancho / 2 - 1.45) * (f.lado ?? 1));
export class Puerta {
  private hojas: Hoja[] = []; /** 0 cerrada; +1 abierta hacia dentro, −1 hacia la calle */ quiere = 0; /** segundos desde que pasó el último */ private nadie = 0; private sonado = true;
  /** `x, z`: el centro del paso. La calle está hacia +z. */
  constructor(private g: Game, public x: number, public z: number, public ancho: number, private alto: number, hojas: THREE.Group[], private y = 0.02) {
    hojas.forEach((h, i) => { const s = i ? 1 : -1, b = g.ph.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()), c = g.ph.world.createCollider(RAPIER.ColliderDesc.cuboid(ancho / 4 - 0.01, alto / 2, 0.03).setFriction(0.2).setCollisionGroups(groups(G.WORLD, 0xffff)), b); const o: Hoja = { g: h, s, a: 0, v: 0, b, c }; h.matrixAutoUpdate = true; this.hojas.push(o); this.pone(o, true); });
  }
  private pone(o: Hoja, ya = false) { const x = this.x + o.s * this.ancho / 2; o.g.rotation.y = o.a * o.s; const l = -o.s * this.ancho / 4, an = o.a * o.s, p = { x: x + Math.cos(an) * l, y: this.y + this.alto / 2, z: this.z - Math.sin(an) * l }, q = { x: 0, y: Math.sin(an / 2), z: 0, w: Math.cos(an / 2) }; if (ya) { o.b.setTranslation(p, true); o.b.setRotation(q, true); } else { o.b.setNextKinematicTranslation(p); o.b.setNextKinematicRotation(q); } }
  get abierta() { return Math.abs(this.hojas[0].a) > 1.1; } get cerrada() { return !this.quiere && this.hojas.every((h) => Math.abs(h.a) < 0.004); } /** cuánto se ve por ella */ get rendija() { return Math.max(...this.hojas.map((h) => Math.abs(h.a))); }
  /** Se empuja hacia el lado contrario al de quien llega. */
  abre(p: P) { if (!this.quiere) { this.quiere = p.z > this.z ? 1 : -1; this.sonado = false; this.g.audio.puerta(false, { x: this.x, y: 1.2, z: this.z }); } this.nadie = 0; }
  cierra() { this.quiere = 0; }
  /** Cerrada con llave: las hojas ceden un dedo y vuelven. */
  tantea() { for (const h of this.hojas) h.v += 0.34; this.g.audio.clunk(0.6); }
  /** ¿Hay alguien en el camino de la hoja si gira hacia `d`? */
  private estorba(o: Hoja, d: number, gente: P[]) { const x = this.x + o.s * this.ancho / 2, an = o.a * o.s, l = -o.s, ux = Math.cos(an) * l, uz = -Math.sin(an) * l, da = d * o.s, vx = -Math.sin(an) * l * da, vz = -Math.cos(an) * l * da; for (const p of gente) { const px = p.x - x, pz = p.z - this.z, t = px * ux + pz * uz, e = px * vx + pz * vz; if (t > -0.1 && t < this.ancho / 2 + 0.26 && e > -0.05 && e < 0.37) return true; } return false; }
  /** `gente`: quien anda cerca. Los que van a pie la abren solos al llegar; quien juega decide. */
  paso(dt: number, gente: (P & { va?: boolean })[], yo: P) {
    let cerca = false; const todos = [yo, ...gente]; for (const p of todos) { const dx = Math.abs(p.x - this.x), dz = Math.abs(p.z - this.z); if (dx < this.ancho / 2 + 0.5 && dz < 1.5 && (p === yo || (p as { va?: boolean }).va)) { cerca = true; if (p !== yo && dz < 1.3) this.abre(p); } }
    if (this.quiere) { this.nadie = cerca ? 0 : this.nadie + dt; if (this.nadie > 0.9) this.cierra(); }
    for (const o of this.hojas) {
      const meta = this.quiere * TOPE, e = meta - o.a; if (Math.abs(e) < 0.002 && Math.abs(o.v) < 0.01) { if (o.a !== meta) { o.a = meta; this.pone(o); } o.v = 0; continue; }
      // se abre de un empujón y se cierra con freno, como con un muelle en el suelo
      const k = this.quiere ? 30 : 16, c = this.quiere ? 9.6 : 7.8; o.v += (e * k - o.v * c) * dt; o.v = THREE.MathUtils.clamp(o.v, -4.2, 4.2); if (this.estorba(o, Math.sign(o.v), todos)) { o.v = 0; continue; } const antes = o.a; o.a = THREE.MathUtils.clamp(o.a + o.v * dt, -1.75, 1.75); if (!this.quiere && antes * o.a < 0) { o.a = 0; o.v = 0; } this.pone(o);
    }
    if (!this.quiere && !this.sonado && this.hojas.every((h) => Math.abs(h.a) < 0.03)) { this.sonado = true; this.g.audio.puerta(true, { x: this.x, y: 1.2, z: this.z }); }
  }
  quita() { for (const o of this.hojas) this.g.ph.world.removeRigidBody(o.b); this.hojas = []; }
}
