import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import catalog from '../../shared/catalog.json'
import { CAT, slotOf } from '../../shared/taxonomy'
import type { Garment, Look, Product, ShapeId, Wearable } from '../../shared/types'
import { KIND_LABEL } from '../../shared/engine/looks'
import { blobUrl } from '../lib/api'
import { Icon } from './icons'
import { ease, Meter } from './kit'

const LIGHT: Partial<Record<ShapeId, string>> = { tee: 'tee-blanca', tank: 'd-tank-blanco', shirt: 'camisa-blanca', shirt_over: 'd-camisa-lino', sweat: 'd-sudadera-cruda', knit: 'd-punto-crudo', turtle: 'd-cuello-gris', tee_over: 'd-tee-arena', wide: 'd-pantalon-crudo', shorts: 'd-short-arena', sneaker: 'zapatilla-blanca' }
export const moldImage = (s: ShapeId) => `./img/p/${LIGHT[s] ?? `m-${s}`}.webp`
type Any = Wearable & Partial<Pick<Garment, 'imageId'>> & Partial<Pick<Product, 'imageUrl' | 'source'>> & { sampleKey?: string | null }
export function useGarmentSrc(g: Any, n = 0): { src: string | null; photo: boolean; loading: boolean } {
  const path = g.imageId ? `/images/${g.imageId}` : g.imageUrl && g.source === 'verificado' ? `/products/${g.id}/image${n ? `?n=${n}` : ''}` : null; const [u, setU] = useState<{ p: string; src: string | null } | null>(null)
  useEffect(() => { if (!path) return; let ok = true; blobUrl(path).then((src) => ok && setU({ p: path, src }), () => ok && setU({ p: path, src: null })); return () => { ok = false } }, [path])
  if (path && !(u?.p === path && !u.src)) return { src: u?.p === path ? u.src : null, photo: true, loading: u?.p !== path }
  return { src: g.sampleKey ? `./img/p/${g.sampleKey}.webp` : null, photo: false, loading: false }
}
/** Imagen de una prenda: foto propia, fotografía de catálogo o molde teñido con su color. */
export function GarmentImage({ g, className = '', eager, n = 0 }: { g: Any; className?: string; eager?: boolean; n?: number }) {
  const { src, photo, loading } = useGarmentSrc(g, n); const alt = g.name
  if (loading) return <div className={`shimmer rounded-lg ${className}`} />
  if (src) return <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} className={`h-full w-full object-contain ${photo ? 'rounded-lg' : ''} ${g.source === 'verificado' || (photo && 'origin' in g && g.origin === 'compra') ? 'mix-blend-multiply' : ''} ${className}`} />
  const m = g.shape ? moldImage(g.shape) : null; if (!m) return <div className={`grid h-full w-full place-items-center ${className}`} role="img" aria-label={alt}><span className="grid size-20 place-items-center rounded-full" style={{ background: g.color }}><Icon n="armario" className="text-white mix-blend-difference" /></span></div>
  const mask = { maskImage: `url(${m})`, WebkitMaskImage: `url(${m})`, maskSize: 'contain', WebkitMaskSize: 'contain', maskRepeat: 'no-repeat', WebkitMaskRepeat: 'no-repeat', maskPosition: 'center', WebkitMaskPosition: 'center' } as const
  return <div role="img" aria-label={alt} className={`relative isolate h-full w-full ${className}`}><div className="absolute inset-0" style={{ background: g.color, ...mask }} /><img src={m} alt="" loading="lazy" draggable={false} className="absolute inset-0 h-full w-full object-contain mix-blend-multiply" style={{ filter: 'grayscale(1) brightness(1.12) contrast(1.25)' }} /></div>
}
const BOX: Record<string, Record<string, string>> = {
  abrigo: { outer: 'left-[1%] top-[3%] w-[62%] h-[70%]', top: 'right-[4%] top-[3%] w-[50%] h-[42%]', onepiece: 'right-[4%] top-[3%] w-[46%] h-[74%]', bottom: 'right-[4%] top-[33%] w-[44%] h-[62%]', shoes: 'left-[9%] bottom-[2%] w-[37%] h-[24%]', a0: 'left-[43%] bottom-[2%] w-[20%] h-[21%]', a1: 'right-[1%] bottom-[2%] w-[13%] h-[21%]' },
  base: { top: 'left-[2%] top-[3%] w-[64%] h-[60%]', onepiece: 'left-[10%] top-[3%] w-[54%] h-[84%]', bottom: 'right-[3%] top-[15%] w-[48%] h-[80%]', shoes: 'left-[5%] bottom-[2%] w-[36%] h-[28%]', a0: 'left-[40%] bottom-[3%] w-[22%] h-[25%]', a1: 'right-[1%] bottom-[2%] w-[13%] h-[20%]' },
}
/** Composición editorial de un conjunto a partir de sus prendas. */
export function LookBoard({ items, className = '', bg = '#E7E1D6', eager }: { items: Any[]; className?: string; bg?: string; eager?: boolean }) {
  const B = BOX[items.some((i) => slotOf(i.category) === 'outer') ? 'abrigo' : 'base']!; let a = 0; const z: Record<string, number> = { bottom: 1, top: 2, onepiece: 2, outer: 3, shoes: 4, accessory: 5 }
  return <div className={`relative isolate overflow-hidden ${className}`} style={{ background: bg }}>{items.map((g, i) => { const s = slotOf(g.category); const pos = s === 'accessory' ? B[`a${a++}`] : B[s]; if (!pos) return null; return <motion.div key={g.id} layout="position" className={`absolute ${pos}`} style={{ zIndex: z[s], filter: 'drop-shadow(0 14px 14px rgba(40,34,24,.20))' }} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease, delay: 0.05 * i }}><GarmentImage g={g} eager={eager} /></motion.div> })}</div>
}
export const GROUNDS = ['#E7E1D6', '#D9DBCB', '#DCD3C8', '#CFD3D0', '#E4D9CB']
export const groundFor = (id: string) => GROUNDS[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % GROUNDS.length]!
export const Scores = ({ look, dark }: { look: Look; dark?: boolean }) => <dl className="grid gap-4">{look.parts.map((p) => <div key={p.key}><div className="mb-1.5 flex items-baseline justify-between gap-4"><dt className="text-[13.5px] font-semibold">{p.label}</dt><dd className={`text-right text-[13px] ${dark ? 'text-white/60' : 'text-mute'}`}>{p.note}</dd></div><Meter v={p.value} dark={dark} /></div>)}</dl>
export const kindLabel = (k?: Look['kind']) => (k ? KIND_LABEL[k] : 'Conjunto')
export const sampleOf = (k: string) => (catalog as unknown as (Wearable & { key: string })[]).find((x) => x.key === k)
export const catLabel = (g: Wearable) => CAT[g.category].label
