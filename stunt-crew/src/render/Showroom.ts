import * as THREE from 'three/webgpu';
import { positionWorld, smoothstep, vec3, vec4 } from 'three/tsl';
import type { ItemId } from '../org/catalog';
import type { Studio } from '../world/Studio';

/** Where a part sits when it is shown with the rest of its thing: position, and turn about x, y and z. */
const POSE: Record<string, [number, number, number, number?, number?, number?]> = { head: [0, 1.35, 0], crank: [0, 0.95, 0.13], campana0: [-0.085, 0, 0, 0, 0, -0.16], campana1: [0, 0.01, 0.05], campana2: [0.085, 0, 0, 0, 0, 0.16], niebla: [0, -0.084, 0], espejo_m: [0, 2.05, 0] };
/** The way each thing looks best on arrival: yaw, pitch, and how much of the frame it may fill. */
const VIEW: Record<string, [number, number, number]> = { kestrel: [0.75, 0.16, 1.1], kestrel_r: [0.75, 0.16, 1.1], wrap: [0.5, 0.3, 0.9], gloves: [0.5, 0.45, 0.9], boots: [0.9, 0.3, 0.9], insurance: [0.35, 0.35, 0.85], runner: [0.4, 0.15, 0.85], virelia: [0.2, 0.12, 0.8], bruma: [0.4, 0.14, 0.8], noctis: [0.4, 0.22, 0.85], resonador: [0.45, 0.1, 0.9], nebulizadora: [0.5, 0.14, 0.9], condensador: [0.5, 0.12, 0.95], tyres: [1.0, 0.12, 0.85], driver: [1.9, 0.15, 0.85] };
const DYE: Partial<Record<ItemId, [number, number, number]>> = { look_bone: [0.42, 0.38, 0.31], look_red: [0.3, 0.032, 0.012], look_navy: [0.018, 0.034, 0.07] };

/** A dark room with a turntable, for looking at things before paying for them. Same models and materials as on set. */
export class Showroom {
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(26, 16 / 9, 0.05, 60); open = false; private item: THREE.Group | null = null; private key: THREE.DirectionalLight; private rim: THREE.DirectionalLight; private turn = new THREE.Group(); private yaw = 0; private pitch = 0.2; private zoom = 1; private zoomTo = 1; private spin = 0.25; private rest = 0; private dist = 3; private mid = new THREE.Vector3(); private on = 0; private shown = '';
  /** how far the thing stands from the middle of the picture, as a share of its width */ shift = 0.16;
  constructor(private studio: Studio, env: THREE.Texture) {
    const s = this.scene; s.background = new THREE.Color(0x050505); s.environment = env; s.environmentIntensity = 0;
    this.key = new THREE.DirectionalLight(new THREE.Color(1, 0.93, 0.84), 0); this.key.position.set(3, 5, 4); this.key.castShadow = true; const c = this.key.shadow; c.mapSize.set(1024, 1024); c.camera.left = c.camera.bottom = -3; c.camera.right = c.camera.top = 3; c.camera.far = 14; c.bias = -0.0005; c.normalBias = 0.02; c.radius = 4; this.rim = new THREE.DirectionalLight(new THREE.Color(0.72, 0.84, 1), 0); this.rim.position.set(-4, 3, -4); s.add(this.key, this.key.target, this.rim, this.rim.target, this.turn);
    const fm = new THREE.MeshStandardNodeMaterial({ roughness: 0.62, transparent: true }); fm.colorNode = vec4(vec3(0.0135), smoothstep(4.6, 0.8, positionWorld.xz.length())); const floor = new THREE.Mesh(new THREE.CircleGeometry(6, 64).rotateX(-Math.PI / 2), fm); floor.receiveShadow = true; floor.position.y = -0.03; const disc = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.01, 0.03, 96), new THREE.MeshStandardNodeMaterial({ color: 0x19191a, roughness: 0.42, metalness: 0.4 })); disc.position.y = -0.0155; disc.receiveShadow = true; this.disc = disc; s.add(floor); this.turn.add(disc);
  }
  private disc: THREE.Mesh;
  private build(id: string, kinds: string[]) {
    const g = new THREE.Group(); if (id === 'kestrel' || id === 'kestrel_r' || id === 'halcon') { const m = (k: string, x: number, y: number, z: number, r = 0) => { const o = this.studio.make(k); o.position.set(x, y, z); o.rotation.y = r; g.add(o); }; m(id === 'halcon' ? 'chaser' : 'car', 0, 0.55, 0); m('bumper', 2.33, 0.44, 0); for (const [x, z] of [[1.33, 0.76], [1.33, -0.76], [-1.33, 0.76], [-1.33, -0.76]]) m('wheel', x, 0.33, z, z < 0 ? Math.PI : 0); if (id === 'kestrel_r') g.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh && (q.material as THREE.Material).name.endsWith('car_paint')) { const n = (q.material as THREE.MeshStandardNodeMaterial).clone(); n.colorNode = null; n.color.setRGB(0.045, 0.047, 0.052); n.roughness = 0.24; q.material = n; } }); return g; }
    for (const k of kinds) { const o = this.studio.make(k), p = POSE[k]; if (p) { o.position.set(p[0], p[1], p[2]); o.rotation.set(p[3] ?? 0, p[4] ?? 0, p[5] ?? 0); } if (k === 'niebla') o.scale.y = 0.1; g.add(o); }
    const dye = DYE[id as ItemId]; if (dye) g.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh && (q.material as THREE.Material).name.endsWith('jersey')) { const n = (q.material as THREE.MeshStandardNodeMaterial).clone(); n.colorNode = null; n.color.setRGB(...dye); q.material = n; } });
    return g;
  }
  show(id: string, kinds: string[]) {
    if (this.open && this.shown === id) return; this.open = true; this.shown = id; if (this.item) this.turn.remove(this.item); const g = this.item = this.build(id, kinds); g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g, true), c = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()); g.position.set(-c.x, -b.min.y, -c.z); const flat = Math.hypot(r.x, r.z) / 2; const R = Math.max(flat, r.y / 2) || 1; const k = 1 / R; g.scale.setScalar(k); g.position.multiplyScalar(k); this.turn.add(g); this.disc.scale.set(Math.max(0.75, flat * k * 1.12), 1, Math.max(0.75, flat * k * 1.12));
    const [y, p, fill] = VIEW[id] ?? [0.6, 0.18, 0.9]; this.yaw = -y; this.pitch = p; this.dist = 1.18 / Math.tan((this.camera.fov / 2) * (Math.PI / 180)) / fill; this.zoom = this.zoomTo = 1; this.mid.set(0, (r.y * k) / 2, 0); this.spin = 0.25; this.rest = 0; this.on = 0;
  }
  hide() { this.open = false; this.shown = ''; }
  drag(dx: number, dy: number) { this.yaw += dx * 0.008; this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.005, -0.05, 1.25); this.spin = THREE.MathUtils.clamp(dx * 0.35, -5, 5); this.rest = 0; }
  near(d: number) { this.zoomTo = THREE.MathUtils.clamp(this.zoomTo * Math.exp(d * 0.0012), 0.42, 1.5); }
  frame(dt: number) {
    if (!this.open) return; this.on = Math.min(1, this.on + dt * 1.8); const e = this.on * this.on * (3 - 2 * this.on); this.scene.environmentIntensity = 0.75 * e; this.key.intensity = 3.4 * e; this.rim.intensity = 3.2 * e; this.rest += dt; this.spin += ((this.rest > 2.5 ? 0.25 : 0) - this.spin) * Math.min(1, dt * (this.rest > 2.5 ? 0.8 : 3)); this.yaw += this.spin * dt; this.turn.rotation.y = this.yaw; this.zoom += (this.zoomTo - this.zoom) * Math.min(1, dt * 9);
    const c = this.camera, d = this.dist * this.zoom; c.position.set(0, this.mid.y + Math.sin(this.pitch) * d, Math.cos(this.pitch) * d); c.lookAt(this.mid); const w = innerWidth, h = innerHeight; c.aspect = w / h; if (w > h * 1.1) c.setViewOffset(w, h, w * this.shift, 0, w, h); else c.setViewOffset(w, h, 0, h * 0.27, w, h); c.updateProjectionMatrix();
  }
}
