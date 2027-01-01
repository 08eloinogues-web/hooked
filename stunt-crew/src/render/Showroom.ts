import * as THREE from 'three/webgpu';
import { positionWorld, smoothstep, vec3, vec4 } from 'three/tsl';
import { VehicleId, VEHICLES } from '../org/catalog';
import type { MuebleId } from '../org/muebles';
import { FORMA } from '../play/base/Muebles';
import { Vehiculo } from '../play/Vehiculo';
import { org } from '../org/org';
import { acaba } from '../play/mundo/Arma';
import type { Studio } from '../world/Studio';

/** Where a part sits when it is shown with the rest of its thing: position, and turn about x, y and z. */
const POSE: Record<string, [number, number, number, number?, number?, number?]> = { plato: [-0.2, 0.878, 0], volante: [-0.2, 0.7, 0.335], sello_v: [0.24, 1.05, 0], espejo_m: [0, 2.05, 0] };
/** The way each thing looks best on arrival: yaw, pitch, and how much of the frame it may fill. */
const VIEW: Record<string, [number, number, number]> = { kestrel: [0.75, 0.16, 1.1], kestrel_r: [0.75, 0.16, 1.1], gloves: [0.5, 0.45, 0.9], boots: [0.9, 0.3, 0.9], insurance: [0.35, 0.35, 0.85], rescoldo: [0.4, 0.2, 0.8], escarcha: [0.4, 0.25, 0.8], duermevela: [0.4, 0.15, 0.85], dosificadora: [0.5, 0.14, 0.9], prisma: [0.5, 0.12, 0.95], torno: [0.55, 0.24, 0.98], brea: [0.45, 0.62, 0.8], laca: [0.45, 0.62, 0.8], bronce: [0.45, 0.62, 0.8], masab: [0.4, 0.25, 0.85], masal: [0.4, 0.25, 0.85], masao: [0.4, 0.25, 0.85], matrizn: [0.4, 0.6, 0.9], matriza: [0.4, 0.6, 0.9], matrizg: [0.4, 0.6, 0.9], m_alfombra: [0.5, 0.8, 0.9], periodico: [0.4, 0.7, 0.9], bombones: [0.4, 0.5, 0.9], bancal: [0.5, 0.2, 0.95], tierra: [0.4, 0.2, 0.85], tyres: [0.3, 0.28, 0.95], cartera: [0.35, 0.75, 0.9], caudales: [0.45, 0.5, 0.95], llavero: [0.4, 0.8, 0.85], libreta: [0.4, 0.7, 0.9], movil: [0.5, 0.3, 0.85] };

/** A dark room with a turntable, for looking at things before paying for them. Same models and materials as in the world. */
export class Showroom {
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(26, 16 / 9, 0.05, 60); open = false; private item: THREE.Group | null = null; private key: THREE.DirectionalLight; private rim: THREE.DirectionalLight; private turn = new THREE.Group(); private yaw = 0; private pitch = 0.2; private zoom = 1; private zoomTo = 1; private spin = 0.25; private rest = 0; private dist = 3; private mid = new THREE.Vector3(); private on = 0; private shown = ''; private alto = 1; private midTo = 0.5; private pitchTo: number | null = null; private suelo!: THREE.Mesh;
  /** how far the thing stands from the middle of the picture, as a share of its width */ shift = 0.16; /** para dejar aire alrededor */ lejos = 1;
  constructor(private studio: Studio, env: THREE.Texture) {
    const s = this.scene; s.background = new THREE.Color(0x050505); s.environment = env; s.environmentIntensity = 0;
    this.key = new THREE.DirectionalLight(new THREE.Color(1, 0.93, 0.84), 0); this.key.position.set(3, 5, 4); this.key.castShadow = true; const c = this.key.shadow; c.mapSize.set(1024, 1024); c.camera.left = c.camera.bottom = -3; c.camera.right = c.camera.top = 3; c.camera.far = 14; c.bias = -0.0005; c.normalBias = 0.02; c.radius = 4; this.rim = new THREE.DirectionalLight(new THREE.Color(0.72, 0.84, 1), 0); this.rim.position.set(-4, 3, -4); s.add(this.key, this.key.target, this.rim, this.rim.target, this.turn);
    const fm = new THREE.MeshStandardNodeMaterial({ roughness: 0.62, transparent: true }); fm.colorNode = vec4(vec3(0.0135), smoothstep(4.6, 0.8, positionWorld.xz.length())); const floor = new THREE.Mesh(new THREE.CircleGeometry(6, 64).rotateX(-Math.PI / 2), fm); floor.receiveShadow = true; floor.position.y = -0.03; this.suelo = floor; const disc = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.01, 0.03, 96), new THREE.MeshStandardNodeMaterial({ color: 0x19191a, roughness: 0.42, metalness: 0.4 })); disc.position.y = -0.0155; disc.receiveShadow = true; this.disc = disc; s.add(floor); this.turn.add(disc);
  }
  private disc: THREE.Mesh;
  private build(id: string, kinds: string[]) {
    const g = new THREE.Group(); const V = id === 'kestrel' ? VEHICLES.cernicalo : id === 'kestrel_r' ? { modelo: 'turismo' as const, pintura: 'negro' } : VEHICLES[id as VehicleId]; if (V) { g.add(new Vehiculo(this.studio, V.modelo, V.pintura, true).root); return g; }
    if (id === 'tyres') { const W = new Vehiculo(this.studio, 'deportivo', 'negro', true), R = W.d.RW; W.ruedas.slice(0, 3).forEach((r, i) => { r.removeFromParent(); if (i < 2) { r.position.set(-0.28, 0.12 + i * 0.235, 0); r.rotation.set(-Math.PI / 2, 0, 0); } else { r.position.set(0.34, R, 0.18); r.rotation.set(-0.12, 0.5, 0); } g.add(r); }); return g; }
    if (id === 'glock') kinds = ['glock', 'glock_corredera', 'glock_cargador']; const M = id.startsWith('m_') ? FORMA[id.slice(2) as MuebleId] : undefined; for (const h of [...(M?.hojas ?? []), ...(M?.piezas ?? []).map((q) => ({ k: q.k, x: q.p[0], y: q.p[1], z: q.p[2] }))]) { const o = this.studio.make(h.k); o.position.set(h.x, h.y, h.z); g.add(o); }
    for (const k of kinds) { const o = this.studio.make(k), p = POSE[k]; if (p) { o.position.set(p[0], p[1], p[2]); o.rotation.set(p[3] ?? 0, p[4] ?? 0, p[5] ?? 0); } g.add(o); } if (id === 'glock') g.children.forEach((o, i) => i === 1 && acaba(o, org.get().acabado));
    return g;
  }
  /** Nada sobre la peana, pero la sala sigue a oscuras. */
  vacia() { this.open = true; this.shown = ''; if (this.item) { this.turn.remove(this.item); this.item = null; } }
  show(id: string, kinds: string[], hecho?: () => THREE.Object3D) {
    if (this.open && this.shown === id) return; this.open = true; this.shown = id; if (this.item) this.turn.remove(this.item); const g = this.item = hecho ? new THREE.Group().add(hecho()) as THREE.Group : this.build(id, kinds); g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g, true), c = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()); g.position.set(-c.x, -b.min.y, -c.z); const flat = Math.hypot(r.x, r.z) / 2; const R = Math.max(flat, r.y / 2) || 1; const k = 1 / R; g.scale.setScalar(k); g.position.multiplyScalar(k); this.turn.add(g); this.disc.scale.set(Math.max(0.75, flat * k * 1.12), 1, Math.max(0.75, flat * k * 1.12));
    const [y, p, fill] = VIEW[id] ?? VIEW[id.replace(/\d+$/, '')] ?? (r.y < flat * 0.5 ? [0.6, 0.72, 1.0] : r.y < flat * 0.9 ? [0.6, 0.4, 0.95] : [0.6, 0.18, 0.9]); this.yaw = -y; this.pitch = p; this.dist = 1.18 / Math.tan((this.camera.fov / 2) * (Math.PI / 180)) / fill; this.zoom = this.zoomTo = 1; this.alto = r.y * k; this.midTo = this.alto / 2; this.pitchTo = null; this.mid.set(0, this.midTo, 0); this.spin = 0.25; this.rest = 0; this.on = 0;
  }
  hide() { this.open = false; this.shown = ''; }
  /** Se acerca a una parte: `y` de 0 (abajo) a 1 (arriba), `z` cuánto se acerca y `p` desde qué altura se mira. Sin nada, vuelve a la vista entera. */
  foco(y?: number, z = 0.5, p?: number) { this.midTo = this.alto * (y ?? 0.5); this.zoomTo = y === undefined ? 1 : z; this.pitchTo = p ?? 0.25; this.rest = 0; }
  drag(dx: number, dy: number) { this.pitchTo = null; this.yaw += dx * 0.008; this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.006, -1.5, 1.52); this.spin = THREE.MathUtils.clamp(dx * 0.35, -5, 5); this.rest = 0; }
  near(d: number) { this.zoomTo = THREE.MathUtils.clamp(this.zoomTo * Math.exp(d * 0.0012), 0.24, 1.5); }
  frame(dt: number) {
    if (!this.open) return; this.on = Math.min(1, this.on + dt * 1.8); const e = this.on * this.on * (3 - 2 * this.on); this.scene.environmentIntensity = 0.75 * e; this.key.intensity = 3.4 * e; this.rim.intensity = 3.2 * e; this.rest += dt; this.spin += ((this.rest > 2.5 ? 0.25 : 0) - this.spin) * Math.min(1, dt * (this.rest > 2.5 ? 0.8 : 3)); this.yaw += this.spin * dt; this.turn.rotation.y = this.yaw; this.zoom += (this.zoomTo - this.zoom) * Math.min(1, dt * 9);
    const f = Math.min(1, dt * 7); this.mid.y += (this.midTo - this.mid.y) * f; if (this.pitchTo !== null) this.pitch += (this.pitchTo - this.pitch) * f; /* desde abajo se ve la pieza, no la peana */ this.disc.visible = this.suelo.visible = this.pitch > -0.03;
    const c = this.camera, d = this.dist * this.zoom * this.lejos; c.position.set(0, this.mid.y + Math.sin(this.pitch) * d, Math.cos(this.pitch) * d); c.lookAt(this.mid); const w = innerWidth, h = innerHeight; c.aspect = w / h; if (w > h * 1.1) c.setViewOffset(w, h, w * this.shift, 0, w, h); else c.setViewOffset(w, h, 0, h * 0.27, w, h); c.updateProjectionMatrix();
  }
}
