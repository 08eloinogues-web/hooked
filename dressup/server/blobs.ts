import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
export interface Blobs { put(key: string, data: Uint8Array): Promise<void>; get(key: string): Promise<Uint8Array | null>; del(key: string): Promise<void> }
/** Fotos cifradas en reposo (AES-256-GCM). Sustituible por S3 o Supabase Storage con la misma interfaz. */
export class EncryptedDisk implements Blobs {
  private key: Buffer
  constructor(private dir: string, hex?: string) {
    mkdirSync(dir, { recursive: true, mode: 0o700 }); const f = join(dir, '.key')
    if (hex) this.key = Buffer.from(hex, 'hex'); else { if (!existsSync(f)) writeFileSync(f, randomBytes(32).toString('hex'), { mode: 0o600 }); this.key = Buffer.from(readFileSync(f, 'utf8'), 'hex') }
    if (this.key.length !== 32) throw new Error('PHOTO_KEY debe tener 64 caracteres hexadecimales')
  }
  private path(k: string) { if (!/^[\w-]+\/[\w-]+$/.test(k)) throw new Error('clave no válida'); return join(this.dir, k + '.bin') }
  async put(k: string, data: Uint8Array) { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', this.key, iv); c.setAAD(Buffer.from(k)); const b = Buffer.concat([c.update(data), c.final()]); await mkdir(join(this.dir, k.split('/')[0]!), { recursive: true }); await writeFile(this.path(k), Buffer.concat([iv, c.getAuthTag(), b]), { mode: 0o600 }) }
  async get(k: string) { try { const b = await readFile(this.path(k)); const d = createDecipheriv('aes-256-gcm', this.key, b.subarray(0, 12)); d.setAAD(Buffer.from(k)); d.setAuthTag(b.subarray(12, 28)); return new Uint8Array(Buffer.concat([d.update(b.subarray(28)), d.final()])) } catch { return null } }
  async del(k: string) { await rm(this.path(k), { force: true }) }
}
