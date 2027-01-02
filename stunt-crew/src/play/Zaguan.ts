/** El portal entre la calle y el local: un pasillo con dos puertas de verdad. Mientras se cruza, con las dos cerradas, el mundo de detrás pasa a ser el de delante sin dejar de dibujar ni de andar: el pasillo está en los dos sitios, medido al milímetro, y lleva su propia luz. */
import * as THREE from 'three/webgpu';
import { attribute, float, floor, fract, mix, mx_noise_float, normalLocal, positionLocal, smoothstep, uniform, vec2, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { G, RAPIER, groups } from '../physics/Physics';
import type { Physics, WorldCollider } from '../physics/Physics';
import type { Game } from '../game/Game';
import { parte, vacia } from '../world/Huecos';
import { Puerta } from './salas/Puerta';
import type { Sitio2 } from './salas/Puerta';
/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any; type V3 = [number, number, number]; type Casa = 'trastienda' | 'warehouse';
/** Lo único que se dibuja mientras se cambia de sitio. */
export const CAPA_PASO = 4;
const LARGO = 4.6, ANCHO = 1.86, ALTO = 2.62, HUECO = 1.04, DINTEL = 2.14, D = Math.PI / 2;
/** Dónde cae la puerta de la calle del portal, en la calle y visto desde el local. Hacia +z, la calle. */
const SITIOS: Record<Casa, { calle: Sitio2; casa: Sitio2 }> = {
  trastienda: { calle: { x: -73.93, y: 0.16, z: -3.2, yaw: Math.PI }, casa: { x: -7.03 - LARGO, y: 0, z: 0.5, yaw: -D } },
  warehouse: { calle: { x: 7.4, y: 0.16, z: 43.24, yaw: 0 }, casa: { x: -4, y: 0, z: 17.03 + LARGO, yaw: 0 } },
};
const lleva = (s: Sitio2, x: number, z: number): [number, number] => { const c = Math.cos(s.yaw), q = Math.sin(s.yaw); return [s.x + x * c + z * q, s.z - x * q + z * c]; };
const trae = (s: Sitio2, X: number, Z: number): [number, number] => { const c = Math.cos(s.yaw), q = Math.sin(s.yaw), x = X - s.x, z = Z - s.z; return [x * c - z * q, x * q + z * c]; };
/** La caja, en el mundo, de un trozo del portal. */
const caja = (s: Sitio2, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): [number, number, number, number, number, number] => { const a = lleva(s, x0, z0), b = lleva(s, x1, z1); return [Math.min(a[0], b[0]), Math.max(a[0], b[0]), s.y + y0, s.y + y1, Math.min(a[1], b[1]), Math.max(a[1], b[1])]; };
/** Abre el sitio del portal en la fachada, o en la pared del local. */
export function abrePortal(raiz: THREE.Object3D, cols: WorldCollider[], casa: Casa, lado: 'calle' | 'casa'): WorldCollider[] {
  const s = SITIOS[casa][lado], h = HUECO / 2 + 0.03, B: [number, number, number, number, number, number][] = lado === 'calle' ? [caja(s, -h, h, 0.01, DINTEL + 0.03, -0.1, 0.5), caja(s, -ANCHO / 2 - 0.1, ANCHO / 2 + 0.1, 0.004, ALTO + 0.1, -LARGO - 0.1, -0.06)] : [caja(s, -h, h, 0.012, DINTEL + 0.03, -LARGO - 0.34, -LARGO + 0.3)];
  for (const [i, b] of B.entries()) parte(raiz, i ? [b[0], b[1], b[2] - 0.07, b[3], b[4], b[5]] : b, true); const C = B.map((b) => [...b] as typeof b); if (lado === 'casa') C.push(caja(s, -h, h, 0.012, DINTEL + 0.03, -LARGO - 0.3, 1)); return vacia(cols, C);
}

/** Cajas pintadas que acaban en una sola malla. */
export class Piezas { L: THREE.BufferGeometry[] = []; caja(c: number, p: V3, s: V3, r: V3 = [0, 0, 0]) { const g = new THREE.BoxGeometry(...s).toNonIndexed(); g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)).setPosition(...p)); return this.mete(c, g); } mete(c: number, g: THREE.BufferGeometry) { const q = g.index ? g.toNonIndexed() : g, n = q.getAttribute('position').count, k = new THREE.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.deleteAttribute('uv'); this.L.push(q); return this; } tubo(c: number, p: V3, r: number, l: number, e: V3 = [0, 0, 0]) { const g = new THREE.CylinderGeometry(r, r, l, 14); g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...e)).setPosition(...p)); return this.mete(c, g); } malla(m: THREE.Material) { const o = new THREE.Mesh(mergeGeometries(this.L), m); o.castShadow = o.receiveShadow = false; return o; } }

export class Zaguan {
  grupo = new THREE.Group(); lado: 'calle' | 'casa' = 'calle'; private en: Sitio2; private cuerpos: { b: RAPIER.RigidBody; p: V3 }[] = []; fuera: Puerta; dentro: Puerta; private claror = uniform(0) as N; private l = { x: 0, z: 9 }; /** en marcha un cambio de sitio */ private cambia = false; private ya = 0;
  constructor(private g: Game, private ph: Physics, private casa: Casa, private paso: (a: 'calle' | 'casa') => Promise<void>) {
    this.en = { ...SITIOS[casa].calle }; const nave = casa === 'warehouse'; this.obra(nave);
    const E = this.hoja(nave ? 0x6b2a25 : 0x24382f, nave ? 0x6b2a25 : 0x2c4338, nave, 1), I = this.hoja(nave ? 0x4d5358 : 0x3b3f3c, nave ? 0x555b60 : 0x454a46, true, -1); this.grupo.add(E, I);
    this.fuera = new Puerta(g, 0, 0, HUECO, DINTEL - 0.02, [E], 0.015, this.en); this.fuera.corta = -1; this.dentro = new Puerta(g, 0, -LARGO, HUECO, DINTEL - 0.02, [I], 0.015, this.en); this.dentro.corta = 1; E.position.set(-HUECO / 2, 0.015, 0); I.position.set(-HUECO / 2, 0.015, -LARGO);
    const w = ANCHO / 2, so = (x: number, y: number, z: number, a: number, b: number, c: number) => { const d = ph.world.createRigidBody(RAPIER.RigidBodyDesc.fixed()); ph.world.createCollider(RAPIER.ColliderDesc.cuboid(a, b, c).setFriction(0.8).setCollisionGroups(groups(G.WORLD, 0xffff)), d); this.cuerpos.push({ b: d, p: [x, y, z] }); }, m = LARGO / 2, k = (w - HUECO / 2) / 2 + 0.2;
    so(0, -0.25, -m, w, 0.25, m + 0.16); for (const s of [-1, 1]) { so(s * (w + 0.1), 1.5, -m, 0.1, 1.5, m); for (const z of [-0.02, -LARGO + 0.02]) so(s * (HUECO / 2 + k), 1.5, z, k, 1.5, 0.09); } so(0, ALTO + 0.1, -m, w, 0.1, m); this.planta();
  }
  /** La luz del pasillo no depende de la de fuera: una bombilla, los rincones más oscuros y lo que entra por la puerta. */
  private luz(c: N, hoja = 0): N {
    const P: N = positionLocal, n: N = normalLocal; let L: N;
    if (hoja) { const y = P.y.div(DINTEL); L = (mix as N)(0.34, 0.62, y).add(n.z.mul(0.06 * hoja)).add(this.claror.mul(0.2)); L = vec3(1, 0.9, 0.76).mul(L); }
    else {
      const an = n.abs(), d = (x: N, e: N) => (mix as N)((smoothstep as N)(-0.06, 0.42, x).mul(0.48).add(0.52), 1, e), ao = d(float(ANCHO / 2).sub(P.x.abs()), an.x).mul(d(P.y, an.y)).mul(d(float(ALTO).sub(P.y), an.y)).mul(d(float(LARGO / 2).sub(P.z.add(LARGO / 2).abs()), an.z)); L = vec3(0.2, 0.175, 0.15).mul(ao);
      for (const z of [-LARGO * 0.3, -LARGO * 0.72]) { const v: N = vec3(0, ALTO - 0.28, z).sub(P), q: N = v.dot(v).max(0.06), h: N = v.normalize().dot(n).mul(0.86).add(0.14).max(0); L = L.add(vec3(1, 0.79, 0.54).mul(h.mul(0.74).div(q.add(0.35)))); }
      L = L.add(vec3(0.75, 0.85, 1).mul(this.claror).mul((smoothstep as N)(-2.8, 0, P.z)).mul(n.z.abs().mul(0.3).add(n.y.max(0).mul(0.75)).add(0.25)).mul(0.6)).mul(ao.mul(0.35).add(0.65));
    }
    const V = this.g.view; return c.mul(L).div((V.exposure as N).mul(V.ojo).max(0.3));
  }
  private mate(c: N, hoja = 0) { const m: N = new THREE.MeshBasicNodeMaterial(); m.colorNode = this.luz(c, hoja); m.fog = false; m.name = 'zaguan'; return m as THREE.Material; }
  private obra(nave: boolean) {
    const P: N = positionLocal, n: N = normalLocal, w = ANCHO / 2, m = -LARGO / 2, C = (h: number): N => vec3(...new THREE.Color(h).toArray()), mancha: N = (mx_noise_float as N)(P.mul(2.2)).mul(0.5).add((mx_noise_float as N)(P.mul(9)).mul(0.25)), G_ = this.grupo, malla = (p: Piezas, c: N) => { const o = p.malla(this.mate(c)); G_.add(o); return o; };
    // suelo: baldosa hidráulica en el portal, hormigón fratasado en la nave
    { const q: N = vec2(P.x, P.z).div(0.2), f: N = fract(q).sub(0.5), j: N = (smoothstep as N)(0.49, 0.47, f.x.abs().max(f.y.abs())), r: N = f.length(), pa: N = floor(q.x).add(floor(q.y)).mod(2), flor: N = (smoothstep as N)(0.02, -0.02, r.sub(f.x.mul(f.y).abs().mul(1.9).add(0.16))), aro: N = (smoothstep as N)(0.03, 0.012, r.sub(0.43).abs()), c = nave ? C(0x8a8883).mul(mancha.mul(0.3).add(0.95)) : (mix as N)((mix as N)((mix as N)(C(0xb9ab92), C(0x9a8f7c), pa.mul(0.35)), C(0x7a3a2c), flor), C(0x3b4a4a), aro).mul(mancha.mul(0.22).add(0.96)).mul(j.mul(0.45).add(0.55)); malla(new Piezas().caja(0xffffff, [0, -0.02, m], [ANCHO + 0.2, 0.04, LARGO + 0.1]), c); }
    // paredes y techo: azulejo hasta media altura y pintura encima
    { const u: N = n.x.abs().greaterThan(0.5).select(P.z, P.x), b = nave ? 1.3 : 1.22, q: N = vec2(u.div(nave ? 0.4 : 0.15), P.y.div(nave ? 0.2 : 0.15)), fila: N = nave ? floor(q.y).mod(2).mul(0.5) : float(0), f: N = fract(vec2(q.x.add(fila), q.y)).sub(0.5), j: N = (smoothstep as N)(0.5, nave ? 0.475 : 0.465, f.x.abs()).mul((smoothstep as N)(0.5, nave ? 0.455 : 0.465, f.y.abs())), dado: N = (mx_noise_float as N)(vec3(floor(q.x.add(fila)), floor(q.y), 3).mul(7.3)), zoc = (nave ? C(0x4c5a55) : (mix as N)(C(0x2f5a50), C(0x3c6a5c), dado.add(0.5))).mul(dado.mul(0.16).add(0.97)).mul(j.mul(0.4).add(0.6)), pin = (nave ? C(0xaaa89f).mul(j.mul(0.14).add(0.86)) : C(0xcdbf9f)).mul(mancha.mul(0.16).add(0.97)).mul((smoothstep as N)(0.1, 0.35, mancha.sub(P.y.mul(0.06))).mul(-0.14).add(1)), remate: N = (smoothstep as N)(0.03, 0.024, P.y.sub(b).abs()), techo: N = n.y.abs(), c = (mix as N)((mix as N)((mix as N)(zoc, pin, (smoothstep as N)(b - 0.004, b + 0.004, P.y)), C(nave ? 0x2d3230 : 0x1d332d), remate), C(0xc4b89e).mul(mancha.mul(0.12).add(0.95)), techo);
      const k = new Piezas(); for (const s of [-1, 1]) { k.caja(0xffffff, [s * (w + 0.05), ALTO / 2, m], [0.1, ALTO, LARGO]); for (const z of [-0.07, -LARGO + 0.07]) { const a = w - HUECO / 2; k.caja(0xffffff, [s * (HUECO / 2 + a / 2), ALTO / 2, z], [a, ALTO, 0.06]); k.caja(0xffffff, [0, (ALTO + DINTEL) / 2, z], [HUECO, ALTO - DINTEL, 0.06]); } } k.caja(0xffffff, [0, ALTO + 0.03, m], [ANCHO, 0.06, LARGO]); malla(k, c); }
    // lo que hay en un portal
    { const k = new Piezas(), ma = nave ? 0x3a3f42 : 0x3f2a1c; for (const [z, s] of [[-0.11, -1], [-LARGO + 0.11, 1]] as const) { for (const x of [-1, 1]) k.caja(ma, [x * (HUECO / 2 + 0.045), DINTEL / 2 + 0.03, z], [0.09, DINTEL + 0.06, 0.035]); k.caja(ma, [0, DINTEL + 0.045, z], [HUECO + 0.18, 0.09, 0.035]); void s; }
      for (const s of [-1, 1]) { k.caja(nave ? 0x33393a : 0x23302c, [s * (w - 0.01), 0.05, m], [0.02, 0.1, LARGO - 0.16]); if (!nave) k.caja(0xbcae90, [s * (w - 0.025), ALTO - 0.03, m], [0.05, 0.06, LARGO - 0.1]); }
      k.caja(0x24211e, [0, 0.007, -0.62], [0.78, 0.014, 0.46]); k.caja(0x332e28, [0, 0.011, -0.62], [0.7, 0.012, 0.38]);
      for (const z of [-LARGO * 0.3, -LARGO * 0.72]) { k.tubo(0x57534a, [0, ALTO - 0.03, z], 0.1, 0.05); }
      if (nave) { k.caja(0x8c9093, [w - 0.06, 1.45, -1.55], [0.1, 0.62, 0.44]); k.caja(0x2a2c2e, [w - 0.113, 1.45, -1.37], [0.008, 0.06, 0.02]); k.caja(0xc49a2a, [w - 0.113, 1.6, -1.6], [0.006, 0.09, 0.1]); k.tubo(0x777a7c, [w - 0.05, 2.2, -1.55], 0.016, 0.9); k.tubo(0xa3322a, [-w + 0.1, 0.72, -3.1], 0.075, 0.46); k.tubo(0x1c1c1c, [-w + 0.1, 1.0, -3.1], 0.03, 0.1); k.caja(0xb9b4a6, [-w + 0.008, 1.72, -1.7], [0.012, 0.42, 0.6]); k.caja(0x8a2b22, [-w + 0.015, 1.86, -1.7], [0.006, 0.07, 0.5]); for (let i = 0; i < 3; i++) k.caja(0x4a4a46, [-w + 0.015, 1.72 - i * 0.07, -1.7], [0.006, 0.022, 0.44]); }
      else { for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const z = -1.25 - i * 0.3, y = 1.48 + j * 0.24; k.caja(0x6d5a3c, [w - 0.075, y, z], [0.15, 0.22, 0.285]); k.caja(0x8a7449, [w - 0.153, y, z], [0.006, 0.19, 0.255]); k.caja(0x1a1712, [w - 0.157, y + 0.055, z], [0.004, 0.016, 0.17]); k.caja(0xc9bf9f, [w - 0.157, y - 0.03, z], [0.004, 0.032, 0.085]); k.tubo(0x3a301c, [w - 0.158, y - 0.075, z], 0.008, 0.006, [0, 0, D]); } k.caja(0xd8d2c0, [w - 0.16, 1.55, -1.55], [0.01, 0.09, 0.16], [0, 0, 0.35]);
        k.caja(0x5a4026, [-w + 0.05, 1.62, -1.9], [0.09, 0.72, 0.62]); for (const z of [-2.05, -1.75]) k.caja(0x6d4f30, [-w + 0.097, 1.62, z], [0.008, 0.64, 0.27]); k.tubo(0xa88a4c, [-w + 0.11, 1.62, -1.9], 0.012, 0.02, [0, 0, D]); k.caja(0xded6c0, [-w + 0.008, 1.68, -3.15], [0.006, 0.297, 0.21]); k.caja(0xe7e0cc, [-w + 0.01, 1.62, -3.4], [0.006, 0.21, 0.148], [0.05, 0, 0]); for (let i = 0; i < 5; i++) k.caja(0x58544a, [-w + 0.0125, 1.75 - i * 0.032, -3.15], [0.004, 0.009, 0.15]); k.caja(0xd8cfae, [w - 0.012, 1.18, -0.42], [0.018, 0.085, 0.085]); }
      malla(k, (attribute as N)('color', 'vec3').mul(mancha.mul(0.12).add(0.97))); }
    { const k = new Piezas(); for (const z of [-LARGO * 0.3, -LARGO * 0.72]) k.mete(0xffe2b4, new THREE.SphereGeometry(0.085, 18, 12).translate(0, ALTO - 0.1, z)); const mm: N = new THREE.MeshBasicNodeMaterial(); mm.colorNode = vec3(1, 0.86, 0.62).mul(1.75).div((this.g.view.exposure as N).mul(this.g.view.ojo).max(0.3)); mm.fog = false; mm.name = 'emis_zaguan'; G_.add(k.malla(mm)); }
    // por fuera, el cerco: a la luz del sitio en el que está
    { const k = new Piezas(), c = nave ? 0x3a3f42 : 0x3f2a1c; for (const [z, a] of [[0.05, 0.3], [-LARGO - 0.03, 0.12]] as const) { for (const x of [-1, 1]) k.caja(c, [x * (HUECO / 2 + 0.03), DINTEL / 2 + 0.01, z], [0.06, DINTEL + 0.02, a]); k.caja(c, [0, DINTEL + 0.035, z], [HUECO + 0.12, 0.07, a]); } k.caja(nave ? 0x55585a : 0x6f695e, [0, 0.004, 0.1], [HUECO + 0.1, 0.02, 0.34]); k.caja(nave ? 0x55585a : 0x4b463e, [0, 0.005, -LARGO], [HUECO, 0.018, 0.2]); const o = k.malla(this.lit); o.castShadow = o.receiveShadow = true; G_.add(o); }
    G_.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh && q.material !== this.lit) q.layers.enable(CAPA_PASO); });
  }
  private lit_: N = null;
  private get lit(): THREE.Material { if (!this.lit_) { const m = (this.lit_ = new THREE.MeshStandardNodeMaterial({ roughness: 0.52, metalness: 0.05 }) as N); m.colorNode = (attribute as N)('color', 'vec3').mul((mx_noise_float as N)((positionLocal as N).mul(vec3(40, 3, 40))).mul(0.14).add(0.95)); m.name = 'zaguan_fuera'; } return this.lit_; }
  /** Una hoja, con la bisagra en su canto. `cara`: hacia qué lado de z queda la luz de fuera. */
  private hoja(a: number, b: number, chapa: boolean, cara: 1 | -1) {
    const g = new THREE.Group(), w = HUECO - 0.02, h = DINTEL - 0.02, x = HUECO / 2, lado = (c: number, s: number) => { const k = new Piezas(), z = (d: number) => s * d, hu = new THREE.Color(c).multiplyScalar(0.72).getHex(); k.caja(c, [x, h / 2, z(0.012)], [w, h, 0.024]);
      if (chapa) { for (const y of [0.55, 1.5]) k.caja(hu, [x, y, z(0.0245)], [w - 0.1, 0.008, 0.002]); k.caja(0x8d8a82, [x, 0.13, z(0.026)], [w - 0.04, 0.24, 0.004]); } else for (const [y, al] of [[0.42, 0.56], [1.12, 0.6], [1.76, 0.5]]) for (const u of [-1, 1]) { k.caja(hu, [x + u * 0.235, y, z(0.0245)], [0.36, al, 0.002]); k.caja(c, [x + u * 0.235, y, z(0.03)], [0.3, al - 0.06, 0.014]); }
      k.caja(0x8f8a7c, [w - 0.06, 1.02, z(0.027)], [0.05, 0.2, 0.006]); k.tubo(0xa79a78, [w - 0.06, 1.06, z(0.05)], 0.009, 0.05, [D, 0, 0]); k.caja(0xa79a78, [w - 0.115, 1.06, z(0.072)], [0.13, 0.018, 0.016]); k.tubo(0x2a2721, [w - 0.06, 0.97, z(0.031)], 0.009, 0.004, [D, 0, 0]); return k; };
    const A = lado(a, cara).malla(this.lit); A.castShadow = A.receiveShadow = true; const B = lado(b, -cara); for (const y of [0.25, 1.07, 1.9]) B.tubo(0x3b3830, [0.004, y, -cara * 0.026], 0.011, 0.1); const M = B.malla(this.mate((attribute as N)('color', 'vec3').mul((mx_noise_float as N)((positionLocal as N).mul(vec3(38, 3, 38))).mul(0.12).add(0.95)), -cara)); M.layers.enable(CAPA_PASO); g.add(A, M); return g;
  }
  private planta() { const s = this.en; this.grupo.position.set(s.x, s.y, s.z); this.grupo.rotation.y = s.yaw; this.grupo.updateMatrixWorld(true); for (const { b, p } of this.cuerpos) { const [x, z] = lleva(s, p[0], p[2]); b.setTranslation({ x, y: s.y + p[1], z }, true); b.setRotation({ x: 0, y: Math.sin(s.yaw / 2), z: 0, w: Math.cos(s.yaw / 2) }, true); } this.fuera.muda(); this.dentro.muda(); }
  /** El pasillo, a este lado o al otro. Con `lleva`, quien lo está cruzando va con él y no lo nota. */
  coloca(lado: 'calle' | 'casa', lleva_ = false) {
    const g = this.g, s = g.player.s, v = { ...this.en }; if (lado !== this.lado) { this.lado = lado; Object.assign(this.en, SITIOS[this.casa][lado]); this.planta(); }
    if (lleva_) { const [x, z] = trae(v, s.x, s.z), [X, Z] = lleva(this.en, x, z), d = this.en.yaw - v.yaw; g.player.muda(X, s.y - v.y + this.en.y, Z, d); g.cam.muda(d); }
  }
  se(si: boolean) { this.grupo.visible = si; }
  /** Quien juega tira de la puerta. */
  llama() { const p = this.l; if (p.z > -LARGO / 2) this.fuera.abre(p); else this.dentro.abre(p); }
  /** ¿Anda por el pasillo? */
  get cruzando() { const p = this.l; return Math.abs(p.x) < ANCHO / 2 && p.z < 0 && p.z > -LARGO; }
  tick(dt: number, mio: boolean, gente: { x: number; z: number; va?: boolean }[] = []) {
    const s = this.g.player.s, [x, z] = trae(this.en, s.x, s.z), vz = z - this.l.z; this.l = { x, z }; const calle = this.lado === 'calle', F = this.fuera, I = this.dentro, yo = Math.abs(s.y - this.en.y) < 2 ? this.l : { x: 99, z: 99 }, G_ = gente.map((q) => { const [a, b] = trae(this.en, q.x, q.z); return { x: a, z: b, va: q.va }; });
    if (Math.abs(x) < 9 && z > -LARGO - 9 && z < 9 || !F.cerrada || !I.cerrada) { F.paso(dt, calle ? G_ : [], yo); I.paso(dt, calle ? [] : G_, yo); }
    if (mio && s.mode === 'ground' && !this.cambia) { const a = this.g.player.ansia, iz = a.x * Math.sin(this.en.yaw) + a.z * Math.cos(this.en.yaw); if (calle && F.empuja(dt, this.l, iz)) F.abre(this.l); else if (!calle && I.empuja(dt, this.l, iz)) I.abre(this.l); }
    this.claror.value += ((calle ? Math.min(1, F.rendija) * this.g.dia : 0) - this.claror.value) * Math.min(1, dt * 6);
    if (!mio || this.cambia || !this.cruzando) { this.ya = 0; return; }
    // en el pasillo, las puertas se abren con el cuerpo: si lo de detrás ya está, se empuja y se sale
    const alli = z < -LARGO / 2; if (F.cerrada && I.cerrada) {
      const quiere = alli ? 'casa' : z > -1.3 && vz > 0 ? 'calle' : calle ? (z < -1.2 ? 'casa' : null) : z > -LARGO + 1.2 ? 'calle' : null; if (quiere && quiere !== this.lado) { this.cambia = true; void this.paso(quiere).finally(() => (this.cambia = false)); return; }
      this.ya += dt; if (calle && z > -1.05) F.abre(this.l); else if (!calle && z < -LARGO + 1.05) I.abre(this.l);
    }
  }
  quita() { this.grupo.removeFromParent(); this.fuera.quita(); this.dentro.quita(); for (const q of this.cuerpos) this.ph.world.removeRigidBody(q.b); this.cuerpos = []; }
}
