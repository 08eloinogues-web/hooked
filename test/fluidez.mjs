// Ajuste automático de calidad y reparto de lo que pica. node test/fluidez.mjs
import assert from 'node:assert'; const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
const { Pace, startQ } = await import('../js/pace.js'), { pickSpecies, note, Fishing } = await import('../js/fishing.js'), { speciesById, zoneById } = await import('../js/data.js'), { Store } = await import('../js/state.js');
assert.deepEqual([['Apple GPU', true, undefined, 4], ['Adreno (TM) 610', true, 4, 8], ['Adreno (TM) 740', true, 8, 8], ['Mali-G52', true, 4, 8], ['Intel(R) UHD Graphics 620', false, 8, 8], ['NVIDIA GeForce RTX 3060', false, 8, 12], ['SwiftShader', false, 8, 8]].map(a => startQ(...a)), [1, 0, 1, 0, 0, 2, 0]);
const app = q => { const a = { store: { s: { settings: { quality: 'auto' } } }, world: { q, lv: 0, lite(k) { this.lv = k; } }, studio: {}, open: {}, online: {}, screen: 'pesca', ready: true, resize() {}, re: 0, reloadWorld() { this.re++; } }; delete mem['hondo.fluidez']; a.pace = new Pace(a); return a; };
// coste(i): segundos por fotograma según el paso
const run = (a, cost, s) => { let t = 0; while (t < s) { const d = cost(a.pace.i); a.pace.frame(d); t += d; } };
{ const a = app(1); run(a, () => 1 / 60, 30); assert.equal(a.pace.i, 0, 'si va bien no toca nada'); }
{ const a = app(1); run(a, i => [.034, .029, .02, .0168, .0166, .0166, .0166][i], 60); assert(a.pace.i >= 2 && a.pace.i <= 3, 'baja lo justo ' + a.pace.i); assert.equal(a.re, 0); const n = a.pace.i; run(a, i => [.034, .029, .02, .0168, .0166, .0166, .0166][i], 60); assert(Math.abs(a.pace.i - n) <= 1, 'no oscila'); }
{ const a = app(1); run(a, () => 1 / 30, 60); assert.equal(a.pace.i, 0, 'ahorro de batería a 30: no sacrifica imagen'); }
{ const a = app(1); run(a, () => .06, 60); assert.equal(a.pace.i, 6); assert.equal(a.re, 0, 'nunca rehace el mundo pescando'); a.screen = 'menu'; a.pace.frame(.06); assert.equal(a.re, 1); assert.equal(a.pace.q, 0); assert.equal(new Pace(a).q, 0, 'lo recuerda'); }
{ const a = app(1); a.store.s.settings.quality = '1'; run(a, () => .06, 30); assert.equal(a.pace.scale, 1, 'calidad elegida a mano: se respeta'); }
// Variedad: no repite, y tras una mala racha pica algo bueno
{ const o = {}, eq = { rod: 'ribera', reel: 'roble', line: 'nailon', lure: 'lombriz' }; let rep = 0, last = '', dry = 0, worst = 0; for (let i = 0; i < 6000; i++) { const s = pickSpecies({ ...o, zone: 'lago', when: 'dia', weather: 'sol', luck: 0, lure: 'lombriz', equip: eq }); note(o, s); if (s.id === last) rep++; last = s.id; dry = s.rarity > 1 ? 0 : dry + 1; worst = Math.max(worst, dry); } assert(rep / 6000 < .1, 'repite ' + rep); assert(worst <= 9, 'racha ' + worst); }
// Saltos y recogida con reglas claras; el depredador, solo en solitario
{ const st = new Store({ getItem: () => null, setItem() {} }); st.s.tutorial = true; const mk = (id, sent) => { const g = new Fishing(st); g.env = { zone: 'lago', when: 'dia', weather: 'sol' }; g.sp = speciesById[id]; if (sent) g.sent = { cm: 20, kg: .4, k: .2 }; g.hook(); return g; }; let n = 0; for (let i = 0; i < 2000; i++) { if (mk('perca').fight.thief) n++; assert(!mk('perca', true).fight.thief); } assert(n > 120 && n < 400, 'depredador ' + n); assert(!mk('carpa').fight.jumps); assert(mk('trucha').fight.jumps > 0);
  const g = mk('perca'); g.fight.thief = speciesById.pejelagarto; g.fight.stealT = .01; g.update(.02); assert.equal(g.fight.sp.id, 'pejelagarto'); assert.equal(g.fight.prey.id, 'perca'); assert.equal(g.fight.hits, 0); }
console.log('OK fluidez y variedad'); process.exit(0);
