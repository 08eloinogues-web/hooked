import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'
/** Lectura verificada de una ficha de tienda: solo datos que la propia página publica en schema.org/Product u Open Graph. */
export interface PageProduct { name: string; brand: string | null; price: number | null; priceWas: number | null; currency: string; color: string | null; colors: string[] | null; sizes: string[] | null; material: string | null; image: string | null; images: string[]; model3d: string | null; url: string; store: string; availability: 'disponible' | 'agotado' | 'desconocida'; description: string }
export function privateIp(ip: string): boolean {
  if (ip.includes(':')) { const l = ip.toLowerCase(); if (l.startsWith('::ffff:')) { const t = l.slice(7); return t.includes('.') ? privateIp(t) : true } return !/^[23]/.test(l) || l.startsWith('2001:db8') || l.startsWith('2002') || l.startsWith('2001:0:') || l.startsWith('2001::') }
  const [a, b] = ip.split('.').map(Number) as [number, number]
  return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && (b === 168 || b === 0)) || (a === 198 && (b === 18 || b === 19 || b === 51)) || (a === 203 && b === 0)
}
export class FetchError extends Error { constructor(m: string, public status = 422) { super(m) } }
export async function assertPublic(u: URL) {
  if (u.protocol !== 'https:') throw new FetchError('Solo se admiten enlaces https.'); if (u.port && u.port !== '443') throw new FetchError('Puerto no permitido.'); if (u.username || u.password) throw new FetchError('Enlace no válido.')
  const h = u.hostname.replace(/^\[|\]$/g, ''); if (isIP(h) || !h.includes('.') || /\.(local|internal|localhost|lan|home|arpa)$/i.test(h)) throw new FetchError('Ese enlace no apunta a una tienda pública.')
  const ips = await lookup(h, { all: true }).catch(() => { throw new FetchError('No encuentro esa tienda.') }); if (!ips.length || ips.some((i) => privateIp(i.address))) throw new FetchError('Ese enlace no apunta a una tienda pública.')
}
export async function safeFetch(url: string, accept: string, max: number): Promise<{ body: Uint8Array; type: string; url: string }> {
  let u = new URL(url)
  for (let i = 0; i < 5; i++) {
    await assertPublic(u); const r = await fetch(u, { redirect: 'manual', signal: AbortSignal.timeout(9000), headers: { accept, 'accept-language': 'es-ES,es;q=0.9', 'user-agent': 'Mozilla/5.0 (compatible; DressupBot/1.0)' } }).catch(() => { throw new FetchError('La tienda no responde.', 502) })
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { u = new URL(r.headers.get('location')!, u); continue }
    if (r.status === 403 || r.status === 429) throw new FetchError('La tienda no permite leer su ficha de forma automática. Puedes añadir la prenda a mano.', 502)
    if (!r.ok || !r.body) throw new FetchError(`La tienda respondió con un error (${r.status}).`, 502)
    const rd = r.body.getReader(); const parts: Uint8Array[] = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (n > max) { await rd.cancel(); throw new FetchError('La página es demasiado grande.') } parts.push(value) }
    const body = new Uint8Array(n); let o = 0; for (const p of parts) { body.set(p, o); o += p.length } return { body, type: r.headers.get('content-type') ?? '', url: u.href }
  }
  throw new FetchError('Demasiadas redirecciones.')
}
const ent = (s: string) => s.replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", nbsp: ' ' })[e as string]!).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
const arr = (v: any): any[] => (Array.isArray(v) ? v : v == null ? [] : [v])
/** Acepta 1.049,00 · 1,049.00 · 49,9 · 49.90 EUR. */
export const num = (v: unknown) => { let t = typeof v === 'number' ? String(v) : String(v ?? '').replace(/[^\d.,]/g, ''); const a = t.lastIndexOf(','), b = t.lastIndexOf('.'); if (a >= 0 && b >= 0) t = a > b ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, ''); else if (a >= 0) t = /,\d{3}$/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.'); const n = parseFloat(t); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null }
export function parseProduct(html: string, url: string): PageProduct | null {
  const nodes: any[] = []; for (const m of html.matchAll(/<script[^>]*type=["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) { try { const walk = (x: any) => { for (const n of arr(x)) { if (n && typeof n === 'object') { nodes.push(n); if (n['@graph']) walk(n['@graph']); if (n.mainEntity) walk(n.mainEntity); if (n.hasVariant) walk(n.hasVariant) } } }; walk(JSON.parse(m[1]!)) } catch { /* bloque inválido */ } }
  const is = (n: any, t: string) => arr(n['@type']).some((x) => String(x).toLowerCase() === t); const meta = (p: string) => { const m = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${p}["'][^>]*>`, 'i'))?.[0]; const c = m?.match(/content=["']([^"']*)["']/i)?.[1]; return c ? ent(c) : null }
  const p = nodes.find((n) => is(n, 'product')) ?? nodes.find((n) => is(n, 'productgroup')); const host = new URL(url).hostname.replace(/^www\./, '')
  const name = p?.name ? ent(String(p.name)) : meta('og:type')?.includes('product') ? meta('og:title') : null; if (!name) return null
  const variants = nodes.filter((n) => is(n, 'product')); const offers = arr(p?.offers).length ? arr(p.offers) : variants.flatMap((v) => arr(v.offers)); const o = offers[0] ?? {}; const spec = arr(o.priceSpecification)
  const price = num(o.price ?? o.lowPrice ?? spec.find((s) => !/list|strike/i.test(String(s.priceType)))?.price ?? meta('product:price:amount') ?? meta('og:price:amount')); const was = num(spec.find((s) => /list|strike/i.test(String(s.priceType)))?.price ?? meta('product:original_price:amount'))
  const av = offers.map((x) => String(x.availability ?? '')).concat(meta('product:availability') ?? ''); const img = arr(p?.image)[0]; const image = typeof img === 'string' ? img : (img?.url ?? img?.contentUrl ?? meta('og:image'))
  const abs1 = (v: any): string | null => { try { const i = new URL(typeof v === 'string' ? v : (v?.url ?? v?.contentUrl), url); return i.protocol === 'https:' ? i.href : null } catch { return null } }; const images = [...new Set([...arr(p?.image), ...variants.flatMap((v) => arr(v.image))].map(abs1).filter((x): x is string => !!x))].slice(0, 8); const colors = [...new Set(variants.flatMap((v) => arr(v.color)).concat(arr(p?.color)).map((c) => ent(String(typeof c === 'object' ? c.name : c)).slice(0, 40)).filter(Boolean))].slice(0, 20); const mat = arr(p?.material)[0] ?? variants.map((v) => arr(v.material)[0]).find(Boolean); const model = nodes.find((n) => is(n, '3dmodel')) ?? arr(p?.subjectOf).find((n) => is(n, '3dmodel')); const sizes = [...new Set(variants.flatMap((v) => arr(v.size)).concat(arr(p?.size)).map((s) => ent(String(typeof s === 'object' ? s.name : s))).filter((s) => s && s.length < 12))]; let abs: string | null = null; try { if (image) { const i = new URL(image, url); if (i.protocol === 'https:') abs = i.href } } catch { /* sin imagen */ }
  return { name: name.slice(0, 120), brand: p?.brand ? ent(String(typeof p.brand === 'object' ? p.brand.name ?? '' : p.brand)).slice(0, 60) || null : null, price, priceWas: was && price && was > price ? was : null, currency: String(o.priceCurrency ?? spec[0]?.priceCurrency ?? meta('product:price:currency') ?? 'EUR').slice(0, 3), color: p?.color ? ent(String(arr(p.color)[0])).slice(0, 40) : null, sizes: sizes.length ? sizes.slice(0, 20) : null, colors: colors.length ? colors : null, material: mat ? ent(String(typeof mat === 'object' ? mat.name : mat)).slice(0, 120) : null, images: images.length ? images : abs ? [abs] : [], model3d: model ? abs1(arr(model.encoding)[0] ?? model) : null, image: abs, url, store: meta('og:site_name') ?? host, availability: av.some((a) => /instock|in stock|limited/i.test(a)) ? 'disponible' : av.some((a) => /outofstock|out of stock|soldout/i.test(a)) ? 'agotado' : 'desconocida', description: p?.description ? ent(String(p.description)).slice(0, 280) : '' }
}
export async function readPage(url: string): Promise<PageProduct> { const r = await safeFetch(url, 'text/html', 6_000_000); const p = parseProduct(new TextDecoder().decode(r.body), r.url); if (!p) throw new FetchError('Esa página no publica datos de producto verificables. Puedes añadir la prenda a mano.'); return p }
