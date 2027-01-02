import { createHash } from 'node:crypto'
import { inferWearable } from '../../shared/engine/infer'
import { norm } from '../../shared/engine/parse'
import type { CategoryId, Product } from '../../shared/types'
import { num, safeFetch } from './products'
/**
 * Catálogo de productos reales. Cada fuente devuelve únicamente lo que publica la tienda o su red autorizada;
 * lo que falta se queda a null. La comisión, si la hay, no llega nunca al motor de recomendación.
 */
export interface CatalogItem { ext: string; name: string; brand: string | null; price: number | null; priceWas: number | null; currency: string; color: string | null; colors: string[] | null; sizes: string[] | null; material: string | null; images: string[]; url: string; store: string; availability: Product['availability']; description: string; model3d: string | null; /** cuándo se leyó, si viene de un índice */ checkedAt?: string }
export interface CatalogQuery { q: string; max: number | null; category: CategoryId | null; country: string; limit: number }
export interface CatalogSource { id: string; name: string; affiliate: boolean; search(q: CatalogQuery): Promise<CatalogItem[]> }

const arr = (v: any): any[] => (Array.isArray(v) ? v : v == null ? [] : [v])
const str = (v: unknown, n = 200): string | null => { const s = v == null ? '' : String(v).replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/\s+/g, ' ').trim(); return s ? s.slice(0, n) : null }
const https = (v: unknown): string | null => { try { const u = new URL(String(v)); return u.protocol === 'https:' ? u.href : null } catch { return null } }
const split = (v: unknown) => { const a = [...new Set(arr(v).flatMap((x) => String(x).split(/[|,/;]/)).map((s) => s.trim()).filter((s) => s && s.length < 14))]; return a.length ? a.slice(0, 24) : null }
const stock = (v: unknown): Product['availability'] => (v === true || /^(1|yes|true)$|in[ _]?stock|instock|available$/i.test(String(v ?? '')) && !/out|un/i.test(String(v)) ? 'disponible' : v === false || /^(0|no|false)$|out[ _]?of|unavailable|sold/i.test(String(v ?? '')) ? 'agotado' : 'desconocida')
async function call(url: string, init: RequestInit, what: string): Promise<Response> { const r = await fetch(url, { ...init, signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error(`${what} respondió ${r.status}`); return r }

// — Feeds con atributos de Google Merchant (Awin mejorado, tiendas autorizadas)
/** Aplana los grupos anidados: {product_basic:{title}} → {title}. */
const flat = (o: any, out: Record<string, any> = {}): Record<string, any> => { for (const [k, v] of Object.entries(o ?? {})) if (v && typeof v === 'object' && !Array.isArray(v)) { if ('value' in (v as object) && 'currency' in (v as object)) out[k] = `${(v as any).value} ${(v as any).currency}`; else flat(v, out) } else out[k.replace(/^g:/, '')] = v; return out }
export function googleItem(raw: unknown, store: string): CatalogItem | null {
  const g = flat(raw); const name = str(g.title ?? g.product_name, 120), url = https(g.aw_deep_link ?? g.ads_redirect ?? g.link ?? g.merchant_deep_link); if (!name || !url) return null
  const full = num(g.price ?? g.search_price ?? g.store_price), sale = num(g.sale_price), cur = String(g.price ?? '').match(/[A-Z]{3}/)?.[0] ?? str(g.currency, 3) ?? 'EUR'
  const images = [...new Set([g.image_link ?? g.merchant_image_url, ...arr(g.additional_image_link).flatMap((x) => String(x).split(','))].map(https).filter((x): x is string => !!x))]
  return { ext: String(g.id ?? g.aw_product_id ?? url), name, brand: str(g.brand ?? g.brand_name, 60), price: sale ?? full, priceWas: sale && full && full > sale ? full : null, currency: cur, color: str(g.color ?? g.colour, 40), colors: split(g.color ?? g.colour), sizes: split(g.size), material: str(g.material, 120), images: images.slice(0, 8), url, store: str(g.merchant_name, 60) ?? store, availability: stock(g.availability ?? g.in_stock), description: str(g.description, 400) ?? '', model3d: https(g.virtual_model_link) }
}
const unx = (s: string) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&').trim()
/** Lee JSON Lines, JSON, XML (RSS/Atom) o texto tabulado. */
export function parseFeed(text: string, store: string): CatalogItem[] {
  const t = text.trimStart(); let rows: unknown[] = []
  if (t.startsWith('<')) rows = [...t.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => { const o: Record<string, any> = {}; for (const f of m[2]!.matchAll(/<(?:g:)?([a-z_]+)\b[^>]*?(?:href="([^"]+)"[^>]*\/>|>([\s\S]*?)<\/(?:g:)?\1>)/g)) { const v = unx(f[2] ?? f[3] ?? ''); const k = f[1]!; o[k] = k in o ? [...arr(o[k]), v] : v } return o })
  else if (t.startsWith('[')) rows = JSON.parse(t); else if (t.startsWith('{')) rows = t.split('\n').flatMap((l) => { try { return l.trim() ? [JSON.parse(l)] : [] } catch { return [] } })
  else { const [h, ...ls] = t.split(/\r?\n/); const sep = h!.includes('\t') ? '\t' : h!.includes('|') ? '|' : ','; const cells = (l: string) => (sep !== ',' ? l.split(sep) : [...l.matchAll(/("([^"]|"")*"|[^,]*)(,|$)/g)].map((m) => m[1]!)).map((c) => c.replace(/^"|"$/g, '').replace(/""/g, '"').trim()); const K = cells(h!).map((k) => k.toLowerCase().replace(/ /g, '_')); rows = ls.filter(Boolean).map((l) => Object.fromEntries(cells(l).map((v, i) => [K[i] ?? `c${i}`, v]))) }
  return rows.map((r) => googleItem(r, store)).filter((x): x is CatalogItem => !!x)
}
const SYN: [RegExp, string][] = [[/zapatill|deportiva/, 'sneaker trainer'], [/camiset/, 't-shirt tee'], [/camisa/, 'shirt'], [/pantalon/, 'trouser pant chino'], [/vaquer/, 'jean denim'], [/abrigo/, 'coat'], [/chaquet|americana|cazadora/, 'jacket blazer'], [/vestido/, 'dress'], [/falda/, 'skirt'], [/sudadera/, 'sweatshirt hoodie'], [/jersey|punto/, 'sweater jumper knit'], [/bota/, 'boot'], [/zapato|mocasin/, 'shoe loafer'], [/bolso/, 'bag'], [/reloj/, 'watch'], [/negr/, 'black'], [/blanc/, 'white'], [/azul/, 'blue navy'], [/verde/, 'green'], [/marron/, 'brown'], [/gris/, 'grey gray'], [/roj/, 'red']]
const stem = (w: string) => w.replace(/(es|s|a|o)$/, '')
const hay = new WeakMap<object, string>()
/** Ordena por cuántas de las palabras pedidas contiene cada prenda. */
export function rank(items: CatalogItem[], q: CatalogQuery): CatalogItem[] {
  const txt = (i: CatalogItem) => { let t = hay.get(i); if (t === undefined) hay.set(i, (t = norm(`${i.name} ${i.brand ?? ''} ${i.store} ${i.color ?? ''} ${i.material ?? ''}`))); return t }
  const ws = norm(q.q).split(' ').filter((w) => w.length > 2 && !/^(para|con|una|uno|unos|unas|del|los|las)$/.test(w)).map((w) => [stem(w), ...SYN.filter(([r]) => r.test(w)).flatMap(([, s]) => s.split(' '))]); return items.filter((i) => q.max == null || (i.price != null && i.price <= q.max)).map((i) => ({ i, n: ws.filter((alts) => alts.some((a) => txt(i).includes(a))).length })).filter((x) => x.n >= Math.max(1, Math.ceil(ws.length * 0.6)) || !ws.length).sort((a, b) => b.n - a.n).slice(0, q.limit).map((x) => x.i)
}
/** Índice en memoria para fuentes que entregan el catálogo entero. Se renueva cada doce horas. */
export function feedSource(id: string, name: string, affiliate: boolean, feeds: { url: string; store: string; headers?: Record<string, string> }[], read = async (u: string, h?: Record<string, string>) => { const r = h ? await call(u, { headers: h }, name) : null; return r ? r.text() : new TextDecoder().decode((await safeFetch(u, '*/*', 120_000_000)).body) }): CatalogSource {
  let at = 0, job: Promise<void> | null = null, idx: { i: CatalogItem }[] = []
  const load = async () => { const out: typeof idx = []; for (const f of feeds) try { for (const i of parseFeed(await read(f.url, f.headers), f.store)) out.push({ i }) } catch (e) { console.error(`[catálogo ${name}]`, f.store, (e as Error).message) } if (out.length || !idx.length) idx = out; at = Date.now() }
  return { id, name, affiliate, async search(q) {
    if (Date.now() - at > 432e5) { job ??= load().finally(() => (job = null)); if (!idx.length) await job }
    return rank(idx.map((x) => x.i), q)
  } }
}
/** Awin: editor aprobado por cada marca. Límite de la red: 5 peticiones por minuto, sin concurrencia. */
export const awin = (publisher: string, token: string, feeds: string[]) => feedSource('awin', 'Awin', true, feeds.map((f) => { const [spec, store] = f.split('='); return { url: `https://api.awin.com/publishers/${encodeURIComponent(publisher)}/awinfeeds/download/${encodeURIComponent(spec!.trim())}.jsonl`, store: store?.trim() || 'Awin', headers: { Authorization: `Bearer ${token}` } } }))

// — Catálogo global de Shopify (MCP sobre JSON-RPC)
const money = (m: any) => (m?.amount == null ? null : Math.round(Number(m.amount)) / 100)
export function shopifyItem(p: any): CatalogItem | null {
  const vs = arr(p.variants), v = vs.find((x) => x.availability?.available !== false) ?? vs[0] ?? {}; const name = str(p.title, 120), url = https(v.url ?? v.product_url ?? p.url ?? v.checkout_url); if (!name || !url) return null
  const pr = v.price ?? p.price_range?.min, was = money(v.list_price ?? v.compare_at_price ?? p.list_price_range?.min), price = money(pr); const opt = (re: RegExp) => arr(p.options).find((o) => re.test(String(o.name)))?.values?.map((x: any) => String(x.label ?? x.value ?? x)) ?? null
  const col = opt(/colou?r|farbe|couleur/i), desc = p.description; const seller = v.seller ?? p.seller ?? {}
  return { ext: String(p.id ?? url), name, brand: str(p.brand?.name ?? p.brand ?? p.vendor, 60), price, priceWas: was && price && was > price ? was : null, currency: str(pr?.currency, 3) ?? 'EUR', color: col?.[0] ?? null, colors: col, sizes: split(opt(/size|talla|taille/i)), material: null, images: [...new Set([...arr(p.media), ...arr(v.media)].filter((m) => !m.type || m.type === 'image').map((m) => https(m.url)).filter((x): x is string => !!x))].slice(0, 8), url, store: str(seller.name, 60) ?? new URL(url).hostname.replace(/^www\./, ''), availability: v.availability?.available == null ? 'desconocida' : v.availability.available ? 'disponible' : 'agotado', description: str(typeof desc === 'object' ? (desc?.plain ?? desc?.html) : desc, 400) ?? '', model3d: https([...arr(p.media), ...arr(v.media)].find((m) => /model/.test(String(m.type)))?.url) }
}
export const shopify = (profileUrl: string): CatalogSource => ({ id: 'shopify', name: 'Shopify', affiliate: false, async search(q) {
  const r = await call('https://catalog.shopify.com/api/ucp/mcp', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'search_catalog', arguments: { meta: { 'ucp-agent': { profile: profileUrl } }, catalog: { query: q.q, filters: { ships_to: { country: q.country }, available: true, ...(q.max ? { price: { max: Math.round(q.max * 100) } } : {}) }, context: { address_country: q.country }, pagination: { limit: Math.min(50, q.limit) } } } } }) }, 'Shopify')
  const t = await r.text(); const j = JSON.parse(t.startsWith('{') ? t : (t.match(/^data: (.*)$/m)?.[1] ?? '{}')); if (j.error) throw new Error(j.error.message ?? 'Error del catálogo'); const c = j.result?.structuredContent ?? JSON.parse(arr(j.result?.content).find((x) => x.type === 'text')?.text ?? '{}'); return arr(c.products ?? c.catalog?.products).map(shopifyItem).filter((x): x is CatalogItem => !!x)
} })

// — eBay Browse API
export function ebayItem(i: any): CatalogItem | null {
  const url = https(i.itemAffiliateWebUrl ?? i.itemWebUrl), name = str(i.title, 120); if (!url || !name) return null; const big = (u: unknown) => https(String(u ?? '').replace(/s-l\d+\./, 's-l1600.'))
  return { ext: String(i.itemId), name, brand: str(i.brand, 60), price: num(i.price?.value), priceWas: num(i.marketingPrice?.originalPrice?.value), currency: i.price?.currency ?? 'EUR', color: null, colors: null, sizes: null, material: null, images: [i.image?.imageUrl, ...arr(i.additionalImages).map((x) => x.imageUrl)].map(big).filter((x): x is string => !!x).slice(0, 8), url, store: 'eBay', availability: 'disponible', description: [str(i.condition, 40), i.seller?.username && `Vendedor: ${i.seller.username}`].filter(Boolean).join('. '), model3d: null }
}
export function ebay(id: string, secret: string, campaign: string | undefined, market = 'EBAY_ES'): CatalogSource {
  let tok = '', till = 0; const token = async () => { if (Date.now() < till) return tok; const j = (await (await call('https://api.ebay.com/identity/v1/oauth2/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}` }, body: new URLSearchParams({ grant_type: 'client_credentials', scope: 'https://api.ebay.com/oauth/api_scope' }) }, 'eBay')).json()) as { access_token: string; expires_in: number }; tok = j.access_token; till = Date.now() + (j.expires_in - 120) * 1000; return tok }
  return { id: 'ebay', name: 'eBay', affiliate: !!campaign, async search(q) { const u = new URL('https://api.ebay.com/buy/browse/v1/item_summary/search'); u.searchParams.set('q', q.q); u.searchParams.set('category_ids', '11450'); u.searchParams.set('limit', String(Math.min(50, q.limit))); u.searchParams.set('filter', ['buyingOptions:{FIXED_PRICE}', 'conditions:{NEW}', ...(q.max ? [`price:[..${q.max}]`, 'priceCurrency:EUR'] : [])].join(',')); const r = await call(u.href, { headers: { authorization: `Bearer ${await token()}`, 'X-EBAY-C-MARKETPLACE-ID': market, ...(campaign ? { 'X-EBAY-C-ENDUSERCTX': `affiliateCampaignId=${campaign}` } : {}) } }, 'eBay'); return arr(((await r.json()) as any).itemSummaries).map(ebayItem).filter((x): x is CatalogItem => !!x) } }
}

export const toProduct = (i: CatalogItem, src: string, now: string): { product: Product; certain: boolean } => {
  const { certain, ...w } = inferWearable(i.name, i.color); return { certain, product: { ...w, id: 'p' + createHash('sha256').update(`${src}|${i.ext}`).digest('hex').slice(0, 30), name: i.name, brand: i.brand, price: i.price, source: 'verificado', feed: src as Product['feed'], priceWas: i.priceWas, currency: i.currency, colors: i.colors, sizes: i.sizes, material: i.material, images: i.images, store: i.store, url: i.url, imageUrl: i.images[0] ?? null, availability: i.availability, checkedAt: i.checkedAt ?? now, sampleKey: null, description: i.description, model3d: i.model3d } }
}
/** Une todas las fuentes. Si una falla, las demás siguen; los resultados se intercalan para no favorecer a ninguna. */
export class Catalog {
  readonly health: Record<string, boolean> = {}; private seen = new Map<string, Product>(); private cache = new Map<string, { at: number; v: Product[] }>()
  constructor(private fixed: CatalogSource[], private clock = () => new Date()) {}
  /** Índice propio de la web abierta: solo cuenta como fuente cuando ya tiene prendas. */
  web: (CatalogSource & { ready: boolean }) | null = null
  get sources(): CatalogSource[] { return this.web?.ready ? [...this.fixed, this.web] : this.fixed }
  async search(q: CatalogQuery): Promise<{ products: Product[]; failed: string[] }> {
    const k = JSON.stringify({ ...q, q: norm(q.q) }), hit = this.cache.get(k); if (hit && this.clock().getTime() - hit.at < 6e5) return { products: hit.v, failed: [] }
    const failed: string[] = []; const lists = await Promise.all(this.sources.map(async (s) => { try { const found = await s.search(q); this.health[s.id] = true; return found.map((i) => toProduct(i, s.id, this.clock().toISOString())).filter((x) => x.certain && x.product.images?.length && (!q.category || x.product.category === q.category)).map((x) => x.product) } catch (e) { console.error(`[catálogo ${s.name}]`, (e as Error).message); this.health[s.id] = false; failed.push(s.name); return [] } }))
    const out: Product[] = []; for (let i = 0; out.length < q.limit && lists.some((l) => l[i]); i++) for (const l of lists) if (l[i]) out.push(l[i]!); const v = out.slice(0, q.limit); for (const p of v) { this.seen.delete(p.id); this.seen.set(p.id, p) } while (this.seen.size > 5000) this.seen.delete(this.seen.keys().next().value!)
    if (!failed.length) { this.cache.set(k, { at: this.clock().getTime(), v }); if (this.cache.size > 300) this.cache.delete(this.cache.keys().next().value!) } return { products: v, failed }
  }
  get(id: string) { return this.seen.get(id) ?? null }
}
export function catalogFromEnv(E: Record<string, string | undefined>): Catalog {
  const s: CatalogSource[] = []; const li = (v?: string) => (v ?? '').split(/[\n,]+/).map((x) => x.trim()).filter(Boolean)
  if (E.PUBLIC_URL && E.SHOPIFY_CATALOG !== '0') s.push(shopify(`${E.PUBLIC_URL.replace(/\/$/, '')}/ucp/agent.json`)); if (E.AWIN_PUBLISHER_ID && E.AWIN_TOKEN && E.AWIN_FEEDS) s.push(awin(E.AWIN_PUBLISHER_ID, E.AWIN_TOKEN, li(E.AWIN_FEEDS))); if (E.EBAY_CLIENT_ID && E.EBAY_CLIENT_SECRET) s.push(ebay(E.EBAY_CLIENT_ID, E.EBAY_CLIENT_SECRET, E.EBAY_CAMPAIGN_ID))
  const own = li(E.STORE_FEEDS); if (own.length) s.push(feedSource('tienda', 'Tiendas asociadas', false, own.map((x) => { const i = x.indexOf('='); return /^https/.test(x) ? { url: x, store: new URL(x).hostname } : { store: x.slice(0, i), url: x.slice(i + 1) } }))); return new Catalog(s)
}
