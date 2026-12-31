import * as THREE from 'three/webgpu';
import type { Game } from '../../game/Game';
import { ui } from '../../game/state';
import { gasta, lleva, org } from '../../org/org';
import { G, RAPIER, groups } from '../../physics/Physics';
import type { Command, P3 } from '../../player/PlayerController';
import { halo } from '../base/Modulo';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), CARGADOR = 17, _d = V(), _r = V(), _u = V(), _p = V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), UP = V(0, 1, 0);
export interface Impacto { p: THREE.Vector3; n: THREE.Vector3; dir: THREE.Vector3; body: number | null }
interface Casquillo { m: THREE.Mesh; v: THREE.Vector3; w: THREE.Vector3; t: number }
/** Lo que se lleva en la mano por la calle: la pistola o la linterna. Todo ficción: nada de esto es un manual. */
export class Arma {
  g = new THREE.Group(); private cuerpo: THREE.Object3D; private corredera: THREE.Object3D; private cargador: THREE.Object3D; private linterna: THREE.Object3D; private llama: THREE.Sprite; private saca = 0; private cual: 'glock' | 'linterna' | '' = ''; apunta = 0; private tenso = 0; private frio = 0; private golpe = 0; private atras = 0; recarga = 0; private suelto: { m: THREE.Object3D; v: number; t: number } | null = null; private vainas: Casquillo[] = []; private marcas: THREE.Mesh[] = []; private marca = 0; private seco = 0; private salto = 0;
  /** alguien o algo ha recibido un tiro */ onTiro: (i: Impacto | null) => void = () => {};
  constructor(private game: Game, private foco: THREE.SpotLight) {
    const S = game.studio, w = (this.cuerpo = S.make('glock')); this.corredera = S.make('glock_corredera'); this.cargador = S.make('glock_cargador'); w.add(this.corredera, this.cargador); this.linterna = S.make('linterna'); this.g.add(w, this.linterna); this.llama = halo('#ffd49a', 0.001); this.llama.position.set(0, 0.062, 0.24); w.add(this.llama); this.g.visible = false; game.view.scene.add(this.g);
    const geo = new THREE.CylinderGeometry(0.0048, 0.0048, 0.019, 10).rotateX(Math.PI / 2), mat = new THREE.MeshStandardNodeMaterial({ color: 0xb98a3a, metalness: 1, roughness: 0.3 }); for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(geo, mat); m.visible = false; m.castShadow = true; game.view.scene.add(m); this.vainas.push({ m, v: V(), w: V(), t: 0 }); }
    const hole = new THREE.CircleGeometry(0.018, 14), hm = new THREE.MeshBasicNodeMaterial({ color: 0x0a0908, transparent: true, opacity: 0.86, depthWrite: false }); hm.polygonOffset = true; hm.polygonOffsetFactor = -4; hm.polygonOffsetUnits = -4; for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(hole, hm); m.visible = false; m.renderOrder = 4; game.view.scene.add(m); this.marcas.push(m); }
  }
  /** Lo que hay equipado en la bolsa. */
  get mano() { const s = org.get(), b = s.bolsa[s.mano]; return b?.id === 'glock' || b?.id === 'linterna' ? b.id : ''; }
  get armado() { return this.cual === 'glock' && this.saca > 0.5; }
  get listo() { return this.armado && this.saca > 0.95 && !this.recarga; }
  /** Antes del cuerpo: se queda con el gatillo y con la mirilla. */
  antes(c: Command, puede: boolean): Command {
    const want = puede ? this.mano : '', j = this.game; if (want !== this.cual) { this.saca = Math.max(0, this.saca - 1 / 60 / 0.22); if (!this.saca) { this.cual = want; this.recarga = 0; if (want) { j.audio.cloth(1.2); if (want === 'glock') j.audio.arma('saca'); } } } else if (this.cual) this.saca = Math.min(1, this.saca + 1 / 60 / 0.3);
    if (this.cual !== 'glock' || !puede) { this.tenso = 0; this.apunta += (0 - this.apunta) * 0.2; j.cam.aim = this.apunta; if (this.cual === 'linterna' && puede) return c; return c; }
    const aim = c.aim && !this.recarga; if (c.action || aim) this.tenso = 1.1; else this.tenso = Math.max(0, this.tenso - 1 / 60); this.apunta += ((aim ? 1 : 0) - this.apunta) * 0.18; j.cam.aim = this.apunta; this.frio -= 1 / 60; this.golpe *= 0.86; this.atras *= 0.72; this.seco -= 1 / 60;
    if (this.tenso > 0 || this.recarga) j.player.face = Math.atan2(Math.sin(j.cam.yaw + Math.PI), Math.cos(j.cam.yaw + Math.PI)); else if (!j.shoot!.h.hands.on) j.player.face = null;
    if (c.quarter && !this.recarga && org.get().balas < CARGADOR) this.recargar(); if (this.recarga) { this.recarga = Math.max(0, this.recarga - 1 / 60 / 1.15); if (this.recarga < 0.42 && !this.metido) { this.metido = true; j.audio.arma('mete'); } if (!this.recarga) { org.set({ balas: CARGADOR }); j.audio.arma('corre'); this.atras = 1; } }
    if (c.action && this.listo && this.frio <= 0) { if (org.get().balas > 0) this.fuego(); else if (this.seco <= 0) { this.seco = 0.25; j.audio.arma('seco'); if (lleva('cargador')) this.recargar(); else j.shoot!.h.hands.pop('Sin cargadores', false); } }
    return { ...c, action: false, hold: false, quarter: false, sprint: c.sprint && !this.tenso };
  }
  private metido = false;
  private recargar() { if (!lleva('cargador')) { if (this.seco <= 0) { this.seco = 1; this.game.audio.arma('seco'); this.game.shoot!.h.hands.pop('Sin cargadores', false); } return; } gasta('cargador'); this.recarga = 1; this.metido = false; this.game.audio.arma('saca'); const m = this.game.studio.make('glock_cargador'); this.cargador.getWorldPosition(m.position); this.cargador.getWorldQuaternion(m.quaternion); this.game.view.scene.add(m); if (this.suelto) this.game.view.scene.remove(this.suelto.m); this.suelto = { m, v: -0.6, t: 0 }; }
  private fuego() {
    const j = this.game, cam = j.view.camera; org.set({ balas: org.get().balas - 1 }); this.frio = 0.13; this.golpe = Math.min(1.6, this.golpe + 1); this.atras = 1; this.salto = 1; j.cam.shake(0.1 + 0.06 * (1 - this.apunta)); j.cam.pitch -= 0.011 + Math.random() * 0.006; j.cam.yaw += (Math.random() - 0.5) * 0.008; j.audio.arma('tiro');
    this.llama.scale.setScalar(0.34 + Math.random() * 0.16); this.llama.material.rotation = Math.random() * 6; const boca = this.cuerpo.localToWorld(_p.set(0, 0.062, 0.23)); j.shoot!.fx.smoke(boca.x, boca.y, boca.z, { n: 1, size: 0.14, spread: 0.02, rise: 0.4, life: 0.7, k: 0.25 });
    const k = this.vainas.find((v) => v.t <= 0) ?? this.vainas[0]; this.cuerpo.localToWorld(k.m.position.set(-0.012, 0.07, 0.05)); _r.set(-1, 0.6, -0.1).transformDirection(this.cuerpo.matrixWorld); k.v.copy(_r).multiplyScalar(1.6 + Math.random() * 0.7); k.v.y += 1.1; k.w.set(Math.random() * 30, Math.random() * 30, 0); k.t = 5; k.m.visible = true;
    const spread = (1 - this.apunta) * 0.02 + Math.min(0.03, j.player.s.speed * 0.004); cam.getWorldDirection(_d); _d.x += (Math.random() - 0.5) * spread; _d.y += (Math.random() - 0.5) * spread; _d.z += (Math.random() - 0.5) * spread; _d.normalize(); const s = j.player.s, back = Math.max(0, _u.set(s.x, s.y + 1.4, s.z).sub(cam.position).dot(_d)); const o = cam.position.clone().addScaledVector(_d, back);
    const h = j.ph.world.castRayAndGetNormal(new RAPIER.Ray(o, _d), 130, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, groups(0xffff, G.WORLD | G.PROP | G.SOFT), undefined, j.player.body); if (!h) { this.onTiro(null); return; } const p = o.clone().addScaledVector(_d, h.timeOfImpact), n = V(h.normal.x, h.normal.y, h.normal.z), b = h.collider.parent(); if (b?.isDynamic()) b.applyImpulseAtPoint({ x: _d.x * 3, y: _d.y * 3 + 0.6, z: _d.z * 3 }, p, true); else if (!b || b.isFixed()) this.agujero(p, n); j.shoot!.fx.spark(p.x, p.y, p.z, 7, 2.4); this.onTiro({ p, n, dir: _d.clone(), body: b?.handle ?? null });
  }
  private agujero(p: THREE.Vector3, n: THREE.Vector3) { const m = this.marcas[this.marca++ % this.marcas.length]; m.position.copy(p).addScaledVector(n, 0.004); m.quaternion.setFromUnitVectors(_u.set(0, 0, 1), n); m.visible = true; }
  /** Dónde va la mano y cómo mira lo que lleva. */
  despues(dt: number) {
    for (const k of this.vainas) if (k.t > 0) { k.t -= dt; if (k.t <= 0) { k.m.visible = false; continue; } k.v.y -= 9.8 * dt; k.m.position.addScaledVector(k.v, dt); const y = this.game.player.s.y + 0.006; if (k.m.position.y < y) { k.m.position.y = y; if (k.v.y < -1) this.game.audio.arma('vaina'); k.v.set(k.v.x * 0.4, -k.v.y * 0.3, k.v.z * 0.4); if (Math.abs(k.v.y) < 0.3) { k.v.set(0, 0, 0); k.w.set(0, 0, 0); } } k.m.rotation.x += k.w.x * dt; k.m.rotation.y += k.w.y * dt; }
    if (this.suelto) { const q = this.suelto; q.t += dt; q.v -= 9.8 * dt; const y = this.game.player.s.y + 0.02; q.m.position.y = Math.max(y, q.m.position.y + q.v * dt); if (q.m.position.y <= y && q.v < -1) { q.v = 0; this.game.audio.arma('vaina'); q.m.rotation.set(0, 1, Math.PI / 2); } if (q.t > 6) { this.game.view.scene.remove(q.m); this.suelto = null; } }
    this.salto *= 0.4; if (this.salto < 0.2) this.llama.scale.setScalar(0.0001); const on = this.saca > 0 && !!this.cual && this.game.player.s.mode !== 'seat'; this.g.visible = on; const foco = on && this.cual === 'linterna' && this.saca > 0.6; this.foco.intensity = foco ? 34 : 0;
    if (this.antesOn && !on) { const s = this.game.player.s; s.handR = s.handL = null; } this.antesOn = on; if (!on) { this.arma_(false); return; }
    const j = this.game, s = j.player.s, fp = j.shoot!.h.hands.on, yaw = this.tenso || fp ? j.cam.yaw + Math.PI : s.yaw, pitch = this.tenso || fp || this.cual === 'linterna' ? -j.cam.pitch : 0, e = this.saca * this.saca * (3 - 2 * this.saca); this.alto += ((this.cual === 'linterna' || this.tenso > 0 || fp ? 1 : 0) - this.alto) * 0.16; const k = this.alto * e, L = this.recarga ? Math.sin((1 - this.recarga) * Math.PI) : 0;
    const f = _d.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)), r = _r.set(-Math.cos(yaw), 0, Math.sin(yaw)), ojo = fp ? j.shoot!.h.hands.eye.y : s.y + 1.52; const px = fp ? 0.15 - this.apunta * 0.15 : this.cual === 'linterna' ? 0.24 : 0.14 - this.apunta * 0.06, far = fp ? 0.42 : 0.5, low = fp ? -0.15 + this.apunta * 0.104 : -0.12;
    // abajo, junto a la pierna; arriba, delante de los ojos
    const x = s.x + r.x * (0.3 * (1 - k) + px * k) + f.x * (0.1 * (1 - k) + far * k), z = s.z + r.z * (0.3 * (1 - k) + px * k) + f.z * (0.1 * (1 - k) + far * k); let y = s.y + 0.86 * (1 - k) + (ojo + low - s.y + f.y * far) * k; y += L * (fp ? 0.07 : -0.09); const back = this.golpe * 0.022;
    this.g.position.set(x - f.x * back, y + this.golpe * 0.012, z - f.z * back); const abajo = (1 - k) * 1.15 - this.golpe * 0.13 + L * 0.35, giro = L * 0.9; _u.copy(f).multiplyScalar(Math.cos(abajo)).addScaledVector(UP, -Math.sin(abajo)).normalize(); const izq = _p.crossVectors(UP, _u).normalize(); _m.makeBasis(izq, V().crossVectors(_u, izq), _u); this.g.quaternion.setFromRotationMatrix(_m).multiply(_q.setFromAxisAngle(V(0, 0, 1), giro));
    this.cuerpo.visible = this.cual === 'glock'; this.linterna.visible = this.cual === 'linterna'; this.corredera.position.z = -0.036 * Math.max(this.atras, org.get().balas || this.recarga ? 0 : 0.8); this.cargador.position.y = this.recarga > 0.42 ? -0.4 : -0.4 * Math.max(0, (this.recarga - 0.3) / 0.12); this.cargador.visible = !(this.recarga > 0.42);
    const pos = this.g.position; s.handR = [pos.x - f.x * 0.075 + r.x * 0.012, pos.y - 0.045, pos.z - f.z * 0.075 + r.z * 0.012]; const dos = this.cual === 'glock' && this.alto > 0.5; if (dos) { const d = L * 0.13; s.handL = [pos.x - r.x * 0.03 - f.x * (0.05 + d), pos.y - 0.062 - d * 1.2, pos.z - r.z * 0.03 - f.z * (0.05 + d)] as P3; } else if (!ui.get().phone) s.handL = null;
    if (foco) { this.foco.position.copy(pos).addScaledVector(f, 0.12); this.foco.target.position.copy(pos).addScaledVector(f, 6); this.foco.target.updateMatrixWorld(); } this.arma_(this.cual === 'glock');
  }
  private alto = 0; private antesOn = false;
  private arma_(on: boolean) { const old = ui.get().arma, s = org.get(); if (!on) { if (old) ui.set({ arma: null }); return; } const n = { balas: s.balas, cargadores: lleva('cargador'), apunta: this.tenso > 0 || this.game.shoot!.h.hands.on, recarga: Math.round(this.recarga * 20) / 20, abre: Math.round((1 - this.apunta) * 10 + this.golpe * 12) }; if (!old || (Object.keys(n) as (keyof typeof n)[]).some((k) => old[k] !== n[k])) ui.set({ arma: n }); }
  guarda() { this.saca = 0; this.cual = ''; this.recarga = this.tenso = this.apunta = 0; this.game.cam.aim = 0; this.g.visible = false; this.foco.intensity = 0; this.arma_(false); }
}
