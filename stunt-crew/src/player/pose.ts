/** A pose is a flat vector of anatomical parameters (metres / radians, character space, +Z forward, +X left).
 *  Blending poses is therefore a plain lerp, and feet stay where they are told to stay because legs are solved by IK. */
export const P = {
  hx: 0, hy: 1, hz: 2, hp: 3, hyaw: 4, hr: 5,          // hips offset, pitch (forward +), yaw, roll
  sp: 6, syaw: 7, sr: 8, np: 9, nyaw: 10, nr: 11,      // spine and head
  lfx: 12, lfy: 13, lfz: 14, lfp: 15, lfyaw: 16,       // left foot: sole centre and pitch (toe up +)
  rfx: 17, rfy: 18, rfz: 19, rfp: 20, rfyaw: 21,
  laf: 22, laa: 23, lat: 24, lel: 25, lwr: 26,         // left arm: flex, abduct, twist, elbow, wrist
  raf: 27, raa: 28, rat: 29, rel: 30, rwr: 31,
  lcl: 32, rcl: 33, lcu: 34, rcu: 35,                  // clavicle lift, finger curl
} as const;
export const N = 36;
export type Pose = Float32Array;
export const pose = (): Pose => new Float32Array(N);
export const mixPose = (o: Pose, a: Pose, b: Pose, t: number) => { for (let i = 0; i < N; i++) o[i] = a[i] + (b[i] - a[i]) * t; return o; };
export const rad = (d: number) => (d * Math.PI) / 180;
export const sat = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smooth = (x: number) => { x = sat(x); return x * x * (3 - 2 * x); };
export const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

/** Cyclic curve through [phase, value] keys with monotone-ish cubic segments. */
export type Curve = [number, number][];
export function curve(k: Curve, t: number) {
  t -= Math.floor(t); const n = k.length; let i = n - 1; while (i > 0 && k[i][0] > t) i--; if (k[0][0] > t) i = n - 1;
  const a = k[i], b = k[(i + 1) % n], z = k[(i - 1 + n) % n], c = k[(i + 2) % n]; const w = (x: number) => (x <= 0 ? x + 1 : x); const h = w(b[0] - a[0]); let u = t - a[0]; if (u < 0) u += 1; u /= h;
  const s = (p: [number, number], q: [number, number]) => (q[1] - p[1]) / w(q[0] - p[0]); const s0 = s(z, a), s1 = s(a, b), s2 = s(b, c); const m0 = s0 * s1 <= 0 ? 0 : (2 * s0 * s1) / (s0 + s1), m1 = s1 * s2 <= 0 ? 0 : (2 * s1 * s2) / (s1 + s2);
  const u2 = u * u, u3 = u2 * u; return a[1] * (2 * u3 - 3 * u2 + 1) + m0 * h * (u3 - 2 * u2 + u) + b[1] * (3 * u2 - 2 * u3) + m1 * h * (u3 - u2);
}
