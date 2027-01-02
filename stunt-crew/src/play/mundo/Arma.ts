import { FOGONAZO } from '../../render/bombilla';
import * as THREE from 'three/webgpu';
import type { Game } from '../../game/Game';
import { ui } from '../../game/state';
import { gasta, lleva, org, util } from '../../org/org';
import { G, RAPIER, groups } from '../../physics/Physics';
import type { Palma } from '../../player/CrewModel';
import type { Command, P3 } from '../../player/PlayerController';
import { sat, smooth } from '../../player/pose';
import type { Actor } from '../Cast';
import type { Zona } from '../Cuerpo';
import { halo } from '../base/Modulo';
import { Restos, Sup } from './Restos';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), CARGADOR = () => (util('cargador_xl') ? 24 : 17), DT = 1 / 60, _d = V(), _r = V(), _u = V(), _p = V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), UP = V(0, 1, 0), X = V(1, 0, 0), Z = V(0, 0, 1);
export interface Impacto { p: THREE.Vector3; n: THREE.Vector3; dir: THREE.Vector3; body: number | null; sup?: Sup; actor?: Actor; zona?: Zona; lado?: 1 | -1 }
/** tramo de una animación: 0 antes de `a`, 1 después de `b` */
const tr = (u: number, a: number, b: number) => smooth(sat((u - a) / (b - a)));
/** Un muelle amortiguado. */
class Muelle { x = 0; v = 0; constructor(private k: number, private c: number) {} da(v: number) { this.v += v; } paso(dt: number, a = 0) { this.v += ((a - this.x) * this.k - this.v * this.c) * dt; this.x += this.v * dt; return this.x; } cero() { this.x = this.v = 0; } }
const ACABADO: Record<string, [number, number, number]> = { arena: [0x8d7a5c, 0.62, 0.35], plata: [0xa9adb0, 0.34, 0.95], bronce: [0x7d5f36, 0.42, 0.9] }; const pinturas = new Map<string, THREE.Material>();
/** El acabado de la corredera: se cambia el material entero y se guarda el de serie. */
export function acaba(o: THREE.Object3D, k: string, salvo?: THREE.Object3D) { const paso = (q: THREE.Object3D) => { if (q === salvo) return; const m = q as THREE.Mesh; if (m.isMesh) { m.userData.serie ??= m.material; const A = ACABADO[k]; if (A && !pinturas.has(k)) pinturas.set(k, new THREE.MeshStandardNodeMaterial({ color: A[0], roughness: A[1], metalness: A[2] })); m.material = A ? pinturas.get(k)! : m.userData.serie; } q.children.forEach(paso); }; paso(o); }
const _e = new THREE.Euler(), MEDIA = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI);
export type Mano = 'guardada' | 'saca' | 'lista' | 'guarda' | 'recarga';

/** Lo que se lleva en la mano por la calle: la pistola o la linterna. Se apunta con la cámara y con nada más: no hay ayuda ni objetivo fijado.
 *  Todo ficción: los gestos son de cine, no un manual. */
export class Arma {
  g = new THREE.Group(); private cuerpo: THREE.Object3D; private corredera: THREE.Object3D; private cargador: THREE.Object3D; private nuevo: THREE.Object3D; private linterna: THREE.Object3D; private llama: THREE.Sprite; private destello = FOGONAZO; private saca = 0; private cual: 'glock' | 'linterna' | '' = ''; apunta = 0; private tenso = 0; private frio = 0; private atras = 0; recarga = 0; private vacio = false; private seco = 0; private puesto_ = ''; private mirilla: THREE.Object3D; private salto = 0; restos: Restos; gatillo = 0;
  private kb = new Muelle(420, 26); private kp = new Muelle(330, 21); private kr = new Muelle(260, 18); /** subir el arma: arranca despacio y llega sin pasarse */ private ka = new Muelle(150, 24.5); private sube = 0; private vuelve = 0; private yaw0 = 0; private pit0 = 0; private lagY = 0; private lagP = 0; private pared = 0; private alto = 0; private antesOn = false; private t = 0; /** el cuerpo que empuña: dónde está y hacia dónde mira en este fotograma */ private c0 = { x: 0, y: 0, z: 0, yaw: 0, agacha: 0 }; /** se está apuntando: la vista tiene que ir a las miras */ ojea = false;
  // desde los ojos: lo que pesa el arma. Cada eje es un muelle que llega tarde y se asienta solo
  private vg = new Muelle(118, 15); private vp = new Muelle(118, 15); private vx = new Muelle(90, 12.5); private vy = new Muelle(95, 12.5); private vz = new Muelle(95, 13); private ap = 0; private corre = 0; private ve = false;
  private P: { L: Palma; R: Palma } = { L: { n: V(), u: V(), curl: 0.8, k: 0 }, R: { n: V(), u: V(), curl: 0.85, k: 0 } };
  /** a quién se le puede dar */ gente: () => Actor[] = () => [];
  /** alguien o algo ha recibido un tiro */ onTiro: (i: Impacto | null) => void = () => {};
  constructor(private game: Game, private foco: THREE.SpotLight) {
    const S = game.studio, w = (this.cuerpo = S.make('glock')); this.corredera = S.make('glock_corredera'); this.cargador = S.make('glock_cargador'); this.nuevo = S.make('glock_cargador'); this.nuevo.visible = false; this.mirilla = S.make('mira'); const b = new THREE.Box3().setFromObject(this.corredera); this.mirilla.position.set(0, b.max.y - 0.007, b.min.z + 0.055); this.corredera.add(this.mirilla); w.add(this.corredera, this.cargador); this.linterna = S.make('linterna'); this.g.add(w, this.linterna); this.llama = halo('#ffd49a', 0.001); this.llama.position.set(0, 0.056, 0.2); w.add(this.llama); this.g.visible = false; game.view.scene.add(this.g, this.nuevo, this.destello); this.restos = new Restos(game);
  }
  /** Los accesorios que se han comprado se ven en la pistola. */
  private viste() {
    const s = org.get(), k = [s.acabado, util('mira'), util('cargador_xl')].join(); if (k === this.puesto_) return; this.puesto_ = k; this.mirilla.visible = !!util('mira'); acaba(this.corredera, s.acabado, this.mirilla);
    for (const c of [this.cargador, this.nuevo]) { const e = util('cargador_xl') ? 1.28 : 1; c.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.computeBoundingBox(); const t = m.geometry.boundingBox!.max.y; m.scale.y = e; m.position.y = t * (1 - e); }); }
  }
  /** Lo que hay equipado en la bolsa. */
  get mano() { const s = org.get(), b = s.bolsa[s.mano]; return b?.id === 'glock' || b?.id === 'linterna' ? b.id : ''; }
  get armado() { return this.cual === 'glock' && this.saca > 0.5; }
  get listo() { return this.armado && this.saca > 0.97 && !this.recarga; }
  get estado(): Mano { return !this.cual || !this.saca ? 'guardada' : this.recarga ? 'recarga' : this.saca >= 1 ? 'lista' : this.mano === this.cual ? 'saca' : 'guarda'; }

  /** Antes del cuerpo: se queda con el gatillo y con la mirilla. */
  antes(c: Command, puede: boolean): Command {
    this.ojea = false; const want = puede ? this.mano : '', j = this.game, agil = util('funda') ? 1.67 : 1; this.t += DT; this.viste();
    if (want !== this.cual) { if (this.saca >= 1 && this.cual === 'glock') { j.audio.cloth(1); this.fuera = false; } this.recarga = 0; this.nuevo.visible = false; const was = this.saca; this.saca = Math.max(0, this.saca - DT / (this.cual === 'glock' ? 0.52 / agil : 0.26)); if (this.cual === 'glock' && was > 0.24 && this.saca <= 0.24) j.audio.arma('funda'); if (!this.saca) { this.cual = want; if (want) j.audio.cloth(1.2); } }
    else if (this.cual) { const was = this.saca; this.saca = Math.min(1, this.saca + DT / (this.cual === 'glock' ? 0.58 / agil : 0.3)); if (this.cual === 'glock' && was < 0.3 && this.saca >= 0.3) j.audio.arma('saca'); }
    if (this.cual !== 'glock' || !puede) { if (this.tenso && !j.shoot!.h.hands.on && !j.primera) j.player.face = null; this.tenso = 0; this.apunta += (0 - this.apunta) * 0.2; j.cam.aim = this.apunta; return c; }
    const aim = c.aim && !this.recarga && this.saca > 0.35; this.ojea = aim; if (c.action || aim) this.tenso = aim ? 0.45 : 1.1; else this.tenso = Math.max(0, this.tenso - DT);
    // la mira sube y baja con inercia, sin saltos: llega antes de lo que se va
    this.apunta += ((aim ? 1 : 0) - this.apunta) * (aim ? 0.15 : 0.11); if (this.apunta < 0.002) this.apunta = 0; j.cam.aim = this.apunta; j.cam.lupa = util('mira') ? 7 : 0; this.frio -= DT; this.atras *= 0.7; this.seco -= DT; this.gatillo *= 0.8;
    const sb = this.sube * 0.34; this.sube -= sb; j.cam.pitch -= sb; this.vuelve += sb * 0.55; const vb = this.frio > 0 ? 0 : this.vuelve * 0.07; this.vuelve -= vb; j.cam.pitch += vb;
    if (this.tenso > 0 || this.recarga) j.player.face = Math.atan2(Math.sin(j.cam.yaw + Math.PI), Math.cos(j.cam.yaw + Math.PI)); else if (!j.shoot!.h.hands.on && !j.primera) j.player.face = null;
    if (c.quarter && !this.recarga && this.saca > 0.9 && org.get().balas < CARGADOR()) this.recargar(); if (this.recarga) this.pasosRecarga();
    if (c.action && this.listo && this.frio <= 0) { this.gatillo = 1; if (org.get().balas > 0) this.fuego(); else if (this.seco <= 0) { this.seco = 0.3; j.audio.arma('seco'); if (lleva('cargador')) this.recargar(); else j.shoot!.h.hands.pop('Sin cargadores', false); } }
    return { ...c, action: false, hold: false, quarter: false, sprint: c.sprint && !this.tenso && !this.recarga };
  }
  private fuera = false;
  /** Con la recámara vacía hay un gesto más. El cargador se gasta cuando entra: si se guarda antes, no se pierde. */
  private recargar() { if (!lleva('cargador')) { if (this.seco <= 0) { this.seco = 1; this.game.audio.arma('seco'); this.game.shoot!.h.hands.pop('Sin cargadores', false); } return; } this.vacio = !org.get().balas; this.recarga = 1; this.fuera = false; this.game.audio.cloth(0.8); }
  private pasosRecarga() {
    const A = this.game.audio, was = 1 - this.recarga; this.recarga = Math.max(0, this.recarga - DT / (this.vacio ? 2.15 : 1.7)); const u = 1 - this.recarga, pasa = (k: number) => was < k && u >= k;
    if (pasa(0.13)) { this.fuera = true; A.arma('suelta'); const v = _u.set(0, -1, -0.15).transformDirection(this.cuerpo.matrixWorld).multiplyScalar(0.9); v.x += this.game.player.s.vx; v.z += this.game.player.s.vz; this.restos.cargador(this.cargador, v.clone()); } if (pasa(0.27)) A.cloth(1.3); if (pasa(0.4)) A.arma('coge');
    if (pasa(0.62)) { this.fuera = false; A.arma('mete'); this.kp.da(1.6); this.kb.da(-0.25); gasta('cargador'); org.set({ balas: CARGADOR() }); } if (this.vacio && pasa(0.79)) A.arma('tira'); if (this.vacio && pasa(0.86)) { A.arma('corre'); this.atras = 1; this.kp.da(-1.2); } if (!this.recarga) this.fuera = false;
  }
  private fuego() {
    const j = this.game, cam = j.view.camera, S = j.player.s, libre = 1 - this.apunta, K = util('cachas') ? 0.7 : 1; org.set({ balas: org.get().balas - 1 }); this.frio = 0.135; this.atras = 1; this.salto = 1; this.kb.da((1.15 + libre * 0.3) * K); this.kp.da((4.2 + libre * 1.8 + Math.random()) * K); this.kr.da((Math.random() - 0.35) * 3.2 * K); j.cam.shake(0.07 + 0.05 * libre); this.sube += (0.017 + Math.random() * 0.007 + libre * 0.006) * K; j.cam.yaw += (Math.random() - 0.42) * 0.007; j.audio.arma('tiro');
    this.llama.scale.setScalar((0.24 + Math.random() * 0.16) * (this.ve ? 0.62 : 1)); this.llama.material.rotation = Math.random() * 6; this.cuerpo.updateWorldMatrix(true, false); const boca = this.cuerpo.localToWorld(_p.set(0, 0.056, 0.2)); this.destello.position.copy(boca); this.destello.intensity = 9; j.shoot!.fx.smoke(boca.x, boca.y, boca.z, { n: 2, size: 0.12, spread: 0.03, rise: 0.3, life: 0.9, k: 0.2, dark: 0.5 });
    // el casquillo sale por la derecha, arriba y un poco atrás
    const v = _r.set(-1.7 - Math.random() * 0.6, 1.5 + Math.random() * 0.7, -0.45 + Math.random() * 0.4).applyQuaternion(this.g.quaternion).clone(); v.x += S.vx; v.z += S.vz; this.restos.vaina(this.cuerpo.localToWorld(V(-0.018, 0.062, 0.035)), this.g.quaternion, v);
    const spread = (libre * 0.022 + Math.min(0.03, S.speed * 0.0045) + (this.ve ? 0 : Math.abs(this.kp.x) * 0.02)) * (util('mira') ? 0.65 : 1); cam.getWorldDirection(_d); /* la bala va por donde miran las miras */ if (this.ve && this.ap > 0.5) _d.lerp(_u.set(0, 0, 1).applyQuaternion(this.g.quaternion), (this.ap - 0.5) * 2); _d.x += (Math.random() - 0.5) * spread; _d.y += (Math.random() - 0.5) * spread; _d.z += (Math.random() - 0.5) * spread; _d.normalize(); const back = Math.max(0, _u.set(S.x, S.y + 1.4, S.z).sub(cam.position).dot(_d)), o = cam.position.clone().addScaledVector(_d, back), dir = _d.clone();
    const gente = this.gente(), suyos = new Set(gente.map((a) => a.cuerpo.handle)); const h = j.ph.world.castRayAndGetNormal(new RAPIER.Ray(o, dir), 130, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, groups(0xffff, G.WORLD | G.PROP | G.SOFT), undefined, j.player.body, (q) => !suyos.has(q.parent()?.handle ?? -1)); const lejos = h?.timeOfImpact ?? 130;
    let a: Actor | null = null, b: ReturnType<Actor['golpe']['blanco']> = null; for (const q of gente) { const r = q.golpe.blanco(o, dir, q.s, b?.t ?? lejos); if (r) { a = q; b = r; } } if (a && b) { const p = o.clone().addScaledVector(dir, b.t); this.onTiro({ p, n: dir.clone().negate(), dir, body: a.cuerpo.handle, actor: a, zona: b.zona, lado: b.lado }); return; }
    if (!h) { this.onTiro(null); return; } const p = o.clone().addScaledVector(dir, h.timeOfImpact), n = V(h.normal.x, h.normal.y, h.normal.z), rb = h.collider.parent(), q = rb?.isKinematic() ? { s: 'metal' as Sup, n: null, p: null } : this.restos.superficie(p, dir); if (rb?.isDynamic()) rb.applyImpulseAtPoint({ x: dir.x * 3, y: dir.y * 3 + 0.6, z: dir.z * 3 }, p, true); const P = q.p && q.p.distanceTo(p) < 0.5 ? q.p : p, N = q.n ?? n; if (!rb || rb.isFixed()) this.restos.marca(P, N, q.s); this.restos.salta(P, N, q.s); j.audio.impacto(q.s, P); this.onTiro({ p: P.clone(), n: N, dir, body: rb?.handle ?? null, sup: q.s });
  }
  /** Dónde va la mano y cómo mira lo que lleva. */
  despues(dt: number) {
    this.restos.paso(dt); this.salto *= 0.45; if (this.salto < 0.2) this.llama.scale.setScalar(0.0001); this.destello.intensity *= 0.55; if (this.destello.intensity < 0.05) this.destello.intensity = 0; if (this.game.primera) { if (this.saca > 0 && this.cual === 'glock') this.restos.prepara(this.g.position); return; } this.ve = false; const kb = this.kb.paso(dt), kp = this.kp.paso(dt), kr = this.kr.paso(dt);
    const on = this.saca > 0 && !!this.cual && this.game.player.s.mode !== 'seat'; this.g.visible = on; const foco = on && this.cual === 'linterna' && this.saca > 0.6; this.foco.intensity = foco ? 34 : 0; const j = this.game, s = j.player.s, crew = j.crew; this.c0.x = s.x; this.c0.y = s.y; this.c0.z = s.z; this.c0.yaw = s.yaw; this.c0.agacha = s.agacha;
    if (this.antesOn && !on) { s.handR = s.handL = null; crew.palma.R = crew.palma.L = null; } this.antesOn = on; if (!on) { this.nuevo.visible = false; this.arma_(false); return; }
    const pist = this.cual === 'glock', fp = j.shoot!.h.hands.on, fijo = this.tenso > 0 || this.recarga > 0 || fp, yaw = fijo ? j.cam.yaw + Math.PI : s.yaw, mirando = fijo || this.cual === 'linterna', pitch = mirando ? -j.cam.pitch : 0;
    this.alto = sat(this.ka.paso(dt, mirando ? 1 : 0)); const e = smooth(this.saca), k = pist ? this.alto * tr(this.saca, 0.42, 1) : this.alto * e, u = this.recarga ? 1 - this.recarga : 0, L = this.recarga ? tr(u, 0, 0.12) * (1 - tr(u, 0.88, 1)) : 0;
    // la pistola llega tarde a los giros de cámara, y respira
    const dy = Math.atan2(Math.sin(j.cam.yaw - this.yaw0), Math.cos(j.cam.yaw - this.yaw0)), dp = j.cam.pitch - this.pit0; this.yaw0 = j.cam.yaw; this.pit0 = j.cam.pitch; this.lagY += (Math.max(-0.09, Math.min(0.09, dy * 1.6)) - this.lagY) * 0.16; this.lagP += (Math.max(-0.07, Math.min(0.07, dp * 1.4)) - this.lagP) * 0.16; const suave = 1 - this.apunta * 0.75, paso = Math.sin(j.anim.phase * Math.PI * 4) * Math.min(1, s.speed / 3) * suave, aire = Math.sin(this.t * 1.7) * 0.0022 * suave;
    const f = _d.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)), r = _r.set(-Math.cos(yaw), 0, Math.sin(yaw)), ojo = fp ? j.shoot!.h.hands.eye.y : s.y + 1.52 - s.agacha * 0.26;
    // cerca de una pared se recoge, para no atravesarla
    let pega = 0; if (pist && k > 0.4) { const w = j.ph.world.castRay(new RAPIER.Ray({ x: s.x, y: ojo - 0.08, z: s.z }, f), 0.82, true, undefined, groups(G.PLAYER, G.WORLD)); if (w) pega = 1 - sat((w.timeOfImpact - 0.3) / 0.5); } this.pared += (pega - this.pared) * 0.18; const W = this.pared;
    const px = (fp ? 0.15 - this.apunta * 0.15 : this.cual === 'linterna' ? 0.24 : 0.14 - this.apunta * 0.06) + L * (fp ? -0.1 : 0.03), far = (fp ? 0.42 : 0.5) - L * (fp ? -0.05 : 0.12) - W * 0.24, low = (fp ? -0.15 + this.apunta * 0.104 : -0.12) - L * (fp ? -0.135 : 0.1) - W * 0.1;
    // sacar: de la cintura, por detrás de la cadera, hacia fuera y arriba
    const m = pist ? tr(this.saca, 0.2, 0.62) : e, bx = 0.17 + 0.13 * m, by = 0.99 - 0.12 * m + Math.sin(Math.min(1, m) * Math.PI) * 0.07, bz = -0.1 + 0.2 * m; let x = s.x + r.x * (bx * (1 - k) + px * k) + f.x * (bz * (1 - k) + far * k), z = s.z + r.z * (bx * (1 - k) + px * k) + f.z * (bz * (1 - k) + far * k), y = s.y + by * (1 - k) + (ojo + low - s.y + f.y * far) * k + (aire + paso * 0.009) * k; x += r.x * this.lagY * 0.12; z += r.z * this.lagY * 0.12; y += this.lagP * 0.1;
    this.g.position.set(x - f.x * kb, y + kp * 0.05, z - f.z * kb); const abajo = (1 - k) * (1.5 - 0.35 * m) - kp - L * (fp ? 0.42 : 0.28) + W * 0.95 + this.lagP * 0.5, giro = L * (u < 0.62 ? 0.62 : 0.62 - 0.35 * tr(u, 0.62, 0.72)) + kr * 0.6 * k; _u.copy(f).setY(f.y); const adel = V(f.x, f.y, f.z).multiplyScalar(Math.cos(abajo)).addScaledVector(UP, -Math.sin(abajo)).addScaledVector(r, this.lagY * 0.6).normalize(), izq = V().crossVectors(UP, adel).normalize(), arr = V().crossVectors(adel, izq); _m.makeBasis(izq, arr, adel); this.g.quaternion.setFromRotationMatrix(_m).multiply(_q.setFromAxisAngle(Z, giro)); this.g.updateMatrixWorld(true);
    if (pist) this.restos.prepara(this.g.position); this.remata(pist, k, u, L, f, r, fp, foco);
  }
  private remata(pist: boolean, k: number, u: number, L: number, f: THREE.Vector3, r: THREE.Vector3, fp: boolean, foco: boolean) {
    this.cuerpo.visible = pist && this.saca > 0.2; this.linterna.visible = !pist; const abierto = !pist ? 0 : (this.vacio && this.recarga > 0 ? (u < 0.86 ? (u > 0.79 ? 1 : 0.8) : 0) : !this.recarga && org.get().balas < 1 ? 0.8 : 0); this.corredera.position.z = -0.036 * Math.max(this.atras, abierto); this.cargador.visible = !this.fuera;
    this.manos(pist, k, u, L, f, r, fp); if (foco) { this.foco.position.copy(this.g.position).addScaledVector(f, 0.12); this.foco.target.position.copy(this.g.position).addScaledVector(f, 6); this.foco.target.updateMatrixWorld(); } this.arma_(pist);
  }
  /** Desde los ojos. Se llama en cada fotograma, con la cámara ya en su sitio: el arma se coloca respecto a la vista y las manos van detrás.
   *  Apuntando, la línea de las miras del modelo cae justo en el eje de la cámara: no hay nada pintado en pantalla. */
  visto(cam: THREE.PerspectiveCamera, dt: number, b: { x: number; y: number; z: number; yaw: number }) {
    const j = this.game, s = j.player.s, crew = j.crew, on = this.saca > 0 && !!this.cual && s.mode !== 'seat', pist = this.cual === 'glock', foco = on && !pist && this.saca > 0.6; this.g.visible = on; this.foco.intensity = foco ? 34 : 0; Object.assign(this.c0, b, { agacha: s.agacha });
    if (this.antesOn && !on) { s.handR = s.handL = null; crew.palma.R = crew.palma.L = null; } this.antesOn = on; j.anim.firme = on && this.saca > 0.3; const nuevo = !this.ve; this.ve = true; if (nuevo) { this.yaw0 = j.cam.yaw; this.pit0 = j.cam.pitch; this.ap = this.apunta; for (const m of [this.vg, this.vp, this.vx, this.vy, this.vz]) m.cero(); } if (!on) { this.nuevo.visible = false; this.arma_(false); return; }
    const h = Math.max(1e-3, Math.min(0.1, dt)), gy = Math.max(-7, Math.min(7, Math.atan2(Math.sin(j.cam.yaw - this.yaw0), Math.cos(j.cam.yaw - this.yaw0)) / h)), gp = Math.max(-5, Math.min(5, (j.cam.pitch - this.pit0) / h)); this.yaw0 = j.cam.yaw; this.pit0 = j.cam.pitch; this.ap += (this.apunta - this.ap) * (1 - Math.exp(-dt * 26)); const A = smooth(this.ap > 0.994 ? 1 : this.ap), libre = 1 - A, sy = Math.sin(j.cam.yaw), cy = Math.cos(j.cam.yaw);
    // inercia: al arrancar se queda atrás, al parar se adelanta un pelo y se asienta
    const lado = s.vx * cy - s.vz * sy, fr = -s.vx * sy - s.vz * cy, aire = s.mode === 'air' ? Math.max(-0.045, Math.min(0.045, -s.vy * 0.009)) : 0, n = Math.max(1, Math.ceil(h * 120)), q = h / n; let kb = 0, kp = 0, kr = 0; for (let i = 0; i < n; i++) { this.vg.paso(q, -gy * 0.0125); this.vp.paso(q, gp * 0.011); this.vx.paso(q, -lado * 0.0042); this.vy.paso(q, aire + j.cam.hunde * 0.55); this.vz.paso(q, -fr * 0.0046); kb = this.kb.paso(q); kp = this.kp.paso(q); kr = this.kr.paso(q); } const peso = 0.16 + 0.84 * libre;
    const cor = pist && s.mode === 'ground' && s.speed > 5 && !this.tenso && !this.recarga ? 1 : 0; this.corre += (cor - this.corre) * (1 - Math.exp(-dt * (cor ? 6 : 9))); const C = smooth(this.corre), u = this.recarga ? 1 - this.recarga : 0, L = this.recarga ? tr(u, 0, 0.14) * (1 - tr(u, 0.86, 1)) : 0;
    // el mismo paso que mueve las piernas y la cabeza
    const P = j.anim.phase * Math.PI * 2, w = j.cam.compas * peso * (1 + C * 1.5), bx = Math.sin(P - 0.35) * 0.0085 * w, by = (Math.cos(P * 2 - 1.1) * -0.0062 - 0.002) * w, br = Math.sin(P - 0.5) * 0.02 * w, res = Math.sin(this.t * 1.25 - 0.5) * 0.0019 * (0.35 + libre);
    const fw = V(0, 0, -1).applyQuaternion(cam.quaternion), rt = V(1, 0, 0).applyQuaternion(cam.quaternion), up = V(0, 1, 0).applyQuaternion(cam.quaternion); let pega = 0; if (pist) { const t = j.ph.world.castRay(new RAPIER.Ray(cam.position, fw), 0.86, true, undefined, groups(G.PLAYER, G.WORLD)); if (t) pega = 1 - sat((t.timeOfImpact - 0.34) / 0.5); } this.pared += (pega - this.pared) * (1 - Math.exp(-dt * 11)); const W = this.pared;
    // posturas: en la mano, en las miras, corriendo. Metros desde el ojo: derecha, arriba, adelante
    const mz = util('mira') ? this.mirilla.position.y + 0.0325 : 0.0753, e = pist ? tr(this.saca, 0.16, 1) : smooth(this.saca), m3 = (a: number, b: number, k: number) => a + (b - a) * k; let px = pist ? 0.105 : 0.17, py = pist ? -0.146 : -0.165, pz = pist ? 0.43 : 0.37, rp = pist ? 0.035 : 0, ry = pist ? 0.055 : 0, rr = pist ? -0.05 : 0;
    if (pist) { px = m3(px, 0.075, C); py = m3(py, -0.19, C); pz = m3(pz, 0.3, C); rp = m3(rp, -0.62, C); ry = m3(ry, 0.5, C); rr = m3(rr, 0.12, C); px = m3(px, 0, A); py = m3(py, -mz, A); pz = m3(pz, 0.4, A); rp *= libre; ry *= libre; rr *= libre; px = m3(px, 0.05, L); py = m3(py, -0.035, L); pz = m3(pz, 0.4, L); rp = m3(rp, 0.34, L); ry = m3(ry, 0.16, L); rr = m3(rr, -0.62 + 0.4 * tr(u, 0.64, 0.76) * +this.vacio, L); pz -= W * 0.17; py -= W * 0.03; rp += W * 0.85; rr -= W * 0.25; }
    // de la cadera a las manos: sale hacia fuera y sube girando
    const arco = Math.sin(Math.PI * e); px = m3(0.2, px, e) + arco * 0.035; py = m3(-0.56, py, e); pz = m3(0.06, pz, e); rp = m3(-1.15, rp, e); rr += arco * -0.18;
    const gira = this.vg.x * peso, cabe = this.vp.x * peso; px += bx + this.vx.x * peso + gira * 0.16 * libre; py += by + res * libre + this.vy.x * peso + cabe * 0.1 * libre + kp * 0.03 * (0.5 + 0.5 * libre); pz += this.vz.x * peso - kb * (0.75 + 0.25 * libre); rp += cabe + kp * (0.5 + 0.5 * libre) - by * 0.9; ry += gira + bx * 0.6; rr += br + kr * 0.5 - gira * 0.5 + lado * -0.004 * libre;
    // apuntando respira el conjunto entero, así las miras no se desalinean entre sí
    const vaga = A * (0.0011 + 0.0016 * j.cam.compas), g = this.g; g.position.copy(cam.position).addScaledVector(rt, px + Math.sin(this.t * 0.83) * vaga * pz).addScaledVector(up, py + Math.sin(this.t * 1.27 + 1) * vaga * pz).addScaledVector(fw, pz); _e.set(rp + Math.sin(this.t * 1.27 + 1) * vaga, ry - Math.sin(this.t * 0.83) * vaga, rr, 'YXZ'); g.quaternion.copy(cam.quaternion).multiply(_q.setFromEuler(_e)).multiply(MEDIA); g.updateMatrixWorld(true);
    this.remata(pist, e, u, L, fw, rt, true, foco);
  }
  /** La derecha empuña; la izquierda acompaña, va a por el cargador, lo mete y vuelve. */
  private manos(pist: boolean, k: number, u: number, L: number, f: THREE.Vector3, r: THREE.Vector3, fp: boolean) {
    const s = this.c0, crew = this.game.crew, ps = this.game.player.s, G_ = this.g, q = G_.quaternion, cy = Math.cos(-s.yaw), sy = Math.sin(-s.yaw), eje = (x: number, y: number, z: number) => V(x, y, z).applyQuaternion(q), cu = (v: THREE.Vector3) => V(v.x * cy + v.z * sy, v.y, -v.x * sy + v.z * cy), en = (x: number, y: number, z: number) => G_.localToWorld(V(x, y, z)), a3 = (v: THREE.Vector3): P3 => [v.x, v.y, v.z];
    if (!pist) { const p = G_.position; ps.handR = [p.x - f.x * 0.075 + r.x * 0.012, p.y - 0.045, p.z - f.z * 0.075 + r.z * 0.012]; crew.palma.R = crew.palma.L = null; if (!ui.get().phone) ps.handL = null; return; }
    const ir = tr(this.saca, 0.02, 0.2), cad = V(s.x + r.x * 0.2 - f.x * 0.1, s.y + 0.97, s.z + r.z * 0.2 - f.z * 0.1); const R = this.P.R; R.n.copy(cu(eje(0.92, 0, 0.36))); R.u.copy(cu(eje(0.28, -0.24, 1))); R.k = ir; R.curl = 1.32; R.indice = 0.72 + 0.1 * sat(this.kb.x * 30); R.pulgar = [cu(eje(1, 0.5, 0)), cu(eje(0.9, 0, 0.9))]; crew.palma.R = R; ps.handR = a3(cad.lerp(en(-0.046, -0.0025, -0.094), tr(this.saca, 0.08, 0.24)));
    // la izquierda
    const P = this.P.L, dos = k > 0.45 || this.recarga > 0, apoyo = en(0.074, 0.002, -0.0795); P.n.copy(cu(eje(-0.92, 0, -0.4))); P.u.copy(cu(eje(-0.4, -0.55, 0.75))); P.curl = 1.15; P.pulgar = [cu(eje(-0.1, 0.4, 0.9)), cu(eje(-0.25, 0.15, 1))]; P.k = sat((k - 0.45) * 3);
    if (this.recarga) {
      const cinto = V(s.x - r.x * 0.2 + f.x * 0.06, s.y + 0.98 - s.agacha * 0.3, s.z - r.z * 0.2 + f.z * 0.06), sep = 0.2 * (1 - tr(u, 0.48, 0.62)), base = en(0.004, -0.118 - sep, -0.03 - sep * 0.18), lleva_ = tr(u, 0.36, 0.52), baja = tr(u, 0.1, 0.26), vuelta = tr(u, 0.66, 0.78), M = this.nuevo; M.visible = u > 0.33 && u < 0.62;
      const mano = V().lerpVectors(apoyo, cinto, baja).lerp(base, lleva_); const tras = en(0.036, 0.034, -0.062 - 0.036 * tr(u, 0.79, 0.84) * (1 - tr(u, 0.86, 0.88))); if (this.vacio) { mano.lerp(tras, vuelta); mano.lerp(apoyo, tr(u, 0.88, 0.97)); } else mano.lerp(apoyo, tr(u, 0.68, 0.86)); ps.handL = a3(mano);
      const sube = V().copy(cu(eje(0, 1, 0.12))), abajoN = cu(eje(-0.85, 0.35, 0.2)), t = lleva_ * (1 - vuelta); P.u.lerp(sube.addScaledVector(cu(eje(-0.5, 0, 0)), 0.6), t); P.n.lerp(abajoN, t); if (this.vacio) { const c = vuelta * (1 - tr(u, 0.88, 0.97)); P.n.lerp(cu(eje(-0.35, -0.95, 0.1)), c); P.u.lerp(cu(eje(-0.7, 0.1, 0.75)), c); } P.curl = 1.15 - 0.6 * baja * (1 - lleva_) - 0.12 * t; P.k = 0.3 + 0.7 * Math.max(1 - baja, lleva_);
      if (M.visible) { const p0 = cinto.clone().add(V(0, 0.09, 0)), p1 = en(0, -sep, -sep * 0.18); M.position.lerpVectors(p0, p1, lleva_); M.quaternion.setFromAxisAngle(UP, s.yaw).multiply(_q.setFromAxisAngle(X, 0.5)).slerp(q, tr(u, 0.38, 0.5)); } crew.palma.L = P; return;
    }
    this.nuevo.visible = false; if (dos) { ps.handL = a3(apoyo); crew.palma.L = P; } else { crew.palma.L = null; if (!ui.get().phone) ps.handL = null; } void fp; void L;
  }
  private arma_(on: boolean) { const old = ui.get().arma, s = org.get(); if (!on) { if (old) ui.set({ arma: null }); return; } const n = { balas: this.fuera ? 0 : s.balas, cargadores: lleva('cargador'), apunta: this.tenso > 0 || this.game.shoot!.h.hands.on, recarga: Math.round(this.recarga * 20) / 20, abre: Math.round((1 - this.apunta) * 10 + Math.abs(this.kp.x) * 60) }; if (!old || (Object.keys(n) as (keyof typeof n)[]).some((k) => old[k] !== n[k])) ui.set({ arma: n }); }
  /** Se la guarda de golpe: hay que hacer otra cosa con las manos. */
  guarda() { if (this.antesOn && this.cual === 'glock') this.game.audio.arma('funda'); this.saca = 0; this.cual = ''; this.recarga = this.tenso = this.apunta = 0; this.ojea = false; this.corre = 0; this.game.anim.firme = false; this.fuera = false; this.sube = this.vuelve = 0; this.kb.cero(); this.kp.cero(); this.kr.cero(); this.ka.cero(); this.game.cam.aim = 0; this.g.visible = this.nuevo.visible = false; this.foco.intensity = this.destello.intensity = 0; this.arma_(false); if (this.antesOn) { this.antesOn = false; this.game.crew.palma.R = this.game.crew.palma.L = null; const s = this.game.player.s; s.handR = s.handL = null; } }
}
