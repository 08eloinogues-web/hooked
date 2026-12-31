import * as THREE from 'three/webgpu';
import { contact, NAMES, PlaceId } from '../../org/catalog';
import { deliver, euro, heat, Order, PASS } from '../../org/org';
import { KINDS, Prop } from '../../physics/Props';
import type { P3 } from '../../player/PlayerController';
import type { Actor } from '../Cast';
import type { Stage } from '../Stage';
import { Sitio } from './Modulo';
import type { Tarea } from './Base';

interface Lugar { you: Sitio; caja: [number, number]; mesa: Sitio; el: Sitio; ronda: [number, number][]; dov: Sitio; tapa: [number, number, number][] }
const LUGAR: Partial<Record<PlaceId, Lugar>> = {
  alder: { you: { x: -1.2, z: 11.8, yaw: Math.PI }, caja: [-0.1, 10.9], mesa: { x: -3.4, z: 10.4, yaw: 1.2 }, el: { x: 1.6, z: -3.2, yaw: 0 }, ronda: [[-3.6, 0.5], [3.4, 0.5]], dov: { x: 0.8, z: 12.6, yaw: 3.0 }, tapa: [[-1.4, 5.8, 0.3], [1.7, 3.4, -0.4]] },
  port: { you: { x: 4, z: 15, yaw: Math.PI }, caja: [5.1, 14.1], mesa: { x: 1.7, z: 13.6, yaw: 1.2 }, el: { x: 3.4, z: -1.2, yaw: 0 }, ronda: [[-0.4, 4.4], [7.4, 4.4]], dov: { x: 6.2, z: 15.6, yaw: 3.4 }, tapa: [[2.0, 9.0, 0.3], [5.6, 7.2, -0.4]] },
};
/** Una entrega en persona: contraseña, disimulo y paquete. Ledesma pasea por en medio. */
export class Cita {
  you: Sitio; fin: { good: boolean; up: number; pay: number } | null = null; alerta = ''; private L: Lugar; private caja!: Prop; private paso: 'pass' | 'caja' | 'fin' = 'pass'; private pases: Prop[] = []; private fallos = 0; private visto = 0; private pillado = 0; private pata = 0; private t = 0; private cerca = 0; private cono!: THREE.Mesh; private espera = 0;
  constructor(private h: Stage, private o: Order, private el: Actor, private led: Actor, private dov: Actor) { this.L = LUGAR[contact(o.who).place] ?? LUGAR.alder!; this.you = this.L.you; }
  build() {
    const h = this.h, L = this.L, M = L.mesa; h.fixture('table', M.x, 0, M.z, M.yaw); h.solid(M.x, 0.38, M.z, 1.3, 0.38, 0.28, M.yaw); PASS.forEach((p, i) => { const k = (i - 1.5) * 0.55, c = Math.cos(M.yaw), s = Math.sin(M.yaw); this.pases.push(h.prop(p.kind, M.x + k * c, M.z - k * s, M.yaw, 0.77 + KINDS[p.kind].half[1])); }); this.caja = h.prop('pack_l', ...L.caja, 0.3); for (const [x, z, y] of L.tapa) { h.prop('carton_l', x, z, y); }
    this.el.put(L.el.x, 0, L.el.z, L.el.yaw); this.led.put(L.ronda[0][0], 0, L.ronda[0][1], 0); this.dov.put(L.dov.x, 0, L.dov.z, L.dov.yaw); this.anda(); h.say('dov', `${PASS[this.o.pass].hint} Está en la mesa. Luego, la caja.`, { g: 'point', at: [M.x, 0.9, M.z] }); h.say('dov', 'Y si Ledesma mira, tú no llevas nada. Déjala en el suelo y silba.', { g: 'shrug' });
    const g = new THREE.CircleGeometry(6.2, 24, Math.PI / 2 - 0.5, 1.0).rotateX(-Math.PI / 2).rotateY(Math.PI); this.cono = new THREE.Mesh(g, new THREE.MeshBasicNodeMaterial({ color: 0xff5a3c, transparent: true, opacity: 0.12, depthWrite: false })); this.cono.renderOrder = 3; h.fx.group.add(this.cono); h.movers.push(this.cono); h.hands.zones.push({ x: M.x, z: M.z, r: 2, text: 'Coger con las manos' });
  }
  private anda() { const R = this.L.ronda; this.pata = 1 - this.pata; this.led.go(...R[this.pata], false, () => { this.led.gesture('cross', 1.6); this.h.after(1.8, () => { if (!this.fin) this.anda(); }); }); }
  private get mano() { return this.h.hands.held ?? this.h.player.held; }
  /** ¿Lo tiene a la vista? */
  private ve() { const s = this.led.s, p = this.h.p, x = p.x - s.x, z = p.z - s.z, d = Math.hypot(x, z); if (d > 6.2 || d < 0.01) return false; const a = Math.atan2(Math.sin(Math.atan2(x, z) - s.yaw), Math.cos(Math.atan2(x, z) - s.yaw)); return Math.abs(a) < 0.5 || d < 1.1; }
  tick(dt: number) {
    this.t += dt; const h = this.h, el = this.el, s = el.s, p = h.p, m = this.mano; el.watch(p); this.cono.position.set(this.led.s.x, 0.02, this.led.s.z); this.cono.rotation.y = this.led.s.yaw + Math.PI; if (this.fin) return; const llevo = m === this.caja; const ve = llevo && this.ve(); this.visto = ve ? this.visto + dt : Math.max(0, this.visto - dt * 0.6); (this.cono.material as THREE.MeshBasicNodeMaterial).opacity = 0.09 + Math.min(0.25, this.visto * 0.3); this.alerta = ve ? '¡Suelta la caja y disimula!' : llevo && this.visto > 0 ? 'Casi te ve' : '';
    if (this.visto > 0.9) { this.visto = -3; this.pillado++; h.audio.sting('bad'); heat(9); this.led.gesture('point', 2, [p.x, 1, p.z]); h.say('ledesma', this.pillado === 1 ? '¿Eso brilla o es usted muy optimista?' : 'Otra vez la caja. Le noto la caja.', { now: true }); if (this.h.hands.held === this.caja) this.h.hands.put(); else this.h.player.drop(0); }
    const d = Math.hypot(p.x - s.x, p.z - s.z); if ((this.espera -= dt) > 0) return;
    if (this.paso === 'pass' && m && m !== this.caja && this.pases.includes(m) && d < 2.1) { this.cerca += dt; if (this.cerca > 0.5) { this.cerca = 0; this.espera = 2.6; if (m.kind === PASS[this.o.pass].kind) { this.paso = 'caja'; el.gesture('clap', 2); h.audio.sting('good'); h.say(this.o.who, 'Ese es. Eres tú. Trae lo mío.', { now: true }); } else { this.fallos++; el.gesture('shrug', 2); h.audio.sting('bad'); h.say(this.o.who, `¿${KINDS[m.kind].label}? No sé quién eres. ${PASS[this.o.pass].hint}`, { now: true }); } } } else if (this.paso === 'pass' && llevo && d < 2.1) { this.espera = 3; h.say(this.o.who, 'Primero la contraseña. Tengo principios.', { g: 'cross', now: true }); }
    const c = this.caja; if (this.paso === 'caja' && c.alive && Math.hypot(c.pos.x - s.x, c.pos.z - s.z) < 1.7 && !llevo && c.pos.y < 0.7) { this.cerca += dt; if (this.cerca > 0.6) this.cobra(); } else if (this.paso === 'caja') this.cerca = 0;
  }
  private cobra() { this.paso = 'fin'; const tip = 0.18 - this.fallos * 0.06 - this.pillado * 0.12, r = deliver(this.o.id, Math.max(-0.3, tip)); if (!r) { this.fin = { good: false, up: -1, pay: 0 }; return; } this.fin = { good: r.good, up: r.up, pay: r.pay }; this.h.audio.sting('good'); this.h.hands.pop(`+${euro(r.pay)}${r.extra > 0 ? ' con propina' : ''}`); this.el.gesture('cheer', 3); const c = contact(this.o.who); this.h.say(this.o.who, r.good ? c.thanks[0] : c.bad[0], { now: true }); }
  destino(): P3 | null { const s = this.el.s, m = this.mano; if (this.paso === 'pass') { const o = this.pases[this.o.pass]; return m === o ? [s.x, 2.1, s.z] : [o.pos.x, o.pos.y + 0.35, o.pos.z]; } if (this.paso === 'caja') return m === this.caja ? [s.x, 2.1, s.z] : [this.caja.pos.x, this.caja.pos.y + 0.5, this.caja.pos.z]; return null; }
  tareas(): Tarea[] { const n = NAMES[this.o.who].nick; return [{ id: 'p', text: `Enseña ${PASS[this.o.pass].name} a ${n}`.replace(' a El ', ' al '), count: '', done: this.paso !== 'pass' }, { id: 'c', text: `Deja la caja junto a ${n}`.replace(' a El ', ' al '), count: '', done: this.paso === 'fin' }, { id: 'l', text: 'Que Ledesma no vea la caja', count: this.pillado ? `Visto ${this.pillado}` : '', done: false }]; }
}
