import * as THREE from 'three/webgpu';
import {
  Fn, abs, attribute, clamp, dot, float, length, max, mix, normalMap, normalWorldGeometry, positionWorld, pmremTexture, reflectVector, roughness, smoothstep,
  texture, uniformArray, uv, vec2, vec3, min, normalize, time, sin, fract, step, mx_noise_float,
} from 'three/tsl';

/* TSL's generated typings are far stricter than the graph they describe; nodes are handled as `N` here. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

export interface TextureSet { d?: THREE.Texture; c?: THREE.Texture; nr: THREE.Texture }
export interface MaterialAssets {
  sets: Record<string, TextureSet>; decals: THREE.Texture; floorMask: THREE.Texture; lightmap: THREE.Texture;
  env: THREE.Texture; lightScale: number; vertexScale: number;
}

/** Surface table. `tint` is linear albedo, `m` metres per texture tile, `r` the roughness range the map is remapped to. */
interface Surface { set: string; tint: [number, number, number]; m: number; r: [number, number]; metal?: number; k?: number; n?: number; side?: THREE.Side }
const S: Record<string, Surface> = {
  brick: { set: 'brick', tint: [0.74, 0.72, 0.70], m: 2.6, r: [0.7, 1], n: 1.2 },
  cladding: { set: 'paint', tint: [0.075, 0.08, 0.086], m: 2.2, r: [0.42, 0.75], metal: 0.15, k: 1.6 },
  cladding_flat: { set: 'paint', tint: [0.075, 0.08, 0.086], m: 2.2, r: [0.42, 0.75], metal: 0.15, k: 1.6 },
  roof: { set: 'paint', tint: [0.09, 0.095, 0.1], m: 2.6, r: [0.55, 0.85], k: 1.6, side: THREE.DoubleSide },
  concrete: { set: 'plaster', tint: [0.33, 0.32, 0.30], m: 1.6, r: [0.75, 1], n: 1.2 },
  steel_dark: { set: 'paint', tint: [0.05, 0.053, 0.057], m: 0.9, r: [0.34, 0.68], metal: 0.25, k: 1.8 },
  steel_galv: { set: 'brushed', tint: [0.52, 0.53, 0.54], m: 0.7, r: [0.28, 0.55], metal: 0.95, k: 1.2 },
  steel_alu: { set: 'brushed', tint: [0.68, 0.69, 0.70], m: 0.6, r: [0.22, 0.42], metal: 1, k: 1 },
  steel_slat: { set: 'brushed', tint: [0.36, 0.37, 0.38], m: 1.4, r: [0.35, 0.6], metal: 0.8, k: 1.5 },
  steel_grate: { set: 'brushed', tint: [0.2, 0.205, 0.21], m: 0.5, r: [0.4, 0.7], metal: 0.8 },
  steel_black: { set: 'paint', tint: [0.022, 0.022, 0.024], m: 0.6, r: [0.3, 0.62], metal: 0.2, k: 1.6 },
  paint_accent: { set: 'paint', tint: [0.66, 0.09, 0.028], m: 0.8, r: [0.26, 0.6], k: 2 },
  paint_white: { set: 'paint', tint: [0.66, 0.64, 0.6], m: 0.8, r: [0.3, 0.65], k: 1.8 },
  paint_grey: { set: 'paint', tint: [0.23, 0.24, 0.25], m: 0.9, r: [0.3, 0.62], k: 1.8 },
  paint_door: { set: 'paint', tint: [0.045, 0.085, 0.08], m: 0.7, r: [0.35, 0.7], k: 2 },
  rubber: { set: 'plaster', tint: [0.022, 0.022, 0.023], m: 0.5, r: [0.6, 0.9] },
  rubber_tyre: { set: 'plaster', tint: [0.028, 0.028, 0.029], m: 0.35, r: [0.65, 0.95] },
  canvas_black: { set: 'linen', tint: [0.024, 0.024, 0.026], m: 0.35, r: [0.8, 1] },
  canvas_rope: { set: 'linen', tint: [0.42, 0.36, 0.27], m: 0.12, r: [0.85, 1], n: 1.6 },
  fabric_accent: { set: 'linen', tint: [0.52, 0.075, 0.03], m: 0.35, r: [0.8, 1] },
  fabric_white: { set: 'linen', tint: [0.6, 0.57, 0.5], m: 0.35, r: [0.8, 1] },
  fabric_mat: { set: 'linen', tint: [0.045, 0.052, 0.064], m: 0.5, r: [0.5, 0.85] },
  car_cover: { set: 'linen', tint: [0.18, 0.185, 0.195], m: 0.6, r: [0.62, 0.92], side: THREE.DoubleSide },
  wood_pine: { set: 'grain', tint: [0.52, 0.36, 0.2], m: 0.7, r: [0.6, 0.9], k: 1.1 },
  wood_ply: { set: 'grain', tint: [0.47, 0.33, 0.19], m: 1.2, r: [0.6, 0.9], k: 0.8 },
  wood_plank: { set: 'grain', tint: [0.36, 0.27, 0.18], m: 0.9, r: [0.65, 0.95], k: 1.4 },
  wood_dark: { set: 'grain', tint: [0.1, 0.055, 0.03], m: 0.6, r: [0.35, 0.65] },
  ramp_deck: { set: 'grain', tint: [0.12, 0.11, 0.1], m: 0.9, r: [0.6, 0.9], k: 1.5 },
  cardboard: { set: 'card', tint: [0.44, 0.29, 0.165], m: 0.6, r: [0.75, 1] },
  cardboard_edge: { set: 'card', tint: [0.2, 0.135, 0.08], m: 0.6, r: [0.8, 1] },
  tape: { set: 'paint', tint: [0.42, 0.31, 0.17], m: 0.4, r: [0.2, 0.4] },
  plastic_black: { set: 'plaster', tint: [0.02, 0.02, 0.022], m: 0.4, r: [0.4, 0.65], n: 0.5 },
  plastic_grey: { set: 'plaster', tint: [0.17, 0.18, 0.19], m: 0.4, r: [0.4, 0.65], n: 0.5 },
  case_black: { set: 'paint', tint: [0.024, 0.024, 0.027], m: 0.35, r: [0.35, 0.6], n: 2 },
  plaster: { set: 'plaster', tint: [0.62, 0.6, 0.55], m: 1, r: [0.8, 1] },
  set_brick: { set: 'brickset', tint: [0.36, 0.30, 0.27], m: 1.05, r: [0.6, 0.95], n: 1.3 },
  set_render: { set: 'plaster', tint: [0.3, 0.265, 0.215], m: 2, r: [0.8, 1], n: 1.6, k: 1.6 },
  set_trim: { set: 'plaster', tint: [0.13, 0.13, 0.128], m: 1, r: [0.6, 0.9] },
  set_asphalt: { set: 'asphalt', tint: [0.05, 0.05, 0.053], m: 1.4, r: [0.18, 0.95], n: 1.4 },
  apron: { set: 'plaster', tint: [0.4, 0.39, 0.37], m: 3, r: [0.8, 1] },
  carpet: { set: 'linen', tint: [0.045, 0.047, 0.052], m: 0.5, r: [0.9, 1] },
  panel_int: { set: 'paint', tint: [0.17, 0.175, 0.18], m: 1.6, r: [0.5, 0.8] },
  chroma: { set: 'linen', tint: [0.05, 0.22, 0.075], m: 0.5, r: [0.85, 1] },
};
const EMISSIVE: Record<string, [number, number, number, number]> = {
  emis_hibay: [1, 0.8, 0.56, 6], emis_warm: [1, 0.74, 0.46, 8], emis_soft: [1, 0.86, 0.7, 3.4], emis_panel: [1, 0.9, 0.76, 4], emis_tally: [1, 0.09, 0.03, 5], emis_led: [0.35, 1, 0.55, 2],
  glass_win: [0.7, 0.82, 1, 0.85], glass_win_warm: [1, 0.68, 0.36, 0.9], glass_sky: [0.74, 0.85, 1, 2.6], sky_out: [1, 0.95, 0.88, 3.2],
};

/** Soft contact occlusion from the crew: xyz = centre, w = radius. Cheap, and grounds characters in baked light. */
export const OCCLUDERS = 6;
export const occluders = Array.from({ length: OCCLUDERS }, () => new THREE.Vector4(0, -50, 0, 0.0001));
const occNode: N = uniformArray(occluders, 'vec4');
const contact = Fn(() => {
  const o: N = float(1).toVar();
  for (let i = 0; i < OCCLUDERS; i++) {
    const s: N = occNode.element(i); const d: N = s.xyz.sub(positionWorld); const l: N = length(d).add(0.001);
    const f: N = max(dot(normalWorldGeometry, d.div(l)).mul(0.8).add(0.2), 0).mul(s.w.mul(s.w).div(l.mul(l).add(s.w.mul(s.w).mul(0.35)))).min(1);
    o.mulAssign(float(1).sub(f.mul(0.62)));
  }
  return o;
});

const BOX = { min: new THREE.Vector3(-26, 0, -17), max: new THREE.Vector3(26, 11, 17) }, PROBE = new THREE.Vector3(2, 2, 4);
/** Reflection direction corrected for the room's box, so highlights and window reflections sit where they belong. */
const boxReflect = Fn(() => {
  const r: N = normalize(reflectVector).toVar(); const safe: N = mix(r, vec3(1e-4), step(abs(r), vec3(1e-4)));
  const a: N = vec3(BOX.max.x, BOX.max.y, BOX.max.z).sub(positionWorld).div(safe), b: N = vec3(BOX.min.x, BOX.min.y, BOX.min.z).sub(positionWorld).div(safe);
  const m: N = max(a, b); const t: N = max(min(min(m.x, m.y), m.z), 0);
  return positionWorld.add(r.mul(t)).sub(vec3(PROBE.x, PROBE.y, PROBE.z));
});

/** Specular-only environment for baked surfaces: their diffuse light already lives in the bake. */
class BakedEnvironment extends THREE.LightingNode {
  static get type() { return 'BakedEnvironment'; }
  constructor(private env: THREE.Texture, private occ: N) { super(); }
  setup(builder: N) {
    builder.context.radiance.addAssign((pmremTexture as N)(this.env, boxReflect(), roughness).mul(this.occ));
    return undefined as N;
  }
}
/** Standard PBR material lit by the bake plus the live shadowed key lights. */
class BakedMaterial extends THREE.MeshStandardNodeMaterial {
  specEnv: N = null;
  setupEnvironment() { return this.specEnv; }
}

export class MaterialLibrary {
  private cache = new Map<string, THREE.Material>();
  constructor(private a: MaterialAssets) {}

  /** name is `<group>__<surface>`; group lm = lightmap, vc = vertex-baked, dyn = moving object. */
  get(name: string): THREE.Material {
    let m = this.cache.get(name);
    if (!m) { const [g, ...r] = name.split('__'); m = this.build(g, r.join('__')); m.name = name; this.cache.set(name, m); }
    return m;
  }

  private baked(g: string): N {
    const e: N = g === 'lm' ? (texture(this.a.lightmap, uv(1)) as N).rgb : (attribute('color', 'vec3') as N).rgb;
    return e.mul(e).mul(g === 'lm' ? this.a.lightScale : this.a.vertexScale);
  }

  private build(g: string, n: string): THREE.Material {
    if (n === 'glass_clear') return new THREE.MeshPhysicalNodeMaterial({ color: 0x8c99a0, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false });
    if (n in EMISSIVE) {
      const [r, gr, b, i] = EMISSIVE[n]; const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); let c: N = vec3(r, gr, b).mul(i);
      if (n === 'glass_win') { const v: N = (mx_noise_float as N)(positionWorld.mul(vec3(0.35, 0.8, 0.35))).mul(0.5).add(0.5); c = c.mul(mix(0.62, 1.12, v)).mul(mix(0.72, 1, smoothstep(5.4, 7.7, positionWorld.y))); }
      if (n === 'emis_tally') c = c.mul(step(0.35, fract(time.mul(0.8))).mul(0.85).add(0.15));
      m.colorNode = c; return m;
    }
    const live = g === 'dyn'; const m: N = live ? new THREE.MeshStandardNodeMaterial() : new BakedMaterial();
    if (n === 'glass_dark') { m.color.set(0x07080a); m.roughness = 0.08; }
    else if (n === 'decal') {
      const t: N = texture(this.a.decals, uv()); m.colorNode = t.rgb; m.opacityNode = t.a; m.transparent = true; m.roughness = 0.75; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2;
    } else if (n === 'screen') {
      const q: N = uv(); const t: N = texture(this.a.decals, q); m.color.set(0x050506); m.roughness = 0.22;
      const roll: N = sin(positionWorld.y.mul(190)).mul(0.04).add(0.96).mul(sin(time.mul(1.7).add(positionWorld.x.mul(3))).mul(0.03).add(0.97)); m.emissiveNode = t.rgb.mul(t.rgb.mul(0.5).add(0.6)).mul(1.5).mul(roll);
    } else if (n === 'floor') this.floor(m);
    else {
      const s = S[n]; if (!s) { console.warn('unknown surface', n); return m; }
      const t = this.a.sets[s.set]; const q: N = uv().div(s.m); const nr: N = texture(t.nr, q); const tint: N = vec3(...s.tint);
      // broad, slow variation in world space hides tiling and gives surfaces age
      const age: N = live ? float(1) : (mx_noise_float as N)(positionWorld.mul(0.55)).mul(0.14).add(1);
      const base: N = t.c ? (texture(t.c, q) as N).rgb.mul(tint) : tint.mul(max((texture(t.d!, q) as N).r.mul(2).sub(1).mul(s.k ?? 1).add(1), 0.15));
      m.colorNode = base.mul(age); m.roughnessNode = mix(s.r[0], s.r[1], nr.b); m.metalness = s.metal ?? 0; m.side = s.side ?? THREE.FrontSide;
      m.normalNode = (normalMap as N)(vec3(nr.xy, 1), vec2(s.n ?? 0.8));
    }
    if (!live && n !== 'screen') this.bake(m, g);
    else if (n !== 'decal') m.envMapIntensity = 1;
    return m;
  }

  private bake(m: N, g: string) {
    const L: N = this.baked(g).toVar(); const c: N = contact().toVar(); m.lightMapNode = L.mul(c).mul(Math.PI);
    // reflections fade where little light arrives, a cheap stand-in for specular occlusion
    const lum: N = dot(L, vec3(0.3, 0.59, 0.11)); m.specEnv = new BakedEnvironment(this.a.env, clamp(lum.mul(5).add(0.12), 0, 1).mul(c.mul(0.6).add(0.4)));
  }

  /** Polished slab: two decorrelated scales of concrete, painted markings that wear, rubber and oil. */
  private floor(m: N) {
    const { d, nr } = this.a.sets.concrete as Required<TextureSet>; const w: N = positionWorld.xz; const mask: N = texture(this.a.floorMask, vec2(w.x.add(26).div(52), float(17).sub(w.y).div(34)));
    const a: N = w.div(4.2), b: N = vec2(w.y, w.x.negate()).div(9.7).add(0.37);
    const det: N = (texture(d!, a) as N).r.mul(0.62).add((texture(d!, b) as N).r.mul(0.38)); const n1: N = texture(nr, a);
    // expansion joints every 8 x 5.66 m
    const jx: N = abs(fract(w.x.div(8).add(0.5)).sub(0.5)).mul(8), jz: N = abs(fract(w.y.div(5.667)).sub(0.5)).mul(5.667); const joint: N = smoothstep(0.004, 0.016, min(jx, jz));
    const grime: N = mask.b; const red: N = smoothstep(0.25, 0.7, mask.r), white: N = smoothstep(0.25, 0.7, mask.g);
    let c: N = vec3(0.145, 0.142, 0.138).mul(det.mul(2).sub(1).mul(1.7).add(1)); c = mix(c, vec3(0.56, 0.085, 0.03).mul(det.add(0.5)), red.mul(0.9)); c = mix(c, vec3(0.5, 0.49, 0.45).mul(det.add(0.5)), white.mul(0.88));
    m.colorNode = mix(c, vec3(0.018, 0.018, 0.019), grime.mul(0.78)).mul(joint.mul(0.75).add(0.25));
    m.roughnessNode = clamp(mix(0.24, 0.72, n1.b).add(red.add(white).mul(0.10)).sub(grime.mul(0.06)), 0.16, 0.95);
    m.normalNode = (normalMap as N)(vec3(n1.xy, 1), vec2(0.35)); m.metalness = 0;
  }
}
