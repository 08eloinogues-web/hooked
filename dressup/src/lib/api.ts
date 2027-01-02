/** Cliente de la API. En la vista previa estática la misma API se ejecuta en el navegador. */
export class ApiError extends Error { constructor(m: string, public status: number) { super(m) } }
type Fetcher = (path: string, init?: RequestInit) => Promise<Response>
let fetcher: Fetcher = (p, i) => fetch('/api' + p, { credentials: 'same-origin', ...i })
export const setFetcher = (f: Fetcher) => { fetcher = f }
export async function raw(path: string, init?: RequestInit): Promise<Response> {
  let r: Response; try { r = await fetcher(path, init) } catch { throw new ApiError('Sin conexión. Revisa tu red e inténtalo de nuevo.', 0) }
  if (!r.ok) { const e = (await r.json().catch(() => null)) as { error?: string } | null; throw new ApiError(e?.error ?? 'No se ha podido completar.', r.status) } return r
}
export const api = {
  get: async <T>(p: string) => (await raw(p)).json() as Promise<T>,
  send: async <T>(method: 'POST' | 'PUT' | 'DELETE', p: string, body?: unknown) => (await raw(p, { method, ...(body === undefined ? {} : body instanceof Blob ? { body } : { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }) })).json() as Promise<T>,
}
// — imágenes privadas: se piden con sesión y se guardan en memoria
const urls = new Map<string, Promise<string>>()
export function blobUrl(path: string): Promise<string> { let u = urls.get(path); if (!u) { u = raw(path).then((r) => r.blob()).then((b) => URL.createObjectURL(b)); u.catch(() => urls.delete(path)); urls.set(path, u) } return u }
export function forgetBlobs() { for (const u of urls.values()) u.then(URL.revokeObjectURL, () => {}); urls.clear() }
