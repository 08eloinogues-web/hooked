// Armas, animales, botín, barcas y artes de pesca del mundo libre. Solo reglas, sin 3D.
import { OBJ, hash } from './market.js';
import { levelOf } from './quest.js';

// dmg por nivel · cad: segundos entre disparos · mag: cargador · rel: recarga · alc: alcance (m) · n: perdigones
export const WEAP = {
  pistola: { name: 'Pistola', dmg: [10, 14, 20], cad: .36, mag: 8, rel: 1.2, alc: 26, n: 1, free: true },
  escopeta: { name: 'Escopeta', dmg: [0, 54, 76], cad: .85, mag: 2, rel: 1.5, alc: 13, n: 7 },
  rifle: { name: 'Rifle', dmg: [0, 46, 66], cad: .95, mag: 5, rel: 1.8, alc: 55, n: 1 },
  arpon: { name: 'Arpón', dmg: [0, 34, 52], cad: 1.1, mag: 1, rel: 1.1, alc: 15, n: 1, sea: true },
};
export const hasWeap = (s, k) => !!WEAP[k] && (WEAP[k].free || levelOf(s, k) > 0);
export const dmgOf = (s, k) => WEAP[k].dmg[levelOf(s, k)];
// Los perdigones pierden fuerza con la distancia; bala y arpón, no.
export const hitOf = (s, k, d) => Math.round(dmgOf(s, k) * (k === 'escopeta' ? Math.max(.3, 1 - Math.max(0, d - 4) / 13) : 1));

// hp, daño, velocidad (m/s), ve: a cuántos metros ataca, r: tamaño del choque, alto: altura de la barra, isl: islas, pie: [altura mínima, máxima] del terreno
export const BEASTS = {
  cangrejo: { name: 'Cangrejo rabioso', hp: 20, dmg: 5, v: 2.3, ve: 5, r: .4, alto: .75, coins: [8, 16], drop: ['pinza', .6], isl: ['puerto', 'palma'], pie: [.15, 1.6], n: 5 },
  cocotero: { name: 'Cangrejo cocotero', hp: 65, dmg: 11, v: 2.7, ve: 8, r: .75, alto: 1.35, coins: [20, 36], drop: ['pinza', 1], isl: ['palma'], pie: [.3, 6], n: 3 },
  cocodrilo: { name: 'Cocodrilo', hp: 95, dmg: 17, v: 3.4, ve: 9, r: .8, alto: 1.1, coins: [30, 52], drop: ['piel', .8], isl: ['raices'], pie: [.05, 3], n: 5 },
  jabali: { name: 'Jabalí', hp: 70, dmg: 13, v: 4.7, ve: 11, r: .55, alto: 1.35, coins: [24, 42], drop: ['colmillo', .8], isl: ['pinos'], pie: [.8, 26], n: 6 },
  lobo: { name: 'Lobo de las nieves', hp: 60, dmg: 12, v: 4.9, ve: 15, r: .5, alto: 1.35, coins: [26, 46], drop: ['colmillo', .8], isl: ['nevada'], pie: [.8, 30], n: 6 },
  salamandra: { name: 'Lagarto de fuego', hp: 100, dmg: 18, v: 3.9, ve: 11, r: .7, alto: 1.15, coins: [36, 62], drop: ['escama', .8], isl: ['fragua'], pie: [.5, 26], n: 6 },
  escorpion: { name: 'Escorpión de cristal', hp: 85, dmg: 17, v: 3.7, ve: 10, r: .75, alto: 1.7, coins: [36, 62], drop: ['aguijon', .8], isl: ['cristal'], pie: [.5, 24], n: 6 },
  tiburon: { name: 'Tiburón', hp: 105, dmg: 16, v: 4.3, ve: 13, r: .8, alto: .9, coins: [45, 80], drop: ['diente', 1], isl: [], sea: true, n: 1 },
};
export const JEFE = { hp: 4, dmg: 1.45, esc: 1.65, coins: 260, gems: 3 }; // uno por isla y día
const TROF = 10, PREMIO = [300, 3]; // cada diez animales del mismo tipo

// Barcas: vel y giro multiplican; carga: sitios de más en la nevera; largo y ancho para los choques.
export const FLOTA = {
  bote: { name: 'Tu barca de siempre', vel: 1, giro: 1, carga: 0, nasas: 0, len: 2.1, w: .8, cost: 0, text: 'Con ella empezaste. Sirve para todo.' },
  zodiac: { name: 'Neumática', vel: 1.2, giro: 1.45, carga: 0, nasas: 0, len: 2.1, w: .95, cost: 1600, text: 'Gira en un palmo. La mejor para los aros.' },
  lancha: { name: 'Lancha rápida', vel: 1.6, giro: 1.1, carga: 6, nasas: 0, len: 2.8, w: 1, cost: 4200, text: 'La más veloz del archipiélago.' },
  pesquero: { name: 'Pesquero', vel: 1.1, giro: .72, carga: 24, nasas: 2, len: 3.5, w: 1.35, cost: 6500, text: 'Lento de timón, pero carga el doble y lleva dos nasas más.' },
};
export const boatOf = s => FLOTA[s.libre.bar?.sel] || FLOTA.bote;
export const nasasMax = s => [0, 2, 4][levelOf(s, 'nasas')] + (levelOf(s, 'nasas') ? boatOf(s).nasas : 0);
export const NASA_MIN = 4, AIR = [0, 40, 110]; // minutos de espera · segundos de aire por nivel de gafas

const isObj = o => o && typeof o === 'object' && !Array.isArray(o), num = (x, a, b) => Math.max(a, Math.min(b, +x || 0));
export const freshHunt = () => ({ arm: 'pistola', bar: { own: [], sel: 'bote' }, mon: {}, jef: { day: '', got: [] }, nas: [] });
export function cleanHunt(r) {
  const h = freshHunt(); if (!isObj(r)) return h; if (typeof r.arm === 'string' && Object.hasOwn(WEAP, r.arm) && !WEAP[r.arm].sea && (WEAP[r.arm].free || r.mej?.[r.arm] > 0)) h.arm = r.arm;
  if (isObj(r.bar)) { if (Array.isArray(r.bar.own)) h.bar.own = [...new Set(r.bar.own.filter(k => typeof k === 'string' && k !== 'bote' && Object.hasOwn(FLOTA, k)))]; if (h.bar.own.includes(r.bar.sel)) h.bar.sel = r.bar.sel; }
  if (isObj(r.mon)) for (const k in BEASTS) { const n = Math.floor(num(r.mon[k], 0, 1e6)); if (n) h.mon[k] = n; }
  if (isObj(r.jef) && Array.isArray(r.jef.got)) h.jef = { day: String(r.jef.day || '').slice(0, 20), got: r.jef.got.filter(x => typeof x === 'string').slice(0, 10) };
  if (Array.isArray(r.nas)) h.nas = r.nas.filter(n => isObj(n) && isFinite(n.x) && isFinite(n.z)).slice(0, 6).map(n => ({ x: num(n.x, -560, 560), z: num(n.z, -560, 560), t: num(n.t, 0, Date.now()) })); return h;
}
export const Hunt = {
  bossUp(s, isla, day) { const j = s.libre.jef; return !(j.day === day && j.got.includes(isla)); },
  // Recompensa al vencer: monedas, un objeto quizá, y premio cada diez del mismo tipo.
  kill(st, k, { boss = false, isla = '', day = '', r = Math.random(), r2 = Math.random() } = {}) {
    const s = st.s, b = s.libre, B = BEASTS[k], c = boss ? JEFE.coins : Math.round(B.coins[0] + (B.coins[1] - B.coins[0]) * r), out = { coins: c, gems: boss ? JEFE.gems : 0, obj: boss || r2 < B.drop[1] ? B.drop[0] : null, n: boss ? 3 : 1 };
    if (boss) { if (b.jef.day !== day) b.jef = { day, got: [] }; b.jef.got.push(isla); } const n = b.mon[k] = (b.mon[k] || 0) + 1; if (n % TROF === 0) { out.trofeo = n; s.coins += PREMIO[0]; s.gems += PREMIO[1]; s.stats.earned += PREMIO[0]; } s.gems += out.gems; st.commit(); return out;
  },
  loot(st, q) { const s = st.s, b = s.libre; if (q.coins) { s.coins += q.coins; s.stats.earned += q.coins; st.track('coins', q.coins); } if (q.obj) b.bolsa[q.obj] = (b.bolsa[q.obj] || 0) + 1; st.commit(); return q.obj ? OBJ[q.obj].name : `${q.coins} monedas`; },
  arm(st, k) { if (!hasWeap(st.s, k) || WEAP[k].sea) return false; st.s.libre.arm = k; st.commit(); return true; },
  buyBoat(st, k) { const s = st.s, F = FLOTA[k], b = s.libre.bar; if (!F || !F.cost || b.own.includes(k) || s.coins < F.cost) return false; s.coins -= F.cost; b.own.push(k); b.sel = k; st.commit(); return true; },
  useBoat(st, k) { const b = st.s.libre.bar; if (k !== 'bote' && !b.own.includes(k)) return false; b.sel = k; st.commit(); return true; },
  // Nasas: se echan, esperan unos minutos (también con el juego cerrado) y traen marisco.
  setTrap(st, x, z, now = Date.now()) { const b = st.s.libre; if (b.nas.length >= nasasMax(st.s)) return false; b.nas.push({ x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, t: now }); st.commit(); return true; },
  trapLeft: (n, now = Date.now()) => Math.max(0, NASA_MIN * 60 - (now - n.t) / 1000),
  pullTrap(st, n, now = Date.now()) { const b = st.s.libre, i = b.nas.indexOf(n); if (i < 0 || this.trapLeft(n, now) > 0) return null; const L = ['cangrejo', 'cangrejo', 'pulpo', 'cangrejo', 'langosta'], u = n.x * 7.13 + n.z * 3.71 + n.t, k = 1 + Math.floor(hash('n' + u) * 3), out = Array.from({ length: k }, (_, j) => L[Math.floor(hash(j + 'm' + u) * L.length)]); b.nas.splice(i, 1); for (const o of out) b.bolsa[o] = (b.bolsa[o] || 0) + 1; st.commit(); return out; },
};
