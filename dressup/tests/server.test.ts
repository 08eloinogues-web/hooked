import { mkdtempSync, readdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createApp, purge, type Deps } from '../server/app'
import { nodeCrypto } from '../server/auth'
import { EncryptedDisk } from '../server/blobs'
import { describeIntegrations } from '../server/integrations'
import { PostgresStore } from '../server/postgres'
import { Catalog, type CatalogItem } from '../server/providers/catalog'

const dir = mkdtempSync(join(tmpdir(), 'dressup-')); let store: PostgresStore, app: ReturnType<typeof createApp>, deps: Deps
const item: CatalogItem = { ext: 'a1', name: 'Abrigo de lana', brand: 'Marca de prueba', price: 120, priceWas: 150, currency: 'EUR', color: 'Negro', colors: ['Negro'], sizes: ['M'], material: 'Lana', images: ['https://tienda.test/1.jpg', 'https://tienda.test/2.jpg'], url: 'https://tienda.test/p', store: 'Tienda de prueba', availability: 'disponible', description: '', model3d: null }
const catalog = new Catalog([{ id: 'tienda', name: 'Tienda', affiliate: false, search: async () => [item] }, { id: 'ebay', name: 'eBay', affiliate: false, search: async () => { throw new Error('caído') } }])
let jpg: Uint8Array<ArrayBuffer>
beforeAll(async () => { jpg = new Uint8Array(await sharp({ create: { width: 40, height: 40, channels: 3, background: '#556633' } }).jpeg().toBuffer()); store = await PostgresStore.open(undefined, join(dir, 'pg')); deps = { store, blobs: new EncryptedDisk(join(dir, 'fotos'), undefined), crypto: nodeCrypto, weather: null, ai: null, catalog, readProduct: null, fetchImage: async () => ({ body: jpg, type: 'image/jpeg' }), secure: false, integrations: describeIntegrations({ ai: false, sources: ['tienda', 'ebay'], weather: false, shop: false, db: 'pglite' }), health: () => catalog.health }; app = createApp(deps) }, 60000)
afterAll(() => store.close())
const person = async (ip: string) => { let ck = ''; const call = async (method: string, path: string, body?: unknown, h: Record<string, string> = {}) => { const raw = body instanceof Uint8Array; const r = await app.fetch(new Request('http://dressup.test/api' + path, { method, headers: { ...(ck ? { cookie: ck } : {}), ...(body && !raw ? { 'content-type': 'application/json' } : {}), ...h }, body: raw ? (body as BodyInit) : body ? JSON.stringify(body) : undefined }), { ip }); const s = r.headers.get('set-cookie'); if (s) ck = s.split(';')[0]!; const type = r.headers.get('content-type') ?? ''; return { s: r.status, j: type.includes('json') ? ((await r.json()) as any) : null, h: r.headers } }; await call('POST', '/auth/guest'); return call }
const shirt = { name: 'Camisa', category: 'camisa', color: '#FFFFFF', fabric: 'popelina', pattern: 'liso', fit: 'regular', tags: [], warmth: 1, formality: 3, waterproof: false, shape: 'shirt', brand: null, price: null, size: null, notes: '', favorite: false, origin: 'manual', imageId: null, sampleKey: null, wearCount: 0, lastWorn: null }

describe('servidor', () => {
  it('exige sesión y rechaza otros orígenes', async () => {
    expect((await app.fetch(new Request('http://dressup.test/api/snapshot'))).status).toBe(401)
    expect((await app.fetch(new Request('http://dressup.test/api/auth/guest', { method: 'POST', headers: { origin: 'https://malo.test' } }))).status).toBe(403)
  })
  it('aísla los datos de cada persona', async () => {
    const a = await person('1'), b = await person('2'); expect((await a('PUT', '/c/garments/g1', shirt)).s).toBe(200)
    expect((await b('GET', '/snapshot')).j.garments).toHaveLength(0); expect((await b('PUT', '/c/garments/g1', { ...shirt, name: 'Robada' })).s).toBeGreaterThanOrEqual(400); await b('DELETE', '/c/garments/g1')
    expect((await a('GET', '/snapshot')).j.garments[0].name).toBe('Camisa')
  })
  it('la base de datos impide leer filas ajenas aunque la consulta no filtre', async () => {
    const a = await person('3'); await a('PUT', '/c/garments/g9', shirt); const me = (await a('GET', '/snapshot')).j.user.id
    expect(await store.as('otra-persona', async (q) => (await q.query('SELECT * FROM garments')).rows)).toHaveLength(0); expect(await store.as(me, async (q) => (await q.query('SELECT * FROM garments')).rows)).toHaveLength(1)
  })
  it('conserva el armario al pasar de invitado a cuenta y valida el acceso', async () => {
    const a = await person('4'); await a('PUT', '/c/garments/inv1', shirt); expect((await a('POST', '/auth/register', { email: 'x@ejemplo.test', password: 'corta' })).s).toBe(400); expect((await a('POST', '/auth/register', { email: 'x@ejemplo.test', password: 'una-clave-larga' })).s).toBe(200)
    expect((await a('GET', '/snapshot')).j.garments).toHaveLength(1); await a('POST', '/auth/logout'); expect((await a('GET', '/snapshot')).s).toBe(401); expect((await a('POST', '/auth/login', { email: 'x@ejemplo.test', password: 'otra-clave-larga' })).s).toBe(401); expect((await a('POST', '/auth/login', { email: 'X@ejemplo.test', password: 'una-clave-larga' })).s).toBe(200); expect((await a('GET', '/snapshot')).j.garments).toHaveLength(1)
  })
  it('cifra las fotos, las sirve solo a su dueño y las borra con la cuenta', async () => {
    const a = await person('5'), b = await person('6'); const m = (await a('POST', '/images?kind=prenda', jpg)).j; expect(m.id).toBeTruthy(); expect((await a('GET', `/images/${m.id}`)).s).toBe(200); expect((await b('GET', `/images/${m.id}`)).s).toBe(404)
    const files = () => readdirSync(join(dir, 'fotos'), { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name)); const fs = files().filter((f) => !f.endsWith('.key') && !f.includes('clave')); expect(fs.some((f) => readFileSync(f).includes(Buffer.from([0xff, 0xd8, 0xff])) && readFileSync(f)[0] === 0xff)).toBe(false); const n = files().length
    expect((await a('POST', '/images?kind=prenda', new TextEncoder().encode('<svg onload=alert(1)>'))).s).toBeGreaterThanOrEqual(400); expect((await a('DELETE', '/account')).s).toBe(200); expect(files().length).toBeLessThan(n); expect((await a('GET', '/snapshot')).s).toBe(401)
  })
  it('guarda los ángulos de una prenda 3D, los aísla y los borra con ella', async () => {
    const a = await person('20'), b = await person('21'); await a('PUT', '/c/garments/v1', shirt); const img = async () => (await a('POST', '/images?kind=prenda', jpg)).j.id as string; const one = await img(), two = await img(); const m = { engine: 'silueta-1', backImageId: one, sideImageId: null, lengthCm: 70, depth: 1 }
    expect((await a('PUT', '/c/garmentModels/v1', m)).s).toBe(200); expect((await a('PUT', '/c/garmentModels/nada', m)).s).toBe(422); expect((await b('PUT', '/c/garmentModels/v1', { ...m, backImageId: null })).s).toBe(422); expect((await b('GET', '/snapshot')).j.garmentModels).toHaveLength(0)
    await a('PUT', '/c/garmentModels/v1', { ...m, backImageId: two }); expect((await a('GET', `/images/${one}`)).s).toBe(404); expect((await a('GET', '/snapshot')).j.garmentModels[0]).toMatchObject({ id: 'v1', backImageId: two, lengthCm: 70 })
    await a('DELETE', '/c/garments/v1'); expect((await a('GET', `/images/${two}`)).s).toBe(404); expect((await a('GET', '/snapshot')).j.garmentModels).toHaveLength(0)
  })
  it('el índice común persiste y el rol de las personas no puede leerlo', async () => {
    const at = '2027-01-02T10:00:00.000Z'; await store.indexPut([{ id: 'x1', source: 'a.test', item: { name: 'Camisa' }, checkedAt: at }]); await store.indexPut([{ id: 'x1', source: 'a.test', item: { name: 'Camisa nueva' }, checkedAt: at }]); expect(await store.indexAll('2027-01-01T00:00:00Z')).toEqual([{ id: 'x1', source: 'a.test', item: { name: 'Camisa nueva' }, checkedAt: at }])
    await expect(store.as('alguien', async (q) => (await q.query('SELECT * FROM catalog_index')).rows)).rejects.toThrow(); await store.indexDrop('2027-01-03T00:00:00Z'); expect(await store.indexAll('2020-01-01T00:00:00Z')).toEqual([])
  })
  it('no guarda fotos del cuerpo sin consentimiento y las purga al caducar', async () => {
    const a = await person('7'); expect((await a('POST', '/images?kind=cuerpo', jpg)).s).toBe(403); await a('PUT', '/c/consents/c1', { kind: 'fotos-cuerpo', granted: true }); const m = (await a('POST', '/images?kind=cuerpo', jpg)).j; expect(m.id).toBeTruthy(); await purge(deps, new Date(Date.now() + 32 * 864e5)); expect((await a('GET', `/images/${m.id}`)).s).toBe(404)
  })
  it('muestra productos reales de las fuentes y avisa de la que falla', async () => {
    const a = await person('8'), b = await person('9'); const r = (await a('GET', '/products/search?q=abrigo')).j; expect(r.failed).toEqual(['eBay']); const p = r.products[0]; expect(p).toMatchObject({ brand: 'Marca de prueba', price: 120, priceWas: 150, category: 'abrigo', source: 'verificado', feed: 'tienda' }); expect(p.images).toHaveLength(2)
    for (const x of [a, b]) { expect((await x('POST', '/products/keep', { id: p.id })).s).toBe(200); const s = (await x('GET', '/snapshot')).j; expect(s.products.map((y: any) => y.id)).toEqual([p.id]) } expect((await a('GET', `/products/${p.id}/image?n=1`)).s).toBe(200)
    expect((await a('GET', '/snapshot')).j.integrations.find((i: any) => i.id === 'ebay').status).toBe('sin-respuesta'); expect((await a('POST', '/products/keep', { id: 'inventado' })).s).toBe(404)
  })
  it('el estilista solo usa prendas del armario y recuerda la conversación', async () => {
    const a = await person('10'); await a('POST', '/capsule'); const own = new Set((await a('GET', '/snapshot')).j.garments.map((g: any) => g.id)); const r = await a('POST', '/stylist', { id: 'c1', text: 'Tengo una cena y hace 8 grados', focus: 1 }); expect(r.s).toBe(200)
    const ids = JSON.stringify(r.j).match(/"ids":\[([^\]]*)\]/g) ?? []; expect(ids.length).toBeGreaterThan(0); for (const x of ids) for (const i of JSON.parse(`{${x}}`).ids) expect(own.has(i)).toBe(true); expect((await a('GET', '/conversations')).j.length).toBe(1)
  })
  it('exporta los datos y valida lo que entra', async () => { const a = await person('11'); expect((await a('PUT', '/c/garments/g', { ...shirt, category: 'paraguas' })).s).toBe(400); expect((await a('PUT', '/c/users/g', {})).s).toBe(404); expect((await a('GET', '/export')).s).toBe(200) })
})
