import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { WorldCollider } from '../physics/Physics';
import type { PuebloAssets, PuebloData } from './Pueblo';
import type { TextureSet } from './materials';

export interface LiveLight { type: 'sun' | 'spot'; color: [number, number, number]; intensity: number; dir?: [number, number, number]; pos?: [number, number, number]; aim?: [number, number, number]; angle?: number; penumbra?: number }
export interface WorldData { colliders: WorldCollider[]; lights: LiveLight[]; lightScale: number; vertexScale: number; ambient?: number[]; bounds?: [number, number, number, number] }
export interface Assets {
  world: WorldData; studio: THREE.Group; gear: THREE.Group; coches: THREE.Group; gearTex: THREE.Texture; crew: THREE.Group; sets: Record<string, TextureSet>; decals: THREE.Texture; floorMask: THREE.Texture; lightmap: THREE.Texture; probe: THREE.DataTexture; crewTex: Record<string, THREE.Texture>;
}
const BASE = './assets/';
const SETS: Record<string, string> = { concrete: 'd', asphalt: 'd', card: 'd', brick: 'c', brickset: 'c', linen: 'd', plaster: 'd', yeso: 'd', paint: 'd', brushed: 'd', grain: 'd' };

export async function loadAssets(onProgress: (p: number) => void): Promise<Assets> {
  let done = 0, total = 0; const track = <T>(p: Promise<T>, w = 1) => { total += w; return p.then((v) => { done += w; onProgress(done / total); return v; }); };
  const tl = new THREE.TextureLoader(), gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
  const tex = (u: string, srgb = false, repeat = true, flip = true) => track(tl.loadAsync(BASE + u).then((t) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.flipY = flip; t.anisotropy = 8; return t; }));
  const glb = (u: string, w: number) => track(gl.loadAsync(BASE + u).then((g) => g.scene as unknown as THREE.Group), w);
  const sets: Record<string, TextureSet> = {}; const jobs = Object.entries(SETS).map(async ([k, c]) => { const [a, nr] = await Promise.all([tex(`tex/${k}_${c}.jpg`, c === 'c'), tex(`tex/${k}_nr.jpg`)]); sets[k] = c === 'c' ? { c: a, nr } : { d: a, nr }; });
  const crewTex: Record<string, THREE.Texture> = {}; const CT: [string, string, boolean][] = [['skin_c', 'jpg', true], ['vello', 'webp', false], ['brows', 'webp', true], ['lashes', 'webp', true], ['eyes', 'webp', true], ['teeth', 'jpg', true]];
  const cj = CT.map(async ([n, e, s]) => { crewTex[n] = await tex(`crew/${n}.${e}`, s, true, false); });
  const [world, studio, gear, coches, gearTex, crew, decals, floorMask, lightmap, probe] = await Promise.all([
    track(fetch(BASE + 'world.json').then((r) => r.json() as Promise<WorldData>)), glb('studio.glb', 6), glb('gear.glb', 1), glb('coches.glb', 2), tex('tex/gear.webp', true, false), glb('crew.glb', 2), tex('tex/decals.webp', true, false), tex('tex/floor_mask.jpg', false, false), tex('lightmap.webp', false, false, false), track(new HDRLoader().loadAsync(BASE + 'probe.hdr'), 2), ...jobs, ...cj,
  ]);
  probe.mapping = THREE.EquirectangularReflectionMapping; decals.anisotropy = 16;
  gearTex.anisotropy = 8;
  return { world, studio, gear, coches, gearTex, crew, sets, decals, floorMask, lightmap, probe, crewTex };
}

/** What a second location needs beyond the shared materials, props and people. */
export interface PlaceAssets { world: WorldData; studio: THREE.Group; lightmap: THREE.Texture; probe: THREE.DataTexture }
export async function loadPlace(id: string, onProgress: (p: number) => void): Promise<PlaceAssets> {
  let done = 0; const step = <T>(p: Promise<T>) => p.then((v) => { onProgress(++done / 4); return v; }); const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder); const at = `${BASE}${id}/`;
  const [world, studio, lightmap, probe] = await Promise.all([step(fetch(at + 'world.json').then((r) => { if (!r.ok) throw new Error('missing ' + id); return r.json() as Promise<WorldData>; })), step(gl.loadAsync(at + 'studio.glb').then((g) => g.scene as unknown as THREE.Group)), step(new THREE.TextureLoader().loadAsync(at + 'lightmap.webp')), step(new HDRLoader().loadAsync(at + 'probe.hdr'))]);
  lightmap.colorSpace = THREE.NoColorSpace; lightmap.flipY = false; probe.mapping = THREE.EquirectangularReflectionMapping; return { world, studio, lightmap, probe };
}
/** Una prenda o un peinado: su malla, de qué huesos cuelga y sus láminas. Se piden una sola vez. */
export interface PrendaAsset { geo: THREE.BufferGeometry; huesos: string[]; inv: THREE.Matrix4[]; tex: Record<string, THREE.Texture> }
const prendas = new Map<string, Promise<PrendaAsset>>();
export function loadPrenda(id: string) { let p = prendas.get(id); if (!p) prendas.set(id, (p = abre(`crew/ropa/${id}`).then(({ scene, tex }) => { let m: THREE.SkinnedMesh | null = null; scene.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) m = o as THREE.SkinnedMesh; }); const q = m! as THREE.SkinnedMesh; return { geo: q.geometry, huesos: q.skeleton.bones.map((b) => b.name), inv: q.skeleton.boneInverses, tex }; }))); p.catch(() => prendas.delete(id)); return p; }
/** Una persona, un archivo: la malla y, detrás, sus láminas (las junta tools/character/empaqueta.py). */
export const loadCast = (id: string) => abre('cast/' + id);
async function abre(id: string) {
  const r = await fetch(`${BASE}${id}.glb`); if (!r.ok) throw new Error('falta ' + id); const b = await r.arrayBuffer(), n = new DataView(b).getUint32(12, true), L = (JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, n))) as { extras: { laminas: Record<string, [number, number, string]> } }).extras.laminas;
  const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder); const tex: Record<string, THREE.Texture> = {};
  const [scene] = await Promise.all([gl.parseAsync(b, '').then((g) => g.scene as unknown as THREE.Group), ...Object.entries(L).map(async ([k, [o, l, type]]) => { const t = new THREE.Texture(await createImageBitmap(new Blob([new Uint8Array(b, 28 + n + o, l)], { type }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })); t.flipY = false; t.colorSpace = k === 'outfit_n' || k === 'n' ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; tex[k] = t; })]); return { scene, tex };
}

/** Villagrís: malla por celdas, dos horneados y los rótulos. */
export async function loadPueblo(onProgress: (p: number) => void) {
  let done = 0; const step = <T>(p: Promise<T>) => p.then((v) => { onProgress(++done / 8); return v; }); const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder); const at = `${BASE}pueblo/`, T = new THREE.TextureLoader(), H = new HDRLoader();
  const [world, scene, cielo, faroles, rotulos, dia, noche, etiquetas] = await Promise.all([step(fetch(at + 'world.json').then((r) => { if (!r.ok) throw new Error('falta el pueblo'); return r.json() as Promise<PuebloData>; })), step(gl.loadAsync(at + 'pueblo.glb').then((g) => g.scene as unknown as THREE.Group)), step(T.loadAsync(at + 'cielo.webp')), step(T.loadAsync(at + 'faroles.webp')), step(T.loadAsync(`${BASE}tex/rotulos.webp`)), step(H.loadAsync(at + 'dia.hdr')), step(H.loadAsync(at + 'noche.hdr')), step(fetch(at + 'etiquetas.json').then((r) => (r.ok ? r.json() : []) as PuebloAssets['etiquetas'] | Promise<PuebloAssets['etiquetas']>))]);
  for (const t of [cielo, faroles]) { t.colorSpace = THREE.NoColorSpace; t.flipY = false; } rotulos.colorSpace = THREE.SRGBColorSpace; rotulos.anisotropy = 8; for (const t of [dia, noche]) t.mapping = THREE.EquirectangularReflectionMapping; return { world, scene, cielo, faroles, rotulos, dia, noche, etiquetas } satisfies PuebloAssets;
}
