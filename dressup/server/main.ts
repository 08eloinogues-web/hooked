import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createApp, purge, type Deps } from './app'
import { nodeCrypto } from './auth'
import { EncryptedDisk } from './blobs'
import { describeIntegrations } from './integrations'
import { PostgresStore } from './postgres'
import { anthropicClient } from './providers/anthropic'
import { Discovery } from './providers/discovery'
import { safeFetch } from './providers/products'
import { catalogFromEnv } from './providers/catalog'
import { openMeteo, weatherHealth } from './providers/weather'

if (existsSync('.env')) process.loadEnvFile('.env')
const E = process.env; const data = E.DATA_DIR || 'data'; const prod = E.NODE_ENV === 'production'; const ai = !!(E.ANTHROPIC_API_KEY || E.ANTHROPIC_AUTH_TOKEN || E.ANTHROPIC_PROFILE)
const blobs = new EncryptedDisk(join(data, 'fotos'), E.PHOTO_KEY); const store = await PostgresStore.open(E.DATABASE_URL, join(data, 'pg'))
const catalog = catalogFromEnv(E); const web = new Discovery(store, (E.DISCOVER_SITES ?? '').split(/[\s,]+/).filter(Boolean), { perSite: Number(E.DISCOVER_PER_SITE) || undefined, locale: E.DISCOVER_LOCALE || undefined }); await web.load(); catalog.web = web
const deps: Deps = { store, blobs, crypto: nodeCrypto, weather: openMeteo, ai: ai ? anthropicClient() : null, catalog, readProduct: web.read, fetchImage: async (u) => safeFetch(u, 'image/webp,image/jpeg,image/png', 12_000_000), secure: E.COOKIE_SECURE ? E.COOKIE_SECURE === '1' : prod, integrations: describeIntegrations({ ai, sources: catalog.sources.map((x) => x.id), weather: true, shop: true, db: E.DATABASE_URL ? 'postgres' : 'pglite' }), health: () => ({ clima: weatherHealth.ok, ...Object.fromEntries(catalog.sources.map((s) => [s.id, catalog.health[s.id] ?? null])) }) }
void openMeteo.now(40.42, -3.7, null).catch(() => {})
const root = new Hono(); const api = createApp(deps)
root.use(async (c, next) => { await next(); c.header('X-Frame-Options', 'DENY'); c.header('Referrer-Policy', 'strict-origin-when-cross-origin'); c.header('Permissions-Policy', 'camera=(self), geolocation=(self), microphone=()'); if (!c.req.path.startsWith('/api')) c.header('Content-Security-Policy', "default-src 'self'; script-src 'self' 'wasm-unsafe-eval' blob:; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' data: blob:; font-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'") })
/** Identidad de DRESSUP ante el catálogo de Shopify. */
root.get('/ucp/agent.json', (c) => c.json({ ucp: { version: E.UCP_VERSION || '2026-08-25', capabilities: { 'dev.ucp.shopping.catalog.search': [{ version: E.UCP_VERSION || '2026-08-25' }] } }, name: 'DRESSUP' }))
root.all('/api/*', (c) => { const inc = (c.env as { incoming?: { socket?: { remoteAddress?: string } } }).incoming; const fwd = E.TRUST_PROXY === '1' ? c.req.header('x-forwarded-for')?.split(',').at(-1)?.trim() : undefined; return api.fetch(c.req.raw, { ip: fwd ?? inc?.socket?.remoteAddress ?? 'local' }) })
if (existsSync('dist/index.html')) { root.use('/assets/*', async (c, n) => { await n(); c.header('Cache-Control', 'public, max-age=31536000, immutable') }); root.use(serveStatic({ root: 'dist' })); const html = readFileSync('dist/index.html', 'utf8'); root.get('*', (c) => c.html(html)) }
const port = Number(E.PORT || 8787); const srv = serve({ fetch: root.fetch, port, hostname: E.HOST || '0.0.0.0' }, () => console.log(`DRESSUP en http://localhost:${port}`))
const tick = () => purge(deps).catch((e) => console.error('[purga]', e.message)); tick(); web.start(); setInterval(tick, 36e5).unref()
for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, () => { web.stop(); srv.close(); store.close().finally(() => process.exit(0)) })
