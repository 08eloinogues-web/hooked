import * as THREE from 'three/webgpu';
import { CrewModel } from './CrewModel';
import type { PlayerState } from './PlayerController';
import { cadence, dutyAt, gaitPose } from './gait';
import { N, P, Pose, damp, mixPose, pose, rad, sat, smooth } from './pose';

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const _w = new THREE.Vector3();
interface Foot { x: number; z: number; yaw: number; fx: number; fz: number; fyaw: number; t: number; dur: number }
/** World height under a point, or null when nothing is within reach. */
export type GroundProbe = (x: number, y: number, z: number) => number | null;

/** Reads PlayerState only, so the same code can animate a remote player from a network snapshot. */
export class Animator {
  phase = 0; onFootstep: (side: 0 | 1, speed: number) => void = () => {};
  private loco = pose(); private stand = pose(); private air = pose(); private cur = pose(); private out = pose(); private rec = pose();
  private move = 0; private airW = 0; private crouch = 0; private crouchV = 0; private lean = 0; private turnLean = 0; private carryW = 0; private pushW = 0; private look = { y: 0, p: 0 }; /** nadie respira al mismo compás que el de al lado */ private t = Math.random() * 60; private lands = 0; private jumps = 0;
  private feet: Foot[] = [0, 1].map(() => ({ x: 0, z: 0, yaw: 0, fx: 0, fz: 0, fyaw: 0, t: 1, dur: 0.26 })); private planted = false; private ground = [0, 0]; private hipDrop = 0; private recW = 0; private shoveW = 0; private lastStep = 0;

  constructor(private m: CrewModel, private probe: GroundProbe) {}

  update(s: PlayerState, dt: number) {
    this.t += dt; const t = this.t, legs = this.m.legLength / 0.86;
    // ------------------------------------------------ locomotion
    const v = s.speed, moving = v > 0.25 && s.mode !== 'air'; this.move += ((moving ? 1 : 0) - this.move) * damp(moving ? 13 : 9, dt); if (this.move < 0.01 && !moving) this.move = 0;
    const old = this.phase; if (s.mode !== 'air') this.phase = (this.phase + cadence(Math.max(v, 0.3)) * dt * (moving ? 1 : this.move)) % 1;
    if (moving && s.mode === 'ground') for (const k of [0, 1] as const) { const a = (old + k * 0.5) % 1, b = (this.phase + k * 0.5) % 1; if (b < a) this.onFootstep(k, v); }
    this.lean += (THREE.MathUtils.clamp(s.accel * 0.017, -0.2, 0.19) - this.lean) * damp(8, dt); this.turnLean += (THREE.MathUtils.clamp(-s.yawRate * v * 0.0105, -0.3, 0.3) - this.turnLean) * damp(7, dt);
    gaitPose(this.loco, this.phase, Math.max(v, 0.3), this.lean, legs); const L = this.loco; this.rumbo(s, L, dt); L[P.hr] += this.turnLean * 0.7; L[P.sr] += this.turnLean * 0.45; L[P.nr] -= this.turnLean * 0.7; L[P.hx] -= this.turnLean * 0.3; L[P.syaw] += THREE.MathUtils.clamp(s.yawRate * 0.05, -0.25, 0.25);
    // ------------------------------------------------ standing: weight shifts, breath, and real steps to re-plant the feet
    this.idle(s, dt, t);
    mixPose(this.cur, this.stand, this.loco, smooth(this.move));
    // ------------------------------------------------ airborne
    if (s.jumpCount !== this.jumps) { this.jumps = s.jumpCount; this.lead = this.phase < 0.5 ? 1 : -1; }
    const inAir = s.mode === 'air' && s.airTime > 0.02; this.airW += ((inAir ? 1 : 0) - this.airW) * damp(inAir ? 14 : 20, dt); if (this.airW > 0.002) { this.airPose(s); mixPose(this.cur, this.cur, this.air, smooth(this.airW)); }
    // ------------------------------------------------ landing: a damped spring takes the impact through the legs
    if (s.landCount !== this.lands) { this.lands = s.landCount; const i = Math.min(s.landImpact, 14) * (s.softLanding ? 0.7 : 1); this.crouchV += i * 0.36; this.phase = this.lead > 0 ? 0.02 : 0.52; }
    this.crouchV += (-this.crouch * 210 - this.crouchV * 19) * dt; this.crouch = THREE.MathUtils.clamp(this.crouch + this.crouchV * dt, -0.03, 0.42); const c = this.cur, k = this.crouch;
    c[P.hy] -= k; c[P.hz] -= k * 0.22; c[P.hp] += k * 0.9; c[P.sp] += k * 0.9; c[P.np] -= k * 1.3; c[P.laf] += k * 0.7; c[P.raf] += k * 0.7; c[P.laa] += k * 0.6; c[P.raa] += k * 0.6; c[P.lel] += k * 0.9; c[P.rel] += k * 0.9;
    // ------------------------------------------------ agacharse: cadera abajo, un pie adelantado, y hasta la rodilla si hay que llegar al suelo
    const a1 = smooth(Math.min(1, s.agacha)), a2 = smooth(Math.max(0, s.agacha - 1)), quieto = 1 - smooth(this.move); if (a1 > 0.001) { c[P.hy] -= a1 * 0.29 + a2 * 0.17; c[P.hz] -= a1 * 0.1; c[P.hp] += a1 * 0.34 + a2 * 0.16; c[P.sp] += a1 * 0.3 + a2 * 0.16; c[P.np] -= a1 * 0.5 + a2 * 0.12; const f = a1 * quieto; c[P.lfz] += f * 0.14 + a2 * 0.05; c[P.rfz] -= f * 0.2 + a2 * 0.08; c[P.rfp] -= f * 0.55 + a2 * 0.3; c[P.lfx] += f * 0.03; c[P.rfx] -= f * 0.03; c[P.laf] += a1 * 0.35; c[P.raf] += a1 * 0.35; c[P.lel] += a1 * 0.6; c[P.rel] += a1 * 0.6; }
    // ------------------------------------------------ sentarse: los pies se quedan, el cuerpo se echa adelante y la cadera baja hacia atrás hasta el asiento
    if (s.porte && !s.carrying) { const q = s.porte[0], w = smooth(this.move), B = s.porte[1]; c[P.sp] += q * 0.8; c[P.hp] += q * 0.3; c[P.np] -= q * 0.9; if (w > 0.01) { c[P.laf] *= 1 + (B - 1) * w; c[P.raf] *= 1 + (B - 1) * w; } }
    const st = s.sentado ?? 0; if (st > 0.001) { const e = smooth(st), f = Math.sin(Math.PI * st), m = (k: number, v: number) => (c[k] += (v - c[k]) * e); m(P.hy, 0.56 - this.m.hipHeight); m(P.hz, -0.42); m(P.hp, -0.1); m(P.sp, 0.07 + Math.sin(t * 0.4) * 0.02); m(P.np, 0.04); m(P.hyaw, 0); m(P.hr, 0); c[P.hp] += f * 0.42; c[P.sp] += f * 0.42; c[P.np] -= f * 0.5; m(P.lfx, 0.125); m(P.rfx, -0.12); m(P.lfz, 0.06); m(P.rfz, 0.13); m(P.lfp, 0); m(P.rfp, 0); m(P.lfy, 0); m(P.rfy, 0); }
    // ------------------------------------------------ hard landing: drop to a hand, then push back up
    const r = s.mode === 'recover' ? smooth(s.modeTime / 0.12) * (1 - smooth((s.modeTime - 0.5) / 0.55)) : 0; this.recW += (r - this.recW) * damp(24, dt); if (this.recW > 0.002) { this.recoverPose(); mixPose(this.cur, this.cur, this.rec, this.recW); }
    // ------------------------------------------------ hands: carrying, pushing, shoving
    this.upper(s, dt);
    // ------------------------------------------------ gaze follows the camera within a comfortable range
    const dy = wrap(s.lookYaw - s.yaw), see = Math.abs(dy) < 2.0 ? 1 : 0; const ly = THREE.MathUtils.clamp(dy, -1.05, 1.05) * see * (1 - sat((v - 3) / 4) * 0.6), lp = THREE.MathUtils.clamp(-s.lookPitch, -0.45, 0.4) * see; this.look.y += (ly - this.look.y) * damp(5, dt); this.look.p += (lp - this.look.p) * damp(5, dt); const cb = s.cab;
    mixPose(this.out, this.out, this.cur, damp(38, dt)); const o = this.out; if (dt > 0.09) o.set(this.cur); const w = this.grounded(s, o, dt);
    const save = [o[P.nyaw], o[P.np], o[P.syaw], o[P.hy], o[P.lfy], o[P.rfy]]; const nr = o[P.nr]; if (cb) { o[P.np] += cb[0]; o[P.nyaw] += cb[1]; o[P.nr] += cb[2]; } o[P.nyaw] += this.look.y * 0.8; o[P.np] += this.look.p; o[P.syaw] += this.look.y * 0.2; o[P.hy] += w.hip; o[P.lfy] += w.l; o[P.rfy] += w.r;
    this.m.apply(o); [o[P.nyaw], o[P.np], o[P.syaw], o[P.hy], o[P.lfy], o[P.rfy]] = save; o[P.nr] = nr;
  }
  /** Andar hacia donde no se mira: los pies van por donde va el cuerpo, la cadera acompaña a medias y el pecho sigue al frente. */
  private sesgo = 0;
  private rumbo(s: PlayerState, L: Pose, dt: number) {
    const v = Math.hypot(s.vx, s.vz), d = v > 0.3 && s.mode === 'ground' ? wrap(Math.atan2(s.vx, s.vz) - s.yaw) : 0; const q = Math.abs(d) > 0.3 || Math.abs(this.sesgo) > 0.3 ? d : 0; this.sesgo = wrap(this.sesgo + wrap(q - this.sesgo) * damp(14, dt)); const e = this.sesgo; if (Math.abs(e) < 0.02) return; const c = Math.cos(e), n = Math.sin(e);
    for (const [k, l] of [[P.lfx, 1], [P.rfx, -1]] as const) { const z = L[k + 2]; L[k] += z * n; L[k + 2] = z * c + Math.abs(n) * l * 0.075 * (n > 0 ? -1 : 1); if (c < 0) L[k + 3] *= 1 + c * 0.75; } const g = 0.5 * n * (c < -0.2 ? -1 : 1); L[P.hyaw] += g; L[P.syaw] -= g * 0.95; L[P.lfyaw] += g * 0.85; L[P.rfyaw] += g * 0.85; L[P.hp] *= c; L[P.sp] = L[P.sp] * (0.5 + 0.5 * c) + 0.03; L[P.hx] += L[P.hz] * n; L[P.hz] *= c;
  }
  /** lo que se empuña no se escapa de la mano: sin retraso */ firme = false; private lead = 1; private work = { L: 0, R: 0 }; private workAt = { L: new THREE.Vector3(), R: new THREE.Vector3() }; private bend = 0;

  private idle(s: PlayerState, dt: number, t: number) {
    const o = this.stand; o.fill(0); const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw); const home = (i: number) => { const lx = i ? -0.115 : 0.115, lz = i ? -0.045 : 0.045; return { x: s.x + lx * cy + lz * sy, z: s.z - lx * sy + lz * cy, yaw: s.yaw + (i ? -0.2 : 0.17) }; };
    if (this.move > 0.55 || s.mode === 'air') this.planted = false;
    else if (!this.planted) { this.planted = true; for (const i of [0, 1]) { const k = i ? P.rfx : P.lfx, f = this.feet[i], lx = this.out[k], lz = this.out[k + 2]; const h = home(i); f.fx = f.x = s.x + lx * cy + lz * sy; f.fz = f.z = s.z - lx * sy + lz * cy; f.fyaw = f.yaw = s.yaw; if (Math.hypot(h.x - f.x, h.z - f.z) > 0.05) { f.x = h.x; f.z = h.z; f.yaw = h.yaw; f.t = i ? -0.55 : 0; } else f.t = 1; } }
    if (this.planted) for (const i of [0, 1]) { const f = this.feet[i], h = home(i); if (Math.hypot(h.x - f.x, h.z - f.z) > 0.75) { f.fx = f.x = h.x; f.fz = f.z = h.z; f.fyaw = f.yaw = h.yaw; f.t = 1; } }
    if (this.planted) {
      const busy = this.feet.some((f) => f.t < 1);
      for (const i of [0, 1]) { const f = this.feet[i], h = home(i); if (f.t < 1) { f.t += dt / f.dur; f.x += (h.x - f.x) * damp(10, dt); f.z += (h.z - f.z) * damp(10, dt); f.yaw += wrap(h.yaw - f.yaw) * damp(10, dt); if (f.t >= 1) { f.fx = f.x; f.fz = f.z; f.fyaw = f.yaw; this.onFootstep(i as 0 | 1, 0.6); } } else if (!busy && this.t - this.lastStep > 0.1 && (Math.hypot(h.x - f.x, h.z - f.z) > 0.13 || Math.abs(wrap(h.yaw - f.yaw)) > 0.5)) { const e = this.feet[1 - i], eh = home(1 - i); const mine = Math.abs(wrap(h.yaw - f.yaw)) + Math.hypot(h.x - f.x, h.z - f.z) * 3, other = Math.abs(wrap(eh.yaw - e.yaw)) + Math.hypot(eh.x - e.x, eh.z - e.z) * 3; if (mine >= other) { f.t = 0; this.lastStep = this.t; break; } } }
    }
    for (const i of [0, 1]) { const k = i ? P.rfx : P.lfx, f = this.feet[i], h = home(i); const u = this.planted ? smooth(f.t) : 1, wx = this.planted ? f.fx + (f.x - f.fx) * u : h.x, wz = this.planted ? f.fz + (f.z - f.fz) * u : h.z, yw = this.planted ? f.fyaw + wrap(f.yaw - f.fyaw) * u : h.yaw; const dx = wx - s.x, dz = wz - s.z; o[k] = dx * cy - dz * sy; o[k + 2] = dx * sy + dz * cy; const arc = this.planted && f.t > 0 && f.t < 1 ? Math.sin(Math.PI * f.t) : 0; o[k + 1] = arc * 0.055; o[k + 3] = -arc * 0.28; o[k + 4] = wrap(yw - s.yaw); }
    const br = Math.sin(t * 1.55), sh = Math.sin(t * 0.31) + 0.45 * Math.sin(t * 0.73 + 1), sl = Math.sin(t * 0.21 + 2);
    const mid = (o[P.lfx] + o[P.rfx]) / 2; o[P.hx] = mid + sh * 0.021; o[P.hz] = (o[P.lfz] + o[P.rfz]) / 2 - 0.012; o[P.hy] = -0.019 - Math.abs(sh) * 0.004 + br * 0.0015; o[P.hr] = -sh * 0.026; o[P.hyaw] = 0.05 + sl * 0.03; o[P.hp] = 0.01;
    o[P.sp] = 0.035 + br * 0.012; o[P.sr] = sh * 0.03; o[P.syaw] = -0.05 + sl * 0.03; o[P.np] = -0.02 - br * 0.008; o[P.nr] = -sh * 0.01; o[P.nyaw] = 0.12 * Math.sin(t * 0.17) + 0.06 * Math.sin(t * 0.43);
    o[P.laf] = 0.03 + br * 0.01 + sl * 0.03; o[P.raf] = -0.02 + br * 0.01 - sl * 0.03; o[P.laa] = 0.1 + br * 0.008; o[P.raa] = 0.11 + br * 0.008; o[P.lat] = 0.22; o[P.rat] = 0.2; o[P.lel] = 0.30 + br * 0.01; o[P.rel] = 0.26 + sl * 0.03; o[P.lwr] = 0.1; o[P.rwr] = 0.08; o[P.lcl] = o[P.rcl] = br * 0.012; o[P.lcu] = 0.34; o[P.rcu] = 0.42;
  }

  private airPose(s: PlayerState) {
    const o = this.air; o.fill(0); const fall = smooth((-s.vy + 1.5) / 8), rise = 1 - fall, run = sat(s.speed / 5), reach = smooth((-s.vy - 3) / 6); const A = this.lead > 0; const [fk, bk] = A ? [P.lfx, P.rfx] : [P.rfx, P.lfx];
    const ft = (k: number, side: number, y: number, z: number, p: number) => { o[k] = side * 0.1; o[k + 1] = y; o[k + 2] = z; o[k + 3] = p; };
    ft(fk, A ? 1 : -1, 0.34 * rise + 0.16 * fall, 0.17 + 0.16 * run * rise, rad(-14 - 10 * rise + 12 * reach)); ft(bk, A ? -1 : 1, 0.2 * rise + 0.24 * fall, -0.12 - 0.3 * run * rise - 0.04 * fall, rad(-52 * rise - 26 * fall + 14 * reach));
    const flail = Math.sin(this.t * 9) * reach * 0.16; o[P.hp] = 0.1 * rise + 0.16 * fall; o[P.sp] = 0.08 + 0.22 * fall; o[P.np] = -0.1 + 0.18 * fall; o[P.hyaw] = (A ? -1 : 1) * 0.12 * rise; o[P.syaw] = (A ? 1 : -1) * 0.22 * rise; o[P.hy] = 0.02;
    const f = A ? [-0.35, 0.95] : [0.95, -0.35]; o[P.laf] = f[0] * rise * (0.4 + 0.6 * run) + (0.35 + flail) * fall; o[P.raf] = f[1] * rise * (0.4 + 0.6 * run) + (0.35 - flail) * fall; o[P.laa] = 0.42 * rise + (1.0 + flail) * fall; o[P.raa] = 0.42 * rise + (1.05 - flail) * fall; o[P.lat] = o[P.rat] = 0.25; o[P.lel] = 0.95 * rise + 0.62 * fall; o[P.rel] = 0.95 * rise + 0.58 * fall; o[P.lwr] = o[P.rwr] = 0.1; o[P.lcl] = o[P.rcl] = 0.12 * fall; o[P.lcu] = o[P.rcu] = 0.3;
  }

  private recoverPose() { // three-point landing
    const o = this.rec; o.fill(0); o[P.hy] = -0.43; o[P.hz] = -0.1; o[P.hp] = 0.62; o[P.sp] = 0.66; o[P.syaw] = -0.24; o[P.np] = -0.78; o[P.nyaw] = 0.1; o[P.lfx] = 0.17; o[P.lfz] = 0.24; o[P.lfyaw] = 0.2; o[P.rfx] = -0.15; o[P.rfz] = -0.26; o[P.rfp] = rad(-52); o[P.rfyaw] = -0.15;
    o[P.raf] = 0.98; o[P.raa] = 0.22; o[P.rel] = 0.16; o[P.rwr] = -0.5; o[P.laf] = 0.1; o[P.laa] = 0.95; o[P.lel] = 0.7; o[P.lat] = 0.2; o[P.lcu] = 0.3; o[P.rcu] = 0.1;
  }

  private upper(s: PlayerState, dt: number) {
    const c = this.cur, H = this.m.hands; const carry = s.carrying ? 1 : 0; this.carryW += (carry - this.carryW) * damp(carry ? 11 : 13, dt); this.pushW += (s.pushing * (1 - carry) - this.pushW) * damp(9, dt); const sh = s.shove > 0 ? Math.sin(Math.PI * sat((0.5 - s.shove) / 0.42)) : 0; this.shoveW += (sh * (1 - carry) - this.shoveW) * damp(30, dt); const cw = smooth(this.carryW), pw = Math.max(smooth(this.pushW) * 0.95, this.shoveW);
    const [hx, hy, hz] = s.carryHalf, d = 0.34 + hz, y = 1.12 + Math.min(0, 0.24 - hy) * 0.4;
    for (const [k, m] of [['L', 1], ['R', -1]] as const) {
      const h = H[k]; if (cw >= pw) h.pos.set(m * (Math.min(hx, 0.32) + 0.035), y - hy * 0.25, d - 0.05); else h.pos.set(m * 0.19, 1.16 - s.pushing * 0.06, 0.43 + this.shoveW * 0.26); h.w = Math.max(cw, pw);
    }
    // working hands: a wheel, a lever, a gesture
    let work = 0; for (const [k, t] of [['L', s.handL], ['R', s.handR]] as const) { this.work[k] += ((t ? 1 : 0) - this.work[k]) * damp(t ? 9 : 7, dt); const w = this.work[k], q = this.workAt[k]; if (t) { const dx = t[0] - s.x, dz = t[2] - s.z, cy = Math.cos(s.yaw), sy = Math.sin(s.yaw); const n = _w.set(dx * cy - dz * sy, t[1] - s.y, dx * sy + dz * cy); if (w < 0.06 || this.firme) q.copy(n); else q.lerp(n, damp(26, dt)); } if (w > 0.004 && w * smooth(w) >= H[k].w) { H[k].pos.copy(q); H[k].w = smooth(w); } work = Math.max(work, w); }
    this.bend += (s.bend * (s.handL || s.handR ? 1 : 0) - this.bend) * damp(6, dt); c[P.sp] += this.bend * 0.55; c[P.hp] += this.bend * 0.42; c[P.hy] -= this.bend * 0.16; c[P.hz] -= this.bend * 0.13; c[P.np] -= this.bend * 0.45; if (work > 0.01) { c[P.lcu] += (0.8 - c[P.lcu]) * this.work.L; c[P.rcu] += (0.8 - c[P.rcu]) * this.work.R; }
    c[P.sp] += -cw * 0.09 + pw * 0.2; c[P.hp] += pw * 0.12; c[P.hy] -= pw * 0.05; c[P.np] -= pw * 0.2; if (cw > 0.01) { c[P.lcu] += (0.18 - c[P.lcu]) * cw; c[P.rcu] += (0.18 - c[P.rcu]) * cw; } if (pw > 0.01) { c[P.lcu] *= 1 - pw * 0.8; c[P.rcu] *= 1 - pw * 0.8; }
  }

  /** Fit feet to stairs, ramps and kerbs: each foot follows its own ground height, hips sink to the lower one. */
  private grounded(s: PlayerState, o: Pose, dt: number) {
    const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), on = s.mode !== 'air'; for (const i of [0, 1]) { const k = i ? P.rfx : P.lfx; const x = s.x + o[k] * cy + o[k + 2] * sy, z = s.z - o[k] * sy + o[k + 2] * cy; const g = on ? this.probe(x, s.y, z) : null; const h = g === null ? 0 : THREE.MathUtils.clamp(g - s.y, -0.38, 0.38); this.ground[i] += (h - this.ground[i]) * damp(on ? 20 : 10, dt); }
    const low = Math.min(this.ground[0], this.ground[1], 0); this.hipDrop += (low - this.hipDrop) * damp(14, dt); return { l: this.ground[0], r: this.ground[1], hip: this.hipDrop };
  }
  reset() { this.move = this.airW = this.crouch = this.crouchV = this.recW = 0; this.planted = false; this.out.set(this.stand); }
  get debug() { return { move: this.move, phase: this.phase, duty: dutyAt(3), n: N }; }
}
