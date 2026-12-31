import type * as THREE from 'three/webgpu';
import { org, OrgState } from '../../org/org';
import type { P3 } from '../../player/PlayerController';
import type { Stage } from '../Stage';

type Donde = 'trastienda' | 'warehouse';
interface Hito { id: string; k: string[]; at: P3; yaw?: number; s?: number; /** medio ancho del estorbo, si estorba */ r?: number; si: (s: OrgState) => boolean }
const hecho = (s: OrgState) => s.made.virelia + s.made.bruma + s.made.noctis, cajas = (s: OrgState) => Object.values(s.stock).reduce((a, n) => a + n, 0);
const pila = (id: string, x: number, z: number, de: number, por: number, yaw = 0): Hito[] => ([[-0.28, 0], [0.28, 0], [-0.02, 1], [0.3, 2]] as const).map(([dx, piso], i) => ({ id: id + i, k: ['box_l'], at: [x + dx * Math.cos(yaw), piso * 0.46, z - dx * Math.sin(yaw)] as P3, yaw: yaw + (i - 1.5) * 0.07, r: piso ? 0 : 0.26, si: (s: OrgState) => cajas(s) >= de + i * por }));
/** Lo que va apareciendo en la base según va el negocio. Nadie lo coloca: un día está. */
const HITOS: Record<Donde, Hito[]> = {
  trastienda: [
    { id: 'semillero', k: ['semillero'], at: [2.45, 0.845, 4.5], yaw: 0.05, si: (s) => s.made.virelia >= 2 },
    { id: 'maceta1', k: ['maceta1'], at: [-2.45, 0, 4.72], yaw: 0.6, r: 0.16, si: (s) => s.made.virelia >= 5 },
    { id: 'maceta2', k: ['maceta2'], at: [6.38, 0.84, 0.02], yaw: 1.4, s: 0.8, si: (s) => s.done >= 2 },
    { id: 'maceta0', k: ['maceta0'], at: [-6.7, 0, -1.05], yaw: 2.1, r: 0.2, s: 1.15, si: (s) => s.made.virelia >= 12 },
    { id: 'maceta3', k: ['maceta1'], at: [2.74, 0, -0.98], yaw: 3, r: 0.17, s: 1.2, si: (s) => s.earned >= 1200 },
    { id: 'trofeo', k: ['trophy'], at: [1.6, 1.0, -4.88], yaw: 0.2, si: (s) => s.done >= 10 },
    ...pila('pila', 3.8, 4.6, 4, 5),
  ],
  warehouse: [
    { id: 'semillero', k: ['semillero'], at: [2.1, 0.84, 4.5], si: () => false },
  ],
};
export class Crece {
  private puestos = new Map<string, THREE.Object3D>(); private firma = '';
  constructor(private h: Stage, private place: Donde) {}
  /** Coloca lo ganado. Lo nuevo aparece creciendo; al entrar ya está puesto. */
  mira(primera = false) {
    const s = org.get(), f = `${hecho(s)}|${s.done}|${cajas(s)}|${s.earned | 0}|${s.staff.length}`; if (f === this.firma) return; this.firma = f;
    for (const q of HITOS[this.place]) {
      const hay = this.puestos.get(q.id), debe = q.si(s); if (!!hay === debe) continue;
      if (!debe) { hay!.visible = false; hay!.scale.setScalar(0.001); this.puestos.delete(q.id); continue; }
      const g = this.h.fixture(q.k, ...q.at, q.yaw ?? 0), t = q.s ?? 1; this.puestos.set(q.id, g); if (primera && q.r) this.h.solid(q.at[0], 0.25, q.at[2], q.r, 0.25, q.r, q.yaw ?? 0);
      if (primera) { g.scale.setScalar(t); continue; } let k = 0; g.scale.setScalar(0.001); this.h.every((dt) => { if (k >= 1) return; k = Math.min(1, k + dt * 1.6); const e = 1 - (1 - k) ** 3; if (this.puestos.get(q.id) === g) g.scale.setScalar(t * (e + Math.sin(k * Math.PI) * 0.12)); });
    }
  }
}
