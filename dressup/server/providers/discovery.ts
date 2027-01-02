import { gunzipSync } from 'node:zlib'
import { inferWearable } from '../../shared/engine/infer'
import type { Store } from '../store'
import { rank, toProduct, type CatalogItem, type CatalogSource } from './catalog'
import { FetchError, parseProduct, safeFetch, type PageProduct } from './products'
import { Gate, reservedPage, type Fetcher } from './robots'
/**
 * Descubrimiento en la web abierta. Lee fichas públicas de las tiendas que lo permiten y se queda con lo que ellas mismas
 * publican en schema.org. Nunca inicia sesión, resuelve retos ni insiste cuando una tienda dice que no.
 * El índice es común y no guarda quién aportó cada enlace.
 */
const DAY = 864e5
export const KEEP_DAYS = 14
const LOOKS = /\/(product|producto|produit|prodotto|p|dp|pd|item|articulo)s?\/|[-_/]p\d{5,}|-\d{6,}(\.html)?$|\/[a-z]{0,2}\d{5,}[a-z0-9-]*(\.html)?$/i
export const looksLikeProduct = (u: string, map = '') => { try { const x = new URL(u); return x.protocol === 'https:' && x.pathname.length > 4 && !/\/(blog|help|ayuda|stores?|tiendas|legal|careers|search|cart)\//i.test(x.pathname) && (LOOKS.test(x.pathname) || /product|producto|pdp/i.test(map)) } catch { return false } }
export const asItem = (p: PageProduct): CatalogItem => ({ ext: p.url.replace(/[?#].*$/, ''), name: p.name, brand: p.brand, price: p.price, priceWas: p.priceWas, currency: p.currency, color: p.color, colors: p.colors, sizes: p.sizes, material: p.material, images: p.images, url: p.url, store: p.store, availability: p.availability, description: p.description.slice(0, 400), model3d: p.model3d })
const text = (b: Uint8Array) => new TextDecoder().decode(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b, { maxOutputLength: 120_000_000 }) : b)
/** ¿Esta dirección es de la tienda del país elegido? null si no lo dice. */
export function localeOf(url: string, want: string): boolean | null {
  const [l, c] = want.toLowerCase().split('-') as [string, string]; const p = new URL(url).pathname.toLowerCase(); const two = [...p.matchAll(/(?<![a-z])([a-z]{2})[-_/]([a-z]{2})(?![a-z])/g)].map((m) => [m[1], m[2]]); if (two.length) return two.some(([a, b]) => (a === l && b === c) || (a === c && b === l))
  const one = p.match(/^\/([a-z]{2})(?=\/)/)?.[1]; return one ? one === c || one === l : null
}
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms))

export interface SiteState { site: string; indexed: number; state: 'esperando' | 'leyendo' | 'al día' | 'no permitido' | 'sin datos' | 'sin respuesta'; at: string | null }
export class Discovery implements CatalogSource {
  readonly id = 'web'; readonly name = 'Tiendas públicas'; readonly affiliate = false; readonly gate: Gate; readonly sites: SiteState[]
  private items = new Map<string, { i: CatalogItem; at: string }>(); private stopped = false
  constructor(private store: Pick<Store, 'indexPut' | 'indexAll' | 'indexDrop'>, sites: string[], private o: { get?: Fetcher; clock?: () => number; pause?: (ms: number) => Promise<unknown>; perSite?: number; minDelay?: number; /** idioma-PAÍS */ locale?: string } = {}) {
    this.gate = new Gate(this.get, this.now); this.sites = [...new Set(sites.map((s) => s.replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase()))].filter((s) => /^[a-z0-9.-]+\.[a-z]{2,}$/.test(s)).map((site) => ({ site, indexed: 0, state: 'esperando', at: null }))
  }
  private get get(): Fetcher { return this.o.get ?? safeFetch } private now = () => (this.o.clock ?? Date.now)()
  get size() { return this.items.size }
  /** Hasta que no hay suficientes prendas el índice no se ofrece como fuente. */
  get ready() { return this.sites.length ? this.size > 0 : this.size >= 60 }
  async load() { const since = new Date(this.now() - KEEP_DAYS * DAY).toISOString(); await this.store.indexDrop(since); for (const r of await this.store.indexAll(since)) this.items.set(r.id, { i: r.item as CatalogItem, at: r.checkedAt }); for (const s of this.sites) s.indexed = this.count(s.site) }
  private count(site: string) { let n = 0; for (const { i } of this.items.values()) { const h = new URL(i.ext).hostname; if (h === site || h.endsWith('.' + site.replace(/^www\./, ''))) n++ } return n }
  async search(q: Parameters<CatalogSource['search']>[0]) { const since = new Date(this.now() - KEEP_DAYS * DAY).toISOString(); return rank([...this.items.values()].filter((x) => x.at >= since).map(({ i, at }) => ({ ...i, checkedAt: at })), q) }

  /** Lee una ficha respetando los permisos de la tienda. Si además no se reserva la indexación, la suma al índice común. */
  read = async (url: string): Promise<PageProduct> => {
    await this.gate.check(url); const r = await this.get(url, 'text/html', 6_000_000); if (new URL(r.url).origin !== new URL(url).origin || r.url !== url) await this.gate.check(r.url)
    const html = text(r.body), p = parseProduct(html, r.url); if (!p) throw new FetchError('Esa página no publica datos de producto verificables. Puedes añadir la prenda a mano.')
    if (!reservedPage(html, r.headers ?? {}) && !(await this.gate.reserved(r.url))) await this.keep(p); return p
  }
  private async keep(p: PageProduct): Promise<boolean> {
    if (p.kids || !p.images.length || !inferWearable(p.name, p.color).certain) return false; const i = asItem(p), at = new Date(this.now()).toISOString(); const { product } = toProduct(i, 'web', at); this.items.set(product.id, { i, at }); await this.store.indexPut([{ id: product.id, source: new URL(p.url).hostname, item: i, checkedAt: at }]); return true
  }

  // — recorrido de las tiendas elegidas
  private async urls(site: string): Promise<string[]> {
    const base = `https://${site}`, pol = await this.gate.policy(base); if (pol.closed) throw new FetchError('no permitido', 451)
    const queue = pol.sitemaps.length ? [...pol.sitemaps] : [`${base}/sitemap.xml`]; const out = new Set<string>(); const root = site.replace(/^www\./, '')
    const want = this.o.locale ?? 'es-ES', max = (this.o.perSite ?? 300) * 4, score = (u: string) => (/product|producto|pdp/i.test(u) ? 2 : 0) + (localeOf(u, want) ? 3 : 0)
    for (let n = 0; queue.length && n < 12 && out.size < max; n++) {
      queue.sort((a, b) => score(b) - score(a)); const u = queue.shift()!; if (!new URL(u).hostname.endsWith(root)) continue; try { await this.gate.check(u) } catch { continue }
      let x = ''; try { x = text((await this.get(u, 'application/xml,text/xml,*/*', 60_000_000)).body) } catch { continue } finally { await (this.o.pause ?? wait)(Math.max(pol.delay * 1000, this.o.minDelay ?? 3000)) }
      const locs = [...x.matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]]+?)\s*(?:\]\]>)?\s*<\/loc>/g)].map((m) => m[1]!.replace(/&amp;/g, '&')).filter((l) => l.startsWith('https://')); if (/<sitemapindex/i.test(x)) queue.push(...locs.slice(0, 400).filter((l) => localeOf(l, want) !== false && !/help|landing|store-?locator|blog/i.test(l))); else for (const l of locs) if (looksLikeProduct(l, u) && new URL(l).hostname.endsWith(root) && localeOf(l, want) !== false) out.add(l)
    }
    return [...out]
  }
  async crawl(s: SiteState): Promise<void> {
    s.state = 'leyendo'; const max = this.o.perSite ?? 300; let ok = 0, bad = 0
    try {
      const pol = await this.gate.policy(`https://${s.site}`); const known = new Map([...this.items.values()].map((x) => [x.i.ext, x.at])); const fresh = new Date(this.now() - 3 * DAY).toISOString()
      const todo = (await this.urls(s.site)).filter((u) => !((known.get(u.replace(/[?#].*$/, '')) ?? '') > fresh)).sort((a, b) => hash(a + this.day()) - hash(b + this.day())).slice(0, max)
      for (const u of todo) { if (this.stopped) return; try { await this.read(u); ok++; bad = 0 } catch (e) { const st = (e as FetchError).upstream; if (st === 403 || st === 429 || st === 401) { s.state = 'no permitido'; return } if (++bad >= 15) break } s.indexed = this.count(s.site); await (this.o.pause ?? wait)(Math.max(pol.delay * 1000, this.o.minDelay ?? 3000)) }
      s.state = s.indexed ? 'al día' : 'sin datos'
    } catch (e) { s.state = (e as FetchError).status === 451 ? 'no permitido' : 'sin respuesta' } finally { s.indexed = this.count(s.site); s.at = new Date(this.now()).toISOString(); console.log(`[descubrimiento] ${s.site}: ${s.state}, ${ok} leídas, ${s.indexed} en el índice`) }
  }
  private day = () => String(Math.floor(this.now() / DAY))
  /** Cada tienda avanza a su ritmo; una vez al día se vuelve a pasar. */
  start() { const run = () => void Promise.all(this.sites.map((s) => this.crawl(s))).then(() => this.load()).catch((e) => console.error('[descubrimiento]', e.message)); if (this.sites.length) { run(); setInterval(run, DAY).unref() } }
  stop() { this.stopped = true }
}
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0 }
