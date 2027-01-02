import { gzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { Catalog } from '../server/providers/catalog'
import { Discovery, localeOf, looksLikeProduct } from '../server/providers/discovery'
import { FetchError } from '../server/providers/products'
import { allows, Gate, parseRobots, reservedPage } from '../server/providers/robots'
import { MemoryStore } from '../server/store'

const enc = (s: string) => new TextEncoder().encode(s); const ld = (name: string, price: string, extra = '') => `<html><head>${extra}<script type="application/ld+json">${JSON.stringify({ '@type': 'Product', name, color: 'negro', image: 'https://img.ejemplo.test/a.jpg', brand: 'Ejemplo', offers: { price, priceCurrency: 'EUR', availability: 'https://schema.org/InStock' } })}</script></head></html>`
type Page = string | Uint8Array | number | { body: string; headers: Record<string, string> }
const net = (pages: Record<string, Page>) => { const log: string[] = []; return { log, get: async (url: string) => { log.push(url); const p = pages[url] ?? 404; if (typeof p === 'number') throw new FetchError('x', 502, p || undefined); if (typeof p === 'object' && 'body' in p) return { body: enc(p.body), type: '', url, headers: p.headers }; return { body: typeof p === 'string' ? enc(p) : p, type: '', url, headers: {} } } } }
const mk = (pages: Record<string, Page>, sites: string[] = [], store = new MemoryStore(), clock = () => Date.parse('2027-01-02T10:00:00Z')) => { const n = net(pages); const waits: number[] = []; return { n, waits, store, d: new Discovery(store, sites, { get: n.get, clock, pause: async (ms) => void waits.push(ms) }) } }

describe('permisos de las tiendas', () => {
  it('interpreta robots.txt: regla más larga, comodines y grupos', () => {
    const p = parseRobots('User-agent: *\nDisallow: /buscar\nDisallow: /*?color=\nAllow: /buscar/ayuda$\nCrawl-delay: 5\nSitemap: https://a.test/s.xml\n'); const ok = (x: string) => allows(p, 'https://a.test' + x)
    expect([ok('/p/1'), ok('/buscar/x'), ok('/buscar/ayuda'), ok('/p/1?color=rojo')]).toEqual([true, false, true, false]); expect(p.delay).toBe(5); expect(p.sitemaps).toEqual(['https://a.test/s.xml'])
  })
  it('un grupo propio manda sobre el general', () => { const t = 'User-agent: *\nAllow: /\n\nUser-agent: otro\nUser-agent: DressupBot\nDisallow: /'; expect(allows(parseRobots(t), 'https://a.test/x')).toBe(false); expect(allows(parseRobots('User-agent: otro\nDisallow: /'), 'https://a.test/x')).toBe(true) })
  it('sin robots se puede leer; si falla o lo niega, no', async () => { const g = (s: number) => new Gate(net({ 'https://a.test/robots.txt': s }).get as never).policy('https://a.test/x').then((p) => p.closed); expect(await Promise.all([404, 403, 429, 500, 0].map(g))).toEqual([false, true, true, true, true]) })
  it('detecta reservas de minería de datos y noindex', () => { expect(reservedPage('<meta name="tdm-reservation" content="1">', {})).toBe(true); expect(reservedPage('<meta name="robots" content="noindex,follow">', {})).toBe(true); expect(reservedPage('', { 'tdm-reservation': '1' })).toBe(true); expect(reservedPage('<meta name="robots" content="index">', {})).toBe(false) })
})
describe('descubrimiento', () => {
  const R = 'https://www.ejemplo.test/robots.txt'
  it('no lee una ficha vetada por la tienda', async () => { const { d, n } = mk({ [R]: 'User-agent: *\nDisallow: /p/', 'https://www.ejemplo.test/p/1': ld('Camisa negra', '20') }); await expect(d.read('https://www.ejemplo.test/p/1')).rejects.toThrow(/respetamos/); expect(n.log).not.toContain('https://www.ejemplo.test/p/1') })
  it('recorre sitemaps, respeta la pausa y encuentra prendas', async () => {
    const S = 'https://www.ejemplo.test/'; const { d, waits, store } = mk({ [R]: `User-agent: *\nCrawl-delay: 7\nDisallow: /vetado/\nSitemap: ${S}idx.xml`, [S + 'idx.xml']: `<sitemapindex><sitemap><loc>${S}products-es.xml.gz</loc></sitemap></sitemapindex>`, [S + 'products-es.xml.gz']: gzipSync(enc(`<urlset>${['p/camisa-1001', 'p/abrigo-1002', 'vetado/p/1003', 'p/vela-1004'].map((x) => `<url><loc>${S}${x}</loc></url>`).join('')}</urlset>`)), [S + 'p/camisa-1001']: ld('Camisa de lino negra', '39,95'), [S + 'p/abrigo-1002']: ld('Abrigo de lana negro', '120'), [S + 'vetado/p/1003']: ld('Falda negra', '10'), [S + 'p/vela-1004']: ld('Vela aromática', '9') }, ['www.ejemplo.test'])
    await d.crawl(d.sites[0]!); expect(d.size).toBe(2); expect(d.sites[0]!.state).toBe('al día'); expect(Math.min(...waits)).toBe(7000)
    const c = new Catalog([], () => new Date('2027-01-02T12:00:00Z')); c.web = d; const r = await c.search({ q: 'abrigo lana', max: null, category: null, country: 'ES', limit: 10 }); expect(r.products.map((p) => p.name)).toEqual(['Abrigo de lana negro']); expect(r.products[0]!.checkedAt).toBe('2027-01-02T10:00:00.000Z'); expect(r.products[0]!.feed).toBe('web')
    const again = mk({}, ['www.ejemplo.test'], store); await again.d.load(); expect(again.d.size).toBe(2); const late = mk({}, [], store, () => Date.parse('2027-02-02T00:00:00Z')); await late.d.load(); expect(late.d.size).toBe(0)
  })
  it('se detiene en cuanto la tienda dice que no', async () => { const S = 'https://www.ejemplo.test/'; const { d, n } = mk({ [S + 'sitemap.xml']: `<urlset>${[1, 2, 3].map((i) => `<url><loc>${S}p/100${i}</loc></url>`).join('')}</urlset>`, [S + 'p/1001']: 403, [S + 'p/1002']: 403, [S + 'p/1003']: 403 }, ['www.ejemplo.test']); await d.crawl(d.sites[0]!); expect(d.sites[0]!.state).toBe('no permitido'); expect(n.log.filter((x) => x.includes('/p/')).length).toBe(1) })
  it('una ficha reservada se lee para la persona pero no se indexa', async () => { const u = 'https://www.ejemplo.test/p/1'; const { d } = mk({ [u]: ld('Camisa negra', '20', '<meta name="tdm-reservation" content="1">') }); expect((await d.read(u)).name).toBe('Camisa negra'); expect(d.size).toBe(0); const t = mk({ [u]: ld('Camisa negra', '20'), 'https://www.ejemplo.test/.well-known/tdmrep.json': '[{"location":"/p/*","tdm-reservation":1}]' }); await t.d.read(u); expect(t.d.size).toBe(0); const o = mk({ [u]: ld('Camisa negra', '20') }); await o.d.read(u); expect(o.d.size).toBe(1); expect(o.d.ready).toBe(false) })
  it('se queda con el país elegido', () => { const l = (u: string) => localeOf('https://a.test' + u, 'es-ES'); expect([l('/sitemap-pdp-es-es.xml'), l('/ES/es_ES/sitemap.xml'), l('/es/t/camisa'), l('/sitemap-pdp-es-mx.xml'), l('/mx/t/camisa'), l('/t/camisa')]).toEqual([true, true, true, false, false, null]) })
  it('distingue fichas de otras páginas', () => { expect(['https://a.test/es/abrigo-p04432010.html', 'https://a.test/product/x', 'https://a.test/t/shoe/DV1234567'].map((u) => looksLikeProduct(u))).toEqual([true, true, true]); expect(['https://a.test/blog/p/12345', 'http://a.test/p/1', 'https://a.test/mujer'].map((u) => looksLikeProduct(u))).toEqual([false, false, false]) })
})
