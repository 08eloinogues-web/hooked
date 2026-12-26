// Equipo especial, peinados y cuerpo, y devolución de lo gastado en el antiguo mundo libre.
import assert from 'node:assert'; import { Store } from '../js/state.js'; import { GEAR, SLOTS, SPECIES, lacks, famOf, gearById, statsOf } from '../js/data.js'; import { VARIANTS, chance, rollVariant } from '../js/variants.js'; import { lendGear } from '../js/lend.js'; import { Fishing } from '../js/fishing.js'; import { settle } from '../js/legado.js'; import { rng } from '../js/util.js';
const mem = (m = {}) => ({ m, getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }), V = Object.keys(VARIANTS), full = v => ({ rod: 'ribera', reel: 'roble', line: 'nailon', hook: 'acero', lure: 'lombriz', acc: null, ...Object.fromEntries(GEAR.filter(g => g.fam === v).map(g => [g.slot, g.id])) });
assert(SLOTS.some(s => s.id === 'hook')); assert.equal(new Set(GEAR.map(g => g.id)).size, GEAR.length);
for (const v of V) {
  const L = GEAR.filter(g => g.fam === v); assert.deepEqual(L.map(g => g.slot).sort(), ['hook', 'line', 'rod'], v); assert.equal(famOf(full(v), v), 3);
  // Cada pieza suma, el conjunto suma más, y solo ayuda con su variante
  const e = full('nada'), p = [chance(v, statsOf(e, {}))]; for (const g of L) { e[g.slot] = g.id; p.push(chance(v, statsOf(e, {}))); } assert(p.every((x, i) => !i || x > p[i - 1]), v); assert(p[3] > p[0] * 12, v + p); assert(p[3] - p[2] > (p[2] - p[0]) / 2, v); for (const o of V) if (o !== v) assert(chance(o, statsOf(e, {})) < p[0] * VARIANTS[v].one / VARIANTS[o].one * 1.2, v + o);
  assert(Math.abs(p[0] * VARIANTS[v].one - 1) < .01); console.log(v.padEnd(10), 'sin nada 1 de', Math.round(1 / p[0]), '· conjunto 1 de', Math.round(1 / p[3]));
  // Lo que se anuncia es lo que sale
  const st = statsOf(e, {}), r = rng(7); let n = 0; for (let i = 0; i < 60000; i++) if (rollVariant({ kg: 1, cm: 30, k: .5 }, st.luck, r, st).v === v) n++; assert(Math.abs(n / 60000 / p[3] - 1) < .12, v + n / 60000);
}
{ const s = new Store(mem()); assert.equal(s.s.equip.hook, 'acero'); lendGear(s.s); assert.deepEqual(V.map(v => Math.round(1 / chance(v, { ...s.stats(), luck: 0 }))), [45, 90, 150, 450].slice(0, V.length)); }
// Partida antigua sin anzuelo ni cuerpo elegido, con cosas del mundo libre: se devuelve una sola vez
{ const m = mem({ 'hooked.save.v1': JSON.stringify({ level: 5, coins: 100, gear: { ribera: 2 }, equip: { rod: 'ribera', reel: 'roble', line: 'nailon', lure: 'lombriz', acc: null }, libre: { nevera: [{ val: 300 }] } }) }), a = new Store(m); assert.equal(a.s.equip.hook, 'acero'); assert.equal(a.s.gear.acero, 1); assert.equal(a.s.coins, 400); assert.equal(a.s.vuelta, 300); a.commit(); a.save?.(); const b = new Store(m); assert.equal(b.s.coins, 400); assert(!('libre' in b.s)); assert.equal(settle('x'), 0); assert.equal(settle({ nevera: 'x', bar: 3, acc: null }), 0); }
// El Abuelo pide anzuelo de coleccionista
{ const a = SPECIES.find(s => s.id === 'abuelo'), e = { ...full('cromatico') }; assert.equal(lacks(a, e).length, 0); assert(lacks(a, { ...e, hook: 'acero' }).includes('hook')); assert(lacks(a, { ...e, hook: 'acero', lent: true }).includes('hook')); }
// Un ejemplar especial pelea más si faltan sus piezas
{ const z = n => { const s = new Store(mem()); s.s.tutorial = true; s.s.level = 30; const L = GEAR.filter(g => g.fam === 'gigante').slice(0, n); for (const g of L) { s.s.gear[g.id] = 1; s.s.equip[g.slot] = g.id; } return famOf(s.s.equip, 'gigante'); }; assert.deepEqual([0, 1, 2, 3].map(z), [0, 1, 2, 3]); }
// Cuerpo, retrato y peinado
{ const s = new Store(mem()); s.face(7); assert.equal(s.s.style.se, 1); s.face(2); assert(!s.s.style.se); }
console.log('OK equipo especial');
