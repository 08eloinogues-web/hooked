import * as THREE from 'three/webgpu';
import { MACHINES, MachineId } from '../../org/catalog';
import { mach, org } from '../../org/org';
import type { P3 } from '../../player/PlayerController';
import { halo, Local, V } from './Modulo';

const D = Math.PI / 2;
/** En la trastienda cada máquina tiene su toma en la pared (o cuelga del techo); en la nave la corriente va por el suelo. */
const TOMAS: Partial<Record<MachineId, { p: P3; yaw: number } | 'techo'>> = { dosificadora: { p: [0.62, 1.95, -4.985], yaw: 0 }, prisma: { p: [6.985, 1.75, -1.25], yaw: -D }, etiquetadora: { p: [-4.45, 1.9, 4.985], yaw: Math.PI }, selladora: { p: [-5.55, 1.9, 4.985], yaw: Math.PI }, bancal: 'techo', clasificadora: 'techo', torno: 'techo' };
/** La instalación: tubos, tomas, cables, extractor y luz. Crece con cada máquina que entra en el local. */
export class Instalacion {
  private aspas: THREE.Object3D | null = null; private vel = 0; private pilotos: { id: MachineId; s: THREE.Sprite }[] = []; private tecla: THREE.Object3D; private t = 0; encendida = true;
  constructor(b: Local, place: 'trastienda' | 'warehouse', sitio: (m: MachineId) => P3, cuadro: { x: number; z: number; yaw: number }, private rota: () => string, luz: (on: boolean) => void) {
    const h = b.h, H = h.hands, goma = h.studio.materials.get('dyn__rubber'), tubo = h.studio.materials.get('dyn__steel_galv'); const cable = (P: P3[], r: number, m = goma) => { const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => V(...p))), P.length > 2 ? 28 : 1, r, 7), m); o.castShadow = o.receiveShadow = true; h.fx.group.add(o); };
    const M = (Object.keys(MACHINES) as MachineId[]).filter((m) => mach(m)), piloto = (id: MachineId, p: P3) => { const s = halo('#bfe6c8', 0.09); s.position.set(...p); h.fx.group.add(s); this.pilotos.push({ id, s }); };
    if (place === 'trastienda') {
      for (const id of M) {
        const q = TOMAS[id], a = sitio(id); if (!q) continue;
        if (q === 'techo') { const x = a[0], z = a[2]; h.fixture('toma', x, 3.47, z).rotation.set(D, 0, 0); cable([[x, 3.44, z], [x + 0.01, 2.8, z], [x + 0.03, 2.1, z + 0.01], [x + 0.02, a[1] + 0.12, z]], 0.009); h.fixture('clavija', x + 0.02, a[1] + 0.12, z).rotation.set(-D, 0, 0); piloto(id, [x, 3.4, z + 0.066]); continue; }
        const n: P3 = [Math.sin(q.yaw), 0, Math.cos(q.yaw)], [x, y, z] = q.p, f = (d: number, u: number): P3 => [x + n[0] * d, y + u, z + n[2] * d]; h.fixture('toma', x, y, z, q.yaw); cable([f(0.028, 0.14), f(0.028, 3.5 - y)], 0.0125, tubo); for (const u of [0.4, 1.15]) if (y + u < 3.4) h.fixture('grapa', x, y + u, z, q.yaw);
        h.fixture('clavija', ...f(0.115, 0.035), q.yaw); const e = f(0.17, 0.03), dx = a[0] - e[0], dz = a[2] - e[2]; cable([e, f(0.24, -0.02), [e[0] + dx * 0.35 + n[0] * 0.05, Math.min(y, a[1]) - 0.1, e[2] + dz * 0.35 + n[2] * 0.05], [a[0] - dx * 0.15, a[1] - 0.06, a[2] - dz * 0.2], [a[0], a[1] - 0.1, a[2]]], 0.009); piloto(id, f(0.08, -0.065));
      }
      if (mach('dosificadora')) { h.fixture('extractor', 1.35, 2.7, -4.99); this.aspas = h.fixture('aspas', 1.35, 2.7, -4.93); this.aspas.scale.setScalar(1.05); }
    } else if (M.length) {
      const cx = cuadro.x, cz = cuadro.z + Math.cos(cuadro.yaw) * 0.35, X = M.map((m) => sitio(m)[0]), lo = Math.min(cx, ...X), hi = Math.max(cx, ...X), tira = (x0: number, z0: number, x1: number, z1: number) => { const L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.4) return; const n = Math.max(1, Math.round(L)), y = Math.abs(x1 - x0) > 0.01 ? 0 : D; for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, o = h.fixture('canaleta', x0 + (x1 - x0) * k, 0, z0 + (z1 - z0) * k, y); o.scale.x = L / n; } };
      tira(lo, cz, hi, cz); for (const id of M) { const a = sitio(id); if (Math.abs(a[2] - cz) > 0.9) tira(a[0], cz, a[0], a[2]); }
    }
    // la luz del local: se apaga y se enciende de verdad
    const I: [P3, number] = place === 'trastienda' ? [[-6.985, 1.3, 1.28], D] : [[cuadro.x + Math.cos(cuadro.yaw) * 0.5, 1.35, cuadro.z - Math.sin(cuadro.yaw) * 0.5], cuadro.yaw], nx = Math.sin(I[1]), nz = Math.cos(I[1]); h.fixture('interruptor', ...I[0], I[1]); if (place === 'trastienda') cable([[I[0][0] + 0.012, 1.345, I[0][2]], [I[0][0] + 0.012, 3.5, I[0][2]]], 0.008, tubo); this.tecla = h.fixture('tecla', I[0][0] + nx * 0.014, I[0][1], I[0][2] + nz * 0.014, I[1]);
    const pon = (on: boolean) => { this.encendida = on; this.tecla.rotation.x = on ? -0.12 : 0.12; h.audio.clunk(0.35); luz(on); }; this.tecla.rotation.x = -0.12; let arma = true; H.zones.push({ x: I[0][0] + nx * 0.8, z: I[0][2] + nz * 0.8, r: 1.1, text: 'Encender o apagar la luz', puesto: { x: I[0][0] + nx * 0.8, z: I[0][2] + nz * 0.8, mira: I[0], c: [I[0][0], I[0][2]] }, hace: () => pon(!this.encendida) });
    const P = H.point({ id: 'inst.luz', label: () => (this.encendida ? 'Luz encendida' : 'Luz apagada'), prompt: 'Pulsa el interruptor', tool: null, mode: 'hold', r: 0.12, at: (o) => o.set(I[0][0] + nx * 0.02, I[0][1], I[0][2] + nz * 0.02), dir: (o) => o.set(-nx, 0, -nz), on: () => !b.visita, work: (_h, _t, dt) => { if (!arma) return 0; const v = P.v + dt * 6; if (v < 1) return v; arma = false; H.cells.set('inst:luz', this.encendida ? 0 : 1); return 0; }, rest: () => { P.v = 0; arma = true; } });
    H.cells.on('inst:luz', (v) => pon(v !== 0)); if (H.cells.get('inst:luz') === 0) pon(false);
  }
  tick(dt: number) {
    const rota = this.rota(); if (this.aspas) { const quiere = rota === 'dosificadora' ? 0 : 9; this.vel += (quiere - this.vel) * Math.min(1, dt * 0.9); this.aspas.rotateZ(-this.vel * dt); }
    if ((this.t += dt) > 0.25) { this.t = 0; const s = org.get(); for (const q of this.pilotos) { const mal = q.id === rota || !!s.machines[q.id]?.broken; (q.s.material as THREE.SpriteMaterial).color.set(mal ? '#ff3b2a' : '#bfe6c8'); } }
  }
}
