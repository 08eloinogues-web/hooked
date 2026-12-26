// Sonidos calculados: válidos, sin saltos y ligeros. Y que cada efecto del juego tenga su sonido.
import assert from 'node:assert'; import fs from 'node:fs'; import { SOUNDS, SR, make, start, echo } from '../js/foley.js';
const src = fs.readFileSync(new URL('../js/audio.js', import.meta.url), 'utf8'), LOOP = ['drag', 'crank', 'strain', 'lap', 'brook', 'surf', 'wind', 'rain', 'deep', 'lava', 'crickets', 'cicada']; let ms = 0, worst = 0;
for (const n in SOUNDS) for (let i = 0; i < SOUNDS[n].n; i++) {
  const t = performance.now(), d = make(n, i); ms += performance.now() - t; let p = 0; for (const v of d) { assert(Number.isFinite(v), n); p = Math.max(p, Math.abs(v)); } assert(p > .25 && p <= 1.12, `${n} pico ${p}`); assert(src.includes(`'${n}'`) || new RegExp(`\\b${n}: \\[|on\\.${n} =`).test(src), `${n} no se usa`);
  if (LOOP.includes(n)) { let j = 0; for (let k = 1; k < d.length; k++) j = Math.max(j, Math.abs(d[k] - d[k - 1])); assert(Math.abs(d[0] - d.at(-1)) <= j, `${n}: salto en la costura`); } else assert(Math.abs(d.at(-1)) < .01, `${n} acaba de golpe`);
  const g = start(n, i); let r; do { const q = performance.now(); r = g.next(); worst = Math.max(worst, performance.now() - q); } while (!r.done);
}
for (const v of [0, 1]) for (const d of echo(!!v)) assert(d.every(Number.isFinite));
const cases = new Set([...src.matchAll(/case '(\w+)'/g)].map(m => m[1])); for (const f of fs.readdirSync(new URL('../js/', import.meta.url))) for (const m of fs.readFileSync(new URL('../js/' + f, import.meta.url), 'utf8').matchAll(/audio\.play\('(\w+)'/g)) assert(cases.has(m[1]), `${f}: ${m[1]}`);
for (const m of fs.readFileSync(new URL('../js/fishing.js', import.meta.url), 'utf8').matchAll(/this\.on\('(\w+)'/g)) assert(cases.has(m[1]) || ['state', 'fall', 'jump', 'steal', 'yank', 'give', 'spool', 'boot', 'saved', 'early'].includes(m[1]), m[1]);
assert(ms < 9000); console.log(`OK sonido: ${Object.keys(SOUNDS).length} sonidos, ${ms | 0} ms en total, tramo más largo ${worst.toFixed(0)} ms`);
