// Manejo de las armas: funda y espalda, desenfundar, empuñar con las dos manos, encarar, retroceso y recarga paso a paso.
// El arma cuelga del cuerpo entero y los brazos la siguen con cinemática inversa, así las manos siempre están donde deben.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp, sm, M } from './util.js';
import { Kit, S, cyl, cord, rbox, sheet } from './stuff.js';
import { Body, hand, skinMat } from './person.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), E = new THREE.Euler(), X = V(1), R0 = Q().setFromAxisAngle(X, -PI / 2);
const quat = (p, y, r = 0) => Q().setFromEuler(E.set(-p, y, r, 'YXZ')).multiply(R0);
// Mano derecha en una empuñadura: avance y altura del centro, e inclinación hacia atrás.
const gripR = (a, z, t, w = .0125) => { const g = V(0, Math.sin(t), -Math.cos(t)), x = g.clone().negate(), y = V(-1), f = V().crossVectors(x, y); return new THREE.Matrix4().makeBasis(x, y, f).setPosition(V(-w - .0165, -a, z).addScaledVector(f, -.072)); };
const gripL = (a, z, t, w = .0125) => { const g = V(0, Math.sin(t), -Math.cos(t)), y = V(1), f = V().crossVectors(g, y); return new THREE.Matrix4().makeBasis(g, y, f).setPosition(V(w + .0165, -a, z).addScaledVector(f, -.066)); };
// Mano izquierda por debajo del guardamanos, con la palma hacia arriba.
const under = (a, z) => { const y = V(.22, 0, -1).normalize(), f = V(-.62, -.76, 0).normalize(); f.addScaledVector(y, -f.dot(y)).normalize(); const x = V().crossVectors(y, f); return new THREE.Matrix4().makeBasis(x, y, f).setPosition(V(0, -a, z).addScaledVector(f, -.062).addScaledVector(y, .017)); };
const split = m => { const p = V(), q = Q(); m.decompose(p, q, V()); return { p, q }; };
// aim: posición respecto a los hombros · low: arma baja, respecto al tronco [x, y, z, cabeceo, giro, alabeo] · car: postura al recargar · hol: guardada
const G = {
  pistola: { R: gripR(-.03, -.036, .4), L: gripL(-.012, -.05, .34, .031), aim: [-.03, .225, .485], low: [-.07, .2, .3, -.85, .2, 0], car: [-.05, .33, .3, .55, .25, .5], hol: { p: V(-.205, .015, -.03), q: Q().setFromEuler(new THREE.Euler(-.12, 0, -.1)) }, back: .05, up: .2, lk: 'grip',
    keys: [[0, 'H'], [.14, [.03, .02, .03]], [.26, [.02, .02, .045]], [.42, 'B'], [.52, 'B'], [.68, [-.035, .032, .045]], [.76, [-.02, .032, .035]], [.9, 'H']] },
  escopeta: { R: gripR(-.074, .002, .62, .016), L: under(.185, -.006), aim: [-.062, .14, .425], low: [-.1, .3, .27, -.6, .5, -.1], car: [-.09, .3, .27, -.12, .42, -.1], back: .055, up: .07, lk: 'under',
    keys: [[0, 'H'], [.24, 'H'], [.42, 'B'], [.5, 'B'], [.66, [.0, .05, .03]], [.74, [.035, .045, .03]], [.9, 'H']] },
  rifle: { R: gripR(-.106, -.008, .72, .015), L: under(.2, .003), aim: [-.058, .105, .425], low: [-.1, .3, .27, -.6, .5, -.1], car: [-.08, .33, .3, .1, .38, -.3], back: .06, up: .06, lk: 'under',
    keys: [[0, 'H'], [.16, [.01, -.05, .012]], [.24, [.01, -.07, .012]], [.38, 'B'], [.46, 'B'], [.6, [.01, -.07, .012]], [.66, [.01, -.045, .012]], [.8, 'H']] },
  arpon: { R: gripR(-.044, -.03, .3, .014), L: under(.27, .012), aim: [-.045, .13, .43], low: [-.05, -.1, .42, -.08, .06, 0], car: [-.03, -.2, .3, .3, .12, .1], back: .05, up: .05, lk: 'under',
    keys: [[0, 'H'], [.16, [.7, .03, .03]], [.24, [.7, .03, .03]], [.6, [.05, .055, .03]], [.68, [.05, .055, .03]], [.84, 'H']] },
};
const SLING = { p: V(.075, .2, -.185), q: Q().setFromEuler(new THREE.Euler(0, 0, .42)).multiply(Q().setFromAxisAngle(X, PI)) };
const CURL = { R: [.62, 1.12, 1.14, 1.16, .55], grip: [1.02, 1.05, 1.08, 1.1, .5], under: [.66, .68, .7, .72, .3], pinch: [.75, .8, .95, 1.05, .9] };
const v1 = V(), v2 = V(), v3 = V(), v4 = V(), q1 = Q(), q2 = Q(), q3 = Q(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4();

function holster() { const K = new Kit(3), c = [.12, .055, .025], d = [.2, .1, .045], at = (t, j, o = 0) => { const a = j * 2 * PI, y = lerp(.012, -.225, t), w = lerp(.027, .0165, t) + o, h = lerp(.043, .027, sm(0, .5, t)) + o, z = lerp(.012, .03, sm(0, .5, t)), f = v => Math.sign(v) * Math.abs(v) ** .8; return [f(Math.cos(a)) * w, y - (t < .04 ? .02 * Math.max(0, Math.sin(a)) : 0), z + f(Math.sin(a)) * h]; }; K.add(sheet(22, 30, (t, j) => at(t, j), true), null, c, S.leather); K.add(cord(Array.from({ length: 31 }, (_, i) => at(.01, i / 30, .001)), .0028, 60, 6), null, d, S.leather); K.add(cord(Array.from({ length: 31 }, (_, i) => at(.99, i / 30, .001)), .0032, 60, 6), null, d, S.leather); for (const s of [1, -1]) K.add(cord(Array.from({ length: 14 }, (_, i) => { const [x, y, z] = at(.08 + i / 13 * .84, .25 + s * .07, .0012); return [x, y, z]; }), .0011, 40, 5), null, [.7, .55, .3], S.cloth); K.add(rbox(.007, .09, .05, .003), M(.028, .04, .012), c, S.leather); K.add(cyl(.0052, .0052, .003, 16), M(-.027, -.03, .03, 0, 0, PI / 2), [.78, .54, .2], S.brass); return K.mesh(); }
const PROP = {
  pistola: K => { K.add(cyl(.0165, .0165, .012, 24), M(0, .012, 0), [.02, .02, .024], S.wax); K.add(cyl(.007, .009, .014, 16), M(0, .025, 0), [.35, .36, .38], S.steel); for (let i = 0; i < 6; i++) { const a = i * PI / 3; K.add(cyl(.0046, .0046, .02, 12), M(Math.cos(a) * .0115, -.002, Math.sin(a) * .0115), [.8, .55, .2], S.brass); K.add(new THREE.SphereGeometry(.0044, 10, 8), M(Math.cos(a) * .0115, -.012, Math.sin(a) * .0115), [.55, .3, .16], S.steel); } },
  escopeta: K => { for (const x of [-.0105, .0105]) { K.add(cyl(.0098, .0098, .05, 18), M(x, -.012, 0), [.6, .05, .03], S.wax); K.add(cyl(.0102, .0102, .012, 18), M(x, .018, 0), [.8, .55, .2], S.brass); } },
  rifle: K => { K.add(rbox(.017, .062, .048, .004), M(0, 0, 0, .06), [.05, .055, .065], S.iron); K.add(rbox(.019, .066, .005, .002), M(0, .002, -.026, .06), [.03, .03, .034], S.wax); K.add(cyl(.0042, .003, .056, 12), M(0, -.002, .027), [.8, .55, .2], S.brass); },
};

export class Arms {
  constructor(me, hq) { this.me = me; this.hq = hq; me.arms = this; this.guns = {}; this.cur = null; this.dr = 0; this.want = null; this.hands = {}; this.mat = skinMat(); this.st = {}; this.t = 0; this.lp = {}; this.pr = {}; this.hol = holster(); this.hol.position.copy(G.pistola.hol.p); this.hol.quaternion.copy(G.pistola.hol.q); me.T.add(this.hol); this.at = { L: { p: V(), q: Q() }, R: { p: V(), q: Q() } }; this.spl = {}; for (const k in G) this.spl[k] = { L: split(G[k].L), R: split(G[k].R) }; }
  add(k, g) { this.guns[k] = g; this.me.root.add(g); if (PROP[k]) { const K = new Kit(5); PROP[k](K); const m = this.pr[k] = K.mesh(); m.visible = false; g.add(m); } }
  mesh(side, kind, glove) { const id = side + kind + (glove ? 'g' : ''); if (this.hands[id]) return this.hands[id]; const B = new Body(), s = side === 'L' ? 1 : -1, sk = glove ? [.02, .022, .027] : this.me.sk; hand(B, new THREE.Matrix4(), s, sk, CURL[kind], this.hq); const m = B.mesh(this.mat); if (glove) { const a = m.geometry.attributes; for (let i = 0; i < a.aB.count; i++) { a.aB.setX(i, 3); a.aR.setX(i, .5); a.color.setXYZ(i, ...sk); } } m.visible = false; this.me.root.add(m); return this.hands[id] = m; }
  // Dos huesos hasta la muñeca; el codo cae hacia abajo y afuera.
  ik(a, s, tp, w) {
    const e = v1.copy(a.el).sub(a.sh), f = v2.copy(a.W).sub(a.el), D = v3.copy(tp).sub(a.sh), L = clamp(D.length(), .16, e.length() + f.length() - .004); let lo = 0, hi = 2.6; for (let i = 0; i < 13; i++) { const m = (lo + hi) / 2, c = Math.cos(-m), n = Math.sin(-m), y = e.y + f.y * c - f.z * n, z = e.z + f.y * n + f.z * c, x = e.x + f.x; if (Math.hypot(x, y, z) > L) lo = m; else hi = m; } const t = -(lo + hi) / 2;
    const v = v4.copy(f).applyAxisAngle(X, t).add(e).normalize(); D.normalize(); q1.setFromUnitVectors(v, D); const el = v4.copy(e).applyQuaternion(q1); el.addScaledVector(D, -el.dot(D)).normalize(); const po = v2.set(s * .62, -1, -.25); po.addScaledVector(D, -po.dot(D)).normalize(); const an = Math.atan2(D.dot(v1.crossVectors(el, po)), el.dot(po)); q1.premultiply(q2.setFromAxisAngle(D, an)); a.u.quaternion.slerp(q1, w); q2.setFromAxisAngle(X, t); a.f.quaternion.slerp(q2, w);
  }
  update(dt, H) {
    const me = this.me, L = me.aL, R = me.aR; this.t += dt; for (const k in this.hands) this.hands[k].visible = false; L.h.scale.setScalar(1); R.h.scale.setScalar(1); if (!H) return;
    const dive = !!H.dive; this.hol.visible = !dive && H.on; for (const k in this.guns) this.guns[k].visible = false; if (!H.on) return;
    if (H.want !== this.cur && this.dr <= 0 || !this.cur) { this.cur = H.want || H.arm; this.dr = Math.max(0, this.dr); } if (H.want && H.want === this.cur) this.dr = Math.min(1, this.dr + dt * (this.cur === 'pistola' ? 3.4 : 2.5)); else this.dr = Math.max(0, this.dr - dt * 3.6); if (dive && H.want) { this.cur = 'arpon'; this.dr = 1; }
    const k = this.cur, C = G[k], g = this.guns[k]; if (this.guns.pistola && !dive) this.stow('pistola'); if (!g) return; if (!H.want && H.arm !== k && this.dr <= 0) this.cur = H.arm; g.visible = !(dive && !H.want) && (!(!dive && k === 'arpon')); if (!g.visible) return;
    me.root.updateWorldMatrix(true, false); me.A.updateWorldMatrix(true, false); m1.copy(me.root.matrixWorld).invert(); const T = m2.multiplyMatrices(m1, me.T.matrixWorld), F = T.clone(), d = this.dr, u = sm(.3, 1, d), rel = H.r || 0, rq = rel ? sm(0, .14, rel) * sm(1, .86, rel) : 0, ai = clamp(H.k * 1.3 - .3) * (1 - rq);
    const tq = Q().setFromRotationMatrix(T), tp = V(...C.hol ? C.hol.p.toArray() : SLING.p.toArray()).applyMatrix4(T), hq = tq.clone().multiply(C.hol ? C.hol.q : SLING.q), o = C.low, bob = Math.sin(me.ph * 2) * .008 * Math.min(1, me.v), sw = Math.sin(this.t * 1.3) * .0025, sx = Math.sin(this.t * .83) * .0022;
    if (dive) { const c = V(0, .5, 0).applyMatrix4(T); F.makeRotationX(clamp((H.pit || 0) * .8, -.6, .6)).setPosition(c); } const fq = dive ? Q().setFromRotationMatrix(F) : tq;
    // Tres posturas: baja, encarada y recargando
    const P = V(o[0] + Math.sin(me.ph) * .008 * Math.min(1, me.v), o[1] + bob + Math.sin(this.t * 1.5) * .003, o[2]).applyMatrix4(F), Qq = fq.clone().multiply(quat(o[3], o[4], o[5]));
    if (ai > 0) { const c = v1.set(0, .5, 0).applyMatrix4(T), a = Q().setFromEuler(E.set(-H.el, H.yaw, 0, 'YXZ')); P.lerp(V(C.aim[0] + sx, C.aim[1] + sw + bob * .5, C.aim[2]).applyQuaternion(a).add(c), ai); Qq.slerp(a.multiply(quat(sw * .8, sx * .8, 0)), ai); }
    if (rq > 0) { const r = C.car; P.lerp(V(r[0], r[1], r[2]).applyMatrix4(F), rq); Qq.slerp(fq.clone().multiply(quat(r[3], r[4], r[5])), rq); }
    if (H.kick > 0) { const n = H.kick * (H.kk ?? 1), b = v1.set(0, C.back * n, 0).applyQuaternion(Qq); P.add(b); Qq.multiply(q1.setFromAxisAngle(X, -C.up * n)); P.addScaledVector(v1.set(0, 0, 1).applyQuaternion(Qq), .02 * n * (C.up > .1 ? 1 : .3)); }
    if (u < 1) { const arc = Math.sin(u * PI); P.lerpVectors(tp, P, u); P.add(v1.set(-.1, .05, C.hol ? .05 : -.02).multiplyScalar(arc).applyQuaternion(tq)); Qq.slerp(hq, 1 - u); } g.position.copy(P); g.quaternion.copy(Qq); g.updateMatrix();
    // Manos
    const iv = m1.multiplyMatrices(m1.copy(me.A.matrixWorld).invert(), me.root.matrixWorld).clone(), wr = sm(0, .28, d), wl = sm(.55, .95, d), sp = this.spl[k]; if (wr <= 0) { for (const p in this.pr) this.pr[p].visible = false; return; }
    const pR = this.at.R.p.copy(sp.R.p), qR = this.at.R.q.copy(sp.R.q); const kn = g.userData.pomo; let bo = 0; if (kn) { const kk = H.kr || 0; bo = Math.max(sm(.86, .74, kk) * sm(.1, .26, kk), sm(.74, .8, rel) * sm(1, .94, rel)); if (bo > 0) { g.updateMatrixWorld(true); kn.getWorldPosition(v1); g.worldToLocal(v1); pR.lerp(v1.add(v2.set(-.034, .07, -.012)), bo); } }
    pR.applyMatrix4(g.matrix); qR.premultiply(g.quaternion); this.put('R', 'R', dive, pR, qR, wr > .85); if (wr > .85) R.h.scale.setScalar(.001); this.ik(R, -1, v4.copy(pR).applyMatrix4(iv).clone(), wr);
    const pL = this.at.L.p.copy(sp.L.p).applyMatrix4(g.matrix), qL = this.at.L.q.copy(sp.L.q).premultiply(g.quaternion); let kind = C.lk, prop = false; if (rq > 0 || rel > 0) { const K = C.keys; let i = 0; while (i < K.length - 1 && rel > K[i + 1][0]) i++; const a = K[i], b = K[Math.min(i + 1, K.length - 1)], f = b === a ? 0 : sm(0, 1, clamp((rel - a[0]) / (b[0] - a[0]))), hp = pL.clone(), hq = qL.clone(), at = n => { const p = V(), q = Q(); if (n === 'H') return [hp, hq]; if (n === 'B') { p.set(.21, .06, .06).applyMatrix4(T); q.setFromEuler(E.set(1.2, 0, .3)).premultiply(tq); return [p, q]; } p.set(.032 + n[2], -n[0] + .05, n[1] - .012).applyMatrix4(g.matrix); q.copy(sp.L.q); if (C.lk === 'under') q.setFromRotationMatrix(m1.makeBasis(v1.set(0, .3, -.95).normalize(), v2.set(1, 0, 0), v3.set(0, -.95, -.3).normalize())); q.premultiply(g.quaternion); return [p, q]; }, [pa, qa] = at(a[1]), [pb, qb] = at(b[1]); pL.lerpVectors(pa, pb, f); qL.copy(qa).slerp(qb, f); if (a[1] !== 'H' && b[1] !== 'H' || (a[1] === 'H' ? f > .5 : f < .5)) kind = a[1] === 'H' && b[1] === 'H' ? kind : 'pinch'; const iB = K.findIndex(q => q[1] === 'B'), t0 = k === 'rifle' ? K[1][0] : (K[iB]?.[0] + K[iB + 1]?.[0]) / 2, t1 = K[K.length - 2][0]; prop = iB > 0 && rel > t0 && rel < t1; }
    const m = this.pr[k]; for (const p in this.pr) this.pr[p].visible = false; if (m && prop) { m.visible = true; v1.set(0, -.03, .09).applyQuaternion(qL).add(pL).applyMatrix4(m1.copy(g.matrix).invert()); m.position.copy(v1); if (k === 'rifle') m.position.set(0, m.position.y, m.position.z); }
    this.put('L', kind, dive, pL, qL, wl > .85); if (wl > .85) L.h.scale.setScalar(.001); if (wl > 0) this.ik(L, 1, v4.copy(pL).applyMatrix4(iv).clone(), wl);
  }
  put(side, kind, glove, p, q, on) { const m = this.mesh(side, kind, glove); m.visible = on; m.position.copy(p); m.quaternion.copy(q); }
  stow(k) { if (this.cur === k) return; const g = this.guns[k], me = this.me; if (!g) return; g.visible = true; me.root.updateWorldMatrix(true, false); me.T.updateWorldMatrix(true, false); m1.copy(me.root.matrixWorld).invert().multiply(me.T.matrixWorld); g.position.copy(G[k].hol.p).applyMatrix4(m1); g.quaternion.setFromRotationMatrix(m1).multiply(G[k].hol.q); }
  get ready() { return this.dr > .82; }
}
