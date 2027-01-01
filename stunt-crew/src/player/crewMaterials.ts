import * as THREE from 'three/webgpu';
import { atan, float, length, max, mix, mx_noise_float, normalMap, normalView, positionGeometry, positionViewDirection, smoothstep, texture, uniform, uv, vec2, vec3 } from 'three/tsl';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** El grano de la piel: poros y pliegues finos, en una textura que se repite y se apaga sola con la distancia. */
let grano: THREE.DataTexture | null = null;
function poros() {
  if (grano) return grano; const n = 256, h = new Float32Array(n * n), d = new Uint8Array(n * n * 4); let s = 7; const az = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) { const x = az() * n, y = az() * n, r = 1.1 + az() * 1.7, k = 0.35 + az() * 0.65; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const q = Math.hypot(a, b * (0.8 + az() * 0.4)) / r; if (q < 1.6) h[((Math.round(y + b) + n) % n) * n + ((Math.round(x + a) + n) % n)] -= k * Math.exp(-q * q * 2); } }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = h[y * n + ((x + 1) % n)] - h[y * n + ((x + n - 1) % n)], dy = h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x], i = (y * n + x) * 4; d[i] = 128 - Math.max(-1, Math.min(1, dx * 0.9)) * 110; d[i + 1] = 128 - Math.max(-1, Math.min(1, dy * 0.9)) * 110; d[i + 2] = 255; d[i + 3] = 255; }
  grano = new THREE.DataTexture(d, n, n); grano.wrapS = grano.wrapT = THREE.RepeatWrapping; grano.generateMipmaps = true; grano.minFilter = THREE.LinearMipmapLinearFilter; grano.magFilter = THREE.LinearFilter; grano.needsUpdate = true; return grano;
}
/** Mechones que caen desde la coronilla, con su brillo cruzado y las puntas deshilachadas. `corte` deja fuera lo que tapa un sombrero. */
function peina(m: THREE.MeshStandardNodeMaterial, c: N, centro: N, talla: N, tinte: (c: N) => N, corte: N) {
  const rim: N = float(1).sub(max((normalView as N).dot(positionViewDirection), 0)), p: N = (positionGeometry as N).sub(centro).div(talla), giro: N = (atan as N)(p.x, p.z), hebra: N = (mx_noise_float as N)(vec3(giro.mul(46), p.y.mul(2.2), (length as N)(p.xz).mul(5))), mechon: N = (mx_noise_float as N)(vec3(giro.mul(9), p.y.mul(1.6), 4)), fino: N = hebra.mul(0.62).add(mechon.mul(0.5)), luz: N = (normalView as N).y.add(fino.mul(0.34)), banda: N = (smoothstep as N)(0.3, 0.62, luz).mul(float(1).sub((smoothstep as N)(0.68, 0.98, luz)));
  const base: N = tinte(c).max(vec3(0.011, 0.0085, 0.007)); m.colorNode = base.mul(fino.mul(0.95).add(0.94).clamp(0.3, 1.9)).mul(float(1).sub(rim.pow(2).mul(0.45))).add(base.mul(1.25).add(0.004).mul(banda).mul(fino.mul(1.4).add(0.6).clamp(0, 1.6))); const a: N = c.a.sub(float(0.34).sub(fino.mul(0.9)).clamp(0, 0.38)); m.opacityNode = corte ? a.mul(float(1).sub((p.y as N).step(corte).oneMinus())) : a; m.alphaTest = 0.3; m.side = THREE.DoubleSide; m.roughnessNode = float(0.74).sub(fino.mul(0.2)).clamp(0.56, 0.9);
}
/** El pelo de quien juega: cualquier corte, de cualquier color. */
export function melena(tex: THREE.Texture, g: THREE.BufferGeometry, hex: number, corte: N) {
  const m = new THREE.MeshStandardNodeMaterial(), k = new THREE.Color(hex); g.computeBoundingBox(); const b = g.boundingBox!, c = b.getCenter(new THREE.Vector3()), t = Math.min((b.max.x - b.min.x) / 2, (b.max.y - b.min.y)); c.y = b.max.y - (b.max.x - b.min.x) * 0.55; peina(m, texture(tex, uv()), uniform(c), uniform(t), (q: N) => q.rgb.div(0.2122).mul(vec3(k.r, k.g, k.b)), corte); m.name = 'crew_pelo'; return m;
}
/** Shared by every part of a character: camera-proximity fade and local ambient level. */
export function dressCrew(scene: THREE.Object3D, tex: Record<string, THREE.Texture>, hairTint = 0.7) {
  const fade = uniform(1), jersey = uniform(new THREE.Color(1, 1, 1)), dyed = uniform(0), pelaje = uniform(new THREE.Color(0.04, 0.03, 0.02)), vello = uniform(new THREE.Vector3()); const mats: THREE.MeshStandardNodeMaterial[] = [], centro = uniform(new THREE.Vector3()), talla = uniform(1); const rim: N = float(1).sub(max((normalView as N).dot(positionViewDirection), 0));
  const make = (n: string): THREE.MeshStandardNodeMaterial => {
    const m = new THREE.MeshStandardNodeMaterial(); const t = (k: string): N => texture(tex[k], uv());
    if (n === 'outfit') { const c = t('outfit_c'); // wardrobe: only the charcoal jersey takes dye; prints, piping and trousers keep their colour
      const lum: N = c.r.add(c.g).add(c.b).div(3), grey: N = float(1).sub(c.r.sub(c.b).abs().mul(9)).clamp(0, 1), dark: N = float(1).sub(lum.sub(0.12).mul(9)).clamp(0, 1), upper: N = float(0.405).sub(uv().y).mul(60).clamp(0, 1).max(uv().x.sub(0.775).mul(60).clamp(0, 1)); const dye: N = (jersey as N).mul(lum.div(0.075).clamp(0.35, 1.7)); m.colorNode = mix(c.rgb, dye, grey.mul(dark).mul(upper).mul(dyed)).mul(rim.pow(3).mul(0.5).add(1)); m.normalNode = (normalMap as N)(t('outfit_n').rgb, vec2(1.0, -1.0)); m.roughnessNode = mix(0.95, 0.72, c.r); }
    else if (n === 'shoes') { m.colorNode = t('shoes_c').rgb; if (tex.shoes_n) m.normalNode = (normalMap as N)(t('shoes_n').rgb, vec2(1, -1)); m.roughness = 0.62; }
    else if (n === 'skin') { // la sangre se nota donde la piel es más fina: mejillas, nariz, orejas; y la frente y la nariz brillan un poco más
      const c0: N = t('skin_c').rgb, ve: N = tex.vello ? t('vello').rgb : null, pelos: N = ve ? ve.x.mul((vello as N).x).max(ve.y.mul((vello as N).y)).max(ve.z.mul((vello as N).z)).clamp(0, 0.94) : null, c: N = pelos ? mix(c0, (pelaje as N).mul(0.8), pelos) : c0, lum: N = c.g, q: N = uv(), en = (x: number, y: number, r: number): N => q.sub(vec2(x, y)).div(r).pow(2).dot(vec2(1, 1)).negate().exp(), rubor: N = en(0.886, 0.452, 0.03).add(en(0.886, 0.582, 0.03)).mul(0.6).add(en(0.884, 0.517, 0.013)).add(en(0.85, 0.37, 0.026)).add(en(0.85, 0.665, 0.026)).clamp(0, 1), te: N = en(0.8, 0.517, 0.05).mul(0.6).add(en(0.876, 0.517, 0.014)).clamp(0, 1), gris: N = c.dot(vec3(0.3, 0.59, 0.11)), viva: N = mix(vec3(gris), c, 1.16);
      m.colorNode = mix(viva, viva.mul(vec3(1.2, 0.84, 0.75)), rim.pow(2).mul(0.55)).mul(mix(vec3(1), vec3(1.07, 0.82, 0.78), rubor.mul(0.75))); m.normalNode = (normalMap as N)((texture(poros(), q.mul(26)) as N).rgb, vec2(0.34, 0.34)); m.roughnessNode = float(0.6).sub(te.mul(0.13)).add(float(0.12).sub(lum).max(0).mul(1.6)); }
    else if (n === 'teeth') { m.colorNode = t('teeth').rgb.mul(vec3(0.5, 0.43, 0.34)); m.roughness = 0.6; }
    else if (n === 'eyes') { const c = t('eyes'); m.colorNode = c.rgb.mul(0.52); m.opacityNode = c.a; m.alphaTest = 0.4; m.roughness = 0.12; }
    else if (n === 'hair') peina(m, t('hair'), centro, talla, (c: N) => c.rgb.mul(hairTint), null);
    else { const c = t(n); m.colorNode = n === 'brows' ? c.rgb.mul(0.5).add(hairTint * 0.035) : c.rgb.mul(0.5); m.opacityNode = c.a; m.alphaTest = n === 'lashes' ? 0.35 : 0.42; m.side = THREE.DoubleSide; m.roughness = 0.7; }
    m.name = 'crew_' + n; mats.push(m); return m;
  };
  const cache: Record<string, THREE.Material> = {}; const names = ['outfit', 'shoes', 'hair', 'brows', 'lashes', 'eyes', 'teeth', 'skin'];
  scene.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isMesh) return; let p: THREE.Object3D | null = m, n = ''; const mn = (m.material as THREE.Material).name; n = names.find((k) => mn.startsWith(k)) ?? ''; while (!n && p) { n = names.find((k) => p!.name.startsWith(k)) ?? ''; p = p.parent; } n ||= 'outfit'; if (n === 'hair') { const g = m.geometry; g.computeBoundingBox(); const b = g.boundingBox!; b.getCenter(centro.value as THREE.Vector3); (centro.value as THREE.Vector3).y = b.max.y - (b.max.x - b.min.x) * 0.55; talla.value = (b.max.x - b.min.x) / 2; } m.material = cache[n] ??= make(n); m.castShadow = n !== 'lashes' && n !== 'brows' && n !== 'teeth' && n !== 'eyes'; m.receiveShadow = true; m.frustumCulled = false; });
  return { fade, /** rapado, barba entera y perilla, de 0 a 1, y de qué color */ vello: (c: THREE.Color, a: number, b: number, d: number) => { (pelaje.value as THREE.Color).copy(c); (vello.value as THREE.Vector3).set(a, b, d); }, dye: (r: number, g: number, b: number, on: boolean) => { (jersey.value as THREE.Color).setRGB(r, g, b); dyed.value = on ? 1 : 0; }, setAmbient: (k: number) => { for (const m of mats) m.envMapIntensity = k; } };
}
