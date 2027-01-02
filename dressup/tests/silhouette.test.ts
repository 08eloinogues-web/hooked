import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { suggestType } from '../shared/engine/silhouette'
const poly = async (p: string, color?: string) => { const { data, info } = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="220" height="240"><g transform="rotate(4 110 120)"><polygon points="${p}" fill="#fff"/></g></svg>`)).ensureAlpha().extractChannel(3).raw().toBuffer({ resolveWithObject: true }); return suggestType(data, info.width, info.height, color) }
describe('tipo de prenda por silueta (contornos distintos de los de referencia)', () => {
  it.each([
    ['camiseta', '80,20 100,30 125,30 145,20 180,34 212,82 180,100 168,84 166,216 58,216 56,84 42,100 10,82 46,34', undefined, 'camiseta'],
    ['vaquero', '72,10 150,10 168,228 124,228 112,80 98,228 54,228', '#34507A', 'vaquero'],
    ['pantalón', '72,10 150,10 168,228 124,228 112,80 98,228 54,228', '#2A2A2A', 'pantalon'],
    ['falda', '74,14 146,14 190,226 30,226', undefined, 'falda'],
  ])('%s', async (_n, p, c, want) => expect((await poly(p, c))?.options.slice(0, 2)).toContain(want))
  it('no inventa nada con una mancha redonda', async () => { const { data, info } = await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="60"><ellipse cx="100" cy="30" rx="95" ry="6" fill="#fff"/></svg>')).ensureAlpha().extractChannel(3).raw().toBuffer({ resolveWithObject: true }); expect(suggestType(data, info.width, info.height)).toBeNull() })
})
