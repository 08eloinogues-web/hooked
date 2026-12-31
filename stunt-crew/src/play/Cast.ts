import * as THREE from 'three/webgpu';
import { Cuerpo } from './Cuerpo';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { G, Physics, RAPIER, groups } from '../physics/Physics';
import { Animator } from '../player/Animator';
import { Cara } from '../player/Cara';
import { CrewModel } from '../player/CrewModel';
import { dressCrew } from '../player/crewMaterials';
import type { P3, PlayerState } from '../player/PlayerController';
import type { PersonId } from '../org/catalog';
import { loadCast } from '../world/assets';

/** Los papeles de un trabajo: quien lo encarga y dos que ayudan. */
export type Who = 'teo' | 'julia';
export const PEOPLE: Record<PersonId, { asset: string; hair: number }> = {
  rafa: { asset: 'rafa', hair: 0.6 }, rueda: { asset: 'rueda', hair: 0.45 }, teo: { asset: 'teo', hair: 0.5 }, julia: { asset: 'julia', hair: 0.5 }, nela: { asset: 'nela', hair: 0.35 }, paco: { asset: 'paco', hair: 0.6 }, encarna: { asset: 'encarna', hair: 0.4 }, remedios: { asset: 'remedios', hair: 1.5 }, conde: { asset: 'conde', hair: 1.3 }, nuri: { asset: 'nuri', hair: 0.8 }, gaspar: { asset: 'gaspar', hair: 1.2 }, lumbreras: { asset: 'lumbreras', hair: 0.5 }, ledesma: { asset: 'ledesma', hair: 0.55 },
  tono: { asset: 'tono', hair: 0.6 }, amparo: { asset: 'amparo', hair: 0.9 }, iker: { asset: 'iker', hair: 0.5 }, yoli: { asset: 'yoli', hair: 0.6 }, bruno: { asset: 'bruno', hair: 0.5 }, salva: { asset: 'salva', hair: 1.1 }, marga: { asset: 'marga', hair: 0.6 }, samir: { asset: 'samir', hair: 0.7 },
};
export type Gesture = '' | 'point' | 'facepalm' | 'shrug' | 'hail' | 'cross' | 'clap' | 'wave' | 'cheer' | 'work' | 'llama' | 'da';
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const blank = (): PlayerState => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, yawRate: 0, speed: 0, accel: 0, mode: 'ground', modeTime: 9, landImpact: 0, landCount: 0, jumpCount: 0, agacha: 0, carrying: 0, carryHalf: [0.3, 0.3, 0.3], pushing: 0, shove: 0, lookYaw: 0, lookPitch: 0, airTime: 0, softLanding: false, handL: null, handR: null, bend: 0 });

/** Where the hands go for each gesture. Anybody can do them. */
export function gesturing(s: PlayerState, g: Gesture | 'talk', k: number, t: number, at: P3 | null) {
  const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), hand = (side: 1 | -1, x: number, y: number, z: number): P3 => { const lx = x * side; return [s.x + lx * cy + z * sy, s.y + y * k, s.z - lx * sy + z * cy]; };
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
  else if (g === 'talk') { s.handR = hand(-1, 0.24 + Math.sin(t * 2.3) * 0.06, 1.1 + Math.sin(t * 3.7) * 0.08, 0.32); }
}

/** Alguien del pueblo: el mismo esqueleto y el mismo andar que quien juega, con la cabeza más sencilla. */
/** El móvil pegado a la oreja derecha, inclinado hacia la boca. */
export function alOido(o: THREE.Object3D, m: CrewModel, s: { x: number; y: number; z: number; yaw: number }) { const h = m.joint.head, c = Math.cos(s.yaw), q = Math.sin(s.yaw), x = h.x - 0.096, y = h.y + 0.055, z = h.z + 0.022; o.position.set(s.x + x * c + z * q, s.y + y, s.z - x * q + z * c); o.rotation.set(0, s.yaw + Math.PI / 2, 0.42, 'YXZ'); }
export class Actor {
  s = blank(); model: CrewModel; cara: Cara; anim: Animator; fx: ReturnType<typeof dressCrew>; prop: THREE.Object3D | null = null; private body: RAPIER.RigidBody; private path: { x: number; z: number; run: boolean; then?: () => void } | null = null; private look: { x: number; z: number } | null = null; private gest: Gesture = ''; private gestT = 0; private at: P3 | null = null; private t = Math.random() * 9; private talk = 0; private scale: number; visible = true; /** pisa lo que haya debajo, en vez de quedarse a una altura */ suelo = false; private pie = 0; private pieY = 0; /** lo que recibe su cuerpo: golpes, caídas, heridas */ golpe: Cuerpo; /** 0 de pie, 1 en cuclillas */ agacha = 0; /** manos a la cabeza, de 0 a 1 */ miedo = 0; private temor = 0; paso = 1;
  constructor(public id: string, scene: THREE.Group, tex: Record<string, THREE.Texture>, private ph: Physics, hair = PEOPLE[id as PersonId]?.hair ?? 0.6) {
    this.fx = dressCrew(scene, tex, hair); this.cara = new Cara(scene); this.model = new CrewModel(scene); this.scale = this.model.rest.head.y / 1.54; this.anim = new Animator(this.model, () => this.s.y); this.golpe = new Cuerpo(this.model, ph); this.golpe.onPie = () => { if (this.s.mode === 'recover') this.s.mode = 'ground'; };
    this.body = ph.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()); ph.world.createCollider(RAPIER.ColliderDesc.capsule(0.55, 0.27).setCollisionGroups(groups(G.PROP, G.PLAYER | G.PROP | G.SOFT)), this.body);
  }
  put(x: number, y: number, z: number, yaw: number) { Object.assign(this.s, { x, y, z, yaw, speed: 0 }); this.path = null; this.cola = []; this.look = null; this.gest = ''; this.pieY = y; this.golpe.reinicia(); this.agacha = this.miedo = this.temor = 0; this.s.agacha = 0; this.cara.duerme = false; this.cara.animo = ''; this.s.mode = 'ground'; this.s.handL = this.s.handR = null; this.anim.reset(); this.visible = true; }
  /** en el suelo, o levantándose */ get caido() { return this.golpe.fase === 'suelo' || this.golpe.fase === 'levanta' ? 1 : 0; }
  hide() { this.visible = false; this.golpe.reinicia(); this.cara.duerme = false; this.path = null; this.cola = []; }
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
  calla() { this.talk = 0; this.cara.calla(); }

  tick(dt: number, player: { x: number; z: number }) {
    const s = this.s; this.t += dt; this.talk -= dt; let want = 0, face = s.yaw; s.modeTime += dt; if (this.suelo && ++this.pie % 5 === 0) { const h = this.ph.world.castRay(new RAPIER.Ray({ x: s.x, y: s.y + 0.6, z: s.z }, { x: 0, y: -1, z: 0 }), 2.4, true, undefined, groups(G.PLAYER, G.WORLD)); if (h) this.pieY = s.y + 0.6 - h.timeOfImpact; } if (this.suelo) s.y += (this.pieY - s.y) * Math.min(1, dt * 10); const G_ = this.golpe, antes = G_.fase; G_.tick(dt, s); if (antes === 'suelo' && (G_.fase as string) === 'levanta') this.anim.reset();
    if (G_.activo) { this.para(); s.handL = s.handR = null; s.bend = 0; this.gestT = 0; this.cara.duerme = G_.fase === 'suelo' && G_.queda && G_.t > 1.2; this.cara.animo = 'dolor'; s.agacha = G_.fase === 'levanta' ? s.agacha : s.agacha * 0.9; if (G_.herida === 'brazo' || G_.herida === 'tronco') this.tapaHerida(); this.body.setNextKinematicTranslation({ x: s.x, y: this.visible ? s.y + (G_.fase === 'tambalea' ? 0.84 : -0.6) : -40, z: s.z }); return; }
    if (antes) this.cara.animo = 'dolor'; s.agacha += (this.agacha - s.agacha) * Math.min(1, dt * 8); if (s.agacha < 0.004) s.agacha = 0; this.temor += (this.miedo - this.temor) * Math.min(1, dt * 9);
    if (this.path) { const dx = this.path.x - s.x, dz = this.path.z - s.z, l = Math.hypot(dx, dz); if (l < (this.cola.length ? 0.5 : 0.12)) { const f = this.path.then; this.path = null; f?.(); } else { face = Math.atan2(dx, dz); want = Math.min((this.path.run ? 4.6 : 1.45 * this.paso) * (1 - G_.cojea * 0.5) * (1 - G_.dolor * 0.2), this.cola.length ? 9 : l * 3 + 0.3); const px = player.x - s.x, pz = player.z - s.z, pl = Math.hypot(px, pz); if (pl < 0.9 && (px * dx + pz * dz) / (pl * l) > 0.3) face += 0.8; } }
    else if (this.look) face = Math.atan2(this.look.x - s.x, this.look.z - s.z);
    const err = wrap(face - s.yaw), turn = Math.max(-4, Math.min(4, Math.abs(err) > 0.1 || want ? err * 6 : 0)); s.yawRate += (turn - s.yawRate) * Math.min(1, dt * 14); s.yaw = wrap(s.yaw + s.yawRate * dt); if (Math.abs(err) > 1.2) want *= 0.2; const old = s.speed; s.speed += Math.max(-7 * dt, Math.min(5 * dt, want - s.speed)); if (s.speed < 0.02 && !want) s.speed = 0; s.accel = (s.speed - old) / dt;
    s.vx = Math.sin(s.yaw) * s.speed; s.vz = Math.cos(s.yaw) * s.speed; s.x += s.vx * dt; s.z += s.vz * dt; const pl = Math.hypot(player.x - s.x, player.z - s.z); if (pl < 0.5 && pl > 0.01) { s.x -= ((player.x - s.x) / pl) * (0.5 - pl) * 0.3; s.z -= ((player.z - s.z) / pl) * (0.5 - pl) * 0.3; }
    this.body.setNextKinematicTranslation({ x: s.x, y: this.visible ? s.y + 0.84 : -40, z: s.z });
    const L = this.look ?? player; s.lookYaw = Math.atan2(L.x - s.x, L.z - s.z); s.lookPitch = this.talk > 0 ? 0.05 + Math.sin(this.t * 7.3) * 0.07 + Math.sin(this.t * 3.1) * 0.05 : this.gest === 'facepalm' ? -0.4 : 0;
    this.gestT -= dt; const g = this.gestT > 0 ? this.gest : this.talk > 0 ? 'talk' : ''; const t = this.t; s.bend = g === 'work' ? 0.8 : 0;
    s.handL = s.handR = null;
    gesturing(s, g, this.scale, t, this.at); if (this.temor > 0.08) this.cabeza(t); else if (!g && G_.dolor > 0.12) this.tapaHerida();
  }
  /** un punto del cuerpo, en el mundo */ private punto(x: number, y: number, z: number): P3 { const s = this.s, c = Math.cos(s.yaw), q = Math.sin(s.yaw); return [s.x + x * c + z * q, s.y + y, s.z - x * q + z * c]; }
  /** Las manos a la cabeza, temblando un poco. */
  private cabeza(t: number) { const h = this.model.joint.head, s = this.s, k = Math.min(1, this.temor), v = Math.sin(t * 23) * 0.004, y = h.y - (1 - k) * 0.32; s.handL = this.punto(h.x + 0.1 + (1 - k) * 0.1, y + 0.05 + v, h.z + 0.07 + (1 - k) * 0.16); s.handR = this.punto(h.x - 0.1 - (1 - k) * 0.1, y + 0.02 - v, h.z + 0.09 + (1 - k) * 0.16); }
  /** La mano buena va a donde duele. */
  private tapaHerida() { const G_ = this.golpe, J = this.model.joint, l = G_.lado; if (G_.herida === 'brazo') { const a = J[l > 0 ? 'upperarmL' : 'upperarmR'], b = J[l > 0 ? 'forearmL' : 'forearmR']; const p = this.punto((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2 + 0.06); if (l > 0) this.s.handR = p; else this.s.handL = p; } else if (G_.herida === 'tronco') { const a = J.spine2; this.s.handR = this.punto(a.x - 0.02 + l * 0.04, a.y - 0.02, a.z + 0.16); if (G_.dolor > 0.6) this.s.handL = this.punto(a.x + 0.05, a.y - 0.07, a.z + 0.17); } }
  draw(dt: number, ambient: number, state: PlayerState = this.s) {
    this.model.root.visible = this.visible; if (!this.visible) { if (this.prop) this.prop.visible = false; return; } { const L = this.look, f = L && Math.hypot(L.x - state.x, L.z - state.z) < 6 ? wrap(Math.atan2(L.x - state.x, L.z - state.z) - state.yaw) : 0; this.cara.mira.x = Math.max(-0.7, Math.min(0.7, f * 0.9)); this.cara.update(dt); } this.golpe.ritmo(this.anim.phase, state.speed); this.anim.update(state, dt); if (state === this.s) this.golpe.pinta(state); this.model.root.position.set(state.x, state.y, state.z); this.model.root.rotation.y = state.yaw; this.fx.setAmbient(ambient * 0.85);
    if (this.prop) { const on = this.gestT > 0 && this.gest === 'llama'; this.prop.visible = on; if (on) alOido(this.prop, this.model, state);  }
  }
}
/** Cada persona se carga una sola vez, la primera vez que aparece. */
export async function invite(ph: Physics, scene: THREE.Object3D, out: Partial<Record<PersonId, Actor>>, ids: PersonId[]) {
  await Promise.all(ids.filter((id) => !out[id]).map(async (id) => { const { scene: s, tex } = await loadCast(PEOPLE[id].asset); if (out[id]) return; const a = out[id] = new Actor(id, s, tex, ph); a.hide(); a.model.root.visible = false; scene.add(a.model.root); }));
}

/** Gente de la calle: pocas caras, muchos cuerpos. Cada modelo se carga una vez y se copia. */
const caras = new Map<string, Promise<{ scene: THREE.Group; tex: Record<string, THREE.Texture> }>>();
/** Solo la figura, sin cuerpo ni paso: para sentarla donde haga falta. */
export async function figura(i: number) { const asset = 'paseante' + (i % 6); let p = caras.get(asset); if (!p) caras.set(asset, (p = loadCast(asset))); const { scene, tex } = await p, c = clone(scene) as THREE.Group; dressCrew(c, tex, 0.6); return new CrewModel(c); }
export async function paseante(i: number, ph: Physics, scene: THREE.Object3D) { const asset = 'paseante' + (i % 6); let p = caras.get(asset); if (!p) caras.set(asset, (p = loadCast(asset))); const { scene: s, tex } = await p, a = new Actor(asset, clone(s) as THREE.Group, tex, ph, [0.6, 0.8, 1.3, 0.35, 0.4, 1.4][i % 6]); a.suelo = true; a.hide(); a.model.root.visible = false; scene.add(a.model.root); return a; }
