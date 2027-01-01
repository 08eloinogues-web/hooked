import * as THREE from 'three/webgpu';
import { G, RAPIER, STEP, groups } from '../../physics/Physics';
import { KINDS, Prop } from '../../physics/Props';
import type { Command, P3 } from '../../player/PlayerController';
import type { Hint, Meter } from '../Stage';
import { halfOf, type Hands, type Socket } from './Hands';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), clamp = THREE.MathUtils.clamp, UP = V(0, 1, 0), EYE = 1.6;
/** Desde dónde se mira un trabajo, y a qué. En la sala. */
export interface Marco { p: P3; f: P3; fov?: number }
/** Lo que toca hacer ahora mismo, y solo eso: qué se ve, qué responde y qué hay en la mano. */
export interface Paso {
  id: string; texto: string; /** por qué fase va */ i: number; count?: string; marco: Marco; /** dónde se planta uno */ pies: [number, number]; /** qué cosas responden: se compara con su id o su nombre en la sala */ usa: RegExp; /** la herramienta llega sola a la mano */ tool?: string;
  /** la raya y su zona verde */ medida?: Meter | null; teclas?: Hint[]; /** al cogerlo se queda en la mano aunque se suelte el botón */ pegajoso?: boolean; /** soltarlo fuera lo deja caer */ tira?: boolean; /** qué pasa si solo se hace clic en una cosa, sin arrastrarla */ clic?: (o: Prop) => boolean; /** dónde van las manos mientras no aprietan */ manos?: (d: THREE.Vector3, i: THREE.Vector3) => boolean;
}
/** Un trabajo entero, centrado en la pantalla. */
export interface Faena { oficio: string; fases: () => string[]; paso: () => Paso | null; /** pasar a lo de al lado */ cambia?: (d: number) => void; /** qué se lee si no hay nada que hacer */ nada: () => string }
/** Lo que pinta la interfaz. */
export interface CentroV { oficio: string; fases: string[]; i: number; texto: string; count: string; teclas: Hint[]; etiqueta: string; fin: boolean; lados: boolean; medida: Meter | null }
interface Vuelo { o: Prop; a: THREE.Vector3; qa: THREE.Quaternion; s: Socket | null; p: THREE.Vector3; q: THREE.Quaternion; t: number; d: number; alto: number; fin?: () => void }
/** dónde está el cursor: lo lee la interfaz a cada fotograma, sin pasar por el estado */
export const puntero = { x: 0, y: 0, on: false, lleno: false, activo: false };

/** El modo centrado: al entrar en un trabajo la cámara se coloca sola, el cuerpo no se mueve y el ratón es una mano libre
 *  sobre la mesa. Se coge apretando, se suelta encima de su sitio, y lo que no llega a ninguno vuelve al suyo. */
export class Centro {
  on = false; q: Faena | null = null; /** de -1 a 1 */ x = 0; y = 0; pos = V(); foco = V(); private fov = 55; private aspecto = 1.6; paso: Paso | null = null; vista: CentroV | null = null; vuelos: Vuelo[] = [];
  private toma: { x: number; y: number; t: number } | null = null; private nada = 0; private hizo = false; private t = 0; private llega = 0; private quieto = 0; private lejos = 9; private ap = false; private nueva = true; private giro = V(); private anillos: THREE.Sprite[] = []; private lado = 0; private sobra = 0;
  constructor(private H: Hands) {}
  entra(q: Faena) { this.q = q; this.on = this.nueva = true; this.x = this.y = 0; this.nada = this.t = this.llega = this.quieto = 0; this.hizo = false; this.lejos = 9; this.toma = null; this.paso = q.paso(); this.c0 = null; this.ap = true; this.H.h.capture(true); puntero.on = true; }
  /** Salir a medias no pierde nada: lo que iba en la mano o por el aire acaba en su sitio. */
  sale() { if (!this.on) return; const H = this.H, o = H.held; if (o) { H.letGo(); this.vuelve(o); } for (const v of [...this.vuelos]) this.posa(v); this.vuelos = []; this.on = false; this.q = this.paso = null; this.vista = null; for (const a of this.anillos) a.visible = false; H.h.capture(false); puntero.on = false; }

  /** El local se desmonta. */ suelta_() { this.vuelos = []; for (const a of this.anillos) a.removeFromParent(); this.anillos = []; }

  // ------------------------------------------------------------------ la cámara
  /** Se mira un poco por debajo: el trabajo queda por encima de las letras. */ private meta(m: Marco) { const d = V(...m.p).distanceTo(V(...m.f)); return V(m.f[0], m.f[1] - d * 0.075, m.f[2]); }
  view(cam: THREE.PerspectiveCamera, dt: number) {
    this.aspecto = cam.aspect; const m = this.paso?.marco; if (!m) return; if (this.nueva) { this.nueva = false; this.pos.copy(cam.position); cam.getWorldDirection(this.giro); const l = Math.max(0.4, V(...m.f).distanceTo(this.pos)); this.foco.copy(this.pos).addScaledVector(this.giro, l); this.fov = cam.fov; }
    this.llega = Math.min(1, this.llega + dt); const e = 1 - Math.exp(-dt * (3 + 2.6 * this.llega)), k = Math.max(1, 1.5 / cam.aspect); this.pos.lerp(V(m.f[0] + (m.p[0] - m.f[0]) * k, m.f[1] + (m.p[1] - m.f[1]) * k, m.f[2] + (m.p[2] - m.f[2]) * k), e); this.foco.lerp(this.meta(m), e); this.fov += ((m.fov ?? 46) - this.fov) * e; this.t += dt;
    cam.position.copy(this.pos); cam.position.y += Math.sin(this.t * 1.1) * 0.0015; cam.up.set(0, 1, 0); cam.lookAt(this.foco.x + this.x * 0.018, this.foco.y + this.y * 0.012, this.foco.z); cam.near = 0.04; cam.fov = this.fov; cam.updateProjectionMatrix();
  }
  /** Dónde va el cuerpo para que los brazos entren por abajo, lleguen sin estirarse y no tapen: por debajo del encuadre, detrás de lo que tocan. */
  private c0: { x: number; y: number; z: number } | null = null;
  cuerpo(J: Record<string, THREE.Vector3>) {
    const s = this.H.h.p, f = V().subVectors(this.foco, this.pos).normalize(), r = V().crossVectors(f, UP).normalize(), u = V().crossVectors(r, f), yaw = Math.atan2(f.x, f.z), a = s.handR, b = s.handL; const m = a && b ? V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2) : a ? V(...a).addScaledVector(r, -0.1) : b ? V(...b).addScaledVector(r, 0.1) : V().copy(this.pos).addScaledVector(f, 0.5).addScaledVector(u, -0.4);
    const atras = V().subVectors(this.pos, m), l = atras.length(); m.addScaledVector(atras.normalize(), Math.min(0.34, l * 0.6)).addScaledVector(u, -0.36); const h = V().addVectors(J.upperarmL, J.upperarmR).multiplyScalar(0.5), c = Math.cos(yaw), q = Math.sin(yaw), x = m.x - h.x * c - h.z * q, y = m.y - h.y, z = m.z + h.x * q - h.z * c;
    const e = this.c0 ? 0.22 : 1, o = (this.c0 ??= { x, y, z }); o.x += (x - o.x) * e; o.y += (y - o.y) * e; o.z += (z - o.z) * e; return { ...o, yaw };
  }
  /** Una luz de trabajo suave, del lado de quien mira. */
  alumbra(l: THREE.PointLight, dt: number) { const k = this.on ? 0.95 : 0; l.intensity += (k - l.intensity) * Math.min(1, dt * 4); if (this.on && !this.nueva) { const f = V().subVectors(this.foco, this.pos).normalize(), r = V().crossVectors(f, UP).normalize(); l.position.copy(this.pos).addScaledVector(r, -0.34).addScaledVector(UP, 0.3); } }
  /** Del cursor a la sala. */
  private apunta() { const H = this.H, f = V().subVectors(this.foco, this.pos).normalize(), r = V().crossVectors(f, UP).normalize(), u = V().crossVectors(r, f), t = Math.tan((this.fov * Math.PI) / 360); H.eye.copy(this.pos); H.dir.copy(f).addScaledVector(r, this.x * t * this.aspecto).addScaledVector(u, this.y * t).normalize(); H.cam.yaw = Math.atan2(-f.x, -f.z); H.cam.pitch = Math.asin(clamp(-f.y, -1, 1)); H.drop = clamp(EYE - this.pos.y + H.h.p.y - 0.06, 0, 0.68); }
  /** De la sala al cursor. */
  pantalla(p: THREE.Vector3) { const f = V().subVectors(this.foco, this.pos).normalize(), r = V().crossVectors(f, UP).normalize(), u = V().crossVectors(r, f), d = V().subVectors(p, this.pos), z = Math.max(0.05, d.dot(f)), t = Math.tan((this.fov * Math.PI) / 360); return { x: d.dot(r) / (z * t * this.aspecto), y: d.dot(u) / (z * t) }; }
  /** Por dónde pasa el cursor a una altura dada. */
  mesa(y: number, o = V()) { const H = this.H, k = H.dir.y < -0.03 ? (H.eye.y - y) / -H.dir.y : 3; return o.copy(H.eye).addScaledVector(H.dir, clamp(k, 0.05, 3)); }
  /** Por dónde pasa el cursor en un plano de pie, de cara a quien mira, que corta en `c`. */
  frente(c: THREE.Vector3, o = V()) { const H = this.H, n = V().subVectors(this.pos, this.foco).setY(0).normalize(), d = H.dir.dot(n), k = Math.abs(d) > 0.02 ? V().subVectors(c, H.eye).dot(n) / d : 1; return o.copy(H.eye).addScaledVector(H.dir, clamp(k, 0.05, 3)); }
  /** La cámara ya está donde tiene que estar. */
  get puesta() { const m = this.paso?.marco; return !!m && !this.nueva && this.foco.distanceTo(this.meta(m)) < 0.05; }

  // ------------------------------------------------------------------ un paso
  before(c: Command): { c: Command; hints: Hint[] } {
    const H = this.H, h = H.h, p = h.player, quieta = { ...c, x: 0, z: 0, sprint: false, walk: false, jump: false, interact: false, action: false, spin: 0, baja: false }; const der = c.aim && !this.ap; this.ap = c.aim;
    if (p.s.mode !== 'ground' || c.view || (der && !H.held && !H.busy)) { H.leave(); return { c: quieta, hints: [] }; }
    const P = this.q!.paso(); if (P) { this.paso = P; if (this.nada) this.hizo = true; this.nada = 0; } else { if (!H.busy && !this.vuelos.length) this.nada += STEP; if (!this.paso) { H.leave(); H.pop(this.q!.nada(), false); return { c: quieta, hints: [] }; } if (this.nada > (this.hizo ? 1.9 : 2.6)) { H.leave(); return { c: quieta, hints: [] }; } }
    // A y D pasan a lo de al lado, si lo hay
    const lado = Math.abs(c.lado ?? 0) > 0.5 ? Math.sign(c.lado!) : 0; if (lado && !this.lado && this.q!.cambia && !H.busy && !H.held) { this.q!.cambia(lado); h.audio.ui('hover'); } this.lado = lado;
    const a = this.paso!, dx = a.pies[0] - p.s.x, dz = a.pies[1] - p.s.z, l = Math.hypot(dx, dz); if (l > this.lejos - 0.004) this.quieto += STEP; else this.quieto = 0; this.lejos = l; if (l > 0.06 && this.quieto < 0.5) { const v = Math.min(1, l * 2 + 0.15) / l; quieta.x = dx * v; quieta.z = dz * v; } else if (l < 0.5) this.lejos = 9;
    p.face = Math.atan2(a.marco.f[0] - p.s.x, a.marco.f[2] - p.s.z);
    /* lo que se lleva ya no sirve para lo que toca: vuelve a su sitio */ { const o = H.held; if (P && o && !KINDS[o.kind].tool && !P.tira && !H.sockets.some((s) => this.vale(s.id) && s.takes.includes(o.kind))) { this.sobra += STEP; if (this.sobra > 0.3) { this.sobra = 0; this.toma = null; H.letGo(); this.vuelve(o); } } else this.sobra = 0; }
    // el cursor: pegado a lo que se frota, libre en lo demás
    const b = H.busy, pega = b?.t === 'point' && (b.o.mode === 'trazo' || b.o.mode === 'turn') && !b.o.libre; if (pega) { const q = this.pantalla(b.o.at(V())); this.x += (q.x - this.x) * 0.4; this.y += (q.y - this.y) * 0.4; } else if (c.abs) { this.x = c.abs.x; this.y = c.abs.y; } else { this.x += (c.aimX * 0.0024) / this.aspecto; this.y -= c.aimY * 0.0024; } this.x = clamp(this.x, -0.95, 0.95); this.y = clamp(this.y, -0.9, 0.8); this.apunta();
    const clic = c.action || c.interact, aprieta = c.hold || (c.ladeo ?? 0) > 0; this.herramienta(P);
    if (b) H.working({ ...c, hold: aprieta }); else { this.elige(); this.pulsa(clic, aprieta, der); } if (H.held) this.lleva(); this.vuela_(); H.tidy(); H.arms(); this.manos(); this.pinta(P); puntero.x = this.x; puntero.y = this.y; puntero.lleno = !!H.busy || !!H.held; puntero.activo = !!H.focus;
    return { c: quieta, hints: [] };
  }
  /** Lo que hace falta para este paso llega solo, y lo que sobra vuelve solo. */
  private herramienta(P: Paso | null) { const H = this.H; if (H.busy) return; const o = H.held, tengo = o && KINDS[o.kind].tool ? o.kind : null, quiere = P?.tool ?? null; if (tengo === quiere || (o && !tengo)) return; if (tengo) { H.letGo(); this.vuelve(o!); } else if (quiere) { const u = H.spare(quiere, (q) => !this.vuelos.some((v) => v.o === q)); if (u) { H.take(u, false); H.h.audio.cloth(0.6); } else { const v = this.vuelos.find((q) => q.o.kind === quiere); if (v) { this.vuelos = this.vuelos.filter((q) => q !== v); this.posa(v); H.take(v.o, false); } } } }
  private pulsa(clic: boolean, aprieta: boolean, der: boolean) {
    const H = this.H, f = H.focus, o = H.held, util = o && KINDS[o.kind].tool; if (this.toma) this.toma.t += STEP; if (o && !util) { if (der) { this.toma = null; this.suelta(null); return; } if (this.toma ? !aprieta : clic) { const q = this.toma; this.toma = null; if (q && !(q.t > 0.28 || Math.hypot(this.x - q.x, this.y - q.y) > 0.07)) { if (this.paso?.clic?.(o)) { if (H.held === o) H.held = null; } return; } this.suelta(f?.t === 'socket' ? f.o : null); } return; }
    if (!clic) return; if (!f) { H.h.audio.ui('hover'); return; } if (f.t === 'prop') { H.take(f.o); this.toma = this.paso?.pegajoso ? null : { x: this.x, y: this.y, t: 0 }; H.mudo(f.o); } else if (f.t === 'point' || f.t === 'handle') H.begin(f);
  }
  private suelta(s: Socket | null) { const H = this.H, o = H.letGo(); if (!o) return; if (s) { s.justo?.(); this.vuela(o, s, 0.16, 0.02); } else if (this.paso?.tira) { o.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true); } else { this.vuelve(o); H.h.audio.cloth(0.5); } }

  // ------------------------------------------------------------------ qué hay bajo el cursor
  private d(p: THREE.Vector3) { const H = this.H, a = V().subVectors(p, H.eye), d = a.dot(H.dir); return d < 0.08 || d > 3 ? Infinity : Math.sqrt(Math.max(0, a.lengthSq() - d * d)); }
  private vale(id: string) { return !!this.paso?.usa.test(id); }
  /** Todo lo que se puede tocar ahora. */
  private cosas() {
    const H = this.H, o = H.held, kind = o?.kind ?? null, util = !!kind && !!KINDS[kind].tool, L: { f: NonNullable<Hands['focus']>; p: THREE.Vector3; r: number }[] = []; if (this.nada) return L;
    if (kind && !util) { for (const s of H.sockets) if (!s.by && this.vale(s.id) && s.takes.includes(kind) && s.on() && !this.vuelos.some((v) => v.s === s)) L.push({ f: { t: 'socket', o: s }, p: s.at(V()), r: Math.max(s.r * 1.25, 0.15) }); return L; }
    for (const q of H.points) if (this.vale(q.id) && (q.tool === null || q.tool === kind) && q.on()) L.push({ f: { t: 'point', o: q }, p: q.at(V()), r: q.r * 1.35 + 0.02 });
    for (const q of H.handles) if (this.vale(q.id) && q.on()) L.push({ f: { t: 'handle', o: q }, p: q.at(q.v, V()), r: q.r });
    if (!util) for (const [n, q] of H.names) if (q.alive && this.vale(n) && !KINDS[q.kind].tool && !this.vuelos.some((v) => v.o === q) && ((s) => !s || !(s.locked?.() || this.vale(s.id)))(H.sockets.find((s) => s.by === q))) { const h = halfOf(q); L.push({ f: { t: 'prop', o: q }, p: q.pos.clone(), r: Math.max(h.x, h.y, h.z) * 0.9 + 0.025 }); } return L;
  }
  elige() { const H = this.H; let b = 1; H.focus = null; const L = this.cosas(); for (const q of L) { const e = this.d(q.p) / q.r; if (e < b) { b = e; H.focus = q.f; } } this.ronda(L); }
  /** Un aro tenue sobre cada cosa que responde: se ve qué hay que tocar sin leer nada. */
  private ronda(L: { f: NonNullable<Hands['focus']>; p: THREE.Vector3; r: number }[]) {
    const n = Math.min(12, L.length); while (this.anillos.length < n) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: aro(), color: '#fff3df', transparent: true, depthTest: false, depthWrite: false })); s.renderOrder = 30; this.anillos.push(s); this.H.h.fx.group.add(s); }
    this.anillos.forEach((s, i) => { const q = L[i]; s.visible = i < n && !this.H.busy && L[i].r < 1; if (!s.visible) return; if (!s.parent) this.H.h.fx.group.add(s); const f = this.H.focus?.o === q.f.o, k = 0.5 + 0.5 * Math.sin(this.t * 3.4 + i * 0.5), z = this.pos.distanceTo(q.p); s.position.copy(q.p); s.scale.setScalar((f ? 0.062 : 0.036 + 0.008 * k) * z); (s.material as THREE.SpriteMaterial).opacity = f ? 0.85 : 0.22 + 0.3 * k; });
  }

  // ------------------------------------------------------------------ llevar cosas
  private lleva() {
    const H = this.H, o = H.held!, k = KINDS[o.kind], f = H.busy ?? H.focus, W = V(), q = Q(); if (!o.alive) { H.held = null; return; } let e = 0.3;
    if (k.tool) { const p = f?.t === 'point' ? f.o : null; if (p) { if (p.pose) p.pose(W, q); else H.pose(p, p.at(V()), W, q, H.busy ? 0 : 0.05); e = H.busy ? 0.55 : 0.32; } else { const r = V(Math.cos(H.cam.yaw), 0, -Math.sin(H.cam.yaw)); W.copy(H.eye).addScaledVector(H.dir, clamp(H.ray(2) - 0.14, 0.3, 0.62)).addScaledVector(r, 0.07).addScaledVector(UP, -0.07); q.setFromAxisAngle(UP, H.cam.yaw + Math.PI).multiply(Q().setFromAxisAngle(V(1, 0, 0), H.cam.pitch * 0.8)); } }
    else { if (f?.t === 'socket') { f.o.at(W); f.o.quat(q); W.y += 0.045 + Math.sin(this.t * 4) * 0.004; e = 0.24; } else { const h = halfOf(o), d = H.ray(2.4), c = this.paso ? V(...this.paso.marco.f).sub(H.eye).dot(H.dir) : 0.7; W.copy(H.eye).addScaledVector(H.dir, clamp(d, 0.35, c + 0.35)); W.addScaledVector(H.dir, -0.05 - Math.max(h.x, h.z) * 0.5); W.y += h.y + 0.02; q.copy(H.recto); } }
    const a = o.pos.clone().lerp(W, e), b = o.quat.clone().slerp(q, e * 0.9); this.mueve(o, a, b);
  }
  private mueve(o: Prop, p: THREE.Vector3, q: THREE.Quaternion) { o.body.setTranslation(p, true); o.body.setRotation(q, true); o.body.setLinvel({ x: 0, y: 0, z: 0 }, true); o.body.setAngvel({ x: 0, y: 0, z: 0 }, true); }
  /** Algo va por el aire, a la vista, hasta su sitio. */
  vuela(o: Prop, s: Socket | null, d = 0.42, alto = 0.14, a?: { p: THREE.Vector3; q: THREE.Quaternion }, fin?: () => void) { if (this.vuelos.some((v) => v.o === o)) return; const was = this.H.sockets.find((q) => q.by === o); if (was) this.H.free(was, false); if (this.H.held === o) this.H.letGo(); this.H.mudo(o); o.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true); o.body.setGravityScale(0, true); this.vuelos.push({ o, a: o.pos.clone(), qa: o.quat.clone(), s, p: a?.p ?? V(), q: a?.q ?? Q(), t: 0, d, alto, fin }); }
  private vuelve(o: Prop) { const d = this.H.origen; this.H.origen = null; if (!o.alive) return; if (!d || d.o !== o) { o.body.setGravityScale(1, true); return; } if (d.s && !d.s.by && d.s.on()) this.vuela(o, d.s, 0.25, 0.04); else this.vuela(o, null, 0.25, 0.04, { p: d.p, q: d.q }); if (!this.on) { const v = this.vuelos.pop(); if (v) this.posa(v); } }
  private posa(v: Vuelo) { const o = v.o; if (!o.alive) return; if (v.s && !v.s.by) { this.H.mudo(o, false); this.H.seat(v.s, o, false); } else if (!v.s) { this.H.mudo(o, false); o.body.setGravityScale(1, true); this.mueve(o, v.p, v.q); o.pos.copy(v.p); o.quat.copy(v.q); } v.fin?.(); }
  private vuela_() { for (const v of [...this.vuelos]) { if (!v.o.alive) { this.vuelos = this.vuelos.filter((q) => q !== v); continue; } v.t = Math.min(1, v.t + STEP / v.d); const e = v.t * v.t * (3 - 2 * v.t); if (v.s) { v.s.at(v.p); v.s.quat(v.q); } const p = V().lerpVectors(v.a, v.p, e); p.y += Math.sin(e * Math.PI) * v.alto; this.mueve(v.o, p, Q().slerpQuaternions(v.qa, v.q, e)); if (v.t >= 1) { this.vuelos = this.vuelos.filter((q) => q !== v); this.posa(v); } } }
  /** La mano sigue al cursor también cuando no lleva nada. */
  private manos() { const H = this.H, s = H.h.p; if (H.busy || H.held) return; const a = V(), b = V(); if (this.paso?.manos) { const dos = this.paso.manos(a, b); s.handR = [a.x, a.y, a.z]; s.handL = dos ? [b.x, b.y, b.z] : null; return; } const d = clamp(H.ray(2) - 0.1, 0.3, 0.7), r = V(Math.cos(H.cam.yaw), 0, -Math.sin(H.cam.yaw)); a.copy(H.eye).addScaledVector(H.dir, d).addScaledVector(r, 0.085).addScaledVector(UP, -0.065); s.handR = [a.x, a.y, a.z]; }

  // ------------------------------------------------------------------ lo que se lee
  private pinta(P: Paso | null) {
    const H = this.H, a = this.paso!, f = H.busy ?? H.focus, o = H.held, F = this.q!.fases(), txt = (t: { label: string | (() => string) }) => (typeof t.label === 'function' ? t.label() : t.label); let etiqueta = ''; const T: Hint[] = [];
    if (f?.t === 'prop') etiqueta = H.nombre(f.o) ?? KINDS[f.o.kind].label; else if (f) etiqueta = txt(f.o as { label: string });
    if (P) { if (a.teclas) T.push(...a.teclas); else if (o && !KINDS[o.kind].tool) T.push({ key: 'click', text: this.toma ? 'Suelta encima' : 'Ponlo en su sitio' }); else if (f?.t === 'point') T.push({ key: f.o.mode === 'trazo' || f.o.mode === 'turn' ? (H.busy ? 'trazo' : 'hold') : 'click', text: f.o.prompt }); else if (f?.t === 'handle') T.push({ key: 'hold', text: 'Arrastra' }); else { const p = H.points.find((q) => this.vale(q.id) && q.on()); if (p) T.push({ key: p.mode === 'hold' ? 'click' : 'hold', text: p.prompt }); else T.push(H.handles.some((q) => this.vale(q.id) && q.on()) ? { key: 'hold', text: 'Arrastra' } : { key: 'click', text: 'Coger' }); } }
    this.vista = { oficio: this.q!.oficio, fases: F, i: P ? a.i : this.nada > 0.35 ? F.length : a.i, texto: P ? a.texto : this.nada > 0.35 ? (this.hizo || this.t > 4 ? 'Hecho' : this.q!.nada()) : a.texto, count: P ? a.count ?? '' : '', teclas: T, etiqueta, fin: !P && this.nada > 0.35, lados: !!this.q!.cambia, medida: P ? a.medida ?? null : null };
  }
}
let _aro: THREE.Texture | null = null;
function aro() { if (_aro) return _aro; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!; g.strokeStyle = '#fff'; g.lineWidth = 7; g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 9; g.beginPath(); g.arc(64, 64, 46, 0, 6.3); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 9, 0, 6.3); g.fill(); return (_aro = new THREE.CanvasTexture(c)); }
void G; void groups;
