import * as THREE from 'three/webgpu';
import {
  cameraPosition, cameraViewMatrix,
  Fn, frontFacing, select, normalView, normalWorld, abs, attribute, clamp, dot, float, length, max, mix, normalMap, normalWorldGeometry, positionWorld, positionLocal, positionView, pmremTexture, reflectVector, refractVector, roughness, smoothstep,
  texture, uniformArray, uv, vec2, vec3, min, normalize, time, uniform, sin, fract, step, mx_noise_float,
} from 'three/tsl';

/* TSL's generated typings are far stricter than the graph they describe; nodes are handled as `N` here. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const ruido = (p: N): N => (mx_noise_float as N)(p);

export interface TextureSet { d?: THREE.Texture; c?: THREE.Texture; nr: THREE.Texture }
export interface MaterialAssets {
  sets: Record<string, TextureSet>; decals: THREE.Texture; floorMask: THREE.Texture; lightmap: THREE.Texture;
  gear?: THREE.Texture; /** size of the print sheet when this place was baked, against its size now */ print?: number; env: THREE.Texture; lightScale: number; vertexScale: number;
  /** open air: reflections come from infinitely far away, not from the walls of a room */
  horas?: Horas; outdoor?: boolean; /** los reflejos son los de la nave, que es una caja; en otra parte se miran sin corregir */ flat?: boolean;
}

/** Un sitio con día y noche: dos horneados (cielo y farolas), dos reflejos, y la hora que los mezcla. */
export interface Horas { cielo: THREE.Texture; faroles: THREE.Texture; rotulos: THREE.Texture; noche: THREE.Texture; /** color y fuerza de cada luz ahora mismo */ sky: N; lamp: N; /** 0 de día, 1 de noche */ dark: N; /** cuántas ventanas quedan encendidas */ awake: N; /** 0 seco, 1 chorreando */ mojado: N; /** hacia dónde está el sol y de qué color llega */ sol: N; solC: N; /** los acabados lisos, por número */ paleta: string[]; /** los locales que se pisan: esquina, medidas y suelo que llevan */ salas?: { x0: number; z0: number; x1: number; z1: number; s: Suelo }[] }
/** El suelo de un local: tarima, espiga, cemento, cemento pulido o damero. */
export type Suelo = 'tarima' | 'espiga' | 'cemento' | 'pulido' | 'damero';

/** Surface table. `tint` is linear albedo, `m` metres per texture tile, `r` the roughness range the map is remapped to. */
interface Surface { set: string; tint: [number, number, number]; m: number; r: [number, number]; metal?: number; k?: number; n?: number; side?: THREE.Side }
const S: Record<string, Surface> = {
  brick: { set: 'brick', tint: [0.5, 0.78, 0.88], m: 2.6, r: [0.7, 1], n: 1.2 },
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
  mimbre: { set: 'linen', tint: [0.36, 0.235, 0.115], m: 0.08, r: [0.6, 0.9], n: 2 },
  canvas_rope: { set: 'linen', tint: [0.42, 0.36, 0.27], m: 0.12, r: [0.85, 1], n: 1.6 },
  fabric_accent: { set: 'linen', tint: [0.52, 0.075, 0.03], m: 0.35, r: [0.8, 1] },
  fabric_white: { set: 'linen', tint: [0.6, 0.57, 0.5], m: 0.35, r: [0.8, 1] },
  fabric_mat: { set: 'linen', tint: [0.045, 0.052, 0.064], m: 0.5, r: [0.5, 0.85] },
  car_cover: { set: 'linen', tint: [0.06, 0.063, 0.062], m: 0.6, r: [0.62, 0.92], side: THREE.DoubleSide },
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
  plaster: { set: 'yeso', tint: [0.62, 0.6, 0.55], m: 1, r: [0.8, 1] },
  set_brick: { set: 'brickset', tint: [0.36, 0.30, 0.27], m: 1.05, r: [0.6, 0.95], n: 1.3 },
  set_render: { set: 'yeso', tint: [0.3, 0.265, 0.215], m: 2, r: [0.8, 1], n: 1.6, k: 1.6 },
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
  esmalte: { set: 'paint', tint: [0.72, 0.69, 0.58], m: 0.05, r: [0.12, 0.3], n: 0.12 },
  glaze: { set: 'plaster', tint: [0.045, 0.16, 0.2], m: 0.4, r: [0.08, 0.2], n: 0.3 },
  paper: { set: 'plaster', tint: [0.72, 0.7, 0.64], m: 0.3, r: [0.8, 0.95], n: 0.2 },
  skin_clay: { set: 'plaster', tint: [0.6, 0.32, 0.21], m: 0.3, r: [0.45, 0.65], n: 0.3 },
  paint_navy: { set: 'paint', tint: [0.03, 0.06, 0.15], m: 0.5, r: [0.28, 0.5], k: 1.2 },
  foam: { set: 'plaster', tint: [0.16, 0.165, 0.175], m: 0.08, r: [0.9, 1], n: 2 },
  truck_paint: { set: 'paint', tint: [0.6, 0.58, 0.53], m: 1.4, r: [0.2, 0.42], k: 0.8, n: 0.3 },
  leather: { set: 'plaster', tint: [0.072, 0.036, 0.02], m: 0.12, r: [0.45, 0.7], n: 1.6 },
  bubble: { set: 'plaster', tint: [0.62, 0.67, 0.7], m: 0.05, r: [0.1, 0.25], n: 2.4 },
  tela_bayeta: { set: 'linen', tint: [0.3, 0.29, 0.26], m: 0.7, r: [0.88, 1], n: 1.6 },
  jersey: { set: 'linen', tint: [0.035, 0.037, 0.043], m: 0.1, r: [0.85, 1] },
  // interiores y maquinaria
  inox: { set: 'brushed', tint: [0.44, 0.45, 0.455], m: 0.5, r: [0.26, 0.5], metal: 0.92, k: 1.3 }, alu_estriado: { set: 'brushed', tint: [0.3, 0.305, 0.31], m: 0.3, r: [0.35, 0.6], metal: 0.85, k: 1.6 }, paint_ind: { set: 'paint', tint: [0.088, 0.1, 0.095], m: 0.7, r: [0.36, 0.68], k: 2.2 }, lama: { set: 'paint', tint: [0.2, 0.2, 0.195], m: 0.4, r: [0.4, 0.66], k: 1.4 },
  leather_black: { set: 'plaster', tint: [0.02, 0.019, 0.018], m: 0.1, r: [0.36, 0.6], n: 1.6 }, nylon: { set: 'linen', tint: [0.026, 0.027, 0.03], m: 0.12, r: [0.6, 0.85], n: 1.3 }, cincha: { set: 'linen', tint: [0.045, 0.045, 0.047], m: 0.05, r: [0.65, 0.9], n: 1.8 }, geotextil: { set: 'linen', tint: [0.042, 0.043, 0.046], m: 0.16, r: [0.88, 1], n: 2 },
  film_negro: { set: 'plaster', tint: [0.016, 0.016, 0.018], m: 0.35, r: [0.14, 0.34], n: 1.6 }, film_gris: { set: 'plaster', tint: [0.05, 0.052, 0.056], m: 0.3, r: [0.26, 0.45], n: 1.6 }, billete: { set: 'plaster', tint: [0.2, 0.23, 0.17], m: 0.06, r: [0.8, 0.95], n: 0.5 },
  // la trastienda y lo que crece en ella
  wood_floor: { set: 'grain', tint: [0.2, 0.115, 0.062], m: 1.1, r: [0.32, 0.62], k: 1.3 },
  wood_beam: { set: 'grain', tint: [0.115, 0.07, 0.04], m: 0.9, r: [0.6, 0.9], k: 1.5 },
  panel_wood: { set: 'paint', tint: [0.05, 0.088, 0.076], m: 0.9, r: [0.35, 0.6], k: 1.4 },
  plaster_old: { set: 'yeso', tint: [0.5, 0.45, 0.36], m: 1.7, r: [0.8, 1], n: 1.5, k: 1.3 },
  plaster_night: { set: 'yeso', tint: [0.085, 0.088, 0.092], m: 1.7, r: [0.75, 1], n: 1.3 },
  fabric_night: { set: 'linen', tint: [0.02, 0.022, 0.06], m: 0.5, r: [0.85, 1] },
  rug: { set: 'linen', tint: [0.052, 0.05, 0.05], m: 0.35, r: [0.9, 1], n: 1.8 },
  rug_edge: { set: 'linen', tint: [0.125, 0.118, 0.106], m: 0.3, r: [0.85, 1], n: 1.6 },
  // Villagrís
  cal_ocre: { set: 'yeso', tint: [0.43, 0.345, 0.225], m: 2.4, r: [0.8, 1], n: 1.5, k: 1.5 }, cal_teja: { set: 'yeso', tint: [0.35, 0.2, 0.145], m: 2.4, r: [0.8, 1], n: 1.5, k: 1.5 }, cal_blanco: { set: 'yeso', tint: [0.56, 0.54, 0.495], m: 2.2, r: [0.8, 1], n: 1.3, k: 1.2 }, cal_rosa: { set: 'yeso', tint: [0.44, 0.325, 0.28], m: 2.4, r: [0.8, 1], n: 1.5, k: 1.5 }, cal_gris: { set: 'yeso', tint: [0.31, 0.317, 0.32], m: 2.4, r: [0.8, 1], n: 1.4, k: 1.5 }, cal_verde: { set: 'plaster', tint: [0.245, 0.29, 0.24], m: 2.4, r: [0.8, 1], n: 1.5, k: 1.5 },
  cemento_o: { set: 'concrete', tint: [0.105, 0.102, 0.097], m: 2.8, r: [0.3, 0.72], k: 1.9 }, zocalo_o: { set: 'paint', tint: [0.058, 0.066, 0.068], m: 1.1, r: [0.32, 0.62], k: 1.7 }, enlucido: { set: 'yeso', tint: [0.31, 0.3, 0.28], m: 1.7, r: [0.8, 1], n: 1.5, k: 1.6 }, hormigon_o: { set: 'concrete', tint: [0.2, 0.198, 0.19], m: 2.6, r: [0.6, 0.95], k: 1.8 },
  floor_pulido: { set: 'concrete', tint: [0.3, 0.295, 0.285], m: 3, r: [0.12, 0.35], k: 1.2 },
  zocalo: { set: 'concrete', tint: [0.27, 0.26, 0.24], m: 1.8, r: [0.7, 0.95], k: 1.6 }, piedra: { set: 'concrete', tint: [0.46, 0.41, 0.33], m: 2.2, r: [0.6, 0.9], k: 1.5 }, bordillo: { set: 'concrete', tint: [0.36, 0.35, 0.33], m: 1.2, r: [0.7, 0.95], k: 1.4 }, cemento: { set: 'concrete', tint: [0.25, 0.245, 0.235], m: 3.2, r: [0.35, 0.8], k: 1.6 },
  teja: { set: 'plaster', tint: [0.3, 0.155, 0.1], m: 0.7, r: [0.75, 1], n: 1.8, k: 2.2, side: THREE.DoubleSide }, corteza: { set: 'grain', tint: [0.3, 0.235, 0.175], m: 0.5, r: [0.85, 1], n: 2.4, k: 2 }, persiana: { set: 'paint', tint: [0.42, 0.4, 0.36], m: 0.8, r: [0.5, 0.8], k: 1.4 }, contra: { set: 'paint', tint: [0.07, 0.15, 0.12], m: 0.8, r: [0.45, 0.75], k: 1.8 },
  puerta_verde: { set: 'paint', tint: [0.032, 0.12, 0.078], m: 0.8, r: [0.3, 0.6], k: 1.6 }, puerta_azul: { set: 'paint', tint: [0.04, 0.12, 0.25], m: 0.8, r: [0.3, 0.6], k: 1.6 }, puerta_roja: { set: 'paint', tint: [0.2, 0.028, 0.02], m: 0.8, r: [0.3, 0.6], k: 1.6 }, letrero: { set: 'paint', tint: [0.03, 0.034, 0.034], m: 0.8, r: [0.35, 0.6], k: 1.2 },
  aplacado: { set: 'concrete', tint: [0.46, 0.44, 0.4], m: 2.6, r: [0.4, 0.75], k: 0.9 }, zinc: { set: 'brushed', tint: [0.34, 0.355, 0.36], m: 0.7, r: [0.38, 0.62], metal: 0.75, k: 1.3 }, naranja: { set: 'plaster', tint: [0.8, 0.3, 0.02], m: 0.1, r: [0.4, 0.6], n: 0.6 }, semaforo_off: { set: 'plaster', tint: [0.05, 0.045, 0.04], m: 0.4, r: [0.12, 0.2], n: 0.1 }, car_pantalla: { set: 'brushed', tint: [0.02, 0.035, 0.075], m: 0.5, r: [0.08, 0.16], metal: 0.4 },
  copper: { set: 'brushed', tint: [0.78, 0.36, 0.18], m: 0.4, r: [0.14, 0.34], metal: 1 },
};
const EMISSIVE: Record<string, [number, number, number, number]> = {
  emis_cruz: [0.12, 1, 0.34, 3.2], emis_rojo: [1, 0.06, 0.03, 4], emis_verde: [0.1, 1, 0.45, 3], emis_int: [1, 0.86, 0.66, 5], emis_farola: [1, 0.68, 0.36, 9],
  emis_hibay: [1, 0.8, 0.56, 6], emis_warm: [1, 0.74, 0.46, 8], emis_soft: [1, 0.86, 0.7, 3.4], emis_panel: [1, 0.9, 0.76, 4], emis_tally: [1, 0.09, 0.03, 5], emis_led: [0.35, 1, 0.55, 2],
  emis_head: [1, 0.93, 0.8, 5], emis_tail: [1, 0.05, 0.02, 1.6], emis_amber: [1, 0.36, 0.04, 0.7],
  bell_a: [1, 0.3, 0.025, 1.5], bell_b: [0.02, 0.85, 0.3, 1.15], bell_c: [0.3, 0.07, 1, 1.9], emis_fog: [0.5, 0.88, 1, 1.05], emis_moon: [0.84, 0.88, 1, 4.6], emis_star: [0.8, 0.86, 1, 2.2], glass_night: [0.3, 0.42, 0.85, 0.35],
  glass_win: [0.7, 0.82, 1, 0.85], glass_win_warm: [1, 0.68, 0.36, 0.9], glass_sky: [0.74, 0.85, 1, 2.6], sky_out: [1, 0.95, 0.88, 3.2],
};

/** Soft contact occlusion from people: xyz = centre, w = radius. Cheap, and grounds characters in baked light. */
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

/** Paint colour of the car, linear. */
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
    const H = this.a.horas; if (H) { const q: N = g === 'lm' ? vec2((texture(H.cielo, uv(1)) as N).r, (texture(H.faroles, uv(1)) as N).r) : (attribute('color', 'vec4') as N).rg; const l: N = q.mul(q).mul(1.8), up: N = (normalWorldGeometry as N).y; /* de arriba llega el azul del cielo; de frente y de abajo, lo que rebota del suelo y de las fachadas al sol */ const cen: N = H.sky.mul(mix(vec3(1.1, 1, 0.86), vec3(0.95, 1, 1.07), up.mul(0.5).add(0.5))); return cen.mul(l.x).add(H.solC.mul(vec3(0.15, 0.13, 0.105)).mul(l.x.sqrt()).mul(up.mul(-0.5).add(0.62))).add(H.lamp.mul(l.y)); }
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
    // el vidrio casi no se ve de frente y se cierra en los cantos, que es lo que lo dibuja
    if (n === 'bottle') { const m: N = new THREE.MeshPhysicalNodeMaterial({ color: 0xdfe9ea, roughness: 0.035, metalness: 0, transparent: true, side: THREE.DoubleSide, depthWrite: false }); m.envMapIntensity = 1.5; m.opacityNode = mix(0.07, 0.72, (normalView as N).z.abs().oneMinus().pow(2.4)); return m; }
    // los cristales: facetas, con más o menos nube dentro según la calidad. Los polvos, mate y con grano.
    if (/^cristal_(noctis|ambar|glaciar)[012]$/.test(n)) {
      const q = +n.slice(-1), k = n.slice(8, -1), P: N = positionLocal, m: N = new THREE.MeshPhysicalNodeMaterial({ roughness: [0.5, 0.2, 0.06][q], metalness: 0, clearcoat: [0.1, 0.6, 1][q], clearcoatRoughness: 0.06, flatShading: true, transparent: true, side: THREE.FrontSide }), nube: N = ruido(P.mul(34)).mul(0.5).add(0.5), veta: N = smoothstep(0.42, 0.5, abs(fract(P.y.mul(26).add(nube.mul(1.6))).sub(0.5)));
      const [a, b] = ({ noctis: [[0.022, 0.012, 0.05], [0.15, 0.08, 0.27]], ambar: [[0.15, 0.045, 0.006], [0.55, 0.235, 0.035]], glaciar: [[0.2, 0.26, 0.28], [0.62, 0.7, 0.72]] } as Record<string, [number, number, number][]>)[k], turbio = [0.75, 0.35, 0.08][q], g1: N = vec3(...[0.3, 0.3, 0.28] as [number, number, number]);
      const canto: N = (normalView as N).z.abs().oneMinus().pow(1.4), dentro: N = (pmremTexture as N)(this.a.env, (refractVector as N).add(vec3(nube, veta, nube).mul(0.22 + turbio * 0.3)), float([0.55, 0.3, 0.12][q])), nucleo: N = smoothstep(-0.05, 0.06, P.y).mul(0.5).add(0.5);
      /* planos de dentro: se mueven con la mirada, como las caras de detrás vistas a través */ const Q: N = P.mul(30).add((refractVector as N).mul(0.9)), plano = (x: number, y: number, z: number): N => fract(dot(Q, vec3(x, y, z)).add(nube.mul(0.25))), caras: N = plano(0.9, 0.5, 0.3).mul(plano(-0.6, 0.35, 0.8)).add(smoothstep(0.93, 1, plano(0.3, 0.2, -0.9)).mul(0.5)), hondo: N = canto.mul(0.55).add(caras.mul(0.9));
      m.colorNode = mix(vec3(...a).mul(0.4), mix(vec3(...b), g1, 0.35).mul(0.55), nube.mul(turbio)); m.emissiveNode = mix(vec3(...a).mul(0.8), vec3(...b).mul(1.35), hondo.min(1)).mul(dentro.mul([0.5, 1.15, 1.8][q]).add([0.03, 0.06, 0.09][q])).mul(nucleo).mul(veta.mul(0.25).oneMinus()); const uq: N = uv(), lado: N = min(uq.x, uq.x.oneMinus()).sub(uq.y.mul(0.5)), arista: N = smoothstep(0.075, 0.015, lado).mul([0.25, 0.7, 1][q]); m.emissiveNode = m.emissiveNode.mul(hondo.mul(1.25).add(0.12)).add(vec3(...b).mul(arista).mul(dentro.add(0.12)).mul(1.5)); m.roughnessNode = float([0.5, 0.2, 0.06][q]).add(arista.mul(0.12)); m.opacityNode = mix([0.97, 0.86, 0.72][q] - (k === 'glaciar' ? 0.14 : 0), 1, canto.mul(0.9)); m.envMapIntensity = 1.1; return m;
    }
    // pastas resinosas: densas, con vetas de brillo graso; cuanto mejor, más lisa y más honda
    if (/^resina_/.test(n)) { const m: N = new THREE.MeshPhysicalNodeMaterial(), P: N = positionLocal, q = +n.slice(-1), k = n.slice(7, -1), [a, b] = ({ brea: [[0.016, 0.012, 0.009], [0.05, 0.036, 0.025]], laca: [[0.075, 0.012, 0.009], [0.19, 0.035, 0.022]], bronce: [[0.1, 0.055, 0.014], [0.25, 0.15, 0.045]] } as Record<string, [number, number, number][]>)[k], an: N = ruido(vec3(P.x.mul(26), P.y.mul(150), P.z.mul(26))).mul(0.5).add(0.5), gr: N = ruido(P.mul(260)).mul(0.5).add(0.5), sucio = [0.55, 0.2, 0.04][q]; m.colorNode = mix(vec3(...a), vec3(...b), an.mul(0.75).add(gr.mul(0.25))).mul(gr.mul(sucio).add(1 - sucio / 2)); m.roughnessNode = float([0.66, 0.4, 0.24][q]).add(gr.mul(0.16)); m.clearcoat = [0.05, 0.35, 0.7][q]; m.clearcoatRoughness = 0.28; m.normalNode = (normalMap as N)(vec3(gr, an, 1), vec2([0.5, 0.22, 0.1][q])); return m; }
    // polvos: grano que se cuenta de cerca, algún grumo, y el borde aclarado de lo que no brilla
    if (/^polvo_/.test(n)) {
      const m: N = new THREE.MeshStandardNodeMaterial(), P: N = positionLocal, q = /[012]$/.test(n) ? +n.slice(-1) : 1, k = n.slice(6).replace(/[012]$/, ''), b = ({ bruma: [0.6, 0.585, 0.54], oxido: [0.3, 0.095, 0.04], cobalto: [0.075, 0.14, 0.27] } as Record<string, [number, number, number]>)[k], fino = { bruma: 1500, oxido: 720, cobalto: 1050 }[k] ?? 1000;
      const gr: N = ruido(P.mul(fino)), gr2: N = ruido(P.mul(fino * 0.43).add(7)), te: N = ruido(P.mul(60)).mul(0.5).add(0.5), sucio = [0.42, 0.12, 0][q], f = [0.34, 0.22, 0.15][q] * (k === 'oxido' ? 1.5 : 1);
      m.colorNode = mix(vec3(...b), vec3(0.2, 0.19, 0.175), te.mul(sucio)).mul(gr.mul(f).add(gr2.mul(f * 0.8)).add(1)).mul(te.mul(0.1).add(0.95)).mul((normalView as N).z.abs().oneMinus().pow(2).mul(0.35).add(1)); m.emissiveNode = vec3(...b).mul(smoothstep(0.62, 0.8, gr)).mul(k === 'bruma' ? 0.05 : 0.22); m.roughnessNode = float(1); m.normalNode = (normalMap as N)(vec3(gr.mul(0.5).add(0.5), gr2.mul(0.5).add(0.5), 1), vec2(f * 0.55)); return m;
    }
    // cristalería y pantallas de las máquinas
    if (n === 'vidrio_ahumado' || n === 'vidrio_cupula' || n === 'licor') return new THREE.MeshPhysicalNodeMaterial({ color: n === 'licor' ? 0x3a1a08 : n === 'vidrio_ahumado' ? 0x15181a : 0x9fa8aa, roughness: 0.05, metalness: 0, transparent: true, opacity: n === 'licor' ? 0.92 : n === 'vidrio_ahumado' ? 0.62 : 0.16, side: n === 'vidrio_cupula' ? THREE.DoubleSide : THREE.FrontSide, depthWrite: n === 'licor' });
    if (n === 'vidrio_lente') return new THREE.MeshPhysicalNodeMaterial({ color: 0x10161c, roughness: 0.03, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.02 });
    if (/^emis_(pantalla|camara)$|^luz_mesa$/.test(n)) { const m: N = new THREE.MeshStandardNodeMaterial({ color: 0x050607, roughness: 0.2 }), P: N = positionLocal; const k: N = (uniform(1) as N).onObjectUpdate(({ object }: { object: THREE.Object3D }) => { let o: THREE.Object3D | null = object; while (o && o.userData.luce === undefined) o = o.parent; return o ? o.userData.luce : 1; });
      m.emissiveNode = (n === 'luz_mesa' ? vec3(1.9, 1.85, 1.72) : n === 'emis_pantalla' ? vec3(0.13, 0.19, 0.21) : vec3(0.15, 0.165, 0.165).mul(ruido(vec3(P.x.mul(11), P.z.mul(14), 3)).mul(0.55).add(0.75)).mul(sin(P.z.mul(900).add(time.mul(6))).mul(0.07).add(0.95))).mul(k); return m; }
    if (n === 'emis_haz' || n === 'emis_piloto') { const m: N = new THREE.MeshBasicNodeMaterial(n === 'emis_haz' ? { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } : {}); m.colorNode = n === 'emis_haz' ? vec3(1.5, 1.55, 1.6) : vec3(0.35, 1.05, 0.5); if (n === 'emis_haz') m.opacityNode = float(0.55); return m; }
    // el vivero: hojas, escamas y flores de especies que no existen. `vida` (1 sana, 0 mustia) y `flor` (0..1) las trae cada planta en su userData.
    if (/^(hoja|flor|pelo|barba|tallo)_[redp][012]?$/.test(n)) {
      const de = (k: string, d: number): N => (uniform(d) as N).onObjectUpdate(({ object }: { object: THREE.Object3D }) => { let o: THREE.Object3D | null = object; while (o && o.userData[k] === undefined) o = o.parent; return o ? o.userData[k] : d; }), vida: N = de('vida', 1), fase: N = de('fase', 0);
      const q: N = uv(), t: N = q.y, x: N = abs(q.x.sub(0.5)).mul(2), P: N = positionLocal, tipo = n.split('_')[0], sp = n.split('_')[1][0], ca = +(n.match(/[012]$/)?.[0] ?? 1), hojas = tipo === 'hoja', m: N = new THREE.MeshPhysicalNodeMaterial({ side: hojas || tipo === 'barba' || tipo === 'pelo' || sp === 'r' ? THREE.DoubleSide : THREE.FrontSide }); const man: N = ruido(P.mul(23)).mul(0.5).add(0.5), fino: N = ruido(P.mul(vec3(140, 140, 60))).mul(0.5).add(0.5); let c: N, r: N = float(0.5), e: N = vec3(0);
      if (hojas) { const nv = sp === 'r' ? 7 : sp === 'e' ? 0 : 1, rib: N = smoothstep(0.11, 0.0, x).mul(0.8), ven: N = nv > 1 ? smoothstep(0.8, 1, abs(fract(t.mul(nv).sub(x.mul(0.9))).sub(0.5)).mul(2)).mul(smoothstep(1, 0.4, x)).mul(0.55) : float(0); const A = ({ r: [[0.035, 0.062, 0.018], [0.075, 0.1, 0.028], [0.14, 0.075, 0.03]], e: [[0.075, 0.115, 0.075], [0.155, 0.205, 0.14], [0.24, 0.26, 0.19]], d: [[0.018, 0.042, 0.028], [0.04, 0.075, 0.045], [0.075, 0.045, 0.065]] } as Record<string, number[][]>)[sp].map((v) => vec3(...(v as [number, number, number]))); c = mix(mix(A[0], A[1], man.mul(0.7).add(t.mul(0.3))), A[1].mul(1.7), rib.max(ven)); c = mix(c, A[2], smoothstep(0.62, 1, x).mul(0.75).max(smoothstep(0.8, 1, t).mul(0.6))); c = select(frontFacing, c, mix(c.mul(0.8), A[2].mul(0.6), 0.45)); r = float(sp === 'e' ? 0.62 : 0.4).add(fino.mul(0.16)); m.normalNode = (normalMap as N)(vec3(float(0.5).add(ven.add(rib).mul(q.x.sub(0.5).sign()).mul(0.22)).add(fino.sub(0.5).mul(0.12)), float(0.5).add(man.sub(0.5).mul(0.2)), 1), vec2(0.9)); if (sp === 'e') { m.sheen = 0.2; m.sheenRoughness = 0.5; m.sheenColor = new THREE.Color(0.75, 0.8, 0.7); }  const contra: N = max((normalView as N).z.negate(), 0).mul(0.04); e = c.mul(contra.add(0.05)); }
      else if (tipo === 'tallo') { c = sp === 'p' ? mix(vec3(0.075, 0.05, 0.025), vec3(0.16, 0.12, 0.04), man) : sp === 'e' ? mix(vec3(0.15, 0.2, 0.18), vec3(0.3, 0.34, 0.34), man) : mix(vec3(0.03, 0.02, 0.04), vec3(0.08, 0.06, 0.09), man); r = float(0.62); }
      // tonos de planta de verdad, sin luz propia; la calidad (0 corriente, 1 selecta, 2 reserva) decide lo viva que está
      else if (tipo === 'flor' && sp === 'r') { c = mix(vec3(0.03, 0.026, 0.012), mix(vec3(0.04, 0.05, 0.014), [vec3(0.1, 0.07, 0.03), vec3(0.15, 0.062, 0.02), vec3(0.2, 0.05, 0.014)][ca], smoothstep(0.35, 0.95, t)), smoothstep(0.02, 0.6, t)).mul(man.mul(0.5).add(0.7)); /* rescoldo: el filo de cada escama, cobre vivo */ const filo: N = smoothstep(0.66, 1, t).max(smoothstep(0.82, 1, x).mul(smoothstep(0.3, 0.7, t)).mul(0.6)).mul([0.25, 0.6, 1][ca]); c = mix(c, vec3(0.46, 0.17, 0.045), filo); e = vec3(0.5, 0.13, 0.02).mul(filo).mul(0.07); r = float(0.55).sub(filo.mul(0.15)).add(fino.mul(0.2));  }
      else if (sp === 'r') { c = [vec3(0.2, 0.13, 0.06), vec3(0.34, 0.17, 0.055), vec3(0.44, 0.19, 0.05)][ca]; }
      else if (sp === 'e') { c = mix(vec3(0.075, 0.105, 0.055), [vec3(0.15, 0.15, 0.085), vec3(0.2, 0.235, 0.15), vec3(0.3, 0.35, 0.25)][ca], smoothstep(0.05, 0.9, t)).mul(man.mul(0.35).add(0.8)); /* escarcha: puntas casi blancas y motas que se encienden */ const mota: N = smoothstep(0.25, 0.7, ruido(P.mul(520))); c = mix(c, vec3(0.62, 0.7, 0.68), smoothstep(0.35, 1, t).mul([0.25, 0.5, 0.75][ca]).max(mota.mul([0.2, 0.45, 0.7][ca]))); e = vec3(0.6, 0.72, 0.72).mul(mota).mul([0.01, 0.04, 0.08][ca]); r = float([0.7, 0.48, 0.32][ca]).add(fino.mul(0.24)); m.sheen = 0.12; m.sheenColor = new THREE.Color(0.8, 0.85, 0.75); }
      else if (tipo === 'flor') { c = mix(vec3(0.045, 0.05, 0.03), [vec3(0.12, 0.085, 0.085), vec3(0.13, 0.06, 0.12), vec3(0.15, 0.05, 0.16)][ca], man.mul(0.6).add(0.35)); r = float([0.62, 0.46, 0.34][ca]).add(fino.mul(0.18)); m.sheen = 0.08; m.sheenColor = new THREE.Color(0.55, 0.4, 0.6); }
      else { c = mix(vec3(0.07, 0.045, 0.07), vec3(0.3, 0.23, 0.3), t); r = float(0.6); }
      // mustia: se seca del borde al nervio, pierde color y se vence
      const seca: N = smoothstep(0.15, 0.85, vida.oneMinus().mul(1.5).sub(0.25).add(hojas ? x.mul(0.25).add(man.mul(0.3)).sub(0.2) : man.mul(0.2).sub(0.1))), paja: N = mix(vec3(0.24, 0.16, 0.06), vec3(0.42, 0.31, 0.13), man); m.colorNode = mix(c, paja, seca); m.roughnessNode = mix(r, float(0.88), seca); m.emissiveNode = e.mul(seca.oneMinus());
      const h: N = max(P.y, 0), d: N = max((vec2(P.x, P.z) as N).length(), 0.0001), cae: N = vida.oneMinus().mul(0.55), v1: N = sin(time.mul(1.15).add(fase).add(P.x.mul(5))).mul(0.012), v2: N = sin(time.mul(1.7).add(fase.mul(2)).add(P.z.mul(7))).mul(0.009), hoj: N = hojas ? sin(time.mul(2.3).add(fase).add(P.x.mul(31)).add(P.z.mul(27))).mul(0.0035).mul(t) : float(0); m.positionNode = P.add(vec3(v1.mul(h).mul(h.add(0.35)).mul(2.2).add(P.x.div(d).mul(cae).mul(h).mul(0.12)), hoj.sub(cae.mul(d.mul(0.9).add(h.mul(0.22)))).mul(smoothstep(0, 0.05, h)), v2.mul(h).mul(h.add(0.35)).mul(2.2).add(P.z.div(d).mul(cae).mul(h).mul(0.12)))); return m;
    }
    if (n === 'luz_calida' || n === 'tela_lampara') { const k: N = (uniform(1) as N).onObjectUpdate(({ object }: { object: THREE.Object3D }) => { let o: THREE.Object3D | null = object; while (o && o.userData.luce === undefined) o = o.parent; return o ? o.userData.luce : 1; }), m: N = new THREE.MeshStandardNodeMaterial({ roughness: 0.9, side: THREE.DoubleSide }); m.colorNode = n === 'luz_calida' ? vec3(0.8, 0.72, 0.55) : vec3(0.5, 0.44, 0.34).mul((ruido(positionLocal.mul(vec3(160, 30, 160))) as N).mul(0.12).add(0.94)); m.emissiveNode = (n === 'luz_calida' ? vec3(3.2, 1.9, 0.85) : vec3(0.62, 0.36, 0.16)).mul(k); return m; }
    if (n === 'luna_cristal') { const m: N = new THREE.MeshBasicNodeMaterial(), P: N = positionLocal, x: N = abs(fract(P.x.mul(38)).sub(0.5)); m.colorNode = vec3(1.55, 1.5, 1.34).mul(smoothstep(0.42, 0.18, x).mul(0.75).add(0.55)).mul(1.5); return m; }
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
      const t = this.a.sets[s.set]; const q: N = uv().div(s.m), nr0: N = texture(t.nr, q);
      // de cerca, la misma textura repetida mucho más fina: el poro, el hilo y la veta que a esta distancia se tienen que ver. De lejos se apaga para que no titile.
      const cerca: N = smoothstep(7, 1.2, (positionView as N).z.negate()), fino: N = texture(/^(concrete|yeso)$/.test(s.set) ? this.a.sets.plaster.nr : t.nr, vec2(q.x.mul(5.3).add(q.y.mul(0.7)), q.y.mul(5.3).sub(q.x.mul(0.7)))), nr: N = vec3(nr0.xy.add((fino.xy as N).sub(0.5).mul(cerca.mul(0.85))), clamp(nr0.z.add(fino.z.sub(0.5).mul(cerca.mul(0.5))), 0, 1)), poro: N = fino.z.sub(0.5).mul(cerca).mul(s.metal ? 0.12 : 0.34).add(1);
      const tint: N = vec3(...s.tint);
      // broad, slow variation in world space hides tiling and gives surfaces age
      const age: N = live ? float(1) : (mx_noise_float as N)(positionWorld.mul(0.55)).mul(0.14).add(1);
      const base: N = t.c ? (texture(t.c, q) as N).rgb.mul(tint) : tint.mul(max((texture(t.d!, q) as N).r.mul(2).sub(1).mul(s.k ?? 1).add(1), 0.15));
      // fachadas: salpicaduras al pie, chorretones bajo los aleros y zonas más lavadas por la lluvia
      let uso: N = age; if (!live && this.a.horas && /^(plaster|brick|concrete|set_|apron|cladding)/.test(n)) { const P: N = positionWorld, l: N = P.x.add(P.z), ruido = mx_noise_float as N, pie: N = smoothstep(1.15, 0.05, P.y.sub(0.15).add(ruido(vec3(l.mul(1.6), 2, 0)).mul(0.35))), cho: N = smoothstep(0.12, 0.62, ruido(vec3(l.mul(2.7), P.y.mul(0.16), 9))).mul(smoothstep(0.4, 3, P.y)), zona: N = ruido(vec3(l.mul(0.22), P.y.mul(0.3), 4)), lado: N = abs((normalWorldGeometry as N).y).oneMinus(); uso = age.mul(pie.mul(-0.3).add(1)).mul(cho.mul(-0.17).mul(lado).add(1)).mul(zona.mul(0.13).add(1)); }
      m.colorNode = base.mul(uso).mul(poro); m.roughnessNode = mix(s.r[0], s.r[1], nr.b); m.metalness = s.metal ?? 0; m.side = s.side ?? THREE.FrontSide;
      m.normalNode = (normalMap as N)(vec3(nr.xy, 1), vec2(s.n ?? 0.8));
    }
    if (n.startsWith('line_')) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; }
    if (!live && n !== 'screen') this.bake(m, g);
    else if (n !== 'decal') m.envMapIntensity = 1;
    return m;
  }

  /** La losa de la manzana pasa por debajo de los locales: dentro de cada uno se ve el suelo que le toca. */
  private suelos(m: N, L: NonNullable<Horas['salas']>, w: N, det: N, nr: N, mid: N, far: N, hash: (p: N) => N): N {
    const en = (s: Suelo): N => L.filter((q) => q.s === s).reduce((a: N, q) => a.add(step(q.x0, w.x).mul(step(w.x, q.x1)).mul(step(q.z0, w.y)).mul(step(w.y, q.z1))), float(0)), noise = mx_noise_float as N; const grano: N = det.mul(2).sub(1).mul(0.9).add(1).max(0.4);
    const tabla = (u: N, v: N, an: number, la: number): { c: N; j: N; t: N } => { const fila: N = v.div(an).floor(), x: N = u.div(la).add(hash(fila.add(3.1))), id: N = x.floor().add(fila.mul(17.7)), t: N = hash(id.add(0.37)), jv: N = smoothstep(0, 0.02, abs(fract(v.div(an)).sub(0.5)).oneMinus().sub(0.5)), ju: N = smoothstep(0, 0.0025 / la * 2.2, abs(fract(x).sub(0.5)).oneMinus().sub(0.5)), veta: N = noise(vec3(u.mul(2.2), v.mul(64), t.mul(40))).mul(0.17).add(noise(vec3(u.mul(0.7), v.mul(15), t.mul(70))).mul(0.15)).add(1); return { c: veta, j: jv.mul(ju), t }; };
    const A = tabla(w.x, w.y, 0.125, 1.7), viejo: N = mix(vec3(0.155, 0.085, 0.045), vec3(0.235, 0.14, 0.078), A.t).mul(A.c).mul(A.j.mul(0.6).add(0.4)).mul(mid.mul(0.35).add(0.8));
    // espiga: tramos de 0,5 m con las tablas a 45 grados, alternando el sentido
    const col: N = w.x.div(0.5).floor(), par: N = step(0.5, fract(col.mul(0.5))).mul(2).sub(1), p: N = w.y.add(w.x.sub(col.mul(0.5)).mul(par)).mul(0.7071), q: N = w.x.sub(col.mul(0.5)), fi: N = p.div(0.09).floor(), te: N = hash(fi.add(col.mul(31.7)).add(0.2)), je: N = smoothstep(0, 0.03, abs(fract(p.div(0.09)).sub(0.5)).oneMinus().sub(0.5)).mul(smoothstep(0, 0.004, min(q, float(0.5).sub(q)))), ve: N = noise(vec3(w.y.sub(w.x.mul(par)).mul(2.6), p.mul(70), te.mul(30))).mul(0.15).add(1); const espiga: N = mix(vec3(0.27, 0.185, 0.115), vec3(0.37, 0.265, 0.17), te).mul(ve).mul(je.mul(0.5).add(0.5));
    const nube: N = noise(vec3(w.x.mul(0.55), 1, w.y.mul(0.55))).mul(0.5).add(noise(vec3(w.x.mul(2.3), 4, w.y.mul(2.3))).mul(0.25)).add(0.5), corte: N = smoothstep(0.003, 0.009, min(abs(fract(w.x.div(3.1)).sub(0.5)), abs(fract(w.y.div(3.1)).sub(0.5))).mul(3.1)), aceite: N = smoothstep(0.35, 0.75, noise(vec3(w.x.mul(0.8).add(9), 7, w.y.mul(0.8)))); const cem: N = mix(vec3(0.15, 0.147, 0.14), vec3(0.24, 0.235, 0.22), nube).mul(grano).mul(corte.mul(0.5).add(0.5)).mul(aceite.mul(-0.35).add(1)); const pul: N = mix(vec3(0.088, 0.087, 0.084), vec3(0.15, 0.147, 0.14), nube).mul(det.mul(0.5).add(0.75));
    const d: N = w.div(0.3), id: N = d.floor(), fd: N = fract(d).sub(0.5).abs(), jd: N = smoothstep(0.5, 0.485, max(fd.x, fd.y)), dam: N = mix(vec3(0.36, 0.3, 0.225), vec3(0.055, 0.045, 0.04), step(0.5, fract(id.x.add(id.y).mul(0.5)))).mul(hash(id.x.add(id.y.mul(57.3))).mul(0.2).add(0.88)).mul(det.mul(0.6).add(0.7)).mul(mix(float(1), jd.mul(0.5).add(0.5), far));
    const ta: N = en('tarima'), es: N = en('espiga'), ce: N = en('cemento'), pu: N = en('pulido'), da: N = en('damero'), to: N = ta.add(es).add(ce).add(pu).add(da).clamp(0, 1); m.colorNode = m.colorNode.mul(to.oneMinus()).add(viejo.mul(ta)).add(espiga.mul(es)).add(cem.mul(ce)).add(pul.mul(pu)).add(dam.mul(da));
    m.roughnessNode = m.roughnessNode.mul(to.oneMinus()).add(mix(0.42, 0.66, nr.b).add(A.t.mul(0.06)).mul(ta)).add(mix(0.3, 0.5, nr.b).add(te.mul(0.08)).mul(es)).add(mix(0.6, 0.9, nr.b).sub(aceite.mul(0.25)).mul(ce)).add(mix(0.16, 0.34, nr.b).mul(pu)).add(mix(0.2, 0.45, nr.b).mul(da)); return to;
  }

  /** Lo que solo hay en Villagrís: calzada, baldosas, ventanas con gente detrás, hojas y rótulos. */
  private villa(n: string, g: string): THREE.Material | null {
    if (n === 'pal') return this.paleta(g);
    const H = this.a.horas!, w: N = positionWorld.xz, noise = mx_noise_float as N; const hash = (p: N): N => fract(sin(p.mul(12.9898)).mul(43758.5453));
    if (/^lejos/.test(n) || n === 'monte') { const m: N = new THREE.MeshBasicNodeMaterial(); const sh: N = max(dot(normalWorld as N, vec3(0.5, 0.35, 0.75)), 0).mul(0.6).add(0.45); m.colorNode = (n === 'monte' ? mix(vec3(0.1, 0.14, 0.055), vec3(0.2, 0.2, 0.11), noise(positionWorld.mul(0.03)).mul(0.5).add(0.5)).mul(noise(positionWorld.mul(0.2)).mul(0.25).add(0.95)) : n === 'lejos_b' ? vec3(0.5, 0.48, 0.44) : n === 'lejos_c' ? vec3(0.4, 0.27, 0.2) : vec3(0.36, 0.35, 0.33)).mul(H.sky.mul(1.15).add(vec3(0.018, 0.017, 0.02).mul(H.dark))).mul(sh); return m; }
    if (n === 'agua') { const m: N = new THREE.MeshStandardNodeMaterial({ roughness: 0.07 }), t: N = time.mul(0.9), o = (q: N): N => noise(vec3(q.x.mul(3.2), t, q.y.mul(3.2))).mul(0.5).add(noise(vec3(q.x.mul(8), t.mul(1.7).add(5), q.y.mul(8))).mul(0.2)); const e = 0.03, h0: N = o(w), k: N = Fn(() => (normalize(vec3(h0.sub(o(w.add(vec2(e, 0)))).div(e).mul(0.045), 1, h0.sub(o(w.add(vec2(0, e)))).div(e).mul(0.045))) as N).transformDirection(cameraViewMatrix))(); m.normalNode = k; m.colorNode = mix(vec3(0.03, 0.07, 0.075), vec3(0.075, 0.13, 0.125), h0.mul(0.8).add(0.5).clamp(0, 1)); return m; }
    if (n === 'fronda' || n === 'follaje') {
      const m: N = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.75 }); const q: N = uv(), k: N = noise(positionWorld.mul(0.9)).mul(0.25).add(1); if (n === 'fronda') { /* sin el sesgo, de lejos los huecos se cierran y cada rama parece una sola hoja */ const t: N = (texture(H.rotulos, q) as N).bias(-1); m.colorNode = t.rgb.mul(vec3(1.32, 1.2, 1.12)).mul(k); m.emissiveNode = t.rgb.mul(vec3(0.9, 0.9, 0.6)).mul(H.sky).mul(0.24); m.opacityNode = t.a; m.alphaTest = 0.42; /* a contraluz la hoja deja pasar el sol */ const con: N = max(dot(normalize(positionWorld.sub(cameraPosition)), H.sol), 0).pow(4); m.emissiveNode = m.emissiveNode.add(t.rgb.mul(vec3(1.5, 1.7, 0.5)).mul(H.solC).mul(con.mul(0.2).add(0.01))); } else m.colorNode = mix(vec3(0.055, 0.13, 0.028), vec3(0.1, 0.2, 0.05), smoothstep(0.02, 0.12, abs(q.x.sub(0.5)))).mul(q.y.mul(0.5).add(0.75)).mul(k);
      const p: N = positionLocal; const s: N = time.mul(1.3).add(p.x.mul(0.5)).add(p.z.mul(0.4)); const racha: N = noise(vec3(p.x.mul(0.05).add(time.mul(0.22)), 0, p.z.mul(0.05))).mul(0.5).add(0.75); m.positionNode = p.add(vec3(sin(s), sin(s.mul(1.7)).mul(0.5), sin(s.mul(1.3).add(2))).mul(0.03).mul(racha).mul(smoothstep(0.6, 3, p.y))).add(vec3(sin(time.mul(0.7).add(p.x.mul(0.08))), 0, 0).mul(0.035).mul(racha).mul(smoothstep(2, 6, p.y))); m.envMapIntensity = 0.62; return m;
    }
    if (n === 'pintura') { const m: N = new BakedMaterial(), t: N = texture(H.rotulos, uv()); const gasto: N = smoothstep(-0.55, 0.1, noise(vec3(w.x.mul(2.2), 0, w.y.mul(2.2)))); m.colorNode = t.rgb.mul(0.85); m.opacityNode = t.a.mul(gasto.mul(0.5).add(0.5)); m.transparent = true; m.roughnessNode = mix(float(0.75), float(0.25), H.mojado); m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -3; m.polygonOffsetUnits = -3; this.bake(m, g); return m; }
    if (n === 'rotulo_luz') { const m: N = new THREE.MeshStandardNodeMaterial({ roughness: 0.35 }), t: N = texture(H.rotulos, uv()); m.colorNode = t.rgb.mul(0.7); m.emissiveNode = t.rgb.mul(H.dark.mul(1.5).add(0.12)); m.alphaTest = 0.4; m.opacityNode = t.a; m.polygonOffset = true; m.polygonOffsetFactor = -2; return m; }
    if (n === 'cesped' || n === 'albero' || n === 'seto') {
      const m: N = new BakedMaterial(), T = this.a.sets.concrete as Required<TextureSet>, det: N = (texture(T.d, w.div(1.7)) as N).r, big: N = noise(vec3(w.x.mul(0.16), 0, w.y.mul(0.16))).mul(0.5).add(0.5), hoja: N = noise(vec3(w.x.mul(24), (positionWorld as N).y.mul(18), w.y.mul(9))).mul(0.5).add(0.5), corte: N = step(0.5, fract(w.x.add(w.y.mul(0.35)).div(2.6))).mul(0.12).add(0.94);
      m.colorNode = n === 'albero' ? mix(vec3(0.4, 0.29, 0.165), vec3(0.5, 0.385, 0.24), big).mul(det.mul(1.1).add(0.45)) : mix(vec3(0.065, 0.12, 0.028), vec3(0.17, 0.21, 0.07), big.mul(0.65).add(hoja.mul(0.35))).mul(hoja.mul(0.7).add(0.62)).mul(n === 'cesped' ? corte : 0.7); m.roughness = 0.95; m.normalNode = (normalMap as N)(vec3((texture(T.nr, w.div(n === 'albero' ? 0.9 : 0.35)) as N).xy, 1), vec2(1.3)); this.bake(m, g); return m; }
    if (n === 'decal3') { const m: N = new BakedMaterial(), t: N = texture(H.rotulos, uv()); m.colorNode = t.rgb; m.opacityNode = t.a; m.transparent = true; m.roughness = 0.6; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; this.bake(m, g); m.emissiveNode = t.rgb.mul(H.dark).mul(0.5); return m; }
    if (n === 'ventana' || n === 'escaparate') {
      const m: N = new BakedMaterial(), q: N = uv(), i: N = q.x.floor(), h: N = hash(i.add(0.5)), h2: N = hash(i.add(7.3)), x: N = fract(q.x); m.color.set(0x0b0e10); m.roughness = 0.07; m.metalness = 0; m.specEnv = new BakedEnvironment(this.a.env, float(1.1), true, H);
      if (n === 'escaparate') { const sh: N = step(0.5, fract(q.y.mul(3.2))).mul(0.25).add(0.75); m.emissiveNode = mix(vec3(0.2, 0.12, 0.065), vec3(0.34, 0.24, 0.15), q.y).mul(sh).mul(H.dark.mul(1.5).add(0.45)); return m; }
      // hay cuarto detrás: el rayo de la vista entra por el hueco y da en la pared del fondo, en un tabique, en el techo o en el suelo
      const Nw: N = normalWorldGeometry, d: N = positionWorld.sub(cameraPosition), U: N = vec3(Nw.z, 0, Nw.x.negate()), front: N = max(dot(d, Nw).negate(), 0.02), sx: N = dot(d, U).div(front).mul(1.9), sy: N = d.y.div(front).mul(1.45), x0: N = x, y0: N = q.y;
      const lim = (v: N, s: N, lo: number, hi: number): N => select(s.greaterThan(0), float(hi), float(lo)).sub(v).div(select(abs(s).lessThan(1e-3), float(1e-3), s)).max(0); const tx: N = lim(x0, sx, -0.75, 1.75), ty: N = lim(y0, sy, -0.55, 1.22), tt: N = min(min(tx, ty), 1), X: N = x0.add(sx.mul(tt)), Y: N = y0.add(sy.mul(tt)), fondo: N = step(0.999, tt), techo: N = step(1.215, Y), piso: N = step(Y, -0.545);
      const pared: N = mix(mix(vec3(0.62, 0.52, 0.4), vec3(0.42, 0.5, 0.48), step(0.4, h2)), vec3(0.6, 0.36, 0.28), step(0.75, h2)), caja = (a: N, b: N, c: N, e: N): N => step(a, X).mul(step(X, b)).mul(step(c, Y)).mul(step(Y, e)).mul(fondo); const f0: N = h2.mul(0.8).sub(0.4); let c: N = pared.mul(fondo.mul(0.25).add(0.75)); c = mix(c, vec3(0.7, 0.67, 0.6), techo); c = mix(c, vec3(0.16, 0.09, 0.05), piso); c = mix(c, vec3(0.13, 0.075, 0.045).mul(h.mul(1.2).add(0.6)), caja(f0, f0.add(0.85), float(-0.6), h.mul(0.5))); c = mix(c, mix(vec3(0.08, 0.13, 0.2), vec3(0.5, 0.32, 0.12), h), caja(f0.add(0.15), f0.add(0.55), float(0.66), float(0.98)));
      const luz: N = smoothstep(1.3, 0.1, vec2(X.sub(0.5).mul(0.8), Y.sub(1.2)).length()).mul(0.8).add(0.3), on: N = step(h, H.awake).mul(H.dark), cort: N = step(0.42, h2).mul(max(smoothstep(0.2, 0.17, x), smoothstep(0.8, 0.83, x))), visillo: N = cort.mul(sin(x.mul(95)).mul(0.14).add(0.86)), warm: N = mix(vec3(1, 0.66, 0.34), vec3(0.74, 0.86, 1), step(0.88, h2)); const tela: N = vec3(0.66, 0.6, 0.5);
      m.emissiveNode = mix(c.mul(luz), tela.mul(0.6), visillo).mul(warm).mul(on).mul(h2.mul(0.8).add(0.9)).mul(1.35).add(mix(c.mul(float(0.16).sub(tt.mul(0.09))), tela.mul(0.3), visillo).mul(H.sky)); return m;
    }
    /** normal de un suelo en el mundo: lo que se inclina cada pieza más el grano */ const suelo = (t: N, nr: N, k: N): N => { const N0: N = normalWorldGeometry, up: N = smoothstep(0.6, 0.9, N0.y), q: N = t.add(nr.xy.mul(2).sub(1).mul(k)); return (normalize(N0.add(vec3(q.x, 0, q.y).mul(up))) as N).transformDirection(cameraViewMatrix); };
    const road = n === 'calzada', slab = n === 'baldosa' || n === 'baldosa_bar', cobble = n === 'adoquin'; if (!road && !slab && !cobble) return null;
    const m: N = new BakedMaterial(), T = this.a.sets[road ? 'asphalt' : 'concrete'] as Required<TextureSet>; const a: N = w.div(road ? 2.4 : 2.1), b: N = vec2(w.y, w.x.negate()).div(6.7).add(0.21), det: N = (texture(T.d, a) as N).r.mul(0.6).add((texture(T.d, b) as N).r.mul(0.4)), nr: N = texture(T.nr, a); const mid: N = noise(vec3(w.x.mul(0.3), 3, w.y.mul(0.3))).mul(0.5).add(0.5), big: N = noise(vec3(w.x.mul(0.07), 0, w.y.mul(0.09))).mul(0.5).add(0.5);
    if (road) { // parches de asfalto más nuevo, rodadas y alguna mancha húmeda
      const patch: N = step(0.62, noise(vec3(w.x.mul(0.13).floor(), 5, w.y.mul(0.09).floor()).mul(1.7)).mul(0.5).add(0.5)), charco: N = smoothstep(0.6, 0.74, big.mul(0.6).add(mid.mul(0.45))), wet: N = max(H.mojado.mul(charco.mul(0.45).add(0.55)), 0), rueda = (v: N, L: number[]): N => L.reduce((a: N, q) => max(a, smoothstep(0.62, 0.1, abs(abs(abs(v.sub(q)).sub(2)).sub(0.78)))), float(0)), roda: N = max(rueda(w.x, [-152, -96, -40, 30, 92]), rueda(w.y, [-64, -10, 50])).mul(mid.mul(0.5).add(0.25)), junta: N = smoothstep(0.012, 0.03, abs(fract(w.x.add(w.y).div(23)).sub(0.5)).mul(23)); m.colorNode = vec3(0.105, 0.103, 0.101).mul(roda.mul(-0.32).add(1)).mul(junta.mul(0.4).add(0.6)).mul(det.mul(2).sub(1).mul(1.5).add(1).max(0.2)).mul(mid.mul(0.35).add(0.82)).mul(patch.mul(-0.22).add(1)).mul(wet.mul(-0.4).add(1)); m.roughnessNode = mix(mix(0.72, 0.98, nr.b).sub(roda.mul(0.14)), mix(float(0.3), float(0.06), charco), wet); // grietas: la cresta de un ruido torcido, sólo donde el firme es viejo; alguna va sellada con betún
      const tuerce: N = vec2(noise(vec3(w.x.mul(0.9), 11, w.y.mul(0.9))), noise(vec3(w.x.mul(0.9), 23, w.y.mul(0.9)))).mul(0.55).add(vec2(noise(vec3(w.x.mul(7), 13, w.y.mul(7))), noise(vec3(w.x.mul(7), 27, w.y.mul(7)))).mul(0.045)), cerca: N = smoothstep(34, 10, (positionView as N).z.negate()), cr: N = abs(noise(vec3(w.x.add(tuerce.x).mul(0.62), 2, w.y.add(tuerce.y).mul(0.62)))), viejo: N = smoothstep(0.45, 0.7, mid).mul(patch.oneMinus()), grosor: N = noise(vec3(w.x.mul(3.1), 41, w.y.mul(3.1))).mul(0.5).add(0.55).max(0.08).mul(0.0044), raja: N = smoothstep(grosor, grosor.mul(0.25), cr).mul(viejo).mul(cerca), sella: N = smoothstep(0.03, 0.022, abs(noise(vec3(w.x.mul(0.21), 31, w.y.mul(0.21))))).mul(smoothstep(0.5, 0.62, big)).mul(0.5);
      m.colorNode = m.colorNode.mul(raja.mul(-0.3).add(1)).mul(sella.mul(-0.55).add(1)); m.roughnessNode = m.roughnessNode.mul(sella.mul(-0.4).add(1)); m.normalNode = suelo(vec2(0), nr, mix(float(1), float(0.08), wet)); this.bake(m, g); return m; }
    const s = cobble ? vec2(0.24, 0.15) : n === 'baldosa_bar' ? vec2(0.3, 0.3) : vec2(0.4, 0.4); const row: N = w.y.div(s.y).floor(), u: N = vec2(w.x.div(s.x).add(cobble ? row.mul(0.5) : 0), w.y.div(s.y)), id: N = u.floor(), f: N = fract(u).sub(0.5).abs(), j: N = cobble ? smoothstep(0.5, 0.4, max(f.x, f.y)) : smoothstep(0.5, 0.482, max(f.x, f.y)), tone: N = hash(id.x.add(id.y.mul(57.3))); const far: N = smoothstep(26, 9, (positionView as N).z.negate());
    const g3: N = (fract(u.mul(3)) as N).sub(0.5).abs(); const base: N = cobble ? vec3(0.2, 0.18, 0.16) : n === 'baldosa_bar' ? mix(vec3(0.42, 0.33, 0.24), vec3(0.16, 0.06, 0.04), step(0.5, fract(id.x.add(id.y).mul(0.5)))) : vec3(0.35, 0.325, 0.29); const dado: N = slab && n === 'baldosa' ? step(0.42, max(g3.x, g3.y)).mul(-0.13).mul(far).add(1) : float(1);
    m.colorNode = base.mul(det.mul(2).sub(1).mul(1.3).add(1).max(0.3)).mul(tone.sub(0.5).mul(cobble ? 0.5 : 0.16).add(1)).mul(mid.mul(0.3).add(0.85)).mul(mix(float(1), j.mul(0.55).add(0.45), far.mul(0.75).add(0.25))).mul(dado).mul(n === 'baldosa_bar' ? 1 : H.mojado.mul(-0.38).add(1)); m.roughnessNode = n === 'baldosa_bar' ? mix(0.22, 0.5, nr.b) : mix(mix(0.62, 0.95, nr.b), mid.mul(0.3).add(0.12), H.mojado); // manchas de lo que pisa la gente: chicles, goterones y losas más oscuras
      const cel: N = w.div(0.85), ci: N = cel.floor(), h1: N = hash(ci.x.add(ci.y.mul(91.7))), h2: N = hash(ci.x.mul(3.3).add(ci.y.mul(17.1)).add(5)), chicle: N = smoothstep(h2.mul(0.018).add(0.02), h2.mul(0.018).add(0.012), fract(cel).sub(vec2(h1.mul(0.8).add(0.1), h2.mul(0.8).add(0.1))).length()).mul(step(0.55, h1)).mul(far).mul(n === 'baldosa_bar' ? 0 : 1), gris: N = smoothstep(0.58, 0.8, noise(vec3(w.x.mul(0.9), 17, w.y.mul(0.9))).mul(0.5).add(0.5)); m.colorNode = m.colorNode.mul(chicle.mul(-0.42).add(1)).mul(gris.mul(n === 'baldosa_bar' ? 0 : -0.2).add(1));
    const dentro: N = (n === 'baldosa' || cobble) && g === 'lm' && H.salas?.length ? this.suelos(m, H.salas, w, det, nr, mid, far, hash) : float(0);
    // cada pieza tiene su canto redondeado y su pequeña inclinación: con el sol bajo es lo que hace que el suelo parezca puesto a mano
    const sf: N = fract(u).sub(0.5), canto = (v: N): N => smoothstep(cobble ? 0.24 : 0.46, 0.5, abs(v)).mul(v.sign()), pone: N = vec2(tone.sub(0.5), hash(id.x.mul(7.1).add(id.y.mul(31.3))).sub(0.5)).mul(cobble ? 0.16 : 0.035); m.normalNode = suelo(vec2(canto(sf.x), canto(sf.y)).mul(cobble ? 0.62 : 0.4).mul(far).add(pone).mul(dentro.oneMinus()).mul(H.mojado.mul(-0.6).add(1)), nr, mix(float(0.7), float(0.15), dentro).mul(H.mojado.mul(-0.6).add(1))); this.bake(m, g); return m;
  }

  /** Todo lo liso del pueblo en una sola llamada: cada vértice lleva el número de su acabado. */
  private paleta(g: string): THREE.Material {
    // colores gastados: nada recién salido de la caja
    const uso = ([r, g, b]: [number, number, number]): [number, number, number] => { const l = r * 0.3 + g * 0.59 + b * 0.11, f = l > 0.3 ? 0.72 : 0.88; return [r, g, b].map((v) => (l + (v - l) * 0.6) * f) as [number, number, number]; };
    const GENERO: Record<string, [number, number, number]> = { glaze: [0.07, 0.06, 0.035], paint_accent: [0.2, 0.05, 0.03], terracotta: [0.17, 0.095, 0.055], puerta_roja: [0.12, 0.016, 0.012], puerta_azul: [0.035, 0.07, 0.12], brass: [0.24, 0.18, 0.09] };
    const N_ = this.a.horas!.paleta, P = N_.map((q) => { const o = S[q] ?? S.concrete; return GENERO[q] ? { ...o, tint: GENERO[q] } : o; }), A: N = uniformArray(P.map((q) => new THREE.Vector4(...uso(q.tint), q.metal ?? 0)), 'vec4'), B: N = uniformArray(P.map((q) => new THREE.Vector4(q.r[0], q.r[1], q.k ?? 1, 1 / q.m)), 'vec4'), i: N = (attribute('color', 'vec4') as N).b.mul(255).add(0.5).toInt(), a: N = A.element(i).toVarying(), b: N = B.element(i).toVarying();
    const m: N = new BakedMaterial(), T = this.a.sets.paint as Required<TextureSet>, q: N = uv().mul(b.w), nr: N = texture(T.nr, q), wet: N = this.a.horas!.mojado.mul(smoothstep(0.2, 0.7, (normalWorldGeometry as N).y)); m.colorNode = a.rgb.mul(max((texture(T.d, q) as N).r.mul(2).sub(1).mul(b.z).add(1), 0.15)).mul((mx_noise_float as N)(positionWorld.mul(0.55)).mul(0.14).add(1)).mul(wet.mul(-0.35).add(1)); m.metalnessNode = a.w; m.roughnessNode = mix(mix(b.x, b.y, nr.b), float(0.12), wet.mul(0.8)); m.normalNode = (normalMap as N)(vec3(nr.xy, 1), vec2(0.7)); this.bake(m, g); return m;
  }
  /** Papel impreso, con la luz horneada de la pieza a la que va pegado. */
  impreso(t: THREE.Texture): THREE.Material { const m: N = new BakedMaterial(); m.colorNode = (texture(t, uv()) as N).rgb.mul(0.62); m.roughnessNode = float(0.55); this.bake(m, 'vc'); return m; }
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
