import * as THREE from 'three/webgpu';
import type { Tier } from '../core/settings';
import type { Assets, PlaceAssets } from './assets';
import { MaterialLibrary } from './materials';
import { dust, sunShafts } from './atmosphere';
import { nightSky, sea, sky } from './openAir';
import type { PlaceLook } from './places';

/** gltfpack stores quantised attributes with a node transform; bake both into plain floats so parts can be instanced. */
export function unpackGeometry(mesh: THREE.Mesh) {
  const src = mesh.geometry, g = new THREE.BufferGeometry(); mesh.updateWorldMatrix(true, false);
  for (const n of Object.keys(src.attributes)) { const a = src.attributes[n]; const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) f[i * a.itemSize + c] = a.getComponent(i, c); g.setAttribute(n, new THREE.BufferAttribute(f, a.itemSize)); }
  g.setIndex(src.index); g.applyMatrix4(mesh.matrixWorld); return g;
}
/** Lo que el juego necesita de un sitio, sea el que sea. */
export interface Place { group: THREE.Group; materials: MaterialLibrary; outdoor: boolean; enter(): void; leave(): void; configure(t: Tier): void; refreshShadows(m: Mover[]): void; ambient(x: number, z: number): number }
export type Mover = { x: number; y: number; z: number };

/** A place under a roof: baked meshes, the few lights that stay live, and the air between them. */
export class Studio implements Place {
  group = new THREE.Group(); materials: MaterialLibrary; propParts: Record<string, { geo: THREE.BufferGeometry; mat: THREE.Material }[]> = {}; /** piezas de los vehículos, con el nombre de su acabado */ autos: Record<string, { geo: THREE.BufferGeometry; mat: string }[]> = {};
  sun!: THREE.DirectionalLight; spots: THREE.SpotLight[] = []; private shafts: ReturnType<typeof sunShafts> | null = null; private bounds: [number, number, number, number]; outdoor: boolean; private probe: THREE.Texture; background: THREE.Color; fog: THREE.Fog | null = null; private dust: THREE.Sprite | null = null; private sunDir: THREE.Vector3; private frame = 0; private grid: number[];

  constructor(a: Assets, private scene: THREE.Scene, away?: PlaceAssets, look?: PlaceLook) {
    const w = away?.world ?? a.world, probe = away?.probe ?? a.probe, set = away?.studio ?? a.studio; this.outdoor = !!away && !look?.indoor; this.probe = probe; this.bounds = w.bounds ?? [-26, -17, 52, 34]; this.background = new THREE.Color(look ? look.background : 0x050506); this.grid = w.ambient ?? [];
    const lib = this.materials = new MaterialLibrary({ sets: a.sets, decals: a.decals, floorMask: a.floorMask, gear: a.gearTex, lightmap: away?.lightmap ?? a.lightmap, env: probe, lightScale: w.lightScale, vertexScale: w.vertexScale, outdoor: this.outdoor, flat: !!away, print: look?.print });
    set.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const name = (m.material as THREE.Material).name; m.material = lib.get(name); const s = name.split('__')[1]; const seeThrough = m.material.transparent || /^(emis_|glass_|bell_|sky_out|screen)/.test(s); m.castShadow = !seeThrough && s !== 'floor'; m.receiveShadow = !/^(emis_|bell_|sky_out)/.test(s); m.matrixAutoUpdate = false; m.updateMatrix(); if (s.startsWith('decal') || s.startsWith('line_')) m.renderOrder = 2; if (s === 'glass_clear') m.renderOrder = 5; });
    this.group.add(set);
    if (!away) for (const src of [a.props, a.gear]) { src.updateMatrixWorld(true); src.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; let n: THREE.Object3D | null = m; while (n && !n.name.includes('__')) n = n.parent; const [kind] = (n?.name ?? '').split('__'); const mat = (m.material as THREE.Material).name.split('__').pop()!; (this.propParts[kind] ??= []).push({ geo: unpackGeometry(m), mat: lib.get('dyn__' + mat) }); }); }
    if (!away) { a.coches.updateMatrixWorld(true); a.coches.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; let n: THREE.Object3D | null = m; while (n && !n.name.includes('__')) n = n.parent; const [kind, mat] = n!.name.split('__'); (this.autos[kind] ??= []).push({ geo: unpackGeometry(m), mat }); }); }
    if (!away) { this.compose(); this.propParts.roadwheel = this.propParts.wheel; }
    this.sunDir = new THREE.Vector3(0, -1, 0);
    for (const l of w.lights) {
      if (l.type === 'sun') {
        const s = this.sun = new THREE.DirectionalLight(new THREE.Color(...l.color), l.intensity); const d = this.sunDir = new THREE.Vector3(...l.dir!).normalize(); s.target.position.set(0, 2, 0); s.position.copy(s.target.position).addScaledVector(d, -40); const c = s.shadow.camera; c.left = -30; c.right = 30; c.top = 20; c.bottom = -20; c.near = 8; c.far = 72; if (look) { const [dist, w, top, bottom, far] = look.sun; s.position.copy(s.target.position).addScaledVector(d, -dist); c.left = -w; c.right = w; c.top = top; c.bottom = bottom; c.near = 8; c.far = far; } s.shadow.bias = -0.0004; s.shadow.normalBias = 0.03; s.shadow.radius = 2.2; s.castShadow = true; this.group.add(s, s.target);
      } else {
        const s = new THREE.SpotLight(new THREE.Color(...l.color), l.intensity, 0, l.angle, l.penumbra, 2); s.position.set(...l.pos!); s.target.position.set(...l.aim!); s.shadow.camera.near = 0.8; s.shadow.camera.far = 24; s.shadow.bias = -0.0006; s.shadow.normalBias = 0.02; s.shadow.radius = 3; s.castShadow = true; this.spots.push(s); this.group.add(s, s.target);
      }
    }
    if (look?.indoor) { /* paredes */ } else if (look) { this.group.add(look.night ? nightSky(this.sunDir) : sky(this.sunDir)); if (look.water) this.group.add(sea(this.sunDir)); this.fog = new THREE.Fog(new THREE.Color(...look.fog[0]), look.fog[1], look.fog[2]); }
    else { this.shafts = sunShafts(this.sunDir, new THREE.Color(1, 0.9, 0.74)); this.shafts.strength.value = 0.42; this.group.add(this.shafts.group); }
    scene.add(this.group); this.enter();
  }
  /** Make this the place the world is lit by. */
  enter() { (this.scene as unknown as { environmentNode: unknown }).environmentNode = null; this.scene.environment = this.probe; this.scene.background = this.background; this.scene.fog = this.fog; this.group.visible = true; this.frame = 0; }
  leave() { this.group.visible = false; }
  /** Props that are more than one modelled part. */
  private compose() {
    const P = this.propParts; P.pot_empty = [...P.pot]; for (const { geo, mat } of P.leaf0) P.pot.push({ geo: geo.clone().translate(0, 0.12, 0), mat }); for (const b of ['bolsa', 'tarro', 'estuche', 'cofre']) { const [lid, y, z] = ({ bolsa: ['cordon', 0.062, 0], tarro: ['tapa', 0.088, 0], estuche: ['estuche_t', 0.062, -0.1], cofre: ['cofre_t', 0.085, -0.14] } as Record<string, [string, number, number]>)[b]; P[b + '_c'] = [...P[b], ...P[lid].map(({ geo, mat }) => ({ geo: geo.clone().translate(0, y, z), mat }))]; } P.shard = [{ geo: new THREE.CylinderGeometry(0.07, 0.05, 0.022, 5, 1), mat: this.materials.get('dyn__terracotta') }]; }
  /** A fixture built from the shared parts: not simulated, moved only by the production that owns it. */
  make(...kinds: string[]) { const g = new THREE.Group(); for (const k of kinds) for (const { geo, mat } of this.propParts[k] ?? []) { const m = new THREE.Mesh(geo, mat); m.castShadow = !mat.transparent && !mat.name.includes('emis_'); m.receiveShadow = true; g.add(m); } g.name = kinds[0]; return g; }

  configure(t: Tier) {
    const size = (l: THREE.Light & { shadow: THREE.LightShadow }, s: number) => { if (l.shadow.mapSize.x !== s) { l.shadow.mapSize.set(s, s); l.shadow.map?.dispose(); l.shadow.map = null; } l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; };
    size(this.sun, this.outdoor ? Math.min(4096, t.shadow * 2) : t.shadow); for (const s of this.spots) size(s, t.spotShadows ? Math.min(1024, t.shadow / 2) : 512); if (this.shafts) this.shafts.group.visible = t.shafts;
    if (this.dust) { this.group.remove(this.dust); this.dust.material.dispose(); this.dust = null; } if (t.dust && !this.outdoor) { this.dust = dust(t.dust, this.sunDir); this.group.add(this.dust); }
  }

  /** Shadow maps are redrawn only for lights that something is moving in front of. */
  refreshShadows(movers: Mover[]) {
    this.frame++; if (this.frame < 4) { for (const l of [this.sun, ...this.spots]) l.shadow.needsUpdate = true; return; } if (!movers.length) return;
    this.sun.shadow.needsUpdate = true;
    for (const s of this.spots) { const d = this._d.subVectors(s.target.position, s.position).normalize(); if (movers.some((m) => { const v = this._v.set(m.x - s.position.x, m.y + 0.8 - s.position.y, m.z - s.position.z), l = v.length(); return l < 18 && v.dot(d) / l > Math.cos(Math.min(s.angle + 0.2, 1.5)); })) s.shadow.needsUpdate = true; }
  }
  private _d = new THREE.Vector3(); private _v = new THREE.Vector3();

  /** Relative ambient level around a point, from the baked floor. */
  ambient(x: number, z: number) {
    if (!this.grid.length) return 1; const [bx, by, bw, bd] = this.bounds; const u = Math.min(bw - 1.01, Math.max(0, x - bx - 0.5)), v = Math.min(bd - 1.01, Math.max(0, z + by + bd - 0.5)), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, G = (a: number, b: number) => this.grid[b * bw + a]; return (G(i, j) * (1 - f) + G(i + 1, j) * f) * (1 - g) + (G(i, j + 1) * (1 - f) + G(i + 1, j + 1) * f) * g;
  }
}
