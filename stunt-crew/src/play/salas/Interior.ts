/** La luz de puertas adentro. Cada material de un local lleva la suya, así que abrir una puerta no cambia nada de lo que ya está dibujado en la calle ni obliga a preparar nada otra vez. */
import * as THREE from 'three/webgpu';
import { float, pmremTexture, uniform } from 'three/tsl';
import DynamicLightsNode from 'three/addons/tsl/lighting/DynamicLightsNode.js';
import { acabados, acabadoPieza } from '../../world/taller';
import type { Sala } from './Sala';
/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** Lo de los locales se dibuja en esta capa: el sol no lo ve y su propia sombra solo lo ve a él. */
export const CAPA = 2;

class Interior {
  luces: N = null; private env: N = null; private tinte = uniform(new THREE.Color(1, 1, 1)); private sol = new THREE.DirectionalLight(0xfff0dc, 0.55); private cielo = new THREE.HemisphereLight(0xffe8cc, 0x40302a, 0.5); private copias = new WeakMap<THREE.Material, THREE.Material>(); private de: Sala | null = null;
  prepara(reflejo: THREE.Texture) {
    if (this.luces) return; const s = this.sol, q = s.shadow; s.castShadow = true; q.mapSize.set(2048, 2048); q.camera.near = 5; q.camera.far = 34; q.bias = -0.0004; q.normalBias = 0.03; q.radius = 5; q.camera.layers.set(CAPA);
    this.luces = new DynamicLightsNode({ maxPointLights: 14, maxSpotLights: 14, maxHemisphereLights: 1 }); this.luces.setLights([s, this.cielo, new THREE.PointLight(0, 0), new THREE.SpotLight(0, 0)]); this.env = (pmremTexture as N)(reflejo).mul(this.tinte);
  }
  /** Las luces del local que se ve ahora. Cambiar de uno a otro es cambiar números. */
  enciende(S: Sala) {
    if (this.de === S) return; this.de = S; const L = S.k.L, cx = L.x + L.w / 2, cz = L.z - L.d / 2, r = Math.hypot(L.w, L.d) / 2 + 1, s = this.sol, c = s.shadow.camera, LL: THREE.Light[] = [s, this.cielo];
    s.position.set(cx + 2.5, 20, cz + 3.5); s.target.position.set(cx, 0, cz); s.updateMatrixWorld(); s.target.updateMatrixWorld(); c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); const T = new THREE.Color(0, 0, 0); let w = 0;
    for (const q of S.k.luces) { const l = q.foco ? new THREE.SpotLight(q.c, q.i, q.d, q.foco, 0.7, 1.6) : new THREE.PointLight(q.c, q.i, q.d, 1.6); l.position.set(...q.p); l.updateMatrixWorld(); if (q.foco) { const t = (l as THREE.SpotLight).target; t.position.set(...(q.aim ?? [q.p[0], 0, q.p[2]])); t.updateMatrixWorld(); } LL.push(l); T.add(l.color.clone().multiplyScalar(q.i)); w += q.i; }
    if (w) T.multiplyScalar(1 / w); (this.tinte.value as THREE.Color).set(0xffffff).lerp(T, 0.55).multiplyScalar(0.9); this.luces.setLights(LL);
  }
  suelta(S: Sala) { if (this.de === S) this.de = null; }
  /** El mismo material, alumbrado por el local. Los que se comparten con la calle se copian una vez; los del local se cambian y ya. */
  material(m: THREE.Material): THREE.Material {
    if (m.userData.dentro) return m; const ya = this.copias.get(m); if (ya) return ya; const A = acabados(), comun = m === A.cuerpo || m === A.cristal || m === A.luz || m.userData.comun || m.name.includes('__'); let c = m as N;
    if (m === A.cuerpo) c = acabadoPieza(float(0.16)); else if (comun) c = m.clone(); if (comun) this.copias.set(m, c); c.userData = { ...m.userData, dentro: true }; c.fog = false; if (c.isMeshStandardNodeMaterial || c.isMeshStandardMaterial) { c.lightsNode = this.luces; c.envNode = this.env; } if (c === m) c.needsUpdate = true; return c;
  }
  /** Pasa a la luz de dentro todo lo que cuelga de ahí. Se puede repetir: lo que ya está no se toca. */
  viste(o: THREE.Object3D) { o.traverse((q) => { q.layers.set(CAPA); const m = q as THREE.Mesh; if (!m.material) return; if (Array.isArray(m.material)) { if (m.material.some((x) => !x.userData.dentro)) m.material = m.material.map((x) => this.material(x)); } else if (!m.material.userData.dentro) m.material = this.material(m.material); }); }
  private suyos = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  /** Quien entra por la puerta pasa a estar alumbrado por el local, y al salir recupera la luz de la calle. */
  cambia(o: THREE.Object3D, dentro: boolean) { if (dentro) o.traverse((q) => { const m = q as THREE.Mesh; if (!m.material || this.suyos.has(m) || (Array.isArray(m.material) ? m.material : [m.material]).some((x) => x.userData.dentro)) return; this.suyos.set(m, m.material); m.material = Array.isArray(m.material) ? m.material.map((x) => this.copia(x)) : this.copia(m.material); m.layers.enable(CAPA); }); else { for (const [m, q] of this.suyos) { m.material = q; m.layers.disable(CAPA); } this.suyos.clear(); } }
  private copia(m: THREE.Material) { const ya = this.copias.get(m); if (ya) return ya; const c = m.clone() as N; this.copias.set(m, c); c.userData = { ...m.userData, dentro: true }; c.fog = false; if (c.isMeshStandardNodeMaterial || c.isMeshStandardMaterial) { c.lightsNode = this.luces; c.envNode = this.env; } return c; }
}
export const interior = new Interior();
