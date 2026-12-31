import * as THREE from 'three/webgpu';
import { G, Physics, RAPIER, groups } from '../physics/Physics';
import { Animator } from '../player/Animator';
import { CrewModel } from '../player/CrewModel';
import { dressCrew } from '../player/crewMaterials';
import type { P3, PlayerState } from '../player/PlayerController';
import type { PersonId } from '../org/catalog';
import { loadCast } from '../world/assets';

/** Los tres que siempre están. El resto llega cuando hace falta. */
export type Who = 'mara' | 'teo' | 'dov';
export const PEOPLE: Record<PersonId, { asset: string; hair: number }> = {
  mara: { asset: 'director', hair: 0.55 }, teo: { asset: 'assistant', hair: 0.5 }, dov: { asset: 'grip', hair: 0.6 }, nela: { asset: 'nela', hair: 0.35 }, paco: { asset: 'paco', hair: 0.6 }, encarna: { asset: 'encarna', hair: 0.4 }, remedios: { asset: 'remedios', hair: 1.5 }, conde: { asset: 'conde', hair: 1.3 }, nuri: { asset: 'nuri', hair: 0.8 }, gaspar: { asset: 'gaspar', hair: 1.2 }, lumbreras: { asset: 'lumbreras', hair: 0.5 }, ledesma: { asset: 'ledesma', hair: 0.55 },
};
export type Gesture = '' | 'point' | 'facepalm' | 'shrug' | 'hail' | 'cross' | 'clap' | 'wave' | 'cheer' | 'work';
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const blank = (): PlayerState => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, yawRate: 0, speed: 0, accel: 0, mode: 'ground', modeTime: 9, landImpact: 0, landCount: 0, jumpCount: 0, carrying: 0, carryHalf: [0.3, 0.3, 0.3], pushing: 0, shove: 0, lookYaw: 0, lookPitch: 0, airTime: 0, softLanding: false, handL: null, handR: null, bend: 0 });

/** Where the hands go for each gesture. Anybody can do them. */
export function gesturing(s: PlayerState, g: Gesture | 'talk', k: number, t: number, at: P3 | null) {
  const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), hand = (side: 1 | -1, x: number, y: number, z: number): P3 => { const lx = x * side; return [s.x + lx * cy + z * sy, s.y + y * k, s.z - lx * sy + z * cy]; };
  if (g === 'point' && at) { const dx = at[0] - s.x, dy = at[1] - s.y - 1.35, dz = at[2] - s.z, l = Math.hypot(dx, dy, dz) || 1; s.handR = [s.x + (dx / l) * 0.62, s.y + 1.35 * k + (dy / l) * 0.6, s.z + (dz / l) * 0.62]; }
  else if (g === 'facepalm') { s.handR = hand(-1, 0.03, 1.6, 0.15); s.handL = hand(1, 0.02, 1.12, 0.26); }
  else if (g === 'shrug') { s.handL = hand(1, 0.42, 1.18, 0.24); s.handR = hand(-1, 0.42, 1.18, 0.24); }
  else if (g === 'hail') s.handR = hand(-1, 0.06, 1.44, 0.27);
  else if (g === 'cross') { s.handL = hand(1, -0.1, 1.17, 0.25); s.handR = hand(-1, -0.1, 1.2, 0.28); }
  else if (g === 'clap') { const c = 0.05 + Math.abs(Math.sin(t * 9)) * 0.13; s.handL = hand(1, c, 1.25, 0.34); s.handR = hand(-1, c, 1.25, 0.34); }
  else if (g === 'wave') s.handR = hand(-1, 0.32 + Math.sin(t * 9) * 0.12, 1.82, 0.14);
  else if (g === 'cheer') { s.handL = hand(1, 0.28, 1.88 + Math.sin(t * 10) * 0.06, 0.1); s.handR = hand(-1, 0.28, 1.88 + Math.sin(t * 10 + 1) * 0.06, 0.1); }
  else if (g === 'work') { s.handL = hand(1, 0.14, 0.78 + Math.sin(t * 7) * 0.07, 0.42); s.handR = hand(-1, 0.14, 0.78 - Math.sin(t * 7) * 0.07, 0.42); }
  else if (g === 'talk') { s.handR = hand(-1, 0.24 + Math.sin(t * 2.3) * 0.06, 1.1 + Math.sin(t * 3.7) * 0.08, 0.32); }
}

/** A crew member: same skeleton, same animator and same state shape as the performer, with a much simpler mind. */
export class Actor {
  s = blank(); model: CrewModel; anim: Animator; fx: ReturnType<typeof dressCrew>; prop: THREE.Object3D | null = null; private body: RAPIER.RigidBody; private path: { x: number; z: number; run: boolean; then?: () => void } | null = null; private look: { x: number; z: number } | null = null; private gest: Gesture = ''; private gestT = 0; private at: P3 | null = null; private t = Math.random() * 9; private talk = 0; private scale: number; visible = true;
  constructor(public id: PersonId, scene: THREE.Group, tex: Record<string, THREE.Texture>, ph: Physics) {
    this.fx = dressCrew(scene, tex, PEOPLE[id].hair); this.model = new CrewModel(scene); this.scale = this.model.rest.head.y / 1.54; this.anim = new Animator(this.model, () => this.s.y);
    this.body = ph.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()); ph.world.createCollider(RAPIER.ColliderDesc.capsule(0.55, 0.27).setCollisionGroups(groups(G.PROP, G.PLAYER | G.PROP | G.SOFT)), this.body);
  }
  put(x: number, y: number, z: number, yaw: number) { Object.assign(this.s, { x, y, z, yaw, speed: 0 }); this.path = null; this.look = null; this.gest = ''; this.anim.reset(); this.visible = true; }
  hide() { this.visible = false; this.path = null; }
  go(x: number, z: number, run = false, then?: () => void) { this.path = { x, z, run, then }; }
  get busy() { return !!this.path; }
  watch(p: { x: number; z: number } | null) { this.look = p; }
  gesture(g: Gesture, dur = 1.8, at: P3 | null = null) { this.gest = g; this.gestT = dur; this.at = at; }
  speak(sec: number) { this.talk = sec; }

  tick(dt: number, player: { x: number; z: number }) {
    const s = this.s; this.t += dt; this.talk -= dt; let want = 0, face = s.yaw;
    if (this.path) { const dx = this.path.x - s.x, dz = this.path.z - s.z, l = Math.hypot(dx, dz); if (l < 0.12) { const f = this.path.then; this.path = null; f?.(); } else { face = Math.atan2(dx, dz); want = Math.min(this.path.run ? 4.1 : 1.6, l * 3 + 0.3); const px = player.x - s.x, pz = player.z - s.z, pl = Math.hypot(px, pz); if (pl < 0.9 && (px * dx + pz * dz) / (pl * l) > 0.3) face += 0.8; } }
    else if (this.look) face = Math.atan2(this.look.x - s.x, this.look.z - s.z);
    const err = wrap(face - s.yaw), turn = Math.max(-4, Math.min(4, Math.abs(err) > 0.1 || want ? err * 6 : 0)); s.yawRate += (turn - s.yawRate) * Math.min(1, dt * 14); s.yaw = wrap(s.yaw + s.yawRate * dt); if (Math.abs(err) > 1.2) want *= 0.2; const old = s.speed; s.speed += Math.max(-7 * dt, Math.min(5 * dt, want - s.speed)); if (s.speed < 0.02 && !want) s.speed = 0; s.accel = (s.speed - old) / dt;
    s.vx = Math.sin(s.yaw) * s.speed; s.vz = Math.cos(s.yaw) * s.speed; s.x += s.vx * dt; s.z += s.vz * dt; const pl = Math.hypot(player.x - s.x, player.z - s.z); if (pl < 0.5 && pl > 0.01) { s.x -= ((player.x - s.x) / pl) * (0.5 - pl) * 0.3; s.z -= ((player.z - s.z) / pl) * (0.5 - pl) * 0.3; }
    this.body.setNextKinematicTranslation({ x: s.x, y: this.visible ? s.y + 0.84 : -40, z: s.z });
    const L = this.look ?? player; s.lookYaw = Math.atan2(L.x - s.x, L.z - s.z); s.lookPitch = this.talk > 0 ? 0.05 + Math.sin(this.t * 7.3) * 0.07 + Math.sin(this.t * 3.1) * 0.05 : this.gest === 'facepalm' ? -0.4 : 0;
    this.gestT -= dt; const g = this.gestT > 0 ? this.gest : this.talk > 0 ? 'talk' : ''; const t = this.t; s.bend = g === 'work' ? 0.8 : 0;
    s.handL = s.handR = null;
    gesturing(s, g, this.scale, t, this.at);
  }
  draw(dt: number, ambient: number, state: PlayerState = this.s) {
    this.model.root.visible = this.visible; if (!this.visible) { if (this.prop) this.prop.visible = false; return; } this.anim.update(state, dt); this.model.root.position.set(state.x, state.y, state.z); this.model.root.rotation.y = state.yaw; this.fx.setAmbient(ambient * 0.85);
    if (this.prop) { const on = this.gestT > 0 && this.gest === 'hail'; this.prop.visible = on; if (on) { const j = this.model.joint.handR, c = Math.cos(state.yaw), q = Math.sin(state.yaw); this.prop.position.set(state.x + j.x * c + j.z * q, state.y + j.y + 0.09, state.z - j.x * q + j.z * c); this.prop.rotation.set(0, state.yaw, 0); this.prop.translateX(0.05); this.prop.translateZ(0.1); } }
  }
}
/** Cada persona se carga una sola vez, la primera vez que aparece. */
export async function invite(ph: Physics, scene: THREE.Object3D, out: Partial<Record<PersonId, Actor>>, ids: PersonId[]) {
  await Promise.all(ids.filter((id) => !out[id]).map(async (id) => { const { scene: s, tex } = await loadCast(PEOPLE[id].asset); if (out[id]) return; const a = out[id] = new Actor(id, s, tex, ph); a.hide(); a.model.root.visible = false; scene.add(a.model.root); }));
}
