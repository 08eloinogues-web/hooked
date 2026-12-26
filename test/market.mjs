// Mercado del mundo libre: nevera, venta, encargos, objetos y guardado.
import assert from 'assert';
import { Store, sanitize } from '../js/state.js';
import { Market, demand, worthOf, ordersFor, findsFor, OBJ, COOLER } from '../js/market.js';
import { SPECIES } from '../js/data.js';
const mem = {}, st = new Store({ getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } }), s = st.s, day = '2026-01-02', c0 = s.coins, fish = { id: 'perca', v: null, kg: 1, cm: 30, zone: 'lago', clean: false, hot: false };
// Fuera del mundo libre nada cambia: se cobra al momento.
let r = st.addCatch({ ...fish }); assert(!r.held && s.coins >= c0 + r.coins && !s.libre.nevera.length);
// En el mundo libre va a la nevera y no se cobra hasta vender.
const c1 = s.coins, e1 = s.stats.earned; r = st.addCatch({ ...fish, hold: true }); assert(r.held && s.libre.nevera.length === 1 && s.coins === c1 + r.bonus.coins && s.stats.earned === e1);
for (const p of SPECIES) for (const d of ['a', 'b', 'c']) { const k = demand(p.id, d); assert(k >= 1 && k <= 1.6 + 1e-9); } assert(new Set(SPECIES.map(p => demand(p.id, day))).size > 5);
const w = worthOf(s.libre.nevera[0], day), c2 = s.coins; assert(w >= r.coins); assert.equal(Market.sellFish(st, [0], day), w); assert.equal(s.coins, c2 + w); assert.equal(s.libre.nevera.length, 0); assert.equal(Market.sellFish(st, [0], day), 0); assert.equal(s.stats.earned, e1 + w);
// Nevera llena: se cobra como siempre, sin perder el pez.
for (let i = 0; i < COOLER; i++) assert(st.addCatch({ ...fish, hold: true }).held); const c3 = s.coins; r = st.addCatch({ ...fish, hold: true }); assert(!r.held && s.coins >= c3 + r.coins && s.libre.nevera.length === COOLER);
// Encargos
Market.sync(s, day); const L = s.libre.enc.list; assert.equal(L.length, 3); assert.equal(new Set(L.map(o => o.id)).size, 3); assert.deepEqual(ordersFor(s, day).map(o => o.id), L.map(o => o.id));
L[0] = { id: 'perca', n: 3, coins: 200, gems: 2, done: false }; const c4 = s.coins, g4 = s.gems; assert.equal(Market.deliver(st, 0), 200); assert.equal(s.coins, c4 + 200); assert.equal(s.gems, g4 + 2); assert.equal(s.libre.nevera.length, COOLER - 3); assert.equal(Market.deliver(st, 0), 0);
// Objetos
const F = findsFor('palma', 'costa', day); assert.deepEqual(F, findsFor('palma', 'costa', day)); assert.notDeepEqual(F, findsFor('palma', 'costa', '2026-01-03')); assert(F.every(f => !OBJ[f.id].on.length || OBJ[f.id].on.includes('costa')));
assert(Market.pick(st, F[0])); assert(!Market.pick(st, F[0])); assert.equal(s.libre.bolsa[F[0].id], 1); assert.equal(Market.sellObj(st, F[0].id), OBJ[F[0].id].coins); assert.equal(Market.sellObj(st, F[0].id), 0);
Market.sync(s, '2026-01-03'); assert.equal(s.libre.visto.got.length, 0); assert.equal(Market.visit(st, 'palma'), 60); assert.equal(Market.visit(st, 'palma'), 0);
// Guardado y datos estropeados
const again = new Store({ getItem: k => mem[k] ?? null, setItem() {} }); assert.deepEqual(again.s.libre, s.libre);
const bad = sanitize({ v: 1, libre: { nevera: [{ id: 'nada' }, { id: 'perca', val: 'x', v: 'raro' }, 7], bolsa: { concha: -4, coco: 2, zzz: 9 }, visto: 3, enc: { list: [{}] }, islas: 'no' } }).libre; assert.deepEqual(bad.nevera, [{ id: 'perca', v: null, kg: 0, cm: 0, val: 0 }]); assert.deepEqual(bad.bolsa, { coco: 2 }); assert.deepEqual(bad.islas, []); assert.deepEqual(sanitize({ v: 1 }).libre.nevera, []);
console.log('OK mercado');
