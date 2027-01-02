import * as THREE from 'three/webgpu';
import { G, Physics, RAPIER, STEP, groups } from './Physics';

type V3 = [number, number, number];
interface Kind {
  shape: 'box' | 'cyl' | 'cone' | 'bin'; half: V3; /** collider centre, when the model hangs from a handle; and cylinders lying along z */ off?: V3; flat?: boolean; /** works in first person: picked up with the hands rather than the arms */ hand?: boolean; tool?: boolean; density: number; friction: number; bounce: number; damping: number;
  /** weight class for the player: liftable by hand, or push only */
  carry?: boolean; soft?: boolean; label: string; sound: 'card' | 'wood' | 'metal' | 'rubber' | 'cloth' | 'clay';
}
export const KINDS: Record<string, Kind> = {
  // Medidas de tools/env/organ.py y tools/env/plantas.py. El género, una entrada por calidad.
  rescoldo0: { shape: 'cyl', half: [0.032, 0.0448, 0.032], density: 500, friction: 0.9, bounce: 0.05, damping: 2, hand: true, label: 'Rescoldo, corriente', sound: 'cloth' },
  rescoldo1: { shape: 'cyl', half: [0.0368, 0.0515, 0.0368], density: 500, friction: 0.9, bounce: 0.05, damping: 2, hand: true, label: 'Rescoldo, selecta', sound: 'cloth' },
  rescoldo2: { shape: 'cyl', half: [0.0416, 0.0582, 0.0416], density: 500, friction: 0.9, bounce: 0.05, damping: 2, hand: true, label: 'Rescoldo, reserva', sound: 'cloth' },
  escarcha0: { shape: 'cyl', half: [0.0416, 0.0592, 0.0416], density: 400, friction: 0.9, bounce: 0.05, damping: 2, hand: true, label: 'Escarcha, corriente', sound: 'cloth' },
  escarcha1: { shape: 'cyl', half: [0.0474, 0.0675, 0.0474], density: 400, friction: 0.9, bounce: 0.05, damping: 2, hand: true, label: 'Escarcha, selecta', sound: 'cloth' },
  escarcha2: { shape: 'cyl', half: [0.0532, 0.0758, 0.0532], density: 400, friction: 0.9, bounce: 0.05, damping: 2, hand: true, label: 'Escarcha, reserva', sound: 'cloth' },
  duermevela0: { shape: 'cyl', half: [0.026, 0.0784, 0.026], density: 500, friction: 0.9, bounce: 0.05, damping: 2, hand: true, label: 'Duermevela, corriente', sound: 'cloth' },
  duermevela1: { shape: 'cyl', half: [0.026, 0.0902, 0.026], density: 500, friction: 0.9, bounce: 0.05, damping: 2, hand: true, label: 'Duermevela, selecta', sound: 'cloth' },
  duermevela2: { shape: 'cyl', half: [0.026, 0.1019, 0.026], density: 500, friction: 0.9, bounce: 0.05, damping: 2, hand: true, label: 'Duermevela, reserva', sound: 'cloth' },
  bruma0: { shape: 'cyl', half: [0.041, 0.0995, 0.041], density: 900, friction: 0.8, bounce: 0.05, damping: 2.5, hand: true, label: 'Bruma, corriente', sound: 'clay' },
  bruma1: { shape: 'cyl', half: [0.041, 0.0995, 0.041], density: 900, friction: 0.8, bounce: 0.05, damping: 2.5, hand: true, label: 'Bruma, selecta', sound: 'clay' },
  bruma2: { shape: 'cyl', half: [0.041, 0.0995, 0.041], density: 900, friction: 0.8, bounce: 0.05, damping: 2.5, hand: true, label: 'Bruma, reserva', sound: 'clay' },
  oxido0: { shape: 'cyl', half: [0.041, 0.0995, 0.041], density: 900, friction: 0.8, bounce: 0.05, damping: 2.5, hand: true, label: 'Óxido, corriente', sound: 'clay' },
  oxido1: { shape: 'cyl', half: [0.041, 0.0995, 0.041], density: 900, friction: 0.8, bounce: 0.05, damping: 2.5, hand: true, label: 'Óxido, selecta', sound: 'clay' },
  oxido2: { shape: 'cyl', half: [0.041, 0.0995, 0.041], density: 900, friction: 0.8, bounce: 0.05, damping: 2.5, hand: true, label: 'Óxido, reserva', sound: 'clay' },
  cobalto0: { shape: 'cyl', half: [0.041, 0.0995, 0.041], density: 900, friction: 0.8, bounce: 0.05, damping: 2.5, hand: true, label: 'Cobalto, corriente', sound: 'clay' },
  cobalto1: { shape: 'cyl', half: [0.041, 0.0995, 0.041], density: 900, friction: 0.8, bounce: 0.05, damping: 2.5, hand: true, label: 'Cobalto, selecta', sound: 'clay' },
  cobalto2: { shape: 'cyl', half: [0.041, 0.0995, 0.041], density: 900, friction: 0.8, bounce: 0.05, damping: 2.5, hand: true, label: 'Cobalto, reserva', sound: 'clay' },
  noctis0: { shape: 'cyl', half: [0.0406, 0.0452, 0.0406], density: 800, friction: 0.8, bounce: 0.05, damping: 2, hand: true, label: 'Noctis, corriente', sound: 'clay' },
  noctis1: { shape: 'cyl', half: [0.0468, 0.0522, 0.0468], density: 800, friction: 0.8, bounce: 0.05, damping: 2, hand: true, label: 'Noctis, selecta', sound: 'clay' },
  noctis2: { shape: 'cyl', half: [0.052, 0.058, 0.052], density: 800, friction: 0.8, bounce: 0.05, damping: 2, hand: true, label: 'Noctis, reserva', sound: 'clay' },
  ambar0: { shape: 'cyl', half: [0.0437, 0.0374, 0.0437], density: 800, friction: 0.8, bounce: 0.05, damping: 2, hand: true, label: 'Ámbar, corriente', sound: 'clay' },
  ambar1: { shape: 'cyl', half: [0.0504, 0.0432, 0.0504], density: 800, friction: 0.8, bounce: 0.05, damping: 2, hand: true, label: 'Ámbar, selecta', sound: 'clay' },
  ambar2: { shape: 'cyl', half: [0.056, 0.048, 0.056], density: 800, friction: 0.8, bounce: 0.05, damping: 2, hand: true, label: 'Ámbar, reserva', sound: 'clay' },
  glaciar0: { shape: 'cyl', half: [0.0343, 0.0499, 0.0343], density: 800, friction: 0.8, bounce: 0.05, damping: 2, hand: true, label: 'Glaciar, corriente', sound: 'clay' },
  glaciar1: { shape: 'cyl', half: [0.0396, 0.0576, 0.0396], density: 800, friction: 0.8, bounce: 0.05, damping: 2, hand: true, label: 'Glaciar, selecta', sound: 'clay' },
  glaciar2: { shape: 'cyl', half: [0.044, 0.064, 0.044], density: 800, friction: 0.8, bounce: 0.05, damping: 2, hand: true, label: 'Glaciar, reserva', sound: 'clay' },
  // --- lo que entra en las máquinas
  sobre_r: { shape: 'box', half: [0.043, 0.0635, 0.012], density: 300, friction: 1, bounce: 0, damping: 3, hand: true, label: 'Semillas de Rescoldo', sound: 'card' },
  sobre_e: { shape: 'box', half: [0.043, 0.0635, 0.012], density: 300, friction: 1, bounce: 0, damping: 3, hand: true, label: 'Semillas de Escarcha', sound: 'card' },
  sobre_d: { shape: 'box', half: [0.043, 0.0635, 0.012], density: 300, friction: 1, bounce: 0, damping: 3, hand: true, label: 'Semillas de Duermevela', sound: 'card' },
  cargab: { shape: 'cyl', half: [0.048, 0.09, 0.048], density: 900, friction: 0.8, bounce: 0.03, damping: 2.5, hand: true, label: 'Cartucho de Bruma', sound: 'metal' },
  cargao: { shape: 'cyl', half: [0.048, 0.09, 0.048], density: 900, friction: 0.8, bounce: 0.03, damping: 2.5, hand: true, label: 'Cartucho de Óxido', sound: 'metal' },
  cargac: { shape: 'cyl', half: [0.048, 0.09, 0.048], density: 900, friction: 0.8, bounce: 0.03, damping: 2.5, hand: true, label: 'Cartucho de Cobalto', sound: 'metal' },
  frasco_bruma: { shape: 'cyl', half: [0.041, 0.09, 0.041], density: 900, friction: 0.8, bounce: 0.05, damping: 2.5, hand: true, label: 'Frasco', sound: 'clay' },
  frasco_oxido: { shape: 'cyl', half: [0.041, 0.09, 0.041], density: 900, friction: 0.8, bounce: 0.05, damping: 2.5, hand: true, label: 'Frasco', sound: 'clay' },
  frasco_cobalto: { shape: 'cyl', half: [0.041, 0.09, 0.041], density: 900, friction: 0.8, bounce: 0.05, damping: 2.5, hand: true, label: 'Frasco', sound: 'clay' },
  tapon: { shape: 'cyl', half: [0.0265, 0.018, 0.0265], density: 700, friction: 0.9, bounce: 0.1, damping: 3, hand: true, label: 'Tapón', sound: 'rubber' },
  matrizn: { shape: 'cyl', half: [0.09, 0.012, 0.09], density: 900, friction: 0.7, bounce: 0.02, damping: 2, hand: true, label: 'Matriz de Noctis', sound: 'metal' },
  matriza: { shape: 'cyl', half: [0.09, 0.012, 0.09], density: 900, friction: 0.7, bounce: 0.02, damping: 2, hand: true, label: 'Matriz de Ámbar', sound: 'metal' },
  matrizg: { shape: 'cyl', half: [0.09, 0.012, 0.09], density: 900, friction: 0.7, bounce: 0.02, damping: 2, hand: true, label: 'Matriz de Glaciar', sound: 'metal' },
  bruto_noctis: { shape: 'cyl', half: [0.056, 0.06, 0.056], density: 800, friction: 0.8, bounce: 0.05, damping: 2, hand: true, label: 'Noctis en bruto', sound: 'clay' },
  bruto_ambar: { shape: 'cyl', half: [0.056, 0.06, 0.056], density: 800, friction: 0.8, bounce: 0.05, damping: 2, hand: true, label: 'Ámbar en bruto', sound: 'clay' },
  bruto_glaciar: { shape: 'cyl', half: [0.056, 0.06, 0.056], density: 800, friction: 0.8, bounce: 0.05, damping: 2, hand: true, label: 'Glaciar en bruto', sound: 'clay' },
  regadera: { shape: 'box', half: [0.09, 0.09, 0.12], density: 220, friction: 0.8, bounce: 0.02, damping: 2, hand: true, tool: true, label: 'Regadera', sound: 'metal' },
  tijeras: { shape: 'box', half: [0.03, 0.006, 0.09], density: 900, friction: 0.8, bounce: 0.02, damping: 2, hand: true, tool: true, label: 'Tijeras de podar', sound: 'metal' },
  mazo: { shape: 'box', half: [0.022, 0.11, 0.038], off: [0, -0.1, 0], density: 900, friction: 0.8, bounce: 0.02, damping: 2, hand: true, tool: true, label: 'Mazo', sound: 'wood' },
  cepillo: { shape: 'box', half: [0.026, 0.02, 0.095], density: 400, friction: 0.8, bounce: 0.02, damping: 2, hand: true, tool: true, label: 'Cepillo', sound: 'wood' },
  // --- envases, sus cierres y los precintos
  bolsa: { shape: 'cyl', half: [0.09, 0.082, 0.09], density: 200, friction: 1, bounce: 0, damping: 3, hand: true, label: 'Bolsa abierta', sound: 'cloth' },
  tarro: { shape: 'cyl', half: [0.092, 0.085, 0.092], density: 400, friction: 0.8, bounce: 0.02, damping: 3, hand: true, label: 'Tarro', sound: 'clay' },
  estuche: { shape: 'box', half: [0.13, 0.062, 0.1], density: 300, friction: 0.8, bounce: 0.02, damping: 3, hand: true, label: 'Estuche', sound: 'metal' },
  cofre: { shape: 'box', half: [0.19, 0.085, 0.14], density: 300, friction: 0.8, bounce: 0.02, damping: 3, hand: true, label: 'Maletín', sound: 'cloth' },
  bolsa_c: { shape: 'cyl', half: [0.09, 0.085, 0.06], density: 260, friction: 1, bounce: 0, damping: 3, hand: true, label: 'Bolsa cerrada', sound: 'cloth' },
  tarro_c: { shape: 'cyl', half: [0.092, 0.1, 0.092], density: 420, friction: 0.8, bounce: 0.02, damping: 3, hand: true, label: 'Tarro cerrado', sound: 'clay' },
  estuche_c: { shape: 'box', half: [0.132, 0.076, 0.102], density: 320, friction: 0.8, bounce: 0.02, damping: 3, hand: true, label: 'Estuche cerrado', sound: 'metal' },
  cofre_c: { shape: 'box', half: [0.192, 0.099, 0.142], density: 320, friction: 0.8, bounce: 0.02, damping: 3, hand: true, label: 'Maletín cerrado', sound: 'cloth' },
  cordon: { shape: 'cyl', half: [0.07, 0.012, 0.07], density: 400, friction: 1, bounce: 0, damping: 3, hand: true, label: 'Cierre', sound: 'cloth' },
  tapa: { shape: 'cyl', half: [0.085, 0.02, 0.085], density: 700, friction: 0.7, bounce: 0.05, damping: 3, hand: true, label: 'Tapa', sound: 'metal' },
  estuche_t: { shape: 'box', half: [0.132, 0.016, 0.102], density: 400, friction: 0.8, bounce: 0.02, damping: 3, hand: true, off: [0, 0.014, 0.1], label: 'Tapa del estuche', sound: 'metal' },
  cofre_t: { shape: 'box', half: [0.192, 0.016, 0.142], density: 400, friction: 0.8, bounce: 0.02, damping: 3, hand: true, off: [0, 0.014, 0.14], label: 'Tapa del maletín', sound: 'cloth' },
  pre_rescoldo: { shape: 'box', half: [0.0375, 0.005, 0.025], density: 700, friction: 0.9, bounce: 0, damping: 2, hand: true, label: 'Precinto de Rescoldo', sound: 'card' },
  pre_escarcha: { shape: 'box', half: [0.0375, 0.005, 0.025], density: 700, friction: 0.9, bounce: 0, damping: 2, hand: true, label: 'Precinto de Escarcha', sound: 'card' },
  pre_duermevela: { shape: 'box', half: [0.0375, 0.005, 0.025], density: 700, friction: 0.9, bounce: 0, damping: 2, hand: true, label: 'Precinto de Duermevela', sound: 'card' },
  pre_bruma: { shape: 'box', half: [0.0375, 0.005, 0.025], density: 700, friction: 0.9, bounce: 0, damping: 2, hand: true, label: 'Precinto de Bruma', sound: 'card' },
  pre_oxido: { shape: 'box', half: [0.0375, 0.005, 0.025], density: 700, friction: 0.9, bounce: 0, damping: 2, hand: true, label: 'Precinto de Óxido', sound: 'card' },
  pre_cobalto: { shape: 'box', half: [0.0375, 0.005, 0.025], density: 700, friction: 0.9, bounce: 0, damping: 2, hand: true, label: 'Precinto de Cobalto', sound: 'card' },
  pre_noctis: { shape: 'box', half: [0.0375, 0.005, 0.025], density: 700, friction: 0.9, bounce: 0, damping: 2, hand: true, label: 'Precinto de Noctis', sound: 'card' },
  pre_ambar: { shape: 'box', half: [0.0375, 0.005, 0.025], density: 700, friction: 0.9, bounce: 0, damping: 2, hand: true, label: 'Precinto de Ámbar', sound: 'card' },
  pre_glaciar: { shape: 'box', half: [0.0375, 0.005, 0.025], density: 700, friction: 0.9, bounce: 0, damping: 2, hand: true, label: 'Precinto de Glaciar', sound: 'card' },
  // --- lo que se carga a dos manos
  petate_a: { shape: 'bin', half: [0.36, 0.18, 0.21], density: 240, friction: 1.4, bounce: 0, damping: 2, hand: true, label: 'Petate abierto', sound: 'cloth' },
  brea0: { shape: 'cyl', half: [0.045, 0.021, 0.045], density: 1100, friction: 0.9, bounce: 0.02, damping: 3, hand: true, label: 'Brea, corriente', sound: 'clay' },
  brea1: { shape: 'cyl', half: [0.045, 0.021, 0.045], density: 1100, friction: 0.9, bounce: 0.02, damping: 3, hand: true, label: 'Brea, selecta', sound: 'clay' },
  brea2: { shape: 'cyl', half: [0.045, 0.021, 0.045], density: 1100, friction: 0.9, bounce: 0.02, damping: 3, hand: true, label: 'Brea, reserva', sound: 'clay' },
  tajo_brea: { shape: 'cyl', half: [0.045, 0.021, 0.045], density: 1100, friction: 0.95, bounce: 0, damping: 3.5, hand: true, label: 'Pieza de Brea', sound: 'clay' },
  masab: { shape: 'cyl', half: [0.058, 0.062, 0.058], density: 800, friction: 0.95, bounce: 0, damping: 3, hand: true, label: 'Masa de Brea', sound: 'clay' },
  pre_brea: { shape: 'box', half: [0.0375, 0.005, 0.025], density: 700, friction: 0.9, bounce: 0, damping: 2, hand: true, label: 'Precinto de Brea', sound: 'card' },
  laca0: { shape: 'cyl', half: [0.045, 0.021, 0.045], density: 1100, friction: 0.9, bounce: 0.02, damping: 3, hand: true, label: 'Laca, corriente', sound: 'clay' },
  laca1: { shape: 'cyl', half: [0.045, 0.021, 0.045], density: 1100, friction: 0.9, bounce: 0.02, damping: 3, hand: true, label: 'Laca, selecta', sound: 'clay' },
  laca2: { shape: 'cyl', half: [0.045, 0.021, 0.045], density: 1100, friction: 0.9, bounce: 0.02, damping: 3, hand: true, label: 'Laca, reserva', sound: 'clay' },
  tajo_laca: { shape: 'cyl', half: [0.045, 0.021, 0.045], density: 1100, friction: 0.95, bounce: 0, damping: 3.5, hand: true, label: 'Pieza de Laca', sound: 'clay' },
  masal: { shape: 'cyl', half: [0.058, 0.062, 0.058], density: 800, friction: 0.95, bounce: 0, damping: 3, hand: true, label: 'Masa de Laca', sound: 'clay' },
  pre_laca: { shape: 'box', half: [0.0375, 0.005, 0.025], density: 700, friction: 0.9, bounce: 0, damping: 2, hand: true, label: 'Precinto de Laca', sound: 'card' },
  bronce0: { shape: 'cyl', half: [0.045, 0.021, 0.045], density: 1100, friction: 0.9, bounce: 0.02, damping: 3, hand: true, label: 'Bronce, corriente', sound: 'clay' },
  bronce1: { shape: 'cyl', half: [0.045, 0.021, 0.045], density: 1100, friction: 0.9, bounce: 0.02, damping: 3, hand: true, label: 'Bronce, selecta', sound: 'clay' },
  bronce2: { shape: 'cyl', half: [0.045, 0.021, 0.045], density: 1100, friction: 0.9, bounce: 0.02, damping: 3, hand: true, label: 'Bronce, reserva', sound: 'clay' },
  tajo_bronce: { shape: 'cyl', half: [0.045, 0.021, 0.045], density: 1100, friction: 0.95, bounce: 0, damping: 3.5, hand: true, label: 'Pieza de Bronce', sound: 'clay' },
  masao: { shape: 'cyl', half: [0.058, 0.062, 0.058], density: 800, friction: 0.95, bounce: 0, damping: 3, hand: true, label: 'Masa de Bronce', sound: 'clay' },
  pre_bronce: { shape: 'box', half: [0.0375, 0.005, 0.025], density: 700, friction: 0.9, bounce: 0, damping: 2, hand: true, label: 'Precinto de Bronce', sound: 'card' },
  hilo: { shape: 'box', half: [0.11, 0.012, 0.032], density: 500, friction: 0.9, bounce: 0, damping: 3, hand: true, tool: true, label: 'Hilo de cortar', sound: 'wood' },
  bayeta: { shape: 'box', half: [0.085, 0.007, 0.057], density: 250, friction: 1, bounce: 0, damping: 4, hand: true, tool: true, label: 'Bayeta', sound: 'cloth' },
  petate: { shape: 'box', half: [0.36, 0.18, 0.21], density: 55, friction: 0.8, bounce: 0.02, damping: 1.2, carry: true, hand: true, label: 'Petate', sound: 'cloth' },
  jaba: { shape: 'box', half: [0.285, 0.158, 0.19], density: 70, friction: 0.65, bounce: 0.03, damping: 0.6, carry: true, label: 'Cubeta', sound: 'rubber' },
  fusible: { shape: 'cyl', half: [0.014, 0.052, 0.014], density: 1500, friction: 0.8, bounce: 0.05, damping: 3, hand: true, label: 'Fusible', sound: 'metal' },
};
const CAP: Record<string, number> = { ...Object.fromEntries(['rescoldo', 'escarcha', 'duermevela'].flatMap((p) => [0, 1, 2].map((q) => [p + q, 40]))), ...Object.fromEntries(['bruma', 'oxido', 'cobalto', 'noctis', 'ambar', 'glaciar', 'brea', 'laca', 'bronce'].flatMap((p) => [0, 1, 2].map((q) => [p + q, 32]))), tapon: 12, bolsa_c: 14, tarro_c: 10, petate: 24, jaba: 16 };

export interface Prop { /** size, for things cut to length */ scale: THREE.Vector3; /** the name every player in the room knows it by */ net?: string; id: number; kind: string; body: RAPIER.RigidBody; slot: number; prev: THREE.Vector3; prevQ: THREE.Quaternion; pos: THREE.Vector3; quat: THREE.Quaternion; home: { p: V3; ry: number }; alive: boolean; born: number; lastHit: number; moving: boolean }
export interface Impact { kind: string; sound: Kind['sound']; energy: number; x: number; y: number; z: number }

const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

/** Loose objects: Rapier bodies plus instanced meshes. Sleeping bodies cost nothing. */
export class Props {
  list: Prop[] = [];
  byCollider = new Map<number, Prop>();
  onImpact: (i: Impact) => void = () => {};
  group = new THREE.Group();
  private meshes: Record<string, THREE.InstancedMesh[]> = {};
  private used: Record<string, number> = {};
  private free: Record<string, number[]> = {};
  private nextId = 1;
  private clock = 0;

  constructor(private ph: Physics, parts: Record<string, { geo: THREE.BufferGeometry; mat: THREE.Material }[]>) {
    for (const k in parts) { if (!KINDS[k]) continue;
      this.meshes[k] = parts[k].map(({ geo, mat }) => {
        const m = new THREE.InstancedMesh(geo, mat, CAP[k] ?? 8); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.visible = false; m.castShadow = !mat.transparent; m.receiveShadow = true;
        for (let i = 0; i < m.count; i++) m.setMatrixAt(i, ZERO); this.group.add(m); return m;
      });
      this.used[k] = 0; this.free[k] = [];
    }
  }

  private shown = new Map<string, Set<number>>(); private scales = new Map<string, THREE.Vector3>();
  /** Empty instance sets are not drawn at all. */
  private see(kind: string, slot: number, on: boolean) { let s = this.shown.get(kind); if (!s) this.shown.set(kind, (s = new Set())); if (on) s.add(slot); else s.delete(slot); const v = s.size > 0; for (const m of this.meshes[kind] ?? []) m.visible = v; }

  spawn(kind: string, p: V3, ry = 0, q?: THREE.Quaternion, scale: V3 = [1, 1, 1]): Prop | null {
    const k = KINDS[kind]; const slot = this.free[kind].pop() ?? this.used[kind]++; if (slot >= (CAP[kind] ?? 8)) { this.used[kind]--; return null; }
    const rot = q ?? _q.setFromAxisAngle(_p.set(0, 1, 0), ry).clone(); 
    const body = this.ph.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(...p).setRotation(rot).setLinearDamping(k.damping * 0.4).setAngularDamping(k.damping).setCcdEnabled(true).setSleeping(true));
    const x = k.half[0] * scale[0], y = k.half[1] * scale[1], z = k.half[2] * scale[2]; const r = Math.min(0.012, x * 0.4, y * 0.4, z * 0.4), T = 0.007;
    const d = k.shape === 'box' ? RAPIER.ColliderDesc.roundCuboid(x - r, y - r, z - r, r) : k.shape === 'bin' ? RAPIER.ColliderDesc.cuboid(x, T, z).setTranslation(0, -y + T, 0) : k.shape === 'cyl' ? RAPIER.ColliderDesc.cylinder(y, x) : RAPIER.ColliderDesc.cylinder(0.02, x).setTranslation(0, -y + 0.02, 0);
    if (k.off) d.setTranslation(...k.off); if (k.flat) d.setRotation({ x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 });
    const mem = k.soft ? G.SOFT : G.PROP, filt = 0xffff;
    const make = (c: RAPIER.ColliderDesc) => this.ph.world.createCollider(c.setDensity(k.density).setFriction(k.friction).setRestitution(k.bounce).setCollisionGroups(groups(mem, filt)).setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(60), body);
    const cols = [make(d)]; if (k.shape === 'bin') for (const s of [-1, 1]) cols.push(make(RAPIER.ColliderDesc.cuboid(x, y, T).setTranslation(0, 0, s * (z - T))), make(RAPIER.ColliderDesc.cuboid(T, y, z).setTranslation(s * (x - T), 0, 0))); if (k.shape === 'cone') cols.push(make(RAPIER.ColliderDesc.cone(y - 0.02, 0.16).setTranslation(0, 0.02, 0)));
    const o: Prop = { scale: new THREE.Vector3(...scale), id: this.nextId++, kind, body, slot, prev: new THREE.Vector3(...p), prevQ: rot.clone(), pos: new THREE.Vector3(...p), quat: rot.clone(), home: { p, ry }, alive: true, born: this.clock, lastHit: -1, moving: false };
    for (const c of cols) this.byCollider.set(c.handle, o);
    this.list.push(o); this.see(kind, slot, true); if (scale[0] !== 1 || scale[1] !== 1 || scale[2] !== 1) this.scales.set(kind + slot, o.scale); else this.scales.delete(kind + slot); this.write(o, o.pos, o.quat); return o;
  }

  remove(o: Prop) {
    if (!o.alive) return; o.alive = false;
    for (let i = 0; i < o.body.numColliders(); i++) this.byCollider.delete(o.body.collider(i).handle);
    this.ph.world.removeRigidBody(o.body); this.see(o.kind, o.slot, false); this.free[o.kind].push(o.slot); for (const m of this.meshes[o.kind]) { m.setMatrixAt(o.slot, ZERO); m.instanceMatrix.needsUpdate = true; } this.list.splice(this.list.indexOf(o), 1);
  }


  /** Queue a break for the end of the current tick (bodies must not be removed mid-query). */

  capture() { for (const o of this.list) if (o.moving || !o.body.isSleeping()) { o.prev.copy(o.pos); o.prevQ.copy(o.quat); } }

  /** Runs after each physics step: read back poses, turn contact forces into sound and breakage. */
  afterStep() {
    this.clock += STEP;
    this.ph.events.drainContactForceEvents((e) => {
      const f = e.totalForceMagnitude();
      for (const h of [e.collider1(), e.collider2()]) {
        const o = this.byCollider.get(h); if (!o || !o.alive) continue; const m = o.body.mass(); const g = f / (m * 13.5);
        const v = o.body.linvel(); const speed = Math.hypot(v.x, v.y, v.z);
        if (g > 5 && this.clock - o.lastHit > 0.12 && this.clock > 0.5) { o.lastHit = this.clock; this.onImpact({ kind: o.kind, sound: KINDS[o.kind].sound, energy: Math.min(g * 0.18 + speed * 0.4, 10), x: o.pos.x, y: o.pos.y, z: o.pos.z }); }
      }
    });
    for (const o of [...this.list]) {
      const asleep = o.body.isSleeping(); if (asleep && !o.moving) continue;
      o.moving = !asleep; const t = o.body.translation(), r = o.body.rotation(); o.pos.set(t.x, t.y, t.z); o.quat.set(r.x, r.y, r.z, r.w); if (asleep) { o.prev.copy(o.pos); o.prevQ.copy(o.quat); this.write(o, o.pos, o.quat); }
      if (t.y < -4) { o.body.setTranslation({ x: o.home.p[0], y: o.home.p[1] + 0.5, z: o.home.p[2] }, true); o.body.setLinvel({ x: 0, y: 0, z: 0 }, true); }
    }
  }

  /** Put a prop somewhere exactly, at rest. */
  place(o: Prop, x: number, y: number, z: number, yaw = 0) { _q.setFromAxisAngle(_p.set(0, 1, 0), yaw); o.body.setTranslation({ x, y, z }, true); o.body.setRotation(_q, true); o.body.setLinvel({ x: 0, y: 0, z: 0 }, true); o.body.setAngvel({ x: 0, y: 0, z: 0 }, true); o.pos.set(x, y, z); o.quat.copy(_q); o.prev.copy(o.pos); o.prevQ.copy(o.quat); o.moving = true; this.write(o, o.pos, o.quat); }
  /** Raw pose for playback; null hides the slot. */
  show(kind: string, slot: number, p: THREE.Vector3 | null, q: THREE.Quaternion | null) { this.see(kind, slot, !!p); const m4 = p && q ? _m.compose(p, q, this.scales.get(kind + slot) ?? ONE) : ZERO; for (const m of this.meshes[kind] ?? []) { m.setMatrixAt(slot, m4); m.instanceMatrix.needsUpdate = true; } }
  /** Poses of everything alive right now. */
  poses() { return this.list.map((o) => ({ kind: o.kind, slot: o.slot, p: o.pos.clone(), q: o.quat.clone() })); }
  refresh() { for (const o of this.list) this.write(o, o.pos, o.quat); }
  private write(o: Prop, p: THREE.Vector3, q: THREE.Quaternion) { _m.compose(p, q, o.scale); for (const m of this.meshes[o.kind]) { m.setMatrixAt(o.slot, _m); m.instanceMatrix.needsUpdate = true; } }
  render(alpha: number) { for (const o of this.list) if (o.moving) this.write(o, _p.lerpVectors(o.prev, o.pos, alpha), _q.slerpQuaternions(o.prevQ, o.quat, alpha)); }

  clear() { for (const o of [...this.list]) this.remove(o); }
}
