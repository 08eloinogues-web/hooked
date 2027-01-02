import * as THREE from 'three/webgpu';
import type { MachineId } from '../../org/catalog';
import { working } from '../../org/org';
import { halo, Modulo, V } from './Modulo';

export type Estado = 'libre' | 'falta' | 'marcha' | 'lista' | 'averia';
/** Cómo se dice al acercarse. */
export const DICE: Record<Estado, string> = { libre: 'disponible', falta: 'falta material', marcha: 'a medias', lista: 'lista para recoger', averia: 'averiada' };
const COLOR = { averia: '#ff3a26', marcha: '#ffac38', lista: '#5fe08a' } as const, ORDEN = ['averia', 'marcha', 'lista'] as const;
/** La columna de tres luces de una máquina. Roja, está averiada; ámbar que late, hay algo a medias; verde fija, libre; verde que parpadea, ha terminado y espera a que la recojas. Apagada, falta material. */
export class Baliza {
  estado: Estado = 'falta'; private L: { m: THREE.MeshStandardMaterial; h: THREE.Sprite; k: number }[] = []; private t = 0; private mira = 0; private puesta = false; private arriba: [number, number, number];
  constructor(private q: Modulo, private maq: MachineId | '', donde: [number, number, number]) {
    const h = q.h, fx = h.fx.group, acero = h.studio.materials.get('dyn__steel_galv'), goma = h.studio.materials.get('dyn__rubber');
    // se apoya en lo que haya debajo, sea tablero, respaldo o armazón
    fx.updateMatrixWorld(true); const [x, , z] = q.p(donde[0], 0, donde[2]), rc = new THREE.Raycaster(V(x, donde[1], z), V(0, -1, 0), 0, 2), M: THREE.Object3D[] = []; fx.traverse((o) => { if ((o as THREE.Mesh).isMesh && !(o as THREE.InstancedMesh).isInstancedMesh && o.visible) M.push(o); }); const T = rc.intersectObjects(M, false)[0], y = T ? T.point.y : donde[1] - 0.3; this.arriba = [x, y, z];
    const g = new THREE.Group(); g.position.set(x, y, z); const pon = (r: number, al: number, yy: number, m: THREE.Material) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, al, 20), m); o.position.y = yy + al / 2; o.castShadow = true; g.add(o); }; pon(0.021, 0.008, 0, goma); pon(0.006, 0.075, 0.008, acero); pon(0.0185, 0.007, 0.083, goma);
    [...ORDEN].reverse().forEach((c, i) => { const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(COLOR[c]).multiplyScalar(0.22), roughness: 0.28, emissive: COLOR[c], emissiveIntensity: 0 }); pon(0.0165, 0.026, 0.09 + i * 0.029, m); pon(0.0175, 0.003, 0.116 + i * 0.029, goma); const s = halo(COLOR[c], 0.2); s.position.y = 0.103 + i * 0.029; (s.material as THREE.SpriteMaterial).opacity = 0; g.add(s); this.L.unshift({ m, h: s, k: 0 }); });
    pon(0.0175, 0.006, 0.178, goma); fx.add(g); h.movers.push(g);
  }
  private lee(): Estado { const q = this.q, m = this.maq; if (m && (!working(m) || q.b.parada === m)) return 'averia'; if (q.acabada) return 'lista'; if (q.fase && !/^(vacia|nada|abierto)$/.test(q.fase)) return 'marcha'; const g = q.guia(); return g?.spot ? 'libre' : 'falta'; }
  tick(dt: number) {
    this.t += dt; if ((this.mira -= dt) < 0) { this.mira = 0.25; const e = this.lee(); if (e !== this.estado) { if (this.puesta && e === 'lista') this.q.h.audio.timbrea(this.arriba, [880, 1174]); else if (this.puesta && e === 'averia') this.q.h.audio.timbrea(this.arriba, [330, 247]); this.estado = e; } this.puesta = true; }
    const e = this.estado, late = 0.55 + 0.45 * Math.sin(this.t * 3.4), salta = this.t % 0.9 < 0.5 ? 1 : 0.06, k = Math.min(1, dt * 14), quiere = [e === 'averia' ? 1 : 0, e === 'marcha' ? late : 0, e === 'libre' ? 0.7 : e === 'lista' ? salta : 0], cubierta = this.q.tapado > 0.5 ? 0 : 1;
    this.L.forEach((l, i) => { l.k += (quiere[i] * cubierta - l.k) * k; l.m.emissiveIntensity = l.k * 2.4; (l.h.material as THREE.SpriteMaterial).opacity = l.k * 0.55; });
  }
  get texto() { return this.estado === 'falta' ? this.q.vacio : DICE[this.estado]; }
}
