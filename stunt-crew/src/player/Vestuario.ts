import * as THREE from 'three/webgpu';
import { float, mix, normalMap, positionGeometry, uniform, vec2 } from 'three/tsl';
import { Aspecto, PELO, prenda, TINTES } from '../org/ropa';
import { loadPrenda } from '../world/assets';
import { complemento, Medidas } from './Complementos';
import { deMolde, valor } from '../render/plantilla';
import { melena, pliegues, reposa, type dressCrew } from './crewMaterials';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
/** El orden en que armario.py marcó el cuerpo: cada prenda tapa los puntos que llevan su marca. */
const MARCA = ['sudadera', 'deportiva', 'camiseta', 'basica', 'camisa', 'rayas', 'campera', 'cuero', 'americana', 'cruzada', 'gala', 'mono', 'vaquero', 'vestir', 'raya', 'chandal', 'bota', 'montana', 'salon', 'cordones', 'runner'];
const BARBA: Record<string, [number, number]> = { '': [0, 0], sombra: [0.34, 0], corta: [0.72, 0], cerrada: [1, 0], perilla: [0.1, 1] };
const telas = new Map<string, THREE.MeshStandardNodeMaterial>();
/** El tejido de una prenda, ya teñido. Se comparte entre todos los que la llevan. */
function tela(id: string, color: string, tex: Record<string, THREE.Texture>) {
  const k = id + '/' + color; let m = telas.get(k); if (m) return m; const t = new THREE.Color(TINTES[color]?.hex ?? 0x808080), piel = id === 'cuero', zap = prenda(id)?.ranura === 'pies';
  m = deMolde(['tela', piel, zap, !!tex.n].join(), { c: tex.c, n: tex.n, t: new THREE.Vector3(t.r, t.g, t.b) }, (m) => { const c: N = valor('c', 'texture'), luz: N = c.rgb.div(0.2122); m.colorNode = mix(c.rgb, luz.mul(valor('t', 'vec3')), c.a); const n: N = tex.n ? (normalMap as N)((valor('n', 'texture') as N).rgb, vec2(1, -1)) : undefined; if (!zap) m.normalNode = pliegues(n, tex.n ? 0.6 : 1); else if (n) m.normalNode = n;
    m.roughnessNode = piel ? float(0.42).add(c.g.mul(0.5)).clamp(0.3, 0.75) : zap ? float(0.58).sub(c.g.mul(0.2)) : float(0.93); m.envMapIntensity = 0.9; }); m.name = 'ropa_' + id; telas.set(k, m); return m;
}
/** Cada malla, recortada a los brazos. */
const recortes = new WeakMap<THREE.BufferGeometry, { n: number; g: THREE.BufferGeometry }>();
/** Viste un cuerpo: cada prenda es su malla, sobre el mismo esqueleto. */
export class Vestuario {
  private puesto = new Map<string, { k: string; o: THREE.Object3D[] }>(); private piel!: THREE.SkinnedMesh; private indice!: ArrayLike<number>; private marcas!: THREE.BufferAttribute; private huesos: Record<string, THREE.Bone> = {}; private corte = uniform(9); private turno = 0; readonly M: Medidas; /** para un maniquí: la piel se ve, el pelo no */ calvo = false; fuera = 0;
  constructor(scene: THREE.Object3D, private fx: ReturnType<typeof dressCrew>) {
    scene.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(scene.matrixWorld).invert(); let ojos: THREE.SkinnedMesh | null = null; scene.traverse((o) => { if ((o as THREE.Bone).isBone) this.huesos[o.name] = o as THREE.Bone; const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; const n = (m.material as THREE.Material).name; if (n === 'crew_skin') this.piel = m; if (n === 'crew_eyes') ojos = m; });
    const g0 = this.piel.geometry, g = new THREE.BufferGeometry(); for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.morphAttributes = g0.morphAttributes; g.morphTargetsRelative = g0.morphTargetsRelative; g.setIndex(g0.index); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); this.indice = g0.userData.todo ??= new Uint32Array(g0.index!.array); this.marcas = g0.attributes.color as THREE.BufferAttribute; this.piel.geometry = g;
    const pos = (m: THREE.SkinnedMesh, i: number, v: THREE.Vector3) => { m.getVertexPosition(i, v); return v.applyMatrix4(m.matrixWorld).applyMatrix4(inv); }, v = new THREE.Vector3(), rest = (n: string) => this.huesos[n].getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);
    const E = new THREE.Box3(), D = new THREE.Box3(); { const m = ojos! as THREE.SkinnedMesh, n = m.geometry.attributes.position.count; for (let i = 0; i < n; i += 2) { pos(m, i, v); if (v.x > 0) E.expandByPoint(v); } } const ojo = E.getCenter(new THREE.Vector3()); { const n = this.piel.geometry.attributes.position.count; for (let i = 0; i < n; i++) { pos(this.piel, i, v); if (v.y > ojo.y + 0.03 && v.y < ojo.y + 0.3) D.expandByPoint(v); } }
    const mu = rest('handL'), co = rest('forearmL'), br = mu.clone().sub(co).normalize(); this.M = { ojo: new THREE.Vector3(0, ojo.y, E.max.z), sep: ojo.x, alto: D.max.y, ancho: D.max.x, nuca: D.min.z, frente: D.max.z, cuello: rest('neck'), muneca: mu.addScaledVector(br, -0.028), brazo: br };
  }
  /** Se pone un conjunto entero. Lo que ya llevaba se queda como estaba hasta que llega lo nuevo. */
  async pon(a: Aspecto) {
    const t = ++this.turno, entero = !!prenda(a.torso.split('/')[0])?.entero, quiere: Record<string, string> = { torso: a.torso, piernas: entero ? '' : a.piernas, pies: a.pies, cabeza: a.cabeza, gafas: a.gafas, cuello: a.cuello, muneca: a.muneca, pelo: this.calvo || ['calvo', 'rapado'].includes(a.pelo) ? '' : `pelo_${a.pelo}/${a.tinte}` };
    const nuevos = await Promise.all(Object.entries(quiere).map(async ([r, k]) => (this.puesto.get(r)?.k ?? '') === k ? null : ([r, k, k ? await this.hace(r, k) : []] as const))); if (t !== this.turno) { for (const n of nuevos) n?.[2].forEach((o) => o.removeFromParent()); return; }
    for (const n of nuevos) { if (!n) continue; const [r, k, o] = n; this.puesto.get(r)?.o.forEach((q) => q.removeFromParent()); this.puesto.set(r, { k, o }); o.forEach((q) => (q.visible = true)); }
    const som = a.cabeza.split('/')[0]; this.corte.value = som === 'gorra' ? 0.18 : som === 'gorro' ? 0.0 : som ? 0.3 : 9; const P = PELO[a.tinte] ?? PELO.castano, rapa = a.pelo === 'calvo' ? 0.12 : a.pelo === 'rapado' ? 0.85 : 0.7; this.fx.vello(new THREE.Color(P.hex), this.calvo ? 0 : rapa, ...(this.calvo ? [0, 0] as [number, number] : BARBA[a.barba] ?? [0, 0])); this.tapa([a.torso, quiere.piernas, a.pies]);
  }
  private async hace(r: string, k: string): Promise<THREE.Object3D[]> {
    const [id, color] = k.split('/'); const c = complemento(id, color, this.M); if (c) { const h = this.huesos[c.hueso], p = h.getWorldPosition(new THREE.Vector3()); void p; const q = this.reposo(c.hueso); c.g.position.copy(q).negate(); c.g.visible = false; h.add(c.g); return [c.g]; }
    const P = await loadPrenda(r === 'cabeza' ? 'gorro_' + id : id), m = new THREE.SkinnedMesh(P.geo, id.startsWith('pelo_') ? melena(P.tex.c, P.geo, PELO[color]?.hex ?? PELO.castano.hex, this.corte) : tela(id, color, P.tex)); m.bind(new THREE.Skeleton(P.huesos.map((n) => this.huesos[n]), P.inv), new THREE.Matrix4()); if (!id.startsWith('pelo_')) this.reposo_(m); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.visible = false; this.piel.parent!.add(m); return [m];
  }
  /** Dónde cae la prenda con el cuerpo en reposo. Si ya está en movimiento, da igual: solo decide dónde nacen las arrugas. */
  private reposo_(m: THREE.SkinnedMesh) { this.piel.parent!.updateMatrixWorld(true); reposa(m); }
  private reposo(h: string) { const v = new THREE.Vector3(); let o: THREE.Object3D | null = this.huesos[h]; while (o && (o as THREE.Bone).isBone) { v.add(o.position); o = o.parent; } return v; }
  /** Solo los brazos: para trabajar de cerca con la cámara encima de la mesa, sin pecho ni piernas por medio. */
  private entero: { m: THREE.SkinnedMesh; g: THREE.BufferGeometry }[] = []; private quita: THREE.Object3D[] = [];
  soloBrazos(on: boolean) {
    if (on === this.entero.length > 0) return; if (!on) { for (const { m, g } of this.entero) m.geometry = g; for (const o of this.quita) o.visible = true; this.entero = []; this.quita = []; return; }
    const brazo = (n: string) => /^(upperarm|forearm|twist|hand|f\d)/.test(n); this.piel.parent!.traverse((o) => {
      const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh) { const g = m.geometry; let L = recortes.get(g); const firma = g.index!.count; if (!L || L.n !== firma) { const a = g.attributes.skinIndex, w = g.attributes.skinWeight, si = m.skeleton.bones.map((b) => brazo(b.name)), I = g.index!.array, v = new Uint8Array(a.count), out: number[] = []; for (let i = 0; i < a.count; i++) { let s = 0; for (let k = 0; k < 4; k++) if (si[a.getComponent(i, k)]) s += w.getComponent(i, k); v[i] = s > 0.5 ? 1 : 0; } for (let i = 0; i < I.length; i += 3) if (v[I[i]] && v[I[i + 1]] && v[I[i + 2]]) out.push(I[i], I[i + 1], I[i + 2]); const c = new THREE.BufferGeometry(); for (const k in g.attributes) c.setAttribute(k, g.attributes[k]); c.morphAttributes = g.morphAttributes; c.morphTargetsRelative = g.morphTargetsRelative; c.setIndex(out.length ? out : [0, 0, 0]); c.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); recortes.set(g, (L = { n: firma, g: c })); } this.entero.push({ m, g }); m.geometry = L.g; }
      else if (!(o as THREE.Bone).isBone && o.parent && (o.parent as THREE.Bone).isBone && !brazo(o.parent.name) && o.visible) { o.visible = false; this.quita.push(o); }
    });
  }
  /** Lo que queda debajo de la ropa no se dibuja: así no asoma al moverse. */
  private tapa(L: string[]) {
    let bits = 0; for (const k of L) { const i = MARCA.indexOf(k.split('/')[0]); if (i >= 0) bits |= 1 << i; } if (bits === this.fuera) return; this.fuera = bits; const C = this.marcas, n = C.count, oculto = new Uint8Array(n); for (let i = 0; i < n; i++) { const b = Math.round(C.getX(i) * 255) | (Math.round(C.getY(i) * 255) << 8) | (Math.round(C.getZ(i) * 255) << 16); oculto[i] = b & bits ? 1 : 0; }
    const I = this.indice, out: number[] = []; for (let i = 0; i < I.length; i += 3) if (!(oculto[I[i]] && oculto[I[i + 1]] && oculto[I[i + 2]])) out.push(I[i], I[i + 1], I[i + 2]); this.piel.geometry.setIndex(out);
  }
}
void positionGeometry;
