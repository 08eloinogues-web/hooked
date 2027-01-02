import { CLAVE } from '../render/bombilla';
import { voces } from '../audio/Voces';
import * as THREE from 'three/webgpu';
import { ui } from '../game/state';
import { hora } from '../org/org';
import { NAMES, PersonId } from '../org/catalog';
import { G, RAPIER, groups } from '../physics/Physics';
import type { Command, P3 } from '../player/PlayerController';
import { Actor, Gesture, gesturing, posaManos } from '../play/Cast';
import type { Flow } from '../play/Flow';
import type { Musica } from '../audio/Audio';
import type { Animo } from '../player/Cara';

/** Quien habla: alguien del reparto o, con 'tu', quien juega. */
export type Voz = PersonId | 'tu';
/** Una frase, con lo que hace el cuerpo y la cara mientras se dice. */
export interface Frase { q: Voz; t: string; g?: Gesture; a?: Animo; al?: P3 }
/** Dónde está la cámara y a qué mira. `libre` es para tomas aéreas, que no chocan con nada. */
export interface Toma { p: P3; l: P3; fov?: number; libre?: boolean; /** distancia de enfoque; si falta, a lo que se mira */ foco?: number; blur?: number }
export interface Plano { /** lo mínimo que dura */ t: number; cam: (u: number, t: number) => Toma; di?: Frase[]; al?: () => void; cada?: (t: number, dt: number) => void; /** no se pasa al siguiente hasta que se cumpla (con un tope) */ hasta?: () => boolean; /** rótulo sobre la imagen */ rotulo?: [string, string]; /** empieza o acaba en negro */ entra?: number; sale?: number; pulso?: number }
interface Suj { x: number; y: number; z: number; yaw: number }
const mix = (a: number, b: number, k: number) => a + (b - a) * k, suave = (k: number) => k * k * (3 - 2 * k), v3 = (a: P3, b: P3, k: number): P3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

/** Un travelling de un sitio a otro. */
export const grua = (p0: P3, p1: P3, l0: P3, l1: P3, fov = 40, o: Partial<Toma> = {}) => (u: number): Toma => { const k = suave(u); return { p: v3(p0, p1, k), l: v3(l0, l1, k), fov, ...o }; };
/** Primer plano de alguien, desde donde está la persona con la que habla. */
export const rostro = (de: () => Suj, a: () => Suj, lado = 1, d = 1.25, fov = 27, alto = 1.55) => (u: number): Toma => { const s = de(), q = a(), l = Math.hypot(q.x - s.x, q.z - s.z) || 1, fx = (q.x - s.x) / l, fz = (q.z - s.z) / l, k = d - u * 0.1; return { p: [s.x + fx * k + fz * lado * 0.42, s.y + alto + 0.02, s.z + fz * k - fx * lado * 0.42], l: [s.x - fz * lado * 0.1, s.y + alto - 0.02, s.z + fx * lado * 0.1], fov, blur: 1 }; };
/** Por encima del hombro de `a`, con `de` enfrente. */
export const hombro = (de: () => Suj, a: () => Suj, lado = 1, fov = 34) => (u: number): Toma => { const s = de(), q = a(), l = Math.hypot(q.x - s.x, q.z - s.z) || 1, fx = (q.x - s.x) / l, fz = (q.z - s.z) / l; return { p: [q.x + fx * 0.62 + fz * lado * 0.5, q.y + 1.66 - u * 0.03, q.z + fz * 0.62 - fx * lado * 0.5], l: [s.x, s.y + 1.42, s.z], fov, foco: l + 0.5, blur: 0.8 }; };
/** Los dos de perfil, con sitio alrededor. */
export const pareja = (a: () => Suj, b: () => Suj, lado = 1, d = 3, fov = 34, alto = 1.45) => (u: number): Toma => { const s = a(), q = b(), l = Math.hypot(q.x - s.x, q.z - s.z) || 1, fx = (q.x - s.x) / l, fz = (q.z - s.z) / l, mx = (s.x + q.x) / 2, mz = (s.z + q.z) / 2, k = (u - 0.5) * 0.5; return { p: [mx + fz * lado * d + fx * k, s.y + alto, mz - fx * lado * d + fz * k], l: [mx, s.y + 1.25, mz], fov, blur: 0.5 }; };
/** Alrededor de alguien, despacio. */
export const orbita = (s: () => Suj, a0: number, a1: number, d: number, alto: number, fov = 34, mira = 1.3) => (u: number): Toma => { const q = s(), a = mix(a0, a1, u) + q.yaw; return { p: [q.x + Math.sin(a) * d, q.y + alto, q.z + Math.cos(a) * d], l: [q.x, q.y + mira, q.z], fov, blur: 0.7 }; };

const _p = new THREE.Vector3(), _l = new THREE.Vector3();
/**
 * Una escena: planos encadenados, con gente que habla y anda. Mientras dura, los mandos solo adelantan o saltan.
 * Pase lo que pase (se acaba, se salta o algo falla), `fin` se ejecuta una vez y el control vuelve.
 */
/** Lo que se queda una frase en pantalla: lo que se tarda en decir o, sin voz, en leer. */
const aguanta = (F: Frase) => Math.max(0.75 + F.t.length * 0.058, voces.dura(F.q, F.t, 0) + 0.35);
export class Cine {
  on = false; private L: Plano[] = []; private i = -1; private t = 0; private frase = -1; private fraseT = 0; private listo: (() => void) | null = null; private fin: (salta: boolean) => void = () => {}; private id = 0; private anda: { x: number; z: number; run: boolean } | null = null; private gesto: { g: Gesture; t: number; at: P3 | null } | null = null; private hablaT = 0; private reloj = 0; private veloA = 1; private mirada: (() => { x: number; z: number }) | null = null; foco = 6; blur = 0; /** el teléfono, junto a la oreja */ llamada = false; vistas: string[] = []; private corte = true; saltable = true;
  constructor(private f: Flow) {}
  private get g() { return this.f.g; } private get s() { return this.g.player.s; }

  /** Arranca una escena. La promesa se cumple al terminar, sea como sea. */
  rueda(nombre: string, L: Plano[], fin: (salta: boolean) => void = () => {}, musica: Musica = 'calma'): Promise<void> {
    if (this.on) return Promise.resolve(); this.f.limpiaPantalla(); this.on = true; this.g.audio.musica(musica); this.L = L; this.i = -1; this.fin = fin; this.vistas.push(nombre); this.veloA = this.g.velo = 1; ui.set({ cine: { id: ++this.id, who: '', text: '', hold: 0, tu: false, rotulo: null, skip: this.saltable } });
    const p = new Promise<void>((r) => (this.listo = r)); this.intenta(() => this.pasa()); return p;
  }
  /** Una luz de cara junto a la cámara: dentro, para que nadie hable en silueta; fuera, solo de noche. */
  /** Su luz entra en escena antes de preparar los materiales: una luz nueva obliga a rehacerlos todos. */
  cuelga() { if (!this.clave.parent) { this.clave.castShadow = false; this.g.view.scene.add(this.clave); } }
  private clave = CLAVE;
  /** Quien juega camina hasta un punto. */
  camina(x: number, z: number, run = false) { this.anda = { x, z, run }; }
  get andando() { return !!this.anda; }
  mira(p: (() => { x: number; z: number }) | null) { this.mirada = p; if (!p) this.g.player.face = null; }
  private manos: Parameters<typeof posaManos>[1] = {};
  gestoTu(g: Gesture, dur = 1.8, at: P3 | null = null) { this.gesto = { g, t: dur, at }; }
  private actor(q: Voz): Actor | null { return q === 'tu' ? null : this.f.cast[q] ?? null; }
  /** Si una escena falla, se acaba: nadie se queda sin mandos. */
  private intenta(f: () => void) { try { f(); } catch (e) { console.error('Escena interrumpida', e); this.acaba(true); } }
  private pasa() { this.i++; this.t = 0; this.frase = -1; this.fraseT = 0; this.corte = true; this.calla(); const P = this.L[this.i]; if (!P) { this.acaba(false); return; } if (P.entra) { this.g.velo = 0; } this.veloA = 1; this.pon('', '', 0, false, P.rotulo ?? null); P.al?.(); }
  private pon(who: string, text: string, hold: number, tu: boolean, rotulo: [string, string] | null = null) { ui.set({ cine: { id: ++this.id, who, text, hold, tu, rotulo, skip: this.saltable } }); }
  private calla() { for (const a of Object.values(this.f.cast)) a?.calla(); this.g.cara.calla(); this.hablaT = 0; }
  private dice(k: number) {
    const F = this.L[this.i].di![k], a = this.actor(F.q), hold = aguanta(F); this.frase = k; this.fraseT = hold + 0.28; this.calla(); if (a) { a.cara.animo = F.a ?? ''; a.speak(hold * 0.9, F.t); if (F.g) a.gesture(F.g, hold, F.al ?? null); } else { this.g.cara.animo = F.a ?? ''; this.g.cara.di(F.t, hold * 0.9); this.hablaT = hold * 0.9; if (F.g) this.gestoTu(F.g, hold, F.al ?? null); }
    this.g.audio.callaVoz(); this.g.audio.voz(F.q, F.t, hold * 0.9); this.pon(F.q === 'tu' ? 'Tú' : NAMES[F.q].name, F.t, hold, F.q === 'tu');
  }
  /** Adelanta la frase; sin frase, el plano. */
  sigue() { if (!this.on || this.reloj < 0.2) return; this.reloj = 0; this.fraseT = 0; const P = this.L[this.i]; if (!P.di || this.frase >= P.di.length - 1) this.t = Math.max(this.t, P.t); }
  salta() { if (this.on && this.saltable) this.acaba(true); }
  private acaba(salta: boolean) {
    if (!this.on) return; this.on = false; this.clave.intensity = 0; this.g.audio.musica(''); this.g.audio.callaVoz(); this.calla(); for (const a of Object.values(this.f.cast)) if (a) a.cara.animo = ''; this.g.cara.animo = ''; this.anda = null; this.gesto = null; this.mirada = null; this.llamada = false; this.g.player.face = null; const s = this.s; s.handL = s.handR = null; this.g.velo = 1; this.blur = 0; ui.set({ cine: null }); const f = this.fin; this.fin = () => {}; try { f(salta); } catch (e) { console.error(e); } this.g.cam.snap(s.yaw + Math.PI); const r = this.listo; this.listo = null; r?.();
  }
  /** Lo que hace quien juega mientras tanto. */
  manda(c: Command): Command {
    if (c.interact || c.action || c.jump) this.sigue(); const out: Command = { ...c, x: 0, z: 0, sprint: false, walk: true, jump: false, interact: false, action: false, hold: false, turn: 0, lift: 0, aimX: 0, aimY: 0, spin: 0, brake: false, quarter: false, tip: false, wheel: 0, view: false, aim: false, lookPitch: 0, lookYaw: this.s.yaw }; const a = this.anda, s = this.s;
    if (a) { const dx = a.x - s.x, dz = a.z - s.z, l = Math.hypot(dx, dz); if (l < 0.14) this.anda = null; else { const k = Math.min(1, l * 1.8 + 0.25); out.x = (dx / l) * k; out.z = (dz / l) * k; out.walk = !a.run; out.lookYaw = Math.atan2(dx, dz); this.g.player.face = null; return out; } }
    const m = this.mirada?.(); if (m) { out.lookYaw = this.g.player.face = Math.atan2(m.x - s.x, m.z - s.z); } return out;
  }
  tick(dt: number) {
    if (!this.on) return; this.reloj += dt; this.t += dt; const P = this.L[this.i]; this.intenta(() => {
      P.cada?.(this.t, dt); const s = this.s; if (s.mode === 'ground') { const g = this.gesto; if (g && (g.t -= dt) <= 0) this.gesto = null; this.hablaT -= dt; s.handL = s.handR = null; if (this.llamada) gesturing(s, 'llama', 1, this.t, null); else if (g) gesturing(s, g.g, 1, this.t, g.at); else if (this.hablaT > 0 && !this.anda) gesturing(s, 'talk', 1, this.t, null); posaManos(this.g.crew, this.manos, this.llamada ? 'llama' : g ? g.g : this.hablaT > 0 && !this.anda ? 'talk' : '', s, g?.at ?? null, dt); }
      const n = P.di?.length ?? 0; if (this.frase < n && this.t > 0.35) { if ((this.fraseT -= dt) <= 0) { if (this.frase + 1 < n) this.dice(this.frase + 1); else { this.frase = n; this.pon('', '', 0, false, null); this.calla(); } } }
      const dicho = this.frase >= n || !n; if (dicho && P.sale && this.t > P.t - P.sale) this.veloA = 0; if (dicho && this.t >= P.t && (!P.hasta || P.hasta() || this.t > P.t + 14)) this.pasa();
    });
  }
  /** Coloca la cámara. Si hay una pared en medio, se acerca. */
  camara(cam: THREE.PerspectiveCamera, dt: number) {
    if (!this.on) return false; const P = this.L[this.i]; if (!P) return false; this.g.velo += (this.veloA - this.g.velo) * (1 - Math.exp(-dt * (this.veloA ? 3.2 : 5)));
    const largo = Math.max(P.t, (P.di?.reduce((a, f) => a + aguanta(f) + 0.28, 0.35) ?? 0)), T = P.cam(Math.min(1, this.t / largo), this.t), t = this.t + this.i * 7; _p.set(...T.p); _l.set(...T.l);
    if (!T.libre) { const d = _p.clone().sub(_l), l = d.length(); if (l > 0.3) { const q = this.g.ph.world.castShape(_l, { x: 0, y: 0, z: 0, w: 1 }, d, new RAPIER.Ball(0.14), 0, 1, true, RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC, groups(G.PLAYER, G.WORLD)); if (q && q.time_of_impact < 1 && q.time_of_impact > 0.02) _p.copy(_l).addScaledVector(d, Math.max(0.12, q.time_of_impact - 0.04)); } }
    const h = (P.pulso ?? 1) * 0.006; cam.position.set(_p.x + Math.sin(t * 0.7) * h, _p.y + Math.sin(t * 0.93 + 1) * h, _p.z + Math.sin(t * 0.61 + 2) * h); cam.up.set(0, 1, 0); cam.lookAt(_l); cam.rotateZ(Math.sin(t * 0.43) * h * 0.25); const f = T.fov ?? 38; if (this.corte || Math.abs(cam.fov - f) > 0.01) { cam.fov = f; cam.updateProjectionMatrix(); } this.corte = false; this.foco = T.foco ?? cam.position.distanceTo(_l); this.blur = T.blur ?? 0.35;
    this.cuelga(); const d = _p.sub(_l); d.y = 0; d.normalize(); this.clave.position.set(cam.position.x + d.z * 0.9 - d.x * 0.3, cam.position.y + 0.45, cam.position.z - d.x * 0.9 - d.z * 0.3); this.clave.intensity = T.libre ? 0 : this.f.phase === 'base' ? 2.6 : (hora() > 20.5 || hora() < 7) ? 1.4 : 0; return true;
  }
  get plano() { return this.i; } get planos() { return this.L.length; }
}
