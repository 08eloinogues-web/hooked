import { useSyncExternalStore } from 'react'
/** Navegación por hash: un nombre de vista y, opcionalmente, un identificador. Funciona en servidor, PWA y vista previa. */
const read = () => { const [view = '', ...r] = decodeURIComponent(location.hash.slice(1)).split('--'); return { view: view || 'inicio', id: r.join('--') || null } }
let cur = read(); const subs = new Set<() => void>(); let state: unknown = null
const sync = () => { const n = read(); if (n.view !== cur.view || n.id !== cur.id) { cur = n; subs.forEach((f) => f()) } }
addEventListener('hashchange', sync)
export const useRoute = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => cur)
/** `data` viaja en memoria a la vista siguiente (por ejemplo, las prendas que se van a probar). */
export function go(view: string, id?: string | null, data: unknown = null) { state = data; const h = id ? `${view}--${id}` : view; if (location.hash.slice(1) === h) { cur = { ...cur }; subs.forEach((f) => f()) } else location.hash = h }
export function takeState<T>(): T | null { const x = state as T | null; state = null; return x }
