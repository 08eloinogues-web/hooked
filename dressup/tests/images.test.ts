import { existsSync } from 'node:fs'
import { expect, it } from 'vitest'
import { capsule, demoProducts } from '../server/catalog'
import { CATEGORIES } from '../shared/taxonomy'
import { moldImage } from '../src/ui/garments'
import type { ShapeId } from '../shared/types'
it('toda prenda de muestra y todo molde tienen su imagen', () => {
  const shapes = new Set<ShapeId>([...CATEGORIES.flatMap((c) => (c.shape ? [c.shape] : [])), ...demoProducts.flatMap((p) => (p.shape ? [p.shape] : [])), ...capsule('2027-01-01', () => 'x').flatMap((p) => (p.shape ? [p.shape] : []))])
  for (const s of shapes) expect([s, existsSync(moldImage(s).replace('./', 'public/'))]).toEqual([s, true]); expect(shapes.size).toBeGreaterThan(20)
  for (const g of capsule('2027-01-01', () => 'x')) expect(existsSync(`public/img/p/${g.sampleKey}.webp`)).toBe(true)
})
