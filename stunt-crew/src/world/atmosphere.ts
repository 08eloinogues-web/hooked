import * as THREE from 'three/webgpu';
import { Fn, abs, cameraPosition, clamp, exp, float, instancedBufferAttribute, max, min, mix, mx_noise_float, positionWorld, sin, smoothstep, step, time, uniform, uv, vec3, viewportDepthTexture, cameraNear, cameraFar, perspectiveDepthToViewZ, positionView } from 'three/tsl';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const instancedVec = (a: Float32Array, n: number): N => (instancedBufferAttribute as N)(new THREE.InstancedBufferAttribute(a, n));

/** Sunlight through the skylights: each shaft is a sheared box, shaded by the exact length of the view ray inside it. */
export function sunShafts(dir: THREE.Vector3, color: THREE.Color) {
  const g = new THREE.Group(); const strength = uniform(1); const roof = (z: number) => 9 + 3 * (1 - Math.abs(z) / 17);
  const y0 = -0.0, bays = [-20, -12, -4, 4, 12, 20]; const zA = 11.5, zB = 5.0, hw = 1.3;
  for (const cx of bays) {
    const top = roof((zA + zB) / 2), h = top - y0; const sx = dir.x / dir.y, sz = dir.z / dir.y; // horizontal drift per metre of height
    const geo = new THREE.BoxGeometry(2 * hw, h, zA - zB); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + h / 2; p.setXYZ(i, p.getX(i) + cx + (y - h) * sx, y + y0, p.getZ(i) + (zA + zB) / 2 + (y - h) * sz); } geo.computeBoundingSphere();
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.BackSide });
    m.colorNode = Fn(() => {
      // unshear into a unit box, then a slab test
      const un = (v: N, w: number): N => vec3(v.x.sub(v.y.sub(h * w).mul(sx)).sub(cx * w).div(hw), v.y.sub((h / 2) * w).div(h / 2), v.z.sub(v.y.sub(h * w).mul(sz)).sub(((zA + zB) / 2) * w).div((zA - zB) / 2));
      const ro: N = un(cameraPosition, 1), d: N = positionWorld.sub(cameraPosition), len: N = d.length(), rdw: N = d.div(len), rd: N = un(rdw, 0); const safe: N = mix(rd, vec3(1e-4), step(abs(rd), vec3(1e-4)));
      const a: N = vec3(-1).sub(ro).div(safe), b: N = vec3(1).sub(ro).div(safe), lo: N = min(a, b), hi: N = max(a, b); const near: N = max(max(max(lo.x, lo.y), lo.z), 0);
      const zv: N = (perspectiveDepthToViewZ as N)((viewportDepthTexture as N)().r, cameraNear, cameraFar).negate(); const scene: N = zv.mul(len).div(positionView.z.negate()); const far: N = min(min(min(hi.x, hi.y), hi.z), scene);
      const L: N = max(far.sub(near), 0); const mid: N = cameraPosition.add(rdw.mul(near.add(far).mul(0.5))); const n: N = (mx_noise_float as N)(mid.mul(vec3(0.5, 0.35, 0.5)).add(vec3(time.mul(0.05), time.mul(-0.03), 0))).mul(0.4).add(0.8);
      // forward scattering: brighter looking towards the sun
      const c: N = rdw.dot(vec3(-dir.x, -dir.y, -dir.z)); const phase: N = float(0.5).add(max(c, 0).pow(3).mul(1.5)); return vec3(color.r, color.g, color.b).mul(float(1).sub(exp(L.mul(-0.034)))).mul(n).mul(phase).mul(strength);
    })(); m.opacityNode = float(1); const mesh = new THREE.Mesh(geo, m); mesh.renderOrder = 20; mesh.frustumCulled = true; g.add(mesh);
  }
  return { group: g, strength };
}

/** Beams from the film lamps: open cones with a soft rim and distance falloff. */
export function lampBeam(from: THREE.Vector3, to: THREE.Vector3, spread: number, color: THREE.Color, k: number) {
  const d = new THREE.Vector3().subVectors(to, from), len = Math.min(d.length(), 7); const geo = new THREE.CylinderGeometry(0.12, len * spread, len, 40, 1, true); geo.translate(0, -len / 2, 0); const m = new THREE.MeshBasicNodeMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  m.colorNode = Fn(() => { const v: N = cameraPosition.sub(positionWorld).normalize(); const ax: N = vec3(d.x, d.y, d.z).normalize(); const n: N = positionWorld.sub(vec3(from.x, from.y, from.z)); const r: N = n.sub(ax.mul(n.dot(ax))).normalize(); const side: N = v.sub(ax.mul(v.dot(ax))).normalize(); const rim: N = abs(r.dot(side)).pow(2.4); const f: N = uv().y; return vec3(color.r, color.g, color.b).mul(rim).mul(f.pow(2.2)).mul(smoothstep(1, 0.86, f)).mul(k); })(); m.opacityNode = float(1);
  const mesh = new THREE.Mesh(geo, m); mesh.position.copy(from); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize()); mesh.renderOrder = 19; return mesh;
}

/** Dust hanging in the light. Wraps around the camera so a small count fills the room. */
export function dust(count: number, dir: THREE.Vector3) {
  const pos = new Float32Array(count * 3), seed = new Float32Array(count); for (let i = 0; i < count; i++) { pos[i * 3] = Math.random() * 14; pos[i * 3 + 1] = Math.random() * 7; pos[i * 3 + 2] = Math.random() * 14; seed[i] = Math.random(); }
  const m = new THREE.SpriteNodeMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const P: N = instancedVec(pos, 3), S: N = instancedVec(seed, 1); const w: N = vec3(14, 7, 14); const drift: N = vec3(sin(time.mul(0.11).add(S.mul(40))).mul(0.5), time.mul(-0.035).sub(S.mul(3)), time.mul(0.05).add(sin(time.mul(0.09).add(S.mul(17))).mul(0.4))); const q: N = P.add(drift).sub(cameraPosition); const wrapped: N = q.sub(q.div(w).floor().mul(w)).sub(w.mul(0.5)).add(cameraPosition);
  m.positionNode = wrapped; m.scaleNode = S.mul(0.0045).add(0.0025);
  // lit only inside a skylight shaft
  const y: N = wrapped.y, x: N = wrapped.x.sub(y.sub(10.6).mul(dir.x / dir.y)), z: N = wrapped.z.sub(y.sub(10.6).mul(dir.z / dir.y)); const cell: N = abs(x.add(24).div(8).fract().sub(0.5)).mul(8); const lit: N = smoothstep(1.5, 1.1, cell).mul(smoothstep(4.8, 5.3, z)).mul(smoothstep(11.7, 11.2, z)); const dist: N = wrapped.sub(cameraPosition).length(); const c: N = uv().sub(0.5).length();
  m.colorNode = vec3(1, 0.93, 0.82).mul(lit.mul(1.1).add(0.03)); m.opacityNode = smoothstep(0.5, 0.05, c).mul(smoothstep(0.25, 1.1, dist)).mul(smoothstep(7, 4, dist)).mul(clamp(S.add(0.35), 0, 1)).mul(0.38);
  const s = new THREE.Sprite(m as unknown as THREE.SpriteMaterial); (s as N).count = count; s.frustumCulled = false; s.renderOrder = 21; return s;
}
