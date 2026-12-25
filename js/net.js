// Conexión con el servidor de salas (WebSocket), con reconexión automática.
import { cleanCode, cleanName } from './match.js';
export { cleanCode, cleanName };
const V = 3, SILENCE = 9000, GIVE_UP = 90000, rand = n => [...crypto.getRandomValues(new Uint32Array(n))].map(k => k.toString(36)).join('');
export const newId = () => 'j' + rand(3), newKey = () => rand(8).slice(0, 56);
// Dirección del servidor: por defecto, el mismo sitio que sirve el juego.
export const serverUrl = () => { const u = document.querySelector('meta[name="hooked-server"]')?.content; if (u) return u === 'off' ? null : u; return location.protocol.startsWith('http') ? `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws` : null; };
// Copias sin servidor propio: dirección de la web donde sí se puede jugar en línea (etiqueta hooked-web).
export const webUrl = () => { const u = document.querySelector('meta[name="hooked-web"]')?.content; return u?.startsWith('https://') ? u : null; };

export class Net {
  // cb: msg(m) · status(s) · end(motivo). hello(): datos frescos para identificarse y volver a entrar.
  constructor(me, cb) { this.me = me; this.cb = cb; this.dead = false; this.code = null; this.queue = []; this.timer = setInterval(() => this.tick(), 1000); this.open(); }
  open() {
    const url = serverUrl(); this.rx = Date.now(); this.t0 ||= Date.now(); if (!url) { this.stop('servidor'); return; } let w; try { w = new WebSocket(url); } catch { this.stop('servidor'); return; } this.ws = w; this.ready = false;
    w.onopen = () => { this.rx = Date.now(); w.send(JSON.stringify({ t: 'hi', v: V, ...this.me })); };
    w.onmessage = e => { if (this.ws !== w || this.dead) return; this.rx = Date.now(); let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'pong') return; if (m.t === 'hola') { this.ready = true; this.ever = true; if (this.code) { this.raw({ t: 'join', code: this.code, gear: this.cb.gear() }); return; } this.cb.status('conectado'); this.queue.splice(0).forEach(q => this.raw(q)); return; }
      if (m.t === 'dentro') { this.code = m.code; this.t0 = null; this.cb.status('dentro'); }
      if (m.t === 'fuera') { if (m.why === null || this.code) this.stop(m.why); return; } if (m.t === 'error' && this.code) { this.stop(m.why === 'vacia' ? 'perdida' : m.why); return; } this.cb.msg(m); };
    w.onclose = () => { if (this.ws === w) this.lost(); }; w.onerror = () => {};
  }
  lost() { if (this.dead) return; this.ws = null; this.ready = false; this.t0 ||= Date.now(); if (!this.code && !this.ever) { this.stop('servidor'); return; } if (Date.now() - this.t0 > GIVE_UP) { this.stop('perdida'); return; } this.cb.status('reconectando'); clearTimeout(this.again); this.n = (this.n || 0) + 1; this.again = setTimeout(() => { if (!this.dead) this.open(); }, Math.min(4000, 300 * 1.6 ** Math.min(this.n, 6))); }
  raw(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  // Lo que ocurre sin conexión no se guarda para después, salvo lo pedido antes de entrar.
  send(m) { if (this.ready) this.raw(m); else if (!this.code) this.queue.push(m); }
  tick() { const n = Date.now(), late = n - (this.last || n) > 2500; this.last = n; if (this.dead || !this.ws) return; if (late) this.rx = Math.max(this.rx, n - 4000); /* el dispositivo estaba ocupado o dormido: los mensajes aún esperan */ const s = n - this.rx; if (this.ws.readyState === 1 && s > 3000) this.raw({ t: 'ping' }); if (s > SILENCE + (this.ever ? 0 : 60000)) { const w = this.ws; this.ws = null; try { w.close(); } catch { /* ya cerrada */ } this.lost(); } if (this.code && this.ready) this.n = 0; }
  leave() { if (this.dead) return; this.raw({ t: 'bye' }); this.stop(null); }
  stop(why) { if (this.dead) return; this.dead = true; clearInterval(this.timer); clearTimeout(this.again); const w = this.ws; this.ws = null; setTimeout(() => { try { w?.close(); } catch { /* ya cerrada */ } }, 150); this.cb.end(why); }
}
