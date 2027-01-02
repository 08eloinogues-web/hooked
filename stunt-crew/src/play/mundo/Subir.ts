import * as THREE from 'three/webgpu';
import { G, RAPIER, groups } from '../../physics/Physics';
import { mixPose, pose, smooth } from '../../player/pose';
import type { Command } from '../../player/PlayerController';
import type { Game } from '../../game/Game';
import type { Car } from '../Car';

const D = Math.PI / 2, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), _v = new THREE.Vector3(), lerp = (a: number, b: number, k: number) => a + (b - a) * k;
type L3 = [number, number, number];
/** Subir y bajar del coche: ir a la puerta, abrirla, sentarse, cerrarla. Y al revés. */
export class Subir {
  private car: Car | null = null; private t = 0; private fin: () => void = () => {}; private mezcla = 0; private pasos: { t: number; f: (k: number) => void; al?: () => void }[] = []; private i = 0; private suelo = 0; private andando = 0;
  constructor(private g: Game) {}
  get on() { return !!this.car; }
  /** Mientras se acerca manda el andar; después, la escena. */
  get camina() { return this.andando > 0; }
  private at(p: L3) { return this.car!.auto.root.localToWorld(_v.set(...p)).clone(); }
  private pon(p: L3, yaw: number, y: number | null = null) { const w = this.at(p), s = this.g.player.s; s.x = w.x; s.z = w.z; s.y = y ?? w.y; s.yaw = wrap(yaw); }
  /** ¿Hay sitio para abrir y estar de pie junto a la puerta? */
  libre(car: Car) { const a = car.auto, W = a.d.W; a.root.updateWorldMatrix(true, false); for (const [x, z] of [[a.M.B - 0.2, -(W + 0.45)], [a.M.A - 0.35, -(W + 0.6)]]) { const p = a.root.localToWorld(_v.set(x, 0, z)); if (this.g.ph.world.intersectionWithShape({ x: p.x, y: p.y + 1.02, z: p.z }, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Capsule(0.45, 0.2), undefined, groups(G.PLAYER, G.WORLD))) return null; } const p = a.root.localToWorld(_v.set(a.M.B - 0.2, 0, -(W + 0.45))); return { x: p.x, z: p.z }; }
  private junto(): L3 { const a = this.car!.auto; return [a.M.B - 0.2, 0, -(a.d.W + 0.45)]; }
  private sentado(): L3 { const [x, , z] = this.car!.auto.d.asiento; return [x, 0, -z]; }
  private mano(l: 'L' | 'R', dentro: boolean) { const w = this.at(this.car!.auto.tirador(dentro)), s = this.g.player.s; s[l === 'L' ? 'handL' : 'handR'] = [w.x, w.y, w.z]; }
  /** Por dónde pasan los ojos: de pie junto a la puerta, agachando la cabeza por debajo del techo, y al asiento. Y hacia dónde se van. */
  get cruza() { return !this.andando && this.mezcla < 0.6 && (this.mezcla > 0.02 || Math.abs(wrap(this.g.cam.yaw + Math.PI - this.g.player.s.yaw)) > 0.75); }
  ojo(dt: number): THREE.Vector3 | null {
    if (!this.car || this.andando) return null; const a = this.car.auto, s = this.g.player.s, [x, y, z] = a.d.asiento, k = this.mezcla, b: L3 = [x - 0.06, Math.min(a.d.H - 0.34, y + 0.7), -(a.d.W + 0.26)], c = this.g.cam, h = 1 - Math.exp(-dt * 4.5); a.root.updateWorldMatrix(true, false); const pie = new THREE.Vector3(s.x - Math.sin(c.yaw) * 0.1, this.suelo + 1.6, s.z - Math.cos(c.yaw) * 0.1), medio = this.at(b), o = k < 0.3 ? pie.lerp(medio, k / 0.3) : medio.lerp(this.at([x + 0.03, y + 0.63, -z]), (k - 0.3) / 0.7);
    const t = this.at(a.tirador(false)), fr = this.car.yaw + Math.PI, Y = k < 0.05 ? Math.atan2(o.x - t.x, o.z - t.z) : fr, q = k < 0.05 ? 0.42 : 0.1; c.yaw += wrap(Y - c.yaw) * h * (k < 0.05 ? 0.7 : 1); c.pitch += (q - c.pitch) * h; return o;
  }
  private suelta() { const s = this.g.player.s; s.handL = s.handR = null; }
  /** El cuerpo entre de pie (0) y sentado (1). */
  private cuerpo() { const c = this.g.crew, a = this.car!.auto, o = pose(); c.posa = (p) => { const k = this.mezcla; if (k < 0.002) { c.root.scale.setScalar(1); return p; } const H = c.hands, w = { L: H.L.w, R: H.R.w, l: H.L.pos.clone(), r: H.R.pos.clone() }, q = a.postura(c), e = smooth(k); H.L.pos.lerp(w.l, w.L * (1 - e)); H.R.pos.lerp(w.r, w.R * (1 - e)); H.L.w = Math.max(w.L * (1 - e), e * e); H.R.w = Math.max(w.R * (1 - e), e * e); c.root.scale.setScalar(lerp(1, a.talla, e)); mixPose(o, p, q, e); o[1] = lerp(p[1], q[1], smooth(Math.min(1, k * 1.45))); return o; }; }
  entra(car: Car, fin: () => void) {
    const p = this.libre(car); if (!p) return false; const s = this.g.player; this.car = car; this.fin = fin; this.mezcla = 0; this.suelta(); this.andando = 0.001; this.camino = [];
    // por el otro lado hay que dar la vuelta, por el morro o por la cola, lo que pille más cerca
    const a = car.auto, l = a.root.worldToLocal(_v.set(s.s.x, s.s.y, s.s.z)), W = a.d.W + 0.55, x = l.x > (a.d.xn + a.d.xt) / 2 ? a.d.xn + 0.55 : a.d.xt - 0.55; if (l.z > -a.d.W * 0.9) { if (l.x < a.d.xn + 0.2 && l.x > a.d.xt - 0.2) this.camino.push([x, 0, Math.max(l.z, W)]); this.camino.push([x, 0, -W]); } else if (l.x > a.d.xn) this.camino.push([a.M.A + 0.2, 0, -W - 0.2]); this.camino.push(this.junto()); this.i = 0; this.t = 0; this.tramo = this.quieto = 0; this.suelo = s.s.y; return true;
  }
  private camino: L3[] = []; private tramo = 0; private cerca = 0; private quieto = 0;
  /** De camino a la puerta: hacia el siguiente punto, a paso ligero. */
  manda(c: Command): Command {
    if (!this.car || !this.andando || !this.camino.length) return c; const s = this.g.player.s, w = this.at(this.camino[0]), dx = w.x - s.x, dz = w.z - s.z, l = Math.hypot(dx, dz), ultimo = this.camino.length === 1; if (l < (ultimo ? 0.16 : 0.4)) { this.camino.shift(); if (!this.camino.length) { this.andando = 0; this.abre(); } return c; } // con algo en medio no se queda empujando: un corte y ya está junto a la puerta
    if (this.tramo !== this.camino.length || l < this.cerca - 0.05) { this.tramo = this.camino.length; this.cerca = l; this.quieto = 0; } else if (++this.quieto > 45) { const j = this.at(this.junto()); this.camino = []; this.andando = 0; this.quieto = this.tramo = 0; this.g.funde(0.5); this.g.player.teleport(j.x, j.y + 0.03, j.z, this.car.yaw - D); this.abre(); return { ...c, x: 0, z: 0 }; }
    if (this.g.primera && l > 0.3) this.g.cam.yaw += wrap(Math.atan2(-dx, -dz) - this.g.cam.yaw) * 0.07; const k = ultimo ? Math.min(1, l * 1.8 + 0.25) : 1; return { ...c, x: (dx / l) * k, z: (dz / l) * k, walk: ultimo && l < 1 };
  }
  private abre() {
    const a = this.car!.auto, s = this.g.player, J = this.junto(), S = this.sentado(), M: L3 = [S[0] - 0.02, 0, -(a.d.W + 0.2)], y = this.car!.yaw, Y = y - D; const de = this.car!.auto.root.worldToLocal(_v.set(s.s.x, s.s.y, s.s.z)).clone(), g0 = s.s.yaw; s.seat(true); this.cuerpo(); this.suelo = s.s.y; const y1 = this.at([0, 0, 0]).y;
    this.pasos = [{ t: 0.3, f: (k) => { const e = smooth(k); this.pon([lerp(de.x, J[0], e), 0, lerp(de.z, J[2], e)], g0 + wrap(Y - g0) * e, this.suelo); this.mano('L', false); }, al: () => this.g.audio.clunk(0.5) }, { t: 0.42, f: (k) => { a.puerta(smooth(k)); this.pon(J, Y, this.suelo); this.mano('L', false); } },
      { t: 0.42, f: (k) => { const e = smooth(k); this.suelta(); this.pon([lerp(J[0], M[0], e), 0, lerp(J[2], M[2], e)], Y + D * 0.8 * e, this.suelo); this.mezcla = 0.3 * e; } }, { t: 0.55, f: (k) => { const e = smooth(k); this.pon([lerp(M[0], S[0], e), 0, lerp(M[2], S[2], e)], Y + D * (0.8 + 0.2 * e), lerp(this.suelo, y1, e)); this.mezcla = 0.3 + 0.7 * e; } },
      { t: 0.36, f: (k) => { a.puerta(1 - smooth(k)); this.pon(S, y, y1); if (k < 0.8) this.mano('L', true); else this.suelta(); }, al: () => { a.puerta(0); this.g.audio.clunk(1.1); } }]; this.i = 0; this.t = 0;
  }
  baja(car: Car, fin: () => void) {
    const p = this.libre(car); if (!p) return false; this.car = car; this.fin = fin; this.andando = 0; const a = car.auto, s = this.g.player, J = this.junto(), S = this.sentado(), M: L3 = [S[0] - 0.02, 0, -(a.d.W + 0.2)], y = car.yaw, Y = y - D; const w = this.at(J), h = this.g.ph.world.castRay(new RAPIER.Ray({ x: w.x, y: w.y + 1, z: w.z }, { x: 0, y: -1, z: 0 }), 2.4, true, undefined, groups(G.PLAYER, G.WORLD)), su = h ? w.y + 1 - h.timeOfImpact : w.y, y1 = this.at([0, 0, 0]).y; s.s.mode = 'seat'; this.mezcla = 1; this.pon(S, y, y1); Object.assign(s.prev, { x: s.s.x, y: s.s.y, z: s.s.z, yaw: s.s.yaw }); this.cuerpo(); this.g.crew.root.visible = true;
    this.pasos = [{ t: 0.4, f: (k) => { this.pon(S, y, y1); this.mano('L', true); a.puerta(smooth(k)); }, al: () => this.suelta() }, { t: 0.5, f: (k) => { const e = smooth(k); this.pon([lerp(S[0], M[0], e), 0, lerp(S[2], M[2], e)], Y + D * (1 - 0.2 * e), lerp(y1, su, e)); this.mezcla = 1 - 0.7 * e; } }, { t: 0.42, f: (k) => { const e = smooth(k); this.pon([lerp(M[0], J[0], e), 0, lerp(M[2], J[2], e)], Y + D * 0.8 * (1 - e), su); this.mezcla = 0.3 * (1 - e); } },
      { t: 0.36, f: (k) => { this.pon(J, Y, su); this.mano('L', false); a.puerta(1 - smooth(k)); }, al: () => { a.puerta(0); this.suelta(); this.g.audio.clunk(1); } }]; this.i = 0; this.t = 0; this.g.audio.clunk(0.5); return true;
  }
  private cierra() { const c = this.g.crew; c.posa = null; c.root.scale.setScalar(1); this.suelta(); const f = this.fin; this.car = null; this.pasos = []; f(); }
  /** Si algo lo interrumpe, se acaba de golpe pero acabado. */
  corta() { if (!this.car) return; this.car.auto.puerta(0); this.andando = 0; this.cierra(); }
  tick(dt: number) {
    if (!this.car) return; if (this.andando) { this.andando += dt; if (this.andando > 7) this.cierra(); return; }
    const q = this.pasos[this.i]; this.t = Math.min(1, this.t + dt / q.t); q.f(this.t); if (this.t >= 1) { this.t = 0; this.i++; q.al?.(); if (this.i >= this.pasos.length) this.cierra(); }
  }
}
