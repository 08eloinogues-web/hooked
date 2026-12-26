// Copias de respaldo de la partida, además del guardado del navegador (localStorage):
//  · base: IndexedDB. · web: una cookie del propio servidor, que Safari no borra a los siete días. · cuenta: datos privados de claude.ai.
// Nunca se escribe en una copia que todavía no se ha podido leer, para no pisar una partida mejor.
import { sanitize } from './state.js';
import { serverUrl, webUrl } from './net.js';

const u8 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), b64 = a => { let s = ''; for (const c of a) s += String.fromCharCode(c); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const pipe = async (d, t) => new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(t)).arrayBuffer());
// Texto corto y apto para enlaces: 'z' comprimido, 'p' sin comprimir en navegadores antiguos.
export async function pack(s) { const d = new TextEncoder().encode(JSON.stringify(s)); if (typeof CompressionStream === 'undefined') return 'p' + b64(d); try { return 'z' + b64(await pipe(d, new CompressionStream('deflate-raw'))); } catch { return 'p' + b64(d); } }
// Acepta un enlace, un código corto o un código antiguo. Devuelve la partida o null.
export async function unpack(text) {
  try {
    let t = String(text || '').trim(), raw; const i = t.indexOf('#partida='); if (i >= 0) t = t.slice(i + 9).split(/[\s&]/)[0]; if (t.length > 60000) return null; const m = /^(HONDO|HOOKED)1\./.exec(t);
    if (m) raw = JSON.parse(decodeURIComponent(escape(atob(t.slice(m[0].length))))); else if (/^[zp][\w-]{20,}$/.test(t)) { const d = u8(t.slice(1)); raw = JSON.parse(new TextDecoder().decode(t[0] === 'z' ? await pipe(d, new DecompressionStream('deflate-raw')) : d)); }
    return raw && typeof raw === 'object' && raw.v === 1 && raw.gear && raw.stats ? sanitize(raw) : null;
  } catch { return null; }
}
// Qué partida va por delante: primero la elegida a propósito (o reiniciada), luego nivel, experiencia, lances y fecha.
const rankOf = s => [s.epoch, s.level, s.xp, s.stats.casts, s.at];
export function ahead(a, b) { const x = rankOf(a), y = rankOf(b); for (let i = 0; i < 5; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; }
export const untouched = s => !s.epoch && s.level === 1 && !s.xp && !s.stats.casts;

// Última partida de un enlace que se decidió no usar, para no preguntar cada vez.
const no = { get() { try { return localStorage.getItem('hondo.no'); } catch { return null; } }, set(v) { try { localStorage.setItem('hondo.no', v); } catch { /* sin almacenamiento */ } } };
const timed = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Error('tiempo')), ms))]);
const idb = () => new Promise((ok, no) => { const r = indexedDB.open('hondo', 1); r.onupgradeneeded = () => r.result.createObjectStore('partida'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const inDb = (mode, f) => idb().then(d => new Promise((ok, no) => { const t = d.transaction('partida', mode), q = f(t.objectStore('partida')); t.oncomplete = () => { d.close(); ok(q.result); }; t.onerror = t.onabort = () => { d.close(); no(t.error); }; }));
const VAULTS = {
  base: { gap: 2000, read: () => inDb('readonly', o => o.get('main')), write: c => inDb('readwrite', o => o.put(c, 'main')) },
  web: { gap: 12000, on: () => !!serverUrl() && location.protocol.startsWith('http'), read: async () => { const r = await fetch('partida', { cache: 'no-store' }); if (!r.ok) throw Error('http'); return r.text(); }, write: async c => { const r = await fetch('partida', { method: 'POST', body: c, keepalive: true }); if (!r.ok) throw Error('http'); } },
  cuenta: { gap: 6000, slow: true, on: () => typeof globalThis.claude?.use === 'function', async doc() { if (this.d) return this.d; const [db, user] = await Promise.all([globalThis.claude.use('db'), globalThis.claude.use('user')]); if (!db || !user) throw Error('sin cuenta'); const id = await user.id(); if (!id) throw Error('sin cuenta'); return this.d = db.doc(`data/users/${id}/partida`); },
    async read() { const s = await (await this.doc()).get(); if (s.metadata?.fromCache) throw Error('sin confirmar'); return s.exists ? s.data()?.code : null; }, async write(c) { await (await this.doc()).set({ code: c }); } },
};

export class Saver {
  constructor(app) { this.app = app; this.code = ''; this.V = {}; for (const k in VAULTS) if (!VAULTS[k].on || VAULTS[k].on()) this.V[k] = { ...VAULTS[k], ok: false, last: 0, sent: '', busy: false }; this.pend = null; this.offer = null; }
  get s() { return this.app.main.s; }
  // Antes de cargar el mundo: recupera la mejor copia rápida. La cuenta puede tardar y se aplica desde el menú.
  async boot() {
    try { navigator.storage?.persist?.()?.catch?.(() => {}); } catch { /* sin permiso */ }
    const job = Object.keys(this.V).map(k => this.open(k)), quick = Object.keys(this.V).filter(k => !this.V[k].slow).map(k => job[Object.keys(this.V).indexOf(k)]);
    await timed(Promise.all(quick), untouched(this.s) ? 2500 : 700).catch(() => {}); this.settle(true); await this.link(); this.booted = true; setInterval(() => this.beat(), 1000); this.beat();
  }
  async open(k) { const v = this.V[k]; try { const t = await timed(v.read(), v.slow ? 90000 : 8000); v.ok = true; if (t) { const s = await unpack(t); if (s && (!this.pend || ahead(s, this.pend))) this.pend = s; } } catch { /* se intenta más tarde */ if ((v.tries = (v.tries || 0) + 1) < 5) { setTimeout(() => this.open(k), 15000); } } this.app.bump(); }
  // Aplica una copia mejor que la partida actual, solo cuando no interrumpe.
  settle(quiet) { const p = this.pend; if (!p) return; if (!ahead(p, this.s)) { this.pend = null; return; } if (!quiet && (!['titulo', 'menu'].includes(this.app.screen) || this.app.wipe || !this.app.ready || this.app.online.on)) return; this.pend = null; this.use(p, quiet); this.app.store.toast('Partida recuperada', 'good'); }
  use(s, quiet) { this.app.main.adopt(s); if (!quiet) { this.app.applySettings(); this.app.reloadWorld(); } this.app.bump(); }
  // Partida que llega dentro de un enlace.
  async link() { if (!location.hash.includes('partida=')) return; const auto = location.hash.endsWith('&amigos'), s = await unpack(location.hash); try { history.replaceState(null, '', location.pathname + location.search); } catch { /* marco sin historial */ } if (!s) { this.app.store.toast('El enlace de la partida no es válido', 'bad'); return; } if (untouched(this.s) || s.since === this.s.since && ahead(s, this.s)) { this.use(s, true); this.app.store.toast('Partida cargada desde el enlace', 'good'); } else if (auto && (s.since === this.s.since || no.get() === String(s.since) || s.level < this.s.level || s.level === this.s.level && s.xp <= this.s.xp)) return; else if (s.since !== this.s.since) this.offer = s; else this.app.store.toast('Ya tienes esta partida, y más avanzada'); }
  decline() { no.set(String(this.offer.since)); this.offer = null; this.app.bump(); }
  // Elección a propósito: pasa por delante de cualquier copia anterior.
  choose(s) { s.epoch = Date.now(); this.offer = null; this.pend = null; this.use(s); this.app.store.toast('Partida restaurada', 'good'); }
  async restore(text) { const s = await unpack(text); if (s) this.choose(s); return !!s; }
  // Copia completa en un enlace; se abre en la web con servidor si esta no lo tiene.
  url(auto) { const u = webUrl() || location.origin + location.pathname; return this.code && !(auto && untouched(this.s)) ? `${u}#partida=${this.code}${auto ? '&amigos' : ''}` : u; }
  async share() { this.code = await pack(this.s); const url = this.url(), t = `Mi partida de HONDO (nivel ${this.s.level}). Abre este enlace para recuperarla: ${url}`; if (navigator.share) try { await navigator.share({ title: 'Mi partida de HONDO', text: t }); return; } catch (e) { if (e?.name === 'AbortError') return; } this.app.copy(url, 'Enlace copiado: guárdalo en Notas'); }
  async beat() { if (!this.booted || this.working) return; this.working = true; try { this.settle(false); if (!this.pend && this.at !== this.s.at) { this.at = this.s.at; this.code = await pack(this.s); } this.flush(); } finally { this.working = false; } }
  flush(now) { if (this.pend || !this.code) return; const n = Date.now(); for (const v of Object.values(this.V)) if (v.ok && !v.busy && v.sent !== this.code && (now || n - v.last > v.gap)) { const c = this.code; v.busy = true; v.last = n; v.write(c).then(() => { v.sent = c; v.bad = false; }, () => { v.bad = true; }).finally(() => { v.busy = false; }); } }
  get status() { const g = k => this.V[k]?.ok && !this.V[k].bad; return g('cuenta') ? 'Tu progreso se guarda solo en tu cuenta de Claude. Lo encontrarás aquí aunque el juego se actualice.' : g('web') ? 'Tu progreso se guarda solo en este navegador, con copia de respaldo. Sigue ahí aunque salgas o el juego se actualice.' : this.app.main.persistent ? 'Tu progreso se guarda solo en este navegador.' : 'Este navegador bloquea el guardado: guarda una copia antes de salir.'; }
}
