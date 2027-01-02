import type { Ascensor } from './Ascensor';
import * as THREE from 'three/webgpu';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { org } from '../../org/org';
import { ui } from '../../game/state';
import { loadCast } from '../../world/assets';
import type { Marco3 } from '../../world/taller';
import { Actor, Gesture, PEOPLE } from '../Cast';
import type { Op } from '../Flow';
import type { CentroV } from '../hands/Centro';
import { puntero } from '../hands/Centro';
import type { Hint, Meter, Stage } from '../Stage';
import type { Command, P3 } from '../../player/PlayerController';
import type { PersonId } from '../../org/catalog';
import { interior } from './Interior';
import { Obra } from './Obra';
import type { RAPIER } from '../../physics/Physics';
import type { Salas } from './Salas';
import type { Cosa } from '../mundo/Calle';

const _a = new THREE.Vector3(), _ray = new THREE.Raycaster(), _p = new THREE.Vector2(), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Lo que se sabe de un local desde la calle. */
export interface Ficha { id: string; nombre: string; rotulo: string; que: string; /** horas de apertura; si cierra antes de abrir, cierra de madrugada */ abre: [number, number]; /** centro de la fachada y hacia dónde mira */ x: number; z: number; yaw: number; ancho: number; /** a cuánto de su pared izquierda queda la puerta, por dentro */ umbral?: number; /** en las fachadas estrechas, a qué lado queda la puerta */ lado?: number; /** color de la portada, del marco y de la luz */ tinte: [number, number, number]; icono: string; musica: string; /** cuánta gente se oye */ rumor: number; /** no tiene puerta a la calle: se llega desde otro local */ oculta?: boolean; hace: (S: Salas) => Sala }

/** Un sitio en el que alguien puede estar un rato. */
export interface Hueco { u: number; v: number; yaw: number; sienta?: boolean; /** altura a la que se sienta, si no es una silla */ y?: number; postura?: Gesture; gestos?: Gesture[]; de?: Persona | null; /** baila ahí */ baila?: boolean; mira?: [number, number] }
export interface Persona { a: Actor; nombre: string; oficio: string; fija: boolean; h: Hueco | null; t: number; va: boolean; ritmo: number; /** está con un recado */ ocupado?: boolean; /** lo que lleva en las manos */ manos?: THREE.Object3D | null }

/** Algo que se puede tocar en una mesa centrada. */
export interface Zona { id: string; label: string; c: P3; r: number; on?: () => boolean }
/** Una actividad con la cámara puesta: el ratón señala y un clic hace. */
export abstract class Mesa {
  t = 0; x = 0; y = 0; foco: Zona | null = null; /** la mano del jugador ocupa la mesa */ on = false; /** quien se cruce entre los ojos y la mesa no se dibuja */ despeja = true; protected ray = new THREE.Ray(); private cam: THREE.PerspectiveCamera | null = null;
  constructor(public S: Sala, public oficio: string, public pies: [number, number, number], public label: string) {}
  /** dónde va la cámara y a dónde mira */ abstract toma(): { p: P3; f: P3; fov: number };
  abstract zonas(): Zona[]; abstract texto(): string; abstract clic(z: Zona | null, p: THREE.Ray): void;
  teclas(): Hint[] { return []; } cuenta() { return ''; } medida(): Meter | null { return null; } fases(): [string[], number] { return [[], 0]; }
  manda(_c: Command) {} tick(_dt: number) {} empieza() {} acaba() {} disponible() { return true; }
  /** Lo que se señala, si no basta con las zonas redondas. */
  apunta(r: THREE.Ray): Zona | null { let m = 1e9, z: Zona | null = null; for (const q of this.zonas()) { if (q.on && !q.on()) continue; const d = r.distanceToPoint(_a.set(...q.c)) / q.r; if (d < 1 && d < m) { m = d; z = q; } } return z; }
  private ap = false;
  paso(c: Command) {
    const g = this.S.g; if (c.abs) { this.x = c.abs.x; this.y = c.abs.y; } else { const k = 1 / Math.max(420, innerHeight * 0.55); this.x = THREE.MathUtils.clamp(this.x + c.aimX * k, -1, 1); this.y = THREE.MathUtils.clamp(this.y - c.aimY * k * 1.5, -1, 1); }
    if (this.cam) { _ray.setFromCamera(_p.set(this.x, this.y), this.cam); this.ray.copy(_ray.ray); this.foco = this.apunta(this.ray); } const clic = c.hold && !this.ap; this.ap = c.hold; puntero.x = this.x; puntero.y = this.y; puntero.activo = !!this.foco; puntero.lleno = c.hold; if (clic) { this.clic(this.foco, this.ray); void g; } this.manda(c);
  }
  camara(cam: THREE.PerspectiveCamera) { this.cam = cam; const q = this.toma(); cam.position.set(...q.p); cam.up.set(0, 1, 0); cam.lookAt(...q.f); const f = q.fov * (cam.aspect < 1.5 ? Math.min(1.35, 1.5 / cam.aspect) : 1); if (Math.abs(cam.fov - f) > 0.01) { cam.fov = f; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); }
  vista(): CentroV { const [F, i] = this.fases(); return { oficio: this.oficio, fases: F, i, texto: this.texto(), count: this.cuenta(), teclas: this.teclas(), etiqueta: this.foco?.label ?? '', fin: false, lados: false, medida: this.medida() }; }
  /** Del plano del local al mundo. */ protected lugar(u: number, y: number, v: number): P3 { const [x, z] = this.S.k.a(u, v); return [x, y, z]; }
}

const MODELOS = new Map<string, Promise<{ scene: THREE.Group; tex: Record<string, THREE.Texture> }>>();
/** Un interior al que se entra por una puerta de la calle: su obra, su gente y lo que se puede hacer dentro. */
export abstract class Sala {
  k: Obra; group = new THREE.Group(); gente: Persona[] = []; huecos: Hueco[] = []; mesas: Mesa[] = []; mesa: Mesa | null = null; /** donde se aparece al entrar */ entrada: [number, number, number] = [0, 0, Math.PI]; t = 0; protected viva = true; /** se ve y se mueve */ despierta = true; /** ya ha llegado su gente */ poblada = false; va: Promise<void> | null = null; /** lo que se puede tocar dentro */ suyas: Cosa[] = []; /** el ascensor, si lo hay */ lift: Ascensor | null = null; /** cómo se oye */ eco: 'tienda' | 'nave' | 'cuarto' = 'tienda';
  constructor(public S: Salas, L: Omit<Marco3, 'x' | 'z' | 'yaw'>) { this.k = new Obra({ ...L, ...S.solar(), yaw: 0 }); }
  /** lo que se lleva en la cartera */ get plata() { return Math.max(0, Math.floor(org.get().money)); }
  get g() { return this.S.f.g; } get h(): Stage { return this.S.f.h; } get audio() { return this.g.audio; } get yo() { return this.g.player.s; }
  /** Levantar el local. */ abstract obra(): Generator<void>;
  /** Quién hay dentro. */ abstract puebla(): Promise<void>;
  /** el pulso de la música, para quien baila */ get compas() { return this.audio.compas(60 / 128) ?? (this.t * 128) / 60; }
  tick(_dt: number) {} pinta(_dt: number) {} /** lo que pasa al entrar quien juega */ llega() {} sale() {}
  xz(u: number, v: number) { const [x, z] = this.k.a(u, v); return { x, z }; }
  pon(u: number, v: number, r: number, label: string | (() => string), f: () => void) { const p = this.xz(u, v); this.suyas.push({ at: () => (this.mesa ? null : p), r, label: typeof label === 'string' ? () => label : label, f }); }
  dice(p: Persona | null, text: string, ops: Op[]) { this.S.c.dice(p?.nombre ?? this.S.nombre, p?.oficio ?? '', text, ops, p?.a ?? null); }
  cierra() { this.S.f.cierra(); } pop(t: string, bien = true) { this.h.hands.pop(t, bien); }
  /** Sentarse a una actividad. */
  sienta(m: Mesa) { if (this.mesa || !m.disponible()) return; this.S.sienta(m); }

  // ------------------------------------------------------------------ gente
  async trae(asset: string, nombre: string, oficio: string, u: number, v: number, yaw: number, fija = true, o: { tinte?: number; pelo?: number; gestos?: Gesture[]; postura?: Gesture; barba?: number } = {}) {
    let p = MODELOS.get(asset); if (!p) MODELOS.set(asset, (p = loadCast(asset))); const { scene, tex } = await p; if (!this.viva) return null; const a = new Actor(asset, clone(scene) as THREE.Group, tex, this.g.ph, o.pelo ?? PEOPLE[asset as PersonId]?.hair ?? 0.6); if (o.tinte !== undefined) { const c = new THREE.Color(o.tinte); a.fx.dye(c.r, c.g, c.b, true); } if (o.barba) a.fx.vello(new THREE.Color(0x1c1410), 0, o.barba, 0); a.suelo = false; a.model.root.visible = this.despierta; const q = this.xz(u, v); a.put(q.x, 0, q.z, yaw); interior.viste(a.model.root); this.g.view.scene.add(a.model.root); const P: Persona = { a, nombre, oficio, fija, h: null, t: 1 + Math.random() * 6, va: false, ritmo: 0.85 + Math.random() * 0.3 }; a.paso = P.ritmo; if (fija) { P.h = { u, v, yaw, gestos: o.gestos ?? ['asiente', 'explica', 'junta'] }; a.postura = o.postura ?? 'junta'; a.watch({ x: q.x + Math.sin(yaw) * 3, z: q.z + Math.cos(yaw) * 3 }); } this.gente.push(P); return P;
  }
  /** Alguien del local va a un sitio a hacer algo y avisa al llegar. Si el camino se le hace largo, llega igual: nada se queda esperando. */
  recado(p: Persona | null, u: number, v: number, al: () => void, mira?: [number, number]) { if (!p) { al(); return; } const q = this.xz(u, v); p.a.sentado = false; p.a.postura = ''; p.a.watch(null); let hecho = false; const d = Math.hypot(q.x - p.a.s.x, q.z - p.a.s.z), fin = () => { if (hecho || !this.viva) return; hecho = true; p.a.para(); if (Math.hypot(q.x - p.a.s.x, q.z - p.a.s.z) > 0.6) { p.a.s.x = q.x; p.a.s.z = q.z; } if (mira) p.a.watch(this.xz(...mira)); al(); }; this.plazos.push({ t: 3 + d * 1.5, f: fin }); if (d < 0.35) { fin(); return; } p.a.ruta(this.S.nav.ruta(p.a.s, q), false, fin); }
  private plazos: { t: number; f: () => void }[] = [];
  /** Dentro de un rato, si el local sigue abierto. */
  luego(t: number, f: () => void) { this.plazos.push({ t, f }); }
  /** Gente que va de un sitio a otro: cada cual ocupa un hueco un rato y luego busca otro. */
  async clientela(assets: string[], n: number) { for (let i = 0; i < n; i++) { const libres = this.huecos.filter((h) => !h.de); if (!libres.length) return; const h = libres[Math.floor(Math.random() * libres.length)], p = await this.trae(assets[i % assets.length], '', 'Cliente', h.u, h.v, h.yaw, false); if (!p) return; this.ocupa(p, h); this.asienta(p); p.a.s.sentado = h.sienta ? 1 : 0; p.t = 4 + Math.random() * 34; } }
  private ocupa(p: Persona, h: Hueco) { if (p.h) p.h.de = null; p.h = h; h.de = p; }
  private asienta(p: Persona) { const h = p.h!, q = this.xz(h.u, h.v); p.va = false; p.a.para(); p.a.s.x = q.x; p.a.s.z = q.z; p.a.s.yaw = h.yaw; p.a.s.y = h.y ?? 0; p.a.sentado = !!h.sienta; p.a.postura = h.postura ?? ''; p.a.baile = h.baila ? { t: 0, k: Math.floor(Math.random() * 12) } : null; p.a.rumbo = h.yaw; p.a.watch(h.mira ? this.xz(...h.mira) : { x: q.x + Math.sin(h.yaw) * 3, z: q.z + Math.cos(h.yaw) * 3 }); }
  /** Mueve a la gente del local. */
  vive(dt: number) {
    for (let i = this.plazos.length - 1; i >= 0; i--) if ((this.plazos[i].t -= dt) <= 0) { const q = this.plazos.splice(i, 1)[0]; q.f(); }
    Actor.entorno = this.gente.filter((p) => p.va || !p.a.s.sentado).map((p) => p.a.s); Actor.entorno.push(this.yo);
    for (const p of this.gente) { const a = p.a; if (!a.visible) continue; if (a.baile) a.baile.t = this.compas + (a.baile.k % 3) * 0.04; a.tick(dt, this.yo); if (a.golpe.activo) continue; p.t -= dt;
      if (p.fija) { if (p.t <= 0 && !a.hablando && !a.busy) { p.t = 5 + Math.random() * 9; const g = p.h?.gestos; if (g?.length && !p.ocupado) a.gesture(g[Math.floor(Math.random() * g.length)], 2.2); } continue; }
      if (p.va) { if (!a.busy) { const q = this.xz(p.h!.u, p.h!.v), e = wrap(p.h!.yaw - a.s.yaw); if (Math.hypot(q.x - a.s.x, q.z - a.s.z) > 0.5) { a.ruta(this.S.nav.ruta(a.s, q)); if ((p.t -= 1) < -9) { this.asienta(p); } continue; } a.s.x += (q.x - a.s.x) * Math.min(1, dt * 5); a.s.z += (q.z - a.s.z) * Math.min(1, dt * 5); a.watch({ x: a.s.x + Math.sin(p.h!.yaw) * 3, z: a.s.z + Math.cos(p.h!.yaw) * 3 }); if (Math.abs(e) < 0.15) { this.asienta(p); p.t = 14 + Math.random() * 40; } } continue; }
      if (p.h?.sienta && p.h.y && (a.s.sentado ?? 0) < 0.05 && !a.sentado) a.s.y = 0;
      if (p.t <= 0 && !a.hablando) { const g = p.h?.gestos; if (Math.random() < (p.h?.baila ? 0.8 : 0.55) && p.h?.baila) p.t = 6 + Math.random() * 12; else if (Math.random() < 0.55 && g?.length) { a.gesture(g[Math.floor(Math.random() * g.length)], 1.8 + Math.random()); p.t = 3 + Math.random() * 7; } else { const L = this.huecos.filter((h) => !h.de); if (!L.length) { p.t = 8; continue; } const h = L[Math.floor(Math.random() * L.length)]; this.ocupa(p, h); a.sentado = false; a.baile = null; a.postura = ''; a.watch(null); a.s.y = 0; p.va = true; p.t = 0; a.ruta(this.S.nav.ruta(a.s, this.xz(h.u, h.v))); } }
    }
  }
  /** Está entre los ojos y la mesa, o pegado a la cámara. */
  private estorba(c: THREE.Vector3, [x, , z]: P3, s: { x: number; z: number }) { const dx = x - c.x, dz = z - c.z, L = Math.hypot(dx, dz) || 1, k = this.mesa!.despeja ? Math.max(0, Math.min(0.8 * L, ((s.x - c.x) * dx + (s.z - c.z) * dz) / L)) / L : 0; return Math.hypot(s.x - c.x - dx * k, s.z - c.z - dz * k) < 0.8; }
  dibuja(dt: number) { const c = this.g.view.camera.position, T = this.mesa?.toma().f, suya = (this.mesa as { persona?: Persona | null } | null)?.persona; for (const p of this.gente) { { const o = p.manos, s = p.a.s; if (o && !p.a.golpe.activo) { const q = Math.sin(s.yaw), e = Math.cos(s.yaw); if (!o.parent) this.group.add(o); o.position.set(s.x + q * 0.36 - e * 0.1, s.y + 1.13, s.z + e * 0.36 + q * 0.1); o.rotation.y = s.yaw; s.handR = [o.position.x - e * 0.04, o.position.y - 0.03, o.position.z + q * 0.04]; } } p.a.draw(dt, 1); /* nadie tapa la mesa en la que se juega */ if (T && p !== suya && this.estorba(c, T, p.a.s)) p.a.model.root.visible = false; } this.pinta(dt); }
  private propios: RAPIER.RigidBody[] = [];
  /** Un estorbo que puede quitarse: una cuerda, una verja. */
  solido(x: number, y: number, z: number, a: number, b: number, c: number) { const q = this.g.ph.addSolid([x, y, z], [a, b, c]); q.setEnabled(this.despierta); this.propios.push(q); return q; }
  sinSolido(q: RAPIER.RigidBody) { const i = this.propios.indexOf(q); if (i >= 0) { this.propios.splice(i, 1); this.g.ph.world.removeRigidBody(q); } }
  /** Cuando nadie mira, el local se queda como está y no gasta nada; al volver, sigue por donde iba. */
  duerme(si: boolean) { this.despierta = !si; this.group.visible = !si; for (const p of this.gente) { p.a.model.root.visible = !si; if (p.a.prop && si) p.a.prop.visible = false; p.a.cuerpo.setEnabled(!si); } for (const q of this.propios) q.setEnabled(!si); }
  quita() { this.viva = false; for (const q of [...this.propios]) this.sinSolido(q); for (const p of this.gente) { p.a.hide(); p.a.model.root.visible = false; p.a.model.root.removeFromParent(); p.a.prop?.removeFromParent(); this.g.ph.world.removeRigidBody(p.a.cuerpo); } this.gente = []; this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.userData.propia !== false) m.geometry.dispose(); }); }
  /** Hay algo encima de la pantalla y no se puede tocar nada. */ get tapado() { const u = ui.get(); return !!u.dialogo || u.phone || u.bolsa; }
}
