// Partidas de antes de la 3.13: devuelve en monedas lo que valía cuanto se tenía en el mundo libre, que ya no existe.
const OBJ = { concha: 14, estrella: 24, madera: 18, coco: 20, seta: 26, cristal: 90, obsidiana: 80, botella: 75, perla: 160, moneda: 130, cofre: 420, cangrejo: 38, pulpo: 85, langosta: 130, pinza: 22, colmillo: 48, piel: 65, escama: 72, aguijon: 78, diente: 90 };
const UP = { nevera: [600, 1800], motor: [800, 2400], pala: [700], catalejo: [900], detector: [1200], gafas: [500, 1600], arpon: [600, 1500], red: [450, 1300], nasas: [400, 1100], curri: [700], pistola: [500, 1400], escopeta: [1500, 2800], rifle: [2200, 3800] };
const ACC = { pistola: { laser: 650, clip: 480, cachas: 380 }, escopeta: { cartu: 550, choke: 700, punto: 750 }, rifle: { visor: 950, cargador: 880, freno: 620 }, arpon: { goma: 520, guante: 460, foco: 600 } };
const AMMO = { 'pistola.hueca': 5, 'pistola.fuego': 7.5, 'escopeta.bala': 12.5, 'escopeta.fuego': 22, 'rifle.perfo': 13.4, 'rifle.sedante': 24, 'arpon.triple': 13, 'arpon.electro': 30 };
const BOATS = { zodiac: 1600, lancha: 4200, pesquero: 6500 };
const obj = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {}, arr = a => Array.isArray(a) ? a : [], num = (x, b) => Math.max(0, Math.min(b, +x || 0)), get = (T, k) => Object.hasOwn(T, k) ? T[k] : 0;
export function settle(r) {
  r = obj(r); let c = 0; for (const f of arr(r.nevera).slice(0, 96)) c += num(f?.val, 2e5); for (const [k, n] of Object.entries(obj(r.bolsa))) c += get(OBJ, k) * Math.floor(num(n, 999));
  for (const [k, n] of Object.entries(obj(r.mej))) for (const v of (get(UP, k) || []).slice(0, Math.floor(num(n, 9)))) c += v; for (const [k, l] of Object.entries(obj(r.acc))) for (const a of new Set(arr(l))) c += get(get(ACC, k) || {}, a);
  for (const [k, n] of Object.entries(obj(r.mun))) c += get(AMMO, k) * Math.floor(num(n, 999)); for (const k of new Set(arr(obj(r.bar).own))) c += get(BOATS, k); return Math.round(c);
}
