// Armas, animales, botín, barcas y artes de pesca del mundo libre. Solo reglas, sin 3D.
import { OBJ, hash } from './market.js';
import { levelOf } from './quest.js';

// dmg por nivel · cad: segundos entre disparos · mag: cargador · rel: recarga · alc: alcance (m) · n: perdigones
export const WEAP = {
  pistola: { name: 'Pistola', dmg: [10, 14, 20], cad: .36, mag: 8, rel: 1.2, alc: 26, n: 1, free: true },
  escopeta: { name: 'Escopeta', dmg: [0, 54, 76], cad: .85, mag: 2, rel: 1.5, alc: 13, n: 7 },
  rifle: { name: 'Rifle', dmg: [0, 46, 66], cad: .95, mag: 5, rel: 1.8, alc: 55, n: 1 },
  arpon: { name: 'Arpón', dmg: [0, 34, 52], cad: 1.1, mag: 1, rel: 1.1, alc: 15, n: 1, sea: true },
};
export const hasWeap = (s, k) => !!WEAP[k] && (WEAP[k].free || levelOf(s, k) > 0);
export const dmgOf = (s, k) => WEAP[k].dmg[levelOf(s, k)];
// Los perdigones pierden fuerza con la distancia; bala y arpón, no.
export const hitOf = (s, k, d, m = null) => { const a = AMMO[k]?.[m], w = statOf(s, k); return Math.round(dmgOf(s, k) * (a?.mul || 1) * (k === 'escopeta' && !a?.slug ? Math.max(.3, 1 - Math.max(0, d - w.junto) / 13) : 1)); };

// Munición especial: se compra por cajas y se gasta. La normal es gratis y no se acaba.
// mul: daño · fuego: quema durante unos segundos · pasa: atraviesa · quieto: segundos paralizado · slug: bala única que no pierde fuerza
export const AMMO = {
  pistola: { hueca: { name: 'Punta hueca', text: 'Un 50 % más de daño', n: 24, cost: 120, mul: 1.5, c: '#d98a4e' }, fuego: { name: 'Incendiaria', text: 'Prende al animal y sigue quemando 3 segundos', n: 24, cost: 180, fuego: .28, c: '#ff5a2a' } },
  escopeta: { bala: { name: 'Bala única', text: 'Un solo proyectil: llega a 30 metros con toda su fuerza', n: 12, cost: 150, slug: true, alc: 30, c: '#c9ccd2' }, fuego: { name: 'Aliento de dragón', text: 'Una llamarada: quema a todo lo que tengas delante', n: 10, cost: 220, fuego: .22, pasa: true, c: '#ff5a2a' } },
  rifle: { perfo: { name: 'Perforante', text: 'Un 30 % más de daño y atraviesa: alcanza a los que haya detrás', n: 15, cost: 200, mul: 1.3, pasa: true, c: '#4aa3ff' }, sedante: { name: 'Dardo sedante', text: 'Deja al animal quieto 4 segundos', n: 10, cost: 240, quieto: 4, c: '#5fe08a' } },
  arpon: { triple: { name: 'Punta de tres dientes', text: 'Un 60 % más de daño, para peces grandes', n: 10, cost: 130, mul: 1.6, c: '#d9dee2' }, electro: { name: 'Punta eléctrica', text: 'Paraliza 4 segundos a tiburones y peces', n: 8, cost: 240, quieto: 4, mul: 1.2, c: '#7fd8ff' } },
};
// Complementos: se compran una vez, se ven puestos en el arma y son para siempre.
export const ACC = {
  pistola: { laser: { name: 'Puntero láser', text: 'Punto rojo donde vas a dar y el doble de críticos', cost: 650, crit: 2 }, clip: { name: 'Cargador rápido', text: 'Recargas las ocho balas de golpe: un 40 % más rápido', cost: 480, rel: .6 }, cachas: { name: 'Cachas de goma', text: 'La mitad de retroceso y disparas algo más deprisa', cost: 380, kick: .5, cad: .85 } },
  escopeta: { cartu: { name: 'Cartuchera de culata', text: 'Los cartuchos a mano: recargas un 40 % más rápido', cost: 550, rel: .6 }, choke: { name: 'Boca estranguladora', text: 'Los perdigones salen más juntos y llegan 5 metros más lejos', cost: 700, alc: 5, junto: 5 }, punto: { name: 'Mira de punto rojo', text: 'Apuntas más cerca y con el doble de críticos', cost: 750, zoom: .8, crit: 2 } },
  rifle: { visor: { name: 'Visor de 8 aumentos', text: 'Al apuntar ves el doble de cerca', cost: 950, zoom: .5 }, cargador: { name: 'Cargador de diez', text: 'Diez balas en vez de cinco', cost: 880, mag: 5 }, freno: { name: 'Freno de boca', text: 'La mitad de retroceso y disparas antes', cost: 620, kick: .5, cad: .8 } },
  arpon: { goma: { name: 'Goma doble', text: 'La varilla llega 7 metros más lejos', cost: 520, alc: 7 }, guante: { name: 'Tensor de carga', text: 'Recargas un 40 % más rápido', cost: 460, rel: .6 }, foco: { name: 'Foco submarino', text: 'Ilumina el fondo delante de ti, también de noche', cost: 600, luz: true } },
};
export const hasAcc = (s, k, a) => !!s.libre.acc?.[k]?.includes(a);
// Lo que de verdad rinde el arma con lo que lleva puesto.
export function statOf(s, k) { const W = WEAP[k], r = { cad: W.cad, mag: W.mag, rel: W.rel, alc: W.alc, kick: 1, crit: 1, zoom: 1, junto: 4, luz: false }; for (const a of s.libre.acc?.[k] || []) { const A = ACC[k][a]; for (const q of ['cad', 'rel', 'kick', 'crit', 'zoom']) if (A[q]) r[q] *= A[q]; for (const q of ['mag', 'alc', 'junto']) if (A[q]) r[q] += A[q]; if (A.luz) r.luz = true; } const m = AMMO[k][loaded(s, k)]; if (m?.alc) r.alc = Math.max(r.alc, m.alc); return r; }
// Munición puesta: null es la normal.
export const loaded = (s, k) => { const m = s.libre.car?.[k]; return m && s.libre.mun?.[k + '.' + m] > 0 ? m : null; };
export const roundsOf = (s, k, m) => s.libre.mun?.[k + '.' + m] || 0;

// hp, daño, velocidad (m/s), ve: a cuántos metros ataca, r: tamaño del choque, alto: altura de la barra, isl: islas, pie: [altura mínima, máxima] del terreno
export const BEASTS = {
  cangrejo: { name: 'Cangrejo rabioso', hp: 20, dmg: 5, v: 2.3, ve: 5, r: .4, alto: .75, coins: [8, 16], drop: ['pinza', .6], isl: ['puerto', 'palma'], pie: [.15, 1.6], n: 5 },
  cocotero: { name: 'Cangrejo cocotero', hp: 65, dmg: 11, v: 2.7, ve: 8, r: .75, alto: 1.35, coins: [20, 36], drop: ['pinza', 1], isl: ['palma'], pie: [.3, 6], n: 3 },
  cocodrilo: { name: 'Cocodrilo', hp: 95, dmg: 17, v: 3.4, ve: 9, r: .8, alto: 1.1, coins: [30, 52], drop: ['piel', .8], isl: ['raices'], pie: [.05, 3], n: 5 },
  jabali: { name: 'Jabalí', hp: 70, dmg: 13, v: 4.7, ve: 11, r: .55, alto: 1.35, coins: [24, 42], drop: ['colmillo', .8], isl: ['pinos'], pie: [.8, 26], n: 6 },
  lobo: { name: 'Lobo de las nieves', hp: 60, dmg: 12, v: 4.9, ve: 15, r: .5, alto: 1.35, coins: [26, 46], drop: ['colmillo', .8], isl: ['nevada'], pie: [.8, 30], n: 6 },
  salamandra: { name: 'Lagarto de fuego', hp: 100, dmg: 18, v: 3.9, ve: 11, r: .7, alto: 1.15, coins: [36, 62], drop: ['escama', .8], isl: ['fragua'], pie: [.5, 26], n: 6 },
  escorpion: { name: 'Escorpión de cristal', hp: 85, dmg: 17, v: 3.7, ve: 10, r: .75, alto: 1.7, coins: [36, 62], drop: ['aguijon', .8], isl: ['cristal'], pie: [.5, 24], n: 6 },
  tiburon: { name: 'Tiburón', hp: 105, dmg: 16, v: 4.3, ve: 13, r: .8, alto: .9, coins: [45, 80], drop: ['diente', 1], isl: [], sea: true, n: 1 },
};
export const JEFE = { hp: 4, dmg: 1.45, esc: 1.65, coins: 260, gems: 3 }; // uno por isla y día
const TROF = 10, PREMIO = [300, 3]; // cada diez animales del mismo tipo

// Barcas: vel y giro multiplican; carga: sitios de más en la nevera; largo y ancho para los choques.
export const FLOTA = {
  bote: { name: 'Tu barca de siempre', vel: 1, giro: 1, carga: 0, nasas: 0, len: 2.1, w: .8, cost: 0, text: 'Con ella empezaste. Sirve para todo.' },
  zodiac: { name: 'Neumática', vel: 1.2, giro: 1.45, carga: 0, nasas: 0, len: 2.1, w: .95, cost: 1600, text: 'Gira en un palmo. La mejor para los aros.' },
  lancha: { name: 'Lancha rápida', vel: 1.6, giro: 1.1, carga: 6, nasas: 0, len: 2.8, w: 1, cost: 4200, text: 'La más veloz del archipiélago.' },
  pesquero: { name: 'Pesquero', vel: 1.1, giro: .72, carga: 24, nasas: 2, len: 3.5, w: 1.35, cost: 6500, text: 'Lento de timón, pero carga el doble y lleva dos nasas más.' },
};
export const boatOf = s => FLOTA[s.libre.bar?.sel] || FLOTA.bote;
export const nasasMax = s => [0, 2, 4][levelOf(s, 'nasas')] + (levelOf(s, 'nasas') ? boatOf(s).nasas : 0);
export const NASA_MIN = 4, AIR = [18, 40, 110]; // minutos de espera · segundos de aire: a pulmón, con gafas y con botella

const isObj = o => o && typeof o === 'object' && !Array.isArray(o), num = (x, a, b) => Math.max(a, Math.min(b, +x || 0));
export const freshHunt = () => ({ arm: 'pistola', bar: { own: [], sel: 'bote' }, mon: {}, jef: { day: '', got: [] }, nas: [], acc: {}, mun: {}, car: {} });
export function cleanHunt(r) {
  const h = freshHunt(); if (!isObj(r)) return h; if (typeof r.arm === 'string' && Object.hasOwn(WEAP, r.arm) && !WEAP[r.arm].sea && (WEAP[r.arm].free || r.mej?.[r.arm] > 0)) h.arm = r.arm;
  if (isObj(r.bar)) { if (Array.isArray(r.bar.own)) h.bar.own = [...new Set(r.bar.own.filter(k => typeof k === 'string' && k !== 'bote' && Object.hasOwn(FLOTA, k)))]; if (h.bar.own.includes(r.bar.sel)) h.bar.sel = r.bar.sel; }
  if (isObj(r.mon)) for (const k in BEASTS) { const n = Math.floor(num(r.mon[k], 0, 1e6)); if (n) h.mon[k] = n; }
  if (isObj(r.jef) && Array.isArray(r.jef.got)) h.jef = { day: String(r.jef.day || '').slice(0, 20), got: r.jef.got.filter(x => typeof x === 'string').slice(0, 10) };
  const own = k => WEAP[k].free || r.mej?.[k] > 0; if (isObj(r.acc)) for (const k in ACC) if (own(k) && Array.isArray(r.acc[k])) { const l = [...new Set(r.acc[k].filter(a => typeof a === 'string' && Object.hasOwn(ACC[k], a)))]; if (l.length) h.acc[k] = l; }
  if (isObj(r.mun)) for (const k in AMMO) for (const m in AMMO[k]) { const n = Math.floor(num(r.mun[k + '.' + m], 0, 999)); if (n) h.mun[k + '.' + m] = n; }
  if (isObj(r.car)) for (const k in AMMO) if (h.mun[k + '.' + r.car[k]] && Object.hasOwn(AMMO[k], r.car[k])) h.car[k] = r.car[k];
  if (Array.isArray(r.nas)) h.nas = r.nas.filter(n => isObj(n) && isFinite(n.x) && isFinite(n.z)).slice(0, 6).map(n => ({ x: num(n.x, -560, 560), z: num(n.z, -560, 560), t: num(n.t, 0, Date.now()) })); return h;
}
export const Hunt = {
  bossUp(s, isla, day) { const j = s.libre.jef; return !(j.day === day && j.got.includes(isla)); },
  // Recompensa al vencer: monedas, un objeto quizá, y premio cada diez del mismo tipo.
  kill(st, k, { boss = false, isla = '', day = '', r = Math.random(), r2 = Math.random() } = {}) {
    const s = st.s, b = s.libre, B = BEASTS[k], c = boss ? JEFE.coins : Math.round(B.coins[0] + (B.coins[1] - B.coins[0]) * r), out = { coins: c, gems: boss ? JEFE.gems : 0, obj: boss || r2 < B.drop[1] ? B.drop[0] : null, n: boss ? 3 : 1 };
    if (boss) { if (b.jef.day !== day) b.jef = { day, got: [] }; b.jef.got.push(isla); } const n = b.mon[k] = (b.mon[k] || 0) + 1; if (n % TROF === 0) { out.trofeo = n; s.coins += PREMIO[0]; s.gems += PREMIO[1]; s.stats.earned += PREMIO[0]; } s.gems += out.gems; st.commit(); return out;
  },
  loot(st, q) { const s = st.s, b = s.libre; if (q.coins) { s.coins += q.coins; s.stats.earned += q.coins; st.track('coins', q.coins); } if (q.obj) b.bolsa[q.obj] = (b.bolsa[q.obj] || 0) + 1; st.commit(); return q.obj ? OBJ[q.obj].name : `${q.coins} monedas`; },
  arm(st, k) { if (!hasWeap(st.s, k) || WEAP[k].sea) return false; st.s.libre.arm = k; st.commit(); return true; },
  // Munición y complementos: hace falta tener el arma.
  buyAmmo(st, k, m) { const s = st.s, A = AMMO[k]?.[m], id = k + '.' + m; if (!A || !hasWeap(s, k) || s.coins < A.cost || roundsOf(s, k, m) + A.n > 999) return false; s.coins -= A.cost; s.libre.mun[id] = roundsOf(s, k, m) + A.n; if (!loaded(s, k)) s.libre.car[k] = m; st.commit(); return true; },
  buyAcc(st, k, a) { const s = st.s, A = ACC[k]?.[a]; if (!A || !hasWeap(s, k) || hasAcc(s, k, a) || s.coins < A.cost) return false; s.coins -= A.cost; (s.libre.acc[k] ||= []).push(a); st.commit(); return true; },
  load(st, k, m) { const s = st.s; if (!AMMO[k] || !hasWeap(s, k) || m && !roundsOf(s, k, m)) return false; if (m) s.libre.car[k] = m; else delete s.libre.car[k]; st.commit(); return true; },
  // Gasta una bala especial. Devuelve cuál era, o null si iba con la normal. Se guarda sin repintar.
  spend(st, k) { const b = st.s.libre, m = loaded(st.s, k); if (!m) return null; const id = k + '.' + m; if (--b.mun[id] <= 0) { delete b.mun[id]; delete b.car[k]; } st.save?.(); return m; },
  buyBoat(st, k) { const s = st.s, F = FLOTA[k], b = s.libre.bar; if (!F || !F.cost || b.own.includes(k) || s.coins < F.cost) return false; s.coins -= F.cost; b.own.push(k); b.sel = k; st.commit(); return true; },
  useBoat(st, k) { const b = st.s.libre.bar; if (k !== 'bote' && !b.own.includes(k)) return false; b.sel = k; st.commit(); return true; },
  // Nasas: se echan, esperan unos minutos (también con el juego cerrado) y traen marisco.
  setTrap(st, x, z, now = Date.now()) { const b = st.s.libre; if (b.nas.length >= nasasMax(st.s)) return false; b.nas.push({ x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, t: now }); st.commit(); return true; },
  trapLeft: (n, now = Date.now()) => Math.max(0, NASA_MIN * 60 - (now - n.t) / 1000),
  pullTrap(st, n, now = Date.now()) { const b = st.s.libre, i = b.nas.indexOf(n); if (i < 0 || this.trapLeft(n, now) > 0) return null; const L = ['cangrejo', 'cangrejo', 'pulpo', 'cangrejo', 'langosta'], u = n.x * 7.13 + n.z * 3.71 + n.t, k = 1 + Math.floor(hash('n' + u) * 3), out = Array.from({ length: k }, (_, j) => L[Math.floor(hash(j + 'm' + u) * L.length)]); b.nas.splice(i, 1); for (const o of out) b.bolsa[o] = (b.bolsa[o] || 0) + 1; st.commit(); return out; },
};
