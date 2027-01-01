import * as THREE from 'three/webgpu';
import { Fn, abs, attribute, cameraPosition, clamp, dot, float, instancedBufferAttribute, max, mix, mx_fractal_noise_float, mx_noise_float, normalize, pmremTexture, positionLocal, smoothstep, time, uniform, uv, vec2, vec3 } from 'three/tsl';
import type { Tier } from '../core/settings';
import type { WorldCollider } from '../physics/Physics';
import type { Assets } from './assets';
import { Horas, MaterialLibrary } from './materials';
import { sea } from './openAir';
import { Interiores } from './Interiores';
import type { Mover, Place } from './Studio';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
export interface PuebloData { colliders: WorldCollider[]; bounds: [number, number, number, number]; puntos: Record<string, [number, number, number, number]>; farolas: [number, number, number][]; luz_cielo: number[]; luz_faroles: number[]; paleta: string[]; /** lo construido, visto desde arriba */ plano: { casas: [number, number, number, number, number][]; arboles: [number, number][]; portales?: [number, number, number][] } }
export interface PuebloAssets { world: PuebloData; scene: THREE.Group; cielo: THREE.Texture; faroles: THREE.Texture; rotulos: THREE.Texture; dia: THREE.Texture; noche: THREE.Texture }

const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
/** La luz del día, hora a hora: cielo, sol y cuánto pesan las farolas. */
const LUZ: [h: number, sky: THREE.Color, sun: THREE.Color, dark: number][] = [
  [0, C(0.024, 0.034, 0.07), C(0.05, 0.075, 0.14), 1], [5.6, C(0.03, 0.042, 0.08), C(0.04, 0.06, 0.12), 1], [6.6, C(0.17, 0.19, 0.28), C(0, 0, 0), 0.72], [7.4, C(0.36, 0.37, 0.42), C(1.7, 0.78, 0.34), 0.16], [8.6, C(0.46, 0.52, 0.62), C(2.7, 2.0, 1.32), 0], [13, C(0.52, 0.6, 0.72), C(3.1, 2.75, 2.2), 0], [17.6, C(0.48, 0.54, 0.64), C(2.9, 2.2, 1.45), 0], [19.4, C(0.42, 0.4, 0.42), C(2.2, 1.02, 0.42), 0.12], [20.3, C(0.24, 0.22, 0.31), C(0.4, 0.12, 0.05), 0.62], [21, C(0.075, 0.085, 0.16), C(0, 0, 0), 0.97], [22, C(0.03, 0.042, 0.085), C(0.05, 0.075, 0.14), 1], [24, C(0.024, 0.034, 0.07), C(0.05, 0.075, 0.14), 1]];
const ALBA = 6.7, OCASO = 20.6;

/** Villagrís entera, con sus horas. Se recorre andando de punta a punta. */
export class Pueblo implements Place {
  group = new THREE.Group(); /** el mobiliario de los negocios */ dentro: Interiores; materials: MaterialLibrary; outdoor = true; sun: THREE.DirectionalLight; /** la linterna, o los faros de lo que se conduce */ foco = new THREE.SpotLight(0xfff0d8, 0, 34, 0.5, 0.55, 1.6); data: PuebloData; /** 0..24 */ hora = -1; oscuro = 0; private fog = new THREE.Fog(0x8899aa, 60, 420); private env: N; private H: Horas; private uSun = uniform(new THREE.Vector3(0, 1, 0)); private uDay = uniform(1); private uDusk = uniform(0); private ref: [number, number]; private dir = new THREE.Vector3(0, -1, 0); private at = new THREE.Vector3(1e9, 0, 0); private frame = 0; private half = 46; private fino: { o: THREE.Mesh; c: THREE.Vector3; r: number }[] = []; private alcance = 70; /** 0 seco, 1 lloviendo a cántaros */ lluvia = 0; private quiere = 0; private gotas!: THREE.Mesh; private uCielo = uniform(0); private ojo = uniform(new THREE.Vector3());
  constructor(a: Assets, private scene: THREE.Scene, p: PuebloAssets) {
    this.data = p.world; const H = this.H = { cielo: p.cielo, faroles: p.faroles, rotulos: p.rotulos, noche: p.noche, sky: uniform(new THREE.Color()), lamp: uniform(new THREE.Color()), dark: uniform(0), awake: uniform(0.5), mojado: uniform(0), paleta: p.world.paleta } as unknown as Horas;
    const lib = this.materials = new MaterialLibrary({ sets: a.sets, decals: a.decals, floorMask: a.floorMask, gear: a.gearTex, lightmap: p.cielo, env: p.dia, lightScale: 1, vertexScale: 1, outdoor: true, horas: H });
    p.scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const name = (m.material as THREE.Material).name, s = name.split('__')[1]; m.material = lib.get(name); const flat = /^(calzada|baldosa|adoquin|line_|agua|decal|ventana|escaparate|pintura|cesped|albero|rotulo|lejos|monte|emis_|glass_)/.test(s); m.castShadow = !flat; m.receiveShadow = !/^(emis_|lejos|monte)/.test(s); m.matrixAutoUpdate = false; m.updateMatrix(); if (s === 'decal3' || s === 'pintura' || s.startsWith('line_')) m.renderOrder = 2; if (s === 'glass_clear') m.renderOrder = 5; if (name.startsWith('dt__')) { m.geometry.computeBoundingSphere(); const b = m.geometry.boundingSphere!.clone().applyMatrix4(m.matrix); this.fino.push({ o: m, c: b.center, r: b.radius }); } });
    this.group.add(p.scene); this.dentro = new Interiores(this.data.colliders, H.dark as unknown as { value: number }); this.group.add(this.dentro.group); const dia: N = (pmremTexture as N)(p.dia); this.env = mix(mix(vec3(dot(dia, vec3(0.3, 0.59, 0.11))), dia, 0.42).mul(dot(H.sky, vec3(0.6))), (pmremTexture as N)(p.noche).mul(2.2), H.dark);
    const s = this.sun = new THREE.DirectionalLight(0xffffff, 1); s.castShadow = true; s.shadow.bias = -0.0005; s.shadow.normalBias = 0.05; s.shadow.radius = 2; this.group.add(s, s.target, this.foco, this.foco.target);
    this.group.add(this.cielo(), sea(this.dir), this.halos(p.world.farolas), (this.gotas = this.caen())); const G = p.world.luz_cielo, F = p.world.luz_faroles, md = (v: number[]) => [...v].sort((x, y) => x - y)[Math.floor(v.length * 0.6)]; this.ref = [md(G), md(F)]; scene.add(this.group); this.leave(); this.pon(12);
  }
  /** El tiempo del día: sale de la fecha, así que en cooperativo llueve igual para todos. */
  clima(dia: number, h: number, dt: number) { const r = (n: number) => { const v = Math.sin(dia * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); }; const de = 9 + r(1) * 11, dura = 1.5 + r(2) * 3.5; this.quiere = dia > 1 && r(3) < 0.42 && h > de && h < de + dura ? 0.55 + r(4) * 0.45 : 0; if (this.fuerza !== null) this.quiere = this.fuerza; const a = this.lluvia; this.lluvia += (this.quiere - this.lluvia) * Math.min(1, dt * 0.22); const m = this.H.mojado as { value: number }; m.value += ((this.lluvia > 0.06 ? 1 : 0) - m.value) * Math.min(1, dt * (this.lluvia > 0.06 ? 0.12 : 0.015)); this.gotas.visible = this.lluvia > 0.03; this.uCielo.value = Math.min(1, this.lluvia * 1.5); if (Math.abs(a - this.lluvia) > 1e-4) { const q = this.hora; this.hora = -1; this.pon(q); } }
  /** Para las pruebas y las fotos: fija el tiempo. */ fuerza: number | null = null;
  escampa(v: number) { this.fuerza = v; this.lluvia = v; (this.H.mojado as { value: number }).value = v > 0 ? 1 : 0; const q = this.hora; this.hora = -1; this.pon(q); }
  /** Agua que cae alrededor de quien mira: rayas cortas que se repiten en una caja. */
  private caen() {
    const n = 1500, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; const s = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) s[i] = Math.random(); g.setAttribute('azar', new THREE.InstancedBufferAttribute(s, 4)); const m: N = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }), a: N = (attribute as N)('azar', 'vec4'), C: N = this.ojo, B = vec3(26, 13, 26); const base: N = vec3(a.x, a.y.sub(time.mul(a.w.mul(0.35).add(0.75))), a.z).mul(B), p: N = base.sub(C).div(B).fract().mul(B).add(C).sub(B.mul(0.5)), d: N = normalize(vec3(p.x.sub(C.x), 0, p.z.sub(C.z))), q: N = positionLocal; m.positionNode = p.add(vec3(d.z, 0, d.x.negate()).mul(q.x.mul(0.011))).add(vec3(0.03, 1, 0.01).mul(q.y.mul(0.55))); m.colorNode = (this.H.sky as N).mul(0.9).add((this.H.lamp as N).mul(0.12)).add(0.05); m.opacityNode = q.y.mul(q.y.oneMinus()).mul(4).mul(0.3).mul(a.y.step(this.uCielo).add(0.3).min(1)).mul(this.uCielo); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 30; o.visible = false; o.onBeforeRender = (_r, _s, cam) => { (this.ojo.value as THREE.Vector3).setFromMatrixPosition(cam.matrixWorld); }; return o;
  }
  /** Pone el pueblo a una hora. */
  pon(h: number) {
    h = ((h % 24) + 24) % 24; if (Math.abs(h - this.hora) < 0.02) return; this.hora = h; let i = 0; while (i < LUZ.length - 2 && LUZ[i + 1][0] <= h) i++; const a = LUZ[i], b = LUZ[i + 1], k = (h - a[0]) / (b[0] - a[0]), H = this.H; const nub = Math.min(1, this.lluvia * 1.5); H.sky.value.copy(a[1]).lerp(b[1], k); { const c = H.sky.value as THREE.Color, g = (c.r + c.g + c.b) / 3; c.lerp(C(g, g, g), nub * 0.7).multiplyScalar(1 - nub * 0.3); } const d = this.oscuro = a[3] + (b[3] - a[3]) * k; H.dark.value = d; H.lamp.value.setRGB(1, 0.66, 0.37).multiplyScalar(d * 0.95 + 0.42 * (1 - d)); H.awake.value = h > 17 ? 0.62 : h < 1 ? 0.3 : h < 6 ? 0.07 : 0.35;
    const day = h > ALBA && h < OCASO, t = day ? (h - ALBA) / (OCASO - ALBA) : 0.32, az = t * Math.PI, el = day ? Math.max(0.07, Math.sin(az) * 0.98) : 0.9; const v = this.uSun.value as THREE.Vector3; v.set(Math.cos(az) * Math.cos(el), Math.sin(el), (0.35 + Math.sin(az) * 0.65) * Math.cos(el)).normalize(); this.dir.copy(v).negate(); const c = a[2].clone().lerp(b[2], k), m = Math.max(c.r, c.g, c.b, 1e-4); this.sun.color.copy(c).multiplyScalar(1 / m); this.sun.intensity = m * (1 - nub * 0.94); this.uDay.value = THREE.MathUtils.smoothstep(H.sky.value.g, 0.05, 0.42); this.uDusk.value = Math.max(0, 1 - Math.min(Math.abs(h - 19.9), Math.abs(h - 7.1)) / 1.5);
    this.fog.color.copy(H.sky.value as THREE.Color).multiplyScalar(0.92).lerp(C(0.62, 0.4, 0.28), this.uDusk.value * 0.35); this.fog.near = 40 + 40 * (this.uDay.value as number); this.fog.far = (260 + 420 * (this.uDay.value as number)) * (1 - nub * 0.45); this.at.x = 1e9; this.frame = 0;
  }
  enter() { (this.scene as N).environmentNode = this.env; this.scene.environment = null; this.scene.background = new THREE.Color(0x05070c); this.scene.fog = this.fog; this.group.visible = true; this.frame = 0; }
  leave() { this.group.visible = false; }
  configure(t: Tier) { const s = this.sun.shadow, n = Math.min(4096, t.shadow * 2); this.half = t.shadow >= 2048 ? 52 : 38; this.alcance = t.shadow >= 4096 ? 95 : t.shadow >= 2048 ? 62 : 38; if (s.mapSize.x !== n) { s.mapSize.set(n, n); s.map?.dispose(); s.map = null; } s.autoUpdate = false; s.needsUpdate = true; this.at.x = 1e9; }
  /** La sombra acompaña a quien juega, a saltos de unos metros para que no tiemble. */
  refreshShadows(movers: Mover[]) {
    const p = movers[0]; if (!p) return; this.dentro.cerca(p.x, p.z, this.alcance); for (const f of this.fino) f.o.visible = Math.hypot(f.c.x - p.x, f.c.z - p.z) - f.r < this.alcance; const g = 6, x = Math.round(p.x / g) * g, z = Math.round(p.z / g) * g; if (x !== this.at.x || z !== this.at.z) { this.at.set(x, 0, z); const s = this.sun, c = s.shadow.camera, w = this.half; s.target.position.set(x, 0, z); s.position.copy(s.target.position).addScaledVector(this.dir, -110); c.left = -w; c.right = w; c.top = w; c.bottom = -w; c.near = 10; c.far = 220; c.updateProjectionMatrix(); }
    if (this.sun.intensity > 0.01 && (++this.frame < 4 || this.frame % (this.oscuro > 0.9 ? 3 : 1) === 0)) this.sun.shadow.needsUpdate = true;
  }
  private leer(G: number[], x: number, z: number) { const [bx, by, bw, bd] = this.data.bounds, u = Math.min(bw - 1.01, Math.max(0, x - bx - 0.5)), v = Math.min(bd - 1.01, Math.max(0, -z - by - 0.5)), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, q = (a: number, b: number) => G[b * bw + a]; return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g; }
  /** Cuánta luz ambiente hay ahí comparada con la media de la calle a esta hora. */
  ambient(x: number, z: number) { const s = (this.H.sky.value as THREE.Color).g, l = (this.H.lamp.value as THREE.Color).g; return (this.leer(this.data.luz_cielo, x, z) * s + this.leer(this.data.luz_faroles, x, z) * l) / (this.ref[0] * s + this.ref[1] * l + 1e-3); }

  private cielo() {
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false }); const sun: N = this.uSun, day: N = this.uDay, dusk: N = this.uDusk;
    m.colorNode = Fn(() => {
      const d: N = normalize(positionLocal), h: N = clamp(d.y, 0, 1), s: N = max(dot(d, sun), 0), p: N = vec2(d.x, d.z).div(h.add(0.15));
      let c: N = mix(vec3(0.56, 0.66, 0.78), vec3(0.12, 0.27, 0.58), smoothstep(0, 0.55, h)); c = mix(c, mix(vec3(1.0, 0.5, 0.25), vec3(0.2, 0.2, 0.4), smoothstep(0, 0.42, h)), dusk.mul(0.75).mul(s.pow(2).mul(0.6).add(0.4)));
      let n: N = mix(vec3(0.05, 0.05, 0.068), vec3(0.007, 0.012, 0.03), smoothstep(0, 0.5, h)); n = n.add(vec3(0.07, 0.045, 0.025).mul(smoothstep(0.22, 0, h)));
      const cl: N = (mx_fractal_noise_float as N)(vec3(p.x.mul(1.3).add(time.mul(0.004)), p.y.mul(2.2), 0.4), 5, 2.1, 0.52).mul(0.5).add(0.5), k: N = mix(smoothstep(0.5, 0.8, cl).mul(smoothstep(0.02, 0.2, h)), float(1), this.uCielo); const st: N = smoothstep(0.86, 0.96, (mx_noise_float as N)(d.mul(95))).mul(smoothstep(0.12, 0.5, h)).mul(k.oneMinus());
      n = mix(n.add(vec3(0.7, 0.8, 1).mul(st).mul(0.5)), vec3(0.05, 0.05, 0.065), k.mul(0.6)).add(vec3(1.0, 1.05, 1.12).mul(smoothstep(0.9995, 0.99975, s)).mul(2.4)).add(vec3(0.16, 0.2, 0.28).mul(s.pow(90).mul(0.6)));
      c = mix(c, mix(mix(vec3(0.95, 0.96, 1), vec3(1.2, 0.66, 0.42), dusk), vec3(0.36, 0.38, 0.41).mul(cl.mul(0.7).add(0.62)), this.uCielo), max(k.mul(0.7), this.uCielo)); c = c.add(vec3(1, 0.8, 0.55).mul(s.pow(40).mul(0.35))).add(vec3(1, 0.9, 0.7).mul(smoothstep(0.9994, 0.9998, s).mul(8)).mul(this.uCielo.oneMinus())); return mix(n, c.mul(1.12), day);
    })(); const o = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), m); o.scale.setScalar(6.4); o.renderOrder = -10; o.frustumCulled = false; return o;
  }
  /** Un halo tenue en cada farola, solo de noche. */
  private halos(L: [number, number, number][]) {
    const pos = new Float32Array(L.length * 3); L.forEach((p, i) => pos.set(p, i * 3)); const P: N = (instancedBufferAttribute as N)(new THREE.InstancedBufferAttribute(pos, 3)); const m: N = new THREE.SpriteNodeMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); m.positionNode = P; m.scaleNode = float(3.4); const r: N = uv().sub(0.5).length().mul(2); m.colorNode = vec3(1, 0.62, 0.3).mul((this.H.dark as N)); m.opacityNode = smoothstep(1, 0, r).pow(2.6).mul(0.32).mul(smoothstep(2, 9, P.sub(cameraPosition).length())); const s = new THREE.Sprite(m); (s as N).count = L.length; s.frustumCulled = false; s.renderOrder = 20; return s;
  }
}
void abs;
