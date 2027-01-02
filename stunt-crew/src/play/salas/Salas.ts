import * as THREE from 'three/webgpu';
import { G, RAPIER, groups } from '../../physics/Physics';
import { Navega } from '../../gente/Navega';
import { ui } from '../../game/state';
import { euro, hora, org, why } from '../../org/org';
import type { Pueblo } from '../../world/Pueblo';
import type { Flow } from '../Flow';
import type { Calle, Cosa } from '../mundo/Calle';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { dressCrew } from '../../player/crewMaterials';
import { Vestuario } from '../../player/Vestuario';
import { loadCast } from '../../world/assets';
import { puntero } from '../hands/Centro';
import { FICHAS } from './fichas';
import { interior } from './Interior';
import { portada } from './Portadas';
import { ALTURA, PASO, Puerta, vano } from './Puerta';
import type { Ascensor } from './Ascensor';
import type { Ficha, Mesa, Sala } from './Sala';
/* eslint-disable @typescript-eslint/no-explicit-any */

/** Las plantas altas y los sótanos no dan a la calle: cada uno va en su solar, lejos. Los demás están detrás de su fachada. */
const LEJOS = 900, PASO_ = 90;
let ensayado = false;
/** Un local ya levantado se guarda: volver a la calle no lo construye otra vez. */
const HECHAS = new Map<string, { S: Sala; dia: number; listo: boolean; va: Promise<void> | null }>();
/** «Abre de 17:00 a 04:00» */
export const horario = (f: Ficha) => f.abre[1] - f.abre[0] >= 24 ? 'abierto a todas horas' : `de ${reloj(f.abre[0])} a ${reloj(f.abre[1])}`;
export const abierto = (f: Ficha, h = hora()) => (f.abre[0] < f.abre[1] ? h >= f.abre[0] && h < f.abre[1] : h >= f.abre[0] || h < f.abre[1]);
const reloj = (h: number) => `${String(Math.floor(h % 24)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;

/** El pueblo se levanta con el hueco de los locales ya hecho. */
export function huecaLocales(p: Pueblo) { const L = FICHAS.filter((f) => !f.oculta), z = L[0].z - 0.11; p.hueca([6.5, 86, -0.3, 5.75, z - 24.5, z], L.map((f) => [f.x + vano(f) - 1, f.x + vano(f) + 1])); }

/** Las puertas nuevas de Villagrís y lo que hay detrás. */
export class Salas {
  /** el local en el que está quien juega */ sala: Sala | null = null; ficha: Ficha | null = null; cosas: Cosa[] = []; nav: Navega; private solidos: RAPIER.RigidBody[] = []; /** para las plantas sin puerta: dónde se dejó la calle */ private vuelta: [number, number, number] | null = null; private fachadas = new THREE.Group(); private neones: ((h: number, t: number) => void)[] = []; private cuerpos: RAPIER.RigidBody[] = []; private haciendo: Ficha | null = null;
  /** el local que está a la vista, se haya entrado o no */ viva: Sala | null = null; private deViva: Ficha | null = null; puertas = new Map<string, { F: Ficha; p: Puerta; telon: THREE.Object3D }>(); private vivo = true; private fuera_: THREE.Object3D[] = []; private tapado = false;
  constructor(public f: Flow, public c: Calle) { this.nav = new Navega(f.g.ph); }
  /** todos los locales, por su nombre corto */ fichas = Object.fromEntries(FICHAS.map((f) => [f.id, f])) as Record<string, Ficha>;
  get g() { return this.f.g; }
  solar() { const F = this.haciendo!; return F.oculta ? { x: LEJOS, z: FICHAS.indexOf(F) * PASO_ } : { x: F.x + vano(F) - F.umbral!, z: F.z - 0.2 }; }

  // ------------------------------------------------------------------ desde la calle
  async monta(aire: () => Promise<void> | null = () => null) {
    this.portales(); interior.prepara(this.g.reflejo); for (const F of FICHAS) { if (F.oculta) continue; await aire(); const o = portada(F); this.fachadas.add(o.g, ...o.hojas); if (o.pinta) this.neones.push(o.pinta); for (const q of o.col) this.cuerpos.push(this.f.h.solid(q[0], q[1], q[2], q[3], q[4], q[5], F.yaw)); const p = new Puerta(this.g, o.paso[0], o.paso[1], PASO, ALTURA, o.hojas, 0.19); this.puertas.set(F.id, { F, p, telon: o.telon }); const d = { x: 0, z: 0 }; this.c.cosas.push({ at: () => { const s = this.g.player.s; d.x = p.x; d.z = p.z + (s.z > p.z ? 0.5 : -0.5); return p.quiere ? null : d; }, r: 1.9, label: () => (this.sala || abierto(F) ? `Abrir la puerta · ${this.sala ? 'Calle' : F.nombre}` : `${F.nombre}, abre a las ${reloj(F.abre[0])}`), f: () => this.llama(F) }); }
    this.g.view.scene.add(this.fachadas); void this.construye();
  }
  /** Una mano en la puerta. */
  private llama(F: Ficha) { const q = this.puertas.get(F.id)!, s = this.g.player.s; if (!this.sala && !abierto(F) && !this.fuerza) { q.p.tantea(); this.f.h.hands.pop(`Cerrado. Abre de ${reloj(F.abre[0])} a ${reloj(F.abre[1])}`, false); return; } this.f.gestos.alcanza([0.12, 1.1, 0.5]); this.acerca(F); q.p.abre(s); }
  /** Un portal que queda detrás de una fachada nueva pasa a ser el más cercano que sigue a la vista. */
  private portales() { const P = this.g.pueblo!.data.plano?.portales as [number, number, number][] | undefined; if (!P) return; const tapa = (q: number[]) => FICHAS.some((f) => !f.oculta && Math.abs(q[0] - f.x) < (f.yaw ? 1.5 : f.ancho / 2 + 0.6) && Math.abs(q[1] - f.z) < (f.yaw ? f.ancho / 2 + 0.6 : 1.5)), L = P.filter((q) => !tapa(q)).map((q) => [...q] as [number, number, number]); for (const q of P) if (tapa(q)) { let m = 1e9, b = q; for (const o of L) { const d = Math.hypot(o[0] - q[0], o[1] - q[1]); if (d < m) { m = d; b = o; } } q[0] = b[0]; q[1] = b[1]; q[2] = b[2]; } }
  get nombre() { return this.ficha?.nombre ?? ''; }
  /** Dónde está de verdad quien juega, para el mapa y el minimapa. */
  get puerta() { return this.sala && this.ficha?.oculta && this.vuelta ? { x: this.vuelta[0], z: this.vuelta[1], yaw: this.vuelta[2], speed: 0 } : null; }
  desmonta() { this.vivo = false; if (this.sala) this.sale(); this.aleja(); for (const q of this.puertas.values()) q.p.quita(); this.puertas.clear(); this.fachadas.removeFromParent(); this.fachadas.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); }); this.cuerpos = []; }

  // ------------------------------------------------------------------ levantar los locales sin que se note
  /** Todos, uno detrás de otro, a ratos de pocos milisegundos mientras el juego sigue. Primero el que pille más cerca. */
  private async construye() { await this.ensaya(); const L = FICHAS.filter((f) => !f.oculta); while (this.vivo && L.length) { const s = this.g.player.s; L.sort((a, b) => Math.hypot(b.x - s.x, b.z - s.z) - Math.hypot(a.x - s.x, a.z - s.z)); await this.levanta_(L.pop()!); } }
  /** Una persona cualquiera, vestida y con la luz de dentro, se prepara una vez antes de que haga falta: así nadie tarda en aparecer al entrar en un local. */
  private async ensaya() {
    const g = this.g; if (ensayado || g.manual || !this.vivo) return; ensayado = true; try { const C = [[clone(g.cuerpo), g.texturas] as const, ...(await Promise.all(['ines', 'marcos'].map((n) => loadCast(n)))).map((q) => [clone(q.scene), q.tex] as const)];
    for (const [i, [c, tex]] of C.entries()) { const fx = dressCrew(c as THREE.Group, tex); if (!i) { const v = new Vestuario(c, fx); await v.pon(org.get().aspecto); } interior.viste(c); c.visible = false; g.view.scene.add(c); try { await g.view.texturas(c); await g.view.compile(() => {}, false, c); } finally { c.removeFromParent(); } } } catch (e) { console.warn('ensayo', e); }
  }
  private levanta_(F: Ficha): Promise<void> {
    const dia = org.get().day, ya = HECHAS.get(F.id); if (ya && ya.dia === dia) { ya.S.S = this; return ya.va ?? Promise.resolve(); } if (ya && ya.S === this.viva) return Promise.resolve(); if (ya) { HECHAS.delete(F.id); ya.S.group.removeFromParent(); ya.S.quita(); }
    this.haciendo = F; const S = F.hace(this), e = { S, dia, listo: false, va: null as Promise<void> | null }; this.haciendo = null; HECHAS.set(F.id, e); S.despierta = false; S.group.visible = false; const g = this.g;
    return (e.va = (async () => {
      const pausa = () => new Promise<void>((r) => setTimeout(r, 4)); let t = performance.now(); const gasta = async <T>(q: Generator<void, T>) => { for (;;) { const n = q.next(); if (n.done) return n.value; if (performance.now() - t > 5) { await pausa(); t = performance.now(); } } };
      await gasta(S.obra()); const G = await gasta(S.k.vaCerrando(g.studio)); await pausa(); interior.viste(G); S.group.add(G); interior.viste(S.group); g.view.scene.add(S.group); e.listo = true; e.va = null; if (!g.manual) await g.view.compile(() => {}, false, S.group);
    })());
  }
  /** Termina ya un local que corre prisa: solo cuando no hay otro remedio. */
  private async corre(F: Ficha) { const p = this.levanta_(F); await p; return HECHAS.get(F.id)!; }

  // ------------------------------------------------------------------ acercarse, entrar y salir
  /** El local pasa a estar ahí: se ve por la puerta, se puede pisar y llega su gente. */
  private acerca(F: Ficha) {
    const e = HECHAS.get(F.id); if (this.deViva === F || !e?.listo) { if (!e) void this.levanta_(F); return; } this.aleja(); const S = e.S, g = this.g; S.S = this; this.viva = S; this.deViva = F; S.duerme(false); interior.enciende(S); this.cosas = S.suyas;
    for (const c of S.k.col) { const b = g.ph.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(...c.p).setRotation({ x: c.q[0], y: c.q[1], z: c.q[2], w: c.q[3] })); g.ph.world.createCollider(RAPIER.ColliderDesc.cuboid(...c.h).setFriction(0.9).setCollisionGroups(groups(G.WORLD, 0xffff)), b); this.solidos.push(b); }
    const q = this.puertas.get(F.id); if (q) q.telon.visible = false; if (!F.oculta) g.pueblo!.aparta(true); this.nav.olvida(); if (!S.poblada) { S.poblada = true; S.va = S.puebla().then(() => { for (let i = 0; i < 30; i++) S.vive(1 / 60); }); }
  }
  /** Y deja de estar cuando ya no hay quien lo mire. */
  private aleja() { const S = this.viva; if (!S) return; for (const q of this.puertas.values()) q.telon.visible = true; S.duerme(true); interior.suelta(S); for (const b of this.solidos) this.g.ph.world.removeRigidBody(b); this.solidos = []; this.cosas = []; this.viva = null; this.deViva = null; this.g.pueblo?.aparta(false); }
  /** Se ha cruzado el umbral hacia dentro. */
  private pasa(F: Ficha) { const S = this.viva!, g = this.g; this.sala = S; this.ficha = F; g.pueblo!.enSala = true; interior.cambia(g.crew.root, true); g.audio.acustica(S.eco); ui.set({ zone: F.nombre, zoneId: ui.get().zoneId + 1 }); void (S.va ?? Promise.resolve()).then(() => { if (this.sala === S) S.llega(); }); }
  /** Y hacia fuera. */
  private sale() { const S = this.sala; if (!S) return; this.levanta(); S.sale(); this.sala = null; this.ficha = null; const g = this.g; if (g.pueblo) g.pueblo.enSala = false; interior.cambia(g.crew.root, false); this.destapa(); this.c.barrio = ''; }
  private destapa() { for (const o of this.fuera_) o.visible = true; this.fuera_ = []; this.tapado = false; }
  /** Con la puerta cerrada, de la calle no se ve nada: no se dibuja. */
  private tapa(si: boolean) { if (si === this.tapado) return; if (!si) { this.destapa(); return; } this.tapado = true; for (const o of [...this.g.pueblo!.group.children, this.c.vestido.group]) if (o.visible && !(o as THREE.Light).isLight && !(o as any).isObject3DTarget && (o as THREE.Mesh).children.length + ((o as THREE.Mesh).isMesh || (o as THREE.Sprite).isSprite ? 1 : 0)) { o.visible = false; this.fuera_.push(o); } }

  /** Dentro sin pasar por la puerta: al despertar, al cambiar de planta y en las pruebas. */
  async entra(F: Ficha, ya = false) { if (this.sala || this.f.ocupado || (!abierto(F) && !ya)) return; await this.mete(F); }
  private async mete(F: Ficha) { const e = await this.corre(F); this.acerca(F); const g = this.g, S = e.S; await S.va; /* mientras llegaba su gente pudo quedar lejos */ this.acerca(F); const [u, v, yaw] = S.entrada, p = S.xz(u, v); g.player.teleport(p.x, 0.03, p.z, yaw); g.cam.snap(yaw + Math.PI); g.anim.reset(); g.settle(); this.pasa(F); }
  /** De una planta a otra, en el ascensor. */
  pasaA(id: string) { const F = this.fichas[id]; if (!F || !this.sala || this.f.ocupado) return; const S0 = this.sala; void S0; return this.f.pasaje(async () => { this.levanta(); const v = this.ficha!.oculta ? this.vuelta : ([this.g.player.s.x, this.g.player.s.z, this.g.player.s.yaw] as [number, number, number]); this.sale(); this.aleja(); this.vuelta = v; await this.mete(F); }); }
  /** Que la planta se vaya levantando mientras se cierran las puertas. */
  reserva(id: string) { void this.levanta_(this.fichas[id]); }
  /** Con la cabina cerrada, quien va en ella pasa a la de la otra planta sin moverse ni un dedo. */
  async llega_(id: string, de: Ascensor): Promise<Ascensor | null> {
    const F = this.fichas[id], e = await this.corre(F); if (!this.sala || !de.dentro) return null; const g = this.g, s = g.player.s, v = this.ficha!.oculta ? this.vuelta : ([s.x, s.z, s.yaw] as [number, number, number]), dx = s.x - de.x, dz = s.z - de.z;
    this.sale(); this.aleja(); this.vuelta = v; this.acerca(F); const L = e.S.lift!; g.player.muda(L.x + dx, s.y, L.z + dz, 0); g.cam.muda(0); this.pasa(F); this.tapa(true); await e.S.va; return L;
  }
  /** Despertar en un local. */
  async amanece(id: string, puerta: string) { const P = this.fichas[puerta]; this.vuelta = [P.x + vano(P), P.z + 1.6, P.yaw + Math.PI]; await this.mete(this.fichas[id]); }
  /** A la acera, sin más. */
  sal() { if (!this.sala || this.f.ocupado) return; const F = this.ficha!.oculta ? this.fichas.hotel : this.ficha!, g = this.g; this.sale(); g.player.teleport(F.x + vano(F), 0.2, F.z + 1.9, 0); g.cam.snap(Math.PI); g.anim.reset(); g.settle(); }

  // ------------------------------------------------------------------ una actividad centrada
  sienta(m: Mesa) {
    const S = this.sala!; S.mesa = m; m.on = true; m.x = m.y = 0; const q = S.xz(m.pies[0], m.pies[1]), g = this.g; this.f.arma.guarda(); m.empieza(); puntero.on = true; const C = g.crew.root;
    g.player.teleport(q.x, 0.03, q.z, m.pies[2]); this.f.h.use({ x: q.x, z: q.z, yaw: m.pies[2], label: m.label, enabled: () => S.mesa === m && !ui.get().dialogo, step: (c) => { m.paso(c); return !!c.view; }, hints: () => [], camera: (cam) => { C.visible = false; m.camara(cam); }, end: () => { if (S.mesa === m) { S.mesa = null; m.on = false; m.acaba(); } C.visible = true; puntero.on = false; g.funde(0.6); } }); g.funde(0.8);
  }
  levanta() { if (this.sala?.mesa) this.f.h.leave(); }
  get vista() { const m = this.sala?.mesa; return m && this.g.player.docked ? m.vista() : null; }

  // ------------------------------------------------------------------ el tiempo
  tick(dt: number) {
    const s = this.g.player.s, yo = { x: s.x, z: s.z }; let m: Ficha | null = null, l = 15; for (const q of this.puertas.values()) { const d = Math.hypot(q.p.x - s.x, q.p.z - s.z); if (d < l && s.z > q.p.z - 0.5) { l = d; m = q.F; } }
    const P = this.deViva && this.puertas.get(this.deViva.id); if (!this.sala) { const d = P ? Math.hypot(P.p.x - s.x, P.p.z - s.z) : 99; if (m && m !== this.deViva && (!P || (P.p.cerrada && l < d - 1.5))) this.acerca(m); else if (P && d > 22 && P.p.cerrada) this.aleja(); if (this.deViva && P && s.mode !== 'seat' && s.z < P.p.z - 0.45 && Math.abs(s.x - P.p.x) < 1.6) this.pasa(this.deViva); } else if (P && s.z > P.p.z - 0.25) this.sale();
    const S = this.viva; for (const q of this.puertas.values()) { const d = Math.hypot(q.p.x - s.x, q.p.z - s.z); if (!q.p.cerrada || d < 20) q.p.paso(dt, q.F === this.deViva && S ? [...S.gente.map((p) => ({ x: p.a.s.x, z: p.a.s.z, va: p.va })), ...this.c.cerca3(q.p.x, q.p.z)] : this.c.cerca3(q.p.x, q.p.z), yo); }
    if (s.mode === 'ground') for (const q of this.puertas.values()) if (Math.abs(q.p.z - s.z) < 1 && q.p.empuja(dt, yo, this.g.player.ansia.z) && (this.sala || abierto(q.F) || this.fuerza)) { this.acerca(q.F); q.p.abre(yo); }
    if (this.sala) this.tapa(!P || P.p.cerrada); if (!S) return; S.t += dt; S.lift?.tick(dt); if (!this.f.ocupado) S.vive(dt); for (const q of S.mesas) { q.t += dt; q.tick(dt); } S.tick(dt); if (this.sala && !this.avisa && !abierto(this.ficha!) && !this.fuerza) { this.avisa = true; this.f.h.hands.pop('Están cerrando. La puerta queda abierta para salir', true); } else if (!this.sala) this.avisa = false;
  }
  private avisa = false;
  /** para las pruebas: no mirar el horario */ fuerza = false;
  pinta(dt: number) { const S = this.viva; if (S) { S.dibuja(dt); interior.viste(S.group); for (const p of S.gente) interior.viste(p.a.model.root); } if (!this.tapado) { const h = hora(), t = performance.now() / 1000; for (const n of this.neones) n(h, t); } }
}
void euro; void org; void why;
