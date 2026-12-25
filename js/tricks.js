// Trastadas recibidas: guarda las pendientes y las aplica a la pesca propia. Reglas y precios, en match.js; los turnos los decide el servidor.
import { TRICKS } from './match.js';
const LAST = 7000, now = () => Date.now();
export class Pranks {
  constructor(app) { this.app = app; this.clear(); }
  clear() { this.fx = {}; this.gull = 0; this.turn = 0; this.badge = null; if (this.app.G) this.app.G.boot = false; }
  // Las de pantalla empiezan ya; las demás esperan al momento en que molestan.
  hit(k) { const G = this.app.G; if (k === 'bota') G.boot = true; else this.fx[k] = TRICKS[k].timed ? now() + LAST : true; this.app.audio.play({ tinta: 'splash', gaviota: 'gull', marejada: 'surge' }[k] || 'deny'); this.app.buzz([40, 40, 40]); }
  on(k) { const v = this.fx[k]; return v === true || v > now(); }
  tip(t) { this.app.store.toast(t, 'bad'); }
  frame() {
    const G = this.app.G, f = G.fight, x = this.fx;
    if (x.gaviota && G.state === 'waiting' && G.t > .6) { delete x.gaviota; this.gull = now() + 2600; this.app.audio.play('gull'); G.retrieve(); this.tip('¡Una gaviota te ha robado el cebo! Lanza otra vez'); }
    if (G.state !== 'fight' || !f || G.t < .5) return;
    if (x.cangrejo) { delete x.cangrejo; f.zoneW = Math.max(.09, f.zoneW * .62); f.prank = 'Zona encogida'; this.app.bump(); }
    if (x.cafe) { delete x.cafe; f.speed *= 1.4; f.prank = f.prank ? 'Zona encogida y pez acelerado' : 'Pez acelerado'; this.app.bump(); }
    if (x.marejada > now() && now() > this.turn) { this.turn = now() + 1100; f.zoneV = (f.zoneV > 0 ? -1 : 1) * .17; }
  }
}
