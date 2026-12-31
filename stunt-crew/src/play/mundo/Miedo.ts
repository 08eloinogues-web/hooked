import type { Game } from '../../game/Game';
import { G, RAPIER, groups } from '../../physics/Physics';
import type { Actor } from '../Cast';

type P2 = { x: number; z: number }; const azar = (a: number, b: number) => a + Math.random() * (b - a);
type Fase = 'oye' | 'mira' | 'cubre' | 'tapado' | 'suelo' | 'corre' | 'calma';
interface Susto { a: Actor; f: Fase; t: number; p: P2; oido: number; /** se queda en su sitio, como quien atiende una tienda */ fijo: boolean; valor: number; huye: () => void; fin: () => void; asoma: number }
/** Lo que hace la gente cuando suena un disparo: primero el sobresalto, luego cada cual lo suyo, y al rato vuelve la calma. */
export class Miedo {
  private L = new Map<Actor, Susto>(); constructor(private g: Game) {}
  en(a: Actor) { return this.L.get(a)?.f ?? ''; }
  get cuantos() { return this.L.size; }
  /** El sonido tarda en llegar, y a cada persona le pilla distinta. */
  oye(a: Actor, p: P2, o: { fijo?: boolean; huye?: () => void; fin?: () => void } = {}) {
    if (!a.visible || a.caido || a.golpe.activo) return; const d = Math.hypot(a.s.x - p.x, a.s.z - p.z), q = this.L.get(a); if (q) { q.p = { ...p }; q.oido++; if (q.f === 'calma' || q.f === 'mira') { q.f = 'oye'; q.t = azar(0.05, 0.2); } else if (q.f === 'tapado' || q.f === 'suelo') { q.t = Math.max(q.t, azar(5, 9)); q.asoma = 0; a.golpe.sacude(0, 0, a.s.yaw, 0.35); } return; }
    this.L.set(a, { a, f: 'oye', t: d / 340 + azar(0.08, 0.34), p: { ...p }, oido: 1, fijo: !!o.fijo, valor: Math.random(), huye: o.huye ?? (() => {}), fin: o.fin ?? (() => {}), asoma: 0 });
  }
  olvida(a: Actor) { if (this.L.delete(a)) { a.agacha = 0; a.miedo = 0; a.cara.animo = ''; } }
  limpia() { for (const a of [...this.L.keys()]) this.olvida(a); }
  tick(dt: number) {
    for (const q of [...this.L.values()]) {
      const a = q.a, s = a.s; if (!a.visible) { this.olvida(a); continue; } if (a.golpe.activo) { a.agacha = 0; a.miedo = 0; continue; } q.t -= dt; const d = Math.hypot(s.x - q.p.x, s.z - q.p.z);
      if (q.f === 'oye') { if (q.t > 0) continue; const f = Math.max(0.25, 1.15 - d / 42); a.golpe.sacude((s.x - q.p.x) / (d || 1), (s.z - q.p.z) / (d || 1), s.yaw, f * 0.7); a.cara.animo = 'miedo'; a.miedo = f; this.decide(q, d); continue; }
      if (q.f === 'cubre' || q.f === 'corre') { if (!a.busy || q.t < -12) { if (q.f === 'cubre') { q.f = 'tapado'; q.t = azar(5, 10); q.asoma = azar(1.5, 3.5); a.agacha = 1; a.miedo = 0.6; a.watch(q.p); } else this.calma(q); } continue; }
      if (q.f === 'tapado' || q.f === 'suelo') { q.asoma -= dt; if (q.asoma < 0) { const mira = a.agacha > 0.8; a.agacha = mira ? 0.45 : 1; q.asoma = mira ? azar(0.7, 1.4) : azar(1.6, 3.4); a.miedo = mira ? 0.12 : q.f === 'suelo' ? 1 : 0.6; a.watch(q.p); } if (q.t <= 0) this.calma(q); continue; }
      if (q.f === 'mira') { if (q.t <= 0) { if (q.fijo) this.calma(q); else { q.f = 'corre'; q.t = 0; a.miedo = 0; a.agacha = 0; a.watch(null); q.huye(); } } continue; }
      if (q.f === 'calma' && q.t <= 0) { this.olvida(a); q.fin(); }
    }
  }
  private calma(q: Susto) { q.f = 'calma'; q.t = azar(1.2, 2.6); q.a.agacha = 0; q.a.miedo = 0; q.a.cara.animo = 'duda'; q.a.watch(q.p); }
  private decide(q: Susto, d: number) {
    const a = q.a; a.para(); a.calla(); if (q.fijo) { q.f = 'suelo'; q.t = azar(4, 7); q.asoma = azar(2, 3.5); a.agacha = 1; a.miedo = 0.9; return; }
    if (d > 30 && q.oido < 3) { q.f = 'mira'; q.t = azar(0.7, 1.7); a.agacha = 0.25; a.miedo = 0.15; a.watch(q.p); return; }
    const c = q.valor < 0.62 ? this.refugio(a, q.p) : null; if (c) { q.f = 'cubre'; q.t = 0; a.watch(null); a.miedo = 0.35; a.go(c.x, c.z, true); return; }
    if (q.valor > 0.86 || (d < 5 && q.valor > 0.6)) { q.f = 'suelo'; q.t = azar(5, 9); q.asoma = azar(2.5, 5); a.agacha = 1; a.miedo = 1; return; }
    q.f = 'corre'; q.t = 0; a.watch(null); a.miedo = 0.2; q.huye();
  }
  /** Un sitio cercano donde algo sólido tape de donde viene el ruido, al que se llegue en línea recta. */
  refugio(a: Actor, p: P2) {
    const w = this.g.ph.world, s = a.s, y = s.y + 0.65, f = groups(G.PLAYER, G.WORLD); let mejor: P2 | null = null, puntos = 1e9; const lado = Math.random() * 6.28;
    for (let i = 0; i < 20; i++) { const an = lado + (i / 20) * Math.PI * 2, r = 2.2 + ((i * 7) % 5) * 1.9, x = s.x + Math.cos(an) * r, z = s.z + Math.sin(an) * r, dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz); if (l < 3.5) continue; const v = w.castRay(new RAPIER.Ray({ x: p.x, y, z: p.z }, { x: dx / l, y: 0, z: dz / l }), l, true, undefined, f); if (!v) continue; const pegado = l - v.timeOfImpact, camino = w.castShape({ x: s.x, y: s.y + 0.8, z: s.z }, { x: 0, y: 0, z: 0, w: 1 }, { x: (x - s.x) / r, y: 0, z: (z - s.z) / r }, new RAPIER.Ball(0.28), 0, r + 0.25, true, undefined, f); if (camino) continue; const c = r + pegado * 0.8; if (c < puntos) { puntos = c; mejor = { x, z }; } } return mejor;
  }
}
