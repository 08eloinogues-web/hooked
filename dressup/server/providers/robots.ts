import { FetchError, safeFetch } from './products'
/** Permisos que publica cada tienda para lectores automáticos: robots.txt (RFC 9309) y reserva de minería de datos (TDMRep). Se respetan siempre. */
export const BOT = 'dressupbot'
type Rule = { allow: boolean; path: string }
export interface Policy { rules: Rule[]; delay: number; sitemaps: string[]; /** true si la tienda no se puede leer */ closed: boolean }
const OPEN: Policy = { rules: [], delay: 0, sitemaps: [], closed: false }, CLOSED: Policy = { ...OPEN, closed: true }
/** Comodines de robots.txt en tiempo lineal: los patrones vienen de fuera y no deben poder bloquear el servidor. */
export function glob(p: string, path: string): boolean {
  const end = p.endsWith('$'), parts = (end ? p.slice(0, -1) : p).split('*'); if (!path.startsWith(parts[0]!)) return false; let i = parts[0]!.length; if (parts.length === 1) return !end || i === path.length
  for (const x of parts.slice(1, -1)) { const k = path.indexOf(x, i); if (k < 0) return false; i = k + x.length } const z = parts[parts.length - 1]!; return end ? path.length - z.length >= i && path.endsWith(z) : path.indexOf(z, i) >= 0
}
export function parseRobots(text: string, bot = BOT): Policy {
  const groups: { agents: string[]; rules: Rule[]; delay: number }[] = []; const sitemaps: string[] = []; let g: (typeof groups)[0] | null = null, open = false
  for (const raw of text.slice(0, 500_000).split(/\r?\n/)) {
    const l = raw.replace(/#.*/, '').trim(); const i = l.indexOf(':'); if (i < 1) continue; const k = l.slice(0, i).trim().toLowerCase(), v = l.slice(i + 1).trim()
    if (k === 'sitemap') { if (/^https:/.test(v)) sitemaps.push(v) } else if (k === 'user-agent') { if (!open) { g = { agents: [], rules: [], delay: 0 }; groups.push(g); open = true } g!.agents.push(v.toLowerCase()) } else { if (k === 'allow' || k === 'disallow') { open = false; if (g && v) g.rules.push({ allow: k === 'allow', path: v }) } else if (k === 'crawl-delay') { open = false; if (g) g.delay = Math.min(120, Math.max(0, parseFloat(v) || 0)) } }
  }
  const mine = groups.filter((x) => x.agents.some((a) => a !== '*' && a && bot.startsWith(a.split('/')[0]!))), use = mine.length ? mine : groups.filter((x) => x.agents.includes('*'))
  return { rules: use.flatMap((x) => x.rules), delay: Math.max(0, ...use.map((x) => x.delay)), sitemaps, closed: false }
}
/** Gana la regla más larga; en empate, la que permite. */
export function allows(p: Policy, url: string): boolean {
  if (p.closed) return false; const u = new URL(url), path = u.pathname + u.search; if (path === '/robots.txt') return true
  let best: Rule | null = null; for (const r of p.rules) if (glob(r.path, path) && (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow))) best = r; return best?.allow ?? true
}
/** La página o el sitio se reserva la minería de datos o pide no ser indexado: se puede abrir para la persona que pega el enlace, pero no entra en el índice. */
export const reservedPage = (html: string, headers: Record<string, string>) => headers['tdm-reservation'] === '1' || /\b(noindex|none|noai)\b/i.test(headers['x-robots-tag'] ?? '') || [...html.matchAll(/<meta[^>]+name=["']?(robots|tdm-reservation|dressupbot)["']?[^>]*>/gi)].some((m) => { const c = m[0].match(/content=["']?([^"'>]*)/i)?.[1] ?? ''; return /tdm/i.test(m[1]!) ? c.trim() === '1' : /\b(noindex|none|noai)\b/i.test(c) })

export type Fetcher = typeof safeFetch
export class Gate {
  private p = new Map<string, { at: number; v: Policy }>(); private t = new Map<string, { at: number; v: { location: string; 'tdm-reservation': number }[] }>()
  constructor(private get: Fetcher = safeFetch, private clock = () => Date.now()) {}
  async policy(url: string): Promise<Policy> {
    const o = new URL(url).origin, hit = this.p.get(o); if (hit && this.clock() - hit.at < 864e5) return hit.v; let v: Policy, ttl = 0
    try { v = parseRobots(new TextDecoder().decode((await this.get(o + '/robots.txt', 'text/plain', 1_000_000)).body)) } catch (e) { const s = (e as FetchError).upstream ?? 0; if (s >= 400 && s < 500 && ![401, 403, 429].includes(s)) v = OPEN; else { v = CLOSED; ttl = 864e5 - 36e5 } }
    this.p.set(o, { at: this.clock() - ttl, v }); return v
  }
  async check(url: string) { if (!allows(await this.policy(url), url)) throw new FetchError('Esta tienda pide que no se lea su web de forma automática, y lo respetamos. Puedes añadir la prenda a mano.', 451) }
  async reserved(url: string): Promise<boolean> {
    const u = new URL(url), hit = this.t.get(u.origin); let v = hit && this.clock() - hit.at < 864e5 ? hit.v : null
    if (!v) { try { const j = JSON.parse(new TextDecoder().decode((await this.get(u.origin + '/.well-known/tdmrep.json', 'application/json', 300_000)).body)); v = Array.isArray(j) ? j : [] } catch { v = [] } this.t.set(u.origin, { at: this.clock(), v: v! }) }
    const m = v!.find((r) => typeof r?.location === 'string' && glob(r.location, u.pathname)); return m?.['tdm-reservation'] === 1
  }
}
