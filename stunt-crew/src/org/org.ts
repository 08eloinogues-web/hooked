import { Store } from '../core/store';
import { BOX_IDS, BoxId, BOXES, contact, CONTACTS, Contract, contract, CONTRACTS, Difficulty, DIFFICULTY, item, ItemId, LEVELS, MachineId, MACHINES, NAMES, PersonId, PlaceId, PLACES, ProductId, PRODUCT_IDS, PRODUCTS, ProductionId, PROPERTIES, PropertyId, Quality, QUALITY, RawId, RAWS, TaskId, upPrice, worker, WORKERS } from './catalog';

/** Una negociación, un pedido o el recuerdo de uno. */
export interface Order { id: number; who: PersonId; p: ProductId; n: number; q: Quality; box: BoxId; /** precio por unidad */ price: number; /** último día para entregar */ due: number; state: 'oferta' | 'aceptado' | 'listo'; /** queda en persona */ meet: boolean; /** contraseña que hay que enseñar en la cita */ pass: number; left: number; /** lo que como mucho pagaría, por unidad */ top: number; made: number; /** suma de calidad y presentación de lo ya envasado */ look: number; grade: number; talk: Bubble[]; day: number }
export interface Bubble { me?: boolean; t: string }
export interface Staff { id: PersonId; task: TaskId; done: number; oops: number }
export interface Entry { n: number; day: number; label: string; kind: Kind; amount: number }
export type Kind = 'ventas' | 'encargos' | 'material' | 'sueldos' | 'locales' | 'maquinas' | 'equipo' | 'otros';
export interface Note { n: number; day: number; who: PersonId; text: string; read: boolean }
export interface Rel { v: number; n: number; total: number; last: string }
export interface Best { score: number; pay: number }
export interface OrgState {
  v: 1; money: number; rep: number; day: number; /** minutos desde las 20:00 */ min: number; heat: number; met: boolean; step: number;
  stock: Record<string, number>; raws: Record<RawId, number>; boxes: Record<BoxId, number>; machines: Partial<Record<MachineId, { l: number; wear: number; broken: boolean }>>; places: PropertyId[]; owned: ItemId[]; look: ItemId | ''; staff: Staff[]; orders: Order[]; rel: Partial<Record<PersonId, Rel>>; notes: Note[]; ledger: Entry[]; best: Partial<Record<ProductionId, Best>>; done: number; made: Record<ProductId, number>; earned: number; base: PlaceId; active: number; hist: { day: number; in: number; out: number; made: number }[]; today: { made: number; orders: number; oops: number }; packing: number; /** lo que está sobre la mesa de envasado, por si se va la luz */ hold: { p: ProductId; parts: number[] } | null;
}
const KEY = 'bajo-mano.v1'; export const NIGHT = 480;
export const FRESH = (): OrgState => ({ v: 1, money: 320, rep: 0, day: 1, min: 0, heat: 8, met: false, step: 0, stock: {}, raws: { bulbo: 6, frasco: 0, placa: 0 }, boxes: { bolsa: 6, tarro: 0, estuche: 0, cofre: 0 }, machines: { resonador: { l: 1, wear: 0, broken: false } }, places: [], owned: [], look: '', staff: [], orders: [], rel: {}, notes: [], ledger: [], best: {}, done: 0, made: { virelia: 0, bruma: 0, noctis: 0 }, earned: 0, base: 'trastienda', active: 0, hist: [], today: { made: 0, orders: 0, oops: 0 }, packing: 0, hold: null });
function load(): OrgState {
  const f = FRESH(); try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as OrgState | null; if (s?.v !== 1 || !Number.isFinite(s.money) || !Number.isFinite(s.rep) || !Number.isFinite(s.day)) return f; const arr = <T,>(v: T[]) => (Array.isArray(v) ? v : []); const stock = { ...s.stock }; if (s.hold && s.hold.p in PRODUCTS) for (const q of s.hold.parts) stock[s.hold.p + q] = (stock[s.hold.p + q] ?? 0) + 1; return { ...f, ...s, stock, hold: null, packing: 0, raws: { ...f.raws, ...s.raws }, boxes: { ...f.boxes, ...s.boxes }, machines: { ...f.machines, ...s.machines }, made: { ...f.made, ...s.made }, today: { ...f.today, ...s.today }, places: arr(s.places).filter((p) => p in PROPERTIES), owned: arr(s.owned), staff: arr(s.staff).filter((w) => WORKERS.some((q) => q.id === w.id)), orders: arr(s.orders).filter((o) => CONTACTS.some((c) => c.id === o.who)), notes: arr(s.notes), ledger: arr(s.ledger), hist: arr(s.hist), base: s.base === 'warehouse' && arr(s.places).includes('nave') ? 'warehouse' : 'trastienda' }; } catch { return f; }
}
export const org = new Store<OrgState>(load());
/** En una partida ajena se ve la organización de quien manda, sin tocar la propia. */
let mirror = false, own: OrgState | null = null;
export const isMirror = () => mirror;
export function watchOther(on: boolean) { if (on === mirror) return; if (on) { own = org.get(); mirror = true; } else { mirror = false; if (own) org.set({ ...own }); own = null; } }
/** Lo que se gana ayudando en la organización de otra persona, para la propia. */
export function share(amount: number, rep: number) { const add = (s: OrgState): OrgState => ({ ...s, money: s.money + amount, rep: s.rep + rep, earned: s.earned + amount, ledger: [line('Parte por ayudar en otra organización', 'ventas', amount, s.day), ...s.ledger].slice(0, 160) }); if (mirror && own) { own = add(own); save(own); } }
const save = (s: OrgState) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* sin almacenamiento, dura lo que dure la visita */ } };
let last = 0, timer = 0; org.subscribe(() => { if (mirror) return; const n = Date.now(); clearTimeout(timer); if (n - last > 1500) { last = n; save(org.get()); } else timer = setTimeout(() => { last = Date.now(); if (!mirror) save(org.get()); }, 1500) as unknown as number; });
if (typeof addEventListener === 'function') addEventListener('pagehide', () => save(mirror && own ? own : org.get()));
export const resetOrg = () => { org.set(FRESH()); save(org.get()); };

// ------------------------------------------------------------------ consultas
export const levelOf = (rep: number) => { let l = 0; LEVELS.forEach((q, i) => { if (rep >= q.rep) l = i; }); return l; };
export const level = () => levelOf(org.get().rep);
export const owns = (id: ItemId) => org.get().owned.includes(id);
export const has = (p: PropertyId, s = org.get()) => s.places.includes(p);
export const mach = (m: MachineId, s = org.get()) => s.machines[m]?.l ?? 0;
export const working = (m: MachineId, s = org.get()) => !!s.machines[m] && !s.machines[m]!.broken;
export const key = (p: ProductId, q: number) => p + q;
export const stockOf = (p: ProductId, q = 0, s = org.get()) => [0, 1, 2].reduce((a, i) => a + (i >= q ? s.stock[key(p, i)] ?? 0 : 0), 0);
export const stored = (s = org.get()) => PRODUCT_IDS.reduce((a, p) => a + stockOf(p, 0, s), 0);
export const room = (s = org.get()) => 40 + (has('estante', s) ? 40 : 0) + (has('nave', s) ? 120 : 0);
export const seats = (s = org.get()) => (has('nave', s) ? 4 : has('luna', s) ? 2 : 1);
export const boss = (s = org.get()) => s.staff.some((w) => worker(w.id).boss);
export const rent = (s = org.get()) => 6 + s.places.reduce((a, p) => a + PROPERTIES[p].rent, 0), wages = (s = org.get()) => s.staff.reduce((a, w) => a + worker(w.id).wage, 0);
export const unread = (s = org.get()) => s.notes.filter((n) => !n.read).length + s.orders.filter((o) => o.state === 'oferta').length;
export const clock = (min: number) => { const m = Math.floor((20 * 60 + min) % 1440); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
export const open = (p: PlaceId, s = org.get()) => levelOf(s.rep) >= PLACES[p].level && (!PLACES[p].needs || has(PLACES[p].needs!, s));
export const knows = (id: PersonId, s = org.get()) => { const c = contact(id); return !!c && levelOf(s.rep) >= c.level && (!c.needs || has(c.needs, s)); };
export const makes = (p: ProductId, s = org.get()) => (p === 'virelia' ? mach('resonador', s) : p === 'bruma' ? mach('nebulizadora', s) : mach('condensador', s)) > 0;
export const rel = (id: PersonId, s = org.get()): Rel => s.rel[id] ?? { v: 50, n: 0, total: 0, last: '' };
export const MOOD = (v: number) => (v >= 80 ? 'Te adora' : v >= 60 ? 'Contento' : v >= 35 ? 'Neutral' : 'Molesto');
/** Lo que se cobraría hoy por un pedido, con su presentación. */
export const worth = (o: Order) => { const n = Math.max(1, o.made), look = o.made ? o.look / n : 0, g = o.made ? o.grade / n : o.q; const want = QUALITY[o.q].pay, got = 0.8 + clampN(g, 0, 2) * 0.275; return Math.round(o.n * o.price * Math.min(1.25, got / want) * (1 + look)); };
const clampN = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

// ------------------------------------------------------------------ libro de cuentas
let serial = Date.now(); const line = (label: string, kind: Kind, amount: number, day = org.get().day): Entry => ({ n: ++serial, day, label, kind, amount });
function money(label: string, kind: Kind, amount: number, extra: Partial<OrgState> = {}) { const s = org.get(); org.set({ money: s.money + amount, earned: s.earned + Math.max(0, amount), ledger: [line(label, kind, amount), ...s.ledger].slice(0, 160), ...extra }); }
export const dayBooks = (day: number, s = org.get()) => s.ledger.filter((e) => e.day === day);
export function tell(who: PersonId, text: string) { const s = org.get(); org.set({ notes: [{ n: ++serial, day: s.day, who, text, read: false }, ...s.notes].slice(0, 40) }); }
export const readAll = () => org.set({ notes: org.get().notes.map((n) => (n.read ? n : { ...n, read: true })) });
export const heat = (d: number) => org.set({ heat: clampN(org.get().heat + d, 0, 100) });
export const addRep = (d: number) => { const s = org.get(), a = levelOf(s.rep), r = Math.max(0, s.rep + d), b = levelOf(r); org.set({ rep: r }); return b > a ? b : -1; };

// ------------------------------------------------------------------ acciones. Todas se pueden pedir por nombre, para que funcionen también en compañía
type Act =
  | { t: 'material'; id: RawId } | { t: 'cajas'; id: BoxId } | { t: 'maquina'; id: MachineId } | { t: 'local'; id: PropertyId } | { t: 'equipo'; id: ItemId } | { t: 'contratar'; id: PersonId } | { t: 'despedir'; id: PersonId } | { t: 'tarea'; id: PersonId; task: TaskId }
  | { t: 'aceptar'; o: number } | { t: 'rechazar'; o: number } | { t: 'precio'; o: number; k: number } | { t: 'cantidad'; o: number; k: number } | { t: 'plazo'; o: number } | { t: 'cita'; o: number } | { t: 'elegir'; o: number } | { t: 'llamar'; id: PersonId } | { t: 'soltar' };
export type { Act };
export type Deny = 'dinero' | 'nivel' | 'local' | 'sitio' | 'ya' | null;
export const why: Record<Exclude<Deny, null>, string> = { dinero: 'No llega el dinero', nivel: 'Te falta reputación', local: 'Necesitas otro local', sitio: 'No queda sitio', ya: 'Ya lo tienes' };
export function deny(a: Act, s = org.get()): Deny {
  const L = levelOf(s.rep), pay = (n: number, l = 0): Deny => (L < l ? 'nivel' : s.money < n ? 'dinero' : null);
  if (a.t === 'material') return pay(RAWS[a.id].price * RAWS[a.id].pack, RAWS[a.id].level); if (a.t === 'cajas') return pay(BOXES[a.id].price * BOXES[a.id].pack, BOXES[a.id].level);
  if (a.t === 'maquina') { const m = MACHINES[a.id], l = mach(a.id, s); if (l >= 3) return 'ya'; if (!l) return m.needs && !has(m.needs, s) ? (L < m.level ? 'nivel' : 'local') : pay(m.price, m.level); return pay(upPrice(a.id, l + 1), m.level); }
  if (a.t === 'local') return has(a.id, s) ? 'ya' : pay(PROPERTIES[a.id].price, PROPERTIES[a.id].level); if (a.t === 'equipo') return s.owned.includes(a.id) ? 'ya' : pay(item(a.id).price, item(a.id).level);
  if (a.t === 'contratar') { const w = worker(a.id); return s.staff.some((q) => q.id === a.id) ? 'ya' : L < w.level ? 'nivel' : s.staff.length >= seats(s) ? 'sitio' : pay(w.hire); } return null;
}
const say = (o: Order, t: string, me = false): Bubble[] => [...o.talk, { t, me }].slice(-8); const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
const put = (o: Order) => org.set({ orders: org.get().orders.map((q) => (q.id === o.id ? o : q)) }); const drop = (id: number) => org.set({ orders: org.get().orders.filter((o) => o.id !== id) });
export const euro = (n: number) => (n < 0 ? '−' : '') + Math.abs(Math.round(n)).toLocaleString('es-ES', { useGrouping: true }) + ' €';
function leaves(o: Order, c = contact(o.who)) { const s = org.get(), r = rel(o.who); org.set({ rel: { ...s.rel, [o.who]: { ...r, v: Math.max(0, r.v - 8), last: 'Se fue enfadado' } }, orders: s.orders.filter((q) => q.id !== o.id) }); tell(o.who, pick(c.angry)); }

/** Pide algo desde la interfaz: en compañía, viaja hasta quien manda. */
let ask: ((a: Act) => void) | null = null; export const setAsk = (f: (a: Act) => void) => { ask = f; };
export const pide = (a: Act) => { if (mirror) { ask?.(a); return true; } return act(a); };
/** Hace algo en la organización. Devuelve si se pudo. */
export function act(a: Act): boolean {
  const s = org.get(); if (deny(a)) return false;
  switch (a.t) {
    case 'material': money(`${RAWS[a.id].name} ×${RAWS[a.id].pack}`, 'material', -RAWS[a.id].price * RAWS[a.id].pack, { raws: { ...s.raws, [a.id]: s.raws[a.id] + RAWS[a.id].pack } }); return true;
    case 'cajas': money(`${BOXES[a.id].name} ×${BOXES[a.id].pack}`, 'material', -BOXES[a.id].price * BOXES[a.id].pack, { boxes: { ...s.boxes, [a.id]: s.boxes[a.id] + BOXES[a.id].pack } }); return true;
    case 'maquina': { const l = mach(a.id), m = MACHINES[a.id]; money(l ? `${m.name}, mejora ${l + 1}` : m.name, 'maquinas', -(l ? upPrice(a.id, l + 1) : m.price), { machines: { ...s.machines, [a.id]: { l: l + 1, wear: 0, broken: false } } }); return true; }
    case 'local': money(PROPERTIES[a.id].name, 'locales', -PROPERTIES[a.id].price, { places: [...s.places, a.id] }); return true;
    case 'equipo': money(item(a.id).name, 'equipo', -item(a.id).price, { owned: [...s.owned, a.id], ...(a.id.startsWith('look_') ? { look: a.id } : {}) }); return true;
    case 'contratar': money(`Fichaje: ${NAMES[a.id].name}`, 'sueldos', -worker(a.id).hire, { staff: [...s.staff, { id: a.id, task: worker(a.id).boss ? 'cuidar' : 'virelia', done: 0, oops: 0 }] }); return true;
    case 'despedir': org.set({ staff: s.staff.filter((w) => w.id !== a.id) }); return true;
    case 'tarea': org.set({ staff: s.staff.map((w) => (w.id === a.id ? { ...w, task: a.task } : w)) }); return true;
    case 'elegir': org.set({ active: a.o }); return true;
    case 'soltar': stopPacking(); return true;
    case 'llamar': if (!knows(a.id) || s.orders.some((o) => o.who === a.id && o.state === 'oferta')) return false; offer(a.id); return true;
  }
  const o = s.orders.find((q) => q.id === a.o); if (!o) return false; const c = contact(o.who);
  if (a.t === 'cita') { if (o.state !== 'oferta' && !o.meet && open(c.place)) { put({ ...o, meet: true, talk: say(o, `Te espero en ${PLACES[c.place].name}. ${PASS[o.pass].hint}`) }); return true; } return false; }
  if (o.state !== 'oferta') return false;
  switch (a.t) {
    case 'aceptar': put({ ...o, state: 'aceptado', talk: [...say(o, 'Trato hecho.', true), { t: pick(c.yes) + (o.meet ? ' ' + PASS[o.pass].hint : '') }] }); if (!org.get().active || !org.get().orders.some((q) => q.id === org.get().active && q.state === 'aceptado')) org.set({ active: o.id }); return true;
    case 'rechazar': { drop(o.id); const r = rel(o.who); org.set({ rel: { ...org.get().rel, [o.who]: { ...r, v: Math.max(0, r.v - 1), last: 'Le dijiste que no' } } }); return true; }
    case 'precio': { const want = Math.max(o.price + 1, Math.round(o.price * (1 + a.k / 100))); const me = say(o, `Lo dejo en ${want} € cada uno.`, true), left = o.left - 1; if (want <= o.top) { put({ ...o, price: want, left, talk: [...me, { t: pick(['Vale. ', 'Duele, pero vale. ', 'Bueno. ']) + want + ' €.' }] }); return true; } if (left <= 0 && want > o.top * 1.12) { leaves(o); return true; } const mid = Math.max(o.price, Math.min(o.top, Math.round((o.price + o.top) / 2))); put({ ...o, price: mid, left: Math.max(0, left), talk: [...me, { t: `${pick(c.no)} ${mid > o.price ? `Subo a ${mid} €.` : left <= 0 ? 'Última palabra.' : `Me quedo en ${mid} €.`}` }] }); return true; }
    case 'cantidad': { const n = clampN(o.n + a.k, 2, 12); if (n === o.n) return false; const more = n > o.n, ok = o.left > 0 && (more ? n <= c.size[1] + 3 : n >= c.size[0] - 1); put({ ...o, n: ok ? n : o.n, left: Math.max(0, o.left - (ok ? 0 : 1)), talk: [...say(o, more ? `¿Y si son ${n}?` : `Puedo hacer ${n}.`, true), { t: ok ? pick([`Venga, ${n}.`, `${n}. Apuntado.`]) : pick(['No me caben más.', 'Ese número no me gusta. Es de lunes.']) }] }); return true; }
    case 'plazo': { const ok = o.left > 0 && o.due < s.day + 5; put({ ...o, due: ok ? o.due + 1 : o.due, left: Math.max(0, o.left - 1), talk: [...say(o, 'Necesito un día más.', true), { t: ok ? pick(['Un día. Lo cuento con los dedos.', 'Un día más. Ni una siesta más.']) : 'No. Mi calendario ya está enmarcado.' }] }); return true; }
  } return false;
}
/** Lo que hay que enseñar en una cita para que se fíen. */
export const PASS = [{ kind: 'duck', name: 'el pato de goma', hint: 'Para saber que eres tú, enseña un pato.' }, { kind: 'gnome', name: 'el gnomo', hint: 'Contraseña: un señor bajito con gorro.' }, { kind: 'alarm', name: 'el despertador', hint: 'Trae algo que madrugue.' }, { kind: 'vase', name: 'el jarrón', hint: 'Enséñame algo que se rompe y no llora.' }] as const;

/** Un contacto escribe con una propuesta. */
export function offer(id?: PersonId) {
  const s = org.get(), L = levelOf(s.rep), pool = CONTACTS.filter((c) => knows(c.id) && !s.orders.some((o) => o.who === c.id)); const c = id ? contact(id) : pool.length ? pick(pool) : null; if (!c || s.orders.length >= 6) return null;
  const list = c.likes.filter((p) => makes(p)); if (!list.length) return null; const p = pick(list), P = PRODUCTS[p], r = rel(c.id), R = Math.random; const first = s.done === 0 && c.id === 'remedios'; const scale = p === 'noctis' ? 0.6 : 1, n = first ? 4 : clampN(Math.round((c.size[0] + R() * (c.size[1] - c.size[0]) + L * 0.5) * scale), 2, 8); const q = (c.id === 'lumbreras' ? 2 : first ? 0 : R() < 0.25 + L * 0.08 ? 1 : 0) as Quality; const city = c.city === 'Alta Vega' ? 1.08 : c.city === 'Puerto Niebla' ? 1.12 : 1; const base = P.price * QUALITY[q].pay * city * (0.92 + r.v / 500 + L * 0.04), price = Math.round(base * (0.86 + R() * 0.12)), top = Math.round(base * (1 + (c.purse - 1) * (0.55 + R() * 0.45) + (r.v - 50) / 500)); const box = L >= BOXES[c.box].level ? c.box : 'bolsa';
  const o: Order = { id: ++serial % 1e9, who: c.id, p, n, q, box, price, top: Math.max(price, top), due: s.day + (first ? 2 : 1 + Math.floor(R() * 2) + (n > 7 ? 1 : 0)), state: 'oferta', meet: !first && s.done > 1 && open(c.place) && R() < c.meets, pass: Math.floor(R() * PASS.length), left: c.patience, made: 0, look: 0, grade: 0, talk: [{ t: pick(c.hello) }, { t: `${n} de ${P.name}${q ? `, calidad ${QUALITY[q].name.toLowerCase()}` : ''}. ${price} € cada uno.` }], day: s.day };
  org.set({ orders: [o, ...s.orders] }); return o;
}

// ------------------------------------------------------------------ producir, envasar y entregar
/** Una tanda terminada entra en el almacén. Lo que no cabe se pierde, y se dice. */
export function produced(p: ProductId, q: Quality, n: number) { const s = org.get(), free = Math.max(0, room(s) - stored(s)), k = Math.min(n, free); org.set({ stock: { ...s.stock, [key(p, q)]: (s.stock[key(p, q)] ?? 0) + k }, made: { ...s.made, [p]: s.made[p] + k }, today: { ...s.today, made: s.today.made + k } }); return k; }
export function useRaw(r: RawId, n: number) { const s = org.get(); if (s.raws[r] < n) return false; org.set({ raws: { ...s.raws, [r]: s.raws[r] - n } }); return true; }
export function useBox(b: BoxId) { const s = org.get(); if (!s.boxes[b]) return false; org.set({ boxes: { ...s.boxes, [b]: s.boxes[b] - 1 } }); return true; }
/** Saca del almacén las mejores piezas que cumplan. Devuelve cuántas y su calidad media. */
export function takeStock(p: ProductId, min: Quality, n: number) { const s = org.get(), stock = { ...s.stock }; let left = n, sum = 0; const parts: number[] = []; const order = min === 2 ? [2] : min === 1 ? [1, 2] : [0, 1, 2]; for (const q of order) { const k = Math.min(left, stock[key(p, q)] ?? 0); stock[key(p, q)] = (stock[key(p, q)] ?? 0) - k; left -= k; sum += k * q; for (let i = 0; i < k; i++) parts.push(q); } if (left) return null; org.set({ stock }); return { n, q: sum / n, parts }; }
/** El género de un pedido pasa a la mesa. Nadie más lo toca hasta que se envasa o se devuelve. */
export function startPacking(o: Order) { const g = takeStock(o.p, o.q, o.n); if (g) org.set({ packing: o.id, hold: { p: o.p, parts: g.parts } }); return g; }
export function stopPacking() { const h = org.get().hold; org.set({ packing: 0, hold: null }); if (h) for (const q of h.parts) giveBack(h.p, q as Quality, 1); }
export function giveBack(p: ProductId, q: Quality, n: number) { const s = org.get(); org.set({ stock: { ...s.stock, [key(p, q)]: (s.stock[key(p, q)] ?? 0) + n } }); }
export const order = (id: number, s = org.get()) => s.orders.find((o) => o.id === id);
/** El pedido que toca envasar ahora: el elegido, o el primero que se pueda. */
export function current(s = org.get()): Order | null { const L = s.orders.filter((o) => o.state === 'aceptado'); const a = L.find((o) => o.id === s.active); const can = (o: Order) => stockOf(o.p, o.q, s) >= o.n; return a && can(a) ? a : L.find(can) ?? a ?? L[0] ?? null; }
export function packed(id: number, n: number, grade: number, look: number) { const o = order(id); if (!o) return; put({ ...o, state: 'listo', made: n, grade: grade * n, look: look * n }); if (org.get().packing === id) org.set({ packing: 0, hold: null }); }
/** Se cobra. `tip` va de -0.4 a 0.3 y sale de cómo fue la entrega. */
export function deliver(id: number, tip = 0) {
  const s = org.get(), o = order(id); if (!o) return null; const c = contact(o.who), r = rel(o.who), g = o.made ? o.grade / o.made : 0, late = s.day > o.due; const full = Math.round(worth(o) * (o.made / o.n)), extra = Math.round(full * (tip + (late ? -0.25 : 0))), pay = Math.max(1, full + extra); const good = g >= o.q - 0.05 && o.made >= o.n && !late; const repUp = Math.round((good ? 9 : 3) + o.n * 0.6 + (o.p === 'noctis' ? 6 : o.p === 'bruma' ? 3 : 0) + (g >= 1.9 ? 4 : 0)); const v = clampN(r.v + (good ? 7 : -6) + (tip > 0.05 ? 4 : tip < -0.05 ? -5 : 0), 0, 100);
  money(`${NAMES[o.who].nick}: ${o.n} ${PRODUCTS[o.p].name}`, 'ventas', pay, { orders: s.orders.filter((q) => q.id !== id), done: s.done + 1, rel: { ...s.rel, [o.who]: { v, n: r.n + 1, total: r.total + pay, last: good ? 'Entrega perfecta' : late ? 'Llegaste tarde' : 'Entrega floja' } }, today: { ...s.today, orders: s.today.orders + 1 } }); const up = addRep(repUp); tell(o.who, good ? pick(c.thanks) : pick(c.bad)); return { pay, extra, rep: repUp, up, good, who: o.who, order: o };
}

// ------------------------------------------------------------------ máquinas
export function use(m: MachineId, k = 1) { const s = org.get(), q = s.machines[m]; if (!q) return false; const wear = Math.min(100, q.wear + k * (11 - q.l * 2)), broken = q.broken || wear >= 100; org.set({ machines: { ...s.machines, [m]: { ...q, wear, broken } } }); return broken && !q.broken; }
export function mend(m: MachineId, full = true) { const s = org.get(), q = s.machines[m]; if (!q) return; if (full && q.broken) money(`Fusible para ${MACHINES[m].name.toLowerCase()}`, 'maquinas', -12); org.set({ machines: { ...org.get().machines, [m]: { ...q, wear: full ? 0 : Math.max(0, q.wear - 25), broken: full ? false : q.broken } } }); }
export function breakIt(m: MachineId) { const s = org.get(), q = s.machines[m]; if (q) org.set({ machines: { ...s.machines, [m]: { ...q, wear: 100, broken: true } } }); }

// ------------------------------------------------------------------ trabajadores
const NEED: Record<ProductId, MachineId> = { virelia: 'resonador', bruma: 'nebulizadora', noctis: 'condensador' };
export type Shift = { ok: boolean; what: 'hecho' | 'sin material' | 'sin máquina' | 'nada' | 'siesta' | 'tropiezo' | 'avería' | 'etiqueta'; n?: number; order?: number };
/** Lo que tarda en hacer algo, en segundos. */
export const pace = (id: PersonId) => 46 / worker(id).speed;
/** Un turno de alguien del equipo. `R` decide su suerte. */
export function shift(id: PersonId, R = Math.random): Shift {
  const s = org.get(), st = s.staff.find((w) => w.id === id), w = worker(id); if (!st || !st.task) return { ok: true, what: 'nada' }; const mark = (d: Partial<Staff>) => org.set({ staff: org.get().staff.map((q) => (q.id === id ? { ...q, ...d } : q)) }); const calm = boss(s) && !w.boss ? 0.35 : 1, big = s.base === 'warehouse' ? 2 : 1;
  if (st.task === 'cuidar') { const list = (Object.keys(s.machines) as MachineId[]).filter((m) => s.machines[m]!.wear > 0 && !s.machines[m]!.broken).sort((a, b) => s.machines[b]!.wear - s.machines[a]!.wear); if (!list.length) return { ok: true, what: 'nada' }; mend(list[0], false); mark({ done: st.done + 1 }); return { ok: true, what: 'hecho' }; }
  if (R() < (1 - w.care) * 0.42 * calm) { mark({ oops: st.oops + 1 }); org.set({ today: { ...org.get().today, oops: org.get().today.oops + 1 } }); const kind = id === 'paco' ? 'siesta' : R() < 0.5 ? 'tropiezo' : st.task === 'envasar' ? 'etiqueta' : 'avería'; if (kind === 'avería') { use(NEED[st.task as ProductId], 4); } return { ok: false, what: kind }; }
  if (st.task === 'envasar') { const o = s.orders.find((q) => q.state === 'aceptado' && q.id !== s.packing && stockOf(q.p, q.q, s) >= q.n && BOX_IDS.some((b) => s.boxes[b] * BOXES[b].cap >= q.n)); if (!o) return { ok: true, what: 'nada' }; const b = s.boxes[o.box] * BOXES[o.box].cap >= o.n ? o.box : BOX_IDS.find((q) => s.boxes[q] * BOXES[q].cap >= o.n)!; const got = takeStock(o.p, o.q, o.n); if (!got) return { ok: true, what: 'nada' }; const boxes = { ...org.get().boxes }; boxes[b] -= Math.ceil(o.n / BOXES[b].cap); org.set({ boxes }); packed(o.id, o.n, got.q, BOXES[b].look - 0.03); mark({ done: st.done + 1 }); return { ok: true, what: 'hecho', order: o.id }; }
  const p = st.task as ProductId, P = PRODUCTS[p]; if (!working(NEED[p], s)) return { ok: false, what: 'sin máquina' }; const need = p === 'virelia' ? 1 : p === 'bruma' ? 1 : 1; if (s.raws[P.raw] < need) return { ok: false, what: 'sin material' }; if (stored(s) >= room(s)) return { ok: true, what: 'nada' }; useRaw(P.raw, need); const n = (p === 'virelia' ? 3 : 1) * big, k = produced(p, (R() < w.care * 0.55 ? 1 : 0) as Quality, n); use(NEED[p], 0.35); mark({ done: st.done + 1 }); return { ok: true, what: 'hecho', n: k };
}

// ------------------------------------------------------------------ el día
/** Cerrar la noche: sueldos, alquileres y un vistazo a los números. */
export function closeNight() {
  if (org.get().hold) stopPacking(); const s = org.get(), w = wages(s), r = rent(s); if (w) money('Sueldos', 'sueldos', -w); money('Alquileres', 'locales', -r); const books = dayBooks(s.day), into = books.filter((e) => e.amount > 0).reduce((a, e) => a + e.amount, 0), out = -books.filter((e) => e.amount < 0).reduce((a, e) => a + e.amount, 0); const late = org.get().orders.filter((o) => o.state !== 'oferta' && o.due + 1 < s.day + 1), gone = org.get().orders.filter((o) => o.state === 'oferta' && o.day < s.day); for (const o of late) { giveBackAll(o); const q = rel(o.who); org.set({ rel: { ...org.get().rel, [o.who]: { ...q, v: Math.max(0, q.v - 15), last: 'Pedido perdido' } } }); tell(o.who, 'Se acabó el plazo. Y mi cariño.'); addRep(-4); } const now = org.get(); const debt = now.money < 0; if (debt) tell('mara', 'Estamos en números rojos. Te adelanto lo justo. Con cara larga.');
  const day = { day: s.day, in: into, out, made: s.today.made }; org.set({ day: s.day + 1, min: 0, money: debt ? 60 : now.money, heat: Math.max(0, now.heat - 14), orders: now.orders.filter((o) => !late.includes(o) && !gone.includes(o)), hist: [...now.hist, day].slice(-14), today: { made: 0, orders: 0, oops: 0 } });
  return { ...day, wages: w, rent: r, books, orders: s.today.orders, oops: s.today.oops, lost: late.length, balance: org.get().money };
}
const giveBackAll = (o: Order) => { if (o.state === 'listo') giveBack(o.p, Math.min(2, Math.round(o.grade / Math.max(1, o.made))) as Quality, o.made); };
export function fine(kind: 'inspección' | 'vecinos') { const s = org.get(), k = owns('insurance') ? 0.5 : 1, n = Math.round(clampN(s.money * 0.14, 25, 400) * k); money(kind === 'inspección' ? 'Multa de la Ordenanza 47' : 'Multa por ruido', 'otros', -n); return n; }

// ------------------------------------------------------------------ encargos en la calle
export interface Outcome { ok: boolean; goals: Record<string, boolean>; performance: number; framing: number; time: number; takes: number; damage: number; accidents: number }
export interface Line { label: string; amount: number; kind: 'base' | 'goal' | 'bonus' | 'penalty' }
export interface Slip { lines: Line[]; total: number; rep: number; score: number }
export function settle(c: Contract, difficulty: Difficulty, o: Outcome, owned: readonly ItemId[], previous = 0): Slip {
  const d = DIFFICULTY[difficulty], lines: Line[] = [], add = (label: string, amount: number, kind: Line['kind']) => { const a = Math.round(amount / 5) * 5; if (a) lines.push({ label, amount: a, kind }); }; const quality = clampN(o.performance, 0, 1);
  add(o.ok ? 'Encargo' : 'Encargo a medias', c.base * d.pay * (o.ok ? 1 : 0.25), 'base'); for (const g of c.goals) if (o.goals[g.id]) add(g.text, g.pay * d.pay, 'goal'); if (o.ok) { add('Buen trabajo', c.quality * d.pay * quality, 'bonus'); if (c.timeBonus && c.par) add('Rapidez', c.timeBonus * d.pay * clampN(1 - (o.time - c.par) / (c.par * 0.6), 0, 1), 'bonus'); } else if (o.accidents >= 6) add('Desastre memorable', Math.min(c.base * 0.35, 30 + o.accidents * 6), 'bonus');
  const cover = owned.includes('insurance') ? 0.5 : 1; add('Roturas', -Math.min(c.base * 0.35, o.damage) * cover, 'penalty'); if (o.takes > 1) add(`${o.takes - 1} ${o.takes === 2 ? 'intento' : 'intentos'} de más`, -Math.min(c.base * 0.25, (o.takes - 1) * c.base * 0.06) * cover, 'penalty');
  const total = Math.max(0, lines.reduce((a, l) => a + l.amount, 0)), goals = c.goals.filter((g) => o.goals[g.id]).length / c.goals.length, score = Math.round((o.ok ? 40 : 0) + goals * 30 + quality * 30 * (o.ok ? 1 : 0.4)); const rep = Math.round(c.rep * d.rep * (previous === 0 ? 0.45 + 0.55 * (score / 100) : 0.3 * (score / 100) + Math.max(0, score - previous) / 100) * (o.ok ? 1 : 0.35)); return { lines, total, rep, score };
}
export function bank(id: ProductionId, difficulty: Difficulty, o: Outcome, mates = 0) { const s = org.get(), c = contract(id), old = s.best[id], slip = settle(c, difficulty, o, s.owned, old?.score ?? 0); if (o.ok && mates) { const a = Math.round(c.base * 0.02) * 5; slip.lines.push({ label: `Entre ${['dos', 'tres', 'cuatro'][Math.min(2, mates - 1)]}`, amount: a, kind: 'bonus' }); slip.total += a; } if (slip.total) money(`Encargo: ${c.title.toLowerCase().replace(/^./, (q) => q.toUpperCase())}`, 'encargos', slip.total); const up = addRep(slip.rep); org.set({ best: { ...org.get().best, [id]: { score: Math.max(old?.score ?? 0, slip.score), pay: Math.max(old?.pay ?? 0, slip.total) } }, min: Math.min(NIGHT, org.get().min + 60) }); return { slip, record: !!old && slip.score > old.score, levelUp: up }; }
export const jobs = (s = org.get()) => CONTRACTS.filter((c) => levelOf(s.rep) >= c.level);
export function wear(id: ItemId | '') { if (id === '' || owns(id)) org.set({ look: id }); }
