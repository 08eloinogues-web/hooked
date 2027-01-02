import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
const kdf = (p: string, s: Buffer) => new Promise<Buffer>((ok, no) => scrypt(p.normalize('NFKC'), s, 64, { N: 32768, r: 8, p: 1, maxmem: 128 * 1024 * 1024 }, (e, k) => (e ? no(e) : ok(k))))
export const nodeCrypto = {
  async hash(p: string) { const s = randomBytes(16); return `scrypt$${s.toString('base64')}$${(await kdf(p, s)).toString('base64')}` },
  async verify(p: string, h: string) { const [, s, k] = h.split('$'); const a = await kdf(p, Buffer.from(s!, 'base64')), b = Buffer.from(k!, 'base64'); return a.length === b.length && timingSafeEqual(a, b) },
  token: () => randomBytes(32).toString('base64url'),
  digest: async (t: string) => createHash('sha256').update(t).digest('hex'),
}
export type Crypto = typeof nodeCrypto
