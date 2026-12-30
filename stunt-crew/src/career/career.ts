import { Store } from '../core/store';
import { Contract, CONTRACTS, contract, Difficulty, DIFFICULTY, item, ItemId, LEVELS, ProductionId } from './catalog';

export interface Credit { id: ProductionId; difficulty: Difficulty; score: number; pay: number; takes: number }
export interface Best { score: number; time: number; pay: number }
export interface CareerState { v: 1; money: number; rep: number; owned: ItemId[]; look: ItemId | ''; history: Credit[]; best: Partial<Record<ProductionId, Best>>; earned: number; met: boolean }
const KEY = 'stunt-crew.career.v1';
export const FRESH: CareerState = { v: 1, money: 150, rep: 0, owned: [], look: '', history: [], best: {}, earned: 0, met: false };

function load(): CareerState {
  try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (s?.v !== 1 || !Number.isFinite(s.money) || !Number.isFinite(s.rep)) return { ...FRESH }; return { ...FRESH, ...s, owned: Array.isArray(s.owned) ? s.owned : [], history: Array.isArray(s.history) ? s.history : [] }; } catch { return { ...FRESH }; }
}
export const career = new Store<CareerState>(load());
career.subscribe(() => { try { localStorage.setItem(KEY, JSON.stringify(career.get())); } catch { /* storage may be blocked: the career then lasts for this visit */ } });
export const resetCareer = () => career.set({ ...FRESH });

// ------------------------------------------------------------------ rules (pure)
export const levelOf = (rep: number) => { let l = 0; LEVELS.forEach((q, i) => { if (rep >= q.rep) l = i; }); return l; };
export const level = () => levelOf(career.get().rep);
export const owns = (id: ItemId) => career.get().owned.includes(id);
export const available = (lvl: number) => CONTRACTS.filter((c) => c.level <= lvl);

/** What happened in the printed take. Everything the pay slip needs, nothing it does not. */
export interface Outcome { ok: boolean; goals: Record<string, boolean>; /** 0..1 */ performance: number; /** 0..1 */ framing: number; time: number; takes: number; damage: number; accidents: number }
export interface Line { label: string; amount: number; kind: 'base' | 'goal' | 'bonus' | 'penalty' }
export interface Slip { lines: Line[]; total: number; rep: number; score: number }
const r10 = (v: number) => Math.round(v / 10) * 10;

export function settle(c: Contract, difficulty: Difficulty, o: Outcome, owned: readonly ItemId[], previousBest = 0): Slip {
  const d = DIFFICULTY[difficulty], lines: Line[] = []; const add = (label: string, amount: number, kind: Line['kind']) => { const a = r10(amount); if (a) lines.push({ label, amount: a, kind }); };
  add(o.ok ? 'Contract' : 'Contract, scene not finished', c.base * d.pay * (o.ok ? 1 : 0.25), 'base');
  for (const g of c.goals) if (o.goals[g.id]) add(g.text, g.pay * d.pay, 'goal');
  const framing = owned.includes('bcam') ? Math.max(o.framing, 0.8) : o.framing; const quality = Math.max(0, Math.min(1, o.performance * 0.65 + framing * 0.35));
  if (o.ok) { add('Quality', c.quality * d.pay * quality * (owned.includes('bcam') ? 1.25 : 1), 'bonus'); if (c.timeBonus && c.par) { const k = Math.max(0, Math.min(1, 1 - (o.time - c.par) / (c.par * 0.6))); add('Time', c.timeBonus * d.pay * k, 'bonus'); } }
  // a disaster worth watching is worth something
  if (!o.ok && o.accidents >= 6) add('Unusable, but unforgettable', Math.min(c.base * 0.35, 60 + o.accidents * 12) * d.pay, 'bonus');
  const cover = owned.includes('insurance') ? 0.5 : 1; add('Breakages', -Math.min(c.base * 0.35, o.damage) * cover, 'penalty'); if (o.takes > 1) add(`${o.takes - 1} extra ${o.takes === 2 ? 'take' : 'takes'}`, -Math.min(c.base * 0.2, (o.takes - 1) * c.base * 0.04) * cover, 'penalty');
  const total = Math.max(0, lines.reduce((a, l) => a + l.amount, 0));
  const goals = c.goals.filter((g) => o.goals[g.id]).length / c.goals.length; const score = Math.round((o.ok ? 40 : 0) + goals * 30 + quality * 30 * (o.ok ? 1 : 0.4));
  // reputation: full value the first time, then mostly for doing it better than before
  const first = previousBest === 0, better = Math.max(0, score - previousBest) / 100; const rep = Math.round(c.rep * d.rep * (first ? 0.45 + 0.55 * (score / 100) : 0.25 * (score / 100) + better) * (o.ok ? 1 : 0.35));
  return { lines, total, rep, score };
}

// ------------------------------------------------------------------ transactions
export function bank(id: ProductionId, difficulty: Difficulty, o: Outcome) {
  const s = career.get(), before = levelOf(s.rep), old = s.best[id]; const slip = settle(contract(id), difficulty, o, s.owned, old?.score ?? 0);
  const best: Best = { score: Math.max(old?.score ?? 0, slip.score), pay: Math.max(old?.pay ?? 0, slip.total), time: o.ok ? Math.min(old?.time || Infinity, o.time) : old?.time ?? 0 };
  career.set({ money: s.money + slip.total, earned: s.earned + slip.total, rep: s.rep + slip.rep, best: { ...s.best, [id]: best }, history: [{ id, difficulty, score: slip.score, pay: slip.total, takes: o.takes }, ...s.history].slice(0, 60) });
  const after = levelOf(s.rep + slip.rep); return { slip, record: !!old && slip.score > old.score, levelUp: after > before ? after : -1 };
}
export type Refusal = 'owned' | 'level' | 'money' | null;
export function refusal(id: ItemId, s = career.get()): Refusal { const i = item(id); return s.owned.includes(id) ? 'owned' : levelOf(s.rep) < i.level ? 'level' : s.money < i.price ? 'money' : null; }
export function buy(id: ItemId) { if (refusal(id)) return false; const s = career.get(); career.set({ money: s.money - item(id).price, owned: [...s.owned, id], ...(id.startsWith('look_') ? { look: id } : {}) }); return true; }
export function wear(id: ItemId | '') { if (id === '' || owns(id)) career.set({ look: id }); }

/** The next offer: something not yet done if there is one, otherwise whatever has been left longest. */
export function nextOffer(exclude: ProductionId[] = []): ProductionId {
  const s = career.get(), pool = available(levelOf(s.rep)); const open = pool.filter((c) => !exclude.includes(c.id)); const list = open.length ? open : pool; const fresh = list.find((c) => !s.best[c.id]); if (fresh) return fresh.id;
  return [...list].sort((a, b) => { const age = (c: Contract) => { const i = s.history.findIndex((h) => h.id === c.id); return i < 0 ? 999 : i; }; return age(b) - age(a); })[0].id;
}
