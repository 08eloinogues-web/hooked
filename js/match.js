// Reglas de la partida con amigos. Sin red ni gráficos: el anfitrión ejecuta Room y los demás reciben su estado.
import { SPECIES, ZONES, speciesById } from './data.js';

export const MAX_PLAYERS = 12, SIZES = [2, 4, 6, 8, 12], FREE_MAX = 8;
export const PHRASES = ['¡Buen pez!', '¡Qué captura!', '¡Es legendario!', '¡Voy a por ti!', '¡Revancha!', '¡Por los pelos!'];
export const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^(HONDO|HOOKED)/, '').slice(0, 4);
const RP = [10, 20, 40, 80, 160, 300];
export const fishPoints = c => { const p = speciesById[c.id], k = (c.cm - p.cm[0]) / (p.cm[1] - p.cm[0]); return Math.round(RP[p.rarity] * (0.75 + 0.5 * Math.max(0, Math.min(1, k)))); };

// Lo que cada jugador acumula en una ronda.
export const newTally = () => ({ n: 0, pts: 0, best: 0, perf: 0, limp: 0, sp: [], obj: 0, kg: 0, cm: 0, top: 0, last: null });
export function addCatch(t, c, target) { t.n++; t.pts += fishPoints(c); t.best = Math.max(t.best, c.kg); t.cm = Math.max(t.cm, c.cm || 0); t.kg = +(t.kg + c.kg).toFixed(2); t.top = Math.max(t.top, speciesById[c.id].rarity); if (c.clean) t.limp++; if (!t.sp.includes(c.id)) t.sp.push(c.id); t.obj += c.id === target ? 100 : 10; t.last = { id: c.id, kg: c.kg, k: t.n, ...(c.v ? { v: c.v } : {}) }; return t; }

// team: el grupo suma junto hasta una meta. rate: meta por jugador y minuto.
export const CHALLENGES = {
  puntos: { name: 'Todo suma', text: 'Gana quien más puntos pesque. Los peces raros valen mucho más.', unit: 'pts', val: t => t.pts },
  gordo: { name: 'Pez gordo', text: 'Solo cuenta tu pez más pesado.', unit: 'kg', val: t => t.best },
  cubo: { name: 'Cubo lleno', text: 'Gana quien más peces capture.', unit: 'peces', val: t => t.n },
  largo: { name: 'El más grande', text: 'Solo cuenta tu pez más largo, de la cabeza a la cola.', unit: 'cm', val: t => t.cm },
  saco: { name: 'Peso total', text: 'Suma los kilos de todos tus peces.', unit: 'kg', val: t => t.kg },
  mezcla: { name: 'Coleccionista', text: 'Gana quien más especies distintas capture. Cambia de señuelo.', unit: 'especies', val: t => t.sp.length },
  pulso: { name: 'Pulso perfecto', text: 'Cuenta cada acierto en el centro de la zona verde.', unit: 'perfectos', val: t => t.perf },
  seda: { name: 'Manos de seda', text: 'Solo cuentan los peces capturados sin un solo fallo.', unit: 'limpios', val: t => t.limp },
  busca: { name: 'Se busca', text: 'El pez buscado vale 100. Los demás, 10.', unit: 'pts', val: t => t.obj },
  eq_cubo: { team: 1, rate: 2, name: 'Todos a una', text: 'Llenad el cubo entre todos.', unit: 'peces', val: t => t.n },
  eq_puntos: { team: 1, rate: 38, name: 'Botín común', text: 'Todas las capturas suman al mismo botín.', unit: 'pts', val: t => t.pts },
  eq_pulso: { team: 1, rate: 3, name: 'Pulso de equipo', text: 'Sumad aciertos perfectos entre todos.', unit: 'perfectos', val: t => t.perf },
};
export const isTeam = id => !!CHALLENGES[id].team;
export const fmt = (id, v) => CHALLENGES[id].unit === 'kg' ? `${v.toLocaleString('es-ES', { maximumFractionDigits: v < 10 ? 2 : v < 1000 ? 1 : 0 })} kg` : Math.round(v).toLocaleString('es-ES') + (CHALLENGES[id].unit === 'cm' ? ' cm' : '');
// Lo que se puede elegir al montar una competición: retos variados o siempre el mismo.
export const GOALS = [['variado', 'Variado'], ['cubo', 'Más peces'], ['largo', 'Más grande'], ['gordo', 'Más pesado'], ['saco', 'Peso total'], ['puntos', 'Más puntos']];
export const PRIZE = [5, 3, 2, 1], TEAM_PRIZE = 3;

const num = (x, max) => { x = +x; return Number.isFinite(x) ? Math.max(0, Math.min(max, x)) : 0; };
export const cleanName = s => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e<>]/g, '').trim().slice(0, 16) || 'Pescador';
// Lo que llega de otro navegador no es de fiar: se limita a la forma y a los rangos esperados.
export function cleanTally(t) {
  const o = newTally(); if (!t || typeof t !== 'object') return o; o.n = Math.floor(num(t.n, 200)); o.pts = Math.round(num(t.pts, 60000)); o.best = num(t.best, 12000); o.perf = Math.floor(num(t.perf, 1400)); o.limp = Math.floor(num(t.limp, 200)); o.obj = Math.round(num(t.obj, 20000)); o.kg = num(t.kg, 1e6); o.cm = num(t.cm, 5000); o.top = Math.floor(num(t.top, 5));
  o.sp = Array.isArray(t.sp) ? [...new Set(t.sp.filter(x => typeof x === 'string' && Object.hasOwn(speciesById, x)))] : []; if (t.last && Object.hasOwn(speciesById, t.last.id)) o.last = { id: t.last.id, kg: num(t.last.kg, 12000), k: Math.floor(num(t.last.k, 200)) }; return o;
}
export const cleanRoom = (s, name) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e<>]/g, '').trim().slice(0, 24) || `Sala de ${name}`;
// Trastadas de la competición: cada captura da una carga (hasta TRICK_MAX) y se elige a quién lanzarla.
export const TRICK_MAX = 3, TRICK_REST = 5000, TRICKS = {
  tinta: { name: 'Tinta de pulpo', text: 'Le mancha la pantalla', cost: 1, timed: true }, gaviota: { name: 'Gaviota ladrona', text: 'Le roba el cebo', cost: 1 },
  cangrejo: { name: 'Cangrejo', text: 'Le encoge la zona verde', cost: 1 }, cafe: { name: 'Café para el pez', text: 'Su pez va más rápido', cost: 1 },
  marejada: { name: 'Marejada', text: 'Le mueve la zona verde', cost: 1, timed: true }, bota: { name: 'Bota vieja', text: 'Pescará una bota', cost: 2 },
  escudo: { name: 'Escudo', text: 'Devuelve la próxima que te lancen', cost: 1, self: true },
};
export const defaultCfg = () => ({ mode: 'libre', rounds: 3, mins: 3, zone: 'sorpresa', olas: true, tretas: true, goal: 'variado' });
export function cleanCfg(c, b = defaultCfg()) { const pick = (k, l) => l.includes(c?.[k]) ? c[k] : b[k]; return { mode: pick('mode', ['libre', 'comp', 'equipo']), rounds: pick('rounds', [1, 3, 5]), mins: pick('mins', [2, 3, 5]), zone: pick('zone', ['sorpresa', ...ZONES.map(z => z.id)]), olas: typeof c?.olas === 'boolean' ? c.olas : b.olas, tretas: typeof c?.tretas === 'boolean' ? c.tretas : b.tretas, goal: pick('goal', GOALS.map(g => g[0])) }; }

export function makePlan(cfg, rnd = Math.random) {
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ids = Object.keys(CHALLENGES), solo = shuffle(ids.filter(i => !isTeam(i))), team = shuffle(ids.filter(isTeam)), zones = shuffle(ZONES.map(z => z.id)), out = [];
  for (let i = 0; i < cfg.rounds; i++) {
    const zone = cfg.zone === 'sorpresa' ? zones[i % zones.length] : cfg.zone, ch = cfg.mode === 'equipo' ? team[i % team.length] : cfg.goal && cfg.goal !== 'variado' ? cfg.goal : solo[i % solo.length], r = { ch, zone, hour: [7, 12, 18.4, 22][Math.floor(rnd() * 4)], weather: ['sol', 'sol', 'lluvia', 'niebla'][Math.floor(rnd() * 4)] };
    if (ch === 'busca') { const l = SPECIES.filter(p => !p.event && p.zones.includes(zone) && p.rarity <= 1 && !p.needs?.line); r.target = l[Math.floor(rnd() * l.length)].id; }
    out.push(r);
  }
  return out;
}

// Orden de una ronda o de la general; los empates comparten puesto.
export function rank(list, val) { const s = [...list].sort((a, b) => val(b) - val(a) || a.ord - b.ord); let pos = 0; return s.map((p, i) => { if (!i || val(p) < val(s[i - 1])) pos = i; return { p, v: val(p), pos }; }); }
export const roundRank = st => rank(Object.values(st.players), p => CHALLENGES[st.plan[st.round].ch].val(p.cur));
export const totalRank = st => rank(Object.values(st.players), p => p.pts);
export const teamSum = st => Object.values(st.players).reduce((a, p) => a + CHALLENGES[st.plan[st.round].ch].val(p.cur), 0);

export const T = { cuenta: 10, gracia: 3.6, tabla: 12 };
export class Room {
  constructor(code, host, now, snap) {
    if (snap) { this.s = structuredClone(snap); const s = this.s; s.host = host; this.end = s.rem == null ? null : now + s.rem * 1000; delete s.rem; for (const p of Object.values(s.players)) p.on = p.id === host; }
    else { this.s = { code, host, name: '', pub: false, max: 8, free: null, phase: 'sala', round: 0, plan: [], cfg: defaultCfg(), players: {}, ord: 0, wins: 0, goal: 0, match: 0, lastGain: null }; this.end = null; }
  }
  snap(now) { return { ...this.s, rem: this.end == null ? null : Math.max(0, (this.end - now) / 1000) }; }
  online() { return Object.values(this.s.players).filter(p => p.on); }
  join(id, name, av, look = '') {
    const P = this.s.players, old = Object.hasOwn(P, id) ? P[id] : null; if (!old && Object.keys(P).length >= this.s.max) return false;
    if (old) Object.assign(old, { on: true, name: cleanName(name), av, look }); else P[id] = { id, name: cleanName(name), av, look, ord: this.s.ord++, on: true, pts: 0, cur: newTally() }; return true;
  }
  leave(id, forever) { const P = this.s.players; if (!Object.hasOwn(P, id)) return; if (forever && ['sala', 'libre'].includes(this.s.phase)) delete P[id]; else P[id].on = false; }
  setCfg(c) { const s = this.s; if (s.phase !== 'sala') return; s.cfg = cleanCfg(c, s.cfg); if (SIZES.includes(c?.max)) s.max = c.max; s.max = Math.max(s.max, SIZES.find(n => n >= Object.keys(s.players).length)); if (s.cfg.mode === 'libre' && s.max > FREE_MAX) { if (Object.keys(s.players).length > FREE_MAX) s.cfg.mode = 'comp'; else s.max = FREE_MAX; } }
  // Expulsar: solo el anfitrión, y la persona no puede volver a entrar en esta sala.
  kick(by, id) { const s = this.s; if (by !== s.host || id === by || !Object.hasOwn(s.players, id)) return false; delete s.players[id]; return true; }
  // Escenario de la pesca libre.
  scene(zone, rnd = Math.random) { const s = this.s; if (s.phase !== 'libre') return false; s.free.zone = zone; s.free.weather = 'sol'; s.free.n++; return true; }
  // Captura ya validada por el servidor.
  caught(id, c) {
    const s = this.s, p = s.players[id]; if (!p || !['ronda', 'gracia', 'libre'].includes(s.phase)) return null; const F = s.phase === 'libre' && s.free; addCatch(p.cur, c, F ? null : s.plan[s.round].target); if (!F) return { rec: false };
    const e = { k: ++F.k, p: id, name: p.name, id: c.id, ...(c.v ? { v: c.v } : {}), kg: c.kg, cm: c.cm }, rec = !F.best || c.kg > F.best.kg; F.list = [e, ...F.list].slice(0, 40); F.total++; F.kg = +(F.kg + c.kg).toFixed(2); if (!F.sp.includes(c.id)) F.sp.push(c.id); if (rec) F.best = e; return { rec };
  }
  start(now, rnd = Math.random) {
    const s = this.s; if (!['sala', 'fin'].includes(s.phase) || this.online().length < (s.cfg.mode === 'libre' ? 1 : 2)) return false;
    for (const p of Object.values(s.players)) if (!p.on) delete s.players[p.id]; else p.pts = 0;
    if (s.cfg.mode === 'libre') { for (const p of Object.values(s.players)) p.cur = newTally(); s.match++; s.round = 0; s.plan = []; s.phase = 'libre'; this.end = null; s.free = { zone: s.cfg.zone === 'sorpresa' ? ZONES[Math.floor(rnd() * ZONES.length)].id : s.cfg.zone, hour: 17.6, weather: 'sol', n: 1, k: 0, list: [], best: null, total: 0, kg: 0, sp: [] }; return true; }
    s.plan = makePlan(s.cfg, rnd); s.wins = 0; s.match++; s.round = -1; this.next(now); return true;
  }
  next(now) { const s = this.s; s.round++; for (const p of Object.values(s.players)) p.cur = newTally(); s.lastGain = null; s.goal = 0; s.phase = 'cuenta'; this.end = now + T.cuenta * 1000; }
  lobby() { const s = this.s; s.phase = 'sala'; s.free = null; this.end = null; for (const p of Object.values(s.players)) if (!p.on) delete s.players[p.id]; }
  // A quién golpea el oleaje: al mejor de la ronda que no sea quien lo envía.
  wave(from) { const s = this.s; if (s.phase !== 'ronda' || !s.cfg.olas || s.cfg.mode !== 'comp' || !s.players[from]) return null; return roundRank(s).find(r => r.p.id !== from && r.p.on)?.p.id ?? null; }
  tick(now) {
    if (this.end == null || now < this.end) return false; const s = this.s, r = s.plan[s.round], C = CHALLENGES[r.ch];
    if (s.phase === 'cuenta') { s.phase = 'ronda'; if (C.team) s.goal = Math.max(2, Math.ceil(C.rate * s.cfg.mins * this.online().length)); this.end = now + s.cfg.mins * 60000; }
    else if (s.phase === 'ronda') { s.phase = 'gracia'; this.end = now + T.gracia * 1000; }
    else if (s.phase === 'gracia') { this.award(); s.phase = 'tabla'; this.end = now + T.tabla * 1000; }
    else if (s.phase === 'tabla') { if (s.round + 1 < s.plan.length) this.next(now); else { s.phase = 'fin'; this.end = null; } }
    return true;
  }
  award() {
    const s = this.s, g = {}; if (isTeam(s.plan[s.round].ch)) { const ok = teamSum(s) >= s.goal; if (ok) s.wins++; for (const p of Object.values(s.players)) g[p.id] = ok ? TEAM_PRIZE : 0; }
    else for (const { p, v, pos } of roundRank(s)) g[p.id] = v > 0 ? PRIZE[Math.min(pos, 3)] : 0;
    for (const id in g) s.players[id].pts += g[id]; s.lastGain = g;
  }
}
