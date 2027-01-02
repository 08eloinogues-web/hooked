import * as THREE from 'three/webgpu';
import type { CrewModel } from '../player/CrewModel';
import type { PlayerState } from '../player/PlayerController';
import { P, Pose, sat, smooth } from '../player/pose';
import { G, Physics, RAPIER, groups } from '../physics/Physics';

type Q4 = THREE.Quaternion; type V3 = THREE.Vector3;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), X = V(1, 0, 0), Y = V(0, 1, 0);
const _a = V(), _b = V(), _c = V(), _d = V(), _q = Q(), _r = Q(), _s = Q(), _y = Q();
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), azar = (a: number, b: number) => a + Math.random() * (b - a);
export type Zona = 'cabeza' | 'tronco' | 'brazo' | 'pierna';
export type Fase = '' | 'tambalea' | 'suelo' | 'levanta';
/** Cada trozo: hueso que lo orienta, dónde nace, dónde acaba, grosor, peso y de quién cuelga. `tope` es cuánto puede doblarse la unión. */
interface Trozo { h: string; de: string; a: string; r: number; m: number; p: number; tope: number; bisagra?: 1 | -1; z: Zona }
const T: Trozo[] = [
  { h: 'hips', de: 'hips', a: 'spine1', r: 0.12, m: 13, p: -1, tope: 0, z: 'tronco' }, { h: 'chest', de: 'spine1', a: 'neck', r: 0.125, m: 20, p: 0, tope: 0.62, z: 'tronco' }, { h: 'head', de: 'neck', a: 'head', r: 0.1, m: 5, p: 1, tope: 0.6, z: 'cabeza' },
  { h: 'upperarmL', de: 'upperarmL', a: 'forearmL', r: 0.046, m: 2.6, p: 1, tope: 1.75, z: 'brazo' }, { h: 'forearmL', de: 'forearmL', a: 'handL', r: 0.038, m: 1.8, p: 3, tope: 2.3, bisagra: -1, z: 'brazo' }, { h: 'upperarmR', de: 'upperarmR', a: 'forearmR', r: 0.046, m: 2.6, p: 1, tope: 1.75, z: 'brazo' }, { h: 'forearmR', de: 'forearmR', a: 'handR', r: 0.038, m: 1.8, p: 5, tope: 2.3, bisagra: -1, z: 'brazo' },
  { h: 'thighL', de: 'thighL', a: 'shinL', r: 0.07, m: 8, p: 0, tope: 1.0, z: 'pierna' }, { h: 'shinL', de: 'shinL', a: 'footL', r: 0.052, m: 5, p: 7, tope: 2.3, bisagra: 1, z: 'pierna' }, { h: 'thighR', de: 'thighR', a: 'shinR', r: 0.07, m: 8, p: 0, tope: 1.0, z: 'pierna' }, { h: 'shinR', de: 'shinR', a: 'footR', r: 0.052, m: 5, p: 9, tope: 2.3, bisagra: 1, z: 'pierna' }];
const DANO: Record<Zona, number> = { cabeza: 0.85, tronco: 0.4, brazo: 0.17, pierna: 0.26 };
/** Cuántos cuerpos sueltos a la vez: los más viejos se quedan como están, sin física. */
const vivos: Cuerpo[] = [];

/** Lo que le pasa a un cuerpo cuando recibe un golpe: se dobla, retrocede, pierde el equilibrio, cae de verdad y, si puede, se levanta.
 *  Nada de esto enseña un número: se ve en cómo se mueve. */
export class Cuerpo {
  fase: Fase = ''; t = 0; /** lo que lleva encima, de 0 a 1; nadie lo ve */ dolor = 0; /** no se levanta por ahora */ queda = false; cojea = 0; herida: Zona | '' = ''; lado: 1 | -1 = 1; private dura = 2; private k = 1; private sube = 1.8; private tono = 0; private B: RAPIER.RigidBody[] = []; private J: RAPIER.ImpulseJoint[] = []; private ref: Q4[] = []; private dir = V(); private fuerza = 0; private zona: Zona = 'tronco'; private foto: { c: V3; q: Q4[] } | null = null; private nervio = 1; private vx = 0; private vz = 0; private quieto = 0;
  // muelles del cuerpo: cada golpe los empuja y vuelven solos
  private m = { x: 0, vx: 0, y: 0, vy: 0, z: 0, vz: 0, c: 0, vc: 0, h: 0, vh: 0 }; private buf = new Float32Array(36); onSuelo: (v: number) => void = () => {}; onPie: () => void = () => {};
  constructor(private model: CrewModel, private ph: Physics) { model.posa = (p) => this.dobla(p); }
  get suelto() { return this.fase === 'suelo'; }
  get activo() { return this.fase !== ''; }
  /** cuánto queda para volver a mandar sobre su cuerpo */
  get libre() { return this.fase === ''; }

  /** Un empujón sin caída: hombro atrás, tronco girado, cabeza que tarda en llegar. */
  sacude(dx: number, dz: number, yaw: number, f: number, zona: Zona = 'tronco', lado = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw), lx = dx * c - dz * s, lz = dx * s + dz * c, m = this.m, a = azar(0.8, 1.2) * f;
    if (zona === 'cabeza') { m.vc += lz * 9 * a; m.vz -= lx * 4 * a; } else if (zona === 'pierna') { m.vh += 1.7 * a; m.vz += lado * 3.4 * a; m.vx += 3 * a; } else { m.vx += lz * 7 * a; m.vz -= lx * 6 * a; m.vc -= lz * 4 * a; m.vh += 0.5 * a; } m.vy += (lado || azar(-1, 1)) * (zona === 'brazo' ? 9 : 5) * a * (lz < 0 ? -1 : 1);
  }
  /** Un impacto. Devuelve lo que va a pasar. */
  impacto(d: { x: number; y: number; z: number }, zona: Zona, lado: 1 | -1, s: PlayerState, f = 1): 'aguanta' | 'cae' | 'queda' {
    this.dolor += DANO[zona] * f * azar(0.85, 1.2); this.sacude(d.x, d.z, s.yaw, f, zona, lado); this.dir.set(d.x, 0, d.z).normalize(); this.fuerza = f; this.zona = zona; this.lado = lado; const fin = this.dolor >= 1; if (zona !== 'cabeza') this.herida = zona; if (zona === 'pierna') this.cojea = 1;
    if (this.fase === 'suelo') { if (fin) this.queda = true; this.empuja(d, zona, lado, f); this.dura = Math.max(this.dura, this.t + 1.5); return fin ? 'queda' : 'cae'; }
    this.queda = fin; if (this.fase === 'levanta' || (zona === 'cabeza')) { this.derriba(s, 0.05); return fin ? 'queda' : 'cae'; }
    const cae = fin || (zona === 'pierna' ? Math.random() < 0.5 + s.speed * 0.1 : zona === 'tronco' ? Math.random() < 0.2 + this.dolor * 0.45 + s.speed * 0.07 : false);
    this.vx = this.dir.x * (zona === 'brazo' ? 0.7 : 1.5) * f; this.vz = this.dir.z * (zona === 'brazo' ? 0.7 : 1.5) * f; this.fase = 'tambalea'; this.t = 0; this.dura = cae ? (zona === 'pierna' ? azar(0.08, 0.2) : azar(0.22, 0.7)) : azar(0.4, 0.75); this.k = cae ? 1 : 0; return fin ? 'queda' : cae ? 'cae' : 'aguanta';
  }
  /** Al suelo ya: un coche, una caída, un golpe en la cabeza. */
  derriba(s: PlayerState, tono = 0.5, vx = 0, vy = 0, vz = 0) { this.suelta(s, tono, vx, vy, vz); }
  reinicia() { this.quita(); this.fase = ''; this.dolor = this.cojea = 0; this.queda = false; this.herida = ''; this.foto = null; this.k = 1; const m = this.m; for (const q of Object.keys(m) as (keyof typeof m)[]) m[q] = 0; }
  private quita() { const w = this.ph.world; for (const j of this.J) if (w.getImpulseJoint(j.handle)) w.removeImpulseJoint(j, false); for (const b of this.B) w.removeRigidBody(b); this.B = []; this.J = []; const i = vivos.indexOf(this); if (i >= 0) vivos.splice(i, 1); }

  /** El cuerpo deja de obedecer y pasa a la física, tal y como estaba en ese instante. */
  private suelta(s: PlayerState, tono: number, vx: number, vy: number, vz: number) {
    if (this.B.length) { for (const b of this.B) b.applyImpulse({ x: vx * b.mass(), y: vy * b.mass(), z: vz * b.mass() }, true); return; } while (vivos.length >= 5) vivos[0].congela(); vivos.push(this);
    const M = this.model, w = this.ph.world, root = V(s.x, s.y, s.z); _y.setFromAxisAngle(Y, s.yaw); this.tono = tono; this.fase = 'suelo'; this.t = 0; this.quieto = 0; this.dura = this.queda ? 1e9 : azar(1.9, 3.6) + this.dolor * 2.2; this.foto = null; const sx = s.vx + this.dir.x * 0.6, sz = s.vz + this.dir.z * 0.6; const mundo = (n: string, o: V3) => o.copy(M.joint[n]).applyQuaternion(_y).add(root); const orig: V3[] = [], rot: Q4[] = [];
    T.forEach((q, i) => {
      const A = mundo(q.de, V()), E = mundo(q.a, V()), R = _y.clone().multiply(M.w[q.h]); orig.push(A); rot.push(R); const inv = R.clone().invert(), l = E.clone().sub(A).applyQuaternion(inv); const L = l.length();
      const b = w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(A.x, A.y, A.z).setRotation(R).setLinvel(sx + vx, vy, sz + vz).setLinearDamping(0.12).setAngularDamping(2.2).setGravityScale(0.82).setCcdEnabled(i < 3)); this.B.push(b); const grupo = groups(G.DEBRIS, G.WORLD);
      const pon = (d: RAPIER.ColliderDesc, m: number) => w.createCollider(d.setMass(m).setFriction(0.95).setRestitution(0.02).setCollisionGroups(grupo), b); if (q.h === 'hips') pon(RAPIER.ColliderDesc.capsule(0.055, q.r).setRotation(_q.setFromAxisAngle(V(0, 0, 1), Math.PI / 2)), q.m); else if (q.h === 'head') pon(RAPIER.ColliderDesc.ball(q.r).setTranslation(l.x, l.y + 0.075, l.z + 0.01), q.m); else { const n = l.clone().divideScalar(L); pon(RAPIER.ColliderDesc.capsule(Math.max(0.01, L / 2 - q.r * 0.35), q.r).setTranslation(l.x / 2, l.y / 2, l.z / 2).setRotation(_q.setFromUnitVectors(Y, n)), q.m); if (q.h === 'chest') pon(RAPIER.ColliderDesc.capsule(0.1, 0.075).setTranslation(l.x, l.y * 0.72, l.z).setRotation(_q.setFromAxisAngle(V(0, 0, 1), Math.PI / 2)), 1); if (q.h.startsWith('shin')) { const f = M.rest['toe' + q.h[4]].clone().sub(M.rest['foot' + q.h[4]]); pon(RAPIER.ColliderDesc.ball(0.036).setTranslation(l.x, l.y - 0.03, l.z + f.z * 0.9), 0.4); } if (q.h.startsWith('forearm')) pon(RAPIER.ColliderDesc.ball(0.035).setTranslation(l.x * 1.32, l.y * 1.32, l.z * 1.32), 0.4); }
      if (q.p < 0) { this.ref[i] = Q(); return; } const pa = this.B[q.p], a1 = A.clone().sub(orig[q.p]).applyQuaternion(rot[q.p].clone().invert());
      if (q.bisagra) { const eje = X.clone(), u = T[q.p].h; if (u.startsWith('upper')) eje.applyQuaternion(M.align[u].clone().invert()); const j = w.createImpulseJoint(RAPIER.JointData.revolute(a1, V(), eje), pa, b, true) as RAPIER.RevoluteImpulseJoint; j.setLimits(q.bisagra > 0 ? 0 : -q.tope, q.bisagra > 0 ? q.tope : 0); j.setContactsEnabled(false); this.J.push(j); } else { const j = w.createImpulseJoint(RAPIER.JointData.spherical(a1, V()), pa, b, true); j.setContactsEnabled(false); this.J.push(j); }
      this.ref[i] = q.h.startsWith('thigh') ? Q().setFromAxisAngle(X, -0.62) : q.h.startsWith('upperarm') ? M.align[q.h].clone() : Q();
    });
    this.foto0 = T.map((q, i) => (q.p < 0 ? Q() : rot[q.p].clone().invert().multiply(rot[i]))); this.empuja(this.dir, this.zona, this.lado, this.fuerza); const giro = azar(-1.6, 1.6) + this.lado * 0.9 * this.fuerza; this.B[1].applyTorqueImpulse({ x: this.dir.z * 1.6 * this.fuerza, y: giro, z: -this.dir.x * 1.6 * this.fuerza }, true); this.golpeado = false;
  }
  private foto0: Q4[] = []; private golpeado = false;
  private empuja(d: { x: number; y: number; z: number }, zona: Zona, lado: 1 | -1, f: number) { if (!this.B.length) return; const i = zona === 'cabeza' ? 2 : zona === 'tronco' ? 1 : zona === 'brazo' ? (lado > 0 ? 3 : 5) : lado > 0 ? 8 : 10, b = this.B[i], m = zona === 'cabeza' ? 15 : zona === 'tronco' ? 46 : zona === 'brazo' ? 9 : 21; b.applyImpulse({ x: d.x * m * f, y: (d.y * 0.4 + (zona === 'pierna' ? 0.1 : 0.06)) * m * f, z: d.z * m * f }, true); }
  /** Sigue tirado, pero ya no gasta física. */
  private congela() { if (!this.foto) this.toma(); this.quita(); }
  private toma() { this.foto = { c: V().copy(this.B[0].translation() as V3), q: this.B.map((b) => { const r = b.rotation(); return Q().set(r.x, r.y, r.z, r.w); }) }; }

  /** Un paso de simulación. Mueve también a la persona, para que el mundo sepa dónde está. */
  tick(dt: number, s: PlayerState) {
    const m = this.m; for (const [p, v, k, c] of [['x', 'vx', 150, 13], ['y', 'vy', 130, 12], ['z', 'vz', 150, 13], ['c', 'vc', 120, 10], ['h', 'vh', 120, 14]] as const) { m[v] += (-m[p] * k - m[v] * c) * dt; m[p] += m[v] * dt; }
    if (!this.fase) { this.dolor = Math.max(0, this.dolor - dt * 0.012); this.cojea = Math.max(0, this.cojea - dt * 0.018); if (this.dolor < 0.08) this.herida = ''; return; } this.t += dt;
    if (this.fase === 'tambalea') { s.x += this.vx * dt; s.z += this.vz * dt; const f = Math.exp(-dt * 3.2); this.vx *= f; this.vz *= f; s.speed *= 0.9; if (this.t >= this.dura) { if (this.k) this.suelta(s, this.dolor >= 1 ? 0.25 : 0.55, this.vx, 0, this.vz); else { this.fase = ''; this.k = 1; this.onPie(); } } return; }
    if (this.fase === 'suelo') {
      if (this.B.length) { this.musculos(dt); const p = this.B[0].translation(), v = this.B[0].linvel(), w = this.B[1].linvel(), l = Math.hypot(v.x, v.y, v.z) + Math.hypot(w.x, w.y, w.z); s.x = p.x; s.z = p.z; s.vx = v.x; s.vz = v.z; s.speed = 0; const bajo = Math.min(p.y, this.B[1].translation().y) - s.y < 0.34; if (!this.golpeado && bajo) { this.golpeado = true; this.onSuelo(l); } this.quieto = l < 0.22 ? this.quieto + dt : 0; if (this.queda && this.quieto > 4 && this.t > 9) this.congela(); }
      if (this.t > this.dura && !this.queda && (this.quieto > 0.25 || this.t > this.dura + 3)) this.alza(s); return;
    }
    this.k = Math.min(1, this.k + dt / this.sube); s.speed = s.vx = s.vz = 0; const u = this.k; s.agacha = u < 0.55 ? 1.95 : 1.95 * (1 - smooth((u - 0.55) / 0.45)); if (u >= 1) { s.agacha = 0; this.fase = ''; this.foto = null; this.onPie(); }
  }
  /** Tono: al principio el cuerpo intenta sostenerse; luego cede. Y las uniones no pasan de donde pasan las de verdad. */
  private musculos(dt: number) {
    this.tono *= Math.exp(-dt * (this.queda ? 5 : 2.6)); if (!this.queda && this.t > 1 && (this.nervio -= dt) <= 0) { this.nervio = azar(0.5, 1.3); const i = [3, 4, 5, 6, 7, 9][(Math.random() * 6) | 0], g = 1.4 * (1 - sat(this.dolor) * 0.5); this.gira(this.B[i], azar(-g, g), azar(-g, g), azar(-g, g)); this.tono = Math.max(this.tono, 0.05); }
    T.forEach((q, i) => {
      if (q.p < 0) return; const b = this.B[i], pa = this.B[q.p], rp = pa.rotation(), rb = b.rotation(); _q.set(rp.x, rp.y, rp.z, rp.w); _r.set(rb.x, rb.y, rb.z, rb.w); const rel = _s.copy(_q).invert().multiply(_r);
      const hacia = (t: Q4, tope: number, k: number) => { const e = rel.clone().invert().premultiply(t); if (e.w < 0) e.set(-e.x, -e.y, -e.z, -e.w); const a = 2 * Math.acos(Math.min(1, e.w)); if (a <= tope || a < 0.02) return; const n = Math.sqrt(1 - e.w * e.w), g = ((a - tope) * k) / n; _d.set(e.x * g, e.y * g, e.z * g).applyQuaternion(_q); this.gira(b, _d.x, _d.y, _d.z); this.gira(pa, -_d.x * (q.m / T[q.p].m) * 0.6, -_d.y * (q.m / T[q.p].m) * 0.6, -_d.z * (q.m / T[q.p].m) * 0.6); };
      if (this.tono > 0.02) hacia(this.foto0[i], 0, this.tono * 1.6); if (!q.bisagra) hacia(this.ref[i], q.tope, 5);
    });
    for (const b of this.B) { const w = b.angvel(), l = Math.hypot(w.x, w.y, w.z); if (l > 14) b.setAngvel({ x: (w.x / l) * 14, y: (w.y / l) * 14, z: (w.z / l) * 14 }, true); }
  }
  private gira(b: RAPIER.RigidBody, x: number, y: number, z: number) { const w = b.angvel(); b.setAngvel({ x: w.x + x, y: w.y + y, z: w.z + z }, true); }
  /** Arriba: primero la rodilla y la mano, después el resto. */
  private alza(s: PlayerState) {
    if (this.B.length) this.toma(); const F = this.foto!; this.quita(); const frente = _a.set(0, 0, 1).applyQuaternion(F.q[1]), cabeza = _b.set(0, 1, 0).applyQuaternion(F.q[1]), boca = frente.y > 0; s.x = F.c.x; s.z = F.c.z; s.yaw = wrap(boca ? Math.atan2(-cabeza.x, -cabeza.z) : Math.atan2(cabeza.x, cabeza.z)); s.yawRate = 0; s.handL = s.handR = null; this.fase = 'levanta'; this.t = 0; this.k = 0; this.sube = azar(1.7, 2.3) + this.dolor * 0.9;
  }
  /** Sus uniones mandan sobre la animación mientras esté en el suelo, y ceden al levantarse. Se llama después de animar. */
  pinta(s: PlayerState) {
    const F = this.foto, vivo = this.B.length > 0; if (this.fase !== 'suelo' && this.fase !== 'levanta') return; if (!vivo && !F) return; const w = this.fase === 'levanta' ? 1 - smooth(sat(this.k / 0.62)) : 1; if (w <= 0) return; _y.setFromAxisAngle(Y, s.yaw).invert();
    const c = _c.copy(vivo ? (this.B[0].translation() as V3) : F!.c).sub(_a.set(s.x, s.y, s.z)).applyQuaternion(_y); T.forEach((q, i) => { const o = (this.pq[q.h] ??= Q()); if (vivo) { const r = this.B[i].rotation(); o.set(r.x, r.y, r.z, r.w); } else o.copy(F!.q[i]); o.premultiply(_y); }); this.model.impon(w, c, this.pq);
    // una mano o un pie blandos pueden quedar bajo el suelo un instante: el cuerpo entero sube lo justo
    let b = 0; for (const k of ['handL', 'handR', 'footL', 'footR', 'shinL', 'shinR', 'head'] as const) b = Math.min(b, this.model.joint[k].y); const h = Math.min(0.2, Math.max(0, -b - 0.015)); this.sube0 += (h - this.sube0) * 0.5; if (this.sube0 > 0.004) { c.y += Math.max(h, this.sube0); this.model.impon(w, c, this.pq); }
  }
  private sube0 = 0;
  private pq: Record<string, Q4> = {};
  /** Los muelles, y la cojera, encima de cualquier animación. */
  private fasePaso = 0;
  ritmo(f: number, v: number) { this.fasePaso = f; this.paso = sat(v / 1.2); } private paso = 0;
  private dobla(p: Pose): Pose {
    const m = this.m, o = this.buf, d = sat(this.dolor) * (this.herida === 'tronco' ? 1 : 0.35); if (!this.fase && Math.abs(m.x) + Math.abs(m.y) + Math.abs(m.z) + Math.abs(m.c) + Math.abs(m.h) < 0.002 && d < 0.02 && this.cojea < 0.02) return p; o.set(p); o[P.sp] += m.x + d * 0.34; o[P.hp] += m.x * 0.3 + d * 0.1; o[P.syaw] += m.y; o[P.hyaw] += m.y * 0.25; o[P.sr] += m.z; o[P.np] += m.c - d * 0.16; o[P.nr] += m.z * 0.5; o[P.hy] -= Math.max(-0.05, m.h) + d * 0.035; const a = Math.min(1.1, Math.hypot(m.x, m.z) * 1.6); o[P.laa] += a * 0.8; o[P.raa] += a * 0.8; o[P.lel] += a * 0.7; o[P.rel] += a * 0.7;
    if (this.cojea > 0.02) { const c = this.cojea, malo = Math.max(0, Math.sin((this.fasePaso + (this.lado > 0 ? 0 : 0.5)) * Math.PI * 2)) * this.paso * c; o[P.hy] -= malo * 0.055; o[P.hr] += this.lado * malo * 0.12; o[P.sr] -= this.lado * malo * 0.16; o[P.sp] += malo * 0.1; } return o;
  }

  /** Dónde le da un disparo, midiendo contra cada parte del cuerpo y no contra un cilindro. */
  blanco(o: V3, d: V3, s: PlayerState, lejos: number): { t: number; zona: Zona; lado: 1 | -1 } | null {
    _y.setFromAxisAngle(Y, s.yaw).invert(); const O = _a.copy(o).sub(_b.set(s.x, s.y, s.z)).applyQuaternion(_y), D = _b.copy(d).applyQuaternion(_y), J = this.model.joint; let mejor: { t: number; zona: Zona; lado: 1 | -1 } | null = null;
    for (const q of T) { const A = J[q.de], E = J[q.a], u = _c.subVectors(E, A); if (q.h === 'head') u.y += 0.11; const r = q.h === 'hips' ? 0.15 : q.h === 'chest' ? 0.155 : q.r + 0.012, w = _d.subVectors(O, A), a = 1, b = D.dot(u), c = u.dot(u), e = D.dot(w), f = u.dot(w), den = a * c - b * b; const k = sat(den > 1e-6 ? (a * f - b * e) / den : 0), t = b * k - e, px = w.x + D.x * t - u.x * k, py = w.y + D.y * t - u.y * k, pz = w.z + D.z * t - u.z * k, h2 = px * px + py * py + pz * pz; if (t < 0 || h2 > r * r) continue; const T0 = t - Math.sqrt(r * r - h2); if (T0 > lejos || (mejor && T0 >= mejor.t)) continue; const x = O.x + D.x * T0; mejor = { t: T0, zona: q.z, lado: (q.h.endsWith('L') ? 1 : q.h.endsWith('R') ? -1 : x > 0 ? 1 : -1) as 1 | -1 }; } return mejor;
  }
}
