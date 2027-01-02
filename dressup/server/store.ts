/** Acceso a datos. Una sola interfaz con dos implementaciones: PostgreSQL (con RLS) y memoria (vista previa y pruebas). */
export type Row = Record<string, unknown>
export type Table = 'garments' | 'outfits' | 'collections' | 'events' | 'wears' | 'feedback' | 'products' | 'productActions' | 'purchases' | 'trips' | 'consents' | 'challenges' | 'conversations' | 'images' | 'garmentModels'
export type Single = 'profiles' | 'shoppingPrefs' | 'bodyProfiles'
export interface UserRow { id: string; email: string | null; passwordHash: string | null; guest: boolean }
export interface Store {
  list(user: string, table: Table): Promise<Row[]>
  get(user: string, table: Table, id: string): Promise<Row | null>
  put(user: string, table: Table, row: Row): Promise<void>
  del(user: string, table: Table, id: string): Promise<boolean>
  one(user: string, table: Single): Promise<Row | null>
  setOne(user: string, table: Single, row: Row): Promise<void>
  userById(id: string): Promise<UserRow | null>
  userByEmail(email: string): Promise<UserRow | null>
  saveUser(u: UserRow): Promise<void>
  deleteUser(id: string): Promise<void>
  addSession(hash: string, user: string, expires: string): Promise<void>
  session(hash: string): Promise<string | null>
  dropSession(hash: string): Promise<void>
  /** Índice común de productos. No contiene ningún dato de personas. */
  indexPut(rows: IndexRow[]): Promise<void>
  indexAll(since: string): Promise<IndexRow[]>
  indexDrop(before: string): Promise<void>
  expiredImages(now: string): Promise<{ id: string; userId: string }[]>
}
export interface IndexRow { id: string; source: string; item: unknown; checkedAt: string }
export class MemoryStore implements Store {
  users = new Map<string, UserRow>(); sessions = new Map<string, { user: string; expires: string }>(); rows = new Map<string, Map<string, Row>>(); singles = new Map<string, Row>()
  constructor(private onChange?: (s: MemoryStore) => void) {}
  index = new Map<string, IndexRow>()
  async indexPut(r: IndexRow[]) { for (const x of r) this.index.set(x.id, structuredClone(x)) }
  async indexAll(since: string) { return [...this.index.values()].filter((x) => x.checkedAt >= since) }
  async indexDrop(before: string) { for (const [k, x] of this.index) if (x.checkedAt < before) this.index.delete(k) }
  private t(u: string, t: string) { const k = `${u}/${t}`; let m = this.rows.get(k); if (!m) this.rows.set(k, (m = new Map())); return m }
  private ch() { this.onChange?.(this) }
  async list(u: string, t: Table) { return [...this.t(u, t).values()].map((r) => structuredClone(r)).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))) }
  async get(u: string, t: Table, id: string) { const r = this.t(u, t).get(id); return r ? structuredClone(r) : null }
  async put(u: string, t: Table, r: Row) { this.t(u, t).set(r.id as string, structuredClone(r)); this.ch() }
  async del(u: string, t: Table, id: string) { const ok = this.t(u, t).delete(id); this.ch(); return ok }
  async one(u: string, t: Single) { const r = this.singles.get(`${u}/${t}`); return r ? structuredClone(r) : null }
  async setOne(u: string, t: Single, r: Row) { this.singles.set(`${u}/${t}`, structuredClone(r)); this.ch() }
  async userById(id: string) { return this.users.get(id) ?? null }
  async userByEmail(e: string) { return [...this.users.values()].find((u) => u.email === e) ?? null }
  async saveUser(u: UserRow) { this.users.set(u.id, { ...u }); this.ch() }
  async deleteUser(id: string) { this.users.delete(id); for (const m of [this.rows, this.singles] as Map<string, unknown>[]) for (const k of [...m.keys()]) if (k.startsWith(id + '/')) m.delete(k); for (const [k, s] of this.sessions) if (s.user === id) this.sessions.delete(k); this.ch() }
  async addSession(h: string, user: string, expires: string) { this.sessions.set(h, { user, expires }); this.ch() }
  async session(h: string) { const s = this.sessions.get(h); return s && s.expires > new Date().toISOString() ? s.user : null }
  async dropSession(h: string) { this.sessions.delete(h); this.ch() }
  async expiredImages(now: string) { return [...this.rows].filter(([k]) => k.endsWith('/images')).flatMap(([k, m]) => [...m.values()].filter((r) => r.expiresAt && (r.expiresAt as string) < now).map((r) => ({ id: r.id as string, userId: k.split('/')[0]! }))) }
  dump() { return JSON.stringify({ users: [...this.users], sessions: [...this.sessions], singles: [...this.singles], rows: [...this.rows].map(([k, m]) => [k, [...m]]) }) }
  load(s: string) { const d = JSON.parse(s); this.users = new Map(d.users); this.sessions = new Map(d.sessions); this.singles = new Map(d.singles); this.rows = new Map(d.rows.map(([k, m]: [string, [string, Row][]]) => [k, new Map(m)])) }
}
