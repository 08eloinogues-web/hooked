// Tesoros, reliquias, avistamientos y mejoras del mundo libre. Solo reglas, sin 3D.
import { OBJ, hash } from './market.js';

// Mejoras de explorador: se compran en el mercado y son para siempre.
export const UP = {
  nevera: { name: 'Nevera', ic: 'ice', lv: [['Nevera de barco', 'Caben 36 peces en vez de 24', 600], ['Cámara frigorífica', 'Caben 48 peces', 1800]] },
  motor: { name: 'Motor', ic: 'boat', lv: [['Motor afinado', 'Navegas un 25 % más rápido', 800], ['Motor de carreras', 'Navegas un 50 % más rápido', 2400]] },
  pala: { name: 'Pala', ic: 'spade', lv: [['Pala de hierro', 'Desentierras los tesoros en la mitad de tiempo y con un 25 % más de monedas', 700]] },
  catalejo: { name: 'Catalejo', ic: 'glass', lv: [['Catalejo de latón', 'Ves en el minimapa los objetos de la isla desde más lejos y te cruzas con más sorpresas en el mar', 900]] },
  detector: { name: 'Detector', ic: 'radar', lv: [['Detector de metales', 'Te dice a cuántos metros está el tesoro y pita más deprisa al acercarte', 1200]] },
  gafas: { g: 'pesca', name: 'Gafas de buceo', ic: 'mask', lv: [['Gafas de buceo', 'Te sumerges a mirar el fondo: hay peces, perlas y monedas. 40 segundos de aire', 500], ['Botella de aire', 'Casi dos minutos bajo el agua', 1600]] },
  arpon: { g: 'pesca', name: 'Arpón', ic: 'spear', lv: [['Arpón', 'Pesca submarina: apunta y dispara bajo el agua. Necesitas las gafas', 600], ['Arpón de acero', 'La mitad más de fuerza, para peces grandes y tiburones', 1500]] },
  red: { g: 'pesca', name: 'Red', ic: 'net', lv: [['Red de lanzar', 'Lánzala, espera a que entren peces y recógela antes de que escapen. Hasta 4', 450], ['Red grande', 'Hasta 7 peces de una vez', 1300]] },
  nasas: { g: 'pesca', name: 'Nasas', ic: 'trap', lv: [['Dos nasas', 'Déjalas en el mar desde la barca y vuelve en 4 minutos: cangrejos, pulpos y langostas', 400], ['Cuatro nasas', 'El doble de marisco', 1100]] },
  curri: { g: 'pesca', name: 'Curricán', ic: 'troll', lv: [['Curricán', 'Un señuelo que arrastras mientras navegas. Pican peces más grandes', 700]] },
  pistola: { g: 'armas', name: 'Pistola', ic: 'gun', base: ['Pistola de marinero', 'Ya la llevas encima'], lv: [['Pistola calibrada', 'Hace un 40 % más de daño', 500], ['Pistola de capitán', 'Hace el doble de daño que la primera', 1400]] },
  escopeta: { g: 'armas', name: 'Escopeta', ic: 'gun', lv: [['Escopeta', 'Muchísimo daño de cerca. Dos cartuchos', 1500], ['Escopeta de cazador', 'Un 40 % más de daño', 2800]] },
  rifle: { g: 'armas', name: 'Rifle', ic: 'gun', lv: [['Rifle', 'Alcanza a 55 metros, antes de que te vean', 2200], ['Rifle de precisión', 'Un 40 % más de daño', 3800]] },
};
// Una pieza distinta en cada tesoro hasta completar la colección.
export const RELICS = { brujula: 'Brújula del capitán', catalejo: 'Catalejo de nácar', anillo: 'Anillo con rubí', mascara: 'Máscara de jade', daga: 'Daga de coral', copa: 'Copa de plata', reloj: 'Reloj de arena', idolo: 'Pez de oro macizo', campana: 'Campana del naufragio', corona: 'Corona oxidada', caracola: 'Caracola tallada', diario: 'Diario de la expedición' };
export const SIGHT = { delfines: ['Delfines', 'Saltan junto a la barca cuando navegas'], ballena: ['Ballena jorobada', 'Sale a respirar lejos de la costa'], banco: ['Banco de peces', 'Las gaviotas marcan dónde está'], barriles: ['Restos de un naufragio', 'Barriles flotando a la deriva'], tormenta: ['Tormenta', 'Con ella salen los peces más raros'] };
const WHERE = ['palma', 'puerto', 'pinos', 'raices', 'cristal', 'nevada', 'fragua'], DONE = { coins: 2000, gems: 20 };

export const levelOf = (s, id) => s.libre.mej[id] || 0;
const VEL = { zodiac: 1.2, lancha: 1.6, pesquero: 1.1 };
export const seaOf = s => 12.5 * (1 + levelOf(s, 'motor') * .25) * (VEL[s.libre.bar?.sel] || 1);

const num = (x, a, b) => Math.max(a, Math.min(b, Math.floor(+x || 0))), keys = (r, T) => Array.isArray(r) ? [...new Set(r.filter(k => typeof k === 'string' && Object.hasOwn(T, k)))] : [];
export const freshQuest = () => ({ mej: {}, mapa: null, mapas: 0, tes: 0, rel: [], av: [] });
export function cleanQuest(r) {
  const q = freshQuest(); if (!r || typeof r !== 'object') return q; if (r.mej && typeof r.mej === 'object') for (const k in UP) { const n = num(r.mej[k], 0, UP[k].lv.length); if (n) q.mej[k] = n; }
  if (r.mapa && WHERE.includes(r.mapa.isla)) q.mapa = { isla: r.mapa.isla, u: num(r.mapa.u, 0, 1e9) }; q.mapas = num(r.mapas, 0, 99); q.tes = num(r.tes, 0, 1e6); q.rel = keys(r.rel, RELICS); q.av = keys(r.av, SIGHT); return q;
}
export const Quest = {
  // El primero cae en una isla cercana; los demás van rotando sin repetir la anterior.
  open(s, seed = Math.random()) { const b = s.libre; if (b.mapa || !b.mapas) return null; b.mapas--; const L = b.tes ? WHERE.filter(i => i !== b.last) : ['puerto']; return b.mapa = { isla: L[Math.floor(seed * L.length) % L.length], u: Math.floor((seed * 7919 % 1) * 1e9) }; },
  give(st, seed) { const b = st.s.libre; b.mapas++; const m = this.open(st.s, seed); st.commit(); return m; },
  prize(s) { const b = s.libre, u = hash('t' + b.mapa.u), left = Object.keys(RELICS).filter(k => !b.rel.includes(k)), extra = ['perla', 'moneda', 'cristal', 'obsidiana'][Math.floor(hash('o' + b.mapa.u) * 4)]; return { coins: Math.round((220 + Math.min(b.tes, 10) * 30 + u * 140) * (levelOf(s, 'pala') ? 1.25 : 1) / 5) * 5, gems: 1 + Math.floor(u * 3), obj: extra, rel: left.length ? left[Math.floor(hash('r' + b.mapa.u) * left.length)] : null }; },
  dig(st) {
    const s = st.s, b = s.libre; if (!b.mapa) return null; const p = this.prize(s); s.coins += p.coins; s.stats.earned += p.coins; s.gems += p.gems; st.track('coins', p.coins); b.bolsa[p.obj] = (b.bolsa[p.obj] || 0) + 1; b.tes++; p.n = b.tes; p.isla = b.mapa.isla; b.last = p.isla; b.mapa = null;
    if (p.rel) { b.rel.push(p.rel); if (b.rel.length === Object.keys(RELICS).length) { p.full = DONE; s.coins += DONE.coins; s.gems += DONE.gems; } } p.next = this.open(s, hash('n' + b.tes + p.coins)); st.commit(); return p;
  },
  sight(st, id) { const b = st.s.libre; if (b.av.includes(id)) return 0; b.av.push(id); st.s.coins += 80; st.commit(); return 80; },
  // Lo que hay dentro de un barril. r y r2 van de 0 a 1.
  barrel(st, r, r2) { const s = st.s, b = s.libre; if (r < .22) { this.give(st, r2); return { mapa: true }; } if (r < .6) { const L = ['madera', 'botella', 'coco', 'moneda', 'perla'], k = L[Math.floor(r2 ** 1.4 * L.length)]; b.bolsa[k] = (b.bolsa[k] || 0) + 1; st.commit(); return { obj: k, name: OBJ[k].name }; } const c = 30 + Math.round(r2 * 14) * 5; s.coins += c; s.stats.earned += c; st.track('coins', c); st.commit(); return { coins: c }; },
  buy(st, id) { const s = st.s, L = UP[id]?.lv, n = levelOf(s, id); if (!L || n >= L.length || s.coins < L[n][2]) return false; s.coins -= L[n][2]; s.libre.mej[id] = n + 1; st.commit(); return true; },
};
