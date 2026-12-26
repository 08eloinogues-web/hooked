// Reglas de armas, animales, barcas y artes de pesca.
import assert from 'node:assert';
import { WEAP, BEASTS, FLOTA, JEFE, Hunt, hasWeap, dmgOf, hitOf, boatOf, nasasMax, cleanHunt, NASA_MIN } from '../js/hunt.js';
import { Quest, UP, seaOf, levelOf } from '../js/quest.js';
import { OBJ, coolerOf, findsFor, Market } from '../js/market.js';
import { ISLES } from '../js/isles.js';
import { Store, sanitize } from '../js/state.js';
const fresh = () => new Store({ getItem: () => null, setItem() {} }).s;
const st = () => { const s = fresh(); return { s, commit() {}, track() {} }; };
{ // Todas las islas tienen animales y todos sueltan algo que existe
  for (const I of ISLES) assert(Object.values(BEASTS).some(B => B.isl.includes(I.id)), I.id); for (const k in BEASTS) assert(OBJ[BEASTS[k].drop[0]], k); }
{ // La pistola va incluida; el resto se compra y sube de fuerza
  const a = st(); assert(hasWeap(a.s, 'pistola') && !hasWeap(a.s, 'rifle')); assert.equal(Hunt.arm(a, 'rifle'), false); a.s.coins = 1e5; for (const k of ['pistola', 'escopeta', 'rifle', 'arpon']) { const L = []; if (WEAP[k].free) L.push(dmgOf(a.s, k)); while (Quest.buy(a, k)) L.push(dmgOf(a.s, k)); assert.equal(L.length, UP[k].lv.length + (WEAP[k].free ? 1 : 0)); assert(L.every((v, i) => !i || v > L[i - 1]) && L[0] > 0, k + L); } assert(Hunt.arm(a, 'rifle')); assert.equal(Hunt.arm(a, 'arpon'), false); assert(hitOf(a.s, 'escopeta', 2) > hitOf(a.s, 'escopeta', 12)); assert.equal(hitOf(a.s, 'rifle', 2), hitOf(a.s, 'rifle', 50)); }
{ // Con la pistola del principio ningún animal normal aguanta más de dos cargadores
  const a = st(); for (const k in BEASTS) if (k !== 'tiburon') assert(BEASTS[k].hp / dmgOf(a.s, 'pistola') <= WEAP.pistola.mag * 2, k); }
{ // Premios: cada diez, y el jefe una vez al día por isla
  const a = st(), g = a.s.gems; let n = 0; for (let i = 0; i < 20; i++) if (Hunt.kill(a, 'lobo').trofeo) n++; assert.equal(n, 2); assert.equal(a.s.gems, g + 6); assert(Hunt.bossUp(a.s, 'nevada', 'x')); const r = Hunt.kill(a, 'lobo', { boss: true, isla: 'nevada', day: 'x' }); assert.equal(r.coins, JEFE.coins); assert(r.obj); assert(!Hunt.bossUp(a.s, 'nevada', 'x') && Hunt.bossUp(a.s, 'nevada', 'y') && Hunt.bossUp(a.s, 'palma', 'x')); const c = a.s.coins; Hunt.loot(a, { coins: 9 }); Hunt.loot(a, { obj: 'colmillo' }); assert.equal(a.s.coins, c + 9); assert.equal(a.s.libre.bolsa.colmillo, 1); assert(Market.sellObj(a, 'colmillo') > 0); }
{ // Barcas: distintas de verdad; la de siempre corre igual que antes
  const a = st(); assert.equal(seaOf(a.s), 12.5); assert.equal(coolerOf(a.s), 24); assert.equal(Hunt.buyBoat(a, 'lancha'), false); a.s.coins = 1e5; for (const k of ['zodiac', 'lancha', 'pesquero']) { const c = a.s.coins; assert(Hunt.buyBoat(a, k)); assert.equal(a.s.coins, c - FLOTA[k].cost); assert(Math.abs(seaOf(a.s) - 12.5 * FLOTA[k].vel) < 1e-9, k); assert.equal(coolerOf(a.s), 24 + FLOTA[k].carga); assert.equal(boatOf(a.s), FLOTA[k]); assert.equal(Hunt.buyBoat(a, k), false); } Quest.buy(a, 'nasas'); assert.equal(nasasMax(a.s), 4); Hunt.useBoat(a, 'bote'); assert.equal(nasasMax(a.s), 2); assert.equal(seaOf(a.s), 12.5); }
{ // Nasas: tardan, y siguen contando con el juego cerrado
  const a = st(); assert.equal(Hunt.setTrap(a, 1, 2, 0), false); a.s.coins = 1e5; Quest.buy(a, 'nasas'); assert(Hunt.setTrap(a, 1, 2, 1000) && Hunt.setTrap(a, 9, 2, 1000)); assert.equal(Hunt.setTrap(a, 5, 5, 1000), false); const n = a.s.libre.nas[0]; assert.equal(Hunt.pullTrap(a, n, 2000), null); const r = Hunt.pullTrap(a, n, 1000 + NASA_MIN * 60000); assert(r.length > 0 && r.length < 4 && r.every(k => OBJ[k])); assert.equal(a.s.libre.nas.length, 1); assert(Object.values(a.s.libre.bolsa).reduce((x, y) => x + y, 0) === r.length); }
{ // Guardado: ida y vuelta, partidas antiguas y datos raros
  const a = st(); a.s.coins = 1e5; Hunt.buyBoat(a, 'lancha'); Quest.buy(a, 'rifle'); Hunt.arm(a, 'rifle'); Quest.buy(a, 'nasas'); Hunt.setTrap(a, 3, 4, 5); Hunt.kill(a, 'lobo'); const b = sanitize(JSON.parse(JSON.stringify(a.s))).libre; for (const k of ['arm', 'bar', 'mon', 'jef', 'nas']) assert.deepEqual(b[k], a.s.libre[k], k); assert.equal(levelOf({ libre: b }, 'rifle'), 1);
  const old = fresh(); for (const k of ['arm', 'bar', 'mon', 'jef', 'nas']) delete old.libre[k]; const o = sanitize(JSON.parse(JSON.stringify(old))).libre; assert.equal(o.arm, 'pistola'); assert.equal(o.bar.sel, 'bote'); const x = cleanHunt({ arm: 'rifle', bar: { own: ['__proto__', 'x'], sel: 'lancha' }, mon: { lobo: -3, z: 9 }, nas: [{ x: 'a' }, null], jef: { got: [1] } }); assert.deepEqual(x, { arm: 'pistola', bar: { own: [], sel: 'bote' }, mon: {}, jef: { day: '', got: [] }, nas: [] }); }
{ for (const I of ISLES) for (const f of findsFor(I.id, I.zone, 'd', 12)) assert(OBJ[f.id].w > 0); } // El botín no aparece por el suelo
console.log('OK caza, barcas y artes');
