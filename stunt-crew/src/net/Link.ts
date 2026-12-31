/**
 * How performers reach each other. A link does one thing: keep everybody's latest state object in front of everybody else.
 * Anything that must not be lost is made reliable on top of that, in Coop. Three ways to do it, one after the other:
 * the room of a shared artifact, the development server on a home network, and tabs of one browser.
 */
export type State = Record<string, unknown>;
export interface Peer { id: string; state: State }
export type Reach = 'room' | 'network' | 'tabs';
export interface Link { reach: Reach; me: string; peers(): Peer[]; show(s: State): void; connected(): boolean; leave(): void }

interface Room { presence(p: State): Promise<void>; peers(): readonly { peer: string; sameTab: boolean; kind: string; presence: State }[]; connected(): boolean; leave(): Promise<void>; onPeers(f: () => void, e?: (e: { code: string }) => void): () => void }
interface Lobby { join(name: string): Promise<Room> }
declare global { interface Window { claude?: { use(n: string): Promise<unknown> } } }

const soon = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), ms))]);

async function room(code: string): Promise<Link | null> {
  if (!window.claude?.use) return null; const lobby = (await soon(window.claude.use('room'), 12000).catch(() => null)) as Lobby | null; if (!lobby) return null;
  const r = await lobby.join('set-' + code).catch(() => null); if (!r) return null; let dead = false; const off = r.onPeers(() => {}, () => { dead = true; });
  const mine = () => r.peers().find((p) => p.sameTab)?.peer ?? ''; for (let i = 0; i < 50 && !mine(); i++) await new Promise((f) => setTimeout(f, 100)); if (!mine()) { void r.leave(); return null; }
  return { reach: 'room', me: mine(), connected: () => !dead && r.connected(), peers: () => (dead ? [] : r.peers().filter((p) => !p.sameTab && p.kind === 'viewer').map((p) => ({ id: p.peer, state: p.presence }))), show: (s) => { r.presence(s).catch(() => {}); }, leave: () => { off(); void r.leave(); } };
}

/** The same thing over anything that can shout: say your state often, forget people who go quiet. */
function shout(reach: Reach, code: string, say: (m: unknown) => void, hear: (f: (m: unknown) => void) => () => void): Link {
  const me = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(36).padStart(2, '0')).join(''), all = new Map<string, { at: number; state: State }>();
  const off = hear((m) => { const q = m as { c?: unknown; id?: unknown; s?: unknown }; if (!q || q.c !== code || typeof q.id !== 'string' || q.id.length > 40 || q.id === me) return; if (q.s === null) all.delete(q.id); else if (typeof q.s === 'object') all.set(q.id, { at: Date.now(), state: q.s as State }); });
  const bye = () => say({ c: code, id: me, s: null }); addEventListener('pagehide', bye);
  return { reach, me, connected: () => true, peers: () => [...all].filter(([, v]) => Date.now() - v.at < 6000).map(([id, v]) => ({ id, state: v.state })), show: (s) => say({ c: code, id: me, s }), leave: () => { bye(); off(); removeEventListener('pagehide', bye); } };
}

export async function open(code: string): Promise<Link> {
  const r = await room(code); if (r) return r; const hot = import.meta.hot;
  if (hot) return shout('network', code, (m) => hot.send('crew:say', m), (f) => { hot.on('crew:say', f); return () => hot.off('crew:say', f); });
  const ch = new BroadcastChannel('stunt-crew'); const l = shout('tabs', code, (m) => ch.postMessage(m), (f) => { const h = (e: MessageEvent) => f(e.data); ch.addEventListener('message', h); return () => ch.removeEventListener('message', h); }); const leave = l.leave; l.leave = () => { leave(); ch.close(); }; return l;
}
