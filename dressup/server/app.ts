import { Hono, type Context } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { z } from 'zod'
import { capsule, demoProducts } from './catalog'
import { recognize, style, type AiClient } from './ai'
import type { Blobs } from './blobs'
import type { Crypto } from './auth'
import type { PageProduct } from './providers/products'
import type { Catalog } from './providers/catalog'
import type { WeatherProvider } from './providers/weather'
import type { Row, Store, Table } from './store'
import { inferWearable } from '../shared/engine/infer'
import { seasonalWeather } from '../shared/engine/insights'
import { emptyConstraints, localStylist, verifyLooks, type World } from '../shared/engine/stylist'
import { computeDna, dnaPhrase } from '../shared/engine/dna'
import { CATEGORIES, FABRICS, FITS, OCCASIONS, STYLES } from '../shared/taxonomy'
import type { Product, BodyProfile, Conversation, Garment, GarmentModel, Integrations, LookContext, Profile, ShoppingPrefs, Snapshot, Weather } from '../shared/types'

export interface Deps {
  store: Store; blobs: Blobs; crypto: Crypto; weather: WeatherProvider | null; ai: AiClient | null; catalog?: Catalog | null
  readProduct: ((url: string) => Promise<PageProduct>) | null; fetchImage: ((url: string) => Promise<{ body: Uint8Array; type: string } | null>) | null
  /** sustituye a la cookie cuando la API corre dentro del navegador */ session?: { get(): string | undefined; set(v: string): void }
  secure: boolean; integrations: Integrations; /** comprobación en vivo: true responde, false falla, null sin probar */ health?: () => Record<string, boolean | null>; now?: () => Date; /** minutos */ bodyRetentionDays?: number; aiPerDay?: number
}
const live = (d: Deps): Integrations => { const h = d.health?.() ?? {}; return d.integrations.map((i) => (i.id === 'web' ? { ...i, status: d.catalog?.web?.ready ? ('conectado' as const) : i.status } : i.status === 'conectado' && i.id in h && h[i.id] !== true ? { ...i, status: h[i.id] === false ? ('sin-respuesta' as const) : ('sin-probar' as const) } : i)) }
const COUNTRY: Record<string, string> = { España: 'ES', México: 'MX', Argentina: 'AR', Colombia: 'CO', Chile: 'CL', Perú: 'PE', Uruguay: 'UY', 'Estados Unidos': 'US', Francia: 'FR', Italia: 'IT', Portugal: 'PT', 'Reino Unido': 'GB' }
type Env = { Variables: { user: string; guest: boolean; email: string | null } }
const ids = <T extends { id: string }>(a: readonly T[]) => z.enum(a.map((x) => x.id) as [string, ...string[]])
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/); const id = z.string().regex(/^[\w-]{1,64}$/); const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/); const idl = z.array(id).max(60); const txt = (n: number) => z.string().trim().max(n)
const style_ = ids(STYLES), cat = ids(CATEGORIES), fit = ids(FITS), occ = ids(OCCASIONS)
const wearable = { name: txt(120).min(1), category: cat, color: hex, fabric: ids(FABRICS), pattern: z.enum(['liso', 'rayas', 'cuadros', 'estampado']), fit, tags: z.array(style_).max(6), warmth: z.number().min(0).max(4), formality: z.number().min(1).max(5), waterproof: z.boolean(), shape: z.string().max(20).nullable(), brand: txt(60).nullable(), price: z.number().min(0).max(1e6).nullable() }
const SCHEMAS = {
  garments: z.object({ ...wearable, size: txt(20).nullable(), notes: txt(1000), favorite: z.boolean(), origin: z.enum(['foto', 'manual', 'compra', 'muestra']), imageId: id.nullable(), sampleKey: z.string().max(60).nullable(), wearCount: z.number().int().min(0), lastWorn: date.nullable() }),
  outfits: z.object({ name: txt(120).min(1), garmentIds: idl.min(1), occasion: occ, notes: txt(2000), rationale: txt(1500), collectionIds: idl, favorite: z.boolean(), source: z.enum(['estilista', 'manual', 'inicio', 'viaje', 'adn', 'compra']) }),
  collections: z.object({ name: txt(60).min(1), kind: z.enum(['looks', 'prendas', 'mixta']), garmentIds: z.array(id).max(500) }),
  events: z.object({ title: txt(120).min(1), occasion: occ, date, time: txt(5), notes: txt(1000), outfitId: id.nullable(), worn: z.boolean() }),
  wears: z.object({ outfitId: id.nullable(), garmentIds: idl.min(1), date }),
  feedback: z.object({ kind: z.enum(['like', 'dislike', 'save', 'wear', 'buy', 'reject', 'view']), target: z.enum(['look', 'garment', 'product']), refId: z.string().max(400), styles: z.array(style_).max(10), colors: z.array(hex).max(12), categories: z.array(cat).max(12), fits: z.array(fit).max(6), brands: z.array(txt(60)).max(12), pairs: z.array(z.string().max(140)).max(40) }),
  productActions: z.object({ productId: id, kind: z.enum(['guardado', 'rechazado']) }),
  purchases: z.object({ productId: id, name: txt(120), price: z.number().min(0).nullable(), garmentId: id.nullable() }),
  trips: z.object({ destination: txt(120).min(1), from: date, to: date, tempMin: z.number(), tempMax: z.number(), rain: z.boolean(), activities: z.array(occ).max(10), maxPieces: z.number().int().min(3).max(40), pieceIds: idl, days: z.array(z.object({ date, occasion: occ, garmentIds: idl })).max(31) }),
  garmentModels: z.object({ engine: z.string().max(40), backImageId: id.nullable(), sideImageId: id.nullable(), lengthCm: z.number().min(5).max(250).nullable(), depth: z.number().min(0.4).max(1.8) }),
  consents: z.object({ kind: z.enum(['fotos-cuerpo', 'ubicacion', 'ia-externa']), granted: z.boolean() }),
  challenges: z.object({ challengeId: z.string().max(40), status: z.enum(['activo', 'completado', 'abandonado']) }),
} satisfies Partial<Record<Table, z.ZodType>>
type Editable = keyof typeof SCHEMAS
const REFS: Partial<Record<Editable, [string, Table][]>> = { garments: [['imageId', 'images']], garmentModels: [['backImageId', 'images'], ['sideImageId', 'images']], events: [['outfitId', 'outfits']], wears: [['outfitId', 'outfits']], purchases: [['garmentId', 'garments']] }
const profileSchema = z.object({ name: txt(60), ageBand: txt(20), presentation: z.enum(['femenino', 'masculino', 'mixto']), country: txt(40), language: z.enum(['es', 'en']), styles: z.array(style_).max(10), colors: z.array(hex).max(25), avoidColors: z.array(hex).max(25), brands: z.array(txt(60)).max(60), stores: z.array(txt(60)).max(60), fits: z.array(fit).max(5), city: txt(120), cityLat: z.number().min(-90).max(90).nullable(), cityLon: z.number().min(-180).max(180).nullable(), manualTemp: z.number().min(-40).max(55).nullable(), manualRain: z.boolean(), onboarded: z.boolean(), notifications: z.boolean() })
const shoppingSchema = z.object({ budget: z.number().min(0).max(1e5), categories: z.array(cat).max(20), sizeTop: txt(20), sizeBottom: txt(20), sizeShoes: txt(20), channel: z.enum(['online', 'fisica', 'ambas']), places: txt(200), useLocation: z.boolean() })
const cm = (a: number, b: number) => z.number().min(a).max(b).nullable()
const bodySchema = z.object({ heightCm: cm(100, 230), chestCm: cm(50, 180), waistCm: cm(40, 180), hipsCm: cm(50, 190), fit, width: z.number().min(0.7).max(1.5), length: z.number().min(0.7).max(1.4), photoId: id.nullable() })
export const defaultProfile = (): Profile => ({ name: '', ageBand: '', presentation: 'mixto', country: 'España', language: 'es', styles: [], colors: [], avoidColors: [], brands: [], stores: [], fits: [], city: '', cityLat: null, cityLon: null, manualTemp: null, manualRain: false, onboarded: false, notifications: true })
export const defaultShopping = (): ShoppingPrefs => ({ budget: 150, categories: [], sizeTop: '', sizeBottom: '', sizeShoes: '', channel: 'ambas', places: '', useLocation: false })
class Fail extends Error { constructor(public status: 400 | 401 | 403 | 404 | 409 | 413 | 422 | 429 | 502 | 503, m: string) { super(m) } }
const b64 = (u: Uint8Array) => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s) }
const sniff = (b: Uint8Array) => (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'image/jpeg' : b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 ? 'image/png' : b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 ? 'image/webp' : null)
const COOKIE = 'dressup_s'

export function createApp(d: Deps) {
  const app = new Hono<Env>().basePath('/api'); const now = () => d.now?.() ?? new Date(); const uid = () => crypto.randomUUID()
  app.onError((e, c) => { if (e instanceof Fail) return c.json({ error: e.message }, e.status); if (e instanceof z.ZodError) return c.json({ error: 'Revisa los datos: ' + (e.issues[0] ? `${e.issues[0].path.join('.')}` : '') }, 400); const s = (e as { status?: number }).status; if (e.constructor.name === 'FetchError') return c.json({ error: e.message }, (s as 422) ?? 422); console.error('[api]', c.req.method, c.req.path, e.message); return c.json({ error: 'Algo ha fallado por nuestra parte. Inténtalo de nuevo.' }, 500) })
  app.notFound((c) => c.json({ error: 'No existe' }, 404))
  const json = async <T extends z.ZodType>(c: Context, s: T): Promise<z.infer<T>> => { let b: unknown; try { b = await c.req.json() } catch { throw new Fail(400, 'Petición no válida') } return s.parse(b) }
  // — límites por ventana
  const hits = new Map<string, { n: number; t: number }>()
  const limit = (k: string, max: number, ms: number) => { const t = Date.now(); const h = hits.get(k); if (!h || h.t < t) { hits.set(k, { n: 1, t: t + ms }); if (hits.size > 20000) for (const [x, v] of hits) if (v.t < t) hits.delete(x); return } if (++h.n > max) throw new Fail(429, 'Demasiados intentos. Espera un momento.') }
  const ip = (c: Context) => (c.env as { ip?: string } | undefined)?.ip ?? 'local'

  app.use(bodyLimit({ maxSize: 12 * 1024 * 1024, onError: (c) => c.json({ error: 'El archivo supera 12 MB.' }, 413) }))
  app.use(async (c, next) => {
    c.header('Cache-Control', 'no-store'); c.header('X-Content-Type-Options', 'nosniff')
    if (!['GET', 'HEAD'].includes(c.req.method)) { const o = c.req.header('origin'); const site = c.req.header('sec-fetch-site'); if (site === 'cross-site' || (o && o !== 'null' && new URL(o).host !== (c.req.header('x-forwarded-host') ?? c.req.header('host') ?? new URL(c.req.url).host))) throw new Fail(403, 'Origen no permitido'); if (o === 'null') throw new Fail(403, 'Origen no permitido') }
    await next()
  })
  const cookie = (c: Context) => d.session ? d.session.get() : c.req.header('cookie')?.match(new RegExp(`(?:^|; )${COOKIE}=([\\w-]+)`))?.[1]
  const setCookie = (c: Context, v: string, age: number) => d.session ? d.session.set(v) : c.header('Set-Cookie', `${COOKIE}=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${d.secure ? '; Secure' : ''}`)
  const open = async (c: Context, user: string) => { const old = cookie(c); if (old) await d.store.dropSession(await d.crypto.digest(old)); const t = d.crypto.token(); await d.store.addSession(await d.crypto.digest(t), user, new Date(Date.now() + 30 * 864e5).toISOString()); setCookie(c, t, 30 * 86400) }
  const creds = z.object({ email: z.string().trim().toLowerCase().email().max(200), password: z.string().min(10, 'La contraseña necesita al menos 10 caracteres').max(200) })
  const readCreds = async (c: Context) => { const r = creds.safeParse(await c.req.json().catch(() => null)); if (!r.success) throw new Fail(400, r.error.issues[0]?.path[0] === 'password' ? 'La contraseña necesita al menos 10 caracteres.' : 'Ese correo no parece válido.'); return r.data }

  app.get('/health', (c) => c.json({ ok: true }))
  app.post('/auth/guest', async (c) => { limit('g' + ip(c), 20, 36e5); const u = uid(); await d.store.saveUser({ id: u, email: null, passwordHash: null, guest: true }); await open(c, u); return c.json({ ok: true }) })
  app.post('/auth/register', async (c) => {
    limit('r' + ip(c), 10, 36e5); const b = await readCreds(c); if (await d.store.userByEmail(b.email)) throw new Fail(409, 'Ya existe una cuenta con ese correo.')
    // quien entró como invitado conserva todo su armario
    const t = cookie(c); const cur = t ? await d.store.session(await d.crypto.digest(t)) : null; const g = cur ? await d.store.userById(cur) : null; const u = g?.guest ? g.id : uid()
    await d.store.saveUser({ id: u, email: b.email, passwordHash: await d.crypto.hash(b.password), guest: false }); await open(c, u); return c.json({ ok: true })
  })
  app.post('/auth/login', async (c) => { const b = (await c.req.json().catch(() => ({}))) as { email?: unknown; password?: unknown }; const email = String(b.email ?? '').trim().toLowerCase(), pw = String(b.password ?? '').slice(0, 200); limit('l' + ip(c), 30, 9e5); limit('e' + email, 8, 9e5); const u = await d.store.userByEmail(email); const ok = u?.passwordHash ? await d.crypto.verify(pw, u.passwordHash) : (await d.crypto.hash(pw), false); if (!ok) throw new Fail(401, 'Correo o contraseña incorrectos.'); await open(c, u!.id); return c.json({ ok: true }) })
  app.post('/auth/logout', async (c) => { const t = cookie(c); if (t) await d.store.dropSession(await d.crypto.digest(t)); setCookie(c, '', 0); return c.json({ ok: true }) })

  app.use(async (c, next) => { const t = cookie(c); const u = t ? await d.store.session(await d.crypto.digest(t)) : null; const row = u ? await d.store.userById(u) : null; if (!row) throw new Fail(401, 'Inicia sesión para continuar.'); c.set('user', row.id); c.set('guest', row.guest); c.set('email', row.email); await next() })

  const all = async <T,>(u: string, t: Table) => (await d.store.list(u, t)) as unknown as T[]
  const profileOf = async (u: string) => ((await d.store.one(u, 'profiles')) as unknown as Profile | null)
  app.get('/snapshot', async (c) => {
    const u = c.get('user'); const [profile, shopping, body, garments, outfits, collections, events, wears, feedback, imported, productActions, purchases, trips, consents, challenges, garmentModels] = await Promise.all([profileOf(u), d.store.one(u, 'shoppingPrefs'), d.store.one(u, 'bodyProfiles'), all(u, 'garments'), all(u, 'outfits'), all(u, 'collections'), all(u, 'events'), all(u, 'wears'), all(u, 'feedback'), all(u, 'products'), all(u, 'productActions'), all(u, 'purchases'), all(u, 'trips'), all(u, 'consents'), all(u, 'challenges'), all(u, 'garmentModels')])
    return c.json({ user: { id: u, email: c.get('email'), guest: c.get('guest') }, profile, shopping: shopping ?? defaultShopping(), body: body as unknown as BodyProfile | null, garments, outfits, collections, events, wears, feedback, products: [...imported, ...(d.catalog?.sources.length ? [] : demoProducts)], productActions, purchases, trips, consents, challenges, garmentModels, integrations: live(d) } as unknown as Snapshot)
  })
  app.put('/profile', async (c) => { const b = await json(c, profileSchema); await d.store.setOne(c.get('user'), 'profiles', b as Row); return c.json(b) })
  app.put('/shopping', async (c) => { const b = await json(c, shoppingSchema); await d.store.setOne(c.get('user'), 'shoppingPrefs', b as Row); return c.json(b) })
  app.put('/body', async (c) => { const b = await json(c, bodySchema); if (b.photoId && !(await d.store.get(c.get('user'), 'images', b.photoId))) throw new Fail(404, 'Esa foto ya no existe'); await d.store.setOne(c.get('user'), 'bodyProfiles', b as Row); return c.json(b) })

  // — colecciones de datos
  app.put('/c/:table/:id', async (c) => {
    const t = c.req.param('table') as Editable; const s = SCHEMAS[t]; if (!Object.hasOwn(SCHEMAS, t) || !s) throw new Fail(404, 'No existe'); const key = id.parse(c.req.param('id')); const u = c.get('user'); const b = (await json(c, s)) as Row; const old = await d.store.get(u, t, key)
    for (const [f, rt] of REFS[t] ?? []) if (b[f] && !(await d.store.get(u, rt, b[f] as string))) throw new Fail(422, 'Hace referencia a algo que ya no existe.')
    if (t === 'garmentModels') { if (!(await d.store.get(u, 'garments', key))) throw new Fail(422, 'Esa prenda ya no existe.'); for (const f of ['backImageId', 'sideImageId']) if (old?.[f] && old[f] !== b[f]) await dropImage(u, old[f] as string) }
    const row = { ...b, id: key, createdAt: old?.createdAt ?? now().toISOString() }; await d.store.put(u, t, row); return c.json(row)
  })
  app.delete('/c/:table/:id', async (c) => { const t = c.req.param('table') as Editable | 'products' | 'conversations'; if (!Object.hasOwn(SCHEMAS, t) && t !== 'products' && t !== 'conversations') throw new Fail(404, 'No existe'); const u = c.get('user'), key = id.parse(c.req.param('id')); if (t === 'garments') { const g = (await d.store.get(u, t, key)) as unknown as Garment | null; if (g?.imageId) await dropImage(u, g.imageId); await dropModel(u, key) } if (t === 'garmentModels') await dropModel(u, key); await d.store.del(u, t, key); return c.json({ ok: true }) })
  app.post('/capsule', async (c) => { const u = c.get('user'); const have = await all<Garment>(u, 'garments'); if (have.some((g) => g.origin === 'muestra')) return c.json(have); const g = capsule(now().toISOString(), uid); for (const x of g) await d.store.put(u, 'garments', x as unknown as Row); return c.json([...have, ...g]) })
  app.delete('/capsule', async (c) => { const u = c.get('user'); for (const g of await all<Garment>(u, 'garments')) if (g.origin === 'muestra') await d.store.del(u, 'garments', g.id); return c.json(await all(u, 'garments')) })

  // — imágenes
  const dropImage = async (u: string, i: string) => { await d.blobs.del(`${u}/${i}`); await d.store.del(u, 'images', i) }
  const dropModel = async (u: string, key: string) => { const m = (await d.store.get(u, 'garmentModels', key)) as unknown as GarmentModel | null; if (!m) return; for (const i of [m.backImageId, m.sideImageId]) if (i) await dropImage(u, i); await d.store.del(u, 'garmentModels', key) }
  const granted = async (u: string, kind: string) => (await all<{ kind: string; granted: boolean }>(u, 'consents')).find((x) => x.kind === kind)?.granted ?? false
  const saveImage = async (u: string, kind: string, body: Uint8Array) => { const mime = sniff(body); if (!mime) throw new Fail(422, 'Solo se admiten fotos JPG, PNG o WebP.'); const i = uid(); const expiresAt = kind === 'prenda' ? null : new Date(now().getTime() + (d.bodyRetentionDays ?? 30) * 864e5).toISOString(); await d.blobs.put(`${u}/${i}`, body); const row = { id: i, kind, mime, bytes: body.length, expiresAt, createdAt: now().toISOString() }; await d.store.put(u, 'images', row); return row }
  app.post('/images', async (c) => { const u = c.get('user'); limit('i' + u, 120, 36e5); const kind = z.enum(['prenda', 'cuerpo', 'resultado']).parse(c.req.query('kind')); if (kind !== 'prenda' && !(await granted(u, 'fotos-cuerpo'))) throw new Fail(403, 'Necesitamos tu consentimiento para guardar fotos tuyas.'); return c.json(await saveImage(u, kind, new Uint8Array(await c.req.arrayBuffer()))) })
  app.get('/images', async (c) => c.json(await all(c.get('user'), 'images')))
  app.get('/images/:id', async (c) => { const u = c.get('user'), i = id.parse(c.req.param('id')); const m = await d.store.get(u, 'images', i); const b = m && (!m.expiresAt || (m.expiresAt as string) > now().toISOString()) ? await d.blobs.get(`${u}/${i}`) : null; if (!m || !b) throw new Fail(404, 'Esa foto ya no existe'); return c.body(b as Uint8Array<ArrayBuffer>, 200, { 'Content-Type': m.mime as string, 'Cache-Control': 'private, max-age=3600', 'Content-Security-Policy': "default-src 'none'" }) })
  app.delete('/images/:id', async (c) => { await dropImage(c.get('user'), id.parse(c.req.param('id'))); return c.json({ ok: true }) })
  app.delete('/body-photos', async (c) => { const u = c.get('user'); let n = 0; for (const i of await all<{ id: string; kind: string }>(u, 'images')) if (i.kind !== 'prenda') { await dropImage(u, i.id); n++ } return c.json({ deleted: n }) })

  // — IA
  const needAi = async (u: string) => { if (!d.ai) throw new Fail(503, 'El reconocimiento por IA no está conectado en este servidor.'); if (!(await granted(u, 'ia-externa'))) throw new Fail(403, 'Activa antes el análisis con IA externa.'); limit('ai' + u, d.aiPerDay ?? 80, 864e5); return d.ai }
  app.post('/recognize', async (c) => { const u = c.get('user'); const ai = await needAi(u); const b = new Uint8Array(await c.req.arrayBuffer()); const mime = sniff(b); if (!mime) throw new Fail(422, 'Solo se admiten fotos JPG, PNG o WebP.'); if (b.length > 5e6) throw new Fail(413, 'Reduce la foto a menos de 5 MB.'); try { return c.json(await recognize(ai, mime, b64(b))) } catch (e) { console.error('[recognize]', (e as Error).message); throw new Fail(502, 'La IA no ha podido leer esta foto. Completa los datos a mano.') } })
  const weatherFor = async (p: Profile | null): Promise<Weather> => {
    if (p?.manualTemp != null) return { temp: p.manualTemp, rain: p.manualRain ? 80 : 5, wind: 5, source: 'manual', place: p.city || null, label: 'Indicado por ti' }
    if (d.weather && p?.cityLat != null && p.cityLon != null) try { return await d.weather.now(p.cityLat, p.cityLon, p.city) } catch (e) { console.error('[clima]', (e as Error).message) }
    return { ...seasonalWeather(now(), p?.cityLat != null && p.cityLat < 0), place: p?.city || null }
  }
  app.get('/weather', async (c) => c.json(await weatherFor(await profileOf(c.get('user')))))
  app.get('/places', async (c) => { if (!d.weather) return c.json([]); const q = (c.req.query('q') ?? '').slice(0, 80); if (q.length < 2) return c.json([]); try { return c.json(await d.weather.find(q)) } catch { throw new Fail(502, 'No se puede buscar ciudades ahora.') } })
  app.get('/forecast', async (c) => { const q = z.object({ lat: z.coerce.number(), lon: z.coerce.number(), from: date, to: date }).parse(c.req.query()); if (!d.weather) return c.json(null); try { return c.json(await d.weather.range(q.lat, q.lon, q.from, q.to)) } catch { return c.json(null) } })
  app.get('/conversations', async (c) => c.json(await all(c.get('user'), 'conversations')))
  app.post('/stylist', async (c) => {
    const u = c.get('user'); limit('s' + u, 200, 36e5); const b = await json(c, z.object({ id: id, text: txt(1200).min(1), focus: z.number().int().min(0).max(2).optional() }))
    const [profile, garments, feedback, old] = await Promise.all([profileOf(u), all<Garment>(u, 'garments'), all<never>(u, 'feedback'), d.store.get(u, 'conversations', b.id)])
    const world: World = { profile, garments, feedback, weather: await weatherFor(profile) }; const at = now().toISOString()
    const conv = (old as unknown as Conversation | null) ?? { id: b.id, title: b.text.slice(0, 60), turns: [], context: null, constraints: emptyConstraints(), createdAt: at, updatedAt: at }
    const last = [...conv.turns].reverse().find((t) => t.looks?.length); const state = { context: conv.context, constraints: conv.constraints, looks: last?.looks ?? [], focus: b.focus ?? last?.focus ?? 0 }
    let r = localStylist(b.text, state, world)
    if (d.ai && garments.length > 2 && (await granted(u, 'ia-externa'))) try {
      limit('ai' + u, d.aiPerDay ?? 80, 864e5)
      const dna = computeDna(profile, garments, feedback); const hist = [...conv.turns.map((t) => ({ role: t.role === 'user' ? ('user' as const) : ('assistant' as const), content: t.text })), { role: 'user' as const, content: b.text }]
      const a = await style(d.ai, hist, world, r.context, `${dnaPhrase(dna)} Colores: ${dna.colors.map((x) => x.name).join(', ')}. Cortes: ${dna.fits.join(', ')}.`, state.looks.map((l) => l.ids))
      const ctx: LookContext = { ...r.context, occasion: a.occasion as LookContext['occasion'], formality: Math.max(1, Math.min(5, a.formality)), styles: a.styles as LookContext['styles'], weather: { ...r.context.weather, temp: a.temperature, rain: a.rain ? Math.max(70, r.context.weather.rain) : Math.min(40, r.context.weather.rain) } }
      const looks = verifyLooks(a.looks.map((l) => l.garmentIds), world, ctx); if (looks.length) r = { text: a.reply, looks, focus: Math.max(0, Math.min(looks.length - 1, Math.round(a.focus))), context: ctx, constraints: r.constraints, engine: 'ia' }
    } catch (e) { console.error('[estilista]', (e as Error).message) }
    conv.turns = [...conv.turns, { id: uid(), role: 'user' as const, text: b.text, at }, { id: uid(), role: 'stylist' as const, text: r.text, looks: r.looks, focus: r.focus, engine: r.engine, at: now().toISOString() }].slice(-60); conv.context = r.context; conv.constraints = r.constraints; conv.updatedAt = now().toISOString()
    await d.store.put(u, 'conversations', conv as unknown as Row); return c.json(conv)
  })

  // — tiendas
  app.post('/products/import', async (c) => {
    if (!d.readProduct) throw new Fail(503, 'La lectura de tiendas necesita el servidor de DRESSUP; esta vista previa no puede salir a internet.')
    const u = c.get('user'); limit('p' + u, 40, 36e5); const { url } = await json(c, z.object({ url: z.string().url().max(2000) })); const p = await d.readProduct(url); const w = inferWearable(p.name, p.color); const { certain, ...attrs } = w
    const same = (await all<{ id: string; url: string }>(u, 'products')).find((x) => x.url === p.url)
    const row = { ...attrs, id: same?.id ?? uid(), name: p.name, brand: p.brand, price: p.price, source: 'verificado', priceWas: p.priceWas, currency: p.currency, sizes: p.sizes, store: p.store, url: p.url, imageUrl: p.image, availability: p.availability, checkedAt: now().toISOString(), sampleKey: null, description: p.description, feed: 'enlace', images: p.images, colors: p.colors, material: p.material, model3d: p.model3d, createdAt: now().toISOString() }
    await d.store.put(u, 'products', row); return c.json({ product: row, certain })
  })
  /** Vuelve a leer la ficha en la tienda. Solo fichas leídas por DRESSUP: los catálogos autorizados se renuevan solos. */
  app.post('/products/:id/refresh', async (c) => {
    const u = c.get('user'); limit('p' + u, 40, 36e5); const pid = id.parse(c.req.param('id')); const saved = (await d.store.get(u, 'products', pid)) as unknown as (Product & { createdAt: string }) | null; const p = saved ?? d.catalog?.get(pid); if (!p?.url || p.source !== 'verificado') throw new Fail(404, 'No hay ficha que consultar.'); if (p.feed && !['enlace', 'web'].includes(p.feed)) throw new Fail(422, 'El precio de este catálogo se actualiza solo.'); if (!d.readProduct) throw new Fail(503, 'Necesita el servidor de DRESSUP.')
    const f = await d.readProduct(p.url); const row = { ...p, price: f.price, priceWas: f.priceWas, currency: f.currency, sizes: f.sizes, availability: f.availability, images: f.images.length ? f.images : p.images, checkedAt: now().toISOString() }; if (saved) await d.store.put(u, 'products', row as unknown as Row); return c.json(row)
  })
  app.get('/products/search', async (c) => {
    const u = c.get('user'); limit('b' + u, 240, 36e5); const q = z.object({ q: txt(120).min(2), max: z.coerce.number().positive().max(1e6).optional(), category: cat.optional(), limit: z.coerce.number().int().min(1).max(60).default(40) }).parse(c.req.query())
    if (!d.catalog?.sources.length) throw new Fail(503, 'Todavía no hay ninguna tienda conectada.'); const country = COUNTRY[(await profileOf(u))?.country ?? ''] ?? 'ES'
    const r = await d.catalog.search({ q: q.q, max: q.max ?? null, category: (q.category ?? null) as Product['category'] | null, country, limit: q.limit }); if (!r.products.length && r.failed.length) throw new Fail(502, `${r.failed.join(' y ')} no responde ahora mismo.`); return c.json(r)
  })
  /** Solo se guarda lo que entregó una fuente: el navegador manda el identificador, nunca los datos. */
  app.post('/products/keep', async (c) => { const u = c.get('user'); const b = await json(c, z.object({ id })); const p = d.catalog?.get(b.id); if (!p) { const old = await d.store.get(u, 'products', b.id); if (old) return c.json(old); throw new Fail(404, 'Ese resultado ha caducado. Vuelve a buscarlo.') } await d.store.put(u, 'products', { ...p, createdAt: now().toISOString() } as unknown as Row); return c.json(p) })
  app.get('/products/:id/image', async (c) => { const pid = id.parse(c.req.param('id')), n = Math.max(0, Math.min(7, Number(c.req.query('n')) || 0)); const p = (d.catalog?.get(pid) ?? (await d.store.get(c.get('user'), 'products', pid))) as unknown as Product | null; const src = p?.images?.[n] ?? (n ? null : p?.imageUrl); if (!src || !d.fetchImage) throw new Fail(404, 'Sin imagen'); const r = await d.fetchImage(src); const mime = r && sniff(r.body); if (!r || !mime) throw new Fail(404, 'Sin imagen'); return c.body(r.body as Uint8Array<ArrayBuffer>, 200, { 'Content-Type': mime, 'Cache-Control': 'private, max-age=86400' }) })

  // — derechos sobre los datos
  app.get('/export', async (c) => { const u = c.get('user'); const out: Record<string, unknown> = { perfil: await profileOf(u), compras: await d.store.one(u, 'shoppingPrefs'), cuerpo: await d.store.one(u, 'bodyProfiles') }; for (const t of ['garments', 'outfits', 'collections', 'events', 'wears', 'feedback', 'products', 'productActions', 'purchases', 'trips', 'consents', 'challenges', 'conversations', 'images', 'garmentModels'] as Table[]) out[t] = await all(u, t); return c.json(out, 200, { 'Content-Disposition': 'attachment; filename="dressup-mis-datos.json"' }) })
  app.delete('/account', async (c) => { const u = c.get('user'); for (const i of await all<{ id: string }>(u, 'images')) await d.blobs.del(`${u}/${i.id}`); await d.store.deleteUser(u); setCookie(c, '', 0); return c.json({ ok: true }) })
  return app
}
/** Borra las fotos personales caducadas. Se ejecuta cada hora. */
export async function purge(d: Pick<Deps, 'store' | 'blobs'>, now = new Date()) { const e = await d.store.expiredImages(now.toISOString()); for (const i of e) { await d.blobs.del(`${i.userId}/${i.id}`); await d.store.del(i.userId, 'images', i.id) } return e.length }
