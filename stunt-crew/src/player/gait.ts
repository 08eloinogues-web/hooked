import { Curve, P, Pose, curve, rad } from './pose';

/** Gait tables, keyed on published human kinematics: phase 0 = that foot's initial contact. */
interface Gait {
  v: number; f: number; duty: number; ahead: number; width: number; pitch: Curve; lift: Curve; overshoot: number;
  drop: number; bob: number; bobPhase: number; sway: number; yaw: number; roll: number; lean: number; hipPitch: number; counter: number;
  arm: number; armBias: number; elbow: number; elbowSwing: number; abduct: number; curl: number; clav: number;
}
const WALK: Gait = {
  // ajustado contra la flexión de rodilla medida en personas: casi recta al apoyar, cede 20 grados al cargar, se estira en el paso medio y llega a 60 en el aire
  v: 1.65, f: 1.06, duty: 0.61, ahead: -0.065, width: 0.085, overshoot: 0.25,
  pitch: [[0, 23], [0.07, 4], [0.12, 0], [0.36, 0], [0.5, -8], [0.61, -52], [0.72, -30], [0.86, 4], [0.95, 23]], lift: [[0, 0], [0.12, 0], [0.5, 0], [0.61, 0.037], [0.7, 0.125], [0.8, 0.046], [0.92, 0.018]],
  drop: 0.0245, bob: 0.027, bobPhase: -0.03, sway: 0.022, yaw: 6, roll: 4, lean: 2.5, hipPitch: 1.5, counter: 1.7, arm: 21, armBias: 1, elbow: 20, elbowSwing: 10, abduct: 6.5, curl: 0.45, clav: 0,
};
const RUN: Gait = {
  v: 4.3, f: 1.42, duty: 0.36, ahead: -0.02, width: 0.055, overshoot: 0.12,
  pitch: [[0, 9], [0.05, 0], [0.18, 0], [0.27, -18], [0.36, -55], [0.48, -88], [0.6, -72], [0.78, -20], [0.92, 8]], lift: [[0, 0], [0.18, 0], [0.34, 0], [0.42, 0.12], [0.54, 0.29], [0.66, 0.29], [0.8, 0.16], [0.93, 0.045]],
  drop: 0.055, bob: 0.042, bobPhase: -0.18, sway: 0.012, yaw: 8, roll: 5, lean: 8, hipPitch: 5, counter: 2.0, arm: 36, armBias: -6, elbow: 84, elbowSwing: 14, abduct: 9, curl: 0.75, clav: 4,
};
const SPRINT: Gait = {
  v: 6.6, f: 1.72, duty: 0.27, ahead: -0.05, width: 0.045, overshoot: 0.08,
  pitch: [[0, -6], [0.05, -5], [0.13, -12], [0.27, -58], [0.4, -98], [0.54, -84], [0.72, -26], [0.88, -2]], lift: [[0, 0], [0.12, 0], [0.26, 0.01], [0.36, 0.24], [0.48, 0.43], [0.62, 0.40], [0.76, 0.25], [0.9, 0.08]],
  drop: 0.065, bob: 0.045, bobPhase: -0.13, sway: 0.008, yaw: 11, roll: 5, lean: 15, hipPitch: 9, counter: 2.1, arm: 54, armBias: -4, elbow: 92, elbowSwing: 22, abduct: 9, curl: 0.55, clav: 6,
};
const SET = [WALK, RUN, SPRINT];
const L = (a: number, b: number, t: number) => a + (b - a) * t;
function pick(v: number): [Gait, Gait, number] { const i = v < RUN.v ? 0 : 1; const a = SET[i], b = SET[i + 1]; let t = Math.min(1, Math.max(0, (v - a.v) / (b.v - a.v))); if (i === 0) t = Math.min(1, Math.max(0, (t - 0.12) / 0.5)); return [a, b, t * t * (3 - 2 * t)]; }

export const cadence = (v: number) => { const [a, b, t] = pick(v); const f = L(a.f, b.f, t); return v < a.v ? a.f * (0.45 + 0.55 * (v / a.v)) : f; };
export const dutyAt = (v: number) => { const [a, b, t] = pick(v); return L(a.duty, b.duty, t); };

/** Write the locomotion pose for phase `ph` at ground speed `v`. Feet move back exactly at -v while loaded. */
export function gaitPose(o: Pose, ph: number, v: number, lean: number, legScale: number) {
  const [a, b, t] = pick(v); const g = (k: { [K in keyof Gait]: Gait[K] extends number ? K : never }[keyof Gait]) => L(a[k], b[k], t); const f = cadence(v), duty = g('duty'), amp = v < WALK.v ? 0.35 + 0.65 * (v / WALK.v) : 1; const half = (v / f) * duty * 0.5, TAU = Math.PI * 2;
  for (const s of [0, 1]) {
    const p = (ph + s * 0.5) % 1, k = s ? P.rfx : P.lfx; let z: number;
    if (p < duty) z = half - (2 * half * p) / duty; else { const u = (p - duty) / (1 - duty), m = -((2 * half) / duty) * (1 - duty) * g('overshoot') * 2, u2 = u * u, u3 = u2 * u; z = -half * (2 * u3 - 3 * u2 + 1) + m * (u3 - 2 * u2 + u) + half * (3 * u2 - 2 * u3) + m * (u3 - u2); }
    o[k] = (s ? -1 : 1) * g('width'); o[k + 1] = L(curve(a.lift, p), curve(b.lift, p), t) * amp * legScale; o[k + 2] = z + g('ahead'); o[k + 3] = rad(L(curve(a.pitch, p), curve(b.pitch, p), t) * amp); o[k + 4] = (s ? -1 : 1) * rad(L(7, 2, t));
  }
  const c = Math.cos(TAU * ph), c2 = Math.cos(2 * TAU * (ph + g('bobPhase'))); const s1 = Math.sin(TAU * (ph + 0.02));
  o[P.hx] = s1 * g('sway') * amp; o[P.hy] = -g('drop') * amp - c2 * g('bob') * amp; o[P.hz] = 0.01; o[P.hp] = rad(g('hipPitch')) + lean * 0.3; o[P.hyaw] = -c * rad(g('yaw')) * amp; o[P.hr] = s1 * rad(g('roll')) * amp * 0.8;
  o[P.sp] = rad(g('lean') - g('hipPitch')) + lean * 0.7 + rad(1) * c2; o[P.syaw] = c * rad(g('yaw')) * g('counter') * amp; o[P.sr] = -s1 * rad(g('roll')) * amp * 1.0; o[P.np] = -rad(g('lean')) * 0.8 - lean * 0.7; o[P.nyaw] = -c * rad(g('yaw')) * (g('counter') - 1) * amp; o[P.nr] = 0;
  // arms swing against the legs; the elbow closes on the forward swing
  const w = Math.cos(TAU * (ph + 0.03)), arm = rad(g('arm')) * amp, bias = rad(g('armBias')), el = rad(g('elbow')), es = rad(g('elbowSwing')) * amp;
  o[P.laf] = bias - w * arm; o[P.raf] = bias + w * arm; o[P.lel] = el - w * es; o[P.rel] = el + w * es; o[P.laa] = o[P.raa] = rad(g('abduct')); o[P.lat] = o[P.rat] = rad(L(8, 24, t)) ; o[P.lwr] = o[P.rwr] = rad(6);
  o[P.lcl] = o[P.rcl] = rad(g('clav')) * 0.5; o[P.lcu] = o[P.rcu] = g('curl');
}
