import * as THREE from 'three/webgpu';
import { float, max, mix, normalMap, normalView, positionViewDirection, texture, uniform, uv, vec2, vec3 } from 'three/tsl';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** Shared by every part of a character: camera-proximity fade and local ambient level. */
export function dressCrew(scene: THREE.Object3D, tex: Record<string, THREE.Texture>) {
  const fade = uniform(1); const mats: THREE.MeshStandardNodeMaterial[] = []; const rim: N = float(1).sub(max((normalView as N).dot(positionViewDirection), 0));
  const make = (n: string): THREE.MeshStandardNodeMaterial => {
    const m = new THREE.MeshStandardNodeMaterial(); const t = (k: string): N => texture(tex[k], uv());
    if (n === 'outfit') { const c = t('outfit_c'); m.colorNode = c.rgb.mul(rim.pow(3).mul(0.5).add(1)); m.normalNode = (normalMap as N)(t('outfit_n').rgb, vec2(1.0, -1.0)); m.roughnessNode = mix(0.95, 0.72, c.r); }
    else if (n === 'shoes') { m.colorNode = t('shoes_c').rgb; m.normalNode = (normalMap as N)(t('shoes_n').rgb, vec2(1, -1)); m.roughness = 0.62; }
    else if (n === 'skin') { const c = t('skin_c').rgb; m.colorNode = mix(c, c.mul(vec3(1.18, 0.86, 0.78)), rim.pow(2).mul(0.5)); m.roughness = 0.5; }
    else if (n === 'eyes') { const c = t('eyes'); m.colorNode = c.rgb.mul(0.8); m.opacityNode = c.a; m.alphaTest = 0.4; m.roughness = 0.12; }
    else { const c = t(n); m.colorNode = c.rgb.mul(n === 'hair' ? 0.7 : 0.5); m.opacityNode = c.a; m.alphaTest = n === 'lashes' ? 0.35 : 0.42; m.side = THREE.DoubleSide; m.roughness = 0.62; }
    m.name = 'crew_' + n; mats.push(m); return m;
  };
  const cache: Record<string, THREE.Material> = {}; const names = ['outfit', 'shoes', 'hair', 'brows', 'lashes', 'eyes', 'skin'];
  scene.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isMesh) return; let p: THREE.Object3D | null = m, n = ''; const mn = (m.material as THREE.Material).name; n = names.find((k) => mn.startsWith(k)) ?? ''; while (!n && p) { n = names.find((k) => p!.name.startsWith(k)) ?? ''; p = p.parent; } n ||= 'outfit'; m.material = cache[n] ??= make(n); m.castShadow = n !== 'lashes' && n !== 'brows'; m.receiveShadow = true; m.frustumCulled = false; });
  return { fade, setAmbient: (k: number) => { for (const m of mats) m.envMapIntensity = k; } };
}
