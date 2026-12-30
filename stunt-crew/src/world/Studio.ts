import * as THREE from 'three/webgpu';
import type { Tier } from '../core/settings';
import type { Assets } from './assets';
import { MaterialLibrary } from './materials';
import { dust, lampBeam, sunShafts } from './atmosphere';

/** gltfpack stores quantised attributes with a node transform; bake both into plain floats so parts can be instanced. */
export function unpackGeometry(mesh: THREE.Mesh) {
  const src = mesh.geometry, g = new THREE.BufferGeometry(); mesh.updateWorldMatrix(true, false);
  for (const n of Object.keys(src.attributes)) { const a = src.attributes[n]; const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) f[i * a.itemSize + c] = a.getComponent(i, c); g.setAttribute(n, new THREE.BufferAttribute(f, a.itemSize)); }
  g.setIndex(src.index); g.applyMatrix4(mesh.matrixWorld); return g;
}
export type Mover = { x: number; y: number; z: number };

/** The static set: baked meshes, the few lights that stay live, and the air between them. */
export class Studio {
  group = new THREE.Group(); materials: MaterialLibrary; propParts: Record<string, { geo: THREE.BufferGeometry; mat: THREE.Material }[]> = {};
  sun!: THREE.DirectionalLight; spots: THREE.SpotLight[] = []; private shafts: ReturnType<typeof sunShafts>; private dust: THREE.Sprite | null = null; private beams = new THREE.Group(); private sunDir: THREE.Vector3; private frame = 0; private grid: number[];

  constructor(a: Assets, scene: THREE.Scene) {
    this.grid = a.world.ambient ?? []; scene.environment = a.probe; scene.background = new THREE.Color(0x050506);
    const lib = this.materials = new MaterialLibrary({ sets: a.sets, decals: a.decals, floorMask: a.floorMask, lightmap: a.lightmap, env: a.probe, lightScale: a.world.lightScale, vertexScale: a.world.vertexScale });
    a.studio.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const name = (m.material as THREE.Material).name; m.material = lib.get(name); const s = name.split('__')[1]; const seeThrough = m.material.transparent || /^(emis_|glass_|sky_out|screen)/.test(s); m.castShadow = !seeThrough && s !== 'floor'; m.receiveShadow = !/^(emis_|sky_out)/.test(s); m.matrixAutoUpdate = false; m.updateMatrix(); if (s === 'decal') m.renderOrder = 2; if (s === 'glass_clear') m.renderOrder = 5; });
    this.group.add(a.studio);
    a.props.updateMatrixWorld(true); a.props.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; let n: THREE.Object3D | null = m; while (n && !n.name.includes('__')) n = n.parent; const [kind] = (n?.name ?? '').split('__'); const mat = (m.material as THREE.Material).name.split('__').pop()!; (this.propParts[kind] ??= []).push({ geo: unpackGeometry(m), mat: lib.get('dyn__' + mat) }); });
    this.sunDir = new THREE.Vector3(0, -1, 0);
    for (const l of a.world.lights) {
      if (l.type === 'sun') {
        const s = this.sun = new THREE.DirectionalLight(new THREE.Color(...l.color), l.intensity); const d = this.sunDir = new THREE.Vector3(...l.dir!).normalize(); s.target.position.set(0, 2, 0); s.position.copy(s.target.position).addScaledVector(d, -40); const c = s.shadow.camera; c.left = -30; c.right = 30; c.top = 20; c.bottom = -20; c.near = 8; c.far = 72; s.shadow.bias = -0.0004; s.shadow.normalBias = 0.03; s.shadow.radius = 2.2; s.castShadow = true; this.group.add(s, s.target);
      } else {
        const s = new THREE.SpotLight(new THREE.Color(...l.color), l.intensity, 0, l.angle, l.penumbra, 2); s.position.set(...l.pos!); s.target.position.set(...l.aim!); s.shadow.camera.near = 0.8; s.shadow.camera.far = 24; s.shadow.bias = -0.0006; s.shadow.normalBias = 0.02; s.shadow.radius = 3; s.castShadow = true; this.spots.push(s); this.group.add(s, s.target);
        this.beams.add(lampBeam(s.position, s.target.position, Math.tan(l.angle! * 0.55), s.color, 0.16));
      }
    }
    this.shafts = sunShafts(this.sunDir, new THREE.Color(1, 0.9, 0.74)); this.shafts.strength.value = 0.42; this.group.add(this.shafts.group, this.beams); scene.add(this.group);
  }

  configure(t: Tier) {
    const size = (l: THREE.Light & { shadow: THREE.LightShadow }, s: number) => { if (l.shadow.mapSize.x !== s) { l.shadow.mapSize.set(s, s); l.shadow.map?.dispose(); l.shadow.map = null; } l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; };
    size(this.sun, t.shadow); for (const s of this.spots) size(s, t.spotShadows ? Math.min(1024, t.shadow / 2) : 512); this.shafts.group.visible = this.beams.visible = t.shafts;
    if (this.dust) { this.group.remove(this.dust); this.dust.material.dispose(); this.dust = null; } if (t.dust) { this.dust = dust(t.dust, this.sunDir); this.group.add(this.dust); }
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
    if (!this.grid.length) return 1; const u = Math.min(50.99, Math.max(0, x + 25.5)), v = Math.min(32.99, Math.max(0, z + 16.5)), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, G = (a: number, b: number) => this.grid[b * 52 + a]; return (G(i, j) * (1 - f) + G(i + 1, j) * f) * (1 - g) + (G(i, j + 1) * (1 - f) + G(i + 1, j + 1) * f) * g;
  }
}
