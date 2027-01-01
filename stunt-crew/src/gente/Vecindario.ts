/** La gente con cuerpo: quién está cerca, por dónde aparece sin que se note, qué hace cuando llega, con quién se para y cómo te mira. */
import { voces } from '../audio/Voces';
import * as THREE from 'three/webgpu';
import { NAMES, type PersonId } from '../org/catalog';
import { org } from '../org/org';
import { G, Physics, RAPIER, groups } from '../physics/Physics';
import { Actor, Gesture, invite } from '../play/Cast';
import { NODOS, type P2 } from '../play/mundo/Grafo';
import type { CastMap } from './tipos';
import { Corrillo, Hablante } from './Corrillo';
import { alPasar } from './Charla';
import { recibe } from './Comercio';
import { Navega } from './Navega';
import { bandaDe, esPolicia } from '../org/hampa';
import { PERSONAS, suerte, VECINOS } from './Persona';
import * as R from './Rutina';
import { animo, CARA, citaDe, etapa, ficha, pon, presencia, reloj, seLlevan, sonado } from './Vida';

/** Alguien del pueblo, esté a la vista o no. */
export interface Vivo { id: PersonId; a: Actor | null; pide: boolean; /** a qué rato del día está yendo, o en cuál está */ t: R.Tramo | null; llego: boolean; /** en la tienda a la que va o en la que está */ tienda?: string; dentro?: boolean; /** ocupado contigo hasta */ hasta: number; /** parado a lo suyo */ charla: number; /** no quiere más conversación hasta */ harto: number; /** le toca cambiar de postura */ pose: number; ojo: number; /** entra o sale por su puerta */ puerta: number; detras: number; /** viene hacia ti */ viene: number; saludado: number; atasco: number; choca: number; /** turnos sin poder aparecer porque se le vería */ espera: number; /** otra cosa lleva sus pasos: un encargo, una disputa, una patrulla */ mando?: boolean }
export const vivo = (id: PersonId): Vivo => ({ id, a: null, pide: false, t: null, llego: false, hasta: 0, charla: 0, harto: 0, pose: 0, ojo: 0, puerta: 0, detras: 0, viene: 0, saludado: -999, atasco: 0, choca: 0, espera: 0 });
interface Entorno { ph: Physics; scene: THREE.Object3D; grupo: THREE.Object3D; camara: THREE.PerspectiveCamera; cast: CastMap; yo: () => { x: number; y: number; z: number; yaw: number; speed: number }; max: number; /** en mitad de un susto */ susto: (a: Actor) => boolean; hablando: () => boolean; di: (id: PersonId, t: string, sec: number, sub: boolean) => void; coches: () => { x: number; z: number }[] }
const D = Math.hypot, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Una puerta que se abre en la fachada: la hoja gira y detrás está oscuro. */
class Puerta { g = new THREE.Group(); private hoja = new THREE.Group(); k = 0; on = true; t = 0; constructor(public id: PersonId, [x, z, y]: [number, number, number], alto = 0.16) { const neg = new THREE.Mesh(GEO_V, NEGRO), leaf = new THREE.Mesh(GEO_H, MADERA), pomo = new THREE.Mesh(GEO_P, LATON); neg.position.set(0, 1.1, -0.2); this.hoja.position.set(-0.54, 1.09, -0.15); leaf.position.x = 0.54; pomo.position.set(0.98, -0.06, 0.05); leaf.castShadow = true; this.hoja.add(leaf, pomo); this.g.add(neg, this.hoja); this.g.position.set(x, alto, z); this.g.rotation.y = y; } tick(dt: number) { this.t += dt; this.k += ((this.on ? 1 : 0) - this.k) * Math.min(1, dt * 4.5); this.hoja.rotation.y = -this.k * 1.75; return this.on || this.k > 0.015; } }
const GEO_V = new THREE.PlaneGeometry(1.1, 2.2), GEO_H = new THREE.BoxGeometry(1.08, 2.16, 0.045), GEO_P = new THREE.SphereGeometry(0.03, 10, 8), NEGRO = new THREE.MeshBasicMaterial({ color: 0x070605 }), MADERA = new THREE.MeshStandardMaterial({ color: 0x33241a, roughness: 0.62 }), LATON = new THREE.MeshStandardMaterial({ color: 0x8a6c3a, roughness: 0.35, metalness: 0.9 });

export class Vecindario {
  vivos = new Map<PersonId, Vivo>(); nav: Navega; corrillos: Corrillo[] = []; private puertas: Puerta[] = []; t = 0; private lento = 0; private frustum = new THREE.Frustum(); private m = new THREE.Matrix4(); private brinco = -99; private min = -1; private dia = -1; /** nadie cambia de sitio por su cuenta */ pausa = false; /** para las pruebas */ cuenta = { saltos: 0, apariciones: 0 };
  constructor(private e: Entorno, ids: PersonId[]) { this.nav = new Navega(e.ph); for (const id of ids) this.vivos.set(id, vivo(id)); }
  private lejos(p: P2) { const s = this.e.yo(); return D(p.x - s.x, p.z - s.z); }
  /** ¿Se ve desde donde mira quien juega? */
  visto(x: number, z: number) { const c = this.e.camara, d = this.lejos({ x, z }); if (d < 7) return true; if (d > 74) return false; this.m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); this.frustum.setFromProjectionMatrix(this.m); if (!this.frustum.intersectsSphere(new THREE.Sphere(new THREE.Vector3(x, 1, z), 1.3))) return false; const o = c.position; for (const y of [0.9, 1.6]) { const v = { x: x - o.x, y: y - o.y, z: z - o.z }, l = Math.hypot(v.x, v.y, v.z); const q = this.e.ph.world.castRay(new RAPIER.Ray(o, { x: v.x / l, y: v.y / l, z: v.z / l }), l - 0.4, true, undefined, groups(G.PLAYER, G.WORLD)); if (!q) return true; } return false; }
  private esVecino(id: PersonId) { return VECINOS.includes(id) || !!bandaDe(id); }

  // ------------------------------------------------------------------ aparecer y desaparecer
  async trae(v: Vivo, ya = false) { if (v.pide || v.a) return; v.pide = true; await invite(this.e.ph, this.e.scene, this.e.cast, [v.id]); const a = this.e.cast[v.id]!, p = PERSONAS[v.id]; v.a = a; a.suelo = true; a.paso = p.porte[0]; a.s.porte = [p.porte[1], p.porte[2]]; a.brio = 0.35 + p.r.sociable * 0.6 + p.r.impulsivo * 0.35 - p.r.timido * 0.3; a.hide(); this.situa(v, ya); }
  /** Lo pone donde le toca estar en este minuto. */
  private coloca(v: Vivo, d: R.Donde) { const a = v.a!; let { x, z } = d; if (d.anda && !this.nav.libre(x, z)) { const n = this.nav.ruta({ x, z }, { x: x + 0.01, z })[0]; if (!this.nav.libre(n.x, n.z)) for (let r = 0.4; r < 3; r += 0.4) { const k = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ x: x + Math.sin(i * 0.785) * r, z: z + Math.cos(i * 0.785) * r })).find((p) => this.nav.libre(p.x, p.z)); if (k) { x = k.x; z = k.z; break; } } else ({ x, z } = n); } a.put(x, 0.16, z, d.yaw); a.ciego = false; v.t = d.t; v.llego = false; v.dentro = false; v.tienda = d.t.dentro || undefined; v.puerta = 0; this.cuenta.apariciones++; if (d.anda) this.camina(v); else { this.llega(v); if (d.t.sienta) { a.sentado = true; a.s.sentado = 1; } } }
  /** Su sitio está a la vista y vacío: viene andando desde la esquina más cercana que no se ve. */
  private llegaDeLejos(v: Vivo, d: R.Donde) { const n = NODOS.filter((q) => { const l = D(q.x - d.x, q.z - d.z); return l > 4 && l < 60 && this.lejos(q) > 9; }).sort((a, b) => D(a.x - d.x, a.z - d.z) - D(b.x - d.x, b.z - d.z)).find((q) => !this.visto(q.x, q.z)); if (!n) return; this.coloca(v, { ...d, x: n.x, z: n.z, yaw: Math.atan2(d.x - n.x, d.z - n.z), anda: true }); }
  private portal(v: Vivo, alto = 0.16) { const p = R.portal(v.id); let q = this.puertas.find((o) => o.id === v.id); if (!q) { q = new Puerta(v.id, p, alto); this.puertas.push(q); this.e.grupo.add(q.g); } q.on = true; q.t = 0; return p; }
  /** Sale de casa por la puerta. */
  private sale(v: Vivo) { const a = v.a!, [x, z, y] = this.portal(v), fx = Math.sin(y), fz = Math.cos(y); a.put(x - fx * 0.75, 0.16, z - fz * 0.75, y); a.ciego = true; v.puerta = 1; v.t = R.toca(v.id).t; v.llego = false; v.dentro = false; v.tienda = v.t?.dentro || undefined; this.cuenta.apariciones++; a.ruta([{ x: x + fx * 0.9, z: z + fz * 0.9 }], false, () => { a.ciego = false; v.puerta = 0; this.camina(v); }); }
  /** Entra en casa por la puerta. */
  private entra(v: Vivo) { const a = v.a!, [x, z, y] = this.portal(v), fx = Math.sin(y), fz = Math.cos(y); a.ciego = true; v.puerta = 2; a.ruta([{ x, z }, { x: x - fx * 0.85, z: z - fz * 0.85 }], false, () => { a.hide(); a.ciego = false; v.puerta = 0; v.llego = true; }); }
  /** Hacia lo que toca ahora, comprobando que se puede pasar. */
  camina(v: Vivo, run = false) {
    const a = v.a, t = v.t; if (!a || !t || this.pausa) return; a.sentado = false; a.postura = ''; a.ojos = null; a.watch(null); v.llego = false; const s = a.s, des = this.tiendaDe(s);
    if (t.vuelta) { const L = R.sigueVuelta(t, s), c = L[0]; const d = D(c.x - s.x, c.z - s.z), P = d > 60 ? this.nav.ruta(s, t.vuelta[0]) : []; v.llego = true; a.ruta([...P, ...L], false, () => this.camina(v)); return; }
    if (D(t.x - s.x, t.z - s.z) < 0.25) return this.llega(v); const P = R.trayecto({ x: s.x, z: s.z, dentro: des }, t.casa ? { x: t.x, z: t.z } : t, this.nav.ruta); if (t.sienta) { const k = { x: t.x + Math.sin(t.yaw) * 0.5, z: t.z + Math.cos(t.yaw) * 0.5 }; P.splice(P.length - 1, 1, k, { x: t.x, z: t.z }); } a.ruta(P, run, () => this.llega(v));
  }
  /** En qué tienda está un punto. */ private tiendaDe(p: P2) { return this.dentroDe(p); } dentroDe: (p: P2) => string = () => '';
  private llega(v: Vivo) { const a = v.a!, t = v.t!; v.llego = true; v.pose = 0.5; if (t.casa) return this.entra(v); v.dentro = !!t.dentro; a.watch({ x: t.x + Math.sin(t.yaw) * 4, z: t.z + Math.cos(t.yaw) * 4 }); if (t.en === 'cita') a.watch(null); }
  /** Lo que hay que hacer con alguien ahora mismo. `ya` lo pone en su sitio sin esperar. */
  situa(v: Vivo, ya = false) {
    const a = v.a; if (!a || esPolicia(v.id) || v.mando) return; if (a.golpe.activo || this.e.susto(a) || v.puerta) return; const d = R.donde(v.id);
    if (!a.visible) { if (!d || (d.t.casa && !d.anda) || this.lejos(d) > 88) return; const u = R.umbral(v.id), deCasa = d.anda && D(d.x - u.x, d.z - u.z) < 2.6 && !d.t.casa; const tras = R.PUESTO[v.id] && d.t.que === 'trabaja' && !d.anda && this.lejos(d) > 4; /* quien atiende ya estaba detrás de su mostrador */ if (!ya && deCasa) return this.sale(v); if (!ya && !tras && this.t - this.brinco > 4 && this.visto(d.x, d.z)) { if ((v.espera += 1) > 7) { v.espera = 0; this.llegaDeLejos(v, d); } return; } v.espera = 0; this.coloca(v, d); return; }
    if (!d) { if (ya || !this.visto(a.s.x, a.s.z)) a.hide(); return; } if (ya) { if (d.t.casa && !d.anda) { a.hide(); return; } return this.coloca(v, d); }
    if (this.pausa) return; if (this.lejos(a.s) > 99) { const s = org.get(); if (v.t && !v.t.casa) pon(v.id, { pos: [Math.round(a.s.x * 10) / 10, Math.round(a.s.z * 10) / 10, s.day, Math.round(s.min * 10) / 10] }); a.hide(); return; }
    if (v.hasta > this.t || this.enCorro(v.id) || v.viene > 0) return; const t = R.toca(v.id).t; if (!t) return;
    if (!v.t || v.t.de !== t.de || v.t.x !== t.x || v.t.z !== t.z) { v.t = t; v.tienda = t.dentro || undefined; v.dentro = false; this.camina(v); } else if (!a.busy && !v.llego) this.camina(v); else if (!a.busy && v.llego && !t.vuelta && !t.casa && D(a.s.x - t.x, a.s.z - t.z) > 1.1 && t.en !== 'cita') this.camina(v); else if (!a.busy && t.vuelta && !this.lider(v)) this.camina(v);
  }
  enCorro(id: PersonId) { return this.corrillos.find((c) => !c.fin && c.tiene(id)) ?? null; }
  /** Con quién pasea, si va detrás de alguien. */
  private lider(v: Vivo) { const t = v.t; if (!t?.vuelta || !t.con || v.id < t.con) return null; const o = this.vivos.get(t.con); return o?.a?.visible && o.t?.vuelta && o.t.en === t.en && !o.a.golpe.activo && D(o.a.s.x - v.a!.s.x, o.a.s.z - v.a!.s.z) < 14 ? o : null; }

  // ------------------------------------------------------------------ cada instante
  /** Nadie ocupa el sitio de nadie: si dos cuerpos se tocan, cede quien anda, o los dos un poco. Quien está sentado no se mueve. */
  private separa(L: Vivo[], dt: number) {
    const A = L.filter((v) => v.a?.visible && !v.a.golpe.activo && !v.a.ciego && !v.puerta); for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const a = A[i].a!, b = A[j].a!, dx = b.s.x - a.s.x, dz = b.s.z - a.s.z, d = Math.hypot(dx, dz); if (d > 0.56) continue; const sa = (a.s.sentado ?? 0) > 0.05 || a.sentado, sb = (b.s.sentado ?? 0) > 0.05 || b.sentado; if (sa && sb) continue; const nx = d > 0.01 ? dx / d : Math.cos(i), nz = d > 0.01 ? dz / d : Math.sin(i), f = Math.min(0.56 - d, dt * 1.6), ka = sa ? 0 : sb ? 1 : a.busy === b.busy ? 0.5 : a.busy ? 0.8 : 0.2, tx = nz * f * 0.35, tz = -nx * f * 0.35; const pon = (s: { x: number; z: number }, x: number, z: number) => { if (this.nav.libre(s.x + x, s.z + z)) { s.x += x; s.z += z; } }; pon(a.s, -(nx * f - tx) * ka, -(nz * f - tz) * ka); pon(b.s, (nx * f - tx) * (1 - ka), (nz * f - tz) * (1 - ka)); }
  }
  tick(dt: number, gentes: Iterable<Vivo>) {
    this.t += dt; const s = this.e.yo(), o = org.get(), L = [...gentes]; const salto = this.min >= 0 && (o.day !== this.dia || Math.abs(o.min - this.min) > 12); this.min = o.min; this.dia = o.day; if (salto) { this.cuenta.saltos++; this.brinco = this.t; for (const c of this.corrillos) c.acaba(); this.corrillos = []; for (const v of L) { v.hasta = v.viene = 0; if (v.a && !v.a.golpe.activo) { v.puerta = 0; v.a.ciego = false; this.situa(v, true); } } }
    for (const v of L) { const a = v.a; if (!a?.visible) continue; this.anda(v, a, dt, s); }
    this.separa(L, dt); for (const c of this.corrillos) c.tick(dt); if (this.corrillos.some((c) => c.fin)) this.corrillos = this.corrillos.filter((c) => !c.fin); this.puertas = this.puertas.filter((p) => { const v = this.vivos.get(p.id); if (p.on && p.t > 1 && !(v?.puerta ?? 0)) p.on = false; if (p.t > 9) p.on = false; if (p.tick(dt)) return true; this.e.grupo.remove(p.g); return false; });
    if ((this.lento += dt) < 0.45) return; this.lento = 0; const cerca = [...this.vivos.values()].filter((v) => this.esVecino(v.id)).map((v) => { const d = v.a?.visible ? v.a.s : R.donde(v.id); return { v, d: d && !('t' in d && (d as R.Donde).t.casa && !(d as R.Donde).anda) ? this.lejos(d) : 1e9 }; }).sort((a, b) => a.d - b.d); let n = 0; for (const { v, d } of cerca) { if (v.a?.visible) { n++; this.situa(v); continue; } if (d > 88 || n >= this.e.max) continue; n++; if (!v.a) void this.trae(v); else this.situa(v); }
    for (const v of L) if (!this.esVecino(v.id)) this.situa(v); this.junta(L.filter((v) => v.a?.visible));
  }
  private anda(v: Vivo, a: Actor, dt: number, s: { x: number; z: number; speed: number }) {
    const quieto = !a.busy && !v.puerta, d = D(a.s.x - s.x, a.s.z - s.z), t = v.t, libre = v.hasta < this.t && !this.enCorro(v.id) && !this.e.susto(a) && !a.golpe.activo; v.harto = Math.max(0, v.harto - dt);
    // al lado de quien pasea contigo, a su paso
    const l = this.lider(v); if (l && libre) { const o = l.a!.s, fx = Math.sin(o.yaw), fz = Math.cos(o.yaw), x = o.x + fz * 0.84 + fx * 0.75, z = o.z - fx * 0.84 + fz * 0.75, e = (x - a.s.x) * fx + (z - a.s.z) * fz; a.prisa = Math.max(0.55, Math.min(1.7, (l.a!.paso / a.paso) * (1 + (e - 0.45) * 0.55))); if (l.a!.busy || D(x - a.s.x, z - a.s.z) > 1.2) a.go(x, z); } else if (v.viene <= 0) a.prisa = animo(v.id).k === 'cansado' ? 0.86 : etapa(v.id) === 'enfrentado' && d < 7 ? 1.25 : 1;
    if (a.atasco > 1.4) { a.atasco = 0; if (++v.atasco > 2 && !this.visto(a.s.x, a.s.z)) { v.atasco = 0; const q = R.donde(v.id); if (q) this.coloca(v, q); } else if (t && !v.puerta) { const g = this.nav.rodea(a.s, { x: a.s.x + Math.cos(a.s.yaw) * 1.1, z: a.s.z - Math.sin(a.s.yaw) * 1.1 })[0]; a.ruta([g], false, () => this.camina(v)); } }
    if (v.charla > 0 && (v.charla -= dt) <= 0 && libre && !a.busy) this.camina(v);
    if (v.viene > 0) { v.viene -= dt; a.ojos = s; if (d < 1.75) { a.para(); a.watch(s); v.viene = 0; v.hasta = this.t + 9; v.saludado = reloj(); const q = recibe(v.id); a.cara.animo = q.cara as never; a.gesture(q.k === 'molesto' ? 'cross' : 'hail', 1.3); this.e.di(v.id, q.t, 0.8 + q.t.length * 0.05, true); } else if (v.viene <= 0 || d > 16 || this.e.hablando()) { v.viene = 0; this.camina(v); } else if (!a.busy || this.t % 0.5 < dt) { const k = (d - 1.5) / d; a.go(a.s.x + (s.x - a.s.x) * k, a.s.z + (s.z - a.s.z) * k); } return; }
    if (!libre) { if (v.hasta >= this.t && quieto) a.watch(s); return; }
    // cada cual te mira, te saluda o te evita según lo que haya entre vosotros
    if (d < 4.2 && !this.e.hablando() && reloj() - v.saludado > 70 && Math.cos(Math.atan2(s.x - a.s.x, s.z - a.s.z) - a.s.yaw) > 0.1) { v.saludado = reloj(); const q = alPasar(v.id); if (q) { a.ojos = s; v.ojo = 2.4; a.cara.animo = q.cara as never; if (q.g) a.gesture(q.g, 1.4); else a.cabezada('asiente'); this.e.di(v.id, q.t, 0.7 + q.t.length * 0.05, true); } this.quiereHablar(v, a, d); }
    // la mirada suelta: quien pasa, algo lejos, tú
    if ((v.ojo -= dt) <= 0) { const r = PERSONAS[v.id].r, e = etapa(v.id); v.ojo = 1.1 + Math.random() * 2.6; if (d < 8) voces.acerca(v.id); if (!a.hablando) a.cara.animo = (CARA[animo(v.id).k] ?? '') as never; let m: P2 | null = null; if (d < 5.5 && Math.random() < 0.3 + r.curioso * 0.5 - r.timido * 0.3) m = e === 'enfrentado' ? { x: a.s.x * 2 - s.x, z: a.s.z * 2 - s.z } : s; if (!m) { const o = [...this.vivos.values()].filter((q) => q !== v && q.a?.visible && D(q.a.s.x - a.s.x, q.a.s.z - a.s.z) < 6)[Math.floor(Math.random() * 3)]; if (o && Math.random() < 0.6) m = o.a!.s; } const y = a.s.yaw + (Math.random() - 0.5) * 1.5; a.ojos = m ?? { x: a.s.x + Math.sin(y) * 6, z: a.s.z + Math.cos(y) * 6 }; }
    if (!quieto || !t) return; if (t.sienta && v.llego && Math.abs(wrap(t.yaw - a.s.yaw)) < 0.2) a.sentado = true;
    // lo que hace con las manos mientras está: el móvil, los brazos cruzados, un estirón
    if ((v.pose -= dt) <= 0) { v.pose = 5 + Math.random() * 9; a.postura = this.postura(v, t); if (t.que === 'movil' && Math.random() < 0.18) { a.gesture('llama', 6); a.speak(5, 'bueno ya te digo luego lo hablamos'); } if (t.que === 'mira' && !t.sienta) { const y = t.yaw + (Math.random() - 0.5) * 1.2; a.watch({ x: a.s.x + Math.sin(y) * 5, z: a.s.z + Math.cos(y) * 5 }); } }
  }
  private postura(v: Vivo, t: R.Tramo): Gesture { const r = PERSONAS[v.id].r, k = Math.random(); if (t.sienta) return k < 0.25 ? 'pantalla' : ''; if (t.que === 'movil') return k < 0.8 ? 'pantalla' : 'bolsillo'; if (t.que === 'estira') return k < 0.8 ? 'estira' : 'cadera'; if (t.que === 'trabaja') return k < 0.25 ? 'cadera' : k < 0.45 ? 'cross' : ''; if (k < 0.22) return 'pantalla'; if (k < 0.22 + r.desconfiado * 0.28) return 'cross'; if (k < 0.66) return r.timido > 0.4 ? 'junta' : 'bolsillo'; return k < 0.84 && r.sociable > 0.5 ? 'cadera' : ''; }
  /** Quien tiene algo que tratar se acerca: un encargo, ganas de comprar, una queja. Una vez al día. */
  private quiereHablar(v: Vivo, a: Actor, d: number) { const f = ficha(v.id), e = etapa(v.id), s = org.get(); if (e === 'enfrentado' || a.s.sentado || v.harto > 0 || d > 9 || v.t?.que === 'trabaja') return; const c = citaDe(v.id), cita = !!c && c.d === s.day && Math.abs(s.min - c.m) < 110, k = f.com, gana = !!k && (!!k.pide?.ok || (k.int >= 55 && f.ult < s.day) || (k.sat >= 0 && k.sat < 30 && f.ult < s.day)); if (!cita && !gana) return; if (!cita && suerte(v.id, s.day, 'viene') > 0.35 + PERSONAS[v.id].r.sociable * 0.5) return; v.viene = 9; v.harto = 120; }
  /** Quién se pone a hablar con quién. */
  private junta(L: Vivo[]) {
    const libre = (v: Vivo) => v.hasta < this.t && !v.viene && !v.puerta && v.harto <= 0 && !this.enCorro(v.id) && !v.a!.golpe.activo && !this.e.susto(v.a!) && v.t?.que !== 'trabaja' && !esPolicia(v.id) && !v.mando; if (this.corrillos.length > 4 || this.pausa) return;
    for (const v of L) { if (!libre(v)) continue; const a = v.a!, pareja = this.lider(v); if (pareja && libre(pareja) && Math.random() < 0.12) { this.abre([pareja, v], { anda: true, rondas: 2 }); continue; }
      if (v.t?.vuelta && v.t.con) continue; const cerca = L.filter((o) => o !== v && libre(o) && !(o.t?.vuelta && o.t.con) && D(o.a!.s.x - a.s.x, o.a!.s.z - a.s.z) < (v.llego && o.llego ? 2.3 : 2.6)); if (!cerca.length) continue; const o = cerca[0], q = seLlevan(v.id, o.id), dos = v.llego && o.llego && !a.busy && !o.a!.busy, d = D(o.a!.s.x - a.s.x, o.a!.s.z - a.s.z);
      if (dos) { if (Math.abs(q) < 4 && Math.random() < 0.9) continue; if (Math.random() < 0.3) this.abre([v, ...cerca.filter((p) => p.llego && !p.a!.busy && seLlevan(v.id, p.id) > 0).slice(0, 2), ...(q < 0 ? [o] : [])].filter((p, i, A) => A.indexOf(p) === i).slice(0, 3), { rondas: 2 + Math.floor(Math.random() * 3) }); }
      else if (q > 30 && !v.dentro && !o.dentro && !a.s.sentado && !o.a!.s.sentado && d > 0.8 && Math.random() < 0.22) { for (const p of [v, o]) p.a!.para(); this.abre([v, o], { rondas: 2, alFin: () => { for (const p of [v, o]) { p.harto = 90; p.a!.gesture('wave', 1.1); this.camina(p); } } }); }
      else if (v.choca < this.t) { v.choca = o.choca = this.t + 40; if (q < -10) { a.cara.animo = 'enfado'; o.a!.cara.animo = 'enfado'; a.ojos = { x: 2 * a.s.x - o.a!.s.x, z: 2 * a.s.z - o.a!.s.z }; v.ojo = 2; if (a.busy) a.cabezada('niega'); } else if (q > 15) { a.ojos = o.a!.s; o.a!.ojos = a.s; v.ojo = o.ojo = 1.6; a.cabezada('asiente'); if (PERSONAS[o.id].r.sociable > 0.5) o.a!.gesture('wave', 1.1); } } }
  }
  /** Empieza una conversación entre ellos. */
  abre(L: Vivo[], o: { anda?: boolean; rondas?: number; alFin?: () => void }) { if (L.length < 2 || L.some((v) => !v.a)) return null; const c = new Corrillo(L.map((v): Hablante => ({ id: v.id, a: v.a! })), { ...o, dice: (h, t, sec) => { const d = this.lejos(h.a.s); if (d < 11) this.e.di(h.id, t, sec, d < 6.5 && !this.e.hablando()); }, alFin: () => { for (const v of L) v.harto = Math.max(v.harto, 18 + Math.random() * 40); o.alFin?.(); } }); this.corrillos.push(c); return c; }
  /** Lo que pasa a la vista de la gente no se olvida: quién estaba, y dónde. */
  ven(k: 'tiro' | 'golpe' | 'persecucion', p: P2, r: number, l: string, menos?: Actor) { const q = [...this.vivos.values()].filter((v) => v.a?.visible && v.a !== menos && !v.a.golpe.queda && D(v.a.s.x - p.x, v.a.s.z - p.z) < r).map((v) => v.id); if (!q.length) return; presencia(q, k, l); sonado(k, { tiro: `hubo tiros en ${l}`, golpe: `tiraron a alguien al suelo en ${l}`, persecucion: `la policía corrió detrás de alguien por ${l}` }[k]); for (const c of this.corrillos) if (c.L.some((h) => q.includes(h.id))) c.acaba(); }
  limpia() { for (const c of this.corrillos) c.acaba(); this.corrillos = []; for (const p of this.puertas) this.e.grupo.remove(p.g); this.puertas = []; const s = org.get(); for (const v of this.vivos.values()) if (v.a) { if (v.a.visible && v.t && !v.t.casa) pon(v.id, { pos: [Math.round(v.a.s.x * 10) / 10, Math.round(v.a.s.z * 10) / 10, s.day, Math.round(s.min * 10) / 10] }); v.a.suelo = false; v.a.sentado = false; v.a.postura = ''; v.a.ciego = false; v.a.hide(); v.a = null; } }
}
void NAMES;
