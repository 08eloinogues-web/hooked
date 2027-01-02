import { useMemo, useSyncExternalStore } from 'react'
import type { Challenge, Collection, Consent, Garment, GarmentModel, Outfit, Product, ProductAction, Profile, Purchase, ShoppingPrefs, Snapshot, StyleEvent, Trip, Wearable, WearLog, Weather, Feedback, BodyProfile, OccasionId } from '../../shared/types'
import { computeDna, feedbackFrom } from '../../shared/engine/dna'
import { defaultContext } from '../../shared/engine/looks'
import { emptyConstraints, engineInput, type World } from '../../shared/engine/stylist'
import { seasonalWeather } from '../../shared/engine/insights'
import { api, ApiError, forgetBlobs } from './api'

interface State { status: 'cargando' | 'fuera' | 'listo' | 'error'; error: string; data: Snapshot | null; weather: Weather; toasts: { id: number; text: string; undo?: () => void }[] }
let s: State = { status: 'cargando', error: '', data: null, weather: seasonalWeather(), toasts: [] }
const subs = new Set<() => void>(); const set = (p: Partial<State>) => { s = { ...s, ...p }; subs.forEach((f) => f()) }
export const getState = () => s
export const useApp = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => s)
export const useData = () => useApp().data!
export const uid = () => crypto.randomUUID()
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

let tid = 0
export function toast(text: string, undo?: () => void) { const id = ++tid; set({ toasts: [...s.toasts.slice(-2), { id, text, undo }] }); setTimeout(() => dismiss(id), undo ? 5500 : 3200) }
export const dismiss = (id: number) => set({ toasts: s.toasts.filter((t) => t.id !== id) })
export const fail = (e: unknown) => toast(e instanceof Error ? e.message : 'No se ha podido completar.')

export async function boot() {
  try { const data = await api.get<Snapshot>('/snapshot'); set({ status: 'listo', data, error: '' }); void refreshWeather() } catch (e) { if (e instanceof ApiError && e.status === 401) set({ status: 'fuera', data: null }); else set({ status: 'error', error: (e as Error).message }) }
}
export async function refreshWeather() { try { set({ weather: await api.get<Weather>('/weather') }) } catch { /* se mantiene la estimación estacional, ya etiquetada */ } }
export async function enter(mode: 'guest' | 'login' | 'register', email = '', password = '') { await api.send('POST', `/auth/${mode}`, mode === 'guest' ? undefined : { email, password }); await boot() }
export async function leave() { await api.send('POST', '/auth/logout'); forgetBlobs(); set({ status: 'fuera', data: null }) }
export async function deleteAccount() { await api.send('DELETE', '/account'); forgetBlobs(); set({ status: 'fuera', data: null }) }

// — escritura optimista con marcha atrás
interface Tables { garments: Garment; outfits: Outfit; collections: Collection; events: StyleEvent; wears: WearLog; feedback: Feedback; productActions: ProductAction; purchases: Purchase; trips: Trip; consents: Consent; challenges: Challenge; garmentModels: GarmentModel }
type T = keyof Tables
const patch = (p: Partial<Snapshot>) => { if (s.data) set({ data: { ...s.data, ...p } }) }
const listOf = <K extends T>(t: K) => s.data![t] as unknown as Tables[K][]
const swap = (t: T, rows: unknown[]) => patch({ [t]: rows } as unknown as Partial<Snapshot>)
export async function put<K extends T>(t: K, row: Omit<Tables[K], 'createdAt' | 'id'> & { id?: string; createdAt?: string }): Promise<Tables[K]> {
  const before = listOf(t); const full = { ...row, id: row.id ?? uid(), createdAt: row.createdAt ?? new Date().toISOString() } as unknown as Tables[K]; const old = before.find((x) => x.id === full.id)
  swap(t, old ? before.map((x) => (x.id === full.id ? full : x)) : [full, ...before])
  try { const { id, createdAt: _c, ...body } = full as { id: string; createdAt: string }; await api.send('PUT', `/c/${t}/${id}`, body); return full } catch (e) { const now = listOf(t); swap(t, old ? now.map((x) => (x.id === full.id ? old : x)) : now.filter((x) => x.id !== full.id)); throw e }
}
export async function del(t: T | 'products', id: string) { const before = s.data![t] as { id: string }[]; patch({ [t]: before.filter((x) => x.id !== id) } as never); try { await api.send('DELETE', `/c/${t}/${id}`) } catch (e) { patch({ [t]: before } as never); throw e } }
export async function saveProfile(p: Partial<Profile>) { const old = s.data!.profile; const base: Profile = old ?? { name: '', ageBand: '', presentation: 'mixto', country: 'España', language: 'es', styles: [], colors: [], avoidColors: [], brands: [], stores: [], fits: [], city: '', cityLat: null, cityLon: null, manualTemp: null, manualRain: false, onboarded: false, notifications: true }; const n = { ...base, ...p }; patch({ profile: n }); const { createdAt: _c, ...body } = n; try { await api.send('PUT', '/profile', body); if ('cityLat' in p || 'manualTemp' in p || 'manualRain' in p) void refreshWeather() } catch (e) { patch({ profile: old }); throw e } }
export async function saveShopping(p: Partial<ShoppingPrefs>) { const old = s.data!.shopping; const n = { ...old, ...p }; patch({ shopping: n }); try { await api.send('PUT', '/shopping', n) } catch (e) { patch({ shopping: old }); throw e } }
export async function saveBody(p: Partial<BodyProfile>) { const old = s.data!.body; const n: BodyProfile = { ...(old ?? { heightCm: null, chestCm: null, waistCm: null, hipsCm: null, fit: 'regular', width: 1, length: 1, photoId: null }), ...p }; patch({ body: n }); const b = n as BodyProfile & { createdAt?: string }; const { createdAt: _c, ...body } = b; try { await api.send('PUT', '/body', body) } catch (e) { patch({ body: old }); throw e } }
export async function capsule(on: boolean) { const g = await api.send<Garment[]>(on ? 'POST' : 'DELETE', '/capsule'); patch({ garments: g }) }
export const replaceProduct = (p: Product) => patch({ products: s.data!.products.map((x) => (x.id === p.id ? { ...x, ...p } : x)) })
export function addProduct(p: Product) { patch({ products: [p, ...s.data!.products.filter((x) => x.id !== p.id)] }) }
export const hasConsent = (k: Consent['kind']) => s.data?.consents.find((c) => c.kind === k)?.granted ?? false
export const setConsent = (kind: Consent['kind'], granted: boolean) => put('consents', { kind, granted })

// — acciones de estilo
export function react(kind: Feedback['kind'], target: Feedback['target'], refId: string, items: Wearable[]) { return put('feedback', { kind, target, refId, ...feedbackFrom(items) }).catch(() => {}) }
export const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x))
export const itemsOf = (ids: string[], pool: Garment[] = s.data!.garments) => ids.map((i) => pool.find((g) => g.id === i)).filter((g): g is Garment => !!g)
export async function saveLook(ids: string[], name: string, occasion: OccasionId, rationale: string, source: Outfit['source']): Promise<Outfit | null> {
  const ex = s.data!.outfits.find((o) => sameSet(o.garmentIds, ids)); if (ex) { await del('outfits', ex.id); toast('Quitado de guardados', () => void put('outfits', ex).catch(fail)); return null }
  const o = await put('outfits', { name, garmentIds: ids, occasion, notes: '', rationale, collectionIds: [], favorite: false, source }); void react('save', 'look', o.id, itemsOf(ids)); toast('Conjunto guardado'); return o
}
export async function wearLook(ids: string[], outfitId: string | null, date = today()) {
  if (s.data!.wears.some((w) => w.date === date && sameSet(w.garmentIds, ids))) return toast('Ya lo tenías apuntado hoy')
  await put('wears', { outfitId, garmentIds: ids, date }); for (const g of itemsOf(ids)) await put('garments', { ...g, wearCount: g.wearCount + 1, lastWorn: !g.lastWorn || g.lastWorn < date ? date : g.lastWorn }); void react('wear', 'look', outfitId ?? ids.join('|').slice(0, 300), itemsOf(ids)); toast('Apuntado: lo llevas hoy')
}
/** Un resultado de búsqueda pasa a ser tuyo cuando actúas sobre él; el servidor guarda su propia copia verificada. */
export async function keepProduct(p: Product) { if (p.source === 'demo' || s.data!.products.some((x) => x.id === p.id)) return p; const k = await api.send<Product>('POST', '/products/keep', { id: p.id }); addProduct(k); return k }
export async function toggleProduct(p: Product, kind: ProductAction['kind']) { await keepProduct(p); const old = s.data!.productActions.find((a) => a.productId === p.id); if (old) await del('productActions', old.id); if (old?.kind === kind) return false; await put('productActions', { productId: p.id, kind }); void react(kind === 'guardado' ? 'save' : 'reject', 'product', p.id, [p]); return true }

// — derivados
export function useDna() { const d = useData(); return useMemo(() => computeDna(d.profile, d.garments, d.feedback), [d.profile, d.garments, d.feedback]) }
export function useWorld(): World { const { data, weather } = useApp(); const d = data!; return useMemo(() => ({ profile: d.profile, garments: d.garments, feedback: d.feedback, weather }), [d.profile, d.garments, d.feedback, weather]) }
export function useEngine(occasion: OccasionId = 'diario') { const w = useWorld(); return useMemo(() => engineInput(w, defaultContext(occasion, w.weather), emptyConstraints()), [w, occasion]) }
