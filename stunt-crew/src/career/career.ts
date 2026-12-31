import { Store } from '../core/store';
import { Contract, CONTRACTS, contract, Difficulty, DIFFICULTY, item, ItemId, LEVELS, PlaceId, PLACES, ProductionId, COMPANIES } from './catalog';

export interface Credit { id: ProductionId; difficulty: Difficulty; score: number; pay: number; takes: number }
export interface Best { score: number; time: number; pay: number }
export interface CareerState { v: 1; money: number; rep: number; owned: ItemId[]; look: ItemId | ''; history: Credit[]; best: Partial<Record<ProductionId, Best>>; earned: number; met: boolean;
  /** one job is one day */ day: number; book: Booking[]; inbox: Note[]; ledger: Entry[]; /** jobs finished for each company */ standing: Record<string, number>; base: PlaceId; seen: string[] }
/** A promise: this job, by the end of that day, for a little extra. */
export interface Booking { id: ProductionId; difficulty: Difficulty; due: number }
export interface Note { n: number; day: number; from: string; mark: Contract['mark'] | ''; title: string; text: string; job?: ProductionId; read: boolean }
export type Kind = 'pay' | 'bonus' | 'gear' | 'vehicle' | 'crew';
export interface Entry { n: number; day: number; label: string; kind: Kind; amount: number }
const KEY = 'stunt-crew.career.v1';
export const FRESH: CareerState = { v: 1, money: 150, rep: 0, owned: [], look: '', history: [], best: {}, earned: 0, met: false, day: 1, book: [], inbox: [], ledger: [], standing: {}, base: 'warehouse', seen: [] };

/** A career from before companies kept count still gets the credit. */
function tally(h: Credit[]) { const o: Record<string, number> = {}; for (const q of h) { const c = contract(q?.id); if (c) o[c.company] = (o[c.company] ?? 0) + 1; } return o; }
function load(): CareerState {
  try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'); const list = (v: unknown) => (Array.isArray(v) ? v : []); if (s?.v !== 1 || !Number.isFinite(s.money) || !Number.isFinite(s.rep)) return { ...FRESH }; return { ...FRESH, ...s, owned: list(s.owned), history: list(s.history).filter((h) => contract(h?.id)), book: list(s.book).filter((b) => contract(b?.id)), inbox: list(s.inbox), ledger: list(s.ledger), seen: list(s.seen), standing: s.standing && typeof s.standing === 'object' ? s.standing : tally(list(s.history)), base: s.base in PLACES ? s.base : 'warehouse', day: Number.isFinite(s.day) ? s.day : 1 + list(s.history).length }; } catch { return { ...FRESH }; }
}
export const career = new Store<CareerState>(load());
career.subscribe(() => { try { localStorage.setItem(KEY, JSON.stringify(career.get())); } catch { /* storage may be blocked: the career then lasts for this visit */ } });
export const resetCareer = () => career.set({ ...FRESH });

// ------------------------------------------------------------------ rules (pure)
export const levelOf = (rep: number) => { let l = 0; LEVELS.forEach((q, i) => { if (rep >= q.rep) l = i; }); return l; };
export const level = () => levelOf(career.get().rep);
export const owns = (id: ItemId) => career.get().owned.includes(id);
export const trusted = (c: Contract, s = career.get()) => !c.exclusive || (s.standing[c.company] ?? 0) >= c.exclusive;
export const available = (lvl: number) => CONTRACTS.filter((c) => c.level <= lvl && trusted(c));
/** What a company thinks of you, and what that adds to the money. */
export const STANDING = [{ name: 'New to them', jobs: 0, pay: 0 }, { name: 'Known', jobs: 1, pay: 0 }, { name: 'Regular', jobs: 3, pay: 0.1 }, { name: 'First call', jobs: 6, pay: 0.2 }] as const;
export const standingOf = (company: string, s = career.get()) => { const n = s.standing[company] ?? 0; let k = 0; STANDING.forEach((q, i) => { if (n >= q.jobs) k = i; }); return { ...STANDING[k], n, next: STANDING[k + 1] as (typeof STANDING)[number] | undefined }; };
export const CREW = 0.1, ONTIME = 0.15; export const HOLD = 3;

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
let serial = Date.now(); const note = (from: string, mark: Note['mark'], title: string, text: string, job?: ProductionId): Note => ({ n: ++serial, day: career.get().day, from, mark, title, text, job, read: false }); const entry = (label: string, kind: Kind, amount: number): Entry => ({ n: ++serial, day: career.get().day, label, kind, amount });
/** A promise kept adds money; a promise forgotten costs a little reputation. */
export function hold(id: ProductionId, difficulty: Difficulty) { const s = career.get(); if (s.book.length >= HOLD || s.book.some((b) => b.id === id)) return false; career.set({ book: [...s.book, { id, difficulty, due: s.day + 2 + s.book.length }] }); return true; }
export function release(id: ProductionId) { career.set({ book: career.get().book.filter((b) => b.id !== id) }); }
export function read(n?: number) { career.set({ inbox: career.get().inbox.map((m) => (n === undefined || m.n === n ? { ...m, read: true } : m)) }); }
export const unread = (s = career.get()) => s.inbox.filter((m) => !m.read).length;
const THANKS = ['Money sent. Please do it exactly like that again.', 'That went better than the meeting about it.', 'We watched it twice. The second time on purpose.', 'Accounts asked if it was really that good. We said yes.'], SORRY = ['We have paid you some of the money. You know why.', 'It was memorable. Legal is remembering it now.', 'We are not angry. We are writing a report.'];

export function bank(id: ProductionId, difficulty: Difficulty, o: Outcome, mates = 0) {
  const s = career.get(), c = contract(id), before = levelOf(s.rep), old = s.best[id]; const slip = settle(c, difficulty, o, s.owned, old?.score ?? 0); const st = standingOf(c.company, s), b = s.book.find((q) => q.id === id && difficulty >= q.difficulty);
  if (o.ok) { const base = c.base * DIFFICULTY[difficulty].pay, add = (label: string, v: number) => { const a = r10(v); if (a) { slip.lines.push({ label, amount: a, kind: 'bonus' }); slip.total += a; } }; if (st.pay) add(`${st.name} at ${c.company}`, base * st.pay); if (b) add('On time', base * ONTIME); if (mates) add(`Crew of ${['two', 'three', 'four'][Math.min(2, mates - 1)]}`, base * CREW); }
  const best: Best = { score: Math.max(old?.score ?? 0, slip.score), pay: Math.max(old?.pay ?? 0, slip.total), time: o.ok ? Math.min(old?.time || Infinity, o.time) : old?.time ?? 0 }; const day = s.day + 1, book = s.book.filter((q) => q !== b), late = book.filter((q) => q.due < day), mail: Note[] = [], first = c.level <= before && !(s.standing[c.company] ?? 0);
  const n = (s.standing[c.company] ?? 0) + (o.ok ? 1 : 0), standing = { ...s.standing, [c.company]: n }, rep = Math.max(0, s.rep + slip.rep - late.length * 5), after = levelOf(rep); void first;
  mail.push(note(c.company, c.mark, c.title, o.ok ? THANKS[(s.day + n) % THANKS.length] : SORRY[s.day % SORRY.length])); for (const q of late) { const k = contract(q.id); mail.push(note(k.company, k.mark, 'You missed the date', `${k.title} went to somebody else.`)); }
  const rank = STANDING.find((q) => q.jobs === n && q.pay > 0); if (o.ok && rank) mail.push(note(c.company, c.mark, rank.name, `You are now paid ${Math.round(rank.pay * 100)}% more by us.`));
  for (const q of CONTRACTS) { const was = q.level <= before && trusted(q, s), now = q.level <= after && trusted(q, { ...s, standing }); if (!was && now) mail.push(note(q.company, q.mark, q.exclusive ? 'Only for you' : COMPANIES.some((w) => w.name === q.company) && !CONTRACTS.some((w) => w.company === q.company && w.level <= before && w !== q) ? 'Hello from us' : 'New work', `${q.title}, ${PLACES[q.place].name}.`, q.id)); }
  const pay = slip.lines.filter((l) => l.kind === 'base' || l.kind === 'goal').reduce((a, l) => a + l.amount, 0), extra = slip.total - pay; const ledger = [...(slip.total ? [entry(c.title, 'pay', extra > 0 ? pay : slip.total)] : []), ...(extra > 0 ? [entry(`${c.title}, bonus`, 'bonus', extra)] : []), ...s.ledger].slice(0, 200);
  career.set({ money: s.money + slip.total, earned: s.earned + slip.total, rep, day, book: book.filter((q) => !late.includes(q)), standing, ledger, inbox: [...mail.reverse(), ...s.inbox].slice(0, 40), best: { ...s.best, [id]: best }, history: [{ id, difficulty, score: slip.score, pay: slip.total, takes: o.takes }, ...s.history].slice(0, 60) });
  return { slip, record: !!old && slip.score > old.score, levelUp: after > before ? after : -1 };
}
export type Refusal = 'owned' | 'level' | 'money' | null;
export function refusal(id: ItemId, s = career.get()): Refusal { const i = item(id); return s.owned.includes(id) ? 'owned' : levelOf(s.rep) < i.level ? 'level' : s.money < i.price ? 'money' : null; }
export function buy(id: ItemId) { if (refusal(id)) return false; const s = career.get(); const i = item(id); career.set({ money: s.money - i.price, ledger: [entry(i.name, i.group === 'Vehicle' ? 'vehicle' : i.group === 'Crew' ? 'crew' : 'gear', -i.price), ...s.ledger].slice(0, 200), owned: [...s.owned, id], ...(id.startsWith('look_') ? { look: id } : {}) }); return true; }
export function wear(id: ItemId | '') { if (id === '' || owns(id)) career.set({ look: id }); }

/** The next offer: something not yet done if there is one, otherwise whatever has been left longest. */
export function nextOffer(exclude: ProductionId[] = []): ProductionId {
  const s = career.get(), pool = available(levelOf(s.rep)); const open = pool.filter((c) => !exclude.includes(c.id)); const list = open.length ? open : pool; const fresh = list.find((c) => !s.best[c.id]); if (fresh) return fresh.id;
  return [...list].sort((a, b) => { const age = (c: Contract) => { const i = s.history.findIndex((h) => h.id === c.id); return i < 0 ? 999 : i; }; return age(b) - age(a); })[0].id;
}
