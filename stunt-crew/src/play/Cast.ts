import * as THREE from 'three/webgpu';
import { Cuerpo } from './Cuerpo';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { G, Physics, RAPIER, groups } from '../physics/Physics';
import { Animator } from '../player/Animator';
import { Cara } from '../player/Cara';
import { CrewModel, type Palma } from '../player/CrewModel';
import { dressCrew } from '../player/crewMaterials';
import type { P3, PlayerState } from '../player/PlayerController';
import type { PersonId } from '../org/catalog';
import { loadCast } from '../world/assets';

/** Los papeles de un trabajo: quien lo encarga y dos que ayudan. */
export type Who = 'teo' | 'julia';
export const PEOPLE: Record<PersonId, { asset: string; hair: number }> = {
  rafa: { asset: 'rafa', hair: 0.6 }, rueda: { asset: 'rueda', hair: 0.45 }, teo: { asset: 'teo', hair: 0.5 }, julia: { asset: 'julia', hair: 0.5 }, nela: { asset: 'nela', hair: 0.35 }, paco: { asset: 'paco', hair: 0.6 }, encarna: { asset: 'encarna', hair: 0.4 }, remedios: { asset: 'remedios', hair: 1.5 }, conde: { asset: 'conde', hair: 1.3 }, nuri: { asset: 'nuri', hair: 0.8 }, gaspar: { asset: 'gaspar', hair: 1.2 }, lumbreras: { asset: 'lumbreras', hair: 0.5 }, ledesma: { asset: 'ledesma', hair: 0.55 },
  tono: { asset: 'tono', hair: 0.6 }, amparo: { asset: 'amparo', hair: 0.9 }, iker: { asset: 'iker', hair: 0.5 }, yoli: { asset: 'yoli', hair: 0.6 }, bruno: { asset: 'bruno', hair: 0.5 }, salva: { asset: 'salva', hair: 1.1 }, marga: { asset: 'marga', hair: 0.6 }, samir: { asset: 'samir', hair: 0.7 },
  irene: { asset: 'irene', hair: 0.9 }, leandro: { asset: 'leandro', hair: 0.45 }, fermin: { asset: 'fermin', hair: 1.0 }, jacinta: { asset: 'jacinta', hair: 1.2 }, aurora: { asset: 'aurora', hair: 0.5 }, ciro: { asset: 'ciro', hair: 0.7 }, yago: { asset: 'yago', hair: 0.45 }, vera: { asset: 'vera', hair: 0.8 },
  carmela: { asset: 'carmela', hair: 0.9 }, rosa: { asset: 'rosa', hair: 1.2 }, hugo: { asset: 'hugo', hair: 0.8 }, lucia: { asset: 'lucia', hair: 0.8 }, nadia: { asset: 'nadia', hair: 0.6 }, tariq: { asset: 'tariq', hair: 0.6 }, sole: { asset: 'sole', hair: 0.6 }, ines: { asset: 'ines', hair: 0.8 }, omar: { asset: 'omar', hair: 0.6 }, gloria: { asset: 'gloria', hair: 0.6 }, benito: { asset: 'benito', hair: 1.2 }, chen: { asset: 'chen', hair: 0.6 }, dani: { asset: 'dani', hair: 0.6 }, marcos: { asset: 'marcos', hair: 0.6 }, elena: { asset: 'elena', hair: 0.8 }, pablo: { asset: 'pablo', hair: 0.6 }, paseante0: { asset: 'paseante0', hair: 0.6 }, paseante1: { asset: 'paseante1', hair: 0.8 }, paseante2: { asset: 'paseante2', hair: 1.3 }, paseante3: { asset: 'paseante3', hair: 0.35 }, paseante4: { asset: 'paseante4', hair: 0.4 },
  casilda: { asset: 'casilda', hair: 1.3 }, bastian: { asset: 'bastian', hair: 0.9 }, milo: { asset: 'milo', hair: 0.8 }, noa: { asset: 'noa', hair: 0.45 }, dario: { asset: 'dario', hair: 0.45 }, kira: { asset: 'kira', hair: 0.4 }, tano: { asset: 'tano', hair: 0.5 }, leon: { asset: 'leon', hair: 0.4 }, regina: { asset: 'regina', hair: 0.55 }, victor: { asset: 'victor', hair: 0.9 }, celeste: { asset: 'celeste', hair: 0.8 }, hilario: { asset: 'hilario', hair: 0.5 }, robles: { asset: 'robles', hair: 0.6 }, medina: { asset: 'medina', hair: 0.45 }, ferrer: { asset: 'ferrer', hair: 0.9 }, luque: { asset: 'luque', hair: 0.4 },
};
export type Gesture = '' | 'point' | 'facepalm' | 'shrug' | 'hail' | 'cross' | 'clap' | 'wave' | 'cheer' | 'work' | 'llama' | 'da' | 'explica' | 'pecho' | 'rasca' | 'asiente' | 'niega' | 'rie' | 'pantalla' | 'estira' | 'toca' | 'bolsillo' | 'cadera' | 'junta' | 'espera' | 'rechaza' | 'arriba' | 'atras' | 'guardia' | 'empuja' | 'agarra' | 'estrecha';
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const blank = (): PlayerState => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, yawRate: 0, speed: 0, accel: 0, mode: 'ground', modeTime: 9, landImpact: 0, landCount: 0, jumpCount: 0, agacha: 0, carrying: 0, carryHalf: [0.3, 0.3, 0.3], pushing: 0, shove: 0, lookYaw: 0, lookPitch: 0, airTime: 0, softLanding: false, handL: null, handR: null, bend: 0 });

/** Where the hands go for each gesture. Anybody can do them. */
export function gesturing(s: PlayerState, g: Gesture | 'talk', k: number, t: number, at: P3 | null) {
  const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), st = s.sentado ?? 0, hand = (side: 1 | -1, x: number, y: number, z: number): P3 => { const lx = x * side; y -= 0.36 * st; z -= 0.36 * st; return [s.x + lx * cy + z * sy, s.y + y * k, s.z - lx * sy + z * cy]; };
  if (g === 'point' && at) { const dx = at[0] - s.x, dy = at[1] - s.y - 1.35, dz = at[2] - s.z, l = Math.hypot(dx, dy, dz) || 1; s.handR = [s.x + (dx / l) * 0.62, s.y + 1.35 * k + (dy / l) * 0.6, s.z + (dz / l) * 0.62]; }
  else if (g === 'facepalm') { s.handR = hand(-1, 0.03, 1.6, 0.15); s.handL = hand(1, 0.02, 1.12, 0.26); }
  else if (g === 'shrug') { s.handL = hand(1, 0.42, 1.18, 0.24); s.handR = hand(-1, 0.42, 1.18, 0.24); }
  else if (g === 'hail') s.handR = hand(-1, 0.24, 1.33, 0.33);
  else if (g === 'cross') { s.handL = hand(1, -0.1, 1.17, 0.25); s.handR = hand(-1, -0.1, 1.2, 0.28); }
  else if (g === 'clap') { const c = 0.05 + Math.abs(Math.sin(t * 9)) * 0.13; s.handL = hand(1, c, 1.25, 0.34); s.handR = hand(-1, c, 1.25, 0.34); }
  else if (g === 'wave') s.handR = hand(-1, 0.32 + Math.sin(t * 9) * 0.12, 1.82, 0.14);
  else if (g === 'cheer') { s.handL = hand(1, 0.28, 1.88 + Math.sin(t * 10) * 0.06, 0.1); s.handR = hand(-1, 0.28, 1.88 + Math.sin(t * 10 + 1) * 0.06, 0.1); }
  else if (g === 'work') { s.handL = hand(1, 0.14, 0.78 + Math.sin(t * 7) * 0.07, 0.42); s.handR = hand(-1, 0.14, 0.78 - Math.sin(t * 7) * 0.07, 0.42); }
  else if (g === 'llama') s.handR = hand(-1, 0.165, 1.43, 0.1);
  else if (g === 'da') s.handR = hand(-1, 0.05, 1.16, 0.46);
  else if (g === 'explica') { const o = Math.sin(t * 2.9) * 0.07; s.handL = hand(1, 0.2 + o, 1.12 + Math.sin(t * 4.1) * 0.05, 0.34); s.handR = hand(-1, 0.2 + o, 1.12 + Math.cos(t * 3.7) * 0.05, 0.34); }
  else if (g === 'pecho') s.handR = hand(-1, -0.04, 1.22 + Math.sin(t * 3) * 0.01, 0.17);
  else if (g === 'rasca') s.handR = hand(-1, 0.08, 1.47 + Math.sin(t * 11) * 0.012, -0.03);
  else if (g === 'rie') s.handR = hand(-1, -0.02, 1.02 + Math.sin(t * 8) * 0.012, 0.22);
  else if (g === 'pantalla') { s.handR = hand(-1, 0.05, 1.13, 0.27); s.handL = hand(1, 0.02 + Math.sin(t * 5.3) * 0.012, 1.15 + Math.sin(t * 7.1) * 0.008, 0.25); }
  else if (g === 'estira') { const f = Math.floor(t / 3.2) % 3, v = Math.sin(t * 1.4) * 0.04; if (f === 0) { s.handL = hand(1, 0.1 + v, 2.0, 0.02); s.handR = hand(-1, 0.1 - v, 2.0, 0.02); } else if (f === 1) { s.handR = hand(-1, -0.3, 1.34 + v, 0.24); s.handL = hand(1, -0.06, 1.32, 0.3); } else { s.handL = hand(1, 0.2, 0.98, 0.02); s.handR = hand(-1, 0.2, 0.98, 0.02); } }
  else if (g === 'toca' && at) { const dx = at[0] - s.x, dz = at[2] - s.z, l = Math.hypot(dx, dz) || 1, r = Math.min(0.56, l - 0.12); s.handR = [s.x + (dx / l) * r, s.y + 1.28 * k, s.z + (dz / l) * r]; }
  else if (g === 'bolsillo') { s.handL = hand(1, 0.19, 0.9, 0.06); s.handR = hand(-1, 0.19, 0.9, 0.06); }
  else if (g === 'cadera') { s.handL = hand(1, 0.22, 1.02, 0.0); s.handR = hand(-1, 0.22, 1.02, 0.0); }
  else if (g === 'junta') { s.handL = hand(1, 0.03, 0.92, 0.2); s.handR = hand(-1, 0.03, 0.94, 0.22); }
  else if (g === 'rechaza') { s.handR = hand(-1, 0.06 + Math.sin(t * 6.5) * 0.05, 1.24, 0.4); s.handL = hand(1, 0.17, 1.02, 0.24); }
  else if (g === 'arriba') { const v = Math.sin(t * 3.1) * 0.012; s.handL = hand(1, 0.34, 1.47 + v, 0.2); s.handR = hand(-1, 0.34, 1.47 - v, 0.2); }
  else if (g === 'atras') { s.handL = hand(1, 0.05, 0.98, -0.21); s.handR = hand(-1, 0.03, 0.95, -0.22); }
  else if (g === 'guardia') { const v = Math.sin(t * 4.3) * 0.015; s.handL = hand(1, 0.1, 1.34 + v, 0.33); s.handR = hand(-1, 0.13, 1.29 - v, 0.25); }
  else if (g === 'empuja') { s.handL = hand(1, 0.13, 1.25, 0.56); s.handR = hand(-1, 0.13, 1.25, 0.56); }
  else if (g === 'agarra' && at) { s.handR = [...at]; s.handL = hand(1, 0.2, 1.05, 0.28); }
  else if (g === 'talk') { s.handR = hand(-1, 0.24 + Math.sin(t * 2.3) * 0.06, 1.1 + Math.sin(t * 3.7) * 0.08, 0.32); }
}

/** La mano de cada gesto: hacia dónde mira la palma, hacia dónde van los dedos y cuánto se cierran. `x` hacia fuera del cuerpo, `y` arriba, `z` delante. */
type Mano = [n: P3, u: P3, curl: number, indice?: number];
const ARRIBA: Mano = [[0, 0, 1], [0.12, 1, 0], 0.16], OFRECE: Mano = [[-0.15, 1, 0], [-0.1, 0.1, 1], 0.38], ABIERTA: Mano = [[-0.55, 0.8, 0.05], [0.12, 0.25, 1], 0.34], PUÑO: Mano = [[-1, -0.1, 0], [-0.25, 0.65, 0.75], 1.5];
const MANOS: Partial<Record<Gesture | 'talk', { L?: Mano; R?: Mano }>> = {
  arriba: { L: ARRIBA, R: ARRIBA }, wave: { R: ARRIBA }, rechaza: { R: [[0, -0.1, 1], [0.1, 1, 0.1], 0.12], L: ABIERTA }, empuja: { L: [[0, 0, 1], [0.1, 1, 0.1], 0.2], R: [[0, 0, 1], [0.1, 1, 0.1], 0.2] },
  da: { R: OFRECE }, shrug: { L: [[-0.1, 1, 0], [0.6, 0.1, 0.8], 0.3], R: [[-0.1, 1, 0], [0.6, 0.1, 0.8], 0.3] }, explica: { L: ABIERTA, R: ABIERTA }, talk: { L: ABIERTA, R: ABIERTA }, hail: { R: [[-1, 0, 0.1], [0, 0.55, 0.85], 0.22] },
  estrecha: { R: [[-1, 0.06, 0], [-0.05, 0.05, 1], 0.5] },
  pecho: { R: [[0, 0, -1], [-0.9, 0.35, 0], 0.22] }, guardia: { L: PUÑO, R: PUÑO }, llama: { R: [[-1, 0, 0], [0, 0.85, 0.45], 0.95] },
};
const _z = new THREE.Vector3();
/** Lleva las manos de un cuerpo a la forma del gesto, poco a poco. Devuelve si queda algo que soltar. */
export function posaManos(c: CrewModel, mias: Partial<Record<'L' | 'R', Palma>>, g: Gesture | 'talk', s: PlayerState, at: P3 | null, dt: number) {
  for (const l of ['L', 'R'] as const) {
    const m = l === 'L' ? 1 : -1, hay = l === 'L' ? s.handL : s.handR; let M = hay ? MANOS[g]?.[l] : undefined; let p = mias[l]; if (c.palma[l] && c.palma[l] !== p) continue;
    if (g === 'point' && l === 'R' && at && hay) { const dx = at[0] - s.x, dz = at[2] - s.z, cy = Math.cos(s.yaw), sy = Math.sin(s.yaw); M = [[0, -1, 0.1], [-(dx * cy - dz * sy), at[1] - s.y - 1.35, dx * sy + dz * cy], 1.35, 0.08]; }
    if (!M) { if (p && (p.k -= dt * 5) <= 0) { delete mias[l]; if (c.palma[l] === p) c.palma[l] = null; } continue; }
    if (!p) { p = mias[l] = { n: new THREE.Vector3(m * M[0][0], M[0][1], M[0][2]), u: new THREE.Vector3(m * M[1][0], M[1][1], M[1][2]), curl: M[2], k: 0 }; } const e = Math.min(1, dt * 9); p.n.lerp(_z.set(m * M[0][0], M[0][1], M[0][2]), e); p.u.lerp(_z.set(m * M[1][0], M[1][1], M[1][2]), e); p.curl += (M[2] - p.curl) * e; p.indice = M[3]; p.k = Math.min(1, p.k + dt * 5); c.palma[l] = p;
  }
}

/** Alguien del pueblo: el mismo esqueleto y el mismo andar que quien juega, con la cabeza más sencilla. */
/** El móvil pegado a la oreja derecha, inclinado hacia la boca. */
export function alOido(o: THREE.Object3D, m: CrewModel, s: { x: number; y: number; z: number; yaw: number }) { const h = m.joint.head, c = Math.cos(s.yaw), q = Math.sin(s.yaw), x = h.x - 0.096, y = h.y + 0.055, z = h.z + 0.022; o.position.set(s.x + x * c + z * q, s.y + y, s.z - x * q + z * c); o.rotation.set(0, s.yaw + Math.PI / 2, 0.42, 'YXZ'); }
/** El móvil en la mano, a la altura del pecho y vuelto hacia la cara. */
export function enMano(o: THREE.Object3D, m: CrewModel, s: { x: number; y: number; z: number; yaw: number }) { const h = m.joint.f31R ?? m.joint.handR, c = Math.cos(s.yaw), q = Math.sin(s.yaw), x = h.x + 0.02, y = h.y + 0.035, z = h.z + 0.01; o.position.set(s.x + x * c + z * q, s.y + y, s.z - x * q + z * c); o.rotation.set(-0.55, s.yaw + Math.PI, 0, 'YXZ'); }
const BOLA = new RAPIER.Ball(0.24);
export class Actor {
  s = blank(); model: CrewModel; cara: Cara; anim: Animator; fx: ReturnType<typeof dressCrew>; prop: THREE.Object3D | null = null; private body: RAPIER.RigidBody; private path: { x: number; z: number; run: boolean; then?: () => void } | null = null; private look: { x: number; z: number } | null = null; private gest: Gesture = ''; private gestT = 0; private at: P3 | null = null; private t = Math.random() * 9; private talk = 0; private scale: number; visible = true; /** baila: en qué pulso va la música y con qué estilo */ baile: { t: number; k: number } | null = null; /** pisa lo que haya debajo, en vez de quedarse a una altura */ suelo = false; private pie = 0; private pieY = 0; /** lo que recibe su cuerpo: golpes, caídas, heridas */ golpe: Cuerpo; /** 0 de pie, 1 en cuclillas */ agacha = 0; /** quiere estar sentado */ sentado = false; /** cómo se queda cuando no hace nada con las manos */ postura: Gesture = ''; /** cuánto mueve las manos al hablar, de 0 a 1.4 */ brio = 0.8; /** a dónde miran los ojos y la cabeza, aunque el cuerpo apunte a otro lado */ ojos: { x: number; z: number; y?: number } | null = null; /** más o menos deprisa que de costumbre */ prisa = 1; /** cruza un umbral: no esquiva nada */ ciego = false; /** segundos queriendo andar sin conseguirlo */ atasco = 0; private mano = 0; private manoT = 0; private nod = 0; private nodT = 0; private nodK: 'asiente' | 'niega' | 'rie' | '' = ''; private roce = { x: 0, z: 0, t: 0 }; /** adónde alarga las manos cuando coge, mira o da algo; manda sobre cualquier gesto */ tiende: P3 | null = null; tiendeL: P3 | null = null; /** cuánto agacha la cabeza para mirar lo que tiene en la mano */ baja = 0; private cabN: [number, number, number] = [0, 0, 0];
  /** Toda la gente que hay alrededor, para no chocar. Lo rellena quien mueve la calle. */ static entorno: { x: number; z: number; vx: number; vz: number }[] = []; /** manos a la cabeza, de 0 a 1 */ miedo = 0; private temor = 0; paso = 1;
  constructor(public id: string, scene: THREE.Group, tex: Record<string, THREE.Texture>, private ph: Physics, hair = PEOPLE[id as PersonId]?.hair ?? 0.6) {
    this.fx = dressCrew(scene, tex, hair); this.cara = new Cara(scene); this.model = new CrewModel(scene); this.scale = this.model.rest.head.y / 1.54; this.anim = new Animator(this.model, () => this.s.y); this.golpe = new Cuerpo(this.model, ph); this.golpe.onPie = () => { if (this.s.mode === 'recover') this.s.mode = 'ground'; };
    this.body = ph.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()); ph.world.createCollider(RAPIER.ColliderDesc.capsule(0.55, 0.27).setCollisionGroups(groups(G.PROP, G.PLAYER | G.PROP | G.SOFT)), this.body);
  }
  put(x: number, y: number, z: number, yaw: number) { Object.assign(this.s, { x, y, z, yaw, speed: 0 }); this.path = null; this.cola = []; this.look = null; this.gest = ''; this.pieY = y; this.golpe.reinicia(); this.agacha = this.miedo = this.temor = 0; this.s.agacha = 0; this.s.sentado = 0; this.sentado = false; this.ojos = null; this.atasco = 0; this.tiende = this.tiendeL = null; this.baja = 0; this.cara.duerme = false; this.cara.animo = ''; this.s.mode = 'ground'; this.s.handL = this.s.handR = null; this.anim.reset(); this.visible = true; }
  /** en el suelo, o levantándose */ get caido() { return this.golpe.fase === 'suelo' || this.golpe.fase === 'levanta' ? 1 : 0; }
  /** el móvil que saca quien no lleva otro */ static movil: (() => THREE.Object3D) | null = null;
  /** se va de verdad: ni se ve ni se choca con su cuerpo, aunque nadie vuelva a moverlo */
  hide() { this.visible = false; this.body.setTranslation({ x: this.s.x, y: -40, z: this.s.z }, false); this.body.setNextKinematicTranslation({ x: this.s.x, y: -40, z: this.s.z }); if (this.prop) this.prop.visible = false; this.golpe.reinicia(); this.cara.duerme = false; this.path = null; this.cola = []; }
  get cuerpo() { return this.body; }
  private cola: { x: number; z: number }[] = [];
  /** Una ruta entera, esquina a esquina. */
  ruta(p: { x: number; z: number }[], run = false, then?: () => void) { this.cola = p.slice(1); const next = () => { const q = this.cola.shift(); if (q) this.go(q.x, q.z, run, next); else then?.(); }; if (p[0]) this.go(p[0].x, p[0].z, run, next); }
  para() { this.path = null; this.cola = []; }
  /** Al suelo, y luego arriba. */
  cae(vx: number, vz: number) { this.para(); this.gest = ''; this.golpe.derriba(this.s, 0.45, vx, Math.min(3.2, Math.hypot(vx, vz) * 0.32), vz); }
  go(x: number, z: number, run = false, then?: () => void) { this.path = { x, z, run, then }; }
  get busy() { return !!this.path; }
  watch(p: { x: number; z: number } | null) { this.look = p; }
  gesture(g: Gesture, dur = 1.8, at: P3 | null = null) { this.gest = g; this.gestT = dur; this.at = at; }
  /** Habla: con el texto, los labios dicen lo que se lee. */
  speak(sec: number, text = '') { this.talk = sec; this.cara.di(text || 'bla lo me do pa si', sec); }
  get hablando() { return this.talk > 0; }
  /** Solo con la cabeza: un sí, un no, una risa por lo bajo. */
  cabezada(k: 'asiente' | 'niega' | 'rie', dur = 0.9) { this.nodK = k; this.nodT = this.nod = dur; }
  /** Rumbo corregido para no tropezar con nadie ni con nada: mira quién se cruzará y se aparta a tiempo, casi siempre por la derecha. */
  private esquiva(face: number, l: number): [number, number] {
    const s = this.s, fx = Math.sin(face), fz = Math.cos(face); let giro = 0, freno = 1; const v = Math.max(0.6, s.speed);
    for (const o of Actor.entorno) { if (o === (s as unknown)) continue; const dx = o.x - s.x, dz = o.z - s.z, d = Math.hypot(dx, dz); if (d > 3.4 || d < 0.01) continue; const al = dx * fx + dz * fz, la = dx * fz - dz * fx; if (al < -0.15 || l < al - 0.3) continue; const acerca = v - (o.vx * fx + o.vz * fz), T = acerca > 0.15 ? al / acerca : 9; if (T > 2.6) continue; const lt = la + ((o.vx * fz - o.vz * fx) * Math.min(T, 2)) * 0.8, hueco = 0.66 - Math.abs(lt); if (hueco <= 0) continue; const w = Math.min(1, (2.8 - T) / 1.7) * Math.min(1, hueco / 0.4); giro += (lt > -0.06 ? -1 : 1) * w * 0.85; if (d < 0.75 && al > 0.3) freno = Math.min(freno, 0.25); }
    if ((this.roce.t -= 1) <= 0) { this.roce.t = 7; const q = this.ph.world.castShape({ x: s.x, y: s.y + 0.75, z: s.z }, { x: 0, y: 0, z: 0, w: 1 }, { x: fx, y: 0, z: fz }, BOLA, 0, Math.min(1.1, l), true, undefined, groups(G.PLAYER, G.WORLD)); if (q) { const n = q.normal1, lado = n.x * fz - n.z * fx; this.roce.x = (Math.abs(lado) > 0.08 ? Math.sign(lado) : 1) * (1.15 - q.time_of_impact) * 1.25; } else this.roce.x *= 0.4; }
    return [Math.max(-1.25, Math.min(1.25, giro + this.roce.x)), freno];
  }
  calla() { this.talk = 0; this.cara.calla(); }

  tick(dt: number, player: { x: number; z: number; y?: number }) {
    const s = this.s; this.t += dt; this.talk -= dt; let want = 0, face = s.yaw; s.modeTime += dt; if (this.suelo && !this.ciego && ++this.pie % 5 === 0) { const h = this.ph.world.castRay(new RAPIER.Ray({ x: s.x, y: s.y + 0.6, z: s.z }, { x: 0, y: -1, z: 0 }), 2.4, true, undefined, groups(G.PLAYER, G.WORLD)); if (h) this.pieY = s.y + 0.6 - h.timeOfImpact; } if (this.suelo) s.y += (this.pieY - s.y) * Math.min(1, dt * 10); const G_ = this.golpe, antes = G_.fase; G_.tick(dt, s); if (antes === 'suelo' && (G_.fase as string) === 'levanta') this.anim.reset();
    if (G_.activo) { this.para(); s.handL = s.handR = null; s.bend = 0; this.gestT = 0; this.cara.duerme = G_.fase === 'suelo' && G_.queda && G_.t > 1.2; this.cara.animo = 'dolor'; s.agacha = G_.fase === 'levanta' ? s.agacha : s.agacha * 0.9; if (G_.herida === 'brazo' || G_.herida === 'tronco') this.tapaHerida(); this.body.setNextKinematicTranslation({ x: s.x, y: this.visible ? s.y + (G_.fase === 'tambalea' ? 0.84 : -0.6) : -40, z: s.z }); return; }
    if (antes) this.cara.animo = 'dolor'; s.agacha += (this.agacha - s.agacha) * Math.min(1, dt * 8); if (s.agacha < 0.004) s.agacha = 0; { const q = this.sentado ? 1 : 0, a = s.sentado ?? 0; s.sentado = a < q ? Math.min(1, a + dt / 1.15) : Math.max(0, a - dt / 1.0); } this.temor += (this.miedo - this.temor) * Math.min(1, dt * 9);
    if (this.path && (s.sentado ?? 0) > 0.03) { this.sentado = false; } else if (this.path) { const dx = this.path.x - s.x, dz = this.path.z - s.z, l = Math.hypot(dx, dz); if (l < (this.cola.length ? 0.5 : 0.12)) { const f = this.path.then; this.path = null; f?.(); } else { face = Math.atan2(dx, dz); want = Math.min((this.path.run ? 4.6 : 1.45 * this.paso * this.prisa) * (1 - G_.cojea * 0.5) * (1 - G_.dolor * 0.2), this.cola.length ? 9 : l * 3 + 0.3); const px = player.x - s.x, pz = player.z - s.z, pl = Math.hypot(px, pz); if (this.suelo && !this.ciego) { const [g, k] = this.esquiva(face, l); face += g; want *= k; } if (pl < 2.2 && l > pl && pl > 0.01) { const ve = Math.atan2(px, pz), cono = Math.asin(Math.min(1, 0.86 / pl)), e = wrap(face - ve); if (Math.abs(e) < cono) { this.rodea ||= e >= 0 ? 1 : -1; face = ve + cono * this.rodea; } else this.rodea = 0; } else this.rodea = 0; this.atasco = s.speed < 0.25 ? this.atasco + dt : 0; } }
    else if (this.look && !(s.sentado! > 0.02)) face = Math.atan2(this.look.x - s.x, this.look.z - s.z);
    const err = wrap(face - s.yaw), turn = Math.max(-4, Math.min(4, Math.abs(err) > 0.1 || want ? err * 6 : 0)); s.yawRate += (turn - s.yawRate) * Math.min(1, dt * 14); s.yaw = wrap(s.yaw + s.yawRate * dt); if (Math.abs(err) > 1.2) want *= 0.2; const old = s.speed; s.speed += Math.max(-7 * dt, Math.min(5 * dt, want - s.speed)); if (s.speed < 0.02 && !want) s.speed = 0; s.accel = (s.speed - old) / dt;
    s.vx = Math.sin(s.yaw) * s.speed; s.vz = Math.cos(s.yaw) * s.speed; s.x += s.vx * dt; s.z += s.vz * dt; const pl = Math.hypot(player.x - s.x, player.z - s.z); /* quien anda nunca empuja: si te tiene delante, resbala por tu costado */ if (pl > 0.01 && Math.abs((player.y ?? s.y) - s.y) < 1.5) { const R = s.speed > 0.1 ? 0.72 : 0.5, k = s.speed > 0.1 ? 1 : 0.3; if (pl < R) { s.x -= ((player.x - s.x) / pl) * Math.min(0.05, (R - pl) * k); s.z -= ((player.z - s.z) / pl) * Math.min(0.05, (R - pl) * k); } }
    this.body.setNextKinematicTranslation({ x: s.x, y: this.visible ? s.y + 0.84 : -40, z: s.z });
    const L = this.ojos ?? this.look ?? player; s.lookYaw = Math.atan2(L.x - s.x, L.z - s.z); s.lookPitch = this.talk > 0 ? 0.05 + Math.sin(this.t * 7.3) * 0.07 + Math.sin(this.t * 3.1) * 0.05 : this.gest === 'facepalm' ? -0.4 : 0;
    this.cabea(dt); this.gestT -= dt; const g = this.gestT > 0 ? this.gest : this.talk > 0 ? 'talk' : !this.path && s.speed < 0.2 ? this.postura : ''; const t = this.t; s.bend = g === 'work' ? 0.8 : 0;
    s.handL = s.handR = null;
    if (g === 'talk' && this.suelo) this.manotea(dt, t); else if ((s.sentado ?? 0) > 0.6 && !/^(pantalla|llama|wave|hail|explica|pecho|point|shrug)$/.test(g)) { s.handL = this.punto(0.13, 0.66, -0.06); s.handR = this.punto(-0.13, 0.66, -0.03); } else gesturing(s, g, this.scale * (1 - (s.sentado ?? 0) * 0.27), t, this.at); if ((s.sentado ?? 0) > 0.6) for (const h of [s.handL, s.handR]) if (h && /^(pantalla|explica|pecho|talk|llama)$/.test(g)) { h[0] -= Math.sin(s.yaw) * 0.36; h[2] -= Math.cos(s.yaw) * 0.36; } if (this.temor > 0.08) this.cabeza(t); else if (!g && G_.dolor > 0.12) this.tapaHerida(); if (this.baile && !this.path && s.speed < 0.15 && !this.sentado && this.talk <= 0) this.baila(); if (this.tiende) s.handR = this.tiende; if (this.tiendeL) s.handL = this.tiendeL; if (this.visible) posaManos(this.model, this.manos, this.tiende || this.tiendeL ? this.palma || (g === 'guardia' ? g : '') : this.temor > 0.08 ? '' : g, s, this.at, dt);
  }
  /** Bailar al compás: rodillas, hombros y brazos van con el pulso; cada estilo, a lo suyo. */
  private baila() {
    const s = this.s, { t, k } = this.baile!, P = Math.PI, g = Math.abs(Math.sin(t * P)), m = Math.sin(t * P), e = Math.sin(t * P / 2), S = this.scale, y = (v: number) => v * S - s.agacha * 0.22, w = Math.floor(t / 8 + k) % 3; s.agacha = (0.16 - g * 0.12) * (k % 2 ? 1.2 : 0.9); s.cab = [0.05 - g * 0.13, e * 0.12, m * 0.07]; s.yaw = wrap(this.rumbo + e * 0.24);
    if (k % 4 === 0) { const a = w === 2 ? 0.5 : 0; s.handL = this.punto(0.3 + m * 0.05, y(1.1 + a + g * 0.14), 0.26); s.handR = this.punto(-0.3 + m * 0.05, y(1.1 + a + (1 - g) * 0.14), 0.26); }
    else if (k % 4 === 1) { const u = m > 0; s.handL = this.punto(0.26, y(u ? 1.62 + g * 0.12 : 1.02), u ? 0.16 : 0.24); s.handR = this.punto(-0.26, y(u ? 1.02 : 1.62 + g * 0.12), u ? 0.24 : 0.16); }
    else if (k % 4 === 2) { const c = t * P; s.handL = this.punto(0.14 + Math.cos(c) * 0.13, y(1.14 + Math.sin(c) * 0.1), 0.32); s.handR = this.punto(-0.14 - Math.cos(c + 1.6) * 0.13, y(1.14 + Math.sin(c + 1.6) * 0.1), 0.32); }
    else { s.handL = this.punto(0.34 - g * 0.1, y(0.98 + g * 0.06), 0.12 + m * 0.16); s.handR = w === 1 ? this.punto(-0.18, y(1.72 + g * 0.1), 0.12) : this.punto(-0.34 + g * 0.1, y(0.98 + g * 0.06), 0.12 - m * 0.16); }
  }
  /** hacia dónde baila */ rumbo = 0;
  /** Las manos de quien habla: cada frase, a su manera, y según lo expresivo que sea. */
  private manotea(dt: number, t: number) {
    if ((this.manoT -= dt) <= 0) { this.manoT = 0.9 + Math.random() * 1.7; const r = Math.random(); this.mano = r < 0.22 - this.brio * 0.16 + 0.1 ? 0 : 1 + Math.floor(Math.random() * 4); } const s = this.s, b = this.brio, k = this.scale * (1 - (s.sentado ?? 0) * 0.27), y = (v: number) => v * k, P_ = (x: number, h: number, z: number) => this.punto(x, y(h), z);
    if (this.mano === 0) { const p = this.postura; if (p) gesturing(s, p, k, t, null); } else if (this.mano === 1) s.handR = P_(-0.24 - Math.sin(t * 2.3) * 0.07 * b, 1.06 + Math.sin(t * 3.7) * 0.09 * b, 0.3); else if (this.mano === 2) { const o = Math.sin(t * 2.6) * 0.08 * b; s.handL = P_(0.19 + o, 1.06 + Math.sin(t * 4.3) * 0.06 * b, 0.32); s.handR = P_(-0.19 - o, 1.06 + Math.cos(t * 3.9) * 0.06 * b, 0.32); } else if (this.mano === 3) { const c = Math.max(0, Math.sin(t * 5)) * 0.1 * b; s.handR = P_(-0.13, 1.16 - c, 0.34); s.handL = P_(0.12, 1.0, 0.27); } else s.handL = P_(0.25 + Math.sin(t * 2.1) * 0.06 * b, 1.04 + Math.sin(t * 3.3) * 0.07 * b, 0.28);
  }
  /** Asentir, negar y el vaivén de la cabeza al hablar o escuchar. */
  private cabea(dt: number) { const s = this.s, c = this.cabN, t = this.t; let p = 0, y = 0, r = 0; if (this.nodT > 0) { this.nodT -= dt; const u = Math.sin(Math.PI * Math.max(0, Math.min(1, this.nodT / this.nod))); if (this.nodK === 'asiente') p = Math.sin(this.nodT * 13) * 0.13 * u + 0.05 * u; else if (this.nodK === 'niega') y = Math.sin(this.nodT * 12) * 0.2 * u; else { p = -0.1 * u + Math.sin(this.nodT * 20) * 0.03 * u; r = 0.05 * u; } } if (this.talk > 0) { p += Math.sin(t * 5.1) * 0.03 * this.brio; r += Math.sin(t * 1.7) * 0.05 * this.brio; y += Math.sin(t * 1.1) * 0.05; } else r += Math.sin(t * 0.33) * 0.02; const k = Math.min(1, dt * 16); c[0] += (p - c[0]) * k; c[1] += (y - c[1]) * k; c[2] += (r - c[2]) * k; if (this.gestT > 0 ? this.gest === 'pantalla' : this.postura === 'pantalla' && !this.path && this.talk <= 0) c[0] += (0.42 - c[0]) * Math.min(1, dt * 5); if (this.baja && this.talk <= 0) c[0] += (this.baja - c[0]) * Math.min(1, dt * 7); s.cab = c; }
  /** Un punto alrededor de su cuerpo, a su altura y esté de pie o sentado. */ lugar(x: number, y: number, z: number): P3 { const k = this.s.sentado ?? 0; return this.punto(x, y * this.scale - 0.36 * k, z - 0.36 * k); }
  /** un punto del cuerpo, en el mundo */ private punto(x: number, y: number, z: number): P3 { const s = this.s, c = Math.cos(s.yaw), q = Math.sin(s.yaw); return [s.x + x * c + z * q, s.y + y, s.z - x * q + z * c]; }
  /** Las manos a la cabeza, temblando un poco. */
  private cabeza(t: number) { const h = this.model.joint.head, s = this.s, k = Math.min(1, this.temor), v = Math.sin(t * 23) * 0.004, y = h.y - (1 - k) * 0.32; s.handL = this.punto(h.x + 0.1 + (1 - k) * 0.1, y + 0.05 + v, h.z + 0.07 + (1 - k) * 0.16); s.handR = this.punto(h.x - 0.1 - (1 - k) * 0.1, y + 0.02 - v, h.z + 0.09 + (1 - k) * 0.16); }
  /** La mano buena va a donde duele. */
  private manos: Partial<Record<'L' | 'R', Palma>> = {}; /** cómo va la mano que tiende algo */ palma: Gesture = '';
  /** por qué lado te está rodeando */ private rodea = 0;
  private tapaHerida() { const G_ = this.golpe, J = this.model.joint, l = G_.lado; if (G_.herida === 'brazo') { const a = J[l > 0 ? 'upperarmL' : 'upperarmR'], b = J[l > 0 ? 'forearmL' : 'forearmR']; const p = this.punto((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2 + 0.06); if (l > 0) this.s.handR = p; else this.s.handL = p; } else if (G_.herida === 'tronco') { const a = J.spine2; this.s.handR = this.punto(a.x - 0.02 + l * 0.04, a.y - 0.02, a.z + 0.16); if (G_.dolor > 0.6) this.s.handL = this.punto(a.x + 0.05, a.y - 0.07, a.z + 0.17); } }
  draw(dt: number, ambient: number, state: PlayerState = this.s) {
    this.model.root.visible = this.visible; if (!this.visible) { if (this.prop) this.prop.visible = false; return; } { const L = this.ojos ?? this.look, f = L && Math.hypot(L.x - state.x, L.z - state.z) < 6 ? wrap(Math.atan2(L.x - state.x, L.z - state.z) - state.yaw) : 0; this.cara.mira.x = Math.max(-0.7, Math.min(0.7, f * 0.9)); this.cara.update(dt); } this.golpe.ritmo(this.anim.phase, state.speed); this.anim.update(state, dt); if (state === this.s) this.golpe.pinta(state); this.model.root.position.set(state.x, state.y, state.z); this.model.root.rotation.y = state.yaw; this.fx.setAmbient(ambient * 0.85);
    if (!this.prop && this.suelo && (this.gest === 'llama' || this.gest === 'pantalla' || this.postura === 'pantalla')) this.prop = Actor.movil?.() ?? null;
    if (this.prop) { const g = this.gestT > 0 ? this.gest : this.talk <= 0 && !this.path && state.speed < 0.2 ? this.postura : ''; this.prop.visible = g === 'llama' || g === 'pantalla'; if (g === 'llama') alOido(this.prop, this.model, state); else if (g === 'pantalla') enMano(this.prop, this.model, state);  }
  }
}
/** Cada persona se carga una sola vez, la primera vez que aparece. */
export async function invite(ph: Physics, scene: THREE.Object3D, out: Partial<Record<PersonId, Actor>>, ids: PersonId[]) {
  await Promise.all(ids.filter((id) => !out[id]).map(async (id) => { const { scene: s, tex } = await loadCast(PEOPLE[id].asset); if (out[id]) return; const a = out[id] = new Actor(id, s, tex, ph); a.hide(); a.model.root.visible = false; scene.add(a.model.root); }));
}

/** Gente de la calle: pocas caras, muchos cuerpos. Cada modelo se carga una vez y se copia. */
const caras = new Map<string, Promise<{ scene: THREE.Group; tex: Record<string, THREE.Texture> }>>();
/** Solo la figura, sin cuerpo ni paso: para sentarla donde haga falta. */
export async function figura(i: number) { const asset = 'conductor' + (i % 4); let p = caras.get(asset); if (!p) caras.set(asset, (p = loadCast(asset))); const { scene, tex } = await p, c = clone(scene) as THREE.Group; dressCrew(c, tex, 0.6); return new CrewModel(c); }
export async function paseante(i: number, ph: Physics, scene: THREE.Object3D) { const asset = 'paseante' + (i % 6); let p = caras.get(asset); if (!p) caras.set(asset, (p = loadCast(asset))); const { scene: s, tex } = await p, a = new Actor(asset, clone(s) as THREE.Group, tex, ph, [0.6, 0.8, 1.3, 0.35, 0.4, 1.4][i % 6]); a.suelo = true; a.hide(); a.model.root.visible = false; scene.add(a.model.root); return a; }
