import type { Game } from './Game';
import type { Actor, Gesture } from '../play/Cast';
import { figura, invite } from '../play/Cast';
import type { PersonId } from '../org/catalog';
import { Trafico } from '../play/mundo/Trafico';
import { Ambiente } from '../audio/Ambiente';
import { STEP } from '../physics/Physics';

type P2 = { x: number; z: number };
/** Quién anda por la acera y quién está de charla: la calle Aliso a la hora en que se encienden las farolas. */
const ANDAN: { id: PersonId; de: P2; a: P2; prisa: number; k: number }[] = [
  { id: 'paseante1', de: { x: -62, z: -15.9 }, a: { x: -93, z: -15.9 }, prisa: 0.92, k: 0.35 }, { id: 'hugo', de: { x: -92, z: -4.2 }, a: { x: -60, z: -4.2 }, prisa: 1.05, k: 0.3 }, { id: 'paseante3', de: { x: -60, z: -4.9 }, a: { x: -93, z: -4.9 }, prisa: 0.84, k: 0.62 }, { id: 'ines', de: { x: -93, z: -15.1 }, a: { x: -67, z: -15.1 }, prisa: 1, k: 0.1 },
];
const CHARLAN: { id: PersonId; x: number; z: number; mira: P2; g: Gesture[] }[] = [
  { id: 'pablo', x: -71.4, z: -15.4, mira: { x: -72.5, z: -16 }, g: ['explica', 'asiente', 'cadera', 'rie'] }, { id: 'elena', x: -72.5, z: -16, mira: { x: -71.4, z: -15.4 }, g: ['cross', 'rie', 'asiente', 'explica'] }, { id: 'omar', x: -68.6, z: -4.1, mira: { x: -69.5, z: -8 }, g: ['pantalla', 'pantalla', 'llama'] },
];
/** El sitio de quien juega en la imagen del menú: en la acera, de espaldas, mirando su calle. */
export const SITIO: [number, number, number, number] = [-62.6, 0.16, -14.6, -1.33];
export const HORA = 21.25;

/** La ciudad detrás del menú. No es una partida: nadie sabe nada, nada se guarda y todo se recoge al entrar. */
export class Portada {
  viva = false; private trafico: Trafico | null = null; private gente: { a: Actor; i: number; anda: boolean; espera: number }[] = []; private ambiente: Ambiente; private t = 0; private monta_: Promise<void> | null = null; private fuera_ = 0;
  constructor(private g: Game) { this.ambiente = new Ambiente(g.audio); }
  get montando() { return !!this.monta_; }
  /** Prepara la calle; mientras tanto se ve la lámina. */
  monta() { return (this.monta_ ??= this.pon().finally(() => (this.monta_ = null))); }
  private async pon() {
    if (this.viva) return; const g = this.g, turno = ++this.fuera_, f = g.shoot!; await f.escenario(); const P = g.pueblo!, L = this.gente; await invite(g.ph, g.view.scene, f.cast, [...ANDAN, ...CHARLAN].map((q) => q.id)); if (turno !== this.fuera_) return;
    P.portada(HORA); g.player.teleport(SITIO[0], SITIO[1], SITIO[2], SITIO[3]); g.anim.reset(); g.crew.headless(false); g.crew.root.visible = true;
    ANDAN.forEach((q, i) => { const a = f.cast[q.id]!, x = q.de.x + (q.a.x - q.de.x) * q.k, z = q.de.z + (q.a.z - q.de.z) * q.k; a.suelo = true; a.put(x, 0.16, z, Math.atan2(q.a.x - q.de.x, q.a.z - q.de.z)); a.paso = q.prisa; a.visible = true; a.go(q.a.x, q.a.z); L.push({ a, i, anda: true, espera: 0 }); });
    CHARLAN.forEach((q, i) => { const a = f.cast[q.id]!; a.suelo = true; a.put(q.x, 0.16, q.z, Math.atan2(q.mira.x - q.x, q.mira.z - q.z)); a.visible = true; a.watch(q.mira); L.push({ a, i, anda: false, espera: i * 1.3 }); });
    this.trafico = new Trafico(g.ph, g.studio, f.fx.group, g.ligera ? 2 : 5); const T = this.trafico; /* los dos primeros, ya en la calle: uno se aleja y otro viene */ [[-83, -12], [-108, -8], [-140, 52]].forEach(([x, z], i) => { const c = T.coches[i]?.c; if (!c) return; let m = 1e9, b = 0; for (let s = 0; s < c.length; s += 1.5) { const p = c.curve.getPointAt(s / c.length), d = Math.hypot(p.x - x, p.z - z); if (d < m) { m = d; b = s; } } c.warp(b); }); void T.conductores((i) => (this.trafico === T ? figura(i) : Promise.resolve(null))); this.viva = true; g.shots.at = 'pueblo'; for (let i = 0; i < 50; i++) { g.tick0(); this.tick(); }
  }
  tick() {
    if (!this.viva) return; const s = this.g.player.s; this.t += STEP; for (const q of this.gente) { const a = q.a; q.espera -= STEP;
      if (q.anda) { if (!a.busy && q.espera < 0) { const r = ANDAN[q.i], d = Math.hypot(a.s.x - r.a.x, a.s.z - r.a.z) < 1.5; if (d) { a.put(r.de.x, 0.16, r.de.z, a.s.yaw); q.espera = 2 + Math.random() * 5; } else a.go(r.a.x, r.a.z); } }
      else if (q.espera < 0) { const r = CHARLAN[q.i], g = r.g[Math.floor(Math.random() * r.g.length)], d = 2.4 + Math.random() * 3; a.gesture(g, d); q.espera = d + 0.4 + Math.random() * 2.5; }
      a.tick(STEP, { x: s.x, z: s.z, y: s.y }); }
    this.trafico!.tick(STEP, [], () => {}); if (Math.abs(this.g.pueblo!.hora - HORA) > 0.01) this.g.pueblo!.portada(HORA);
  }
  frame(dt: number, k: number) {
    if (!this.viva) return; const g = this.g, P = g.pueblo!; for (const q of this.gente) q.a.draw(dt, P.ambient(q.a.s.x, q.a.s.z)); this.trafico!.render(k, dt, P.oscuro); const c = g.view.camera.position;
    this.ambiente.tick(dt, { calle: true, nave: false, hora: HORA, x: c.x, z: c.z, dentro: '', gente: 4, coches: this.trafico!.coches.map((q) => ({ d: Math.hypot(q.c.pos.x - c.x, q.c.pos.z - c.z), v: q.c.v })), lluvia: 0, luces: true, conduce: false, peligro: false, escena: true });
  }
  get sombras() { return this.viva ? [...this.gente.map((q) => q.a.s), ...this.trafico!.coches.map((q) => q.c.pos)] : []; }
  /** Recoge a todo el mundo. Si aún se estaba montando, espera a que acabe para no dejar nada a medias. */
  async quita() { if (this.monta_) await this.monta_.catch(() => {}); this.fuera_++; if (!this.viva) return; this.viva = false; this.trafico?.dispose(); this.trafico = null; for (const q of this.gente) { q.a.para(); q.a.paso = 1; q.a.watch(null); q.a.hide(); } this.gente = []; this.ambiente.tick(1, null); this.g.pueblo!.portada(null); }
}
