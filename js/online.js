// Salas con amigos: une la red, las reglas y el juego. En competición se pesca con un equipo prestado e igual para todos;
// en la pesca libre, con el equipo propio y guardando el progreso personal.
import { packLook } from './style.js';
import { VARIANTS } from './variants.js';
import { Store } from './state.js';
import { CHALLENGES, TRICKS, roundRank, PHRASES, newTally, isTeam, totalRank, fmt } from './match.js';
import { Net, cleanCode, cleanName, newId, newKey } from './net.js';
import { Pranks } from './tricks.js';
import { Boats } from './boats.js';
import { lendGear, LENT_SPEED } from './lend.js';
import { canMove, toWorld, ROW, TURN, YAW } from './nav.js';
import { NAME, speciesById, RARITY, zoneById } from './data.js';

// Partida en memoria: nunca toca el guardado del jugador.
class MatchStore extends Store {
  constructor(main) { super({ getItem: () => null, setItem() {} }); this.s.settings = main.s.settings; lendGear(this.s); }
  stats() { const t = super.stats(); t.speed += LENT_SPEED; return t; }
  refreshDaily() { if (!this.s.daily) super.refreshDaily(); return false; }
  track() {} addWear() {} addLoss() { this.commit(); } addHit() {}
  addCatch(c) { this.onCatch?.(c); this.commit(); return { coins: 0, xp: 0, isNew: false, record: false, ups: 0, bonus: { coins: 0, gems: 0 }, level: 1 }; }
}
export { PHRASES };
const WHY = { vacia: 'No hay ninguna sala con ese código. Revísalo con quien la creó.', llena: 'La sala está completa.', perdida: 'Se ha perdido la conexión con la sala.', servidor: 'El servidor de salas no responde. Inténtalo de nuevo en un minuto.', expulsado: 'El anfitrión te ha sacado de la sala.', cerrada: 'El anfitrión ha cerrado la sala.', otra: 'Has entrado en esta sala desde otra ventana.', identidad: 'Esa plaza pertenece a otro jugador.', despacio: 'Demasiados intentos seguidos. Espera un minuto.', tope: 'Ahora no caben más salas. Prueba dentro de un rato.', version: 'Hay una versión nueva del juego. Recarga la página.', reinicio: 'El servidor se ha reiniciado. Crea la sala otra vez.', fallo: 'La sala ha fallado y se ha cerrado.' };
const session = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* sin almacenamiento */ } } };

export class Online {
  constructor(app) {
    this.app = app; this.st = null; this.status = 'off'; this.boats = new Boats(); this.pranks = new Pranks(app); this.car = 0; this.shield = false; this.says = {}; this.at = {}; this.rooms = null; this.ctl = [0, 0]; this.kc = [0, 0]; this.pc = [0, 0]; this.vel = [0, 0]; this.invite = cleanCode(new URLSearchParams(location.search).get('sala')); if (this.invite.length !== 4) this.invite = '';
    this.id = session.get('hooked.id'); this.key_ = session.get('hooked.key'); if (!/^j[a-z0-9]{8,30}$/.test(this.id || '') || !/^[a-z0-9]{20,60}$/.test(this.key_ || '')) { this.id = newId(); this.key_ = newKey(); session.set('hooked.id', this.id); session.set('hooked.key', this.key_); } setInterval(() => this.beat(), 250);
  }
  get on() { return this.status !== 'off'; } get me() { return this.st?.players[this.id]; } get isHost() { return this.st?.host === this.id; }
  get round() { return this.st?.plan[this.st.round]; } get ch() { return this.round && CHALLENGES[this.round.ch]; } get playing() { return this.on && !!this.st && this.st.phase !== 'sala'; }
  get free() { return this.on && this.st?.phase === 'libre' ? this.st.free : null; } get tally() { return this.me?.cur || newTally(); } get code() { return `${NAME}-${this.st.code}`; }
  left() { return this.endAt == null ? 0 : Math.max(0, (this.endAt - Date.now()) / 1000); }
  link() { return `${location.origin}${location.pathname}?sala=${this.st.code}`; }
  gear() { const s = this.app.main.s, eq = this.st && this.playing && !this.free ? this.app.store.s.equip : s.equip; return { equip: eq, gear: s.gear, wear: s.wear[s.equip.line] || 0 }; }
  gearUp() { if (this.on && this.st) this.net.send({ t: 'gear', gear: this.gear() }); }

  // --- conexión y salas
  connect() {
    if (this.net) return; const a = this.app, mine = {}, guard = f => (...x) => { if (this.net === mine.n) f(...x); }; this.status = 'conectando'; this.rooms = null; this.err = null;
    mine.n = this.net = new Net({ id: this.id, key: this.key_, name: a.main.s.name, av: a.main.s.avatar }, { gear: () => this.gear(), msg: guard(m => this.msg(m)), status: guard(s => { const was = this.status; this.status = s; if (s === 'conectado') this.net.send({ t: 'list' }); if (s === 'dentro' && was === 'reconectando') this.resumed(); a.bump(); }), end: guard(w => this.ended(w)) }); if (this.net.dead) this.ended('servidor'); a.bump();
  }
  refresh() { if (this.status === 'conectado') this.net.send({ t: 'list' }); }
  who(name) { const a = this.app; a.main.s.name = cleanName(name); a.main.commit(); this.err = null; this.st = null; this.key = ''; this.waves = 0; this.rewarded = null; this.busy = true; if (!this.net) this.connect(); a.bump(); return { name0: a.main.s.name, av: a.main.s.avatar, look: packLook(a.main.s.style), gear: this.gear() }; }
  create(name, o) { const w = this.who(name); this.net?.send({ t: 'create', ...w, name: o.name, pub: o.pub, max: o.max, cfg: { mode: o.mode, zone: o.zone, goal: o.goal } }); }
  join(name, code) { code = cleanCode(code); if (code.length !== 4) { this.err = 'El código tiene 4 letras o números después de ' + NAME + '-.'; this.app.bump(); return; } const w = this.who(name); this.net?.send({ t: 'join', ...w, code }); }
  leave() { this.net?.leave(); }
  ended(why) {
    const a = this.app, was = !!this.st; this.net = null; this.status = 'off'; this.busy = false; this.st = null; this.ask = this.panel = this.tre = false; this.pranks.clear(); this.endAt = null; this.boats.clear(); this.says = {}; this.at = {}; a.G.remote = null; this.pend = null; if (why) this.err = WHY[why] || WHY.perdida;
    if (was) { a.G.stop(); a.world.endLeap(); a.world.aboard(false); if (a.store !== a.main) a.swap(a.main); this.zone(a.main.s.zone); a.world.hour = a.main.s.clock; a.world.setWeather('sol'); a.nextW = 70; a.studio.hide(); document.getElementById('studio').hidden = true; a.gear(); a.screen = why ? 'amigos' : 'menu'; } a.bump();
  }
  // Tras recuperar la conexión, el lance que esperaba en el servidor ya no existe.
  resumed() { const G = this.app.G; this.pend = null; if (this.playing && ['casting', 'waiting', 'bite'].includes(G.state)) G.start(); if (this.free) this.moved = true; }
  // Carga la zona; si llegan cambios mientras carga, se queda con el último.
  async zone(id) { this.want = id; const a = this.app; if (this.loading) return; this.loading = true; while (a.wipe) await new Promise(r => setTimeout(r, 80)); while (a.world.zone !== this.want) { const z = this.want; a.wipe = zoneById[z].name; a.progress = 0; this.boats.clear(); a.bump(); await new Promise(r => setTimeout(r, 50)); await a.world.load(z, p => { a.progress = p; a.bump(); }); a.wipe = null; } this.loading = false; a.bump(); this.apply(true); }

  // --- estado que llega del servidor
  state(s, pos) {
    const old = this.st; this.st = s; this.busy = false; this.endAt = s.rem == null ? null : Date.now() + s.rem * 1000; if (!this.me) return; const a = this.app, seen = new Set(); for (const p of pos || []) { this.at[p[0]] = { x: p[1], z: p[2], a: p[3] }; seen.add(p[0]); } for (const k in this.at) if (!seen.has(k)) delete this.at[k];
    if (old) for (const p of Object.values(s.players)) if (p.id !== this.id && p.on && !old.players[p.id]?.on) { a.audio.play('buy'); if (this.playing) a.store.toast(`${p.name} ha entrado`, 'good'); }
    if (old) for (const p of Object.values(old.players)) if (p.id !== this.id && p.on && !s.players[p.id]?.on) a.store.toast(`${p.name} ${s.players[p.id] ? 'ha perdido la conexión' : 'ha salido'}`);
    if (old && old.host !== s.host && this.isHost) a.store.toast('Ahora diriges tú la sala', 'good'); this.apply(); a.bump();
  }
  apply(force) {
    const s = this.st, a = this.app; if (!s || !this.me) return; const F = this.free, key = `${s.match}.${s.round}.${s.phase}.${F?.n || 0}`;
    if (F && a.world.zone === F.zone) { if (Math.abs(((F.hour - a.world.hour + 36) % 24) - 12) > .12) a.world.hour = F.hour; if (a.world.weather !== F.weather) a.world.setWeather(F.weather); }
    if (key === this.key && !force) return; const fresh = key !== this.key; this.key = key;
    if (s.phase === 'sala') { a.G.stop(); a.G.remote = null; a.world.endLeap(); a.world.aboard(false); this.boats.clear(); this.closeCatch(); this.panel = false; if (a.store !== a.main) a.swap(a.main); a.gear(); a.screen = 'sala'; return; }
    a.G.remote ||= { hot: [] };
    if (F) {
      if (fresh) { a.G.stop(); this.pend = null; this.closeCatch(); a.world.endLeap(); this.panel = false; } if (a.store !== a.main) { a.swap(a.main); a.gear(); } if (a.world.zone !== F.zone || this.loading) { this.zone(F.zone); return; }
      a.world.hour = F.hour; a.world.setWeather(F.weather); a.world.aboard(true); if (this.at[this.id]) this.warp(this.at[this.id]); a.gear(); a.screen = 'pesca'; a.syncEnv(); if (a.G.state === 'idle') { a.G.start(); a.audio.play('level'); } return;
    }
    a.world.aboard(false); if (a.store === a.main) { a.swap(new MatchStore(a.main)); a.store.onCatch = c => this.caught(c); a.studio.hide(); document.getElementById('studio').hidden = true; a.gear(); }
    const r = this.round, rk = `${s.match}.${s.round}`; if (rk !== this.roundKey) { this.roundKey = rk; this.waves = 0; this.pull = 0; this.tre = false; this.pranks.clear(); }
    if (['cuenta', 'ronda', 'gracia'].includes(s.phase)) { if (a.world.zone !== r.zone || this.loading) { this.zone(r.zone); if (s.phase !== 'cuenta') return; } if (a.store.s.zone !== r.zone || a.store.s.clock !== r.hour) { a.store.s.zone = r.zone; a.store.s.clock = a.world.hour = r.hour; } a.world.setWeather(r.weather); }
    if (s.phase === 'cuenta') { a.G.stop(); this.pend = null; a.world.endLeap(); this.closeCatch(); a.screen = 'cuenta'; }
    else if (s.phase === 'ronda') { if (fresh || a.screen !== 'pesca') { if (fresh) a.audio.play('level'); this.closeCatch(); a.screen = 'pesca'; if (a.G.state === 'idle') a.G.start(); } }
    else if (s.phase === 'gracia') { if (!['fight', 'landing', 'result'].includes(a.G.state)) a.G.stop(); if (fresh) a.audio.play('surge'); }
    else { a.G.stop(); a.world.endLeap(); this.closeCatch(); a.screen = 'podio'; if (fresh) { a.audio.play(s.phase === 'fin' ? 'caught' : 'buy', 4); if (s.phase === 'fin') this.reward(); } }
  }
  closeCatch() { this.app.studio.hide(); document.getElementById('studio').hidden = true; }
  // Premio para la partida personal: solo monedas, una vez por partida completa.
  reward() { const s = this.st, k = s.code + s.match; if (this.rewarded === k) return; this.rewarded = k; this.prize = 100 + this.me.pts * 40; this.app.main.give(this.prize, 0); this.app.main.commit(); }
  caught(c) { if (c.clean && this.st.cfg.olas && this.st.cfg.mode === 'comp') this.waves = Math.min(2, this.waves + 1); }
  wave() { if (!this.waves || this.st?.phase !== 'ronda' || Date.now() - (this.wavedAt || 0) < 4200) return; this.waves--; this.wavedAt = Date.now(); this.net.send({ t: 'ola' }); this.app.audio.play('leap'); this.app.bump(); }
  get canPrank() { const s = this.st; return s?.phase === 'ronda' && s.cfg.tretas && s.cfg.mode === 'comp'; }
  // Rivales de mejor a peor en la ronda; el primero es la víctima por defecto.
  get rivals() { return !this.round ? [] : roundRank(this.st).map(r => r.p).filter(p => p.id !== this.id && p.on); }
  get victim() { const R = this.rivals; return R.find(p => p.id === this.vic) || R[0]; }
  prank(k, to) { const T = TRICKS[k]; if (!T || !this.canPrank || this.car < T.cost || T.self && this.shield || !T.self && !to) { this.app.audio.play('deny'); return; } this.net.send({ t: 'tre', k, to }); this.tre = false; this.app.audio.play(T.self ? 'buy' : 'leap'); this.app.bump(); }
  pranked(m, name) {
    const a = this.app, T = TRICKS[m.k], who = m.back ? m.from : m.to; if (!T) return; this.say(who, `¡${T.name}!`);
    if (who === this.id) { this.pranks.hit(m.k); a.store.toast(m.back ? `¡${name(m.to)} tenía escudo! ${T.name} vuelve a ti` : `${name(m.from)} te lanza: ${T.name}`, 'bad'); }
    else if (m.back) a.store.toast(m.to === this.id ? `Tu escudo devuelve ${T.name} a ${name(m.from)}` : `El escudo de ${name(m.to)} devuelve ${T.name} a ${name(m.from)}`, m.to === this.id ? 'good' : '');
    else a.store.toast(m.from === this.id ? `${T.name} para ${name(m.to)}` : `${name(m.from)} lanza ${T.name} a ${name(m.to)}`, m.from === this.id ? 'good' : ''); a.bump();
  }
  react(i) { if (Date.now() - (this.reAt || 0) < 900) return; this.reAt = Date.now(); this.net.send({ t: 're', i }); }
  say(id, text) { this.says[id] = { text, until: Date.now() + 3200 }; }

  // --- avisos del juego hacia el servidor
  game(e, d) {
    if (!this.on || !this.app.G.remote) return; const G = this.app.G, n = this.net;
    if (e === 'cast') { this.pend = null; n.send({ t: 'cast', x: +G.target.x.toFixed(3), z: +G.target.z.toFixed(3) }); } else if (e === 'early') n.send({ t: 'early' }); else if (e === 'retrieve') n.send({ t: 'reel' }); else if (e === 'hook') n.send({ t: 'hook' }); else if (e === 'hit') n.send({ t: 'hit', p: d.perfect }); else if (e === 'miss') n.send({ t: 'miss' }); else if (e === 'snap') n.send({ t: 'lost', snap: true }); else if (e === 'escape' || e === 'boot') n.send({ t: 'lost' }); else if (e === 'state' && d === 'landing') n.send({ t: 'land' });
  }
  msg(m) {
    const a = this.app, G = a.G; if (m.t === 'st') { this.state(m.s, m.pos); return; } if (m.t === 'list') { this.rooms = m.rooms; a.bump(); return; } if (m.t === 'error') { this.busy = false; this.err = WHY[m.why] || WHY.servidor; a.bump(); return; }
    const P = this.st?.players; if (!P) return; const name = id => Object.hasOwn(P, id) ? P[id].name : 'Alguien';
    switch (m.t) {
      case 'pos': for (const p of m.p) this.at[p[0]] = { x: p[1], z: p[2], a: p[3] }; break;
      case 'sitio': this.warp(m.at); break;
      case 'hot': if (G.remote) { G.remote.hot = m.hot; if (G.state === 'aim') G.hot = m.hot; } else G.remote = { hot: m.hot }; break;
      case 'pica': this.pend = { f: m.f, at: Date.now() }; this.serve(); break;
      case 'tarde': if (['waiting', 'bite'].includes(G.state)) { G.reason = 'late'; a.store.addLoss(); G.go('lost'); } this.pend = null; break;
      case 'no': a.store.toast('El servidor no ha validado esa captura para la sala', 'bad'); break;
      case 'act': if (m.id !== this.id) this.boats.act(m.id, m.a, m); break;
      case 'got': { const sp = speciesById[m.sp]; if (!sp) break; const V = VARIANTS[m.v], big = sp.rarity >= 3 || !!V, nm = sp.name + (V ? ` · ${V.name}` : ''); if (m.id !== this.id) { this.boats.caught(m.id, { id: sp.id, cm: m.cm, v: V ? m.v : null }); this.say(m.id, nm); if (big || m.rec) a.store.toast(`${name(m.id)} ha pescado: ${nm}, ${fmt('gordo', m.kg)}${big ? ` (${RARITY[sp.rarity].name})` : ''}${m.rec && this.free ? '. Récord del grupo' : ''}`, 'info'); if (big) a.audio.play('leap'); } else if (m.rec && this.free?.total > 1) setTimeout(() => a.store.toast('Récord del grupo: llevas el pez más grande', 'good'), 2400); a.bump(); break; }
      case 're': if (PHRASES[m.i]) { this.say(m.id, PHRASES[m.i]); a.bump(); } break;
      case 'car': this.car = m.n; this.shield = m.sh; if (m.busy) a.store.toast('Acaba de sufrir otra. Espera unos segundos', 'bad'); a.bump(); break;
      case 'tre': this.pranked(m, name); break;
      case 'ola': if (m.to === this.id) { this.pull = 1; a.store.toast(`${name(m.from)} te manda una ola`, 'bad'); a.audio.play('surge'); } else a.store.toast(m.from === this.id ? `Tu ola va hacia ${name(m.to)}` : `${name(m.from)} manda una ola a ${name(m.to)}`); break;
    }
  }
  // La picada la decide el servidor; si la boya aún está en el aire, espera a que caiga.
  serve() { const G = this.app.G; if (!this.pend) return; if (Date.now() - this.pend.at > 6000) { this.pend = null; return; } if (G.state === 'waiting') { const f = this.pend.f; this.pend = null; G.bite(f); } }

  // --- barca propia
  warp(p) { this.pos = { ...p }; this.vel = [0, 0]; this.app.world.setRig(this.pos); }
  keys(r, f) { this.kc = [r, f]; } padMove(r, f) { this.pc = [r, f]; } press(r, f) { this.ctl = [r, f]; }
  row(dt) {
    const a = this.app, G = a.G, p = this.pos; if (!p || !a.world.own || a.wipe) return; const go = G.state === 'aim' && this.status === 'dentro' && a.screen === 'pesca', c = i => go ? Math.max(-1, Math.min(1, this.ctl[i] + this.kc[i] + this.pc[i])) : 0, e = 1 - Math.exp(-dt * 4); this.vel[0] += (c(0) * TURN - this.vel[0]) * e; this.vel[1] += (c(1) * (c(1) < 0 ? .6 : 1) * ROW - this.vel[1]) * e; if (!go) { this.vel = [0, 0]; this.sendPos(true); return; }
    // Una palada cada poco mientras se rema.
    if (go && Math.abs(c(0)) + Math.abs(c(1)) > .2) { if ((this.oar = (this.oar || 0) - dt) <= 0) { this.oar = 1.15; this.side = -(this.side || 1); a.audio.play('remo', this.side); } } else this.oar = Math.min(this.oar || 0, .1);
    if (Math.abs(this.vel[0]) + Math.abs(this.vel[1]) > .02) { const A = Math.max(-YAW, Math.min(YAW, p.a + this.vel[0] * dt)), q = toWorld({ x: p.x, z: p.z, a: A }, 0, -this.vel[1] * dt), others = Object.entries(this.at).filter(([k]) => k !== this.id && this.st.players[k]?.on).map(([, o]) => o), ok = (x, z, a = A) => canMove(this.free.zone, p, x, z, a, others); if (ok(q.x, q.z)) { p.x = q.x; p.z = q.z; } else if (ok(q.x, p.z)) p.x = q.x; else if (ok(p.x, q.z)) p.z = q.z; else this.vel[1] = 0; if (ok(p.x, p.z)) p.a = A; else this.vel[0] = 0; this.moved = true; a.world.setRig(p); if ((this.wk = (this.wk || 0) - dt) < 0 && Math.abs(this.vel[1]) > .5) { this.wk = .55; a.world.water.ring(p.x, p.z, a.world.t, .8); } } this.sendPos();
  }
  sendPos(now) { const n = Date.now(); if (!this.moved || !now && n - (this.mvAt || 0) < 110) return; this.moved = false; this.mvAt = n; const p = this.pos; this.net.send({ t: 'mv', x: +p.x.toFixed(3), z: +p.z.toFixed(3), a: +p.a.toFixed(3) }); }

  frame(t, dt) {
    if (!this.playing) return; const a = this.app, G = a.G, F = this.free; this.serve(); if (F) { a.world.hour = (a.world.hour + dt * 24 / 840) % 24; }
    // La ola provoca un tirón extra en la lucha en curso o en la siguiente.
    if (this.pull && G.state === 'fight' && G.t > .7 && !(G.fight.surge > 0)) { this.pull = 0; G.fight.surge = 1.9; a.event('surge'); }
    if (this.canPrank) this.pranks.frame();
    if (this.st.phase === 'ronda' && G.state === 'result' && G.t > 2.6) a.keep(false); if (!a.wipe) { const at = F ? id => this.at[id] : null; this.boats.set(a.world, Object.values(this.st.players).filter(p => p.id !== this.id && p.on).sort((x, y) => x.ord - y.ord), this.AV, at); this.boats.update(t, dt, at); }
  }
  beat() { if (this.status === 'conectado' && this.app.screen === 'amigos' && Date.now() - (this.lsAt || 0) > 3000) { this.lsAt = Date.now(); this.refresh(); } if (!this.on || !this.st) return; const n = Date.now(); for (const k in this.says) if (this.says[k].until < n) delete this.says[k]; if (['cuenta', 'ronda', 'tabla'].includes(this.st.phase)) { const l = Math.ceil(this.left()); if (l !== this.lastL) { this.lastL = l; if (l > 0 && l <= (this.st.phase === 'cuenta' ? 3 : this.st.phase === 'ronda' ? 10 : 0)) this.app.audio.play('nibble'); } } this.app.bump(); }
  invited(ok) { const t = `Ven a pescar conmigo en ${NAME}. Entra aquí: ${this.link()} (código ${this.code})`; if (ok && navigator.share) navigator.share({ title: NAME + '.', text: t }).catch(() => {}); else this.app.copy(ok ? t : this.code, ok ? 'Invitación copiada' : 'Código copiado'); }
}
export { totalRank, isTeam, fmt };
