import { slotOf } from '../../shared/taxonomy'
import type { Wearable } from '../../shared/types'
/** Añade o quita una prenda respetando los huecos del conjunto. */
export function swapIn<T extends Wearable>(items: T[], g: T): T[] {
  if (items.some((i) => i.id === g.id)) return items.filter((i) => i.id !== g.id); const s = slotOf(g.category)
  const kept = items.filter((i) => { const x = slotOf(i.category); return s === 'accessory' || (x !== s && !(s === 'onepiece' && ['top', 'bottom'].includes(x)) && !(x === 'onepiece' && ['top', 'bottom'].includes(s))) })
  const acc = kept.filter((i) => slotOf(i.category) === 'accessory'); return [...(s === 'accessory' && acc.length > 1 ? kept.filter((i) => i !== acc[0]) : kept), g]
}
