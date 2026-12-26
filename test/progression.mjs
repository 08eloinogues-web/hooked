import assert from 'node:assert'; import { Store, sanitize } from '../js/state.js'; import { Fishing } from '../js/fishing.js'; import { SPECIES, GEAR, ZONES, currentEvent, gearById } from '../js/data.js';
const mem = () => { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; };
const real = globalThis.setTimeout; globalThis.setTimeout = () => 0;
// jugador simulado: pulsa en la zona con error humano
function play(st, zone, skill, max = 1) { const g = new Fishing(st); g.env = { zone, when: 'dia', weather: 'sol' }; g.start(); let time = 0, casts = 0, react = 0; const dt = 1 / 60; let res = null;
  while (casts < max || g.state !== 'aim') { if (g.state === 'aim') { g.press(); casts++; } g.update(dt); time += dt;
    if (g.state === 'bite' && g.t > 0.45) g.press(); if (g.state === 'fight') { const f = g.fight; react -= dt; const err = (Math.random() - .5) * skill * f.speed; if (react <= 0 && !(f.jump > 0) && Math.abs(f.pos + err - f.zoneC) < f.zoneW * .3) { g.press(); react = .45; } }
    if (g.state === 'result' || g.state === 'lost') { res = g.state; if (g.state === 'lost') g.t = 1; g.start(); } if (time > 1e5) throw 'loop'; } return { time, res }; }
for (const skill of [+process.argv[2]]) { const st = new Store(mem()); let t = 0, n = 0, seen = ''; const buyOrder = GEAR.filter(g => g.price).sort((a, b) => a.price - b.price); while (n < 500 && st.s.zones.length < 5) { t += play(st, st.s.zone, skill).time + 9; n++; st.s.daily.list.forEach((_, i) => st.claimDaily(i)); st.claimBonus();
    for (const z of ZONES) if (st.unlockZone(z.id)) { st.s.zone = z.id; console.log(`skill ${skill} ${z.id} lance ${n} min ${(t / 60).toFixed(0)} nivel ${st.s.level} capt ${st.s.stats.caught} perd ${st.s.stats.lost}`); }
    const nz = ZONES.find(z => !st.s.zones.includes(z.id)); const reserve = nz && st.s.level >= nz.level ? nz.cost : 0; for (const g of buyOrder) { if (g.price && !st.s.gear[g.id] && st.s.coins - reserve > g.price) st.buy(g.id); } for (const e of Object.values(st.s.equip)) if (e && st.s.coins - reserve > 1500) st.upgrade(e); if (n % 100 === 0) seen += ` ${n}:${Object.keys(st.s.fish).length}`; } console.log('especies', seen, 'nivel', st.s.level, 'monedas', st.s.coins, 'rarezas', st.s.stats.byRarity.join('/'), 'perd', st.s.stats.lost); }
console.log('OK');
