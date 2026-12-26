// Pescador de pie con esqueleto: anda, corre, nada, salta y recoge cosas. Todas las animaciones se calculan aquí.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp, sm } from './util.js';
import { buildPerson, skinMat } from './person.js';
import { gear, suitGeo } from './reef.js';
import { hexOf } from './style.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HIP = .9, LX = .097, KNEE = .455, ANK = .1;
function skinned(body, mat, bones, wf) {
  const g = body.g.build(), P = g.attributes.position, n = P.count, I = new Uint8Array(n * 4), W = new Float32Array(n * 4), p = V();
  for (let i = 0; i < n; i++) { p.fromBufferAttribute(P, i); const w = wf(p); w.slice(0, 4).forEach(([b, k], j) => { I[i * 4 + j] = b; W[i * 4 + j] = k; }); }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
  const m = new THREE.SkinnedMesh(g, mat); m.castShadow = true; m.frustumCulled = false; return m;
}
const bone = (x, y, z, to) => { const b = new THREE.Bone(); b.position.set(x, y, z); to?.add(b); return b; };

export class Walker {
  constructor(color, av, beard, st = {}, hq = false) {
    this.look0 = [color, av, beard, st];
    const P = buildPerson(st, color, av, beard, { hq, walk: true }), mt = this.mat = skinMat(), root = this.root = new THREE.Group(), body = this.body = new THREE.Group(); root.add(body);
    // Las piernas se unen en una sola malla, ya colocadas bajo la cadera
    const L = P.L; for (const [s, B] of P.legs) { const g = B.g, o = L.g.p.length / 3; for (let i = 0; i < g.p.length; i += 3) { g.p[i] += s * (LX - .142); g.p[i + 2] -= .44; } for (const k of ['p', 'n', 'uv', 'c']) for (const v of g[k]) L.g[k].push(v); for (const k in g.x) for (const v of g.x[k]) L.g.x[k].push(v); for (const i of g.i) L.g.i.push(i + o); }
    const hip = this.hip = bone(0, HIP, 0, body), leg = s => { const t = bone(s * LX, 0, 0, hip), k = bone(0, KNEE + .02 - HIP, 0, t), f = bone(0, ANK - KNEE - .02, 0, k); return { t, k, f }; }; this.L = leg(1); this.R = leg(-1);
    const B = [hip, this.L.t, this.L.k, this.L.f, this.R.t, this.R.k, this.R.f], lm = skinned(L, mt, B, p => { const o = p.x > 0 ? 1 : 4, a = sm(.97, .8, p.y), b = sm(.545, .405, p.y), c = sm(.135, .075, p.y); return [[0, 1 - a], [o, a * (1 - b)], [o + 1, a * b * (1 - c)], [o + 2, a * b * c]]; }); body.add(lm); body.updateMatrixWorld(true); lm.bind(new THREE.Skeleton(B)); lm.userData.p = 'L';
    const T = this.T = new THREE.Group(); T.position.y = -.05; hip.add(T); { const m = P.U.mesh(mt); m.userData.p = 'U'; T.add(m); }
    const A = this.A = new THREE.Group(); A.position.set(0, .54, .02); T.add(A); const ab = [], arm = {}; for (const [s, sh, el] of P.A.J) { const u = bone(sh.x, sh.y, sh.z, A), f = bone(el.x - sh.x, el.y - sh.y, el.z - sh.z, u); arm[s] = { u, f, sh, el }; ab.push(u, f); } this.aL = arm[1]; this.aR = arm[-1];
    const am = skinned(P.A, mt, ab, p => { const o = p.x > 0 ? 0 : 2, e = arm[p.x > 0 ? 1 : -1].el, k = sm(e.y + .055, e.y - .055, p.y); return [[o, 1 - k], [o + 1, k]]; }); A.add(am); body.updateMatrixWorld(true); am.bind(new THREE.Skeleton(ab)); am.userData.p = 'A';
    const N = this.N = new THREE.Group(), K = this.K = new THREE.Group(), lid = this.lid = P.Lid.mesh(mt), eyes = P.E.mesh(mt); N.position.set(0, .6, -.02); K.position.set(0, .19, .02); K.scale.set(1.16, 1.12, 1.12); T.add(N); N.add(K); eyes.position.set(0, .008, .0585); lid.position.copy(eyes.position); { const m = P.N.mesh(mt); m.userData.p = 'N'; K.add(m, eyes, lid); }
    this.ph = Math.random() * 6; this.v = 0; this.sw = 0; this.air = 0; this.bend = 0; this.act = 0; this.lean = 0; this.t = Math.random() * 20;
  }
  // Ponerse o quitarse el equipo de buceo: mismo esqueleto, otra ropa. Se prepara la primera vez y se guarda.
  dive(on, q = 1) {
    if (on && !this.suit) { const [c, av, b, st] = this.look0, acc = new THREE.Color(st.chc != null && hexOf(st, 'chc') || c).toArray(), W = new Walker(c, av, b, { ...st, go: 5, ch: 0, pa: 0, ac: 0, bo: 0 }, q > 1), get = w => { const l = []; w.root.traverse(m => m.isMesh && !m.userData.gear && m.material === w.mat && l.push(m)); return l; }; const A = get(this).filter(m => !m.parent.name), B = get(W); this.skin0 = A.map((m, i) => [m, m.geometry, m.userData.p ? suitGeo(B[i].geometry, m.userData.p, acc) : B[i].geometry]); const G = this.suit = gear(acc, q); for (const [k, to, x, y, z] of [['head', this.K, 0, 0, 0], ['belt', this.T, 0, 0, 0], ['finL', this.L.f, 0, 0, 0], ['finR', this.R.f, 0, 0, 0]]) { const m = G[k]; m.name = 'buceo'; m.traverse(o => { o.userData.gear = true; o.frustumCulled = false; }); m.position.set(x, y, z); to.add(m); } }
    if (this.suit) { for (const [m, a, b] of this.skin0) m.geometry = on ? b : a; for (const k in this.suit) this.suit[k].visible = on; }
  }
  // v: velocidad (m/s) · o: { swim, air, turn (rad/s), look (rad), pick (0..1), talk }
  update(dt, v, o = {}) {
    const e = k => 1 - Math.exp(-dt * k), t = this.t += dt; this.v += (v - this.v) * e(9); this.sw += ((o.swim ? 1 : 0) - this.sw) * e(5); const dv = this.dv = (this.dv || 0) + ((o.dive ? 1 : 0) - (this.dv || 0)) * e(5), kp = this.kp = (this.kp || 0) + dt * lerp(2.6, 5.6, sm(.2, 3, v)); this.air += ((o.air ? 1 : 0) - this.air) * e(12); this.lean += (clamp((o.turn || 0) * .06 * Math.min(1, this.v / 3), -.2, .2) - this.lean) * e(6);
    const s = this.v, mv = sm(.05, .9, s), run = sm(2.2, 4.4, s), amp = lerp(.44, .72, run) * lerp(.55, 1, sm(.3, 1.7, s)), cyc = 4 * .87 * Math.sin(amp) * lerp(1, 1.32, run); this.ph += s / Math.max(.6, cyc) * 6.2832 * dt * (1 - this.sw); const p = this.ph, S = this.sw, W = mv * (1 - S) * (1 - this.air), idle = (1 - mv) * (1 - S);
    const breath = Math.sin(t * 1.5), shift = Math.sin(t * .37) * idle, set = (b, x, y = 0, z = 0) => b.rotation.set(x, y, z);
    // Piernas: péndulo de cadera, flexión en el vuelo y pie que apoya de talón y despega de punta
    for (const [g, q, sd] of [[this.L, 0, 1], [this.R, Math.PI, -1]]) {
      const a = p + q, sn = Math.sin(a), sw = Math.max(0, Math.cos(a + .35)) ** 1.4, st = Math.max(0, -Math.cos(a - .5));
      let th = -(amp * sn + lerp(.05, .2, run)) * W, kn = (lerp(.06, .22, run) + sw * lerp(.95, 1.75, run) + st * lerp(.1, .3, run)) * W, ft = (-.18 * Math.max(0, sn) * (1 - run) + .5 * Math.max(0, -Math.sin(a + .5)) * (1 - sw)) * W;
      th += idle * (-.02 - .05 * Math.max(0, sd * shift)); kn += idle * .1 * Math.max(0, sd * shift); const k = this.air * (1 - S); th += k * (sd > 0 ? -.75 : -.25); kn += k * (sd > 0 ? 1.15 : .7); ft += k * .35;
      const f = lerp(Math.sin(t * 9 + q), Math.sin(kp + q), dv) * S, la = Math.sin(kp + q - 1); th += f * lerp(.3, .36, dv) + S * lerp(.06, -.02, dv); kn += S * lerp(.22 + Math.max(0, -f) * .35, .2 + la * .16, dv); ft += S * lerp(.9, 1.12 - Math.cos(kp + q - .9) * .3, dv); if (o.pick) { const c = Math.sin(o.pick * Math.PI); th -= c * 1.05; kn += c * 1.5; ft -= c * .45; }
      set(g.t, th, 0, sd * (.03 - .015 * W)); set(g.k, kn); set(g.f, ft - (idle > .5 ? (th + kn) * idle : 0) * .9);
    }
    const c2 = Math.cos(p * 2 + .4), dn = o.pick ? Math.sin(o.pick * Math.PI) : 0; this.hip.position.set(Math.sin(p) * -.018 * W + shift * .022, HIP + W * lerp(c2 * .017 - .012, c2 * .045 - .035, run) - dn * .4 + breath * .002 * idle, 0); set(this.hip, 0, Math.sin(p) * .1 * W, (Math.sin(p) * .035 - 0) * W + shift * .025);
    // Tronco y cabeza contrarrestan la cadera
    const dg = o.dig != null, ds = dg ? Math.sin(o.dig * 6.2832) : 0;
    set(this.T, W * lerp(.05, .2, run) + dn * .75 + (dg ? .5 + ds * .2 : 0) + S * -.12 + breath * .008, -Math.sin(p) * lerp(.16, .26, run) * W + Math.sin(t * 2.2) * .28 * S * (1 - dv * .85), -shift * .04 - this.lean * .5); this.T.position.y = -.05;
    const lk = clamp(o.look || 0, -.9, .9); this.lk = (this.lk || 0) + (lk - (this.lk || 0)) * e(5); set(this.N, -W * lerp(.03, .15, run) - S * .95 + dn * .2 + Math.sin(t * .47) * .04 * idle, Math.sin(p) * .06 * W + this.lk + (Math.sin(t * .31) * .28 + Math.sin(t * .83) * .06) * idle * (o.look ? .2 : 1), 0); const b = (t * .27 + .3) % 1; this.lid.rotation.x = b < .035 ? .72 * Math.sin(b / .035 * Math.PI) : 0;
    // Brazos
    for (const [g, q, sd] of [[this.aL, Math.PI, 1], [this.aR, 0, -1]]) {
      const sn = Math.sin(p + q); let x = -(sn * lerp(.42, .72, run) + run * .1) * W, f = -(lerp(.16, 1.45, run) + Math.max(0, sn) * lerp(.28, .25, run)) * W, z = sd * (.06 + run * .05 * W + breath * .006), y = 0; x += -.03 * idle; f -= (.14 + breath * .015) * idle; x -= this.air * .5 * (1 - S); z += sd * this.air * .6 * (1 - S); f -= this.air * .5 * (1 - S);
      if (S > .02) { const a = t * 4.4 + q, m = a % 6.2832; x = lerp(x, -m - .2, S); if (m > 5.9 || m < .1) x = lerp(x, x, 1); f = lerp(f, -.25 - .9 * Math.max(0, Math.sin(m - 3.3)), S); z = lerp(z, sd * .22, S); if (dv > .01) { const u = Math.sin(t * 1.1 + sd * .4); x = lerp(x, .12 + u * .07, dv); f = lerp(f, -.28 - u * .08, dv); z = lerp(z, sd * .2, dv); } }
      if (dn && sd < 0) { x = lerp(x, -1.15, dn); f = lerp(f, -.2, dn); } if (o.talk && sd < 0) { const k = .5 + .5 * Math.sin(t * .9), w = sm(.55, .9, k); x -= w * .55; f -= w * (1.1 + Math.sin(t * 6) * .16); }
      if (dg) { x = -.62 + ds * .16 - (sd > 0 ? .22 : 0); f = -.42 - ds * .12; z = -sd * .16; }
      if (o.hold) { x = lerp(x, -.55, o.hold); f = lerp(f, -1.25, o.hold); z = lerp(z, -sd * .1, o.hold); } set(g.u, x, y, z); set(g.f, f);
    }
    // Apuntar: el tronco gira hacia el blanco y el brazo compensa la inclinación del cuerpo. Con armas largas, las dos manos.
    const H = this.hold; if (H && H.k > .01) {
      const k = H.k, r = H.rel, L = H.two, ko = H.kick * (L ? .2 : .5); this.T.rotation.y = lerp(this.T.rotation.y, H.yaw + (L ? .32 : .1), k * (1 - S)); this.T.rotation.x -= H.kick * (L ? .09 : .05) * (1 - S); this.N.rotation.y = lerp(this.N.rotation.y, L ? -.3 : -.08, k); if (S > .5) this.N.rotation.x -= .1 * k;
      const up = -(Math.PI / 2 + H.el + ko) - this.T.rotation.x - S * 1.28 - (H.pit || 0) + r * .55, B = (g, x, y, z, f) => { set(g.u, lerp(g.u.rotation.x, x, k), lerp(g.u.rotation.y, y, k), lerp(g.u.rotation.z, z, k)); g.f.rotation.x = lerp(g.f.rotation.x, f, k); };
      if (L) { B(this.aR, up + .5, 0, .02, -.5 - r * .5); B(this.aL, up + .2, 0, -.5, -.14 - r * .45); } else { B(this.aR, up + .06, 0, .06, -.06 - r * 1); if (r > .02) B(this.aL, -1.05, 0, -.42, -1.1); }
    }
    // Al nadar el cuerpo se tumba hacia delante, a ras de agua
    this.body.rotation.x = S * 1.28; this.body.rotation.z = -this.lean + Math.sin(t * 2.2) * .16 * S * (1 - dv * .75); this.body.position.set(0, S * (-.02 + Math.sin(t * 4.4) * .025), -S * .95);
  }
  dispose() { this.root.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); o.skeleton?.dispose?.(); }); this.root.removeFromParent(); }
}
