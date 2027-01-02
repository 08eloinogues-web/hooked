import type { Audio, Musica } from './Audio';

export interface Donde { /** en la calle, o el local que sea */ calle: boolean; nave: boolean; hora: number; x: number; z: number; /** dentro de una tienda: cuál */ dentro: string; /** cuánta gente hay cerca */ gente: number; /** coches cerca: distancia y velocidad */ coches: { d: number; v: number }[]; lluvia: number; luces: boolean; conduce: boolean; /** te buscan o vuelan golpes */ peligro: boolean; /** una escena lleva su propia música */ escena: boolean; /** un local con música propia, y cuánta gente se oye */ sala?: { musica: Musica; rumor: number } }
const lim = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** Lo que se oye sin que nadie haga nada: cambia con la calle, la hora, el interior y lo que pasa cerca. */
export class Ambiente {
  private t = 0; private suelto = 4; private dentro = ''; private musica: Musica = ''; private rato = 25;
  /** La música acompaña casi siempre: según dónde estés, unos minutos de una pieza, un respiro corto y otra con rueda, tono y melodía nuevos. Si hay peligro entra al momento y se queda hasta que pasa. */
  private orquesta(p: number, d: Donde | null) {
    const a = this.a; if (d?.escena) { this.musica = ''; this.rato = 20; return; } if (!d) { if (this.musica) { a.musica(''); this.musica = ''; this.rato = 12; } return; }
    if (d.peligro) { if (this.musica !== 'caza') a.musica((this.musica = 'caza')); this.rato = 7; return; } if (d.sala?.musica) { if (this.musica !== d.sala.musica) a.musica((this.musica = d.sala.musica)); this.rato = 2; return; } if ((this.rato -= p) > 0) return;
    if (this.musica) { a.musica(''); this.musica = ''; this.rato = 7 + Math.random() * 7; } else { const n = d.hora < 6.5 || d.hora > 20.5; a.musica((this.musica = !d.calle ? 'taller' : n ? 'noche' : 'dia')); this.rato = 150 + Math.random() * 60; }
  }
  constructor(private a: Audio) {}
  tick(dt: number, d: Donde | null) {
    if ((this.t += dt) < 0.12) return; const p = this.t; this.t = 0; const a = this.a; this.orquesta(p, d); if (!d) { for (const k of ['ciudad', 'gente', 'grillos', 'fluor', 'paso', 'sea'] as const) a.loop(k, 0); return; }
    const noche = d.hora < 6.5 || d.hora > 21.5, tapia = d.calle && !d.dentro ? 1 : 0.24, muelle = d.calle ? lim((d.z - 52) / 26) : 0, dia = noche ? 0.45 : 1; a.loop('ciudad', (d.conduce ? 0.05 : 0.11) * dia * tapia * (1 - muelle * 0.5), d.calle ? 0.7 : 0.1); a.loop('sea', muelle * 0.14 * tapia); a.loop('grillos', noche && d.calle && !d.dentro && !d.lluvia ? 0.028 * (1 - muelle) : 0);
    a.loop('gente', d.sala ? d.sala.rumor : d.dentro === 'bar' ? 0.075 : d.dentro ? 0.014 : d.calle ? lim(d.gente / 9) * 0.02 * dia : 0); a.loop('fluor', d.calle ? (d.dentro && d.dentro !== 'bar' ? 0.012 : 0) : d.luces ? 0.016 : 0.003);
    let m = 0, v = 0; for (const c of d.coches) { const g = (1 / (1 + (c.d / 6) ** 2)) * lim(c.v / 6, 0.12); if (g > m) { m = g; v = c.v; } } a.loop('paso', d.conduce ? 0 : m * 0.3 * tapia, lim(v / 12));
    if (d.dentro !== this.dentro) { if (d.dentro || this.dentro) a.puerta(true); this.dentro = d.dentro; }
    if ((this.suelto -= p) > 0) return; this.suelto = 5 + Math.random() * 11; if (!d.calle || d.dentro) { if (Math.random() < 0.3 && !d.calle) a.sirena(); return; } if (noche) { if (Math.random() < 0.55) a.perro(); else a.sirena(); } else if (!d.lluvia && Math.random() < 0.85) a.pajaro(); else a.sirena();
  }
}
