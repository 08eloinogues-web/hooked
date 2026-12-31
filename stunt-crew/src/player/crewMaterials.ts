import * as THREE from 'three/webgpu';
import { float, max, mx_noise_float, mix, normalMap, normalView, positionViewDirection, texture, uniform, uv, vec2, vec3 } from 'three/tsl';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** Shared by every part of a character: camera-proximity fade and local ambient level. */
export function dressCrew(scene: THREE.Object3D, tex: Record<string, THREE.Texture>, hairTint = 0.7) {
  const fade = uniform(1), jersey = uniform(new THREE.Color(1, 1, 1)), dyed = uniform(0); const mats: THREE.MeshStandardNodeMaterial[] = []; const rim: N = float(1).sub(max((normalView as N).dot(positionViewDirection), 0));
  const make = (n: string): THREE.MeshStandardNodeMaterial => {
    const m = new THREE.MeshStandardNodeMaterial(); const t = (k: string): N => texture(tex[k], uv());
    if (n === 'outfit') { const c = t('outfit_c'); // wardrobe: only the charcoal jersey takes dye; prints, piping and trousers keep their colour
      const lum: N = c.r.add(c.g).add(c.b).div(3), grey: N = float(1).sub(c.r.sub(c.b).abs().mul(9)).clamp(0, 1), dark: N = float(1).sub(lum.sub(0.12).mul(9)).clamp(0, 1), upper: N = float(0.405).sub(uv().y).mul(60).clamp(0, 1).max(uv().x.sub(0.775).mul(60).clamp(0, 1)); const dye: N = (jersey as N).mul(lum.div(0.075).clamp(0.35, 1.7)); m.colorNode = mix(c.rgb, dye, grey.mul(dark).mul(upper).mul(dyed)).mul(rim.pow(3).mul(0.5).add(1)); m.normalNode = (normalMap as N)(t('outfit_n').rgb, vec2(1.0, -1.0)); m.roughnessNode = mix(0.95, 0.72, c.r); }
    else if (n === 'shoes') { m.colorNode = t('shoes_c').rgb; if (tex.shoes_n) m.normalNode = (normalMap as N)(t('shoes_n').rgb, vec2(1, -1)); m.roughness = 0.62; }
    else if (n === 'skin') { const c = t('skin_c').rgb, poro: N = (mx_noise_float as N)(vec3(uv().mul(900), 1)), lum: N = c.g; m.colorNode = mix(c, c.mul(vec3(1.18, 0.86, 0.78)), rim.pow(2).mul(0.5)).mul(poro.mul(0.05).add(0.94)); m.roughnessNode = poro.mul(0.08).add(0.6).add(float(0.12).sub(lum).max(0).mul(1.6)); }
    else if (n === 'teeth') { m.colorNode = t('teeth').rgb.mul(vec3(0.5, 0.43, 0.34)); m.roughness = 0.6; }
    else if (n === 'eyes') { const c = t('eyes'); m.colorNode = c.rgb.mul(0.52); m.opacityNode = c.a; m.alphaTest = 0.4; m.roughness = 0.12; }
    else { const c = t(n); const mecha: N = n === 'hair' ? (mx_noise_float as N)(vec3(uv().x.mul(420), uv().y.mul(26), 0)).mul(0.3).add(0.92).mul(float(1).sub(rim.pow(2).mul(0.55))) : float(1); m.colorNode = c.rgb.mul(n === 'hair' ? hairTint : 0.5).mul(mecha); m.opacityNode = c.a; m.alphaTest = n === 'lashes' ? 0.35 : 0.42; m.side = THREE.DoubleSide; m.roughness = n === 'hair' ? 0.86 : 0.7; }
    m.name = 'crew_' + n; mats.push(m); return m;
  };
  const cache: Record<string, THREE.Material> = {}; const names = ['outfit', 'shoes', 'hair', 'brows', 'lashes', 'eyes', 'teeth', 'skin'];
  scene.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isMesh) return; let p: THREE.Object3D | null = m, n = ''; const mn = (m.material as THREE.Material).name; n = names.find((k) => mn.startsWith(k)) ?? ''; while (!n && p) { n = names.find((k) => p!.name.startsWith(k)) ?? ''; p = p.parent; } n ||= 'outfit'; m.material = cache[n] ??= make(n); m.castShadow = n !== 'lashes' && n !== 'brows' && n !== 'teeth' && n !== 'eyes'; m.receiveShadow = true; m.frustumCulled = false; });
  return { fade, dye: (r: number, g: number, b: number, on: boolean) => { (jersey.value as THREE.Color).setRGB(r, g, b); dyed.value = on ? 1 : 0; }, setAmbient: (k: number) => { for (const m of mats) m.envMapIntensity = k; } };
}
