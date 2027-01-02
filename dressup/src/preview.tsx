/** Vista previa sin servidor: la misma API de DRESSUP corre en el navegador y guarda en IndexedDB. Sin IA externa, clima real ni tiendas. */
import { createRoot } from 'react-dom/client'
import './index.css'
import { createApp } from '../server/app'
import { describeIntegrations } from '../server/integrations'
import { MemoryStore } from '../server/store'
import { App } from './app'
import { setFetcher } from './lib/api'
import { boot } from './lib/store'

const mem = new Map<string, unknown>()
const db: Promise<IDBDatabase | null> = new Promise((ok) => { try { const r = indexedDB.open('dressup', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null) } catch { ok(null) } })
const op = async <T,>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> => { const d = await db; if (!d) return undefined; return new Promise((ok) => { try { const r = f(d.transaction('kv', mode).objectStore('kv')); r.onsuccess = () => ok(r.result); r.onerror = () => ok(undefined) } catch { ok(undefined) } }) }
const kv = { get: async <T,>(k: string) => (mem.get(k) ?? (await op('readonly', (s) => s.get(k)))) as T | undefined, set: async (k: string, v: unknown) => { mem.set(k, v); await op('readwrite', (s) => s.put(v, k)) }, del: async (k: string) => { mem.delete(k); await op('readwrite', (s) => s.delete(k)) } }
const hex = (b: ArrayBuffer | Uint8Array<ArrayBuffer>) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
const off = async (): Promise<never> => { throw new Error('La vista previa no tiene cuentas.') }

async function start() {
  const store = new MemoryStore((s) => void kv.set('datos', s.dump())); const old = await kv.get<string>('datos'); if (old) try { store.load(old) } catch { /* datos ilegibles: se empieza de cero */ }
  let token = await kv.get<string>('sesion')
  const app = createApp({
    store, blobs: { put: (k, d) => kv.set('f/' + k, d.slice()), get: async (k) => (await kv.get<Uint8Array>('f/' + k)) ?? null, del: (k) => kv.del('f/' + k) },
    crypto: { hash: off, verify: off, token: () => hex(crypto.getRandomValues(new Uint8Array(32))), digest: async (t) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))) },
    weather: null, ai: null, catalog: null, readProduct: null, fetchImage: null, secure: true, session: { get: () => token, set: (v) => { token = v || undefined; void kv.set('sesion', v) } },
    integrations: describeIntegrations({ ai: false, sources: [], weather: false, shop: false, db: 'navegador', preview: true }),
  })
  setFetcher(async (p, i) => app.fetch(new Request('https://dressup.local/api' + p, i), { ip: 'local' }))
  void boot(); createRoot(document.getElementById('root')!).render(<App />)
}
void start()
