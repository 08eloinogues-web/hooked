// Tesoros, barriles, diario y mejoras: reglas y guardado.
import assert from 'assert';
import { Store, sanitize } from '../js/state.js';
import { Quest, UP, RELICS, SIGHT, seaOf } from '../js/quest.js';
import { coolerOf } from '../js/market.js';
const mem = {}, st = new Store({ getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } }), s = st.s, b = s.libre;
assert.equal(Quest.open(s, .3), null); b.mapas = 1; assert.equal(Quest.open(s, .3).isla, 'puerto'); assert.equal(b.mapas, 0);
// Con un mapa abierto, los nuevos esperan su turno.
Quest.give(st, .4); assert.equal(b.mapas, 1); const c0 = s.coins, g0 = s.gems, p = Quest.dig(st); assert(p.rel && p.coins >= 220 && s.coins === c0 + p.coins && s.gems === g0 + p.gems && b.bolsa[p.obj] === 1 && p.next && b.mapa === p.next && b.mapas === 0);
// Nunca la misma isla dos veces seguidas; doce tesoros completan la colección una sola vez.
let full = 0, last = p.isla; for (let i = 1; i < 16; i++) { if (!b.mapa) Quest.give(st, i / 17); assert.notEqual(b.mapa.isla, last); last = b.mapa.isla; const q = Quest.dig(st); assert.equal(!!q.rel, i < 12); if (q.full) { full++; assert.equal(i, 11); } } assert.equal(full, 1); assert.equal(new Set(b.rel).size, Object.keys(RELICS).length); assert.equal(Quest.dig(st), b.mapa ? undefined : null);
// Barriles y avistamientos
for (const [r, k] of [[.1, 'mapa'], [.4, 'obj'], [.9, 'coins']]) for (const q of [0, .5, .999]) assert(Quest.barrel(st, r, q)[k]); for (const k in SIGHT) { assert.equal(Quest.sight(st, k), 80); assert.equal(Quest.sight(st, k), 0); }
// Mejoras
s.coins = 0; assert(!Quest.buy(st, 'motor')); assert(!Quest.buy(st, 'nada')); s.coins = 1e5; for (const k in UP) { for (const l of UP[k].lv) { const c = s.coins; assert(Quest.buy(st, k)); assert.equal(s.coins, c - l[2]); } assert(!Quest.buy(st, k)); } assert.equal(coolerOf(s), 48); assert.equal(seaOf(s), 18.75);
const w = st.addCatch.bind(st); b.nevera = []; for (let i = 0; i < 48; i++) assert(w({ id: 'perca', v: null, kg: 1, cm: 30, zone: 'lago', clean: false, hot: false, hold: true }).held); assert(!w({ id: 'perca', v: null, kg: 1, cm: 30, zone: 'lago', clean: false, hot: false, hold: true }).held);
const again = new Store({ getItem: k => mem[k] ?? null, setItem() {} }).s.libre; for (const k of ['mej', 'mapa', 'mapas', 'tes', 'rel', 'av', 'nevera']) assert.deepEqual(again[k], b[k]);
// Partidas antiguas y datos estropeados
const old = sanitize({ v: 1, libre: { nevera: [], islas: ['palma'], vendido: 5 } }).libre; assert.deepEqual([old.mej, old.mapa, old.mapas, old.rel, old.islas], [{}, null, 0, [], ['palma']]); const bad = sanitize({ v: 1, libre: { mej: { motor: 99, x: 3 }, mapa: { isla: 'luna' }, mapas: -4, rel: ['brujula', 'brujula', 'toString', 4], av: 'x' } }).libre; assert.deepEqual([bad.mej, bad.mapa, bad.mapas, bad.rel, bad.av], [{ motor: 2 }, null, 0, ['brujula'], []]);
console.log('OK tesoros y mejoras');
