// Lo que anima a lanzar una vez más: racha con bote, cofres, fiebre, suerte acumulada, cebos y la caja del muelle.
// Solo reglas, sin gráficos. En las competiciones no se usa nada de esto: todos pescan en igualdad.
import { GEAR, RARITY, SPECIES, DAILY, ACHIEVEMENTS, speciesById, gearById, lacks, xpNeed } from './data.js';
import { GROUPS, partOf } from './style.js';
import { VARIANTS } from './variants.js';

// --- Racha. Cada pez seguido aumenta lo que va al bote; el pez de siempre se cobra igual y nunca se arriesga.
export const MULT = [1, 1, 1.2, 1.35, 1.5, 1.75, 2, 2.5, 3, 3.5, 4, 4.5, 5], FULL = MULT.length - 1;
export const multOf = n => MULT[Math.max(0, Math.min(FULL, n))];

// --- Cebos especiales: se gasta uno en cada picada.
export const BAITS = {
  veloz: { name: 'Gusana viva', short: 'Pican mucho antes', color: '#ff9d7a', fast: .4 },
  destello: { name: 'Pasta de destellos', short: 'Más peces raros', color: '#ffd23c', add: { luck: 55 } },
  gigantes: { name: 'Masilla de gigantes', short: 'Atrae ejemplares gigantes', color: '#ff9a3c', add: { gigante: 700 } },
  prisma: { name: 'Miga de prisma', short: 'Atrae albinos y cromáticos', color: '#5ff0ff', add: { albino: 700, cromatico: 700 } },
};
export const BAIT_MAX = 99;

// --- Cofres. p es la probabilidad de cada uno, en %; se enseña tal cual en Misiones.
export const CHESTS = [
  { id: 0, name: 'Cofre de madera', p: 62, color: '#d9a566', coins: [50, 95], gems: [0, 1], bait: 3, gift: 0 },
  { id: 1, name: 'Cofre de plata', p: 27, color: '#cfe0ea', coins: [130, 240], gems: [1, 3], bait: 5, gift: .1 },
  { id: 2, name: 'Cofre de oro', p: 9, color: '#ffc24a', coins: [380, 640], gems: [5, 8], bait: 8, gift: .4 },
  { id: 3, name: 'Cofre del abismo', p: 2, color: '#43e4ff', coins: [1100, 1800], gems: [12, 18], bait: 12, gift: 1 },
];
export const CHEST_GAP = [5, 7];
const between = ([a, b], r) => Math.round(a + (b - a) * r());
// Tras seis cofres seguidos sin oro, el séptimo es de oro o mejor.
export function rollChest(seco, rnd = Math.random) { let x = rnd() * 100; let k = 3; while (k > 0 && (x -= CHESTS[k].p) >= 0) k--; return seco >= 6 ? Math.max(2, k) : k; }

// Regalos posibles: ropa y adornos que aún no se tienen, y piezas especiales de equipo. Nunca algo repetido.
const skins = (s, max) => Object.values(GROUPS).flat().flatMap(p => (p.opts || []).map((o, i) => ({ o, id: `${p.k}.${i}`, k: p.k, i }))).filter(q => (q.o.coins || q.o.gems) && q.o.coins <= max && !s.own.includes(q.id));
const pieces = (s, tier) => GEAR.filter(g => g.fam && g.tier <= tier && !s.gear[g.id]);
export function pickGift(s, kind, rnd = Math.random) {
  if (kind === 3) { const l = pieces(s, 4); if (l.length) return { gear: l[Math.floor(rnd() * l.length)].id }; }
  if (kind === 2 && rnd() < .35) { const l = pieces(s, 2); if (l.length) return { gear: l[Math.floor(rnd() * l.length)].id }; }
  const l = skins(s, [0, 700, 2600, 9000][kind]); return l.length ? { part: l[Math.floor(rnd() * l.length)].id } : null;
}
export function fillChest(s, kind, rnd = Math.random) {
  const C = CHESTS[kind], r = { kind, coins: Math.round(between(C.coins, rnd) * (1 + s.level * .1) / 5) * 5, gems: between(C.gems, rnd), bait: null, gift: null };
  if (kind || rnd() < .45) { const l = Object.keys(BAITS), id = l[Math.floor(rnd() * (kind ? l.length : 2))]; r.bait = [id, C.bait]; }
  if (rnd() < C.gift) { r.gift = pickGift(s, kind, rnd); if (!r.gift) r.coins *= 2; } return r;
}
export const giftName = g => g.gear ? gearById[g.gear].name : (([k, i]) => `${partOf[k].opts[i].name} (${partOf[k].name.toLowerCase()})`)(g.part.split('.'));
export function takeAll(s, r) {
  s.coins += r.coins || 0; s.gems += r.gems || 0; if (r.bait) s.cebos[r.bait[0]] = Math.min(BAIT_MAX, (s.cebos[r.bait[0]] || 0) + r.bait[1]);
  for (const g of [r.gift, r.extra]) if (g?.gear) s.gear[g.gear] ||= 1; else if (g?.part && !s.own.includes(g.part)) s.own.push(g.part);
}

// --- Fiebre: se llena con buena pesca y dura treinta segundos de pesca de verdad (el salto y el resultado no cuentan).
export const FEVER = 30, HEAT = { perfect: .055, caught: .05, clean: .07 };

// --- La caja del muelle: una por día. Al fallar un día se retrocede uno, dos como mucho; nunca se vuelve a empezar.
export const BOX = [
  { t: 'Monedas', ic: 'trophy' }, { t: 'Gusanas vivas', ic: 'cebo' }, { t: 'Gemas', ic: 'gem' }, { t: 'Masilla de gigantes', ic: 'cebo' }, { t: 'Muchas monedas', ic: 'trophy' }, { t: 'Pasta de destellos', ic: 'cebo' }, { t: 'Cofre y pieza única', ic: 'cofre' },
];
export const MONTH = 30, UNIQUE = 'centenaria', HAT = 'go.6';
const dayNo = d => { const [y, m, q] = d.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, q) / 864e5); };
// Día que toca abrir hoy (1…): 0 si ya está abierta.
export function boxDay(c, today) { if (!c.day) return 1; const gap = dayNo(today) - dayNo(c.day); if (gap <= 0) return 0; return Math.max(1, c.n + 1 - Math.min(2, gap - 1)); }
export function fillBox(s, n, total, rnd = Math.random) {
  const k = (n - 1) % 7, L = 1 + s.level * .1, w = Math.min(3, Math.floor((n - 1) / 7)), r = { day: n, kind: -1, coins: 0, gems: 0, bait: null, gift: null, extra: null }, m = 1 + w * .25;
  if (k === 0) r.coins = 90; if (k === 1) { r.coins = 40; r.bait = ['veloz', 6]; } if (k === 2) { r.coins = 60; r.gems = 4; } if (k === 3) { r.coins = 60; r.bait = ['gigantes', 6]; } if (k === 4) r.coins = 260; if (k === 5) { r.coins = 80; r.gems = 2; r.bait = ['destello', 8]; }
  if (k === 6) { r.kind = 2; r.coins = 420; r.gems = 8; r.bait = ['prisma', 8]; r.gift = s.own.includes(HAT) ? pickGift(s, 2, rnd) : { part: HAT }; if (!r.gift) r.coins *= 2; }
  r.coins = Math.round(r.coins * L * m / 5) * 5; if (total === MONTH && !s.gear[UNIQUE]) r.extra = { gear: UNIQUE }; return r;
}

// --- Suerte acumulada. Se guarda con la partida: cerrar el juego no la borra.
export const dryBonus = d => 1 + d * .16, farBonus = e => 1 + Math.min(60, e) * .025;

// --- ¿Qué será? La luz bajo la sombra anuncia la rareza. Empieza en la verdadera o por debajo, nunca por encima: no promete de más.
export function omen(rarity, v, rnd = Math.random) {
  const top = v ? 6 : rarity, col = r => r === 6 ? VARIANTS[v].color : RARITY[r].color; if (top < 1) return [];
  let r = rnd() < .3 ? top : Math.floor(rnd() * top), out = r > 0 ? [{ at: .3, r, c: col(r) }] : []; if (r === top) return out;
  if (top - r > 1 && rnd() < .6) { r += 1 + Math.floor(rnd() * (top - r - 1)); if (r === 6) r = 5; out.push({ at: .55, r, c: col(r) }); }
  out.push({ at: rnd() < .55 ? 2 : .78, r: top, c: col(top) }); return out; // at 2: en el último segundo
}

// --- Casi lo tienes: lo que de verdad está a punto de caer, de más cerca a más lejos.
export function near(s, c) {
  const L = [], add = (k, t, v, n) => { if (v < n) L.push({ k, t, p: v / n }); }, pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  if (c) { const o = s.fish[c.id]; if (o && c.kg < o.kg && c.kg > o.kg * .8) { const g = o.kg - c.kg; add('weight', `A ${g < 1 ? Math.max(1, Math.round(g * 1000)) + ' g' : g.toLocaleString('es-ES', { maximumFractionDigits: 1 }) + ' kg'} de tu récord de ${speciesById[c.id].name}`, c.kg, o.kg); } }
  { const m = s.cofre.due - s.cofre.n; if (m > 0 && m < 4) add('cofre', m === 1 ? 'Un pez más y sale un cofre' : `Faltan ${m} peces para el próximo cofre`, s.cofre.n, s.cofre.due); }
  if (s.fiebre.v >= .7 && !(s.fiebre.t > 0)) add('fiebre', 'La fiebre de pesca está a punto de empezar', s.fiebre.v, 1);
  { const n = xpNeed(s.level); if (s.xp / n > .75) add('up', `A ${Math.ceil(n - s.xp).toLocaleString('es-ES')} de experiencia del nivel ${s.level + 1}`, s.xp, n); }
  for (const m of s.daily.list) if (!m.done && m.v / m.n >= .5) add('list', `Misión casi lista: ${DAILY[m.i].text(m.n).replace(/^./, x => x.toLowerCase())} (${m.v.toLocaleString('es-ES')} de ${m.n})`, m.v, m.n);
  for (const a of ACHIEVEMENTS) if (!s.claimed.includes(a.id)) { const v = a.get(s); if (v / a.n >= .8) add('trophy', `Logro «${a.name}»: ${pl(Math.ceil(a.n - v), 'falta', 'faltan')}`.replace(/(\d+) (faltan?)/, '$2 $1') + (a.unit || ''), v, a.n); }
  return L.sort((a, b) => b.p - a.p).slice(0, 2);
}
// ¿Hay algo raro que pueda picar con este equipo y en este lugar?
export const canRare = (zone, equip) => SPECIES.some(p => p.rarity > 1 && p.zones.includes(zone) && !lacks(p, equip).length);

// --- Partidas guardadas
const num = (x, a, b, d = a) => Number.isFinite(+x) ? Math.max(a, Math.min(b, +x)) : d;
export const blank = () => ({ racha: { n: 0, c: 0, x: 0, best: 0, top: 0 }, cofre: { n: 0, due: 4, seco: 0, open: 0 }, fiebre: { v: 0, t: 0 }, seca: { r: 0, e: 0 }, cebos: {}, cebo: null, caja: { day: '', n: 0, total: 0 } });
export function cleanPrizes(s) {
  const r = s.racha, c = s.cofre, i = Math.floor; s.racha = { n: i(num(r.n, 0, 1e6)), c: i(num(r.c, 0, 1e9)), x: i(num(r.x, 0, 1e9)), best: i(num(r.best, 0, 1e6)), top: i(num(r.top, 0, 1e9)) };
  s.cofre = { n: i(num(c.n, 0, 99)), due: i(num(c.due, 1, 9, 5)), seco: i(num(c.seco, 0, 99)), open: i(num(c.open, 0, 1e6)) }; s.fiebre = { v: num(s.fiebre.v, 0, 1), t: num(s.fiebre.t, 0, FEVER) }; s.seca = { r: i(num(s.seca.r, 0, 99)), e: i(num(s.seca.e, 0, 999)) };
  const b = {}; for (const k in BAITS) { const n = i(num(s.cebos[k], 0, BAIT_MAX)); if (n) b[k] = n; } s.cebos = b; s.cebo = Object.hasOwn(b, s.cebo ?? '') ? s.cebo : null;
  s.caja = { day: /^\d{4}-\d\d-\d\d$/.test(s.caja.day) ? s.caja.day : '', n: i(num(s.caja.n, 0, 1e5)), total: i(num(s.caja.total, 0, 1e5)) }; return s;
}
