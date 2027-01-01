import * as THREE from 'three/webgpu';
import { ui } from '../../game/state';
import { G, RAPIER, STEP, groups } from '../../physics/Physics';
import { KINDS, Prop } from '../../physics/Props';
import type { Command } from '../../player/PlayerController';
import type { Hint, Stage } from '../Stage';
import { Cells } from './Cells';
import { Centro, Faena } from './Centro';

type V3 = THREE.Vector3; type Q4 = THREE.Quaternion;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), UP = V(0, 1, 0), clamp = THREE.MathUtils.clamp, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const REACH = 2.25, EYE = 1.6;

interface Thing { id: string; label: string | (() => string); on: () => boolean }
/** Dónde se planta uno al empezar un trabajo y qué mira. `c` es el centro del puesto: si hay varios a mano, gana el que se tiene delante. */
export interface Puesto { x: number; z: number; mira: [number, number, number]; c: [number, number] }
/** Somewhere a tool does its work: a nut, a screw, a seam. `v` is how far along it is. */
export interface Point extends Thing {
  tool: string | null; /** circle the mouse, hold the button, or drag along */ mode: 'turn' | 'hold' | 'sweep' | 'trazo'; /** sigue al cursor en vez de tenerlo pegado */ libre?: boolean; /** ha empezado algo que acaba solo, aunque se suelte */ dura?: () => boolean; /** sin anillo de progreso: lo que pasa se ve en la cosa misma */ mudo?: boolean; /** se hace de pie aunque esté bajo */ depie?: boolean; /** cómo se sujeta la herramienta aquí; si falta, apunta a la tarea */ pose?: (W: V3, q: Q4) => void; /** trabajo menudo: la vista se acerca, de 0 a 1 */ cerca?: number; /** dónde van las manos si no es en la tarea misma */ manos?: (d: V3, i: V3) => boolean; /** cuánto se vuelca la regadera, de 0 a 1 */ vuelco?: () => number; at: (o: V3) => V3; /** the way the tool faces */ dir: (o: V3) => V3; r: number; v: number; prompt: string; band?: [number, number];
  /** returns the new value */ work: (h: Hands, turn: number, dt: number) => number; /** button released, or the work has nothing left to give */ rest?: (h: Hands) => void; changed?: (v: number, remote: boolean) => void; /** al empezar */ empieza?: (h: Hands) => void; /** end of a sweep */ to?: (o: V3) => V3; /** how the tool spins while working */ spin?: number;
}
/** Something hinged or sliding that follows the hand directly. */
export interface Handle extends Thing { at: (v: number, o: V3) => V3; r: number; v: number; speed?: number; /** nothing moves past this */ gate?: (want: number) => number; /** where it drifts when let go */ rest?: (v: number, dt: number) => number; changed?: (v: number, remote: boolean) => void; grab?: () => void; let?: (v: number) => void }
/** A place made for one particular thing. */
export interface Socket extends Thing { takes: string[]; at: (o: V3) => V3; quat: (o: Q4) => Q4; r: number; by: Prop | null; ghost?: boolean; seated?: (o: Prop, remote: boolean) => void; freed?: (o: Prop, remote: boolean) => void; locked?: () => boolean; /** en el momento justo de soltarlo ahí */ justo?: () => void; /** hide the ghost until its thing is in someone's hands */ shy?: boolean }
type Focus = { t: 'point'; o: Point } | { t: 'handle'; o: Handle } | { t: 'socket'; o: Socket } | { t: 'prop'; o: Prop } | { t: 'stick'; o: Prop } | null;
/** Flat things that stay where they are pressed. */
export interface Sticker { kinds: string[]; onto: (o: Prop) => boolean; stuck: (label: Prop, onto: Prop, p: V3, q: Q4) => void }

export const halfOf = (o: Prop, out = V()) => { const k = KINDS[o.kind], h = k.half; return out.set(h[0], k.flat ? h[0] : h[1], k.flat ? h[1] : h[2]).multiply(o.scale); };
/** World-aligned half size of a turned box. */
const spread = (h: V3, q: Q4, out: V3) => { const e = _m.makeRotationFromQuaternion(q).elements; return out.set(Math.abs(e[0]) * h.x + Math.abs(e[4]) * h.y + Math.abs(e[8]) * h.z, Math.abs(e[1]) * h.x + Math.abs(e[5]) * h.y + Math.abs(e[9]) * h.z, Math.abs(e[2]) * h.x + Math.abs(e[6]) * h.y + Math.abs(e[10]) * h.z); };
/** por dónde se coge cada herramienta */
const AGARRE: Record<string, [number, number, number]> = { tijeras: [0, 0, -0.07], mazo: [0, -0.17, 0] };
const _m = new THREE.Matrix4(), _a = V(), _b = V(), _c = V(), _d = V(), _h = V(), _x = V(), _q = Q(), _r = Q(), _s = Q();

/** Working in first person. Look at a thing and take it; what is held is a real body that is pulled towards where you look,
 *  so it bumps, catches on edges and has to be turned to fit. */
export class Hands {
  on = false; /** cuánto se ha movido la mano en este paso, en píxeles: lo leen los trazos */ dx = 0; dy = 0; cells = new Cells(); held: Prop | null = null; focus: Focus = null; crouch = 0; points: Point[] = []; handles: Handle[] = []; sockets: Socket[] = []; stickers: Sticker[] = []; names = new Map<string, Prop>(); near = false; /** tools come to the hand */ belt = false;
  /** where this job is done by hand; walking in offers first person */
  zones: { x: number; z: number; r: number; text: string; /** cómo está lo que hay aquí */ nota?: () => string; puesto?: Puesto; /** el trabajo se hace centrado en la pantalla */ centro?: () => Faena | null; /** basta con pulsar */ hace?: () => void }[] = []; centro = new Centro(this); /** llegando al puesto: la cámara y los pies van solos un momento */ private guiado: { p: Puesto; t: number } | null = null; /** de dónde se ha cogido lo que se lleva */ origen: { o: Prop; p: V3; q: Q4; s: Socket | null } | null = null; busy: Focus = null; eye = V(); dir = V(); drop = 0; hit: { p: V3; n: V3; o: Prop | null } | null = null; reachK = 1; onTake: (o: Prop) => void = () => {}; onLet: (o: Prop) => void = () => {}; onBump: ((o: Prop, v: number) => void) | null = null;
  /** otro uso para las manos, mientras dure: recibe los mandos y devuelve el control al acabar */ mando: ((c: Command) => void) | null = null; pistas: Hint[] = []; /** echar a la bolsa lo que se lleva */ guarda: ((o: Prop) => boolean) | null = null; /** cómo se llama algo en concreto */ nombre: (o: Prop) => string | null = () => null;
  private yaw0 = 0; private spin = Q(); private user = 0; private want = V(); private wantQ = Q(); private stuckT = 0; private tremor = 0; private popId = 0; private ghosts = new Map<Socket, THREE.Object3D>(); private ghostMat: THREE.Material; private follow: { g: THREE.Object3D; o: Prop; p: V3; q: Q4 }[] = []; private work = 0; private lastGood = ''; private t = 0; private tick = 0; private swing = 0; private kneel = 0; private kneelAt = V(); private away = 0;
  constructor(public h: Stage) { const m = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(0.95, 0.9, 0.82), transparent: true, opacity: 0.16, depthWrite: false }); this.ghostMat = m; }
  get cam() { return this.h.cam; }
  get ph() { return this.h.ph; }

  // ------------------------------------------------------------------ what a job is made of
  point(p: Omit<Point, 'v'> & { v?: number }) { const o = { v: 0, ...p } as Point; this.points.push(o); this.cells.on('p:' + o.id, (v, r) => { if (r) { o.v = v as number; o.changed?.(o.v, true); } }); return o; }
  handle(p: Omit<Handle, 'v'> & { v?: number }) { const o = { v: 0, ...p } as Handle; this.handles.push(o); this.cells.on('h:' + o.id, (v, r) => { if (r) { const was = o.v; o.v = v as number; if (was !== o.v) o.changed?.(o.v, true); } }); return o; }
  socket(p: Omit<Socket, 'by'>) { const o = { by: null, ghost: true, ...p } as Socket; this.sockets.push(o); this.cells.on('s:' + o.id, (v, r) => { if (!r) return; const n = this.names.get(v as string) ?? null; if (n && o.by !== n) this.seat(o, n, true); else if (!n && o.by) this.free(o, true); }); return o; }
  name(o: Prop, net: string) { o.net = net; this.names.set(net, o); return o; }
  /** Spawn something everyone in the room calls the same. */
  thing(net: string, kind: string, x: number, y: number, z: number, yaw = 0, scale?: [number, number, number]) { return this.name(this.h.props.spawn(kind, [x, y, z], yaw, undefined, scale)!, net); }
  forget(o: Prop) { if (this.held === o) this.letGo(); if (o.net) this.names.delete(o.net); for (const s of this.sockets) if (s.by === o) s.by = null; this.follow = this.follow.filter((f) => { if (f.o !== o) return true; this.h.fx.group.remove(f.g); return false; }); this.h.props.remove(o); }
  /** Fix a model to a loose prop: a label, a strip of tape. */
  attach(g: THREE.Object3D, o: Prop, p: V3, q: Q4) { this.h.fx.group.add(g); const f = { g, o, p: p.clone(), q: q.clone() }; this.follow.push(f); g.userData.giro = f.q; return g; }
  setPoint(p: Point, v: number) { if (p.v === v) return; p.v = v; this.cells.set('p:' + p.id, Math.round(v * 500) / 500); p.changed?.(v, false); }
  setHandle(p: Handle, v: number) { if (p.v === v) return; p.v = v; this.cells.set('h:' + p.id, Math.round(v * 500) / 500); p.changed?.(v, false); }
  pop(text: string, good = true) { ui.set({ pop: { id: ++this.popId, text, good } }); if (good) this.h.audio.sting('coin'); }
  strike() { this.leave(true); this.centro.suelta_(); for (const g of this.ghosts.values()) this.h.fx.group.remove(g); for (const f of this.follow) this.h.fx.group.remove(f.g); this.ghosts.clear(); this.follow = []; this.points = []; this.handles = []; this.sockets = []; this.stickers = []; this.zones = []; this.names.clear(); this.cells.clear(); this.busy = this.focus = null; this.onTake = this.onLet = () => {}; this.onBump = null; this.mando = this.guarda = null; this.pistas = []; this.nombre = () => null; ui.set({ hand: null }); }
  /** Deja de haber sitio para algo: el mueble se ha ido. */
  borraHuecos(f: (s: Socket) => boolean) { this.sockets = this.sockets.filter((s) => { if (!f(s)) return true; const g = this.ghosts.get(s); if (g) { this.h.fx.group.remove(g); this.ghosts.delete(s); } return false; }); }

  // ------------------------------------------------------------------ in and out of first person
  enter() {
    if (this.on) return; const p = this.h.player, s = p.s; if (s.mode !== 'ground') return; const o = p.held; if (o) p.give(); this.on = true; this.cam.eye = true; this.cam.yaw = s.yaw + Math.PI; this.cam.pitch = 0.35; this.h.audio.cloth(0.8); if (o) this.take(o, false);
  }
  /** El trabajo se pone delante y ocupa la pantalla. */
  centra(f: Faena) { if (!f.paso()) { this.pop(f.nada(), false); this.h.audio.ui('back'); return false; } this.enter(); if (!this.on) return false; this.centro.entra(f); ui.set({ hand: null }); return true; }
  /** Lo que se tenía en la mano vuelve a su sitio: salir a medias no pierde nada. */
  private devuelve(o: Prop) { const d = this.origen; this.origen = null; if (!d || d.o !== o || !o.alive) return; if (d.s && !d.s.by && d.s.on()) { this.seat(d.s, o, false); return; } o.body.setTranslation({ x: d.p.x, y: d.p.y + 0.004, z: d.p.z }, true); o.body.setRotation(d.q, true); o.body.setLinvel({ x: 0, y: 0, z: 0 }, true); o.body.setAngvel({ x: 0, y: 0, z: 0 }, true); o.pos.copy(d.p); o.quat.copy(d.q); o.prev.copy(d.p); o.prevQ.copy(d.q); o.moving = true; this.h.audio.cloth(0.6); }
  leave(hard = false) {
    if (!this.on) return; if (this.centro.on) { this.endWork(); this.centro.sale(); } this.on = false; this.guiado = null; this.endWork(); const p = this.h.player, o = this.held; this.letGo(); if (o && o.alive && !hard && KINDS[o.kind].carry) p.pickup(o); else if (o && o.alive && !KINDS[o.kind].carry) this.devuelve(o); this.cam.eye = false; this.cam.pitch = 0.16; p.face = null; p.s.handL = p.s.handR = null; p.s.bend = 0; this.crouch = this.drop = 0; this.focus = null; ui.set({ hand: null }); this.cam.snap(this.cam.yaw);
  }
  private aimFrom(c: Command) {
    const s = this.h.p; const f = this.busy ?? this.focus, low = f && (f.t === 'point' || f.t === 'socket') ? f.o.at(_c) : null; if (low && low.y - s.y < 0.86 && !(f!.t === 'point' && f!.o.depie)) { this.kneel = 45; this.kneelAt.copy(low); } else if (this.kneel > 0 && !this.busy) this.kneel--;
    const l = Math.hypot(c.x, c.z), want = c.baja || (c.walk && !(l > 0 && l < 0.56)) ? 1 : this.kneel > 0 ? 0.92 : 0, was = this.drop; this.crouch += (want - this.crouch) * (this.kneel > 0 ? 0.07 : 0.14); this.drop = this.crouch * 0.68; if (low && this.kneel > 0 && this.drop !== was) { const d = Math.hypot(this.kneelAt.x - this.eye.x, this.kneelAt.z - this.eye.z), y0 = s.y + EYE; this.cam.pitch += Math.atan2(y0 - this.drop - this.kneelAt.y, d) - Math.atan2(y0 - was - this.kneelAt.y, d); } const y = this.cam.yaw, p = this.cam.pitch, cp = Math.cos(p); this.dir.set(-Math.sin(y) * cp, -Math.sin(p), -Math.cos(y) * cp); this.eye.set(s.x - Math.sin(y) * 0.1, s.y + EYE - this.drop, s.z - Math.cos(y) * 0.1);
  }
  /** Where the eyes are, between ticks. */
  view(cam: THREE.PerspectiveCamera, x: number, y: number, z: number, dt: number) {
    if (this.centro.on) { this.t += dt; this.centro.view(cam, dt); return; }
    const Y = this.cam.yaw, p = this.cam.pitch, s = this.h.p; this.t += dt; this.swing += s.speed * dt; const bob = Math.min(1, s.speed / 2.5) * 0.012; cam.position.set(x - Math.sin(Y) * 0.1, y + EYE - this.drop + Math.sin(this.swing * 6.4) * bob + Math.sin(this.t * 1.1) * 0.002, z - Math.cos(Y) * 0.1); cam.up.set(0, 1, 0); const roll = Math.sin(this.swing * 3.2) * bob * 0.35; cam.rotation.set(-p + this.tremor * Math.sin(this.t * 47) * 0.004, Y + this.tremor * Math.sin(this.t * 39) * 0.003, roll, 'YXZ'); const f = this.busy, tz = f?.t === 'point' && f.o.mode === 'trazo', nuevo = this.asoma < 0.01; this.asoma += ((tz ? 1 : 0) - this.asoma) * (1 - Math.exp(-dt * 5)); if (tz) { f.o.at(_c); this.asomaC = f.o.cerca ?? 0; if (nuevo) this.asomaA.copy(_c); this.asomaA.lerp(_c, 1 - Math.exp(-dt * 4)); } if (this.asoma > 0.002) { const u = this.asoma, d = _a.subVectors(this.asomaA, cam.position).setY(0), l = d.length() || 1; _q.copy(cam.quaternion); const low = this.asomaA.y < cam.position.y - 0.25 ? 1 : 0; cam.position.addScaledVector(d, (u * Math.min(0.3 + 0.2 * this.asomaC, l * (0.34 + 0.24 * this.asomaC))) / l); cam.position.y += u * (0.09 - 0.2 * this.asomaC) * low; _m.lookAt(cam.position, this.asomaA, UP); _r.setFromRotationMatrix(_m); cam.quaternion.slerpQuaternions(_q, _r, u); } cam.fov += (62 - 14 * this.asoma * this.asomaC - cam.fov) * (1 - Math.exp(-dt * 9)); cam.near = 0.04; cam.updateProjectionMatrix();
  }

  // ------------------------------------------------------------------ one tick, before the body moves
  before(c: Command): { c: Command; hints: Hint[] } {
    const h = this.h, p = h.player, hints: Hint[] = []; this.tick++; if (this.centro.on) return this.centro.before(c); const zone = this.zona(); this.near = !!zone; const faena = zone?.centro?.() ?? null;
    if (!this.on) { if (c.view && p.s.mode === 'ground') { this.enter(); return { c: { ...c, x: 0, z: 0, interact: false, action: false }, hints }; } if (zone && p.s.mode === 'ground') { const libre = !p.held && !p.target && !h.stations.some((q) => q.enabled() && h.dist(q.x, q.z) < (q.reach ?? 1)); hints.push({ key: libre ? 'interact' : 'view', text: zone.nota ? `${zone.text} (${zone.nota()})` : zone.text }); if (libre && zone.hace && c.interact) { zone.hace(); return { c: { ...c, interact: false, action: false }, hints }; } if (libre && faena && (c.interact || (c.action && !ui.get().arma && !ui.get().enMano))) { this.centra(faena); return { c: { ...c, x: 0, z: 0, interact: false, action: false }, hints: [] }; } if (c.interact && libre) { this.enter(); if (this.on && zone.puesto) this.guiado = { p: zone.puesto, t: 0 }; c = { ...c, interact: false }; } } this.tidy(); return { c, hints }; }
    if (p.s.mode !== 'ground' || (zone ? (this.away = 0) : (this.away += this.zones.length && !this.held ? STEP : 0)) > 3 || c.view) { this.leave(); return { c: { ...c, interact: false, action: false }, hints }; }
    if (this.mando) { this.away = 0; this.focus = null; this.aimFrom(c); p.face = wrap(this.cam.yaw + Math.PI); this.arms(); this.mando(c); this.show(hints); return { c: { ...c, sprint: false, walk: false, jump: false, interact: false, action: false, spin: 0 }, hints }; }
    if (this.guiado) c = this.guia(c); this.aimFrom(c); p.face = wrap(this.cam.yaw + Math.PI); if (this.busy) this.working(c); else this.pick(); this.press(c); if (this.held) this.pull(); this.tidy(); this.arms(); this.show(hints);
    const heavy = this.held ? clamp(1.2 - this.held.body.mass() / 40, 0.45, 1) : 1, k = this.busy ? 0 : heavy; return { c: { ...c, x: c.x * k, z: c.z * k, sprint: false, walk: false, jump: false, interact: false, action: false, spin: 0 }, hints };
  }
  /** El puesto de al lado que se tiene más de frente. */
  private zona() { const h = this.h, s = h.p; let b = null as Hands['zones'][number] | null, m = 1e9; for (const z of this.zones) { const d = h.dist(z.x, z.z); if (d >= z.r) continue; let k = 5 + d; if (z.puesto) { const dx = z.puesto.c[0] - s.x, dz = z.puesto.c[1] - s.z, l = Math.hypot(dx, dz) || 1, y = this.on ? this.cam.yaw + Math.PI : s.yaw; k = (dx * Math.sin(y) + dz * Math.cos(y)) / l; /* lo que queda de lado o a la espalda no cuenta */ if (k < 0.3 && l > 0.9) continue; k = l * (1.6 - k); } if (k < m) { m = k; b = z; } } return b; }
  /** Entrar en un trabajo: unos pasos hasta el puesto y la vista se posa en él. En cuanto alguien toma el mando, se le devuelve. */
  private guia(c: Command): Command {
    const g = this.guiado!, s = this.h.p, dx = g.p.x - s.x, dz = g.p.z - s.z, l = Math.hypot(dx, dz); g.t += STEP; if (g.t > 1.6 || (g.t > 0.25 && (Math.hypot(c.x, c.z) > 0.2 || c.action)) || (l < 0.07 && g.t > 0.75)) { this.guiado = null; return c; }
    const ex = g.p.mira[0] - (l < 0.7 ? g.p.x : s.x), ez = g.p.mira[2] - (l < 0.7 ? g.p.z : s.z), k = Math.min(1, g.t * 0.22); this.cam.yaw += wrap(Math.atan2(-ex, -ez) - this.cam.yaw) * k; this.cam.pitch += (Math.atan2(s.y + EYE - g.p.mira[1], Math.hypot(ex, ez)) - this.cam.pitch) * k; const v = l > 0.05 ? Math.min(1, l * 1.6 + 0.12) / l : 0; return { ...c, x: dx * v, z: dz * v };
  }
  ray(max = REACH) {
    const held = this.held; const r = new RAPIER.Ray(this.eye, this.dir); const k = this.ph.world.castRayAndGetNormal(r, max, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, groups(G.PLAYER, G.WORLD | G.PROP | G.SOFT), undefined, this.h.player.body, (c) => !held || this.h.props.byCollider.get(c.handle) !== held);
    this.hit = k ? { p: V().copy(this.eye).addScaledVector(this.dir, k.timeOfImpact), n: V(k.normal.x, k.normal.y, k.normal.z), o: this.h.props.byCollider.get(k.collider.handle) ?? null } : null; return k ? k.timeOfImpact : max;
  }
  /** Half the room a thing takes up as it lies, along the axes of the world. */
  extent(o: Prop) { return spread(halfOf(o, _h), o.quat, V()); }
  /** Distance from the line of sight to a point, or infinity when it is behind or out of reach. */
  private off(p: V3, max = REACH) { _a.subVectors(p, this.eye); const d = _a.dot(this.dir); return d < 0.12 || d > max ? Infinity : Math.sqrt(Math.max(0, _a.lengthSq() - d * d)) + d * 0.015; }
  private pick() {
    if (this.centro.on) { this.centro.elige(); return; }
    const reach = this.ray(), blocked = (p: V3, slack: number) => p.distanceTo(this.eye) > reach + slack; const kind = this.held?.kind ?? null, tool = kind && KINDS[kind].tool; let best = 1, f: Focus = null; const offer = (score: number, x: Focus) => { if (score < best) { best = score; f = x; } };
    if (!kind || tool) for (const o of this.points) { if (o.tool !== null && o.tool !== kind && !(this.belt && this.spare(o.tool))) continue; if (!o.on()) continue; o.at(_c); let p: V3 = _c; if (o.to) p = this.along(o, _c); const e = this.off(p); if (e < o.r * 1.6 + 0.02 && !blocked(p, 0.3)) offer(e / (o.r * 1.6 + 0.02) - (tool ? 0.6 : 0), { t: 'point', o }); }
    if (!kind || tool) for (const o of this.handles) { if (!o.on()) continue; const p = o.at(o.v, _c), e = this.off(p, REACH + 0.25); if (e < o.r && !blocked(p, 0.35)) offer(e / o.r - 0.1, { t: 'handle', o }); }
    if (kind && !tool) { for (const o of this.sockets) { if (o.by || !o.takes.includes(kind) || !o.on()) continue; const p = o.at(_c), e = this.off(p, REACH + 0.3); if (e < o.r) offer(e / o.r, { t: 'socket', o }); } const t = this.stickers.find((q) => q.kinds.includes(kind)); if (!f && t && this.hit?.o && t.onto(this.hit.o)) f = { t: 'stick', o: this.hit.o }; }
    if (!kind) for (const o of this.h.props.list) { const k = KINDS[o.kind]; if (!k.hand && !k.carry) continue; if (Math.abs(o.pos.x - this.eye.x) > 3 || Math.abs(o.pos.z - this.eye.z) > 3) continue; const s = this.sockets.find((q) => q.by === o); if (s?.locked?.()) continue; if (this.hit?.o === o) { offer(0.42, { t: 'prop', o }); continue; } const bin = this.hit?.o, into = !!bin && this.dir.y < -0.3 && KINDS[bin.kind].shape === 'bin' && inside(bin, o.pos) && this.hit!.p.y > bin.pos.y - halfOf(bin, _h).y * 0.3; const big = halfOf(o, _h), r = Math.min(big.x, big.y, big.z) + 0.035, e = this.off(o.pos, REACH + 0.1); if (KINDS[o.kind].shape !== 'bin' && e < r + 0.05 && (into || !blocked(o.pos, r + 0.12))) offer((into ? 0.05 : 0.45) + (e / (r + 0.05)) * (into ? 0.35 : 0.5), { t: 'prop', o }); }
    this.focus = f;
  }
  private along(o: Point, a: V3) { const b = o.to!(_d); const ab = _x.subVectors(b, a), w = _b.subVectors(this.eye, a); const d = this.dir, A = ab.lengthSq(), B = ab.dot(d), C = ab.dot(w), D = d.dot(w), k = A - B * B; const u = k < 1e-6 ? 0 : clamp((B * D - C) * -1 / k, 0, 1); return a.addScaledVector(ab, u); }

  /** inclinarse sobre lo que se está haciendo */ private asoma = 0; private asomaA = V(); private asomaC = 0;
  private taking: { id: string; name: string } | null = null;
  private press(c: Command) {
    const f = this.focus, click = c.action, e = c.interact; this.taking = null; if (this.busy) return;
    if (this.held && f?.t !== 'socket' && f?.t !== 'stick' && (this.taking = this.h.coop?.taker(this.eye, this.dir) ?? null) && (click || e)) { const o = this.held, to = this.taking.id; this.letGo(); this.h.coop!.give(o, to); this.h.audio.cloth(1); this.taking = null; return; }
    if (click && f?.t === 'point' && f.o.tool && f.o.tool !== this.held?.kind) { this.draw(f.o.tool); this.begin(f); return; }
    if (this.held) {
      if (c.tip && this.guarda?.(this.held)) return;
      if (c.quarter) { this.user = Math.round(this.user / (Math.PI / 2)) * (Math.PI / 2) + Math.PI / 2; this.h.audio.cloth(0.6); } if (c.tip) { const r = _x.set(Math.cos(this.cam.yaw), 0, -Math.sin(this.cam.yaw)); const local = _q.setFromAxisAngle(UP, this.cam.yaw - this.yaw0 + this.user).invert(); const ax = r.applyQuaternion(local); ax.set(Math.abs(ax.x) >= Math.abs(ax.z) ? Math.sign(ax.x) : 0, 0, Math.abs(ax.x) >= Math.abs(ax.z) ? 0 : Math.sign(ax.z)); this.spin.premultiply(_r.setFromAxisAngle(ax, Math.PI / 2)).normalize(); this.h.audio.cloth(0.6); } this.user += c.wheel * 0.13;
      const tool = KINDS[this.held.kind].tool; if (f?.t === 'socket' && (click || e)) { const o = this.held; this.letGo(); this.seat(f.o, o, false); return; } if (f?.t === 'stick' && (click || e)) { this.stick(f.o); return; }
      if (tool && click && f && (f.t === 'point' || f.t === 'handle')) { this.begin(f); return; } if (e || (click && !tool)) { this.put(); return; } return;
    }
    if (!(click || e) || !f) return; if (f.t === 'prop') this.take(f.o); else if (f.t === 'point' || f.t === 'handle') this.begin(f);
  }

  /** The nearest one nobody else is using. */
  spare(tool: string, vale = (_o: Prop) => true) { let b: Prop | null = null, d = 1e9; for (const o of this.h.props.list) if (o.kind === tool && o.alive && vale(o)) { const l = o.pos.distanceToSquared(this.eye); if (l < d) { d = l; b = o; } } return b; }
  /** Off the belt and into the hand; what was in the hand goes where the tool was. */
  private draw(tool: string) { const o = this.spare(tool); if (!o) return; const was = this.letGo(), p = o.pos.clone(), q = o.quat.clone(); if (was) { was.body.setTranslation(p, true); was.body.setRotation(q, true); was.body.setLinvel({ x: 0, y: 0, z: 0 }, true); was.pos.copy(p); was.prev.copy(p); } const r = _x.copy(this.eye).addScaledVector(this.dir, 0.35).addScaledVector(UP, -0.35); o.body.setTranslation(r, true); o.pos.copy(r); o.prev.copy(r); this.take(o); }

  // ------------------------------------------------------------------ holding
  take(o: Prop, near = true) {
    const s = this.sockets.find((q) => q.by === o); this.origen = { o, p: o.pos.clone(), q: o.quat.clone(), s: s ?? null }; if (s) this.free(s, false); this.held = o; this.yaw0 = this.cam.yaw; this.user = 0; this.stuckT = 0; o.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true); o.body.setGravityScale(0, true); this.mask(o, true); this.spin.copy(o.quat);
    // straighten things that are lying nearly square; leave deliberate tilts alone
    const u = _x.set(0, 1, 0).applyQuaternion(o.quat); if (u.y > 0.8) this.spin.setFromAxisAngle(UP, 2 * Math.atan2(o.quat.y, o.quat.w)); else if (KINDS[o.kind].shape === 'bin') this.spin.setFromAxisAngle(UP, this.cam.yaw); if (KINDS[o.kind].tool) this.spin.setFromAxisAngle(UP, this.cam.yaw + Math.PI); if (KINDS[o.kind].flat) this.spin.setFromAxisAngle(UP, this.cam.yaw + Math.PI); if (o.kind.startsWith('pre_')) this.spin.setFromAxisAngle(UP, this.cam.yaw);
    if (near) this.h.audio.impact(KINDS[o.kind].sound, 0.7, o.pos); this.onTake(o); this.cells.set('own:' + (o.net ?? o.id), this.cells.me);
  }
  /** Lo que se lleva en el modo centrado no choca con nada. */
  mudo(o: Prop, on = true) { for (let i = 0; i < o.body.numColliders(); i++) o.body.collider(i).setCollisionGroups(on ? 0 : groups(KINDS[o.kind].soft ? G.SOFT : G.PROP, 0xffff)); }
  /** Cómo queda derecho lo que se lleva. */ get recto() { return this.spin; }
  /** An open carton that nobody is holding stays put when you work in it. */
  steady(o: Prop, on: boolean) { if (KINDS[o.kind].shape === 'bin') o.body.setAdditionalMass(on ? 34 : 0, true); }
  private mask(o: Prop, held: boolean) { this.steady(o, !held); const k = KINDS[o.kind], g = k.soft ? G.SOFT : G.PROP; for (let i = 0; i < o.body.numColliders(); i++) o.body.collider(i).setCollisionGroups(groups(g, held ? (k.tool ? 0 : 0xffff & ~G.PLAYER) : 0xffff)); }
  letGo() { const o = this.held; if (!o) return null; this.held = null; if (o.alive) { o.body.setGravityScale(1, true); this.mask(o, false); } return o; }
  /** Let go: gently if the hand was still, thrown if it was not. */
  put() { const o = this.letGo(); if (!o) return; const v = o.body.linvel(), l = Math.hypot(v.x, v.y, v.z), k = l < 0.8 ? 0.3 : Math.min(1.25, 6 / l); o.body.setLinvel({ x: v.x * k, y: v.y * k, z: v.z * k }, true); const w = o.body.angvel(); if (l < 0.8) o.body.setAngvel({ x: w.x * 0.2, y: w.y * 0.2, z: w.z * 0.2 }, true); this.h.audio.cloth(l > 2.5 ? 1.6 : 0.5); this.onLet(o); }
  private clear(o: Prop, x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number) { const c = o.body.collider(0), shape = KINDS[o.kind].shape === 'bin' ? new RAPIER.Cuboid(...(halfOf(o, _h).toArray() as [number, number, number])) : c.shape; const off = KINDS[o.kind].off; const p = off ? _x.set(...off).applyQuaternion(this.wantQ) : _x.set(0, 0, 0); const q = KINDS[o.kind].flat ? _s.copy(this.wantQ).multiply(_r.set(Math.SQRT1_2, 0, 0, Math.SQRT1_2)) : this.wantQ; const k = this.ph.world.castShape({ x: x + p.x, y: y + p.y, z: z + p.z }, q, { x: dx, y: dy, z: dz }, shape, 0, max, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, groups(G.PLAYER, G.WORLD | G.PROP | G.SOFT), undefined, this.h.player.body, (k) => { const b = this.h.props.byCollider.get(k.handle); return b !== o; }); return k ? k.time_of_impact : max; }
  /** Where the held thing should be, given where the eyes are pointed; then pull it there like a hand would. */
  private pull() {
    const o = this.held!, k = KINDS[o.kind]; if (!o.alive) { this.held = null; return; } const f = this.focus, pos = o.pos, W = this.want, wq = this.wantQ; const half = halfOf(o, V());
    wq.setFromAxisAngle(UP, this.cam.yaw - this.yaw0 + this.user).multiply(this.spin); const ext = spread(half, wq, V()); const free = 0.55 + Math.max(half.x, half.z) * 1.1; let ease = 13;
    if (k.tool) { const p = this.busy?.t === 'point' ? this.busy.o : f?.t === 'point' ? f.o : null; if (p) { const at = p.at(V()); if (p.to) at.copy(this.along(p, at)); this.pose(p, at, W, wq, this.busy ? 0 : 0.06); ease = 22; } else { const r = _x.set(Math.cos(this.cam.yaw), 0, -Math.sin(this.cam.yaw)); W.copy(this.eye).addScaledVector(this.dir, 0.5).addScaledVector(r, 0.17).addScaledVector(UP, -0.2); wq.setFromAxisAngle(UP, this.cam.yaw + Math.PI).multiply(_q.setFromAxisAngle(_b.set(1, 0, 0), this.cam.pitch * 0.8)); if (o.kind === 'wrench' || o.kind === 'torque') wq.multiply(_q.setFromAxisAngle(_b.set(1, 0, 0), -0.5)); } }
    else if (f?.t === 'socket') { f.o.at(W); f.o.quat(wq); W.addScaledVector(_x.subVectors(this.eye, W).normalize(), 0.05); ease = 16; }
    else if (f?.t === 'stick' && this.hit) { this.flat(wq); W.copy(this.hit.p).addScaledVector(this.hit.n, 0.03); ease = 20; }
    else if (this.hit && Math.abs(this.hit.n.y) > 0.35 ? this.hit!.n.y > 0 : this.hit?.o && KINDS[this.hit.o.kind].shape === 'bin') {
      const q = this.hit!; const bin = q.o && KINDS[q.o.kind].shape === 'bin' ? q.o : null; W.copy(q.p); if (Math.abs(q.n.y) < 0.35) W.addScaledVector(q.n, (Math.abs(q.n.x) > 0.5 ? ext.x : ext.z) + 0.004);
      const over = bin ?? this.h.props.list.find((b) => KINDS[b.kind].shape === 'bin' && b !== o && inside(b, q.p)); if (over && over !== o) { const by = 2 * Math.atan2(over.quat.y, over.quat.w), my = this.cam.yaw - this.yaw0 + this.user + 2 * Math.atan2(this.spin.y, this.spin.w), e = wrap((my - by) * 4) / 4; if (Math.abs(e) < 0.32) wq.premultiply(_q.setFromAxisAngle(UP, -e)); fitIn(over, W, spread(half, wq, ext)); }
      const top = Math.max(q.p.y + ext.y + 0.35, pos.y); let y = top - this.clear(o, W.x, top, W.z, 0, -1, 0, 2.6); const flat = Math.hypot(W.x - pos.x, W.z - pos.z); if (flat > 0.045) { // on the way there, go over things rather than through them
        const dx = (W.x - pos.x) / flat, dz = (W.z - pos.z) / flat, room = this.clear(o, pos.x, pos.y + 0.012, pos.z, dx, 0, dz, flat); if (room < flat - 0.01) { y = Math.max(y, pos.y + 0.16); const l = Math.max(0, room - 0.012) / flat; W.x = pos.x + (W.x - pos.x) * l; W.z = pos.z + (W.z - pos.z) * l; } else y = Math.max(y + 0.05, Math.min(pos.y, y + 0.05)); } else y += 0.008; W.y = y;
    } else { const d = Math.min(free, this.hit ? Math.max(0.35, this.hit.p.distanceTo(this.eye) - Math.max(ext.x, ext.z)) : free); W.copy(this.eye).addScaledVector(this.dir, d); W.y = Math.max(W.y - ext.y * 0.35, this.h.p.y + ext.y + 0.02); }
    if (k.tool && this.busy?.t === 'point' && this.busy.o.mode === 'turn' && W.distanceTo(pos) < 0.5) { o.body.setTranslation(_a.lerpVectors(pos, W, 0.7), true); o.body.setRotation(_q.copy(o.quat).slerp(wq, 0.75), true); o.body.setLinvel({ x: 0, y: 0, z: 0 }, true); o.body.setAngvel({ x: 0, y: 0, z: 0 }, true); this.stuckT = 0; return; }
    const m = o.body.mass(), g = ease / (1 + m / 16), v = _a.subVectors(W, pos).multiplyScalar(g), cap = 5.5 / (1 + m / 30); if (v.length() > cap) v.setLength(cap); const s = this.h.p; o.body.setLinvel({ x: v.x + s.vx * 0.9, y: v.y, z: v.z + s.vz * 0.9 }, true);
    _q.copy(wq).multiply(_r.copy(o.quat).invert()); if (_q.w < 0) _q.set(-_q.x, -_q.y, -_q.z, -_q.w); const an = 2 * Math.acos(clamp(_q.w, -1, 1)), sn = Math.sqrt(1 - Math.min(1, _q.w * _q.w)); const aw = sn > 1e-3 ? Math.min(an * 15, 11) / (1 + m / 25) / sn : 0; o.body.setAngvel({ x: _q.x * aw, y: _q.y * aw, z: _q.z * aw }, true);
    // caught on something for too long: it slips out
    const gap = W.distanceTo(pos); this.stuckT = gap > 0.95 ? this.stuckT + STEP : 0; if (this.stuckT > 0.7) { this.letGo(); this.h.audio.cloth(1.2); }
  }
  /** Tools point along +z of their own model. */
  pose(p: Point, at: V3, W: V3, wq: Q4, back: number) {
    if (p.pose && this.busy) { p.pose(W, wq); return; } const d = p.dir(_d).normalize();
    const up = _b.set(0, 1, 0); if (Math.abs(d.y) > 0.8) up.set(-Math.sin(this.cam.yaw), 0, -Math.cos(this.cam.yaw)); const x = _c.crossVectors(up, d).normalize(); _m.makeBasis(x, _a.crossVectors(d, x), _h.copy(d)); wq.setFromRotationMatrix(_m);
    if (p.tool === 'regadera') { const q = this.cam.yaw, k = this.busy ? p.vuelco?.() ?? 1 : 0.12, g = 0.95, fx = -Math.sin(q), fz = -Math.cos(q), sx = Math.cos(q), sz = -Math.sin(q); wq.setFromAxisAngle(UP, q + Math.PI + g).multiply(_s.setFromAxisAngle(_a.set(1, 0, 0), 0.62 * k)); W.set(at.x + sx * 0.24 - fx * 0.14, at.y + 0.13 - back * 0.25, at.z + sz * 0.24 - fz * 0.14); return; }
    W.copy(at).addScaledVector(d, -0.05 - back);
  }
  private flat(q: Q4) { const n = this.hit!.n, up = _b.set(-Math.sin(this.cam.yaw), 0, -Math.cos(this.cam.yaw)); if (Math.abs(n.y) < 0.5) up.set(0, 1, 0); up.addScaledVector(n, -up.dot(n)).normalize(); const x = _c.crossVectors(up, n).normalize(); _m.makeBasis(x, _a.copy(n), _h.copy(up).negate()); q.setFromRotationMatrix(_m); q.multiply(_s.setFromAxisAngle(UP, this.user)); }
  private stick(onto: Prop) { const o = this.held!, t = this.stickers.find((q) => q.kinds.includes(o.kind))!, q = this.hit!; const wq = this.flat2(); const inv = _q.copy(onto.quat).invert(), p = V().copy(q.p).addScaledVector(q.n, 0.003).sub(onto.pos).applyQuaternion(inv), lq = Q().copy(inv).multiply(wq); this.letGo(); this.h.audio.impact('card', 1.2, q.p); this.h.audio.cloth(1.3); t.stuck(o, onto, p, lq); }
  private flat2() { const q = Q(); this.flat(q); return q; }

  // ------------------------------------------------------------------ sockets
  seat(s: Socket, o: Prop, remote: boolean) { if (this.held === o) this.letGo(); s.by = o; const p = s.at(V()), q = s.quat(Q()); o.body.setBodyType(RAPIER.RigidBodyType.Fixed, true); o.body.setTranslation(p, true); o.body.setRotation(q, true); o.body.setGravityScale(1, true); o.pos.copy(p); o.quat.copy(q); o.moving = true; for (let i = 0; i < o.body.numColliders(); i++) o.body.collider(i).setCollisionGroups(groups(G.PROP, 0xffff)); this.h.audio.impact(KINDS[o.kind].sound, 1.6, p); this.h.audio.clunk(0.5); if (!remote) this.cells.set('s:' + s.id, o.net ?? ''); s.seated?.(o, remote); }
  free(s: Socket, remote: boolean) { const o = s.by; if (!o) return; s.by = null; o.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true); if (!remote) this.cells.set('s:' + s.id, ''); s.freed?.(o, remote); }

  // ------------------------------------------------------------------ working on something
  /** an arc seen edge on looks the same coming and going: when in doubt, carry on to the other end */ private way = 1;
  begin(f: Exclude<Focus, null>) { this.busy = this.focus = f; this.work = 0; if (f.t === 'handle') { this.way = f.o.v < 0.5 ? 1 : -1; f.o.grab?.(); this.h.audio.cloth(0.7); } else if (f.t === 'point' && (f.o.mode === 'turn' || f.o.mode === 'trazo')) this.h.capture(true); if (f.t === 'point') f.o.empieza?.(this); }
  /** Lo que estaba sujeto se suelta y se queda en la mano. */
  arranca(o: Prop) { this.endWork(); this.take(o); }
  /** Deja lo que estuviera haciendo. */
  deja() { this.endWork(); }
  private endWork() { const f = this.busy; if (!f) return; this.busy = null; this.tremor = 0; this.h.capture(this.centro.on); if (f.t === 'point') f.o.rest?.(this); else if (f.t === 'handle') f.o.let?.(f.o.v); }
  working(c: Command) {
    this.dx = clamp(c.aimX, -60, 60); this.dy = clamp(c.aimY, -60, 60); const f = this.busy!; if ((!c.hold && !(f.t === 'point' && f.o.dura?.())) || ((f.t === 'point' || f.t === 'handle') && !f.o.on())) { this.endWork(); this.pick(); return; } this.ray();
    if (f.t === 'handle') { // follow the eyes: the value whose grip lies closest to the line of sight
      const o = f.o; let best = 1e9, bv = o.v; for (let i = -24; i <= 24; i++) { const v = clamp(o.v + i * 0.012, 0, 1); o.at(v, _c); _a.subVectors(_c, this.eye); const d = Math.max(0.1, _a.dot(this.dir)), e = Math.sqrt(Math.max(0, _a.lengthSq() - d * d)) / d + Math.abs(i) * 1e-5 + (i * this.way < 0 ? Math.abs(i) * 0.0015 : 0); if (e < best) { best = e; bv = v; } } const sp = (o.speed ?? 2.4) * STEP; let v = o.v + clamp(bv - o.v, -sp, sp); if (o.gate) { const g = o.gate(v); v = g > v && v < o.v ? v : g; } this.setHandle(o, v);
    } else if (f.t === 'point') { const o = f.o; const t = clamp(c.turn, -0.5, 0.5); if (o.mode === 'turn') this.work += t; const old = o.v; const v = clamp(o.work(this, t, STEP), 0, 1); this.setPoint(o, v); if (o.mode === 'hold') { this.tremor = 1; void old; } }
  }

  // ------------------------------------------------------------------ housekeeping, first person or not
  tidy() {
    for (const o of this.handles) if (o.rest && !(this.busy?.t === 'handle' && this.busy.o === o)) { const v = o.rest(o.v, STEP); if (Math.abs(v - o.v) > 1e-4) this.setHandle(o, v); }
    this.settle();
  }
  /** Seated things go where their sockets go. */
  settle() {
    if (this.tick % 20 === 0) for (const s of this.sockets) if (!s.by) { const o = this.names.get(this.cells.str('s:' + s.id)); if (o && o !== this.held && !this.sockets.some((q) => q.by === o)) this.seat(s, o, true); }
    for (const s of this.sockets) { if (s.by && !s.by.alive) s.by = null; if (s.by) { s.at(_a); s.quat(_q); const o = s.by; if (o.pos.distanceToSquared(_a) > 1e-8 || Math.abs(o.quat.dot(_q)) < 0.99999) { o.body.setTranslation(_a, false); o.body.setRotation(_q, false); o.prev.copy(o.pos); o.prevQ.copy(o.quat); o.pos.copy(_a); o.quat.copy(_q); o.moving = true; } } if (s.ghost) this.ghost(s); }
  }
  private ghost(s: Socket) {
    let g = this.ghosts.get(s); const mine = !!this.held && s.takes.includes(this.held.kind); const show = !s.by && s.on() && this.on && (mine || (!s.shy && !this.held)); if (!g) { if (!show) return; g = this.h.studio.make(s.takes[0]); g.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh) { m.material = this.ghostMat; m.castShadow = m.receiveShadow = false; m.renderOrder = 4; } }); this.ghosts.set(s, g); this.h.fx.group.add(g); } g.visible = show; if (show) { s.at(g.position); s.quat(g.quaternion); if (this.held && mine) g.scale.copy(this.held.scale); }
  }
  /** Things fixed to loose props, drawn between ticks. */
  frame(k: number) { for (const f of this.follow) { const o = f.o; f.g.visible = o.alive; if (!o.alive) continue; if (o.moving) { _q.slerpQuaternions(o.prevQ, o.quat, k); _a.lerpVectors(o.prev, o.pos, k); } else { _q.copy(o.quat); _a.copy(o.pos); } f.g.position.copy(f.p).applyQuaternion(_q).add(_a); f.g.quaternion.copy(_q).multiply(f.q); } }

  /** Hands go where the work is. */
  arms() {
    const s = this.h.p, o = this.held; s.handL = s.handR = null; s.bend = this.crouch * 0.3; const y = this.cam.yaw, r = _x.set(Math.cos(y), 0, -Math.sin(y)); const f = this.busy;
    if (o) { const h = halfOf(o, _h), e = spread(h, o.quat, _b), w = Math.abs(r.x) * e.x + Math.abs(r.z) * e.z; if (KINDS[o.kind].tool) { s.handR = [o.pos.x, o.pos.y - 0.01, o.pos.z]; const m = AGARRE[o.kind]; if (m) { const g = _a.set(...m).applyQuaternion(o.quat).add(o.pos); s.handR = [g.x, g.y, g.z]; } if (o.kind === 'hilo') { const g = _a.set(0.112, 0, 0).applyQuaternion(o.quat).add(o.pos); s.handR = [g.x, g.y, g.z]; g.set(-0.112, 0, 0).applyQuaternion(o.quat).add(o.pos); s.handL = [g.x, g.y, g.z]; } if (f?.t === 'point' && f.o.mode === 'turn') { const g = _a.set(0, 0, -0.07).applyQuaternion(o.quat).add(o.pos); s.handR = [g.x, g.y, g.z]; const p = f.o.at(_c); s.handL = [p.x - r.x * 0.12, p.y, p.z - r.z * 0.12]; } }
      else { s.handR = [o.pos.x + r.x * (w + 0.015), o.pos.y - e.y * 0.25, o.pos.z + r.z * (w + 0.015)]; if (w > 0.055 || o.body.mass() > 2) s.handL = [o.pos.x - r.x * (w + 0.015), o.pos.y - e.y * 0.25, o.pos.z - r.z * (w + 0.015)]; } }
    if (f?.t === 'point' && f.o.manos) { const dos = f.o.manos(_c, _a); s.handR = [_c.x, _c.y, _c.z]; if (dos) s.handL = [_a.x, _a.y, _a.z]; } else if (f?.t === 'point' && !o) { const p = f.o.at(_c); s.handR = [p.x, p.y, p.z]; }
    if (f?.t === 'handle') { const p = f.o.at(f.o.v, _c); s.handR = [p.x, p.y, p.z]; }
  }
  /** One label by the reticle, the two or three things the buttons do, and how far along the work is. */
  private show(hints: Hint[]) {
    if (this.mando) { hints.push(...this.pistas); if (ui.get().hand) ui.set({ hand: null }); return; }
    const to = this.taking; if (to) { hints.push({ key: 'click', text: 'Dárselo' }); if (this.lastGood !== 'give' + to.id || !ui.get().hand) { this.lastGood = 'give' + to.id; ui.set({ hand: { label: to.name, v: -1, band: null, kind: 'give', busy: false } }); } return; }
    const f = this.busy ?? this.focus, o = this.held; let label = '', v = -1, band: [number, number] | null = null; const text = (t: Thing) => (typeof t.label === 'function' ? t.label() : t.label);
    if (f?.t === 'point') { label = text(f.o); v = f.o.mudo ? -1 : f.o.v; band = f.o.band ?? null; hints.push({ key: f.o.mode === 'turn' ? (this.busy ? 'turn' : 'hold') : f.o.mode === 'trazo' && this.busy ? 'trazo' : 'hold', text: f.o.prompt }); } else if (f?.t === 'handle') { label = text(f.o); hints.push({ key: 'hold', text: 'Mantén y mueve' }); } else if (f?.t === 'socket') { label = text(f.o); hints.push({ key: 'click', text: 'Encajar' }); } else if (f?.t === 'stick') { label = 'Pegar aquí'; hints.push({ key: 'click', text: 'Pegar' }); } else if (f?.t === 'prop') { label = o ? '' : this.nombre(f.o) ?? KINDS[f.o.kind].label; if (!o) hints.push({ key: 'click', text: 'Coger' }); }
    if (o && !this.busy) { if (!KINDS[o.kind].tool) { if (f?.t !== 'socket' && f?.t !== 'stick') hints.push({ key: 'click', text: 'Dejar' }); hints.push({ key: 'quarter', text: 'Girar' }); if (!o.kind.startsWith('pre_')) hints.push({ key: 'tip', text: this.nombre(o) ? 'A la bolsa' : 'Volcar' }); } else hints.push({ key: 'interact', text: 'Dejar' }); } if (!this.busy && !o && !f) hints.push({ key: 'crouch', text: 'Agacharse' }); hints.push({ key: 'view', text: 'Salir' });
    const q = Math.round(v * 50) / 50, old = ui.get().hand; const key = `${label}|${q}|${f?.t ?? ''}|${this.busy ? 1 : 0}`; if (key !== this.lastGood || !old) { this.lastGood = key; ui.set({ hand: { label, v: q, band, kind: f?.t ?? '', busy: !!this.busy, mudo: this.busy?.t === 'point' && !!this.busy.o.mudo } }); }
  }
}
/** Is a point within an open box, or just above it? */
export function inside(b: Prop, p: V3, grow = 0.02) { const h = halfOf(b, V()), l = V().copy(p).sub(b.pos).applyQuaternion(Q().copy(b.quat).invert()); return Math.abs(l.x) < h.x + grow && Math.abs(l.z) < h.z + grow && l.y > -h.y + 0.01 && l.y < h.y + 0.1; }
/** Nudge a target so that something which could fit does not catch on the wall of the box it is going into. */
function fitIn(b: Prop, W: V3, ext: V3) { const h = halfOf(b, V()), inv = Q().copy(b.quat).invert(), l = V().copy(W).sub(b.pos).applyQuaternion(inv); const yaw = 2 * Math.atan2(b.quat.y, b.quat.w), sw = Math.abs(Math.sin(yaw)) > 0.7; const ex = sw ? ext.z : ext.x, ez = sw ? ext.x : ext.z; const mx = h.x - 0.012 - ex, mz = h.z - 0.012 - ez; if (mx > 0) l.x = clamp(l.x, -mx, mx); if (mz > 0) l.z = clamp(l.z, -mz, mz); l.applyQuaternion(b.quat).add(b.pos); W.x = l.x; W.z = l.z; }
