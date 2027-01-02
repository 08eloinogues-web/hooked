import * as THREE from 'three/webgpu';
import { abs, attribute, float, mix, mx_noise_float, normalView, positionLocal, positionWorld, smoothstep, texture, time, uniform, vec2, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Studio } from '../world/Studio';
import type { CrewModel } from '../player/CrewModel';
import { P, pose } from '../player/pose';
import { Marco, marco, parte } from './Puerta';
import MEDIDAS from './coches.json';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
export type Modelo = keyof typeof MEDIDAS;
export interface Medidas { xf: number; xr: number; y: number; RW: number; L: number; W: number; H: number; xn: number; xt: number; asiento: number[]; volante: number[]; suelo: number }
export const medidas = (m: Modelo) => MEDIDAS[m] as Medidas;
/** Pinturas de catálogo, en lineal. */
export const PINTURA: Record<string, [number, number, number]> = { hueso: [0.44, 0.38, 0.27], blanco: [0.6, 0.6, 0.58], plata: [0.24, 0.25, 0.265], grafito: [0.026, 0.029, 0.034], negro: [0.004, 0.004, 0.005], azul: [0.006, 0.026, 0.1], teja: [0.2, 0.014, 0.006], verde: [0.012, 0.042, 0.026], arena: [0.25, 0.185, 0.1], cielo: [0.07, 0.16, 0.23], tinto: [0.06, 0.003, 0.007], patrulla: [0.55, 0.56, 0.57] };
export type Pintura = keyof typeof PINTURA;

/** color, rugosidad, metal; la chapa se pinta aparte */
const ACABADO: Record<string, [number, number, number, number, number]> = {
  car_paint: [1, 1, 1, 0.42, 0.3], car_trim: [0.013, 0.013, 0.014, 0.55, 0], car_seam: [0.002, 0.002, 0.002, 1, 0], car_inner: [0.026, 0.026, 0.028, 0.8, 0], car_techo: [0.24, 0.23, 0.21, 0.95, 0], car_faro: [0.09, 0.09, 0.1, 0.25, 0.8], car_pilotob: [0.09, 0.004, 0.004, 0.3, 0.1], llanta: [0.42, 0.43, 0.45, 0.3, 0.92], rubber: [0.0105, 0.0105, 0.011, 0.92, 0], car_cromo: [0.72, 0.72, 0.72, 0.12, 1], car_well: [0.002, 0.002, 0.002, 1, 0], matricula: [0.7, 0.7, 0.68, 0.45, 0], car_tela: [0.045, 0.043, 0.042, 0.95, 0], car_moqueta: [0.015, 0.015, 0.015, 1, 0], car_pantalla: [0.012, 0.016, 0.022, 0.12, 0], car_espejo: [0.8, 0.82, 0.85, 0.03, 1], steel_galv: [0.45, 0.45, 0.45, 0.4, 0.9], steel_alu: [0.6, 0.61, 0.62, 0.35, 0.9], steel_dark: [0.05, 0.05, 0.055, 0.5, 0.3], puerta_roja: [0.4, 0.02, 0.012, 0.4, 0], caja_blanca: [0.62, 0.62, 0.6, 0.5, 0],
  car_luna: [0.01, 0.013, 0.015, 0.05, 0.1], car_lente: [0.3, 0.31, 0.33, 0.08, 0.3], car_lenter: [0.18, 0.006, 0.005, 0.1, 0], emis_faro: [0.6, 0.6, 0.6, 0.2, 0.2], emis_optica: [0.6, 0.6, 0.6, 0.2, 0.2], emis_freno: [0.3, 0.01, 0.008, 0.25, 0], emis_ambar: [0.45, 0.13, 0.01, 0.25, 0] };
const CAPAS = /^(car_luna|car_lente|car_lenter|emis_)/;

/** El cuerpo en la postura que tiene ahora, punto a punto. Cada hueso se compone una sola vez: sentarse al volante no puede costar un tirón. */
function posa(m: THREE.SkinnedMesh, P: Float32Array, N?: Float32Array) {
  m.skeleton.update(); const B = m.skeleton.boneMatrices!, n = m.skeleton.bones.length, H = new Float32Array(n * 12), A = new THREE.Matrix4().multiplyMatrices(m.matrixWorld, m.bindMatrixInverse), q = new THREE.Matrix4(); for (let b = 0; b < n; b++) { const e = q.fromArray(B, b * 16).premultiply(A).multiply(m.bindMatrix).elements; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) H[b * 12 + r * 4 + c] = e[c * 4 + r]; }
  const G = m.geometry.attributes, po = G.position, no = G.normal, ix = G.skinIndex, we = G.skinWeight, T = new Float32Array(12); for (let i = 0; i < po.count; i++) { T.fill(0); for (let k = 0; k < 4; k++) { const w = we.getComponent(i, k); if (!w) continue; const o = ix.getComponent(i, k) * 12; for (let t = 0; t < 12; t++) T[t] += H[o + t] * w; }
    const x = po.getX(i), y = po.getY(i), z = po.getZ(i), o = i * 3; for (let r = 0; r < 3; r++) P[o + r] = T[r * 4] * x + T[r * 4 + 1] * y + T[r * 4 + 2] * z + T[r * 4 + 3]; if (!N) continue; const u = no.getX(i), v = no.getY(i), w = no.getZ(i); let l = 0; for (let r = 0; r < 3; r++) { const d = N[o + r] = T[r * 4] * u + T[r * 4 + 1] * v + T[r * 4 + 2] * w; l += d * d; } l = 1 / (Math.sqrt(l) || 1); for (let r = 0; r < 3; r++) N[o + r] *= l; }
}

/** Junta todas las piezas opacas en una sola malla con su acabado en los vértices: un coche son media docena de dibujos. */
function funde(partes: { geo: THREE.BufferGeometry; mat: string }[]) {
  const L = partes.filter((p) => ACABADO[p.mat]).map(({ geo, mat }) => { const [r, g, b, ro, me] = ACABADO[mat], n = geo.attributes.position.count, c = new Float32Array(n * 4), q = new Float32Array(n * 2); for (let i = 0; i < n; i++) { c.set([r, g, b, mat === 'car_paint' ? 1 : 0], i * 4); q.set([ro, me], i * 2); } const o = new THREE.BufferGeometry(); o.setAttribute('position', geo.attributes.position); o.setAttribute('normal', geo.attributes.normal); o.setAttribute('tono', new THREE.BufferAttribute(c, 4)); o.setAttribute('acabado', new THREE.BufferAttribute(q, 2)); o.setIndex(geo.index); return o; });
  return L.length ? mergeGeometries(L) : null;
}
/** El eje del volante, hacia quien conduce: en medidas del coche y en las del cuerpo sentado. Y los giros que se calculan de antemano. */
const EJE = new THREE.Vector3(-0.9, 0.42, 0).normalize(), EJE_C = new THREE.Vector3(0, 0.42, -0.9).normalize(), GIROS = [-0.4, 0.4, -0.8, 0.8];
interface Piezas { abierta?: { aro?: THREE.BufferGeometry; sinAro?: THREE.BufferGeometry; M: Marco; resto: THREE.BufferGeometry; hoja: THREE.BufferGeometry; capas: { mat: string; resto: THREE.BufferGeometry; hoja: THREE.BufferGeometry | null }[] }; cerca: THREE.BufferGeometry; lejos: THREE.BufferGeometry; rueda: THREE.BufferGeometry; ruedaL: THREE.BufferGeometry; capas: { geo: THREE.BufferGeometry; mat: string }[] }
const TALLER = new WeakMap<Studio, Map<Modelo, Piezas>>(), CHAPA = new Map<string, THREE.Material>();
function piezas(st: Studio, m: Modelo): Piezas {
  let T = TALLER.get(st); if (!T) TALLER.set(st, (T = new Map())); let p = T.get(m); if (p) return p; const A = st.autos, D = medidas(m), capas: Piezas['capas'] = [];
  for (const [k, re] of [['luna', /^car_luna$/], ['lente', /^car_lente$/], ['lenter', /^car_lenter$/], ['faro', /^emis_(faro|optica)$/], ['freno', /^emis_freno$/], ['ambar', /^emis_ambar$/]] as const) { const q = A[m].filter((x) => re.test(x.mat)).map((x) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', x.geo.attributes.position); g.setAttribute('normal', x.geo.attributes.normal); g.setIndex(x.geo.index); return g; }); if (q.length) capas.push({ geo: mergeGeometries(q), mat: k }); }
  const cil = (r: number, w: number, y: number) => new THREE.CylinderGeometry(r, r, w, 18).rotateX(Math.PI / 2).translate(0, 0, y); p = { cerca: funde(A[m].filter((x) => !CAPAS.test(x.mat)))!, lejos: funde(A[m + '_l'])!, rueda: funde(A[m + '_r'])!, ruedaL: funde([{ geo: cil(D.RW, 0.2, 0), mat: 'rubber' }, { geo: cil(D.RW * 0.66, 0.012, 0.1), mat: 'llanta' }])!, capas }; T.set(m, p); return p;
}
let ROTULO: THREE.CanvasTexture | null = null;
function rotulo() { if (ROTULO) return ROTULO; const c = document.createElement('canvas'); c.width = 1024; c.height = 205; const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 150px "Arial Narrow", "Liberation Sans Narrow", Arial, sans-serif'; x.fillText('POLICÍA', 512, 92, 640); x.font = '600 40px Arial, sans-serif'; x.fillText('VILLAGRÍS', 512, 180, 300); ROTULO = new THREE.CanvasTexture(c); ROTULO.anisotropy = 8; return ROTULO; }
/** La chapa lleva laca, algo de polvo en los bajos y nunca dos coches igual de limpios. */
function chapa(p: Pintura): THREE.Material {
  let m = CHAPA.get(p); if (m) return m; const q: N = new THREE.MeshPhysicalNodeMaterial(), t: N = attribute('tono', 'vec4'), a: N = attribute('acabado', 'vec2'), y: N = (positionLocal as N).y, u: N = p === 'flota' ? (attribute as N)('pinta', 'vec3') : uniform(new THREE.Color(...PINTURA[p])); const n: N = (mx_noise_float as N)((positionLocal as N).mul(vec3(2.2, 5, 2.2))).mul(0.5).add(0.5), polvo: N = float(1).sub(smoothstep(0.2, 0.78, y.add(n.mul(0.3)))).mul(0.5);
  const base: N = mix(t.rgb, u, t.a); q.colorNode = mix(base, vec3(0.17, 0.145, 0.115), polvo.mul(mix(float(0.5), float(1), t.a))); if (p === 'patrulla') { // una banda oscura de punta a punta y el letrero en las puertas, pintados en la propia chapa
    const P: N = positionLocal, lado: N = (smoothstep as N)(0.62, 0.72, P.z.abs()), T: N = texture(rotulo(), vec2(P.x.mul(P.z.sign()).div(1.5).add(0.5).add(P.z.sign().mul(0.02)), P.y.sub(0.6).div(0.3)).clamp(0.001, 0.999)), banda: N = (smoothstep as N)(0.585, 0.59, P.y).mul(float(1).sub((smoothstep as N)(0.905, 0.91, P.y))).mul(lado), az: N = vec3(0.008, 0.022, 0.062), cap: N = (smoothstep as N)(1.2, 1.22, P.x).mul(float(1).sub(lado)).mul((smoothstep as N)(0.6, 0.66, P.y)); const c: N = mix(u, az, banda.max(cap)); q.colorNode = mix(mix(t.rgb, mix(c, vec3(0.72), T.a.mul(banda)), t.a), vec3(0.17, 0.145, 0.115), polvo.mul(t.a.mul(0.5).add(0.5)).mul(0.5)); }
  q.roughnessNode = mix(a.x, float(0.9), polvo); q.metalnessNode = a.y.mul(float(1).sub(polvo)); q.clearcoatNode = t.a.mul(float(1).sub(polvo)); q.clearcoatRoughness = 0.04; q.name = 'chapa_' + p; CHAPA.set(p, q); return q;
}
/** Coches aparcados por toda la ciudad: se dibujan juntos, los de cerca enteros y con su interior, los de lejos sencillos. Por cada modelo, un solo dibujo. */
export class Flota {
  group = new THREE.Group(); private K: { L: { M: THREE.Matrix4; c: [number, number, number]; x: number; z: number }[]; cerca: THREE.InstancedMesh[]; lejos: THREE.InstancedMesh; pc: THREE.InstancedBufferAttribute; pl: THREE.InstancedBufferAttribute }[] = []; private t = 0;
  constructor(st: Studio, L: [number, number, number, Modelo, Pintura][]) {
    const por = new Map<Modelo, typeof L>(); for (const q of L) { const a = por.get(q[3]); if (a) a.push(q); else por.set(q[3], [q]); } const C = capa(), m = chapa('flota');
    for (const [k, Q] of por) { const P = piezas(st, k), D = medidas(k), rueda = (g: THREE.BufferGeometry) => [0, 1, 2, 3].map((i) => { const o = g.clone(); if (i % 2 === 0) o.rotateY(Math.PI); return o.translate(i < 2 ? D.xf : D.xr, D.RW, (i % 2 ? -1 : 1) * D.y); }), iguala = (G: THREE.BufferGeometry[]) => mergeGeometries(G.map((g) => { const o = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'tono', 'acabado']) o.setAttribute(n, g.attributes[n]); o.setIndex(g.index ?? [...Array(g.attributes.position.count).keys()]); return o; }))!; const malla = (g: THREE.BufferGeometry, q: THREE.Material, s: boolean) => { const o = new THREE.InstancedMesh(g, q, Q.length); o.frustumCulled = false; o.castShadow = o.receiveShadow = s; o.count = 0; this.group.add(o); return o; };
      const gc = iguala([P.cerca, ...rueda(P.rueda)]), gl = iguala([P.lejos, ...rueda(P.ruedaL)]), pc = new THREE.InstancedBufferAttribute(new Float32Array(Q.length * 3), 3), pl = new THREE.InstancedBufferAttribute(new Float32Array(Q.length * 3), 3); gc.setAttribute('pinta', pc); gl.setAttribute('pinta', pl); const cerca = [malla(gc, m, true)]; for (const c of P.capas) { const o = malla(c.geo, C[c.mat], false); o.renderOrder = c.mat === 'luna' ? 4 : c.mat.startsWith('lente') ? 5 : 0; cerca.push(o); }
      this.K.push({ L: Q.map(([x, z, y, , p]) => ({ x, z, c: PINTURA[p], M: new THREE.Matrix4().makeRotationY(y - Math.PI / 2).setPosition(x, 0.03, z) })), cerca, lejos: malla(gl, m, true), pc, pl }); }
  }
  mira(x: number, z: number, dt: number) { if ((this.t -= dt) > 0) return; this.t = 0.35; for (const k of this.K) { let a = 0, b = 0; for (const q of k.L) { const d = Math.hypot(q.x - x, q.z - z); if (d < 19) { for (const o of k.cerca) o.setMatrixAt(a, q.M); k.pc.setXYZ(a++, ...q.c); } else if (d < 170) { k.lejos.setMatrixAt(b, q.M); k.pl.setXYZ(b++, ...q.c); } } for (const o of k.cerca) { o.count = a; o.visible = a > 0; o.instanceMatrix.needsUpdate = true; } k.lejos.count = b; k.lejos.visible = b > 0; k.lejos.instanceMatrix.needsUpdate = true; k.pc.needsUpdate = k.pl.needsUpdate = true; } }
}
let CAPA: Record<string, THREE.Material> | null = null;
function capa(): Record<string, THREE.Material> {
  if (CAPA) return CAPA; const vid = (c: number, o: number) => new THREE.MeshPhysicalNodeMaterial({ color: c, roughness: 0.04, metalness: 0, transparent: true, opacity: o, depthWrite: false, specularIntensity: 1, envMapIntensity: 1.2 }), luz = (r: number, g: number, b: number, k: number) => { const m: N = new THREE.MeshBasicNodeMaterial(); m.colorNode = vec3(r, g, b).mul(k); return m as THREE.Material; };
  const mate = (c: [number, number, number]) => new THREE.MeshStandardNodeMaterial({ color: new THREE.Color(...c), roughness: 0.2, metalness: 0.3 }); const int: N = new THREE.MeshBasicNodeMaterial(); int.colorNode = vec3(1, 0.36, 0.03).mul((time as N).mul(2.8).fract().step(0.5).mul(5).add(0.25));
  const luna: N = vid(0x0b0f11, 0.42); luna.opacityNode = mix(float(0.36), float(0.8), abs((normalView as N).z).oneMinus().pow(3)); return (CAPA = { luna, lente: vid(0xb8c2c8, 0.14), lenter: vid(0x7a0805, 0.5), faro: mate([0.62, 0.63, 0.65]), faro_on: luz(1, 0.93, 0.8, 9), freno: mate([0.3, 0.012, 0.008]), freno_on: luz(1, 0.04, 0.015, 1.5), freno_ya: luz(1, 0.05, 0.02, 7), ambar: mate([0.5, 0.15, 0.012]), ambar_on: int });
}
void positionWorld;
/** El capó suelto del coche del taller, con la bisagra en el origen. */
export function capo(st: Studio, p: Pintura) { const o = new THREE.Mesh(funde(st.autos.taller_capo)!, chapa(p)); o.castShadow = o.receiveShadow = true; return o; }
/** Un vehículo a la vista: carrocería con interior, cuatro ruedas que giran y luces que se encienden. Origen en el suelo, +x adelante. */
export class Vehiculo {
  root = new THREE.Group(); ruedas: THREE.Group[] = []; readonly d: Medidas; private capas: Record<string, THREE.Mesh> = {}; private luz = -1; private cuerpo: THREE.Mesh; private st: Studio;
  constructor(st: Studio, readonly modelo: Modelo, pintura: Pintura, suelto = false) {
    this.st = st; const P = piezas(st, modelo), m = chapa(pintura), C = capa(), D = (this.d = medidas(modelo)), malla = (g: THREE.BufferGeometry, q: THREE.Material, sombra: boolean) => { const o = new THREE.Mesh(g, q); o.castShadow = sombra; o.receiveShadow = sombra; return o; }; const L = new THREE.LOD(), A = new THREE.Group();
    this.M = marco(modelo, D.xf, D.RW, D.W); A.add((this.cuerpo = malla(P.cerca, m, true))); for (const c of P.capas) { const o = malla(c.geo, C[c.mat], false); o.renderOrder = c.mat === 'luna' ? 4 : c.mat.startsWith('lente') ? 5 : 0; this.capas[c.mat] = o; A.add(o); } L.addLevel(A, 0); if (!suelto) { L.addLevel(malla(P.lejos, m, true), 34, 0.08); L.addLevel(new THREE.Object3D(), 190); } this.root.add(L);
    for (let i = 0; i < 4; i++) { const g = new THREE.Group(), gira = new THREE.Group(), R = new THREE.LOD(); R.addLevel(malla(P.rueda, m, true), 0); if (!suelto) { R.addLevel(malla(P.ruedaL, m, false), 30, 0.08); R.addLevel(new THREE.Object3D(), 120); } if (i % 2 === 0) gira.rotation.y = Math.PI; gira.add(R); g.add(gira); g.position.set(i < 2 ? D.xf : D.xr, D.RW, (i % 2 ? -1 : 1) * D.y); this.ruedas.push(g); this.root.add(g); } this.luces(false, false);
  }
  /** `giro` en radianes acumulados, `vol` el volante; `y` la altura de cada centro si hay suspensión. */
  rueda(i: number, giro: number, vol: number, y?: number) { const g = this.ruedas[i]; if (y !== undefined) g.position.y = y; g.rotation.y = i < 2 ? vol : 0; g.children[0].rotation.set(0, i % 2 ? 0 : Math.PI, i % 2 ? giro : -giro); }
  /** La puerta del conductor, que se separa de la carrocería la primera vez que hace falta. */
  private hoja: THREE.Group | null = null; M: Marco; abierta = 0;
  private corta(st: Studio) {
    const P = piezas(st, this.modelo), D = this.d; if (!P.abierta) { const M = this.M, [r, h] = parte(P.cerca, M), W = M.W, caja = (x: number, y: number, w: number, a: number, f = 0.06, z = -(W - 0.075), mat = 'car_inner') => ({ geo: new THREE.BoxGeometry(w, a, f).translate(x, y, z), mat }), n = M.cinta - 0.1 - M.z0, l = M.A - M.B;
      // canto, forro, reposabrazos y tirador por dentro; umbral en la carrocería
      const forro = funde([caja((M.A + M.B) / 2, M.z0 + 0.03, l - 0.03, 0.05), caja(M.B + 0.025, M.z0 + n / 2, 0.035, n), caja(M.A - 0.03, M.z0 + n / 2, 0.035, n), caja((M.A + M.B) / 2, M.z0 + n / 2 + 0.03, l - 0.05, n - 0.02, 0.03, -(W - 0.095)), caja((M.A + M.B) / 2 - 0.05, M.cinta - 0.24, l * 0.6, 0.05, 0.07, -(W - 0.14), 'car_tela'), caja(M.B + 0.3, M.cinta - 0.15, 0.13, 0.022, 0.02, -(W - 0.12), 'car_cromo')])!, umbral = funde([caja((M.A + M.B) / 2, M.z0 - 0.02, l, 0.05, 0.13, -(W - 0.1), 'car_trim')])!;
      const J = (L: THREE.BufferGeometry[]) => mergeGeometries(L.map((g) => { const o = g.index ? g : g.clone(); return o; }))!, orden = (g: THREE.BufferGeometry, como: THREE.BufferGeometry) => { const o = new THREE.BufferGeometry(); for (const k of Object.keys(como.attributes)) o.setAttribute(k, g.attributes[k]); o.setIndex(g.index); return o; };
      P.abierta = { M, resto: J([r, orden(umbral, r)]), hoja: J([h!, orden(forro, h!)]).translate(-M.A, 0, W), capas: P.capas.map((c) => { if (c.mat !== 'luna') return { mat: c.mat, resto: c.geo, hoja: null }; const [a, b] = parte(c.geo, M); return { mat: c.mat, resto: a, hoja: b?.translate(-M.A, 0, W) ?? null }; }) }; }
    const Q = P.abierta, m = this.cuerpo.material, g = this.hoja = new THREE.Group(); this.cuerpo.geometry = Q.resto; g.position.set(Q.M.A, 0, -D.W); const o = new THREE.Mesh(Q.hoja, m); o.castShadow = o.receiveShadow = true; g.add(o); for (const c of Q.capas) if (c.hoja) { this.capas[c.mat].geometry = c.resto; const q = new THREE.Mesh(c.hoja, this.capas[c.mat].material); q.renderOrder = 4; g.add(q); } this.root.add(g);
  }
  /** Abre la puerta del conductor, de 0 a 1. */
  puerta(k: number) { this.abierta = k; if (!this.hoja) { if (!k) return; this.corta(this.st); } this.hoja!.rotation.y = -k * 1.12; }
  /** El tirador, en medidas del coche, con la puerta como esté. */
  tirador(dentro = false): [number, number, number] { const M = this.M, x = M.B + (dentro ? 0.3 : 0.17) - M.A, z = dentro ? 0.13 : -0.02, a = -this.abierta * 1.12; return [M.A + x * Math.cos(a) + z * Math.sin(a), M.cinta - (dentro ? 0.15 : 0.13), -M.W - x * Math.sin(a) + z * Math.cos(a)]; }
  /** Alguien al volante: su misma malla, congelada sentada. Devuelve cómo levantarlo. */
  /** El cuerpo sentado: la postura, y las manos donde toca. */
  postura(c: CrewModel, lado = 1) {
    const D = this.d, [sx, sy] = D.asiento, p = pose(), hy = sy + 0.13, fx = 0.62; p[P.hy] = hy - c.hipHeight; p[P.hz] = -0.14; p[P.hp] = -0.42; p[P.sp] = 0.16; p[P.np] = 0.1; p[P.lfx] = 0.12; p[P.rfx] = -0.12; p[P.lfy] = D.suelo + 0.04; p[P.rfy] = D.suelo + 0.05; p[P.lfz] = fx; p[P.rfz] = fx + 0.06; p[P.lfp] = p[P.rfp] = 0.45; p[P.lcu] = p[P.rcu] = 1.25;
    const alto = D.volante[1] + 0.02, lejos = Math.min(0.5, D.volante[0] - sx - 0.06); c.hands.L.pos.set(0.17, alto, lejos); c.hands.R.pos.set(-0.17, alto, lejos); if (lado < 0) { c.hands.L.pos.set(0.13, sy + 0.34, 0.3); c.hands.R.pos.set(-0.13, sy + 0.34, 0.3); } c.hands.L.w = c.hands.R.w = 1; return p;
  }
  /** Las manos en el volante: los dedos alrededor del aro y los pulgares por dentro. */
  private agarra(c: CrewModel, giro = 0) {
    const D = this.d, T = this.talla, y = (D.volante[1] + 0.035) / T, z = (D.volante[0] - D.asiento[0] - 0.03) / T; for (const l of ['L', 'R'] as const) { const m = l === 'L' ? 1 : -1, u = new THREE.Vector3(-m * 0.1, 0.62, 0.78).normalize(), n = new THREE.Vector3(-m * 0.72, -0.28, 0.5); c.palma[l] = { n, u, curl: 1.45, k: 1, pulgar: [new THREE.Vector3(-m * 0.6, 0.5, 0.5), new THREE.Vector3(-m * 0.5, 0.6, 0.7)] }; c.hands[l].pos.set(m * 0.188, y - 0.048, z - 0.062); c.hands[l].w = 1; }
    if (giro) { const q = new THREE.Quaternion().setFromAxisAngle(EJE_C, giro), o = new THREE.Vector3(0, (D.volante[1] + 0.02) / T, (D.volante[0] - D.asiento[0]) / T); for (const l of ['L', 'R'] as const) { c.hands[l].pos.sub(o).applyQuaternion(q).add(o); const p = c.palma[l]!; p.n.applyQuaternion(q); p.u.applyQuaternion(q); p.pulgar?.forEach((v) => v.applyQuaternion(q)); } }
    for (const l of ['L', 'R'] as const) { c.stretch[l] = 1; const h = c.hands[l].pos, d = Math.hypot(h.x - Math.sign(h.x) * 0.17, h.y - (D.asiento[1] + 0.13 + 0.5), h.z + 0.12); c.stretch[l] = Math.min(1.38, Math.max(1, d / (c.reach * 0.97))); }
  }
  get talla() { return this.d.H < 1.3 ? 0.88 : 0.95; }
  sienta(c: CrewModel, lado = 1, sinCabeza = false, vivo = false) {
    const D = this.d, [sx, , sz] = D.asiento, w = { L: c.hands.L.w, R: c.hands.R.w }, p = this.postura(c, lado); const R = c.root, o = { p: R.position.clone(), q: R.quaternion.clone(), par: R.parent }; R.removeFromParent(); R.position.set(0, 0, 0); R.quaternion.identity(); const cab = c.bones.head.scale.x; c.headless(sinCabeza); const pal = { ...c.palma }, est = { ...c.stretch }; if (lado > 0) this.agarra(c); c.apply(p); R.updateMatrixWorld(true);
    const g = new THREE.Group(), mallas: [THREE.SkinnedMesh, THREE.Mesh][] = []; R.traverse((q) => { const m = q as THREE.SkinnedMesh; if (!m.isSkinnedMesh || !m.visible) return; const n = m.geometry.attributes.position.count, P0 = new Float32Array(n * 3), N0 = new Float32Array(n * 3); posa(m, P0, N0); const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P0, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N0, 3)); for (const [k, v] of Object.entries(m.geometry.attributes)) if (!/^(position|normal|tangent|skin)/.test(k)) G.setAttribute(k, v as THREE.BufferAttribute); G.setIndex(m.geometry.index); const o2 = new THREE.Mesh(G, m.material); o2.renderOrder = m.renderOrder; g.add(o2); mallas.push([m, o2]); });
    // quien conduce de verdad lleva también los brazos girados, para que acompañen al volante
    if (vivo && lado > 0) { this.parteVolante(); const M = mallas.map((): THREE.BufferAttribute[] => []); for (const k of GIROS) { const p2 = this.postura(c, lado); this.agarra(c, k); c.apply(p2); R.updateMatrixWorld(true); mallas.forEach(([m, o2], j) => { const P0 = o2.geometry.attributes.position, D0 = new Float32Array(P0.count * 3), A0 = P0.array; posa(m, D0); for (let i = 0; i < D0.length; i++) D0[i] -= A0[i]; M[j].push(new THREE.BufferAttribute(D0, 3)); }); } mallas.forEach(([, o2], j) => { o2.geometry.morphAttributes.position = M[j]; o2.geometry.morphTargetsRelative = true; o2.updateMorphTargets(); }); this.brazos = mallas.map(([, o2]) => o2); }
    Object.assign(c.palma, { L: null, R: null }, pal); Object.assign(c.stretch, est);
    c.bones.head.scale.setScalar(cab); R.position.copy(o.p); R.quaternion.copy(o.q); o.par?.add(R); c.hands.L.w = w.L; c.hands.R.w = w.R; g.position.set(sx, 0, -sz * lado); g.rotation.y = Math.PI / 2; g.scale.setScalar(this.talla); const L = new THREE.LOD(); L.addLevel(g, 0); L.addLevel(new THREE.Object3D(), 26); this.root.add(L); return () => { if (this.brazos.length && this.brazos[0].parent === g) { this.brazos = []; this.gira(0); } this.root.remove(L); g.traverse((q) => (q as THREE.Mesh).geometry?.dispose()); };
  }
  /** El aro y los radios se separan del salpicadero para poder girar; el buje del centro se queda quieto. */
  private aro: THREE.Group | null = null; private brazos: THREE.Mesh[] = [];
  /** La puerta y el volante se separan de la carrocería una vez por modelo; hecho de antemano, subirse no cuesta nada. */
  static prepara(st: Studio, modelo: Modelo) { const a = piezas(st, modelo).abierta; if (a?.aro) return; new Vehiculo(st, modelo, 'hueso').parteVolante(); }
  private parteVolante() {
    if (!this.hoja) this.corta(this.st); if (this.aro) return; const D = this.d, Q = piezas(this.st, this.modelo).abierta!, o = new THREE.Vector3(D.volante[0], D.volante[1] + 0.02, -D.asiento[2]);
    if (!Q.aro) { const G = Q.resto, P = G.attributes.position, T = G.attributes.tono, I = G.index!, v = new THREE.Vector3(), si = new Uint8Array(P.count); for (let i = 0; i < P.count; i++) { if (Math.abs(T.getX(i) - 0.013) > 0.002) continue; const e = v.fromBufferAttribute(P, i).sub(o).dot(EJE), r = Math.sqrt(Math.max(0, v.lengthSq() - e * e)); if (Math.abs(e) < 0.05 && r < 0.21) si[i] = r > 0.1 ? 2 : 1; } const A: number[] = [], B: number[] = []; for (let i = 0; i < I.count; i += 3) { const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; (t.every((q) => si[q]) && t.some((q) => si[q] === 2) ? A : B).push(...t); } const sub = (L: number[]) => { const g = new THREE.BufferGeometry(); for (const [k, q] of Object.entries(G.attributes)) g.setAttribute(k, q); g.setIndex(L); return g; }; Q.aro = sub(A); Q.sinAro = sub(B); }
    const g = this.aro = new THREE.Group(), m = new THREE.Mesh(Q.aro, this.cuerpo.material); m.receiveShadow = true; m.position.copy(o).negate(); m.frustumCulled = false; g.position.copy(o); g.add(m); this.cuerpo.geometry = Q.sinAro!; this.root.add(g);
  }
  /** El volante y las manos que lo llevan; `v` es el giro de las ruedas. */
  gira(v: number) {
    if (!this.aro) return; const a = Math.max(-GIROS[3], Math.min(GIROS[3], -v * 1.35)); this.aro.quaternion.setFromAxisAngle(EJE, a); const m = Math.abs(a) / GIROS[1], n = a < 0 ? 0 : 1, w = [0, 0, 0, 0]; if (m <= 1) w[n] = m; else { w[n] = 2 - m; w[n + 2] = m - 1; } for (const b of this.brazos) if (b.morphTargetInfluences) for (let i = 0; i < 4; i++) b.morphTargetInfluences[i] = w[i];
  }
  luces(on: boolean, freno: boolean, emergencia = false) { const k = +on + 2 * +freno + 4 * +emergencia; if (k === this.luz) return; this.luz = k; const C = capa(), q = this.capas; if (q.faro) q.faro.material = C[on ? 'faro_on' : 'faro']; if (q.freno) q.freno.material = C[freno ? 'freno_ya' : on ? 'freno_on' : 'freno']; if (q.ambar) q.ambar.material = C[emergencia ? 'ambar_on' : 'ambar']; }
}
