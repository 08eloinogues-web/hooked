/** Shared facts about a job: "this nut is at 0.6", "the red lead is on the post". Last writer wins, so two people can work on
 *  the same car without asking each other's permission, and a latecomer only needs the current values. */
export type Value = number | string;
interface Cell { v: Value; n: number; by: string }
export class Cells {
  me = 'a'; private m = new Map<string, Cell>(); private dirty = new Set<string>(); private subs = new Map<string, (v: Value, remote: boolean) => void>();
  /** Declares a cell; `f` hears every change, whoever made it. */
  on(id: string, f: (v: Value, remote: boolean) => void) { this.subs.set(id, f); const c = this.m.get(id); if (c) f(c.v, true); }
  get(id: string): Value | undefined { return this.m.get(id)?.v; }
  num(id: string) { const v = this.m.get(id)?.v; return typeof v === 'number' ? v : 0; }
  str(id: string) { const v = this.m.get(id)?.v; return typeof v === 'string' ? v : ''; }
  set(id: string, v: Value) { const c = this.m.get(id); if (c && c.v === v) return; this.m.set(id, { v, n: (c?.n ?? 0) + 1, by: this.me }); this.dirty.add(id); this.subs.get(id)?.(v, false); }
  /** From another player. Stale news is ignored. */
  hear(id: string, v: Value, n: number, by: string) { const c = this.m.get(id); if (c && (c.n > n || (c.n === n && c.by >= by))) return; this.m.set(id, { v, n, by }); this.subs.get(id)?.(v, true); }
  /** What has changed here since last asked. */
  news() { const out = [...this.dirty].map((id) => { const c = this.m.get(id)!; return [id, c.v, c.n, c.by] as const; }); this.dirty.clear(); return out; }
  all() { return [...this.m].map(([id, c]) => [id, c.v, c.n, c.by] as const); }
  clear() { this.m.clear(); this.dirty.clear(); this.subs.clear(); }
}
/** Same seed, same job: everyone in the room gets the same surprises. */
export function dice(seed: number) { let s = seed >>> 0 || 1; const r = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return Object.assign(r, { int: (n: number) => Math.floor(r() * n), pick: <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)], shuffle: <T,>(a: readonly T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; } }); }
export type Dice = ReturnType<typeof dice>;
