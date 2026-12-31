import * as THREE from 'three/webgpu';
import {
  cameraViewMatrix,
  Fn, frontFacing, select, normalView, normalWorld, abs, attribute, clamp, dot, float, length, max, mix, normalMap, normalWorldGeometry, positionWorld, positionLocal, positionView, pmremTexture, reflectVector, roughness, smoothstep,
  texture, uniformArray, uv, vec2, vec3, min, normalize, time, uniform, sin, fract, step, mx_noise_float,
} from 'three/tsl';

/* TSL's generated typings are far stricter than the graph they describe; nodes are handled as `N` here. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

export interface TextureSet { d?: THREE.Texture; c?: THREE.Texture; nr: THREE.Texture }
export interface MaterialAssets {
  sets: Record<string, TextureSet>; decals: THREE.Texture; floorMask: THREE.Texture; lightmap: THREE.Texture;
  gear?: THREE.Texture; /** size of the print sheet when this place was baked, against its size now */ print?: number; env: THREE.Texture; lightScale: number; vertexScale: number;
  /** open air: reflections come from infinitely far away, not from the walls of a room */
  horas?: Horas; outdoor?: boolean; /** los reflejos son los de la nave, que es una caja; en otra parte se miran sin corregir */ flat?: boolean;
}

/** Un sitio con día y noche: dos horneados (cielo y farolas), dos reflejos, y la hora que los mezcla. */
export interface Horas { cielo: THREE.Texture; faroles: THREE.Texture; rotulos: THREE.Texture; noche: THREE.Texture; /** color y fuerza de cada luz ahora mismo */ sky: N; lamp: N; /** 0 de día, 1 de noche */ dark: N; /** cuántas ventanas quedan encendidas */ awake: N }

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
  set_asphalt: { set: 'asphalt', tint: [0.05, 0.05, 0.053], m: 0.8, r: [0.18, 0.95], n: 0.75 },
  apron: { set: 'plaster', tint: [0.4, 0.39, 0.37], m: 3, r: [0.8, 1] },
  carpet: { set: 'linen', tint: [0.045, 0.047, 0.052], m: 0.5, r: [0.9, 1] },
  panel_int: { set: 'paint', tint: [0.17, 0.175, 0.18], m: 1.6, r: [0.5, 0.8] },
  // gear and vehicles
  terracotta: { set: 'plaster', tint: [0.42, 0.155, 0.075], m: 0.4, r: [0.75, 0.98] },
  soil: { set: 'plaster', tint: [0.03, 0.02, 0.013], m: 0.12, r: [0.9, 1], n: 3 },
  polimero: { set: 'plaster', tint: [0.022, 0.022, 0.024], m: 0.05, r: [0.5, 0.66], n: 0.7 }, polimero_r: { set: 'plaster', tint: [0.016, 0.016, 0.018], m: 0.03, r: [0.75, 0.9], n: 1.2 }, pavonado: { set: 'brushed', tint: [0.075, 0.078, 0.085], m: 0.16, r: [0.26, 0.44], metal: 0.9 }, hueco: { set: 'plaster', tint: [0.008, 0.008, 0.008], m: 0.2, r: [0.9, 1] },
  barro: { set: 'plaster', tint: [0.2, 0.13, 0.085], m: 0.3, r: [0.8, 1], n: 1.6, k: 1.6 }, piedra_s: { set: 'plaster', tint: [0.2, 0.175, 0.14], m: 0.06, r: [0.8, 1], n: 1.5, k: 1.8 }, cascara: { set: 'grain', tint: [0.42, 0.2, 0.085], m: 0.05, r: [0.35, 0.6], n: 1.4, k: 1.8 }, tallo_s: { set: 'plaster', tint: [0.4, 0.33, 0.2], m: 0.1, r: [0.8, 1] }, tallo_v: { set: 'plaster', tint: [0.075, 0.115, 0.035], m: 0.05, r: [0.5, 0.75], n: 0.8, k: 1.5 },
  canvas_dummy: { set: 'linen', tint: [0.5, 0.39, 0.25], m: 0.22, r: [0.85, 1], n: 1.4 },
  car_trim: { set: 'plaster', tint: [0.018, 0.018, 0.02], m: 0.4, r: [0.42, 0.62], n: 0.4 },
  car_matte: { set: 'plaster', tint: [0.026, 0.027, 0.029], m: 0.8, r: [0.5, 0.62], n: 0.2 },
  car_stripe: { set: 'paint', tint: [0.6, 0.075, 0.025], m: 1, r: [0.2, 0.34], k: 0.4, n: 0.2 },
  // port
  cont_rust: { set: 'paint', tint: [0.24, 0.072, 0.034], m: 1.7, r: [0.5, 0.85], k: 2.1 },
  cont_navy: { set: 'paint', tint: [0.032, 0.056, 0.092], m: 1.7, r: [0.42, 0.75], k: 2 },
  cont_bone: { set: 'paint', tint: [0.46, 0.43, 0.37], m: 1.7, r: [0.45, 0.78], k: 1.6 },
  cont_char: { set: 'paint', tint: [0.05, 0.053, 0.057], m: 1.7, r: [0.42, 0.75], k: 2 },
  cont_red: { set: 'paint', tint: [0.42, 0.06, 0.028], m: 1.7, r: [0.4, 0.74], k: 1.8 },
  cont_grey: { set: 'paint', tint: [0.17, 0.19, 0.2], m: 1.7, r: [0.45, 0.78], k: 1.8 },
  line_white: { set: 'plaster', tint: [0.42, 0.41, 0.37], m: 0.9, r: [0.55, 0.9], k: 2.2 },
  line_accent: { set: 'plaster', tint: [0.5, 0.08, 0.028], m: 0.9, r: [0.55, 0.9], k: 2.2 },
  steel_rail: { set: 'brushed', tint: [0.3, 0.27, 0.24], m: 0.6, r: [0.25, 0.55], metal: 0.9 },
  // small props and the truck
  brass: { set: 'brushed', tint: [0.72, 0.46, 0.16], m: 0.3, r: [0.16, 0.38], metal: 1 },
  duck: { set: 'plaster', tint: [0.86, 0.5, 0.035], m: 0.3, r: [0.28, 0.42], n: 0.2 },
  glaze: { set: 'plaster', tint: [0.045, 0.16, 0.2], m: 0.4, r: [0.08, 0.2], n: 0.3 },
  paper: { set: 'plaster', tint: [0.72, 0.7, 0.64], m: 0.3, r: [0.8, 0.95], n: 0.2 },
  skin_clay: { set: 'plaster', tint: [0.6, 0.32, 0.21], m: 0.3, r: [0.45, 0.65], n: 0.3 },
  paint_navy: { set: 'paint', tint: [0.03, 0.06, 0.15], m: 0.5, r: [0.28, 0.5], k: 1.2 },
  foam: { set: 'plaster', tint: [0.16, 0.165, 0.175], m: 0.08, r: [0.9, 1], n: 2 },
  truck_paint: { set: 'paint', tint: [0.6, 0.58, 0.53], m: 1.4, r: [0.2, 0.42], k: 0.8, n: 0.3 },
  leather: { set: 'plaster', tint: [0.17, 0.075, 0.03], m: 0.12, r: [0.45, 0.7], n: 1.6 },
  bubble: { set: 'plaster', tint: [0.62, 0.67, 0.7], m: 0.05, r: [0.1, 0.25], n: 2.4 },
  jersey: { set: 'linen', tint: [0.3, 0.032, 0.012], m: 0.1, r: [0.85, 1] },
  // la trastienda y lo que crece en ella
  wood_floor: { set: 'grain', tint: [0.2, 0.115, 0.062], m: 1.1, r: [0.32, 0.62], k: 1.3 },
  wood_beam: { set: 'grain', tint: [0.115, 0.07, 0.04], m: 0.9, r: [0.6, 0.9], k: 1.5 },
  panel_wood: { set: 'paint', tint: [0.05, 0.088, 0.076], m: 0.9, r: [0.35, 0.6], k: 1.4 },
  plaster_old: { set: 'plaster', tint: [0.5, 0.45, 0.36], m: 1.7, r: [0.8, 1], n: 1.5, k: 1.3 },
  plaster_night: { set: 'plaster', tint: [0.05, 0.055, 0.12], m: 1.7, r: [0.75, 1], n: 1.3 },
  fabric_night: { set: 'linen', tint: [0.02, 0.022, 0.06], m: 0.5, r: [0.85, 1] },
  rug: { set: 'linen', tint: [0.23, 0.045, 0.034], m: 0.35, r: [0.9, 1], n: 1.8 },
  rug_edge: { set: 'linen', tint: [0.44, 0.31, 0.12], m: 0.3, r: [0.85, 1], n: 1.6 },
  // Villagrís
  cal_ocre: { set: 'plaster', tint: [0.6, 0.41, 0.19], m: 2.4, r: [0.8, 1], n: 1.5, k: 1.5 }, cal_teja: { set: 'plaster', tint: [0.5, 0.215, 0.12], m: 2.4, r: [0.8, 1], n: 1.5, k: 1.5 }, cal_blanco: { set: 'plaster', tint: [0.72, 0.69, 0.62], m: 2.2, r: [0.8, 1], n: 1.3, k: 1.2 }, cal_rosa: { set: 'plaster', tint: [0.62, 0.37, 0.29], m: 2.4, r: [0.8, 1], n: 1.5, k: 1.5 }, cal_gris: { set: 'plaster', tint: [0.4, 0.41, 0.41], m: 2.4, r: [0.8, 1], n: 1.4, k: 1.5 }, cal_verde: { set: 'plaster', tint: [0.32, 0.41, 0.31], m: 2.4, r: [0.8, 1], n: 1.5, k: 1.5 },
  zocalo: { set: 'concrete', tint: [0.27, 0.26, 0.24], m: 1.8, r: [0.7, 0.95], k: 1.6 }, piedra: { set: 'concrete', tint: [0.46, 0.41, 0.33], m: 2.2, r: [0.6, 0.9], k: 1.5 }, bordillo: { set: 'concrete', tint: [0.36, 0.35, 0.33], m: 1.2, r: [0.7, 0.95], k: 1.4 }, cemento: { set: 'concrete', tint: [0.25, 0.245, 0.235], m: 3.2, r: [0.35, 0.8], k: 1.6 },
  teja: { set: 'plaster', tint: [0.46, 0.185, 0.095], m: 0.7, r: [0.75, 1], n: 1.8, k: 2.2, side: THREE.DoubleSide }, corteza: { set: 'grain', tint: [0.3, 0.235, 0.175], m: 0.5, r: [0.85, 1], n: 2.4, k: 2 }, persiana: { set: 'paint', tint: [0.42, 0.4, 0.36], m: 0.8, r: [0.5, 0.8], k: 1.4 }, contra: { set: 'paint', tint: [0.07, 0.15, 0.12], m: 0.8, r: [0.45, 0.75], k: 1.8 },
  puerta_verde: { set: 'paint', tint: [0.032, 0.12, 0.078], m: 0.8, r: [0.3, 0.6], k: 1.6 }, puerta_azul: { set: 'paint', tint: [0.04, 0.12, 0.25], m: 0.8, r: [0.3, 0.6], k: 1.6 }, puerta_roja: { set: 'paint', tint: [0.36, 0.04, 0.025], m: 0.8, r: [0.3, 0.6], k: 1.6 }, letrero: { set: 'paint', tint: [0.03, 0.034, 0.034], m: 0.8, r: [0.35, 0.6], k: 1.2 },
  copper: { set: 'brushed', tint: [0.78, 0.36, 0.18], m: 0.4, r: [0.14, 0.34], metal: 1 },
};
const EMISSIVE: Record<string, [number, number, number, number]> = {
  emis_int: [1, 0.86, 0.66, 5], emis_farola: [1, 0.68, 0.36, 9],
  emis_hibay: [1, 0.8, 0.56, 6], emis_warm: [1, 0.74, 0.46, 8], emis_soft: [1, 0.86, 0.7, 3.4], emis_panel: [1, 0.9, 0.76, 4], emis_tally: [1, 0.09, 0.03, 5], emis_led: [0.35, 1, 0.55, 2],
  emis_head: [1, 0.93, 0.8, 5], emis_tail: [1, 0.05, 0.02, 1.6], emis_amber: [1, 0.36, 0.04, 0.7],
  bell_a: [1, 0.3, 0.025, 1.5], bell_b: [0.02, 0.85, 0.3, 1.15], bell_c: [0.3, 0.07, 1, 1.9], emis_fog: [0.5, 0.88, 1, 1.05], emis_moon: [0.84, 0.88, 1, 4.6], emis_star: [0.8, 0.86, 1, 2.2], glass_night: [0.3, 0.42, 0.85, 0.35],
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
  constructor(private env: THREE.Texture, private occ: N, private outdoor: boolean, private horas?: Horas) { super(); }
  setup(builder: N) {
    const H = this.horas, d: N = this.outdoor ? reflectVector : boxReflect(), day: N = (pmremTexture as N)(this.env, d, roughness); builder.context.radiance.addAssign((H ? mix(day.mul(dot(H.sky, vec3(0.34))), (pmremTexture as N)(H.noche, d, roughness), H.dark) : day).mul(this.occ));
    return undefined as N;
  }
}
/** Standard PBR material lit by the bake plus the live shadowed key lights. */
class BakedMaterial extends THREE.MeshStandardNodeMaterial {
  specEnv: N = null;
  setupEnvironment() { return this.specEnv; }
}

/** Paint colour of the picture car, linear. */
export const carPaint = uniform(new THREE.Color(0.62, 0.585, 0.51));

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
    const H = this.a.horas; if (H) { const q: N = g === 'lm' ? vec2((texture(H.cielo, uv(1)) as N).r, (texture(H.faroles, uv(1)) as N).r) : (attribute('color', 'vec4') as N).rg; const l: N = q.mul(q).mul(1.8); return H.sky.mul(l.x).add(H.lamp.mul(l.y)); }
    const e: N = g === 'lm' ? (texture(this.a.lightmap, uv(1)) as N).rgb : (attribute('color', 'vec3') as N).rgb;
    return e.mul(e).mul(g === 'lm' ? this.a.lightScale : this.a.vertexScale);
  }

  private build(g: string, n: string): THREE.Material {
    if (n === 'glass_clear') return new THREE.MeshPhysicalNodeMaterial({ color: 0x8c99a0, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false });
    if (n in EMISSIVE) {
      const [r, gr, b, i] = EMISSIVE[n]; const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); let c: N = vec3(r, gr, b).mul(i);
      if (n === 'glass_win') { const v: N = (mx_noise_float as N)(positionWorld.mul(vec3(0.35, 0.8, 0.35))).mul(0.5).add(0.5); c = c.mul(mix(0.62, 1.12, v)).mul(mix(0.72, 1, smoothstep(5.4, 7.7, positionWorld.y))); }
      if (n.startsWith('bell_')) c = c.mul(mix(0.5, 1.5, smoothstep(0.95, 0.25, abs((normalView as N).z)))).mul(mix(0.7, 1.2, smoothstep(-0.3, 0.6, (normalWorld as N).y))).mul(sin(time.mul(1.4).add((positionWorld as N).x.mul(5))).mul(0.1).add(0.95));
      const H = this.a.horas; if (H && /^emis_(farola|warm)$/.test(n)) c = c.mul(H.dark.mul(0.96).add(0.04)); if (H && n === 'emis_int') c = c.mul(1);
      if (n === 'emis_tally') c = c.mul(step(0.35, fract(time.mul(0.8))).mul(0.85).add(0.15));
      m.colorNode = c; return m;
    }
    if (n === 'bottle') return new THREE.MeshPhysicalNodeMaterial({ color: 0xbfd8dc, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false });
    if (n === 'crystal' || n === 'crystal_raw') { const m: N = new THREE.MeshPhysicalNodeMaterial({ roughness: n === 'crystal' ? 0.05 : 0.6, metalness: 0.1, clearcoat: n === 'crystal' ? 1 : 0, flatShading: true }); m.colorNode = n === 'crystal' ? vec3(0.16, 0.1, 0.42) : vec3(0.07, 0.06, 0.12); m.emissiveNode = vec3(0.34, 0.2, 1).mul(n === 'crystal' ? 0.85 : 0.1).mul(sin(time.mul(0.9).add((positionWorld as N).y.mul(40))).mul(0.3).add(0.8)); return m; }
    if (n === 'leaf') {
// nervio central, venas que salen en espina, piel más clara a contraluz y envés violáceo: una planta que no existe
      const m: N = new THREE.MeshPhysicalNodeMaterial({ side: THREE.DoubleSide, roughness: 0.46, sheen: 0.25, sheenRoughness: 0.5 }), q: N = uv(), x: N = abs(q.x.sub(0.5)).mul(2), rib: N = smoothstep(0.0, 0.05, x), vein: N = abs(fract(q.y.mul(8).sub(x.mul(1.9))).sub(0.5)).mul(2), v: N = smoothstep(0.86, 1, vein).mul(smoothstep(1, 0.5, x)).mul(0.6), nz: N = (mx_noise_float as N)(positionWorld.mul(9)).mul(0.5).add(0.5), cell: N = (mx_noise_float as N)(vec3(q.x.mul(46), q.y.mul(70), 1)).mul(0.16).add(1);
      const top: N = mix(vec3(0.028, 0.085, 0.03), vec3(0.07, 0.15, 0.035), nz.mul(0.6).add(q.y.mul(0.3))), c: N = mix(vec3(0.17, 0.25, 0.075), top, rib.mul(float(1).sub(v))).mul(cell).mul(mix(float(1), float(0.72), smoothstep(0.88, 1, x))); const back: N = vec3(0.12, 0.055, 0.1).mul(cell).add(v.mul(0.06)); m.colorNode = select(frontFacing, c, back); m.roughnessNode = float(0.4).add(v.mul(0.2)).add(nz.mul(0.15)); m.emissiveNode = c.mul(0.1).mul(q.y.mul(0.5).add(0.4)); m.normalNode = (normalMap as N)(vec3(float(0.5).add(cell.sub(1).mul(0.6)).add(v.mul(0.18)), float(0.5).add(cell.sub(1).mul(0.4)), 1), vec2(0.8)); return m;
    }
    const V = this.a.horas ? this.villa(n, g) : null; if (V) return V;
    if (n === 'car_paint') { const m: N = new THREE.MeshPhysicalNodeMaterial({ roughness: 0.42, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.09 }); m.colorNode = (carPaint as N).mul((mx_noise_float as N)(uv().mul(3)).mul(0.03).add(1)); return m; }
    if (n === 'car_glass') return new THREE.MeshStandardNodeMaterial({ color: 0x050607, roughness: 0.06, metalness: 0.1 });
    if (n === 'car_well') return new THREE.MeshBasicNodeMaterial({ color: 0x040404 });
    if (n === 'far') return new THREE.MeshBasicNodeMaterial({ color: 0x2a3038 });
    const live = g === 'dyn'; const m: N = live ? new THREE.MeshStandardNodeMaterial() : new BakedMaterial();
    if (n === 'glass_dark') { m.color.set(0x07080a); m.roughness = 0.08; }
    else if (n === 'decal') {
      const t: N = texture(this.a.decals, uv()); m.colorNode = t.rgb; m.opacityNode = t.a; m.transparent = true; m.roughness = 0.75; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2;
    } else if (n === 'decal2') {
      const t: N = texture(this.a.gear!, uv().mul(this.a.print ?? 1).add(vec2(0, 1 - (this.a.print ?? 1)))); m.colorNode = t.rgb; m.opacityNode = t.a; m.transparent = true; m.roughness = 0.6; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2;
    } else if (n === 'quay') this.quay(m);
    else if (n === 'screen') {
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
    if (n.startsWith('line_')) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; }
    if (!live && n !== 'screen') this.bake(m, g);
    else if (n !== 'decal') m.envMapIntensity = 1;
    return m;
  }

  /** Lo que solo hay en Villagrís: calzada, baldosas, ventanas con gente detrás, hojas y rótulos. */
  private villa(n: string, g: string): THREE.Material | null {
    const H = this.a.horas!, w: N = positionWorld.xz, noise = mx_noise_float as N; const hash = (p: N): N => fract(sin(p.mul(12.9898)).mul(43758.5453));
    if (n === 'lejos' || n === 'monte') { const m: N = new THREE.MeshBasicNodeMaterial(); const sh: N = max(dot(normalWorld as N, vec3(0.5, 0.35, 0.75)), 0).mul(0.6).add(0.45); m.colorNode = (n === 'monte' ? vec3(0.13, 0.17, 0.12) : vec3(0.27, 0.27, 0.28)).mul(H.sky.mul(1.15).add(vec3(0.018, 0.017, 0.02).mul(H.dark))).mul(sh); return m; }
    if (n === 'agua') { const m: N = new THREE.MeshStandardNodeMaterial({ roughness: 0.07 }), t: N = time.mul(0.9), o = (q: N): N => noise(vec3(q.x.mul(3.2), t, q.y.mul(3.2))).mul(0.5).add(noise(vec3(q.x.mul(8), t.mul(1.7).add(5), q.y.mul(8))).mul(0.2)); const e = 0.03, h0: N = o(w), k: N = Fn(() => (normalize(vec3(h0.sub(o(w.add(vec2(e, 0)))).div(e).mul(0.045), 1, h0.sub(o(w.add(vec2(0, e)))).div(e).mul(0.045))) as N).transformDirection(cameraViewMatrix))(); m.normalNode = k; m.colorNode = mix(vec3(0.05, 0.13, 0.14), vec3(0.11, 0.22, 0.22), h0.mul(0.8).add(0.5).clamp(0, 1)); return m; }
    if (n === 'fronda' || n === 'follaje') {
      const m: N = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.75 }); const q: N = uv(), k: N = noise(positionWorld.mul(0.9)).mul(0.25).add(1); if (n === 'fronda') { const t: N = texture(H.rotulos, q); m.colorNode = t.rgb.mul(1.7).mul(k); m.opacityNode = t.a; m.alphaTest = 0.42; } else m.colorNode = mix(vec3(0.055, 0.13, 0.028), vec3(0.1, 0.2, 0.05), smoothstep(0.02, 0.12, abs(q.x.sub(0.5)))).mul(q.y.mul(0.5).add(0.75)).mul(k);
      const p: N = positionLocal; const s: N = time.mul(1.3).add(p.x.mul(0.5)).add(p.z.mul(0.4)); m.positionNode = p.add(vec3(sin(s), sin(s.mul(1.7)).mul(0.5), sin(s.mul(1.3).add(2))).mul(0.022).mul(smoothstep(0.6, 3, p.y))); m.envMapIntensity = 0.62; return m;
    }
    if (n === 'decal3') { const m: N = new BakedMaterial(), t: N = texture(H.rotulos, uv()); m.colorNode = t.rgb; m.opacityNode = t.a; m.transparent = true; m.roughness = 0.6; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; this.bake(m, g); m.emissiveNode = t.rgb.mul(H.dark).mul(0.5); return m; }
    if (n === 'ventana' || n === 'escaparate') {
      const m: N = new BakedMaterial(), q: N = uv(), i: N = q.x.floor(), h: N = hash(i.add(0.5)), h2: N = hash(i.add(7.3)), x: N = fract(q.x); m.color.set(0x0b0e10); m.roughness = 0.07; m.metalness = 0; m.specEnv = new BakedEnvironment(this.a.env, float(1.1), true, H);
      if (n === 'escaparate') { const sh: N = step(0.5, fract(q.y.mul(3.2))).mul(0.25).add(0.75); m.emissiveNode = mix(vec3(0.2, 0.12, 0.065), vec3(0.34, 0.24, 0.15), q.y).mul(sh).mul(H.dark.mul(1.5).add(0.45)); return m; }
      const on: N = step(h, H.awake).mul(H.dark), cur: N = smoothstep(0.3, 0.24, abs(x.sub(0.5))).mul(0.55).add(0.45), warm: N = mix(vec3(1, 0.62, 0.28), vec3(0.72, 0.84, 1), step(0.86, h2)); m.emissiveNode = warm.mul(on).mul(cur).mul(q.y.mul(0.5).add(0.4)).mul(h2.mul(0.9).add(0.5)).add(vec3(0.02, 0.022, 0.024).mul(cur).mul(H.sky)); return m;
    }
    const road = n === 'calzada', slab = n === 'baldosa' || n === 'baldosa_bar', cobble = n === 'adoquin'; if (!road && !slab && !cobble) return null;
    const m: N = new BakedMaterial(), T = this.a.sets[road ? 'asphalt' : 'concrete'] as Required<TextureSet>; const a: N = w.div(road ? 2.4 : 2.1), b: N = vec2(w.y, w.x.negate()).div(6.7).add(0.21), det: N = (texture(T.d, a) as N).r.mul(0.6).add((texture(T.d, b) as N).r.mul(0.4)), nr: N = texture(T.nr, a); const mid: N = noise(vec3(w.x.mul(0.3), 3, w.y.mul(0.3))).mul(0.5).add(0.5), big: N = noise(vec3(w.x.mul(0.07), 0, w.y.mul(0.09))).mul(0.5).add(0.5);
    if (road) { // parches de asfalto más nuevo, rodadas y alguna mancha húmeda
      const patch: N = step(0.62, noise(vec3(w.x.mul(0.13).floor(), 5, w.y.mul(0.09).floor()).mul(1.7)).mul(0.5).add(0.5)), wet: N = smoothstep(0.7, 0.82, big.mul(0.8).add(mid.mul(0.25))); m.colorNode = vec3(0.088, 0.087, 0.087).mul(det.mul(2).sub(1).mul(1.5).add(1).max(0.2)).mul(mid.mul(0.35).add(0.82)).mul(patch.mul(-0.22).add(1)).mul(wet.mul(-0.4).add(1)); m.roughnessNode = mix(mix(0.72, 0.98, nr.b), float(0.2), wet.mul(0.8)); m.normalNode = (normalMap as N)(vec3(nr.xy, 1), vec2(mix(float(1), float(0.2), wet))); this.bake(m, g); return m; }
    const s = cobble ? vec2(0.24, 0.15) : n === 'baldosa_bar' ? vec2(0.3, 0.3) : vec2(0.4, 0.4); const row: N = w.y.div(s.y).floor(), u: N = vec2(w.x.div(s.x).add(cobble ? row.mul(0.5) : 0), w.y.div(s.y)), id: N = u.floor(), f: N = fract(u).sub(0.5).abs(), j: N = cobble ? smoothstep(0.5, 0.4, max(f.x, f.y)) : smoothstep(0.5, 0.482, max(f.x, f.y)), tone: N = hash(id.x.add(id.y.mul(57.3))); const far: N = smoothstep(26, 9, (positionView as N).z.negate());
    const g3: N = (fract(u.mul(3)) as N).sub(0.5).abs(); const base: N = cobble ? vec3(0.2, 0.18, 0.16) : n === 'baldosa_bar' ? mix(vec3(0.42, 0.33, 0.24), vec3(0.16, 0.06, 0.04), step(0.5, fract(id.x.add(id.y).mul(0.5)))) : vec3(0.35, 0.325, 0.29); const dado: N = slab && n === 'baldosa' ? step(0.42, max(g3.x, g3.y)).mul(-0.13).mul(far).add(1) : float(1);
    m.colorNode = base.mul(det.mul(2).sub(1).mul(1.3).add(1).max(0.3)).mul(tone.sub(0.5).mul(cobble ? 0.5 : 0.16).add(1)).mul(mid.mul(0.3).add(0.85)).mul(mix(float(1), j.mul(0.55).add(0.45), far.mul(0.75).add(0.25))).mul(dado); m.roughnessNode = mix(n === 'baldosa_bar' ? 0.22 : 0.62, n === 'baldosa_bar' ? 0.5 : 0.95, nr.b); m.normalNode = (normalMap as N)(vec3(nr.xy, 1), vec2(0.7)); this.bake(m, g); return m;
  }

  private bake(m: N, g: string) {
    const L: N = this.baked(g).toVar(); const c: N = contact().toVar(); m.lightMapNode = L.mul(c).mul(Math.PI);
    // reflections fade where little light arrives, a cheap stand-in for specular occlusion
    const lum: N = dot(L, vec3(0.3, 0.59, 0.11)); m.specEnv = new BakedEnvironment(this.a.env, clamp(lum.mul(5).add(0.12), 0, 1).mul(c.mul(0.6).add(0.4)), !!(this.a.outdoor || this.a.flat), this.a.horas);
  }

  /** Port apron: worn asphalt in broad bays, damp patches that catch the sky, tyre rubber along the lanes. */
  private quay(m: N) {
    const { d, nr } = this.a.sets.asphalt as Required<TextureSet>; const w: N = positionWorld.xz; const a: N = w.div(2.6), b: N = vec2(w.y, w.x.negate()).div(7.3).add(0.21); const det: N = (texture(d!, a) as N).r.mul(0.6).add((texture(d!, b) as N).r.mul(0.4)); const n1: N = texture(nr, a);
    const big: N = (mx_noise_float as N)(vec3(w.x.mul(0.06), 0, w.y.mul(0.09))).mul(0.5).add(0.5), mid: N = (mx_noise_float as N)(vec3(w.x.mul(0.35), 3, w.y.mul(0.35))).mul(0.5).add(0.5); const wet: N = smoothstep(0.56, 0.74, big.mul(0.75).add(mid.mul(0.3)));
    const jx: N = abs(fract(w.x.div(12).add(0.5)).sub(0.5)).mul(12), jz: N = abs(fract(w.y.div(8)).sub(0.5)).mul(8); const joint: N = smoothstep(0.012, 0.045, min(jx, jz)); const lane: N = smoothstep(2.2, 0.4, abs(abs(w.y.add(30)).sub(0.9)).mul(2)).max(smoothstep(2.2, 0.4, abs(abs(w.y.sub(25)).sub(0.85)).mul(2))).mul(mid.mul(0.6).add(0.1));
    const c: N = vec3(0.118, 0.115, 0.111).mul(det.mul(2).sub(1).mul(1.5).add(1).max(0.2)).mul(mid.mul(0.35).add(0.82)); m.colorNode = c.mul(joint.mul(0.6).add(0.4)).mul(float(1).sub(lane.mul(0.55))).mul(float(1).sub(wet.mul(0.5)));
    m.roughnessNode = mix(mix(0.72, 0.98, n1.b), float(0.14), wet.mul(0.86)); m.normalNode = (normalMap as N)(vec3(n1.xy, 1), vec2(mix(float(1), float(0.12), wet))); m.metalness = 0;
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
