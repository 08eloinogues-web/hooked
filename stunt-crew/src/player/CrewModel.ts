import * as THREE from 'three/webgpu';
import { P, Pose, pose } from './pose';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), DOWN = new THREE.Vector3(0, -1, 0);
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const _a = V(), _b = V(), _c = V(), _d = V(), _e = V(), _m = new THREE.Matrix4(), _n = new THREE.Matrix4(), _q = Q(), _r = Q(), _s = Q();
const ax = (o: THREE.Quaternion, x: number, y: number, z: number) => o.setFromEuler(_eu.set(x, y, z, 'YXZ')); const _eu = new THREE.Euler();

export interface HandTarget { pos: THREE.Vector3; w: number }
type Side = 'L' | 'R';

/** Drives the skeleton from a Pose. All rest rotations are identity, so `world` quaternions are plain character-space rotations. */
export interface Palma { n: THREE.Vector3; u: THREE.Vector3; curl: number; k: number; /** hacia dónde apunta el pulgar, en el espacio del cuerpo: la raíz y la punta */ pulgar?: [THREE.Vector3, THREE.Vector3]; /** el índice se cierra menos que los demás */ indice?: number }
export class CrewModel {
  root = new THREE.Group();
  bones: Record<string, THREE.Bone> = {};
  rest: Record<string, THREE.Vector3> = {};
  hands: Record<Side, HandTarget> = { L: { pos: V(), w: 0 }, R: { pos: V(), w: 0 } };
  /** character-space positions after the last solve, for contact shadows and effects */
  joint: Record<string, THREE.Vector3> = {};
  /** first person: arms that always reach what they are holding, and no head in front of the eyes */
  stretch: Record<Side, number> = { L: 1, R: 1 };
  headless(on: boolean) { this.bones.head.scale.setScalar(on ? 0.001 : 1); }
  /** giro de cada hueso en el espacio del cuerpo, tras la última postura */ readonly w: Record<string, THREE.Quaternion> = {};
  readonly align: Record<string, THREE.Quaternion> = {};
  readonly hipHeight: number; readonly legLength: number; private ankle: number;
  readonly zero: Pose = pose();

  constructor(scene: THREE.Object3D) {
    this.root.add(scene); scene.updateMatrixWorld(true);
    scene.traverse((o) => { if ((o as THREE.Bone).isBone) { const b = o as THREE.Bone; this.bones[b.name] = b; this.rest[b.name] = b.getWorldPosition(V()); this.w[b.name] = Q(); this.joint[b.name] = this.rest[b.name].clone(); } });
    for (const s of ['L', 'R'] as Side[]) {
      const dir = (a: string, b: string) => V().subVectors(this.rest[b], this.rest[a]).normalize();
      this.align['upperarm' + s] = Q().setFromUnitVectors(dir('upperarm' + s, 'forearm' + s), DOWN); this.align['forearm' + s] = Q().setFromUnitVectors(dir('forearm' + s, 'hand' + s), DOWN); this.align['hand' + s] = Q().setFromUnitVectors(dir('hand' + s, 'f31' + s), DOWN);
    }
    this.hipHeight = this.rest.hips.y; this.ankle = this.rest.footL.y; this.legLength = this.rest.thighL.distanceTo(this.rest.shinL) + this.rest.shinL.distanceTo(this.rest.footL);
  }

  private set(name: string, parent: string, q: THREE.Quaternion) { this.w[name].copy(q); const b = this.bones[name]; b.quaternion.copy(_s.copy(this.w[parent]).invert()).multiply(q); this.joint[name].copy(b.position).applyQuaternion(this.w[parent]).add(this.joint[parent]); }

  /** una escena que mueve el cuerpo a mano: recibe la postura y devuelve otra */ posa: ((p: Pose) => Pose) | null = null;
  apply(p: Pose) {
    if (this.posa) p = this.posa(p);
    // --- trunk
    const hips = this.bones.hips; const hq = ax(this.w.hips, p[P.hp], p[P.hyaw], p[P.hr]); hips.position.set(this.rest.hips.x + p[P.hx], this.hipHeight + p[P.hy], this.rest.hips.z + p[P.hz]); hips.quaternion.copy(hq); this.joint.hips.copy(hips.position);
    const seg = [['spine1', 'hips', 0.3], ['spine2', 'spine1', 0.65], ['chest', 'spine2', 1]] as const;
    for (const [n, par, k] of seg) { ax(_q, p[P.sp] * k, p[P.syaw] * k, p[P.sr] * k); this.set(n, par, _r.copy(hq).multiply(_q)); }
    ax(_q, p[P.np] * 0.45, p[P.nyaw] * 0.45, p[P.nr] * 0.4); this.set('neck', 'chest', _r.copy(this.w.chest).multiply(_q)); ax(_q, p[P.np], p[P.nyaw], p[P.nr]); this.set('head', 'neck', _r.copy(this.w.chest).multiply(_q));
    this.leg('L', p, P.lfx); this.leg('R', p, P.rfx); this.brazo('L', p, P.laf, p[P.lcl], p[P.lcu]); this.brazo('R', p, P.raf, p[P.rcl], p[P.rcu]);
  }

  /** Una postura que viene de fuera, como una caída: cadera y giro de cada trozo. `k` es cuánto manda sobre la animación. */
  impon(k: number, cadera: THREE.Vector3, T: Record<string, THREE.Quaternion>) {
    const W = this.w, rel = (n: string, p: string) => W[p].clone().invert().multiply(W[n]), kp = k * k, mez = (n: string, q: THREE.Quaternion, w = k) => W[n].clone().slerp(q, w); const g: [string, string, THREE.Quaternion][] = []; for (const s of ['L', 'R']) g.push(['clavicle' + s, 'chest', rel('clavicle' + s, 'chest')], ['twist' + s, 'forearm' + s, rel('twist' + s, 'forearm' + s)], ['hand' + s, 'forearm' + s, rel('hand' + s, 'forearm' + s)], ['foot' + s, 'shin' + s, rel('foot' + s, 'shin' + s).slerp(new THREE.Quaternion().setFromAxisAngle(X, 0.45), k)], ['toe' + s, 'foot' + s, rel('toe' + s, 'foot' + s)]); const R = Object.fromEntries(g.map(([n, , q]) => [n, q]));
    const hq = mez('hips', T.hips), cq = mez('chest', T.chest), cab = mez('head', T.head); const L = ['L', 'R'].map((s) => ({ s, u: mez('upperarm' + s, T['upperarm' + s]), f: mez('forearm' + s, T['forearm' + s]), t: mez('thigh' + s, T['thigh' + s], kp), h: mez('shin' + s, T['shin' + s], kp) }));
    const b = this.bones.hips; b.position.lerp(cadera, k); b.quaternion.copy(hq); W.hips.copy(hq); this.joint.hips.copy(b.position); this.set('spine1', 'hips', hq.clone().slerp(cq, 0.4)); this.set('spine2', 'spine1', hq.clone().slerp(cq, 0.72)); this.set('chest', 'spine2', cq); this.set('neck', 'chest', cq.clone().slerp(cab, 0.5)); this.set('head', 'neck', cab);
    for (const { s, u, f, t, h } of L) { this.set('clavicle' + s, 'chest', cq.clone().multiply(R['clavicle' + s])); this.set('upperarm' + s, 'clavicle' + s, u); this.set('forearm' + s, 'upperarm' + s, f); this.set('twist' + s, 'forearm' + s, f.clone().multiply(R['twist' + s])); this.set('hand' + s, 'twist' + s, f.clone().multiply(R['hand' + s])); this.set('thigh' + s, 'hips', t); this.set('shin' + s, 'thigh' + s, h); this.set('foot' + s, 'shin' + s, h.clone().multiply(R['foot' + s])); this.set('toe' + s, 'foot' + s, W['foot' + s].clone().multiply(R['toe' + s])); }
  }

  /** Foot frame from the pose: pitching rolls over the heel or the ball, so the sole never sinks. */
  private leg(s: Side, p: Pose, k: number) {
    const pitch = p[k + 3], yaw = p[k + 4]; const foot = 'foot' + s, toe = 'toe' + s; const toZ = this.rest[toe].z - this.rest[foot].z; ax(_r, 0, yaw, 0); ax(_q, -pitch, 0, 0);
    // pivot relative to the sole centre (z) : heel at -0.07 from the ankle, ball at the toe joint
    const pivot = _a.set(0, -this.ankle, pitch > 0 ? -0.055 : toZ); const ank = _b.copy(pivot).negate().applyQuaternion(_q).add(pivot); ank.applyQuaternion(_r); const A = _c.set(p[k], p[k + 1] + this.ankle, p[k + 2]).add(ank); // ankle
    const fq = _r.multiply(_q);
    const H = _d.copy(this.bones['thigh' + s].position).applyQuaternion(this.w.hips).add(this.joint.hips); const l1 = this.rest['thigh' + s].distanceTo(this.rest['shin' + s]), l2 = this.rest['shin' + s].distanceTo(this.rest[foot]);
    const D = _e.subVectors(A, H); let d = D.length(); const mx = (l1 + l2) * 0.998; if (d > mx) { D.multiplyScalar(mx / d); d = mx; } D.divideScalar(d);
    // knee points along the average of pelvis and foot heading, slightly outwards
    const pole = _a.set((s === 'L' ? 1 : -1) * 0.10, 0.12, 1).applyAxisAngle(Y, yaw * 0.6 + p[P.hyaw] * 0.5); const hinge = V().crossVectors(D, pole).normalize().negate(); const fwd = V().crossVectors(D, hinge).normalize();
    const ca = THREE.MathUtils.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), a = Math.acos(ca); const td = V().copy(D).multiplyScalar(Math.cos(a)).addScaledVector(fwd.dot(pole) > 0 ? fwd : fwd.negate(), Math.sin(a)); const knee = V().copy(H).addScaledVector(td, l1); const sd = V().subVectors(V().copy(H).addScaledVector(D, d), knee).normalize();
    this.aim('thigh' + s, 'hips', 'shin' + s, td, hinge); this.aim('shin' + s, 'thigh' + s, foot, sd, hinge); this.set(foot, 'shin' + s, fq);
    ax(_q, pitch < 0 ? -pitch * 0.0 - Math.min(-pitch, 0.75) * (p[k + 1] < 0.04 ? 1 : Math.max(0, 1 - (p[k + 1] - 0.04) * 12)) : 0, 0, 0); this.set(toe, foot, _s2.copy(fq).multiply(_q));
  }
  /** Orient a limb bone so its rest direction maps to `dir` and its rest X hinge maps to `hinge`. */
  private aim(n: string, parent: string, child: string, dir: THREE.Vector3, hinge: THREE.Vector3) {
    const rd = _a.subVectors(this.rest[child], this.rest[n]).normalize(); const rx = _b.copy(X).addScaledVector(rd, -rd.x).normalize(); _m.makeBasis(rx, rd, _c.crossVectors(rx, rd)); const h = V().copy(hinge).addScaledVector(dir, -hinge.dot(dir)).normalize(); if (h.x < 0) h.negate(); _n.makeBasis(h, dir, V().crossVectors(h, dir)); this.set(n, parent, _q2.setFromRotationMatrix(_n.multiply(_m.transpose())));
  }

  /** Cómo se orienta una mano que sujeta algo: hacia dónde mira la palma, hacia dónde van los dedos (en el espacio del cuerpo) y cuánto se cierran. */
  palma: { L: Palma | null; R: Palma | null } = { L: null, R: null };
  private was = { L: 1, R: 1 };
  get reach() { return this.rest.upperarmL.distanceTo(this.rest.forearmL) + this.rest.forearmL.distanceTo(this.rest.handL); }
  /** lo que se lleva en la mano se ve de muy cerca: la muñeca tiene que caer justo donde toca */ exacta = false;
  private brazo(s: Side, p: Pose, k: number, lift: number, curl: number) {
    this.arm(s, p, k, lift, curl); const t = this.hands[s]; if (!this.exacta || t.w < 0.995) return; const x = t.pos.x, y = t.pos.y, z = t.pos.z;
    for (let i = 0; i < 2; i++) { const j = this.joint['hand' + s]; t.pos.set(t.pos.x + x - j.x, t.pos.y + y - j.y, t.pos.z + z - j.z); this.arm(s, p, k, lift, curl); } t.pos.set(x, y, z);
  }
  private arm(s: Side, p: Pose, k: number, lift: number, curl: number) {
    const m = s === 'L' ? 1 : -1; const U = 'upperarm' + s, F = 'forearm' + s, H = 'hand' + s; ax(_q, 0, 0, m * lift); this.set('clavicle' + s, 'chest', _r.copy(this.w.chest).multiply(_q));
    const flex = p[k], abd = p[k + 1], tw = p[k + 2], el = p[k + 3], wr = p[k + 4]; const base = this.w['clavicle' + s];
    const up = V4.copy(base).multiply(_q.setFromAxisAngle(Z, m * abd)).multiply(_r.setFromAxisAngle(X, -flex)).multiply(_s.setFromAxisAngle(Y, -m * tw)); const fo = V5.copy(up).multiply(_q.setFromAxisAngle(X, -el)); const ha = V6.copy(fo).multiply(_q.setFromAxisAngle(Z, m * wr * 0.6)).multiply(_r.setFromAxisAngle(X, -wr));
    const t = this.hands[s]; const S = V().copy(this.bones[U].position).applyQuaternion(base).add(this.joint['clavicle' + s]);
    const st = this.stretch[s]; if (st !== this.was[s]) { this.was[s] = st; for (const [a, b] of [[F, U], ['twist' + s, F], [H, 'twist' + s]]) this.bones[a].position.copy(this.rest[a]).sub(this.rest[b]).multiplyScalar(st); }
    if (t.w > 0.001) {                                        // two-bone reach towards a held object or a surface
      const l1 = this.rest[U].distanceTo(this.rest[F]) * st, l2 = this.rest[F].distanceTo(this.rest[H]) * st; const D = V().subVectors(t.pos, S); let d = Math.min(D.length(), (l1 + l2) * 0.995); D.normalize(); const pole = V().set(m * 0.55, -1, -0.35).applyQuaternion(this.w.chest); const side = V().copy(pole).addScaledVector(D, -pole.dot(D)).normalize(); const a = Math.acos(THREE.MathUtils.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
      const ud = V().copy(D).multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a)); const fd = V().copy(D).multiplyScalar(d).addScaledVector(ud, -l1).normalize(); const hinge = V().crossVectors(ud, fd).normalize(); const fr = (dir: THREE.Vector3, o: THREE.Quaternion) => { const h = V().copy(hinge).addScaledVector(dir, -hinge.dot(dir)).normalize().negate(); const y = V().copy(dir).negate(); return o.setFromRotationMatrix(_m.makeBasis(h, y, V().crossVectors(h, y))); };
      up.slerp(fr(ud, _q), t.w); fo.slerp(fr(fd, _r), t.w); ha.slerp(_q.copy(_r).multiply(_s.setFromAxisAngle(X, 0.25)), t.w);
    }
    this.set(U, 'clavicle' + s, _q.copy(up).multiply(this.align[U])); this.set(F, U, _q.copy(fo).multiply(this.align[F])); this.set('twist' + s, F, _r.copy(this.w[F]).slerp(_q.copy(ha).multiply(this.align[H]), 0.35)); const hq = _q.copy(ha).multiply(this.align[H]), pal = this.palma[s]; if (pal && pal.k > 0.001) { const r = this.rest, ab = (o: THREE.Quaternion, n: THREE.Vector3, u: THREE.Vector3) => { const y = u.clone().normalize(), z = n.clone().addScaledVector(y, -n.dot(y)).normalize(); return o.setFromRotationMatrix(_m.makeBasis(new THREE.Vector3().crossVectors(y, z), y, z)); }; const a = V().subVectors(r['f21' + s], r[H]), b = V().subVectors(r['f51' + s], r[H]), nr = V().crossVectors(a, b).multiplyScalar(-m), W = ab(new THREE.Quaternion(), pal.n, pal.u).multiply(ab(new THREE.Quaternion(), nr, V().subVectors(r['f31' + s], r[H])).invert()); hq.slerp(W, pal.k); curl += (pal.curl - curl) * pal.k; } this.set(H, 'twist' + s, hq);
    // fingers curl around their own knuckle axis
    const hw = this.w[H]; for (let f = 1; f <= 5; f++) { let par = H; const rd = _a.subVectors(this.rest[`f${f}2${s}`], this.rest[`f${f}1${s}`]).normalize(); const palm = _b.crossVectors(_c.subVectors(this.rest['f21' + s], this.rest[H]), _d.subVectors(this.rest['f51' + s], this.rest[H])).normalize().multiplyScalar(m); const axis = f === 1 ? _e.copy(palm).multiplyScalar(0.55).add(_c.crossVectors(palm, rd).normalize()).normalize() : _e.crossVectors(palm, rd).normalize(); const amt = curl * (f === 1 ? 0.45 : 0.9 + (f - 2) * 0.05) * (f === 2 && pal?.indice !== undefined ? 1 + (pal.indice - 1) * pal.k : 1), gu = f === 1 && pal?.pulgar && pal.k > 0.001 ? pal.pulgar : null, r0 = gu ? _q3.copy(rd).applyQuaternion(hw).normalize() : _q3; let acc = 0; for (let j = 1; j <= 3; j++) { acc += amt * [0.75, 1.05, 0.7][j - 1]; _q.copy(hw).multiply(_r.setFromAxisAngle(axis, -acc * CURL)); if (gu) _q.slerp(_r.setFromUnitVectors(r0, _q4.copy(gu[0]).lerp(gu[1], [0.1, 0.65, 1][j - 1]).normalize()).multiply(hw), pal!.k); this.set(`f${f}${j}${s}`, par, _q); par = `f${f}${j}${s}`; } }
  }
}
const _q3 = V(), _q4 = V(), _q2 = Q(), _s2 = Q(), V4 = Q(), V5 = Q(), V6 = Q(); const CURL = -1;
