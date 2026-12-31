import { useEffect, useRef, useState } from 'react';
import { career, levelOf, refusal, buy, wear, available } from '../career/career';
import { Contract, contract, CONTRACTS, Difficulty, DIFFICULTY, Item, ITEMS, LEVELS, PLACES } from '../career/catalog';
import { useStore } from '../core/store';
import type { Game } from '../game/Game';
import { ui } from '../game/state';
import * as THREE from 'three/webgpu';
import { Layer } from './App';

export const cash = (n: number) => (n < 0 ? '−' : '') + '$' + Math.abs(n).toLocaleString('en-US');
/** One flat mark per company, drawn on the same 24 unit grid. */
const MARKS: Record<Contract['mark'], string> = {
  column: 'M4 21h16M6 18h12M8 18V7M16 18V7M12 18V7M5 7h14M7 4h10l2 3H5Z', bird: 'M2 13c4 0 5-6 10-6 2 0 3 1 4 2l5-1-3 4c0 5-4 7-8 7-3 0-5-2-8-6ZM15 11h.010',
  ramp: 'M2 20h20V8L2 20ZM13 6.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
  cog: 'M12 8.200a3.800 3.800 0 1 0 0 7.600 3.800 3.800 0 0 0 0-7.600M12 2v3.500M12 18.500V22M2 12h3.500M18.500 12H22M4.900 4.900l2.500 2.500M16.600 16.600l2.500 2.500M4.900 19.100l2.500-2.500M16.600 7.400l2.500-2.500',
  freight: 'M2 6h12v11H2ZM14 10h4l4 4v3h-8M6 17a2 2 0 1 0 4 0M15.500 17a2 2 0 1 0 4 0',
  leaf: 'M12 22V11M12 14C4 14 3 7 3 3c6 0 9 3 9 11Zm0-3c0-5 3-8 9-8 0 6-3 9-9 9', box: 'M3 7l9-4 9 4v10l-9 4-9-4ZM3 7l9 4 9-4M12 11v10', arch: 'M3 21V11a9 9 0 0 1 18 0v10M8 21V12a4 4 0 0 1 8 0v9', wave: 'M2 9c4-5 6-5 10 0s6 5 10 0M2 16c4-5 6-5 10 0s6 5 10 0', mask: 'M3 5c6 2 12 2 18 0 0 9-3 14-9 16C6 19 3 14 3 5ZM7 10h3M14 10h3M9 16c2-1.500 4-1.500 6 0', chevron: 'M3 4l8 8-8 8M12 4l8 8-8 8', ring: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
};
const Mark = ({ c }: { c: Contract }) => <svg className="mk" viewBox="0 0 24 24" aria-hidden><path d={MARKS[c.mark]} /></svg>;

/** Text that arrives the way it is spoken. */
function Typed({ text, cps = 44 }: { text: string; cps?: number }) {
  const [n, set] = useState(0); useEffect(() => { set(0); const t = performance.now(); let id = 0; const f = () => { const k = Math.floor(((performance.now() - t) / 1000) * cps); set(k); if (k < text.length) id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }, [text, cps]);
  return <span aria-label={text}><span aria-hidden>{text.slice(0, n)}</span><span aria-hidden className="unsaid">{text.slice(n)}</span></span>;
}
function Speech() { const l = useStore(ui, (s) => s.line); return l && <div className="speech" key={l.id} style={{ ['--hold' as string]: l.hold + 's' }}><img src={`${import.meta.env.BASE_URL}assets/ui/${l.who.toLowerCase()}.webp`} alt="" /><div><b>{l.who}<small>{l.role}</small></b><p><Typed text={l.text} /></p></div></div>; }
function Offer({ game }: { game: Game }) {
  const o = useStore(ui, (s) => s.offer), phone = useStore(ui, (s) => s.phone), pad = useStore(ui, (s) => s.device) === 'pad'; if (!o || phone) return null; const c = contract(o.id), d = DIFFICULTY[o.difficulty];
  return <div className="offer" key={o.id}><div className="from"><Mark c={c} /><span>{c.company}</span></div><h3>{c.title}</h3><p><Typed text={c.pitch} cps={52} /></p><div className="terms"><span>{cash(c.base * d.pay)}</span><span>{PLACES[c.place].name}</span>{o.difficulty > 0 && <span className="hot">{d.name}</span>}</div><div className="answer"><button onClick={() => game.shoot?.accept()}><kbd>{pad ? '▲' : 'Y'}</kbd>Accept</button><button onClick={() => game.shoot?.decline()}><kbd>{pad ? '▼' : 'N'}</kbd>Decline</button></div></div>;
}
function Tasks() { const t = useStore(ui, (s) => s.tasks), p = useStore(ui, (s) => s.phase), job = useStore(ui, (s) => s.job), looking = useStore(ui, (s) => !!s.finder); if (p !== 'prep' || !job || looking) return null; const now = t.findIndex((q) => !q.done && q.id !== 'test'), short = t.length > 5, all = t.map((q, i) => [q, i] as const), list = short ? all.filter(([q]) => !q.done).slice(0, 3) : all; return <div className="tasks"><b>{contract(job).title}{short && <small>{t.filter((q) => q.done).length} of {t.length}</small>}</b><ol>{list.map(([q, i]) => <li key={q.id} className={q.done ? 'done' : i === now ? 'now' : ''}><span>{q.text}</span>{q.count && <em>{q.count}</em>}</li>)}</ol></div>; }
function Goals() { const p = useStore(ui, (s) => s.phase), job = useStore(ui, (s) => s.job), take = useStore(ui, (s) => s.take); if (!job || !['places', 'slate'].includes(p)) return null; const c = contract(job); return <div className="tasks"><b>Take {take}</b><ol>{c.goals.map((g) => <li key={g.id}><span>{g.text}</span><em>{cash(g.pay * DIFFICULTY[ui.get().difficulty].pay)}</em></li>)}</ol></div>; }
function MeterBar() { const m = useStore(ui, (s) => s.meter); if (!m) return null; const good = m.lo === undefined || (m.v >= m.lo && m.v <= (m.hi ?? 1)); return <div className={'meter' + (good && m.lo !== undefined ? ' good' : '')}><span>{m.label}</span><div>{m.lo !== undefined && <u style={{ left: m.lo * 100 + '%', width: ((m.hi ?? 1) - m.lo) * 100 + '%' }} />}<i style={{ width: Math.max(0, Math.min(1, m.v)) * 100 + '%' }} /></div></div>; }
/** First person: a point to look through, the name of the thing, and how the work is going. Nothing else. */
function Reticle() {
  const h = useStore(ui, (s) => s.hand); if (!h) return null; const v = Math.max(0, Math.min(1, h.v)), C = 2 * Math.PI * 17, on = !!h.kind, good = h.band && v >= h.band[0] && v <= h.band[1];
  return <div className={'reticle' + (on ? ' on' : '') + (h.busy ? ' busy' : '') + (good ? ' good' : '')}><svg viewBox="0 0 40 40" aria-hidden><circle className="dot" cx="20" cy="20" r="1.8" />{on && <circle className="ring" cx="20" cy="20" r="17" />}{h.v >= 0 && h.band && <circle className="band" cx="20" cy="20" r="17" strokeDasharray={`${(h.band[1] - h.band[0]) * C} ${C}`} strokeDashoffset={-h.band[0] * C} />}{h.v >= 0 && <circle className="fill" cx="20" cy="20" r="17" strokeDasharray={`${v * C} ${C}`} />}</svg>{h.label && <span key={h.label}>{h.label}</span>}</div>;
}
function Pop() { const p = useStore(ui, (s) => s.pop), h = useStore(ui, (s) => !!s.hand); return p && h ? <div className={'pop' + (p.good ? '' : ' bad')} key={p.id}>{p.text}</div> : null; }
function Finder() { const f = useStore(ui, (s) => s.finder); if (!f) return null; return <div className="finder"><i /><i /><i /><i /><p className={f.score > 0.8 ? 'good' : ''}>{f.hint}<em>{Math.round(f.score * 100)}%</em></p></div>; }
function VerdictBar({ game }: { game: Game }) { const v = useStore(ui, (s) => s.verdict), pad = useStore(ui, (s) => s.device) === 'pad'; if (!v) return null; return <div className="verdict"><h3>{v.title}</h3><p>{v.note}</p><div className="answer"><button onClick={() => game.shoot?.print()}><kbd>{pad ? '▲' : 'Y'}</kbd>{v.final ? 'Sign it off' : v.ok ? 'Print it' : 'Print it anyway, for less'}</button>{!v.final && <button onClick={() => game.shoot?.retake()}><kbd>{pad ? '▼' : 'N'}</kbd>Go again</button>}</div></div>; }

/** The one marker in the world. It moves every frame, so it stays out of React's way. */
function Pointer({ game }: { game: Game }) {
  const ref = useRef<HTMLDivElement>(null); useEffect(() => { const v = new THREE.Vector3(); let id = 0; const f = () => { id = requestAnimationFrame(f); const e = ref.current; if (!e) return; const t = game.shoot?.ready ? game.shoot.target() : null; if (!t) { e.style.opacity = '0'; return; } const c = game.view.camera, d = Math.hypot(t.x - game.player.s.x, t.z - game.player.s.z); v.copy(t).project(c); const back = v.z > 1; let x = back ? -v.x : v.x, y = back ? -1 : v.y; const edge = back || Math.abs(x) > 0.9 || Math.abs(y) > 0.8; x = Math.max(-0.9, Math.min(0.9, x)); y = Math.max(-0.62, Math.min(0.8, y)); e.style.opacity = d < 1.3 && !edge ? '0' : '1'; e.style.transform = `translate(${(x * 0.5 + 0.5) * innerWidth}px, ${(0.5 - y * 0.5) * innerHeight}px)`; e.dataset.d = d > 3 ? Math.round(d) + ' m' : ''; }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }, [game]);
  return <div className="pointer" ref={ref}><svg viewBox="0 0 20 14" aria-hidden><path d="M0 0h20L10 14Z" /></svg></div>;
}
function Purse() { const m = useStore(career, (s) => s.money), r = useStore(career, (s) => s.rep), p = useStore(ui, (s) => s.phase), open = useStore(ui, (s) => s.phone); const l = levelOf(r), n = LEVELS[l + 1]; if (p !== 'office' || open) return null; return <div className="purse"><b>{cash(m)}</b><span>{LEVELS[l].name}</span><div><i style={{ width: n ? ((r - LEVELS[l].rep) / (n.rep - LEVELS[l].rep)) * 100 + '%' : '100%' }} /></div></div>; }

export function CareerHud({ game }: { game: Game }) {
  const phase = useStore(ui, (s) => s.phase), clock = useStore(ui, (s) => s.clock), b = useStore(ui, (s) => s.banner), t = useStore(ui, (s) => s.toast), card = useStore(ui, (s) => !!s.card); if (!phase || card) return null;
  return <><div className={'bars' + (phase === 'rushes' ? ' on' : '')} /><Purse /><Tasks /><Goals />{clock && <div className="clock">{clock}</div>}{b && (phase === 'take' || phase === 'cut') && <div className={'banner' + (b.hot ? ' hot' : '')} key={b.id}><span>{b.text}</span></div>}<Finder /><MeterBar /><Reticle /><Pop /><VerdictBar game={game} />{phase !== 'slip' && phase !== 'travel' && <Speech />}<Offer game={game} /><Pointer game={game} />{t && <div className="toast" key={t.id}><small>Promoted</small><b>{t.title}</b><span>{t.text}</span></div>}</>;
}

function CountUp({ to }: { to: number }) { const [v, set] = useState(0); useEffect(() => { let id = 0; const t = performance.now() + 500; const f = () => { const k = Math.max(0, Math.min(1, (performance.now() - t) / 1100)); set(Math.round((to * (1 - (1 - k) ** 3)) / 10) * 10); if (k < 1) id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }, [to]); return <>{cash(v)}</>; }
export function SlipLayer({ game }: { game: Game }) {
  const s = useStore(ui, (v) => v.slip), last = useRef(s); if (s) last.current = s; const q = last.current;
  return <Layer on={!!s} className="slip shade">{q && <div className="column" key={s ? 'on' : 'off'}><small className="over">{q.title}{q.takes > 1 ? `, ${q.takes} takes` : ', first take'}</small><h2 className="total"><CountUp to={q.total} /></h2><ul className="lines">{q.lines.map((l, i) => <li key={l.label} className={l.kind} style={{ animationDelay: 0.35 + i * 0.12 + 's' }}><span>{l.label}</span><em>{l.amount > 0 && l.kind !== 'base' ? '+' : ''}{cash(l.amount)}</em></li>)}</ul><p className="grade">Score {q.score}{q.record && <b>Personal best</b>}<span>+{q.rep} reputation</span></p><button className="btn" data-first onClick={() => game.shoot?.done()}>BACK TO WORK</button></div>}</Layer>;
}
export function TravelCard() { const c = useStore(ui, (s) => s.card); const last = useRef(c); if (c) last.current = c; const q = last.current; return <Layer on={!!c} className="travel">{q && <div className="column"><p>{q.top}</p><h2>{q.title}</h2><p className="dim">{q.note}</p></div>}</Layer>; }

const TABS = ['Contracts', 'Kit', 'Career'] as const;
export function Phone({ game }: { game: Game }) {
  const on = useStore(ui, (s) => s.phone), s = useStore(career, (v) => v), [tab, setTab] = useState<(typeof TABS)[number]>('Contracts'); const l = levelOf(s.rep);
  return <Layer on={on}><div className="sheet phone"><div className="head"><b>{cash(s.money)}</b><span>{LEVELS[l].name}</span></div><div className="seg tabs" role="tablist">{TABS.map((t, i) => <button key={t} role="tab" data-first={i === 0 || undefined} aria-selected={tab === t} aria-pressed={tab === t} onClick={() => { game.audio.ui('hover'); setTab(t); }}>{t}</button>)}</div>
    <div className="scroll">{tab === 'Contracts' ? <Jobs game={game} lvl={l} /> : tab === 'Kit' ? <Shop game={game} /> : <Record />}</div><div className="text-btns"><button onClick={() => game.shoot?.phone(false)}>Close</button></div></div></Layer>;
}
function Jobs({ game, lvl }: { game: Game; lvl: number }) {
  const best = useStore(career, (s) => s.best), open = available(lvl), [d, setD] = useState<Difficulty>(0), locked = CONTRACTS.filter((c) => !open.includes(c)); const D = DIFFICULTY.filter((q) => q.level <= lvl);
  return <>{D.length > 1 && <div className="seg pick" role="group" aria-label="Difficulty">{D.map((q, i) => <button key={q.name} aria-pressed={d === i} onClick={() => setD(i as Difficulty)}>{q.name}<small>{q.pay > 1 ? ` ${q.pay}x pay` : ''}</small></button>)}</div>}
    <ul className="list">{open.map((c) => <li key={c.id}><button onClick={() => game.shoot?.accept(c.id, d)}><Mark c={c} /><span><b>{c.title}</b><small>{c.brief}</small></span><em>{cash(c.base * DIFFICULTY[d].pay)}<small>{best[c.id] ? `Best ${best[c.id]!.score}` : 'New'}</small></em></button></li>)}{locked.map((c) => <li key={c.id} className="shut"><Mark c={c} /><span><b>{c.title}</b><small>{LEVELS[c.level].name}</small></span></li>)}</ul></>;
}
function Shop({ game }: { game: Game }) {
  const s = useStore(career, (v) => v); const act = (i: Item) => { const r = refusal(i.id); if (r === 'owned') { if (i.group === 'Wardrobe') wear(s.look === i.id ? '' : i.id); } else if (r) { game.audio.sting('bad'); return; } else buy(i.id); game.audio.sting('coin'); game.shoot?.equip(); };
  return <>{(['Performer', 'Workshop', 'Crew', 'Vehicle', 'Wardrobe'] as const).map((g) => <section key={g}><h4>{g}</h4><ul className="list">{ITEMS.filter((i) => i.group === g).map((i) => { const r = refusal(i.id, s), worn = s.look === i.id; return <li key={i.id} className={r === 'level' ? 'shut' : ''}><button aria-disabled={r === 'level' || r === 'money' || (r === 'owned' && g !== 'Wardrobe')} onClick={() => act(i)}><span><b>{i.name}</b><small>{i.effect}</small></span><em>{r === 'owned' ? (g === 'Wardrobe' ? (worn ? 'Wearing' : 'Wear') : 'Owned') : cash(i.price)}<small>{r === 'level' ? LEVELS[i.level].name : r === 'money' ? `${cash(i.price - s.money)} short` : ''}</small></em></button></li>; })}</ul></section>)}</>;
}
function Record() {
  const s = useStore(career, (v) => v), l = levelOf(s.rep);
  return <><ol className="ladder">{LEVELS.map((q, i) => <li key={q.name} className={i < l ? 'past' : i === l ? 'here' : ''}><b>{q.name}</b><small>{q.opens}</small><em>{i <= l ? '' : `${q.rep - s.rep} to go`}</em></li>)}</ol><h4>Credits</h4>{s.history.length ? <ul className="list plain">{s.history.slice(0, 14).map((h, i) => <li key={i}><span><b>{contract(h.id).title}</b><small>{DIFFICULTY[h.difficulty].name}, {h.takes === 1 ? 'one take' : h.takes + ' takes'}</small></span><em>{cash(h.pay)}<small>Score {h.score}</small></em></li>)}</ul> : <p className="dim">Nothing yet. Take the first job.</p>}<p className="dim">{cash(s.earned)} earned in all</p></>;
}
