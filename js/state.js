// Estado persistente: progreso, economía, misiones y guardado local.
import { VARIANTS, splitFish, fishKey } from './variants.js';
import { settle } from './legado.js';
import { blank, cleanPrizes, multOf, FULL, HEAT, FEVER, CHEST_GAP, rollChest, fillChest, takeAll, boxDay, fillBox, BAITS } from './premios.js';
import { partOf, owns, cleanOwn, cleanStyle, legalStyle, cleanHouse } from './style.js';
import { repairCost, WEAR_LOSS, RARITY, SPECIES, ZONES, GEAR, gearById, speciesById, itemStats, statsOf, upgradeCost, xpNeed, DAILY, ACHIEVEMENTS, MAX_LV, currentEvent } from './data.js';

const KEY = 'hooked.save.v1';
const fresh = () => ({
  v: 1, name: 'Pescador', avatar: 0, level: 1, xp: 0, coins: 120, gems: 5, zone: 'lago', zones: ['lago'],
  gear: { ribera: 1, roble: 1, nailon: 1, lombriz: 1, acero: 1 }, equip: { rod: 'ribera', reel: 'roble', line: 'nailon', hook: 'acero', lure: 'lombriz', acc: null },
  fish: {}, vars: {}, style: {}, own: [], casa: { tro: Array(6).fill(null), fot: Array(3).fill(null), aq: [] }, vuelta: 0, wear: {}, daily: null, claimed: [], event: { key: '', n: 0, claimed: false }, tutorial: false, ...blank(), clock: 18.35, since: Date.now(), epoch: 0, at: 0,
  stats: { casts: 0, caught: 0, lost: 0, perfect: 0, hits: 0, misses: 0, streak: 0, bestStreak: 0, maxKg: 0, totalKg: 0, earned: 0, epic: 0, legend: 0, myth: 0, upgrades: 0, seconds: 0, byZone: {}, byRarity: [0, 0, 0, 0, 0, 0] },
  settings: { look: 1, music: 0.6, sfx: 0.8, quality: 'auto', shake: true, vibrate: true, cycle: true },
});
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const isObj = o => o && typeof o === 'object' && !Array.isArray(o);

// Combina una partida guardada con los valores por defecto y descarta lo que no tenga el tipo correcto.
export function sanitize(raw) {
  const merge = (b, r) => { for (const k in b) if (r[k] !== undefined && r[k] !== null) { if (isObj(b[k])) { if (isObj(r[k])) merge(b[k], r[k]); } else if (b[k] === null || typeof b[k] === typeof r[k] && Array.isArray(b[k]) === Array.isArray(r[k])) b[k] = r[k]; } return b; };
  const base = fresh(); if (!isObj(raw)) return base;
  const s = merge(base, raw);
  s.fish = {}; for (const k in raw.fish || {}) { const f = raw.fish[k]; if (speciesById[k] && f && f.n > 0) s.fish[k] = { n: +f.n, kg: +f.kg || 0, cm: +f.cm || 0, zone: String(f.zone || 'lago'), first: +f.first || Date.now(), seen: !!f.seen }; }
  s.vars = {}; for (const k in isObj(raw.vars) ? raw.vars : {}) { const f = raw.vars[k], [b, v] = splitFish(k); if (v && k === fishKey(b, v) && s.fish[b] && f && f.n > 0) s.vars[k] = { n: +f.n, kg: +f.kg || 0, cm: +f.cm || 0 }; }
  s.own = cleanOwn(raw.own); s.style = legalStyle({ own: s.own, style: raw.style }); s.casa = cleanHouse(raw.casa, s);
  const g = { ...fresh().gear }; for (const k in raw.gear || {}) if (gearById[k]) g[k] = Math.max(1, Math.min(MAX_LV, raw.gear[k] | 0)); s.gear = g;
  for (const slot in s.equip) { const e = gearById[s.equip[slot]]; if (!e || e.slot !== slot || !g[e.id]) s.equip[slot] = fresh().equip[slot]; }
  s.wear = {}; for (const k in isObj(raw.wear) ? raw.wear : {}) if (g[k] && gearById[k]?.slot === 'line') s.wear[k] = Math.max(0, Math.min(1, +raw.wear[k] || 0));
  if (raw.stats && isObj(raw.stats.byZone)) s.stats.byZone = { ...raw.stats.byZone };
  s.zones = ZONES.map(z => z.id).filter(z => z === 'lago' || s.zones.includes(z)); if (!s.zones.includes(s.zone)) s.zone = 'lago';
  for (const k of ['level', 'xp', 'coins', 'gems', 'clock']) if (!Number.isFinite(s[k]) || s[k] < 0) s[k] = fresh()[k];
  { const back = settle(raw.libre); s.coins += back; s.vuelta = Math.max(0, Math.round(+s.vuelta || 0)) + back; } // lo que se tenía en el mundo libre
  s.cebos = isObj(raw.cebos) ? { ...raw.cebos } : {}; cleanPrizes(s);
  s.level = Math.max(1, Math.floor(s.level)); s.name = String(s.name).slice(0, 16) || 'Pescador';
  if (!isObj(s.daily) || !Array.isArray(s.daily.list)) s.daily = null;
  return s;
}

export class Store {
  constructor(storage) {
    this.storage = storage; this.subs = new Set(); this.rev = 0; this.toasts = []; this.persistent = true;
    let raw = null; try { raw = JSON.parse(storage.getItem(KEY)); } catch { /* sin partida */ }
    this.s = sanitize(raw); this.refreshDaily(); this.save();
  }
  subscribe = f => { this.subs.add(f); return () => this.subs.delete(f); };
  snapshot = () => this.rev;
  save() { try { this.storage.setItem(KEY, JSON.stringify(this.s)); this.persistent = true; } catch { this.persistent = false; } }
  commit() { this.rev++; this.s.at = Date.now(); this.save(); this.subs.forEach(f => f()); }
  toast(text, kind = 'info') { const t = { id: Math.random(), text, kind }; this.toasts = [...this.toasts.slice(-2), t]; this.rev++; this.subs.forEach(f => f()); setTimeout(() => { this.toasts = this.toasts.filter(x => x !== t); this.rev++; this.subs.forEach(f => f()); }, 3200); }

  refreshDaily() {
    const d = today(), ev = currentEvent();
    if (this.s.event.key !== ev.key) this.s.event = { key: ev.key, n: 0, claimed: false };
    if (this.s.daily?.day === d) return false;
    let h = 7; for (const c of d) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const rnd = () => (h = (h * 1664525 + 1013904223) >>> 0) / 2 ** 32;
    const pool = DAILY.map((_, i) => i), tier = this.s.level >= 12 ? 2 : this.s.level >= 5 ? 1 : 0, list = [];
    for (let k = 0; k < 4; k++) { const i = k === 0 ? 0 : pool[Math.floor(rnd() * pool.length)]; pool.splice(pool.indexOf(i), 1); list.push({ i, n: DAILY[i].n[tier], v: 0, done: false, coins: [90, 260, 700][tier] + k * [30, 80, 200][tier], gems: k === 3 ? 3 : 1 }); }
    this.s.daily = { day: d, list, species: [], bonus: false }; return true;
  }
  track(type, n) { for (const m of this.s.daily.list) if (DAILY[m.i].type === type && !m.done) { const was = m.v; m.v = Math.min(m.n, +(m.v + n).toFixed(2)); if (was < m.n && m.v >= m.n) this.toast('Misión lista: ' + DAILY[m.i].text(m.n), 'good'); } }
  claimable() { return this.s.daily.list.filter(m => m.v >= m.n && !m.done).length + ACHIEVEMENTS.filter(a => !this.s.claimed.includes(a.id) && a.get(this.s) >= a.n).length + (this.s.daily.list.every(m => m.done) && !this.s.daily.bonus ? 1 : 0); }
  claimDaily(k) { const m = this.s.daily.list[k]; if (!m || m.done || m.v < m.n) return false; m.done = true; this.give(m.coins, m.gems); this.commit(); return true; }
  claimBonus() { const d = this.s.daily; if (d.bonus || !d.list.every(m => m.done)) return false; d.bonus = true; this.give(400 + this.s.level * 60, 5); this.commit(); return true; }
  claimAch(id) { const a = ACHIEVEMENTS.find(x => x.id === id); if (!a || this.s.claimed.includes(id) || a.get(this.s) < a.n) return false; this.s.claimed.push(id); this.give(a.coins, a.gems); this.commit(); return true; }
  claimEvent() { const e = currentEvent(), v = this.s.event; if (v.claimed || v.key !== e.key || v.n < e.goal) return false; v.claimed = true; this.give(e.reward.coins, e.reward.gems); this.commit(); return true; }
  give(c, g) { this.s.coins += c; this.s.gems += g; }

  stats() { const s = this.s, t = statsOf(s.equip, s.gear, s.lent); t.kg *= 1 - WEAR_LOSS * (s.wear[s.equip.line] || 0); return t; }
  // El sedal se gasta según lo que ha sufrido; repararlo cuesta poco y lo deja como nuevo.
  addWear(u) { const id = this.s.equip.line, was = this.s.wear[id] || 0, w = this.s.wear[id] = Math.min(1, +(was + u * (1 - Math.min(80, this.stats().care) / 100) / itemStats(gearById[id], this.s.gear[id]).dura).toFixed(4)); if (was < 0.7 && w >= 0.7) this.toast('Tu sedal está muy gastado. Repáralo en Equipo', 'bad'); }
  repair(id) { const w = this.s.wear[id] || 0, c = repairCost(gearById[id], w); if (!w || this.s.coins < c) return false; this.s.coins -= c; delete this.s.wear[id]; this.commit(); return true; }
  buy(id) { const g = gearById[id], s = this.s; if (!g || g.how || s.gear[id] || s.coins < g.price || s.gems < g.gems) return false; s.coins -= g.price; s.gems -= g.gems; s.gear[id] = 1; s.equip[g.slot] = id; this.commit(); return true; }
  equipItem(id) { const g = gearById[id]; if (!g || !this.s.gear[id]) return false; this.s.equip[g.slot] = g.slot === 'acc' && this.s.equip.acc === id ? null : id; this.commit(); return true; }
  upgrade(id) { const g = gearById[id], s = this.s, lv = s.gear[id]; if (!lv || lv >= MAX_LV) return false; const c = upgradeCost(g, lv); if (s.coins < c) return false; s.coins -= c; s.gear[id]++; s.stats.upgrades++; this.commit(); return true; }
  // Personalización: comprar, ponerse o elegir color.
  dress(k, i) { const s = this.s, p = partOf[k]; if (p?.opts && !owns(s, k, i)) return false; const st = cleanStyle({ ...s.style, [k]: i }); if (i && st[k] !== i) return false; s.style = st; if (k === 'se') s.avatar = s.avatar % 5 + (i ? 5 : 0); s.casa = cleanHouse(s.casa, s); this.commit(); return true; }
  // Retrato: los cinco últimos son de mujer y llevan consigo el cuerpo.
  face(i) { const s = this.s; s.avatar = i; if (i > 4) s.style.se = 1; else delete s.style.se; this.commit(); }
  buyPart(k, i) { const s = this.s, o = partOf[k]?.opts?.[i]; if (!o || o.how || owns(s, k, i) || s.coins < o.coins || s.gems < o.gems) return false; s.coins -= o.coins; s.gems -= o.gems; s.own.push(`${k}.${i}`); return this.dress(k, i); }
  house(list, i, id) { const c = structuredClone(this.s.casa); if (list === 'aq') c.aq = c.aq.includes(id) ? c.aq.filter(x => x !== id) : [...c.aq, id]; else { if (id) c[list] = c[list].map(x => x === id ? null : x); c[list][i] = id; } this.s.casa = cleanHouse(c, this.s); this.commit(); }
  unlockZone(id) { const z = ZONES.find(x => x.id === id), s = this.s; if (!z || s.zones.includes(id) || s.level < z.level || s.coins < z.cost) return false; s.coins -= z.cost; s.zones.push(id); this.commit(); return true; }

  // Registra una captura terminada y devuelve las recompensas aplicadas.
  // solo: pesca en solitario; solo ahí cuentan racha, cofres, fiebre y suerte.
  addCatch(c, solo) {
    const s = this.s, sp = speciesById[c.id], r = RARITY[sp.rarity], st = this.stats(), ev = currentEvent(), prev = s.fish[c.id];
    const size = (c.cm - sp.cm[0]) / (sp.cm[1] - sp.cm[0]), V = VARIANTS[c.v] || null;
    const twin = Math.random() * 100 < st.twin ? 2 : 1, gem = Math.random() * 100 < st.gem ? 1 + Math.floor(sp.rarity / 2) : 0, vk = V && fishKey(c.id, c.v), vNew = !!V && !s.vars[vk];
    const coins = twin * Math.round(r.coins * (0.75 + size * 0.7) * (1 + st.coins / 100) * (V?.coins || 1) * ev.coins * (c.clean ? 1.2 : 1));
    const xp = twin * Math.round(r.xp * (1 + st.xp / 100) * (V?.xp || 1) * ev.xp * (prev ? 1 : 2));
    const record = !!prev && c.kg > prev.kg;
    s.fish[c.id] = { n: (prev?.n || 0) + 1, kg: Math.max(prev?.kg || 0, c.kg), cm: Math.max(prev?.cm || 0, c.cm), zone: prev?.zone || c.zone, first: prev?.first || Date.now(), seen: prev ? prev.seen : false };
    if (V) { const o = s.vars[vk]; s.vars[vk] = { n: (o?.n || 0) + 1, kg: Math.max(o?.kg || 0, c.kg), cm: Math.max(o?.cm || 0, c.cm) }; }
    const t = s.stats; t.caught++; t.streak++; t.bestStreak = Math.max(t.bestStreak, t.streak); t.maxKg = Math.max(t.maxKg, c.kg); t.totalKg = +(t.totalKg + c.kg).toFixed(2); t.earned += coins; t.byRarity[sp.rarity]++; t.byZone[c.zone] = (t.byZone[c.zone] || 0) + 1;
    if (sp.rarity >= 3) t.epic++; if (sp.rarity >= 4) t.legend++; if (sp.rarity >= 5) t.myth++;
    s.coins += coins; s.gems += gem + (V?.gems || 0); s.xp += xp; s.tutorial = true;
    this.refreshDaily(); if (s.event.key === ev.key && s.event.n < ev.goal) s.event.n++;
    this.track('catch', 1); this.track('kg', c.kg); this.track('coins', coins); if (c.clean) this.track('clean', 1); if (c.hot) this.track('hot', 1); if (sp.rarity >= 1) this.track('rare1', 1); if (sp.rarity >= 2) this.track('rare2', 1);
    if (!s.daily.species.includes(c.id)) { s.daily.species.push(c.id); this.track('species', 1); }
    const racha = solo ? this.streak(coins, xp, c) : null; let ups = 0, bonus = { coins: 0, gems: 0 };
    if (racha?.full) this.bank(false);
    while (s.xp >= xpNeed(s.level)) { s.xp -= xpNeed(s.level); s.level++; ups++; const b = { coins: 60 + s.level * 30, gems: 2 + (s.level % 5 === 0 ? 5 : 0) }; bonus.coins += b.coins; bonus.gems += b.gems; this.give(b.coins, b.gems); }
    this.commit(); return { coins, xp, twin: twin > 1, gem: gem + (V?.gems || 0), v: V ? c.v : null, vNew, isNew: !prev, record, ups, bonus, level: s.level, racha };
  }
  // Devuelve lo que se ha perdido del bote, para poder contarlo.
  addLoss(solo) { const s = this.s, r = s.racha; let gone = null; s.stats.lost++; s.stats.streak = 0; if (solo) { if (r.n > 1) gone = { n: r.n, c: r.c }; s.racha = { ...r, n: 0, c: 0, x: 0 }; } this.commit(); return gone; }
  addHit(perfect, solo) { this.s.stats.hits++; if (perfect) { this.s.stats.perfect++; this.track('perfect', 1); if (solo) this.heat(HEAT.perfect); } }

  // --- Racha, fiebre, cofres, cebos y caja del muelle (reglas en premios.js)
  streak(coins, xp, c) {
    const s = this.s, r = s.racha, k = multOf(++r.n) - 1, add = Math.round(coins * k); r.c += add; r.x += Math.round(xp * k); r.best = Math.max(r.best, r.n); s.cofre.n++; this.heat(HEAT.caught + (c.clean ? HEAT.clean : 0));
    return { n: r.n, m: k + 1, add, c: r.c, x: r.x, full: r.n >= FULL };
  }
  // Cobrar el bote: suma todo y la racha vuelve a empezar. Así plantarse o seguir siempre es una decisión.
  bank(save = true) { const s = this.s, r = s.racha, got = { n: r.n, c: r.c, x: r.x }; if (!r.c && !r.x) return null; s.coins += r.c; s.stats.earned += r.c; s.xp += r.x; s.racha = { n: 0, c: 0, x: 0, best: r.best, top: Math.max(r.top, r.c) }; if (save) { got.ups = this.levelUp(); this.commit(); } return got; }
  levelUp() { const s = this.s; let n = 0; while (s.xp >= xpNeed(s.level)) { s.xp -= xpNeed(s.level); s.level++; n++; this.give(60 + s.level * 30, 2 + (s.level % 5 === 0 ? 5 : 0)); } return n; }
  heat(v) { const f = this.s.fiebre; if (!(f.t > 0)) f.v = Math.min(1, f.v + v); }
  startFever() { const f = this.s.fiebre; if (f.t > 0 || f.v < 1) return false; f.v = 0; f.t = FEVER; return true; }
  get chestReady() { return this.s.cofre.n >= this.s.cofre.due; }
  // El contenido se decide al salir el cofre y se guarda al abrirlo.
  openChest(kind) { const s = this.s, c = s.cofre; if (!this.chestReady) return null; const r = fillChest(s, kind); s.cofre = { n: 0, due: CHEST_GAP[0] + Math.floor(Math.random() * (CHEST_GAP[1] - CHEST_GAP[0] + 1)), seco: kind > 1 ? 0 : c.seco + 1, open: c.open + 1 }; takeAll(s, r); this.commit(); return r; }
  nextChest() { return rollChest(this.s.cofre.seco); }
  useBait() { const s = this.s, k = s.cebo; if (!k) return; if (--s.cebos[k] <= 0) { delete s.cebos[k]; s.cebo = null; this.toast(`Se ha acabado: ${BAITS[k].name}`); } }
  setBait(k) { this.s.cebo = this.s.cebos[k] ? k : null; this.commit(); }
  get boxToday() { return boxDay(this.s.caja, today()); }
  openBox() { const s = this.s, n = this.boxToday; if (!n) return null; const total = s.caja.total + 1, r = fillBox(s, n, total); s.caja = { day: today(), n, total }; takeAll(s, r); this.commit(); return r; }
  export() { return 'HONDO1.' + btoa(unescape(encodeURIComponent(JSON.stringify(this.s)))); }
  import(code) { try { const c = code.trim(); const m = /^(HONDO|HOOKED)1\./.exec(c); if (!m) return false; const raw = JSON.parse(decodeURIComponent(escape(atob(c.slice(m[0].length))))); if (!isObj(raw) || raw.v !== 1) return false; this.s = sanitize(raw); this.refreshDaily(); this.commit(); return true; } catch { return false; } }
  adopt(s) { this.s = sanitize(s); this.refreshDaily(); this.rev++; this.save(); this.subs.forEach(f => f()); }
  reset() { const keep = this.s.settings; this.s = fresh(); this.s.epoch = Date.now(); this.s.settings = keep; this.refreshDaily(); this.commit(); }
}
export const totalSpecies = SPECIES.length;
export { GEAR };
