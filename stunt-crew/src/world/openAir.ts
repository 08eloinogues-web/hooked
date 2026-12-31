import * as THREE from 'three/webgpu';
import { Fn, abs, cameraViewMatrix as VIEW, clamp, dot, float, max, mix, mx_fractal_noise_float, mx_noise_float, normalize, positionLocal, positionWorld, smoothstep, time, vec2, vec3 } from 'three/tsl';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** Late-afternoon sky, matching the gradient the port was baked under, with high broken cloud. */
export function sky(sun: THREE.Vector3) {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false });
  m.colorNode = Fn(() => {
    const d: N = normalize(positionLocal); const h: N = clamp(d.y, 0, 1), s: N = max(dot(d, vec3(-sun.x, -sun.y, -sun.z)), 0);
    let c: N = mix(vec3(0.42, 0.46, 0.55), vec3(0.13, 0.21, 0.36), smoothstep(0, 0.6, h)); c = mix(c, vec3(1.0, 0.62, 0.38), s.pow(5).mul(smoothstep(0.7, 0, h)).mul(0.75)); c = c.add(vec3(1, 0.72, 0.42).mul(s.pow(60).mul(0.9))).add(vec3(1, 0.86, 0.66).mul(smoothstep(0.99965, 0.9999, s).mul(9)));
    const p: N = vec2(d.x, d.z).div(h.add(0.13)); const cl: N = (mx_fractal_noise_float as N)(vec3(p.x.mul(1.5).add(time.mul(0.0035)), p.y.mul(3.1), 0.4), 5, 2.1, 0.52).mul(0.5).add(0.5); const k: N = smoothstep(0.5, 0.78, cl).mul(smoothstep(0.02, 0.2, h)); c = mix(c, mix(vec3(0.62, 0.55, 0.55), vec3(1.25, 0.82, 0.58), s.pow(2)), k.mul(0.62));
    return c.mul(1.25);
  })();
  const o = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), m); o.scale.setScalar(7); o.renderOrder = -10; o.frustumCulled = false; return o;
}
/** A town at night: a glow along the roofs, thin cloud lit from below, a moon and not many stars. */
export function nightSky(moon: THREE.Vector3) {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false });
  m.colorNode = Fn(() => {
    const d: N = normalize(positionLocal), h: N = clamp(d.y, 0, 1), s: N = max(dot(d, vec3(-moon.x, -moon.y, -moon.z)), 0); let c: N = mix(vec3(0.05, 0.052, 0.07), vec3(0.008, 0.013, 0.03), smoothstep(0, 0.5, h)); c = c.add(vec3(0.09, 0.055, 0.03).mul(smoothstep(0.22, 0, h)));
    const p: N = vec2(d.x, d.z).div(h.add(0.2)); const cl: N = (mx_fractal_noise_float as N)(vec3(p.x.mul(1.2).add(time.mul(0.004)), p.y.mul(2.2), 3.1), 4, 2.1, 0.5).mul(0.5).add(0.5), k: N = smoothstep(0.46, 0.8, cl);
    const st: N = smoothstep(0.86, 0.96, (mx_noise_float as N)(d.mul(95))).mul(smoothstep(0.12, 0.5, h)).mul(k.oneMinus()); c = c.add(vec3(0.7, 0.8, 1).mul(st).mul(0.5)); c = mix(c, vec3(0.045, 0.045, 0.058).add(vec3(0.22, 0.26, 0.34).mul(s.pow(12))), k.mul(0.7));
    return c.add(vec3(0.16, 0.2, 0.28).mul(s.pow(90).mul(0.6))).add(vec3(1.0, 1.05, 1.12).mul(smoothstep(0.99955, 0.99975, s)).mul(2.6));
  })();
  const o = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), m); o.scale.setScalar(6); o.renderOrder = -10; o.frustumCulled = false; return o;
}
/** Harbour water: two crossing swells and a fine chop, mostly there to carry the light. */
export function sea(sun: THREE.Vector3) {
  const m: N = new THREE.MeshStandardNodeMaterial({ roughness: 0.16, metalness: 0 }); const w: N = positionWorld.xz;
  const wave = (q: N, t: N): N => (mx_noise_float as N)(vec3(q.x.mul(0.35).add(t.mul(0.5)), t.mul(0.35), q.y.mul(0.6))).mul(0.55).add((mx_noise_float as N)(vec3(q.x.mul(1.7).sub(t.mul(0.6)), t.mul(0.8), q.y.mul(2.1).add(t.mul(0.4)))).mul(0.2));
  const e = 0.12; const n: N = Fn(() => { const a: N = wave(w, time), b: N = wave(w.add(vec2(e, 0)), time), c: N = wave(w.add(vec2(0, e)), time); return normalize(vec3(a.sub(b).div(e).mul(0.16), 1, a.sub(c).div(e).mul(0.16))); })();
  m.normalNode = Fn(() => (n as N).transformDirection(VIEW))(); m.colorNode = mix(vec3(0.012, 0.024, 0.03), vec3(0.03, 0.05, 0.055), abs(n.x).mul(4).clamp(0, 1)); void sun; void float;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), m); o.rotation.x = -Math.PI / 2; o.position.y = -1.15; o.receiveShadow = false; return o;
}

