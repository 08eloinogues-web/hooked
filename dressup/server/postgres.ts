import { readFileSync } from 'node:fs'
import type { IndexRow, Row, Single, Store, Table, UserRow } from './store'

/** Mínimo común entre `pg` y PGlite. */
export interface Sql { query(text: string, params?: unknown[]): Promise<{ rows: Row[]; rowCount?: number | null; affectedRows?: number }> }
export interface Conn extends Sql { tx<T>(fn: (q: Sql) => Promise<T>): Promise<T>; exec(sql: string): Promise<void>; close(): Promise<void> }

const snake = (s: string) => s.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase())
const camel = (s: string) => s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase())
const JSONB = new Set(['days', 'turns', 'context', 'constraints'])
const DATES = new Set(['date', 'from', 'to', 'last_worn'])
const out = (r: Row): Row => Object.fromEntries(Object.entries(r).filter(([k]) => k !== 'user_id').map(([k, v]) => [camel(k), v instanceof Date ? (DATES.has(k) ? new Date(v.getTime() - v.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) : v.toISOString()) : v]))

export async function openPostgres(url: string | undefined, dir: string): Promise<Conn> {
  if (url) {
    const { default: pg } = await import('pg'); const pool = new pg.Pool({ connectionString: url, max: 10 })
    return {
      query: (t, p) => pool.query(t, p as unknown[]), exec: async (s) => void (await pool.query(s)), close: () => pool.end(),
      async tx(fn) { const c = await pool.connect(); try { await c.query('BEGIN'); const r = await fn({ query: (t, p) => c.query(t, p as unknown[]) }); await c.query('COMMIT'); return r } catch (e) { await c.query('ROLLBACK'); throw e } finally { c.release() } },
    }
  }
  const { PGlite } = await import('@electric-sql/pglite'); const db = new PGlite(dir); await db.waitReady
  return { query: (t, p) => db.query(t, p) as never, exec: async (s) => void (await db.exec(s)), close: () => db.close(), tx: (fn) => db.transaction((t) => fn({ query: (x, p) => t.query(x, p) as never })) as never }
}
export class PostgresStore implements Store {
  constructor(private db: Conn) {}
  static async open(url: string | undefined, dir: string) { const db = await openPostgres(url, dir); await db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8')); return new PostgresStore(db) }
  close() { return this.db.close() }
  /** Transacción con el rol sin privilegios y el usuario fijado: RLS decide qué filas existen. */
  as<T>(user: string, fn: (q: Sql) => Promise<T>) { return this.db.tx(async (q) => { await q.query('SET LOCAL ROLE dressup_app'); await q.query(`SELECT set_config('app.user_id', $1, true)`, [user]); return fn(q) }) }
  async list(u: string, t: Table) { return this.as(u, async (q) => (await q.query(`SELECT * FROM ${snake(t)} ORDER BY created_at DESC`)).rows.map(out)) }
  async get(u: string, t: Table, id: string) { return this.as(u, async (q) => { const r = (await q.query(`SELECT * FROM ${snake(t)} WHERE id = $1`, [id])).rows[0]; return r ? out(r) : null }) }
  private upsert(t: string, key: string, u: string, row: Row): [string, unknown[]] {
    const e = Object.entries({ ...row, userId: u }).filter(([, v]) => v !== undefined).map(([k, v]) => [snake(k), v] as const); if (e.some(([k]) => !/^[a-z0-9_]+$/.test(k))) throw new Error('columna no válida')
    const cols = e.map(([k]) => `"${k}"`)
    return [`INSERT INTO ${t} (${cols.join(',')}) VALUES (${e.map(([k], i) => `$${i + 1}${JSONB.has(k) ? '::jsonb' : ''}`).join(',')}) ON CONFLICT (${key}) DO UPDATE SET ${e.filter(([k]) => k !== 'id' && k !== 'user_id').map(([k]) => `"${k}" = EXCLUDED."${k}"`).join(',')}`, e.map(([k, v]) => (JSONB.has(k) && v !== null ? JSON.stringify(v) : v))]
  }
  async put(u: string, t: Table, row: Row) { await this.as(u, (q) => q.query(...this.upsert(snake(t), t === 'products' ? 'user_id, id' : 'id', u, row))) }
  async del(u: string, t: Table, id: string) { return this.as(u, async (q) => { const r = await q.query(`DELETE FROM ${snake(t)} WHERE id = $1 RETURNING id`, [id]); return r.rows.length > 0 }) }
  async one(u: string, t: Single) { return this.as(u, async (q) => { const r = (await q.query(`SELECT * FROM ${snake(t)}`)).rows[0]; return r ? out(r) : null }) }
  async setOne(u: string, t: Single, row: Row) { await this.as(u, (q) => q.query(...this.upsert(snake(t), 'user_id', u, row))) }
  async indexPut(rows: IndexRow[]) { await this.db.tx(async (q) => { for (const r of rows) await q.query('INSERT INTO catalog_index (id,source,item,checked_at) VALUES ($1,$2,$3::jsonb,$4) ON CONFLICT (id) DO UPDATE SET source=$2, item=$3::jsonb, checked_at=$4', [r.id, r.source, JSON.stringify(r.item), r.checkedAt]) }) }
  async indexAll(since: string) { return (await this.db.query('SELECT id, source, item, checked_at FROM catalog_index WHERE checked_at >= $1 ORDER BY checked_at DESC LIMIT 200000', [since])).rows.map((r) => ({ id: r.id as string, source: r.source as string, item: r.item, checkedAt: new Date(r.checked_at as string).toISOString() })) }
  async indexDrop(before: string) { await this.db.query('DELETE FROM catalog_index WHERE checked_at < $1', [before]) }
  private user(r?: Row): UserRow | null { return r ? { id: r.id as string, email: r.email as string | null, passwordHash: r.password_hash as string | null, guest: r.guest as boolean } : null }
  async userById(id: string) { return this.user((await this.db.query('SELECT * FROM users WHERE id=$1', [id])).rows[0]) }
  async userByEmail(e: string) { return this.user((await this.db.query('SELECT * FROM users WHERE email=$1', [e])).rows[0]) }
  async saveUser(u: UserRow) { await this.db.query('INSERT INTO users (id,email,password_hash,guest) VALUES ($1,$2,$3,$4) ON CONFLICT (id) DO UPDATE SET email=$2, password_hash=$3, guest=$4', [u.id, u.email, u.passwordHash, u.guest]) }
  async deleteUser(id: string) { await this.db.query('DELETE FROM users WHERE id=$1', [id]) }
  async addSession(h: string, u: string, x: string) { await this.db.query('INSERT INTO sessions (token_hash,user_id,expires_at) VALUES ($1,$2,$3)', [h, u, x]); await this.db.query('DELETE FROM sessions WHERE expires_at < now()') }
  async session(h: string) { return ((await this.db.query('SELECT user_id FROM sessions WHERE token_hash=$1 AND expires_at > now()', [h])).rows[0]?.user_id as string) ?? null }
  async dropSession(h: string) { await this.db.query('DELETE FROM sessions WHERE token_hash=$1', [h]) }
  async expiredImages(now: string) { return (await this.db.query('SELECT id, user_id FROM images WHERE expires_at < $1', [now])).rows.map((r) => ({ id: r.id as string, userId: r.user_id as string })) }
}
