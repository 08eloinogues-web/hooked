import { CSSProperties, ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { available, buy, career, Entry, HOLD, hold, levelOf, ONTIME, owns, read, refusal, release, STANDING, standingOf, trusted, unread, wear } from '../career/career';
import { COMPANIES, Contract, contract, CONTRACTS, Difficulty, DIFFICULTY, Group, Item, ITEMS, LEVELS, PlaceId, PLACES, STEPS } from '../career/catalog';
import { useStore } from '../core/store';
import type { Game } from '../game/Game';
import { ui } from '../game/state';
import { Layer } from './App';
import { cash, Mark } from './marks';

const URL_ = import.meta.env.BASE_URL + 'assets/ui/'; const shot = (id: string) => `${URL_}kit/${id}.webp`, photo = (p: PlaceId) => `${URL_}place_${p}.webp`;
/** Escape and the gamepad's back button go one screen back before they put the phone away. */
export const phoneBack: { current: (() => boolean) | null } = { current: null };

type App = 'productions' | 'wallet' | 'equipment' | 'garage' | 'locations' | 'crew' | 'schedule' | 'messages' | 'career';
interface Page { app: App; id?: string }
interface Nav { game: Game; go: (p: Page) => void; back: () => void }
const APPS: { id: App; name: string; icon: ReactNode }[] = [
  { id: 'productions', name: 'Productions', icon: <><path d="M4 9.500h16V19H4ZM4 9.500l1-4 15.500-1.600.4 3.700L4 9.500Z" /><path d="M8.500 5.200l2.500 3.500M13.500 4.700l2.500 3.500" /></> },
  { id: 'wallet', name: 'Wallet', icon: <><path d="M4 7h15a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h12" /><path d="M20 11h-5a2 2 0 0 0 0 4h5" /></> },
  { id: 'equipment', name: 'Equipment', icon: <path d="M14.500 6.500a4 4 0 0 0-5.300 4.900L4 16.600 7.400 20l5.200-5.200a4 4 0 0 0 4.900-5.300l-2.500 2.500-2.600-.4-.4-2.600Z" /> },
  { id: 'garage', name: 'Garage', icon: <><path d="M3 15v-3l2.500-1L8 7h7l3.500 4 2.500 1v3h-2.500M9 15h6M3 15h1" /><circle cx="6.500" cy="15.500" r="2" /><circle cx="17" cy="15.500" r="2" /></> },
  { id: 'locations', name: 'Locations', icon: <><path d="M12 21s-6.500-6-6.500-11a6.500 6.500 0 0 1 13 0c0 5-6.500 11-6.500 11Z" /><circle cx="12" cy="10" r="2.200" /></> },
  { id: 'crew', name: 'Crew', icon: <><circle cx="9" cy="8.500" r="3" /><path d="M3.500 19c0-3.500 2.500-5.500 5.500-5.500s5.500 2 5.500 5.500M15.500 6a3 3 0 0 1 0 5.500M17 14c2.200.7 3.500 2.500 3.500 5" /></> },
  { id: 'schedule', name: 'Schedule', icon: <><path d="M4 6h16v14H4ZM4 10.500h16M8.500 3.500V7M15.500 3.500V7" /><path d="M8 15l2.500 2.500L16 13" /></> },
  { id: 'messages', name: 'Messages', icon: <path d="M4 6h16v12H4ZM4 7l8 6 8-6" /> },
];
const Glyph = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 24 24" aria-hidden>{children}</svg>;
const days = (n: number) => (n <= 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`);

export function Phone({ game }: { game: Game }) {
  const on = useStore(ui, (s) => s.phone); const [stack, set] = useState<Page[]>([]); const [from, setFrom] = useState<[string, string]>(['50%', '80%']); const page = stack.at(-1);
  const go = (p: Page) => { game.audio.ui('select'); set((q) => [...q, p]); }, back = () => { game.audio.ui('back'); set((q) => q.slice(0, -1)); }, home = () => { game.audio.ui('back'); set([]); };
  useEffect(() => { phoneBack.current = () => { if (!stack.length) return false; back(); return true; }; return () => { phoneBack.current = null; }; });
  useEffect(() => { if (!on) { const t = setTimeout(() => set([]), 400); return () => clearTimeout(t); } }, [on]);
  // the turntable belongs to whichever page is showing a thing
  const thing = on && page && (page.app === 'equipment' || page.app === 'crew' || page.app === 'garage') ? page.id ?? (page.app === 'garage' ? 'car' : '') : '';
  useEffect(() => { if (!thing) { game.shoot && game.hideTable(); return; } if (thing === 'car') game.table.show(owns('kestrel_r') ? 'kestrel_r' : 'kestrel', []); else { const i = ITEMS.find((q) => q.id === thing); if (i) game.table.show(i.id, i.model); } }, [thing, game]);
  useEffect(() => () => game.hideTable(), [game]);
  const nav: Nav = { game, go, back }; const body = !page ? null : page.app === 'productions' ? (page.id ? <Job nav={nav} c={contract(page.id as Contract['id'])} /> : <Productions nav={nav} />) : page.app === 'wallet' ? <Wallet /> : page.app === 'equipment' ? (page.id ? <Product nav={nav} id={page.id} /> : <Store nav={nav} />) : page.app === 'garage' ? (page.id ? <Product nav={nav} id={page.id} /> : <Garage nav={nav} />) : page.app === 'locations' ? <Locations nav={nav} /> : page.app === 'crew' ? (page.id ? <Product nav={nav} id={page.id} /> : <CrewApp nav={nav} />) : page.app === 'schedule' ? <Schedule nav={nav} /> : page.app === 'messages' ? <Messages nav={nav} /> : <CareerApp />;
  return <Layer on={on} className={'phone' + (thing ? ' showing' : '')}>{thing && <Turntable game={game} />}
    <div className="device"><div className="glass"><Status dark={!page} />{!page && <Home nav={nav} open={(a, e) => { const r = e.getBoundingClientRect(), g = e.closest('.glass')!.getBoundingClientRect(); setFrom([`${((r.left + r.width / 2 - g.left) / g.width) * 100}%`, `${((r.top + r.height / 2 - g.top) / g.height) * 100}%`]); go({ app: a }); }} />}
      {page && <div className={'app ' + page.app + (stack.length > 1 ? ' deep' : '')} key={stack.length + page.app + (page.id ?? '')} style={{ transformOrigin: from.join(' ') } as CSSProperties}><header><button className="up" onClick={back} aria-label="Back" data-first><Glyph><path d="M15 5l-7 7 7 7" /></Glyph></button><b>{page.id ? '' : page.app === 'career' ? 'Career' : APPS.find((a) => a.id === page.app)!.name}</b></header><div className="body">{body}</div></div>}
      <button className="pill" onClick={() => (page ? home() : game.shoot?.phone(false))} aria-label={page ? 'Home screen' : 'Put the phone away'}><i /></button></div></div>
  </Layer>;
}
function Status({ dark }: { dark: boolean }) { const d = useStore(career, (s) => s.day); return <div className={'status' + (dark ? ' over' : '')}><span>Day {d}</span><i /><span><svg viewBox="0 0 34 12" aria-hidden><path d="M0 12V8h2v4ZM3.500 12V6h2v6ZM7 12V3h2v9ZM10.500 12V0h2v12Z" /><path className="o" d="M17 1.500h13v9H17Z" /><path d="M18.500 3h8.500v6h-8.500ZM31 4.500h1.500v3H31Z" /></svg></span></div>; }

function Home({ nav, open }: { nav: Nav; open: (a: App, e: HTMLElement) => void }) {
  const s = useStore(career, (v) => v), l = levelOf(s.rep), n = LEVELS[l + 1]; const next = [...s.book].sort((a, b) => a.due - b.due)[0]; const badge: Partial<Record<App, number>> = { messages: unread(s), productions: available(l).filter((c) => !s.seen.includes(c.id)).length, schedule: s.book.filter((b) => b.due - s.day <= 0).length };
  return <div className="home" style={{ backgroundImage: `url(${URL_}wall.webp)` }}>
    <button className="widget" onClick={() => nav.go({ app: 'career' })}><b>{cash(s.money)}</b><span>{LEVELS[l].name}</span><i><u style={{ width: n ? ((s.rep - LEVELS[l].rep) / (n.rep - LEVELS[l].rep)) * 100 + '%' : '100%' }} /></i><small>{next ? `${contract(next.id).title}, due ${days(next.due - s.day)}` : 'Nothing booked'}</small></button>
    <div className="icons">{APPS.map((a, i) => <button key={a.id} data-first={i === 0 || undefined} style={{ animationDelay: i * 28 + 'ms' }} onClick={(e) => open(a.id, e.currentTarget)}><span className={'icon ' + a.id}><Glyph>{a.icon}</Glyph>{!!badge[a.id] && <em>{badge[a.id]}</em>}</span>{a.name}</button>)}</div></div>;
}

// ------------------------------------------------------------------ productions
const Ticks = ({ n }: { n: number }) => <span className="ticks" aria-label={DIFFICULTY[n].name}>{[0, 1, 2].map((i) => <i key={i} className={i <= n ? 'on' : ''} />)}</span>;
function Productions({ nav }: { nav: Nav }) {
  const s = useStore(career, (v) => v), l = levelOf(s.rep); const [f, set] = useState<'all' | 'stunt' | 'work'>('all'); const list = CONTRACTS.filter((c) => f === 'all' || (f === 'work') === (c.kind === 'work')), open = list.filter((c) => c.level <= l && trusted(c, s)), shut = list.filter((c) => !open.includes(c)); const fresh = open.filter((c) => !s.best[c.id]), done = open.filter((c) => s.best[c.id]);
  const lead = fresh[0] ?? done[0]; const Row = ({ c }: { c: Contract }) => <li><button onClick={() => nav.go({ app: 'productions', id: c.id })}><span className="tile"><Mark c={c} /></span><span><b>{c.title}</b><small>{PLACES[c.place].name}</small></span><em>{cash(c.base)}{!s.seen.includes(c.id) ? <small className="hot">New</small> : s.best[c.id] ? <small>Best {s.best[c.id]!.score}</small> : null}</em></button></li>;
  return <><div className="chips" role="group">{([['all', 'All'], ['stunt', 'Stunts'], ['work', 'Hands-on']] as const).map(([k, t]) => <button key={k} aria-pressed={f === k} onClick={() => set(k)}>{t}</button>)}</div>
    {lead && <button className="lead" key={lead.id} onClick={() => nav.go({ app: 'productions', id: lead.id })}><img src={photo(lead.place)} alt="" /><span className="tile"><Mark c={lead} /></span><b>{lead.title}</b><small>{lead.company}</small><em>{cash(lead.base)}</em></button>}
    <ul className="rows">{[...fresh, ...done].filter((c) => c !== lead).map((c) => <Row c={c} key={c.id} />)}</ul>
    {!!shut.length && <><h4>Not yet</h4><ul className="rows">{shut.map((c) => <li key={c.id} className="shut"><span className="tile"><Mark c={c} /></span><span><b>{c.title}</b><small>{c.level > l ? LEVELS[c.level].name : `Do ${c.exclusive! - (s.standing[c.company] ?? 0)} more for ${c.company}`}</small></span></li>)}</ul></>}</>;
}
function Job({ nav, c }: { nav: Nav; c: Contract }) {
  const s = useStore(career, (v) => v), l = levelOf(s.rep), D = DIFFICULTY.filter((q) => q.level <= l), b = s.book.find((q) => q.id === c.id); const [d, set] = useState<Difficulty>(b?.difficulty ?? 0); const k = DIFFICULTY[d].pay, st = standingOf(c.company, s), ok = c.level <= l && trusted(c, s);
  useEffect(() => { if (!s.seen.includes(c.id)) career.set({ seen: [...s.seen, c.id] }); }, [c.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return <><div className="hero"><img src={photo(c.place)} alt="" /><span className="tile big"><Mark c={c} /></span></div><p className="who">{c.company}<small>{st.name}</small></p><h3>{c.title}</h3>
    <dl className="facts"><div><dt>Pay</dt><dd>{cash(c.base * k)}</dd></div><div><dt>Where</dt><dd>{PLACES[c.place].name}</dd></div><div><dt>Difficulty</dt><dd><Ticks n={d} /></dd></div></dl>
    <ol className="steps">{STEPS[c.id].map((t) => <li key={t}>{t}</li>)}</ol>
    <ul className="extra">{c.goals.filter((g) => g.optional).map((g) => <li key={g.id}><span>{g.text}</span><em>+{cash(g.pay * k)}</em></li>)}{!!st.pay && <li><span>{st.name}</span><em>+{cash(Math.round((c.base * k * st.pay) / 10) * 10)}</em></li>}{b && <li className="hot"><span>If done {days(b.due - s.day)}</span><em>+{cash(Math.round((c.base * k * ONTIME) / 10) * 10)}</em></li>}</ul>
    {D.length > 1 && <div className="chips" role="group" aria-label="Difficulty">{D.map((q, i) => <button key={q.name} aria-pressed={d === i} onClick={() => set(i as Difficulty)}>{q.name}</button>)}</div>}
    {ok && <div className="act"><button className="go" onClick={() => nav.game.shoot?.accept(c.id, d)}>Start now</button>{b ? <button onClick={() => { release(c.id); nav.game.audio.ui('back'); }}>Unbook</button> : s.book.length < HOLD && <button onClick={() => { hold(c.id, d); nav.game.audio.sting('coin'); }}>Book it</button>}</div>}</>;
}

// ------------------------------------------------------------------ equipment
function Turntable({ game }: { game: Game }) {
  const at = useRef<[number, number] | null>(null);
  return <div className="turn" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); at.current = [e.clientX, e.clientY]; }} onPointerMove={(e) => { if (!at.current) return; game.table.drag(e.clientX - at.current[0], e.clientY - at.current[1]); at.current = [e.clientX, e.clientY]; }} onPointerUp={() => (at.current = null)} onPointerCancel={() => (at.current = null)} onWheel={(e) => game.table.near(e.deltaY)}><span>Drag to turn, scroll to come closer</span></div>;
}
const CATS: Group[] = ['Performer', 'Workshop', 'Wardrobe'];
const word = (i: Item, s = career.get()) => { const r = refusal(i.id, s); return r === 'owned' ? (i.group === 'Wardrobe' && s.look === i.id ? 'Wearing' : 'Owned') : r === 'level' ? LEVELS[i.level].name : cash(i.price); };
function Tiles({ list, go }: { list: Item[]; go: (id: string) => void }) { const s = useStore(career, (v) => v); return <div className="tiles">{list.map((i, k) => <button key={i.id} style={{ animationDelay: k * 35 + 'ms' }} className={refusal(i.id, s) === 'level' ? 'shut' : ''} onClick={() => go(i.id)}><img src={shot(i.id)} alt="" loading="lazy" /><b>{i.name}</b><small className={refusal(i.id, s) === 'owned' ? 'own' : ''}>{word(i, s)}</small></button>)}</div>; }
let cat: Group = 'Performer';
function Store({ nav }: { nav: Nav }) { const [g, set] = useState<Group>(cat); return <><div className="chips" role="group">{CATS.map((c) => <button key={c} aria-pressed={g === c} onClick={() => { cat = c; set(c); }}>{c}</button>)}</div><Tiles key={g} list={ITEMS.filter((i) => i.group === g)} go={(id) => nav.go({ app: 'equipment', id })} /></>; }
const fig = (v: number, u: string) => (u === 'x' ? v + 'x' : u === '%' ? v + '%' : `${v} ${u}`);
function Figure({ label, from, to, max, unit, have }: { label: string; from: number; to: number; max: number; unit: string; have: boolean }) { const a = (Math.min(from, to) / max) * 100, b = (Math.max(from, to) / max) * 100; return <li><span>{label}</span><em>{have ? fig(to, unit) : <><s>{fig(from, unit)}</s>{fig(to, unit)}</>}</em><i><u style={{ width: a + '%' }} /><u className="gain" style={{ left: a + '%', width: b - a + '%' }} /></i></li>; }
function Product({ nav, id }: { nav: Nav; id: string }) {
  const s = useStore(career, (v) => v), i = ITEMS.find((q) => q.id === id)!, r = refusal(i.id, s), look = i.group === 'Wardrobe', on = s.look === i.id; const [just, set] = useState(false); const { audio, shoot } = nav.game;
  return <><img className="still" src={shot(i.id)} alt="" /><p className="who">{i.group === 'Vehicle' ? 'Garage' : i.group}</p><h3>{i.name}</h3><p>{i.text}</p>{i.stats.length ? <ul className="figures">{i.stats.map((q) => <Figure key={q.label} {...q} have={r === 'owned'} />)}</ul> : null}<p className="gives">{i.effect}</p>
    <div className={'act buy' + (just ? ' just' : '')}>{r === 'owned' ? (look ? <button className="go" onClick={() => { wear(on ? '' : i.id); shoot?.equip(); audio.ui('select'); }}>{on ? 'Take it off' : 'Wear it'}</button> : <span className="own">Owned</span>) : r === 'level' ? <span>Opens at {LEVELS[i.level].name}</span> : <button className="go" aria-disabled={r === 'money'} onClick={() => { if (!buy(i.id)) { audio.sting('bad'); return; } audio.sting('coin'); shoot?.equip(); set(true); }}>{r === 'money' ? `${cash(i.price - s.money)} short` : 'Buy'}</button>}<b>{r === 'owned' ? '' : cash(i.price)}</b></div></>;
}
function Garage({ nav }: { nav: Nav }) {
  const s = useStore(career, (v) => v), has = (k: Item['id']) => s.owned.includes(k), car = ITEMS.find((i) => i.id === 'kestrel_r')!; const S: [string, number, number, string][] = [['Power', 100, (has('kestrel_r') ? 109 : 100) * (has('engine') ? 1.3 : 1), '%'], ['Grip', 100, has('tyres') ? 125 : 100, '%'], ['Top speed', 100, has('kestrel_r') ? 117 : 100, '%'], ['Strength', 100, has('cage') ? 182 : 100, '%']];
  return <><p className="who">Picture car</p><h3>{has('kestrel_r') ? car.name : 'Kestrel 09'}</h3><p>{has('kestrel_r') ? car.text : 'It was cheap, and it starts most days.'}</p><ul className="figures">{S.map(([l, a, b, u]) => <Figure key={l} label={l} from={a} to={Math.round(b)} max={200} unit={u} have />)}</ul><Tiles list={ITEMS.filter((i) => i.group === 'Vehicle')} go={(id) => nav.go({ app: 'garage', id })} /></>;
}

// ------------------------------------------------------------------ wallet
function CountTo({ to }: { to: number }) { const [v, set] = useState(0); useEffect(() => { let id = 0; const t = performance.now(), a = v; const f = () => { const k = Math.min(1, (performance.now() - t) / 700); set(Math.round(a + (to - a) * (1 - (1 - k) ** 3))); if (k < 1) id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }, [to]); return <>{cash(v)}</>; } // eslint-disable-line react-hooks/exhaustive-deps
const KINDS: { k: Entry['kind']; name: string }[] = [{ k: 'pay', name: 'Productions' }, { k: 'bonus', name: 'Bonuses' }, { k: 'gear', name: 'Equipment' }, { k: 'vehicle', name: 'Vehicle' }, { k: 'crew', name: 'Crew' }];
const N = 10;
function Wallet() {
  const s = useStore(career, (v) => v); const [tip, set] = useState<number | null>(null); const first = Math.max(1, s.day - N + 1);
  const D = useMemo(() => Array.from({ length: N }, (_, i) => { const day = first + i, e = s.ledger.filter((q) => q.day === day); return { day, up: e.filter((q) => q.amount > 0).reduce((a, q) => a + q.amount, 0), down: -e.filter((q) => q.amount < 0).reduce((a, q) => a + q.amount, 0) }; }), [s.ledger, first]);
  const top = Math.max(1, ...D.map((d) => d.up)), low = Math.max(0, ...D.map((d) => d.down)), H = 96, G = low ? H * Math.min(0.45, low / (top + low)) : 0, U = H - G; const sums = KINDS.map((q) => ({ ...q, v: s.ledger.filter((e) => e.kind === q.k).reduce((a, e) => a + e.amount, 0) })), big = Math.max(1, ...sums.map((q) => Math.abs(q.v))); const t = tip !== null ? D[tip] : null;
  return <><p className="who">Balance</p><h3 className="sum"><CountTo to={s.money} /></h3>
    {s.ledger.length ? <><div className="key"><span><i />In</span><span className="out"><i />Out</span>{t && <b>Day {t.day}<em>+{cash(t.up)}</em>{t.down > 0 && <em>−{cash(t.down)}</em>}</b>}</div>
      <svg className="days" viewBox={`0 0 300 ${H + 18}`} role="img" aria-label="Money in and out for each day">{D.map((d, i) => { const x = i * 30 + 6, a = Math.max(d.up ? 3 : 0, (d.up / top) * U), b = low ? Math.max(d.down ? 3 : 0, (d.down / low) * G) : 0, r = (w: number) => Math.min(3, w / 2); return <g key={d.day} className={tip === i ? 'on' : ''} onPointerEnter={() => set(i)} onPointerLeave={() => set(null)}><rect x={i * 30} y="0" width="30" height={H + 18} className="hit" />{a > 0 && <path className="up bar" d={`M${x} ${U - 1}v${-(a - r(a))}q0 ${-r(a)} ${r(a)} ${-r(a)}h${18 - 2 * r(a)}q${r(a)} 0 ${r(a)} ${r(a)}v${a - r(a)}Z`} style={{ transformOrigin: `0 ${U}px`, animationDelay: i * 25 + 'ms' }} />}{b > 0 && <path className="dn bar" d={`M${x} ${U + 1}v${b - r(b)}q0 ${r(b)} ${r(b)} ${r(b)}h${18 - 2 * r(b)}q${r(b)} 0 ${r(b)} ${-r(b)}v${-(b - r(b))}Z`} style={{ transformOrigin: `0 ${U}px`, animationDelay: i * 25 + 'ms' }} />}{(d.day === s.day || i === 0) && <text x={i * 30 + 15} y={H + 15}>{d.day === s.day ? 'Today' : 'Day ' + d.day}</text>}</g>; })}<path className="base" d={`M0 ${U}h300`} /></svg>
      <ul className="figures by">{sums.filter((q) => q.v).map((q) => <li key={q.k} className={q.v < 0 ? 'out' : ''}><span>{q.name}</span><em>{cash(q.v)}</em><i><u style={{ width: (Math.abs(q.v) / big) * 100 + '%' }} /></i></li>)}</ul><h4>Recent</h4><ul className="rows plain">{s.ledger.slice(0, 30).map((e) => <li key={e.n}><span><b>{e.label}</b><small>Day {e.day}</small></span><em className={e.amount > 0 ? '' : 'out'}>{e.amount > 0 ? '+' : ''}{cash(e.amount)}</em></li>)}</ul></> : <p className="dim">The first job goes here.</p>}</>;
}

// ------------------------------------------------------------------ the rest
function Locations({ nav }: { nav: Nav }) {
  const s = useStore(career, (v) => v), l = levelOf(s.rep); return <ul className="places">{(Object.keys(PLACES) as PlaceId[]).sort((a, b) => PLACES[a].level - PLACES[b].level).map((p) => { const q = PLACES[p], ok = q.level <= l, n = available(l).filter((c) => c.place === p).length, here = s.base === p; return <li key={p} className={ok ? '' : 'shut'}><img src={photo(p)} alt="" /><div><b>{q.name}</b><small>{ok ? `${n} ${n === 1 ? 'job' : 'jobs'}` : LEVELS[q.level].name}</small></div><p>{q.text}</p>{ok && (here ? <span className="own">The crew is here</span> : <button onClick={() => nav.game.shoot?.move(p)}>Move the crew here</button>)}</li>; })}</ul>;
}
const PEOPLE: { id: string; name: string; role: string; line: string; does: Item['id'][] }[] = [{ id: 'mara', name: 'Mara', role: 'Director', line: 'Has never said good twice in one day.', does: ['bcam', 'insurance'] }, { id: 'theo', name: 'Theo', role: 'Assistant director', line: 'Helps. Mostly.', does: ['runner'] }, { id: 'dov', name: 'Dov', role: 'Rigger', line: 'If it holds, he tied it.', does: ['radio'] }];
function CrewApp({ nav }: { nav: Nav }) {
  const s = useStore(career, (v) => v), w = useStore(ui, (v) => v.crew); return <><section className="company">{w.status === 'on' ? <><small>{w.reach === 'tabs' ? 'Open this page in another tab and enter' : 'The word for this set'}</small><b>{w.code}</b><p>{w.mates.length ? `With ${w.mates.map((m) => m.name).join(', ')}` : 'Nobody else is here yet.'}</p><button onClick={() => { nav.game.coop.leave(); nav.game.shoot?.phone(false); }}>Work alone</button></> : <p>For company, choose Co-op in the main menu.</p>}</section><ul className="people">{PEOPLE.map((p) => <li key={p.id}><img src={`${URL_}${p.id}.webp`} alt="" /><div><b>{p.name}</b><small>{p.role}</small></div><p>{p.line}</p>{p.does.map((k) => { const i = ITEMS.find((q) => q.id === k)!; return <button key={k} onClick={() => nav.go({ app: 'crew', id: k })}><img src={shot(k)} alt="" /><span><b>{i.name}</b><small className={refusal(k, s) === 'owned' ? 'own' : ''}>{word(i, s)}</small></span></button>; })}</li>)}</ul></>;
}
function Schedule({ nav }: { nav: Nav }) {
  const s = useStore(career, (v) => v), B = [...s.book].sort((a, b) => a.due - b.due); return <><ol className="week">{Array.from({ length: 7 }, (_, i) => s.day + i).map((d) => <li key={d} className={d === s.day ? 'now' : ''}><b>{d}</b><i>{B.filter((b) => b.due === d).map((b) => <u key={b.id} />)}</i></li>)}</ol>
    {B.length ? <ul className="rows">{B.map((b) => { const c = contract(b.id), n = b.due - s.day; return <li key={b.id}><button onClick={() => nav.go({ app: 'productions', id: b.id })}><span className="tile"><Mark c={c} /></span><span><b>{c.title}</b><small className={n <= 0 ? 'hot' : ''}>Due {days(n)}</small></span><em>{cash(Math.round((c.base * DIFFICULTY[b.difficulty].pay * (1 + ONTIME)) / 10) * 10)}</em></button></li>; })}</ul> : <p className="dim">Book a job to keep it for later. On time pays {ONTIME * 100}% more.</p>}
    {!!s.history.length && <><h4>Done</h4><ul className="rows plain">{s.history.slice(0, 8).map((h, i) => <li key={i}><span className="tile"><Mark c={contract(h.id)} /></span><span><b>{contract(h.id).title}</b><small>Score {h.score}</small></span><em>{cash(h.pay)}</em></li>)}</ul></>}</>;
}
function Messages({ nav }: { nav: Nav }) {
  const M = useStore(career, (s) => s.inbox); const [fresh] = useState(() => new Set(M.filter((m) => !m.read).map((m) => m.n))); useEffect(() => { read(); }, []);
  return M.length ? <ul className="rows notes">{M.map((m) => { const b = <><span className="tile"><Mark c={m} /></span><span><small>{m.from}<i>Day {m.day}</i></small><b className={fresh.has(m.n) ? 'fresh' : ''}>{m.title}</b><p>{m.text}</p></span></>; return <li key={m.n}>{m.job ? <button onClick={() => nav.go({ app: 'productions', id: m.job })}>{b}</button> : b}</li>; })}</ul> : <p className="dim">Nobody has written yet. Enjoy it.</p>;
}
function CareerApp() {
  const s = useStore(career, (v) => v), l = levelOf(s.rep), known = COMPANIES.filter((c) => s.standing[c.name]).sort((a, b) => s.standing[b.name] - s.standing[a.name]);
  return <><h3>{LEVELS[l].name}</h3><ol className="ladder">{LEVELS.map((q, i) => <li key={q.name} className={i < l ? 'past' : i === l ? 'here' : ''}><b>{q.name}</b><small>{q.opens}</small>{i > l && <em>{q.rep - s.rep} to go</em>}</li>)}</ol>
    {!!known.length && <><h4>Who asks for you</h4><ul className="rows plain">{known.map((c) => { const st = standingOf(c.name, s); return <li key={c.name}><span className="tile"><Mark c={c} /></span><span><b>{c.name}</b><small>{st.name}{st.pay ? `, ${st.pay * 100}% more pay` : ''}</small></span><em>{st.next && <small>{st.next.jobs - st.n} to {STANDING.find((q) => q === st.next)!.name}</small>}</em></li>; })}</ul></>}
    {!!s.history.length && <><h4>Credits</h4><ul className="rows plain">{s.history.slice(0, 14).map((h, i) => <li key={i}><span><b>{contract(h.id).title}</b><small>{DIFFICULTY[h.difficulty].name}, {h.takes === 1 ? 'one take' : h.takes + ' takes'}</small></span><em>{cash(h.pay)}<small>Score {h.score}</small></em></li>)}</ul></>}<p className="dim">{cash(s.earned)} earned in all</p></>;
}
