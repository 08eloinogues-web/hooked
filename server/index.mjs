// Servidor de HONDO: entrega el juego y dirige las salas en tiempo real.
// Los clientes solo piden cosas; las salas, los códigos, las picadas, los peces y las capturas se deciden aquí.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { randomInt, createHash, timingSafeEqual } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { Room, cleanName, cleanRoom, cleanCode, cleanCfg, PHRASES, SIZES, TRICKS, TRICK_MAX, TRICK_REST } from '../js/match.js';
import { Store } from '../js/state.js';
import { cleanLook } from '../js/style.js'; import { rollVariant } from '../js/variants.js';
import { pickSpecies, rollFish, needOf, luckOf, waitOf, makeHot, isHot, whenOf, note, CAST_TIME } from '../js/fishing.js';
import { zoneById, gearById } from '../js/data.js';
import { lendGear, LENT_SPEED } from '../js/lend.js';
import { canMove, spawnFor, ROW, YAW } from '../js/nav.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), AB = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', VERSION = 3;
export const LIMIT = { rooms: 300, perIp: 40, msgs: 40, burst: 80, tries: 12, absent: 180e3, empty: 60e3, host: 20e3, beat: 30e3 };
const mem = () => ({ getItem: () => null, setItem() {} }), rnd = () => randomInt(2 ** 32) / 2 ** 32, num = (x, a, b) => Number.isFinite(x) ? Math.max(a, Math.min(b, x)) : null;

// --- Archivos del juego: solo lo que necesita el navegador.
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.LICENSE': 'text/plain' };
// Respaldo de la partida en una cookie del propio jugador: aquí no se guarda nada. Dura más que el almacenamiento del navegador.
const PART = 3800, PARTS = 3, SAFE = process.env.TRUST_PROXY ? '; Secure' : '';
function partida(q, r) {
  const h = { 'cache-control': 'no-store', 'content-type': 'text/plain; charset=utf-8', 'x-content-type-options': 'nosniff' }, had = Object.fromEntries((q.headers.cookie || '').split(/;\s*/).map(c => c.split('=')).filter(([k]) => /^partida[0-2]$/.test(k)));
  if (q.method === 'GET') { let t = ''; for (let i = 0; i < PARTS && had['partida' + i]; i++) t += had['partida' + i]; r.writeHead(200, h).end(t); return; }
  let from = null; try { from = new URL(q.headers.origin).host; } catch { /* sin origen */ } if (q.method !== 'POST' || from !== q.headers.host) { r.writeHead(403, h).end(); return; }
  let b = ''; q.setEncoding('latin1'); q.on('data', d => { if (b.length <= PART * PARTS) b += d; }); q.on('error', () => {}); q.on('end', () => {
    if (b.length > PART * PARTS || !/^[zp][\w-]{20,}$/.test(b)) { r.writeHead(400, h).end(); return; } const set = []; for (let i = 0; i < PARTS; i++) { const c = b.slice(i * PART, (i + 1) * PART); if (c || had['partida' + i]) set.push(`partida${i}=${c}; Path=/partida; Max-Age=${c ? 34560000 : 0}; HttpOnly; SameSite=Strict${SAFE}`); }
    r.writeHead(204, { ...h, 'set-cookie': set }).end(); });
}
// El juego se sirve bajo /v/<huella>/: esa dirección no cambia nunca de contenido y el navegador la guarda para siempre.
// La portada, en cambio, siempre es la última. Así se actualiza al instante y la segunda visita no descarga nada.
const list = d => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? list(d + '/' + e.name) : [d + '/' + e.name]);
const FILES = ['js', 'css', 'vendor', 'fonts', 'img'].flatMap(list).sort(), HASH = FILES.reduce((h, f) => h.update(f).update(fs.readFileSync(path.join(ROOT, f))), createHash('sha256')).digest('hex').slice(0, 12), VER = `v/${HASH}/`;
// Todos los módulos que hacen falta para arrancar, para pedirlos a la vez y no uno detrás de otro.
export const modules = (() => { const seen = new Set(), go = f => { if (seen.has(f)) return; seen.add(f); for (const m of fs.readFileSync(path.join(ROOT, f), 'utf8').matchAll(/(?:from|import)\s*['"](\.[^'"]+\.js)['"]/g)) go(path.posix.join(path.posix.dirname(f), m[1])); }; go('js/main.js'); return [...seen]; })();
const PAGE = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/(href|src)="(css|js|vendor|fonts)\//g, `$1="${VER}$2/`).replace('</head>', modules.map(m => `<link rel="modulepreload" href="${VER}${m}">`).join('\n') + `\n</head>`).replace('</body>', `<script>addEventListener('load',()=>{try{navigator.serviceWorker.register('sw.js').catch(()=>{})}catch{}})</script>\n</body>`), PTAG = `"p-${createHash('sha256').update(PAGE).digest('hex').slice(0, 16)}"`;
// Copia local: si el servidor está dormido o no hay red, el juego abre igual con lo guardado. Las salas y la partida nunca pasan por aquí.
const SW = `const C='hondo-${HASH}',V='/${VER}',ALL=${JSON.stringify([...modules, 'css/style.css', 'vendor/react.production.min.js', 'vendor/react-dom.production.min.js'].map(f => '/' + VER + f))};
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll([...ALL,'/'])))});
addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('hondo-')&&n!==C).map(n=>caches.delete(n)))).then(()=>clients.claim()))});
const put=(q,r)=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(q,k)).catch(()=>{})}return r};
addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET'||u.origin!==location.origin)return;
if(q.mode==='navigate'&&(u.pathname==='/'||u.pathname==='/index.html')){e.respondWith((async()=>{const old=await caches.match('/'),net=fetch(q).then(r=>{if(!r.ok||!(r.headers.get('etag')||'').includes('p-'))throw 0;return put('/',r)});if(!old)return net;return Promise.race([net.catch(()=>old),new Promise(k=>setTimeout(()=>k(old),3000))])})());return}
if(/^\\/(v\\/[^/]+|img|fonts)\\//.test(u.pathname))e.respondWith(caches.match(q).then(h=>h||fetch(q).then(r=>put(q,r))))});`;
function serve(q, r) {
  let p; try { p = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { r.writeHead(400).end(); return; }
  if (p === '/salud') { r.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ ok: true, salas: rooms.size, v: VERSION })); return; }
  if (p === '/partida') { partida(q, r); return; }
  if (!['GET', 'HEAD'].includes(q.method)) { r.writeHead(405).end(); return; } if (p === '/') p = '/index.html';
  if (p === '/index.html') { const h = { 'content-type': TYPES['.html'], etag: PTAG, 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' }; if ((q.headers['if-none-match'] || '').includes(PTAG)) r.writeHead(304, h).end(); else r.writeHead(200, h).end(q.method === 'HEAD' ? '' : PAGE); return; }
  if (p === '/sw.js') { r.writeHead(200, { 'content-type': TYPES['.js'], 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' }).end(q.method === 'HEAD' ? '' : SW); return; }
  let keep = 'no-cache'; { const m = /^\/v\/([0-9a-f]{12})(\/.+)$/.exec(p); if (m) { p = m[2]; if (m[1] === HASH) keep = 'public, max-age=31536000, immutable'; } else if (/^\/(img|fonts)\//.test(p)) keep = 'public, max-age=86400'; }
  if (!/^\/(index\.html$|(js|css|vendor|fonts|img)\/)/.test(p) || p.includes('\0')) { r.writeHead(404).end('No encontrado'); return; }
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT + path.sep)) { r.writeHead(404).end(); return; }
  fs.stat(f, (e, s) => { if (e || !s.isFile()) { r.writeHead(404).end('No encontrado'); return; } const tag = `"${s.size.toString(36)}-${Math.floor(s.mtimeMs).toString(36)}"`, h = { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', etag: tag, 'cache-control': keep, 'x-content-type-options': 'nosniff' }; if (q.headers['if-none-match'] === tag) { r.writeHead(304, h).end(); return; } r.writeHead(200, { ...h, 'content-length': s.size }); if (q.method === 'HEAD') r.end(); else fs.createReadStream(f).on('error', () => r.destroy()).pipe(r); });
}

// --- Salas
export const rooms = new Map(), socks = new Set();
const send = (c, m) => { if (c?.ws.readyState === 1 && c.ws.bufferedAmount < 1e6) c.ws.send(JSON.stringify(m)); };
class Live {
  constructor(code, owner, m) { this.code = code; this.room = new Room(code, owner.id, Date.now()); const s = this.room.s; s.pub = !!m.pub; s.name = cleanRoom(m.name, owner.name); if (SIZES.includes(m.max)) s.max = m.max; this.room.setCfg(cleanCfg(m.cfg)); this.P = new Map(); this.banned = new Set(); this.dirty = false; this.sent = 0; this.nextW = 90; this.last = Date.now(); }
  get s() { return this.room.s; } get fishing() { return ['ronda', 'libre'].includes(this.s.phase); } get scene() { return this.s.phase === 'libre' ? this.s.free : this.s.plan[this.s.round]; }
  cast(m, but) { const t = JSON.stringify(m); for (const p of this.P.values()) if (p.c && p.c !== but && p.c.ws.readyState === 1) p.c.ws.send(t); }
  push() { this.dirty = false; this.sent = Date.now(); this.cast({ t: 'st', s: this.room.snap(this.sent), pos: this.pos() }); }
  pos() { return [...this.P].filter(([, p]) => p.at).map(([id, p]) => [id, +p.at.x.toFixed(2), +p.at.z.toFixed(2), +p.at.a.toFixed(3)]); }
  add(c, m) {
    const old = this.P.get(c.id); if (this.banned.has(c.id) || this.banned.has(c.hash)) return 'expulsado'; if (old && !timingSafeEqual(Buffer.from(old.hash), Buffer.from(c.hash))) return 'identidad';
    if (!this.room.join(c.id, c.name, c.av, cleanLook(m?.look))) return 'llena'; if (old?.c && old.c !== c) { old.c.live = null; send(old.c, { t: 'fuera', why: 'otra' }); }
    const p = old || { hash: c.hash, store: new Store(mem()), hot: [], f: null, at: null }; p.c = c; p.gone = 0; this.P.set(c.id, p); c.live = this; this.gear(p, m.gear); if (this.s.phase === 'libre' && !p.at) this.place(p); p.f = null; this.newHot(p); send(c, { t: 'dentro', code: this.code }); this.push(); return null;
  }
  // El progreso vive en el dispositivo de cada persona: se acepta su equipo solo si existe y con niveles posibles.
  gear(p, g) {
    const s = p.store.s; if (this.s.cfg.mode !== 'libre' && this.s.phase !== 'libre') { const k = typeof g?.equip?.lure === 'string' && gearById[g.equip.lure]?.slot === 'lure' ? g.equip.lure : null; lendGear(s); if (k) s.equip.lure = k; p.lent = true; p.g = g || p.g; return; }
    p.lent = s.lent = false; g = g || p.g; p.g = g; if (!g || typeof g !== 'object') return; const eq = {}; for (const slot of ['rod', 'reel', 'line', 'hook', 'lure', 'acc']) { const i = g.equip?.[slot]; if (typeof i === 'string' && Object.hasOwn(gearById, i) && gearById[i].slot === slot) eq[slot] = i; else if (slot === 'acc') eq[slot] = null; }
    for (const slot in eq) { const i = eq[slot]; s.equip[slot] = i; if (i) s.gear[i] = Math.max(1, Math.min(5, g.gear?.[i] | 0)); } const w = num(g.wear, 0, 1); s.wear = w ? { [s.equip.line]: w } : {};
  }
  stats(p) { const t = p.store.stats(); if (p.lent) t.speed += LENT_SPEED; return t; }
  others(p) { return [...this.P.values()].filter(q => q !== p && q.c && q.at).map(q => q.at); }
  place(p) { p.at = null; p.at = spawnFor(this.s.free.zone, this.others(p)); p.mv = Date.now(); }
  newHot(p) { p.hot = makeHot(this.stats(p).range, rnd, this.stats(p).spots); send(p.c, { t: 'hot', hot: p.hot }); this.charge(p); }
  // Cargas de trastadas y escudo: solo los ve su dueño.
  get pranks() { return this.s.cfg.tretas && this.s.cfg.mode === 'comp'; }
  charge(p, x) { if (this.pranks) send(p.c, { t: 'car', n: p.car ??= 1, sh: !!p.sh, ...x }); }
  prank(id, p, m, n) {
    const k = typeof m.k === 'string' && Object.hasOwn(TRICKS, m.k) ? m.k : null, T = TRICKS[k]; if (!T || !this.pranks || this.s.phase !== 'ronda' || (p.car || 0) < T.cost || n - (p.tr || 0) < 1200) return;
    if (T.self) { if (p.sh) return; p.sh = true; p.car -= T.cost; p.tr = n; this.charge(p); return; }
    const q = typeof m.to === 'string' ? this.P.get(m.to) : null; if (!q?.c || q === p) return; if (n - (q.hurt || 0) < TRICK_REST) { this.charge(p, { busy: true }); return; }
    const back = !!q.sh; p.car -= T.cost; p.tr = q.hurt = n; if (back) { q.sh = false; this.charge(q); } this.charge(p); this.cast({ t: 'tre', k, from: id, to: m.to, back });
  }
  begin() { for (const p of this.P.values()) { p.f = null; this.gear(p); p.at = null; } for (const id of this.P.keys()) if (!this.s.players[id]) this.P.delete(id); if (this.s.phase === 'libre') for (const p of this.P.values()) if (p.c) this.place(p); for (const p of this.P.values()) this.newHot(p); this.push(); }
  drop(id, forever) { const p = this.P.get(id); if (!p) return; if (p.c) p.c.live = null; p.c = null; p.f = null; p.gone = Date.now(); this.room.leave(id, forever); if (!this.s.players[id]) this.P.delete(id); if (forever && id === this.s.host) this.heir(); if (!this.room.online().length) this.empty = Date.now(); this.push(); }
  heir() { const n = this.room.online().filter(p => p.id !== this.s.host).sort((a, b) => a.ord - b.ord)[0]; if (n) { this.s.host = n.id; this.dirty = true; } }
  close(why) { for (const p of this.P.values()) if (p.c) { p.c.live = null; send(p.c, { t: 'fuera', why }); } rooms.delete(this.code); }
  act(id, a, x) { this.cast({ t: 'act', id, a, ...x }, this.P.get(id)?.c); }

  // --- Pesca: cada persona lleva su propio lance; nada de lo que haga otra lo interrumpe.
  fish(id, p, m) {
    const n = Date.now(), f = p.f, own = this.fishing || this.s.phase === 'gracia' && f?.st === 'lucha'; if (!own) return;
    switch (m.t) {
      case 'cast': { if (!this.fishing || f && n - f.t0 < 1200) return; const R = this.stats(p).range, x = num(m.x, -40, 40), z = num(m.z, -40, 0); if (x == null || z == null) return; const r = Math.hypot(x, z + 1); if (r > R + .5 || r < 6 || Math.abs(Math.atan2(x, -(z + 1))) > .65) return; const hot = isHot(p.hot, { x, z }); p.f = { st: 'espera', t0: n, r, hot, tg: { x, z }, bite: n + (CAST_TIME + .35 + waitOf(this.stats(p), hot, rnd) + .8) * 1000 }; this.act(id, 'cast', p.f.tg); return; }
      case 'early': if (f?.st === 'espera') { f.bite = Math.max(f.bite, n + 2500 + rnd() * 3000); } return;
      case 'reel': if (f?.st === 'espera') { p.f = null; this.act(id, 'aim'); } return;
      case 'hook': if (f?.st === 'pica') { if (n - f.tb > 7000) { p.f = null; return; } f.st = 'lucha'; f.th = n; this.act(id, 'fight', { k: f.need }); } return;
      case 'hit': if (f?.st === 'lucha' && f.hits < f.need && n - f.th > (f.hits + 1) * 120) { f.hits++; if (m.p === true) { f.perf++; const c = this.room.s.players[id]?.cur; if (c && this.s.phase === 'ronda') { c.perf++; this.dirty = true; } } } return;
      case 'miss': if (f?.st === 'lucha') f.miss++; return;
      case 'lost': if (f && f.st !== 'espera') { p.f = null; this.newHot(p); this.act(id, 'lost', { snap: m.snap === true }); } return;
      // Solo cuenta si el servidor puso ese pez en el anzuelo y la lucha pudo completarse en ese tiempo.
      case 'land': { if (f?.st !== 'lucha' || f.hits < f.need || n - f.th < f.need * 160) { send(p.c, { t: 'no' }); return; } p.f = null; const c = { id: f.fish.id, kg: f.fish.kg, cm: f.fish.cm, clean: f.miss === 0, ...(f.fish.v ? { v: f.fish.v } : {}) }, r = this.room.caught(id, c); if (!r) return; if (c.clean && this.s.phase === 'ronda' && this.s.cfg.olas && this.s.cfg.mode === 'comp') p.waves = Math.min(2, (p.waves || 0) + 1); if (this.s.phase === 'ronda') p.car = Math.min(TRICK_MAX, (p.car || 0) + 1); this.cast({ t: 'got', id, sp: c.id, kg: c.kg, cm: c.cm, rec: r.rec, v: c.v }); this.newHot(p); this.push(); return; }
    }
  }
  bites(n) { for (const [id, p] of this.P) { const f = p.f; if (!f || !p.c) continue; if (f.st === 'espera' && n >= f.bite && this.fishing) { const e = this.scene, st = this.stats(p), sp = pickSpecies({ ...(p.luck ||= {}), zone: e.zone, when: whenOf(e.hour), weather: e.weather, luck: luckOf(st, f.r, f.hot, { when: whenOf(e.hour), weather: e.weather }), lure: p.store.s.equip.lure, equip: { ...p.store.s.equip, lent: p.lent } }, rnd), luck = luckOf(st, f.r, f.hot, { when: whenOf(e.hour), weather: e.weather }), z = rollVariant(rollFish(sp, f.hot, rnd), luck, rnd, st); note(p.luck, sp); f.st = 'pica'; f.tb = n; f.fish = { id: sp.id, ...z }; f.need = needOf(sp, z.k, st.power, z.v); f.hits = f.miss = f.perf = 0; send(p.c, { t: 'pica', f: f.fish }); this.act(id, 'bite'); } else if (f.st === 'pica' && n - f.tb > 9000) { p.f = null; send(p.c, { t: 'tarde' }); this.newHot(p); this.act(id, 'lost', {}); } } }
  move(p, m) {
    if (this.s.phase !== 'libre' || !p.at) return; const x = num(m.x, -80, 80), z = num(m.z, -80, 80), a = num(m.a, -YAW, YAW), n = Date.now(); if (x == null || z == null || a == null) return; const d = Math.hypot(x - p.at.x, z - p.at.z), max = Math.min(6, ROW * 1.35 * (n - p.mv) / 1000 + .6);
    if (p.f || d > max || !canMove(this.s.free.zone, p.at, x, z, a, this.others(p))) { send(p.c, { t: 'sitio', at: p.at }); return; } p.at = { x, z, a }; p.mv = n; this.moved = true;
  }
  msg(c, m) {
    const id = c.id, p = this.P.get(id), R = this.room, s = this.s, host = id === s.host, n = Date.now(); if (!p) return;
    if (m.t === 'mv') this.move(p, m); else if (m.t === 're') { if (Number.isInteger(m.i) && PHRASES[m.i] && n - (p.re || 0) > 700) { p.re = n; this.cast({ t: 're', id, i: m.i }); } }
    else if (m.t === 'gear') { if (!p.f) { this.gear(p, m.gear); } }
    else if (m.t === 'ola') { if (!p.waves || n - (p.ola || 0) < 4000) return; const to = R.wave(id); if (to) { p.waves--; p.ola = n; this.cast({ t: 'ola', from: id, to }); } }
    else if (m.t === 'tre') this.prank(id, p, m, n);
    else if (m.t === 'bye') { send(c, { t: 'fuera', why: null }); this.drop(id, true); }
    else if (host && m.t === 'cfg') { R.setCfg(m.c); if (typeof m.pub === 'boolean') s.pub = m.pub; this.push(); }
    else if (host && m.t === 'start') { if (R.start(n, rnd)) { for (const q of this.P.values()) { q.waves = 0; q.car = 1; q.sh = false; } this.begin(); } }
    else if (host && m.t === 'lobby') { if (['fin', 'libre'].includes(s.phase)) { R.lobby(); this.begin(); } }
    else if (host && m.t === 'zone') { if (Object.hasOwn(zoneById, m.zone) && n - (this.zoned || 0) > 3000 && R.scene(m.zone)) { this.zoned = n; this.begin(); } }
    else if (host && m.t === 'kick') { const q = this.P.get(m.id); if (R.kick(id, m.id)) { this.banned.add(m.id); if (q) { this.banned.add(q.hash); if (q.c) { q.c.live = null; send(q.c, { t: 'fuera', why: 'expulsado' }); } this.P.delete(m.id); } this.push(); } }
    else if (host && m.t === 'close') this.close('cerrada'); else this.fish(id, p, m);
  }
  tick(n) {
    const s = this.s, dt = (n - this.last) / 1000, was = s.phase + s.round; this.last = n;
    if (s.phase === 'libre') { s.free.hour = (s.free.hour + dt * 24 / 840) % 24; if ((this.nextW -= dt) < 0) { const r = rnd(); s.free.weather = r < .55 ? 'sol' : r < .8 ? 'lluvia' : 'niebla'; this.nextW = 70 + rnd() * 90; this.dirty = true; } }
    if (this.room.tick(n)) { if (s.phase + s.round !== was && ['cuenta', 'ronda'].includes(s.phase)) for (const p of this.P.values()) { p.f = null; if (s.phase === 'cuenta') { p.waves = 0; p.car = 1; p.sh = false; } this.newHot(p); } this.push(); } this.bites(n);
    if (this.moved) { this.moved = false; this.cast({ t: 'pos', p: this.pos() }); }
    for (const [id, p] of this.P) if (!p.c && n - p.gone > LIMIT.absent) { this.P.delete(id); delete s.players[id]; this.dirty = true; }
    const h = this.P.get(s.host); if (!h?.c && n - (h?.gone || 0) > LIMIT.host) this.heir();
    if (this.dirty && n - this.sent > 200 || n - this.sent > 2500) this.push(); if (!this.room.online().length) { if (n - (this.empty ||= n) > LIMIT.empty) rooms.delete(this.code); } else this.empty = 0;
  }
}
const publicList = () => [...rooms.values()].filter(r => r.s.pub && r.room.online().length).map(r => { const s = r.s; return { code: r.code, name: s.name, n: Object.keys(s.players).length, max: s.max, mode: s.cfg.mode, zone: s.phase === 'libre' ? s.free.zone : s.plan[s.round]?.zone || s.cfg.zone, on: s.phase !== 'sala' }; }).sort((a, b) => (a.n >= a.max) - (b.n >= b.max) || b.n - a.n).slice(0, 60);

// --- Conexiones
const ips = new Map(), tries = new Map();
function onMsg(c, m) {
  const n = Date.now(); if (m.t === 'ping') { send(c, { t: 'pong' }); return; }
  if (m.t === 'hi') { if (c.id) return; if (m.v !== VERSION) { send(c, { t: 'error', why: 'version' }); return; } if (!/^j[a-z0-9]{8,30}$/.test(m.id) || !/^[a-z0-9]{20,60}$/.test(m.key)) { c.ws.close(); return; } Object.assign(c, { id: m.id, hash: createHash('sha256').update(m.key).digest('hex'), name: cleanName(m.name), av: Math.max(0, Math.min(4, m.av | 0)) }); send(c, { t: 'hola' }); return; }
  if (!c.id) return; if (m.t === 'list') { send(c, { t: 'list', rooms: publicList() }); return; }
  if (m.t === 'create' || m.t === 'join') {
    if (c.live) return; if (typeof m.name0 === 'string') c.name = cleanName(m.name0); if (Number.isInteger(m.av)) c.av = Math.max(0, Math.min(9, m.av));
    if (m.t === 'create') { if (rooms.size >= LIMIT.rooms || [...rooms.values()].filter(r => r.ip === c.ip).length >= 8) { send(c, { t: 'error', why: 'tope' }); return; } let code; do code = Array.from({ length: 4 }, () => AB[randomInt(AB.length)]).join(''); while (rooms.has(code)); const r = new Live(code, c, m); r.ip = c.ip; rooms.set(code, r); r.add(c, m); return; }
    const t = tries.get(c.ip) || { n: 0, at: n }; if (n - t.at > 60e3) { t.n = 0; t.at = n; } if (t.n >= LIMIT.tries) { send(c, { t: 'error', why: 'despacio' }); return; } const r = rooms.get(cleanCode(m.code)); if (!r) { t.n++; tries.set(c.ip, t); send(c, { t: 'error', why: 'vacia' }); return; } const why = r.add(c, m); if (why) send(c, { t: 'error', why }); return;
  }
  c.live?.msg(c, m);
}
export function start(port = +process.env.PORT || 8080, host) {
  const srv = http.createServer(serve), wss = new WebSocketServer({ server: srv, path: '/ws', maxPayload: 4096, perMessageDeflate: false });
  wss.on('connection', (ws, q) => {
    // Detrás del proxy del alojamiento. Solo se usa para limitar abusos, nunca para identificar.
    const ip = process.env.TRUST_PROXY ? String(q.headers['cf-connecting-ip'] || q.headers['x-forwarded-for'] || '').split(',')[0].trim() || q.socket.remoteAddress : q.socket.remoteAddress; const k = (ips.get(ip) || 0) + 1; if (k > LIMIT.perIp) { ws.close(1008); return; } ips.set(ip, k);
    const c = { ws, ip, tok: LIMIT.burst, at: Date.now(), rx: Date.now(), live: null }; socks.add(c); ws.on('error', () => {});
    ws.on('message', d => { const n = Date.now(); c.rx = n; c.tok = Math.min(LIMIT.burst, c.tok + (n - c.at) / 1000 * LIMIT.msgs); c.at = n; if (--c.tok < 0) { if (c.tok < -200) ws.close(1008); return; } let m; try { m = JSON.parse(d); } catch { return; } if (!m || typeof m !== 'object' || Array.isArray(m)) return; try { onMsg(c, m); } catch (e) { console.error('mensaje', String(m.t).slice(0, 12), e); } });
    ws.on('close', () => { socks.delete(c); const v = ips.get(ip) - 1; if (v > 0) ips.set(ip, v); else ips.delete(ip); const l = c.live; if (l && l.P.get(c.id)?.c === c) l.drop(c.id); });
  });
  const t = setInterval(() => { const n = Date.now(); for (const r of rooms.values()) try { r.tick(n); } catch (e) { console.error('sala', r.code, e); r.close('fallo'); } for (const c of socks) if (n - c.rx > LIMIT.beat) c.ws.terminate(); if (tries.size > 5000) tries.clear(); }, 100);
  srv.on('close', () => clearInterval(t)); return new Promise(ok => srv.listen(port, host, () => ok({ srv, wss, port: srv.address().port })));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const { port, srv, wss } = await start(); console.log(`HONDO en http://localhost:${port}`); process.on('SIGTERM', () => { for (const r of [...rooms.values()]) r.close('reinicio'); wss.close(); srv.close(); setTimeout(() => process.exit(0), 500); }); }
