// Mercado del mundo libre: precios del día, encargos y objetos que se encuentran en las islas. Sin 3D.
import { SPECIES, speciesById, RARITY, lacks } from './data.js';
import { VARIANTS } from './variants.js';

export const COOLER = 24; // peces que caben en la nevera; cada mejora suma 12
export const coolerOf = s => COOLER + 12 * (s.libre.mej?.nevera || 0) + ({ lancha: 6, pesquero: 24 }[s.libre.bar?.sel] || 0);
// Cosas que aparecen en las playas y el monte: valor, frecuencia y tipos de isla (vacío: todas).
export const OBJ = {
  concha: { name: 'Concha', plural: 'Conchas', coins: 14, w: 9, on: [] },
  estrella: { name: 'Estrella de mar', plural: 'Estrellas de mar', coins: 24, w: 6, on: ['costa', 'lago', 'manglar'] },
  madera: { name: 'Madera de deriva', plural: 'Maderas de deriva', coins: 18, w: 6, on: [] },
  coco: { name: 'Coco', plural: 'Cocos', coins: 20, w: 7, on: ['costa', 'manglar'] },
  seta: { name: 'Seta del bosque', plural: 'Setas del bosque', coins: 26, w: 6, on: ['lago', 'rio', 'fiordo'] },
  cristal: { name: 'Cristal azul', plural: 'Cristales azules', coins: 90, w: 5, on: ['abismo', 'fiordo'] },
  obsidiana: { name: 'Obsidiana', plural: 'Obsidianas', coins: 80, w: 6, on: ['volcan'] },
  botella: { name: 'Botella con mensaje', plural: 'Botellas con mensaje', coins: 75, w: 2.4, on: [] },
  perla: { name: 'Perla', plural: 'Perlas', coins: 160, w: 1.2, on: ['costa', 'manglar', 'abismo'] },
  moneda: { name: 'Moneda antigua', plural: 'Monedas antiguas', coins: 130, w: 1.6, on: [] },
  cofre: { name: 'Cofre del tesoro', plural: 'Cofres del tesoro', coins: 420, w: .45, on: [] },
  // Marisco de las nasas y botín de los animales: no aparecen por el suelo.
  cangrejo: { name: 'Cangrejo de mar', plural: 'Cangrejos de mar', coins: 38, w: 0, on: [] },
  pulpo: { name: 'Pulpo', plural: 'Pulpos', coins: 85, w: 0, on: [] },
  langosta: { name: 'Langosta', plural: 'Langostas', coins: 130, w: 0, on: [] },
  pinza: { name: 'Pinza', plural: 'Pinzas', coins: 22, w: 0, on: [] },
  colmillo: { name: 'Colmillo', plural: 'Colmillos', coins: 48, w: 0, on: [] },
  piel: { name: 'Piel de cocodrilo', plural: 'Pieles de cocodrilo', coins: 65, w: 0, on: [] },
  escama: { name: 'Escama de fuego', plural: 'Escamas de fuego', coins: 72, w: 0, on: [] },
  aguijon: { name: 'Aguijón de cristal', plural: 'Aguijones de cristal', coins: 78, w: 0, on: [] },
  diente: { name: 'Diente de tiburón', plural: 'Dientes de tiburón', coins: 90, w: 0, on: [] },
};
export const hash = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822507) >>> 0; h ^= h >>> 13; return (h >>> 0) / 2 ** 32; };
// Lo que paga hoy el puerto por cada especie: nunca menos que su precio de siempre y hasta un 60 % más.
export const demand = (id, day) => 1 + Math.round(hash(day + ':' + id) ** 1.6 * 12) * .05;
export const worthOf = (f, day) => Math.round(f.val * demand(f.id, day));
// Tres encargos al día, con especies que ya pueden picarte.
export function ordersFor(s, day) {
  const pool = SPECIES.filter(p => !p.event && p.rarity < 4 && p.zones.some(z => s.zones.includes(z)) && !lacks(p, s.equip).length), out = [];
  for (let i = 0; i < 3 && pool.length; i++) { const k = Math.floor(hash(`${day}/${i}`) * pool.length), p = pool.splice(k, 1)[0], n = p.rarity > 1 ? 1 : p.rarity ? 2 : 3; out.push({ id: p.id, n, coins: Math.round(RARITY[p.rarity].coins * n * 2.4 / 5) * 5 + 40, gems: i === 2 ? 2 : 0, done: false }); }
  return out;
}
// Objetos de una isla para un día: mismos sitios al volver, nuevos al día siguiente.
export function findsFor(isle, type, day, n = 9) { const L = Object.entries(OBJ).filter(([, o]) => o.w && (!o.on.length || o.on.includes(type))), tot = L.reduce((a, [, o]) => a + o.w, 0); return Array.from({ length: n }, (_, i) => { let x = hash(`${day}|${isle}|${i}`) * tot; for (const [id, o] of L) if ((x -= o.w) <= 0) return { k: `${isle}.${i}`, id, u: hash(`${day}|${isle}|${i}|u`), v: hash(`${day}|${isle}|${i}|v`) }; return { k: `${isle}.${i}`, id: L[0][0], u: .5, v: .5 }; }); }

const isObj = o => o && typeof o === 'object' && !Array.isArray(o), num = (x, a = 0, b = 1e7) => Math.max(a, Math.min(b, +x || 0));
export const freshBag = () => ({ nevera: [], bolsa: {}, visto: { day: '', got: [] }, enc: { day: '', list: [] }, islas: [], vendido: 0 });
export function cleanBag(r) {
  const b = freshBag(); if (!isObj(r)) return b;
  if (Array.isArray(r.nevera)) b.nevera = r.nevera.filter(f => isObj(f) && speciesById[f.id]).slice(0, COOLER + 48).map(f => ({ id: f.id, v: VARIANTS[f.v] ? f.v : null, kg: num(f.kg), cm: num(f.cm), val: Math.round(num(f.val, 0, 2e5)) }));
  if (isObj(r.bolsa)) for (const k in r.bolsa) if (OBJ[k]) { const n = Math.floor(num(r.bolsa[k], 0, 999)); if (n) b.bolsa[k] = n; }
  if (isObj(r.visto) && Array.isArray(r.visto.got)) b.visto = { day: String(r.visto.day || ''), got: r.visto.got.filter(x => typeof x === 'string').slice(0, 200) };
  if (isObj(r.enc) && Array.isArray(r.enc.list)) b.enc = { day: String(r.enc.day || ''), list: r.enc.list.filter(o => isObj(o) && speciesById[o.id]).slice(0, 3).map(o => ({ id: o.id, n: num(o.n, 1, 9), coins: num(o.coins, 0, 1e4), gems: num(o.gems, 0, 5), done: !!o.done })) };
  if (Array.isArray(r.islas)) b.islas = [...new Set(r.islas.filter(x => typeof x === 'string'))].slice(0, 20); b.vendido = num(r.vendido, 0, 1e9); return b;
}
// Operaciones sobre la partida. Todas devuelven lo cobrado (0 si no hay nada que hacer).
export const Market = {
  sync(s, day) { const b = s.libre; if (b.visto.day !== day) b.visto = { day, got: [] }; if (b.enc.day !== day) b.enc = { day, list: ordersFor(s, day) }; return b; },
  sellFish(st, idx, day) { const b = st.s.libre, set = new Set(idx), out = b.nevera.filter((_, i) => set.has(i)); if (!out.length) return 0; const c = out.reduce((a, f) => a + worthOf(f, day), 0); b.nevera = b.nevera.filter((_, i) => !set.has(i)); return this.pay(st, c); },
  sellObj(st, id, all) { const b = st.s.libre, n = all ? b.bolsa[id] || 0 : Math.min(1, b.bolsa[id] || 0); if (!n) return 0; b.bolsa[id] -= n; if (!b.bolsa[id]) delete b.bolsa[id]; return this.pay(st, n * OBJ[id].coins); },
  pay(st, c) { const s = st.s; s.coins += c; s.libre.vendido += c; s.stats.earned += c; st.track('coins', c); st.commit(); return c; },
  has: (s, o) => s.libre.nevera.filter(f => f.id === o.id).length,
  // Entrega primero los ejemplares menos valiosos.
  deliver(st, i) { const s = st.s, o = s.libre.enc.list[i]; if (!o || o.done || this.has(s, o) < o.n) return 0; const cheap = s.libre.nevera.map((f, k) => [f, k]).filter(([f]) => f.id === o.id).sort((a, b) => a[0].val - b[0].val).slice(0, o.n).map(([, k]) => k), set = new Set(cheap); s.libre.nevera = s.libre.nevera.filter((_, k) => !set.has(k)); o.done = true; s.gems += o.gems; return this.pay(st, o.coins); },
  pick(st, f) { const b = st.s.libre; if (b.visto.got.includes(f.k)) return false; b.visto.got.push(f.k); b.bolsa[f.id] = (b.bolsa[f.id] || 0) + 1; st.commit(); return true; },
  visit(st, id) { const b = st.s.libre; if (b.islas.includes(id)) return 0; b.islas.push(id); st.s.coins += 60; st.commit(); return 60; },
};
