// Ejemplares extraordinarios: cualquier especie puede salir en una de estas variantes. one = una de cada tantas capturas, sin suerte ni equipo especial.
export const VARIANTS = {
  gigante: { name: 'Gigante', plural: 'Gigantes', color: '#ff9a3c', one: 120, coins: 2, xp: 1.5, gems: 1, text: 'Un ejemplar de tamaño descomunal.' },
  albino: { name: 'Albino', plural: 'Albinos', color: '#ffe3ea', one: 240, coins: 3, xp: 2, gems: 2, text: 'Blanco, de ojos rojos. Muy poco frecuente.' },
  cromatico: { name: 'Cromático', plural: 'Cromáticos', color: '#5ff0ff', one: 400, coins: 4, xp: 2.5, gems: 3, text: 'Colores y dibujos que no se repiten en otra especie.' },
  mitico: { name: 'Aura mítica', plural: 'Auras míticas', color: '#ffd23c', one: 1200, coins: 8, xp: 4, gems: 8, text: 'Late con luz dorada y pelea como ninguno.' },
};
export const splitFish = id => { const [b, v] = String(id).split(':'); return [b, Object.hasOwn(VARIANTS, v ?? '') ? v : null]; };
export const fishKey = (id, v) => v ? `${id}:${v}` : id;
// Probabilidad de una variante: la suerte ayuda un poco; las piezas especiales (st[v], en %), muchísimo.
export const chance = (v, st, luck = st?.luck || 0) => (1 + Math.min(120, Math.max(0, luck)) / 150) * (1 + (st?.[v] || 0) / 100) / VARIANTS[v].one;
// Decide si el pez es especial y ajusta su tamaño.
export function rollVariant(z, luck = 0, rnd = Math.random, st = null) {
  let r = rnd();
  for (const v of ['mitico', 'cromatico', 'albino', 'gigante']) { r -= chance(v, st, luck); if (r < 0) return grow(z, v, rnd); } return z;
}
function grow(z, v, rnd) { const g = v === 'gigante' ? 1.3 + rnd() * .3 : v === 'mitico' ? 1.15 + rnd() * .2 : 1, kg = z.kg * g ** 2.4; return { ...z, v, cm: Math.round(z.cm * g), kg: kg < 10 ? +kg.toFixed(2) : +kg.toFixed(1), k: g > 1 ? 1 : z.k }; }
