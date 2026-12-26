// Personalización y cabaña: catálogo, validación y paquete corto para la red. Sin 3D: también lo usa el servidor.
// Todo es estético. La opción 0 es siempre la de serie, gratis; las demás se compran una vez. Los colores son libres.
import { speciesById } from './data.js';
import { VARIANTS, splitFish } from './variants.js';

export const COLORS = [['Original', null], ['Rojo', '#c8322c'], ['Naranja', '#ee7a26'], ['Amarillo', '#f4c430'], ['Lima', '#9ccc3c'], ['Verde', '#2f7d46'], ['Menta', '#2ee6a6'], ['Turquesa', '#1fb5c4'], ['Azul', '#2f74d0'], ['Marino', '#1c2f55'], ['Morado', '#7a46c4'], ['Rosa', '#f07fb0'], ['Marrón', '#7a4a2c'], ['Arena', '#d8bd8a'], ['Blanco', '#f2f4f3'], ['Gris', '#7d8790'], ['Negro', '#1a1d22']];
export const SKINS = [['Original', null], ['Muy clara', '#f6d7bd'], ['Clara', '#e8b98e'], ['Media', '#c98d68'], ['Morena', '#a06a44'], ['Oscura', '#6e452c'], ['Muy oscura', '#432a1c']];
export const HAIRS = [['Original', null], ['Negro', '#14100e'], ['Castaño', '#4a2e1c'], ['Rubio', '#d8ae5c'], ['Pelirrojo', '#b5522c'], ['Canoso', '#b8bcc0'], ['Blanco', '#eef0f0'], ['Azul', '#3f86d8'], ['Rosa', '#e870a8'], ['Verde', '#4fae62']];
const O = (name, coins = 0, gems = 0, col = null) => ({ name, coins, gems, col }), W = (name, how) => ({ ...O(name), how }); // how: no se vende, se consigue
const opt = (k, name, opts, color) => ({ k, name, opts, color }), pal = (k, name, colors = COLORS) => ({ k, name, colors });
export const GROUPS = {
  persona: [
    opt('se', 'Cuerpo', [O('Hombre'), O('Mujer')]), pal('pi', 'Piel', SKINS), pal('pe', 'Pelo', HAIRS),
    opt('pl', 'Peinado', [O('Original'), O('Corto'), O('Melena'), O('Coleta'), O('Trenza'), O('Moño')]),
    opt('ba', 'Barba', [O('Original'), O('Sin barba'), O('Barba corta'), O('Barba larga'), O('Bigote')]),
    opt('go', 'Gorra', [O('De pescador'), O('Gorra', 250), O('Gorro de lana', 300), O('Sombrero de paja', 600), O('Gorra de capitán', 2500), O('Sin gorra'), W('Sueste de temporal', 'Sale en la séptima caja del muelle')], 'goc'),
    opt('ch', 'Chaqueta', [O('Jersey'), O('Chaleco de pesca', 400), O('Marinera', 500), O('Chubasquero', 900), O('Plumífero', 1400)], 'chc'),
    opt('pa', 'Pantalón', [O('Largo'), O('Corto', 200), O('Peto', 700)], 'pac'),
    opt('bo', 'Botas', [O('De cuero'), O('De agua', 250), O('Zapatillas', 350)], 'boc'),
    opt('ac', 'Accesorio', [O('Ninguno'), O('Gafas de sol', 500), O('Bufanda', 450), O('Parche pirata', 1200), O('Mochila', 800), O('Cadena de oro', 3000, 5), O('Pendientes de perla', 600)]),
  ],
  barca: [
    pal('cs', 'Casco'), pal('fr', 'Franja'),
    opt('mo', 'Motor', [O('Remos'), O('Clásico', 1200), O('Fueraborda', 3500), O('Doble turbo', 12000, 10)], 'moc'),
    opt('lu', 'Luces', [O('Ninguna'), O('Farol', 500), O('Guirnalda', 1500), O('Neón', 6000, 8)], 'luc'),
    opt('vi', 'Vinilo', [O('Ninguno'), O('Olas', 600), O('Rayas', 600), O('Llamas', 1800), O('Tiburón', 2600), O('Estrellas', 1500)], 'vic'),
    opt('de', 'Decoración', [O('Ninguna'), O('Bandera pirata', 900), O('Flotadores', 500), O('Patito de goma', 700), O('Mascarón de pez', 4000, 5)]),
  ],
  cana: [
    opt('di', 'Diseño', [O('Original'), O('Bandas', 500), O('Espiral', 900), O('Camuflaje', 1200), O('Escamas', 2200), O('Estrellas', 3000, 3)], 'dic'),
    opt('ma', 'Material', [O('Original'), O('Carbono', 1500), O('Madera noble', 1000), O('Acero', 1800), O('Cristal', 9000, 10)]),
    opt('aca', 'Acabado', [O('De serie'), O('Mate', 300), O('Cromado', 2000), O('Perlado', 2600), O('Neón', 7000, 8)]),
    pal('em', 'Empuñadura'),
  ],
  casa: [
    opt('ca_p', 'Paredes', [O('Troncos'), O('Tablas claras', 800), O('Azul marino', 1200), O('Verde bosque', 1200), O('Piedra', 3500)]),
    opt('ca_a', 'Alfombra', [O('Sin alfombra'), O('Roja', 300), O('Azul', 300), O('Con pez', 900), O('De piel', 1600)]),
    opt('ca_s', 'Sillón', [O('Taburete'), O('Mecedora', 700), O('Sillón de cuero', 1800), O('Sofá', 2800), O('Trono de capitán', 15000, 15)]),
    opt('ca_m', 'Mesa', [O('Barril'), O('Mesa de madera', 600), O('Mesa de mapas', 2200), O('Mesa de señuelos', 1600)]),
    opt('ca_f', 'Fuego', [O('Sin fuego'), O('Estufa', 1500), O('Chimenea', 4500)]),
    opt('ca_l', 'Luz', [O('Bombilla'), O('Farol marinero', 500), O('Lámpara de timón', 2400), O('Guirnaldas', 1300)]),
    opt('ca_q', 'Acuario', [O('Pequeño (3 peces)'), O('Mediano (6 peces)', 3000), O('Grande (10 peces)', 12000, 10)]),
    opt('ca_d', 'Fondo del acuario', [O('Plantas'), O('Castillo', 900), O('Cofre del tesoro', 1600), O('Barco hundido', 3200), O('Coral', 2400)]),
  ],
};
export const TANK = [3, 6, 10], TROPHIES = 6, PHOTOS = 3;
const ALL = Object.entries(GROUPS).flatMap(([g, l]) => l.map(p => ({ ...p, g })));
export const partOf = Object.fromEntries(ALL.map(p => [p.k, p]));
// Claves de color asociadas a una pieza (goc, chc…).
const SUB = Object.fromEntries(ALL.filter(p => p.color).map(p => [p.color, COLORS])), sizeOf = k => partOf[k] ? (partOf[k].opts || partOf[k].colors).length : SUB[k]?.length || 0;
const LATE = ['se', 'pl'], NET = [...ALL.filter(p => p.g !== 'casa' && !LATE.includes(p.k)).flatMap(p => p.color ? [p.k, p.color] : [p.k]), ...LATE], KEYS = [...NET, ...ALL.filter(p => p.g === 'casa').map(p => p.k)];
const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
export function cleanStyle(o) { const r = {}; if (isObj(o)) for (const k of KEYS) { const v = o[k]; if (Number.isInteger(v) && v > 0 && v < sizeOf(k)) r[k] = v; } return r; }
export const cleanOwn = a => Array.isArray(a) ? [...new Set(a.filter(x => { const [k, i] = String(x).split('.'), p = partOf[k]?.opts?.[+i]; return typeof x === 'string' && p && x === `${k}.${+i}`; }))] : [];
export const owns = (s, k, i) => { const p = partOf[k]?.opts; return !p || !!p[i] && (!p[i].coins && !p[i].gems && !p[i].how || s.own.includes(`${k}.${i}`)); };
// Una partida solo puede llevar puesto lo que tiene.
export const legalStyle = s => { const r = cleanStyle(s.style); for (const k in r) if (partOf[k]?.opts && !owns(s, k, r[k])) delete r[k]; return r; };
export const packLook = st => NET.map(k => (st?.[k] || 0).toString(36)).join('').replace(/0+$/, '');
export const cleanLook = t => typeof t === 'string' && t.length <= NET.length && /^[0-9a-z]*$/.test(t) ? packLook(cleanStyle(Object.fromEntries([...t].map((c, i) => [NET[i], parseInt(c, 36)])))) : '';
export const readLook = t => cleanStyle(Object.fromEntries([...cleanLook(t)].map((c, i) => [NET[i], parseInt(c, 36)])));
export const hexOf = (st, k) => (partOf[k]?.colors || SUB[k])?.[st?.[k] || 0]?.[1] || null;

// Cabaña: peces expuestos. Cada pieza es «especie» o «especie:variante» y tiene que estar pescada.
export const hasFish = (s, id) => { const [b, v] = splitFish(id); return v ? !!s.vars[id] : !!s.fish[b]; };
export const caughtList = s => [...Object.keys(s.vars), ...Object.keys(s.fish)];
export function cleanHouse(c, s) { const L = (a, n) => { const l = (Array.isArray(a) ? a : []).slice(0, n).map(x => typeof x === 'string' && hasFish(s, x) ? x : null); while (l.length < n) l.push(null); return l; }; return { tro: L(c?.tro, TROPHIES), fot: L(c?.fot, PHOTOS), aq: (Array.isArray(c?.aq) ? c.aq : []).filter(x => typeof x === 'string' && hasFish(s, x)).slice(0, TANK[s.style.ca_q || 0]) }; }
const worth = (s, id) => { const [b, v] = splitFish(id); return speciesById[b].rarity * 10 + (v ? { gigante: 12, albino: 18, cromatico: 25, mitico: 60 }[v] : 0) + Math.min(9, Math.log10(1 + (v ? s.vars[id].kg : s.fish[b].kg)) * 2.2); };
export const nameOf = id => { const [b, v] = splitFish(id); return speciesById[b].name + (v ? ` · ${VARIANTS[v].name}` : ''); };
export const bestFish = (s, n, all) => { const seen = new Set(); return caughtList(s).sort((a, b) => worth(s, b) - worth(s, a)).filter(id => { const b = splitFish(id)[0]; return all || !seen.has(b) && seen.add(b); }).slice(0, n); };
