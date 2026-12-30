import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { WorldCollider } from '../physics/Physics';
import type { TextureSet } from './materials';

export interface LiveLight { type: 'sun' | 'spot'; color: [number, number, number]; intensity: number; dir?: [number, number, number]; pos?: [number, number, number]; aim?: [number, number, number]; angle?: number; penumbra?: number }
export interface WorldData { colliders: WorldCollider[]; lights: LiveLight[]; lightScale: number; vertexScale: number; ambient?: number[] }
export interface Assets {
  world: WorldData; studio: THREE.Group; props: THREE.Group; crew: THREE.Group; sets: Record<string, TextureSet>; decals: THREE.Texture; floorMask: THREE.Texture; lightmap: THREE.Texture; probe: THREE.DataTexture; crewTex: Record<string, THREE.Texture>;
}
const BASE = './assets/';
const SETS: Record<string, string> = { concrete: 'd', asphalt: 'd', card: 'd', brick: 'c', brickset: 'c', linen: 'd', plaster: 'd', paint: 'd', brushed: 'd', grain: 'd' };

export async function loadAssets(onProgress: (p: number) => void): Promise<Assets> {
  let done = 0, total = 0; const track = <T>(p: Promise<T>, w = 1) => { total += w; return p.then((v) => { done += w; onProgress(done / total); return v; }); };
  const tl = new THREE.TextureLoader(), gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
  const tex = (u: string, srgb = false, repeat = true, flip = true) => track(tl.loadAsync(BASE + u).then((t) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.flipY = flip; t.anisotropy = 8; return t; }));
  const glb = (u: string, w: number) => track(gl.loadAsync(BASE + u).then((g) => g.scene as unknown as THREE.Group), w);
  const sets: Record<string, TextureSet> = {}; const jobs = Object.entries(SETS).map(async ([k, c]) => { const [a, nr] = await Promise.all([tex(`tex/${k}_${c}.jpg`, c === 'c'), tex(`tex/${k}_nr.jpg`)]); sets[k] = c === 'c' ? { c: a, nr } : { d: a, nr }; });
  const crewTex: Record<string, THREE.Texture> = {}; const CT: [string, string, boolean][] = [['outfit_c', 'jpg', true], ['outfit_n', 'jpg', false], ['shoes_c', 'jpg', true], ['shoes_n', 'jpg', false], ['skin_c', 'jpg', true], ['hair', 'webp', true], ['brows', 'webp', true], ['lashes', 'webp', true], ['eyes', 'webp', true]];
  const cj = CT.map(async ([n, e, s]) => { crewTex[n] = await tex(`crew/${n}.${e}`, s, true, false); });
  const [world, studio, props, crew, decals, floorMask, lightmap, probe] = await Promise.all([
    track(fetch(BASE + 'world.json').then((r) => r.json() as Promise<WorldData>)), glb('studio.glb', 6), glb('props.glb', 1), glb('crew.glb', 2), tex('tex/decals.webp', true, false), tex('tex/floor_mask.jpg', false, false), tex('lightmap.webp', false, false, false), track(new HDRLoader().loadAsync(BASE + 'probe.hdr'), 2), ...jobs, ...cj,
  ]);
  probe.mapping = THREE.EquirectangularReflectionMapping; decals.anisotropy = 16;
  return { world, studio, props, crew, sets, decals, floorMask, lightmap, probe, crewTex };
}
