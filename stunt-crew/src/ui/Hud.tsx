import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three/webgpu';
import { useStore } from '../core/store';
import type { Game } from '../game/Game';
import { ui } from '../game/state';
import { contract, LEVELS, NAMES, PersonId, PRODUCTS } from '../org/catalog';
import { euro, Kind, levelOf, org } from '../org/org';
import { Layer } from './App';
import { Mochila } from './Bolsa';
import { Minimapa } from './Mapa';
import { cara, cosa, Cuenta, Glyph, I, Typed } from './marks';

const quien = (name: string) => (Object.keys(NAMES) as PersonId[]).find((k) => NAMES[k].name === name) ?? 'mara';
function Speech() { const l = useStore(ui, (s) => (s.phone || s.bolsa || s.dialogo ? null : s.line)); return l && <div className="speech" key={l.id} style={{ ['--hold' as string]: l.hold + 's' }}><img src={cara(quien(l.who))} alt="" /><div><b>{l.who}<small>{l.role}</small></b><p><Typed text={l.text} /></p></div></div>; }
function Tasks() { const t = useStore(ui, (s) => s.tasks), p = useStore(ui, (s) => s.phase), job = useStore(ui, (s) => s.job), hide = useStore(ui, (s) => s.bolsa || !!s.dialogo || s.phone); if (!['prep', 'base'].includes(p) || hide || !t.length) return null; const now = t.findIndex((q) => !q.done && q.id !== 'test'), short = t.length > 5, all = t.map((q, i) => [q, i] as const), list = short ? all.filter(([q]) => !q.done).slice(0, 3) : all; return <div className="tasks"><b>{p === 'prep' ? contract(job as never).title : 'Ahora'}{short && <small>{t.filter((q) => q.done).length} de {t.length}</small>}</b><ol>{list.map(([q, i]) => <li key={q.id + q.text} className={q.done ? 'done' : i === now ? 'now' : ''}><span>{q.text}</span>{q.count && <em>{q.count}</em>}</li>)}</ol></div>; }
function MeterBar() { const m = useStore(ui, (s) => s.meter); if (!m) return null; const good = m.lo === undefined || (m.v >= m.lo && m.v <= (m.hi ?? 1)); return <div className={'meter' + (good && m.lo !== undefined ? ' good' : '')}><span>{m.label}</span><div>{m.lo !== undefined && <u style={{ left: m.lo * 100 + '%', width: ((m.hi ?? 1) - m.lo) * 100 + '%' }} />}<i style={{ width: Math.max(0, Math.min(1, m.v)) * 100 + '%' }} /></div></div>; }
/** Primera persona: un punto por el que mirar, el nombre de la cosa y cómo va el trabajo. Nada más. */
function Reticle() {
  const h = useStore(ui, (s) => s.hand); if (!h) return null; const v = Math.max(0, Math.min(1, h.v)), C = 2 * Math.PI * 17, on = !!h.kind, good = h.band && v >= h.band[0] && v <= h.band[1];
  return <div className={'reticle' + (on ? ' on' : '') + (h.busy ? ' busy' : '') + (good ? ' good' : '')}><svg viewBox="0 0 40 40" aria-hidden><circle className="dot" cx="20" cy="20" r="1.8" />{on && <circle className="ring" cx="20" cy="20" r="17" />}{h.v >= 0 && h.band && <circle className="band" cx="20" cy="20" r="17" strokeDasharray={`${(h.band[1] - h.band[0]) * C} ${C}`} strokeDashoffset={-h.band[0] * C} />}{h.v >= 0 && <circle className="fill" cx="20" cy="20" r="17" strokeDasharray={`${v * C} ${C}`} />}</svg>{h.label && <span key={h.label}>{h.label}</span>}</div>;
}
function Pop() { const p = useStore(ui, (s) => s.pop); return p ? <div className={'pop' + (p.good ? '' : ' bad')} key={p.id}>{p.text}</div> : null; }
function VerdictBar({ game }: { game: Game }) { const v = useStore(ui, (s) => s.verdict), pad = useStore(ui, (s) => s.device) === 'pad'; if (!v) return null; return <div className="verdict"><h3>{v.title}</h3><p>{v.note}</p><div className="answer"><button onClick={() => game.shoot?.print()}><kbd>{pad ? '▲' : 'Y'}</kbd>{v.ok ? 'Cobrar' : 'Cobrar lo que den'}</button></div></div>; }

/** Con la pistola en la mano: dónde va a dar y qué queda. */
function Arma() { const a = useStore(ui, (s) => (s.phone || s.bolsa || s.dialogo ? null : s.arma)); if (!a) return null; return <><div className={'mira' + (a.apunta ? ' on' : '')} style={{ ['--a' as string]: `${6 + a.abre * 30}px` }}><i /><i /><i /><i /></div><div className="balas"><b className={a.balas < 5 ? 'pocas' : ''}>{a.recarga > 0 ? '…' : a.balas}</b><span>{a.cargadores} {a.cargadores === 1 ? 'cargador' : 'cargadores'}</span></div></>; }
function Volante() { const c = useStore(ui, (s) => (s.phone ? null : s.coche)); return c ? <div className="balas"><b>{Math.round(c.v)}</b><span>km/h</span><i className="barra"><u style={{ width: c.chapa * 100 + '%' }} /></i></div> : null; }
/** Alguien delante, y lo que se le puede contestar. */
export function Charla({ game }: { game: Game }) {
  const d = useStore(ui, (s) => s.dialogo), last = useRef(d); if (d) last.current = d; const q = last.current; useEffect(() => { if (!d) return; const k = (e: KeyboardEvent) => { const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code); if (n && !e.repeat) { e.preventDefault(); game.shoot?.elige(+n[1] - 1); } else if (e.code === 'KeyE' && !e.repeat) game.shoot?.cierra(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [d, game]);
  const cara_ = q && (Object.keys(NAMES) as PersonId[]).find((k) => NAMES[k].name === q.who); return <Layer on={!!d} className="charla">{q && <div className="panel" key={q.id}><div className="quien">{cara_ && <img src={cara(cara_)} alt="" />}<div><b>{q.who}</b><small>{q.role}</small><p>{q.text}</p></div></div><ul className="opciones">{q.ops.map((o, i) => <li key={o.text + i}><button data-first={i === 0 || undefined} className={o.main ? 'main' : ''} aria-disabled={o.off} onClick={() => game.shoot?.elige(i)}><kbd>{i + 1}</kbd>{o.img && <img src={cosa(o.img)} alt="" />}<span><b>{o.text}</b>{o.note && <small>{o.note}</small>}</span>{o.precio && <em>{o.precio}</em>}</button></li>)}</ul></div>}</Layer>;
}
export function BolsaLayer({ game }: { game: Game }) { const on = useStore(ui, (s) => s.bolsa); return <Layer on={on} className="capa-bolsa"><div className="panel"><h2>Bolsa</h2>{on && <Mochila game={game} />}</div></Layer>; }

/** La única marca del mundo. Se mueve en cada fotograma, así que no molesta a React. */
function Pointer({ game }: { game: Game }) {
  const ref = useRef<HTMLDivElement>(null); useEffect(() => { const v = new THREE.Vector3(); let id = 0; const f = () => { id = requestAnimationFrame(f); const e = ref.current; if (!e) return; const t = game.shoot?.ready && !ui.get().phone && !ui.get().dialogo ? game.shoot.target() : null; if (!t) { e.style.opacity = '0'; return; } const c = game.view.camera, d = Math.hypot(t.x - game.player.s.x, t.z - game.player.s.z); v.copy(t).project(c); const back = v.z > 1; let x = back ? -v.x : v.x, y = back ? -1 : v.y; const edge = back || Math.abs(x) > 0.9 || Math.abs(y) > 0.8; x = Math.max(-0.9, Math.min(0.9, x)); y = Math.max(x < -0.55 ? -0.3 : -0.62, Math.min(x > 0.5 ? 0.6 : 0.8, y)); e.style.opacity = d < 1.5 && !edge ? '0' : '1'; e.style.transform = `translate(${(x * 0.5 + 0.5) * innerWidth}px, ${(0.5 - y * 0.5) * innerHeight}px)`; e.dataset.d = d > 3 ? Math.round(d) + ' m' : ''; }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }, [game]);
  return <div className="pointer" ref={ref}><svg viewBox="0 0 20 14" aria-hidden><path d="M0 0h20L10 14Z" /></svg></div>;
}
/** Los nombres del resto del equipo, sobre sus cabezas. */
function Tags({ game }: { game: Game }) {
  const m = useStore(ui, (s) => s.crew.mates), hide = useStore(ui, (s) => s.phone || s.phase === 'slip' || s.phase === 'night'), ref = useRef<HTMLDivElement>(null); useEffect(() => { const v = new THREE.Vector3(); let id = 0; const f = () => { id = requestAnimationFrame(f); for (const e of ref.current?.children ?? []) { const o = e as HTMLElement, q = game.coop.friends.get(o.dataset.id!)?.mate; if (!q?.visible) { o.style.opacity = '0'; continue; } v.set(q.s.x, q.s.y + 1.98, q.s.z).project(game.view.camera); o.style.opacity = v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1 ? '0' : '1'; o.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px, ${(0.5 - v.y * 0.5) * innerHeight}px) translate(-50%, -100%)`; } }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }, [game]);
  return hide ? null : <div ref={ref}>{m.map((q) => <b className="tag" key={q.id} data-id={q.id}>{q.name}</b>)}</div>;
}
/** Dinero, rango y cuánto miran los vecinos. */
function Purse() { const m = useStore(org, (s) => s.money), r = useStore(org, (s) => s.rep), h = useStore(org, (s) => s.heat), p = useStore(ui, (s) => s.phase), open = useStore(ui, (s) => s.phone || s.bolsa); const l = levelOf(r), n = LEVELS[l + 1]; if ((p !== 'base' && p !== 'mundo') || open) return null; return <div className="purse"><b>{euro(m)}</b><span>{LEVELS[l].name}</span><div><i style={{ width: n ? ((r - LEVELS[l].rep) / (n.rep - LEVELS[l].rep)) * 100 + '%' : '100%' }} /></div>{h > 22 && <em className={h > 55 ? 'hot' : ''}><Glyph>{I.ojo}</Glyph>{h > 75 ? 'Todo el barrio mira' : h > 55 ? 'Ledesma sospecha' : 'Se oyen comentarios'}</em>}</div>; }
/** Un mensaje que entra. Se lee de un vistazo; se contesta en el móvil. */
function Aviso() {
  const orders = useStore(org, (s) => s.orders), notes = useStore(org, (s) => s.notes), phone = useStore(ui, (s) => s.phone), phase = useStore(ui, (s) => s.phase), pad = useStore(ui, (s) => s.device) === 'pad'; const [v, set] = useState<{ id: number; who: PersonId; text: string; ask: boolean } | null>(null), seen = useRef(new Set<number>()), first = useRef(true);
  useEffect(() => { const L = [...orders.filter((o) => o.state === 'oferta').map((o) => ({ id: o.id, who: o.who, ask: true, text: `${o.n} de ${PRODUCTS[o.p].name} a ${o.price} €` })), ...notes.filter((n) => !n.read).map((n) => ({ id: n.n, who: n.who, ask: false, text: n.text }))]; const fresh = L.filter((q) => !seen.current.has(q.id)); for (const q of L) seen.current.add(q.id); const q = fresh[0]; if (first.current) { first.current = false; if (!q?.ask) return; } if (q) set(q); }, [orders, notes]);
  useEffect(() => { if (!v) return; const t = setTimeout(() => set(null), v.ask ? 9000 : 5200); return () => clearTimeout(t); }, [v]); if (!v || phone || (phase !== 'base' && phase !== 'mundo')) return null;
  return <div className="aviso" key={v.id}><img src={cara(v.who)} alt="" /><div><b>{NAMES[v.who].nick}</b><p>{v.text}</p></div>{v.ask && <span><kbd>{pad ? 'View' : 'Tab'}</kbd>Responder</span>}</div>;
}

export function GameHud({ game }: { game: Game }) {
  const phase = useStore(ui, (s) => s.phase), clock = useStore(ui, (s) => s.clock), b = useStore(ui, (s) => s.banner), t = useStore(ui, (s) => s.toast), card = useStore(ui, (s) => !!s.card), al = useStore(ui, (s) => s.alert), phone = useStore(ui, (s) => s.phone); if (!phase || card || phase === 'night') return null;
  return <><Purse /><Tasks /><Minimapa game={game} />{clock && !phone && <div className={'clock' + (phase === 'base' || phase === 'mundo' ? ' soft' : '')}>{clock}</div>}{al && !phone && <div className="alarm" key={al}><Glyph>{I.ojo}</Glyph>{al}</div>}{b && (phase === 'faena' || phase === 'cierre' || phase === 'base' || phase === 'mundo') && <div className={'banner' + (b.hot ? ' hot' : '')} key={'b' + b.id}><span>{b.text}</span></div>}<Arma /><Volante /><MeterBar /><Reticle /><Pop /><VerdictBar game={game} />{phase !== 'slip' && phase !== 'travel' && <Speech />}<Aviso /><Pointer game={game} /><Tags game={game} />{t && <div className="toast" key={'t' + t.id}><small>{t.top}</small><b>{t.title}</b><span>{t.text}</span></div>}</>;
}

export function SlipLayer({ game }: { game: Game }) {
  const s = useStore(ui, (v) => v.slip), last = useRef(s); if (s) last.current = s; const q = last.current;
  return <Layer on={!!s} className="slip shade">{q && <div className="column" key={s ? 'on' : 'off'}><small className="over">{q.title}</small><h2 className="total"><Cuenta to={q.total} wait={500} long={1100} /></h2><ul className="lines">{q.lines.map((l, i) => <li key={l.label} className={l.kind} style={{ animationDelay: 0.35 + i * 0.12 + 's' }}><span>{l.label}</span><em>{l.amount > 0 && l.kind !== 'base' ? '+' : ''}{euro(l.amount)}</em></li>)}</ul><p className="grade">Nota {q.score}{q.record && <b>Tu mejor marca</b>}<span>+{q.rep} reputación</span></p><button className="btn" data-first onClick={() => game.shoot?.done()}>SALIR A LA CALLE</button></div>}</Layer>;
}
export const CLASES: { k: Kind; name: string }[] = [{ k: 'ventas', name: 'Pedidos' }, { k: 'encargos', name: 'Trabajos' }, { k: 'material', name: 'Material y envases' }, { k: 'sueldos', name: 'Sueldos' }, { k: 'locales', name: 'Locales' }, { k: 'maquinas', name: 'Máquinas' }, { k: 'equipo', name: 'Equipo' }, { k: 'otros', name: 'Multas y sustos' }];
/** Cómo ha ido la noche. */
export function NightLayer({ game }: { game: Game }) {
  const s = useStore(ui, (v) => v.night), last = useRef(s); if (s) last.current = s; const q = last.current; if (!q) return <Layer on={false}>{null}</Layer>; const net = q.in - q.out, by = CLASES.map((c) => ({ ...c, v: q.books.filter((e) => e.kind === c.k).reduce((a, e) => a + e.amount, 0) })).filter((c) => c.v), top = Math.max(1, ...by.map((c) => Math.abs(c.v)));
  const frase = q.lost ? 'Alguien se ha quedado sin su pedido. Se nota en el aire.' : net > 400 ? 'Mara ha sonreído. Hay testigos.' : net > 0 ? 'Dov ha invitado a churros. Con tu dinero.' : q.made ? 'Se ha gastado con ilusión.' : 'Un día muy discreto. Quizá demasiado.';
  return <Layer on={!!s} className="slip shade noche"><div className="column" key={s ? 'on' : 'off'}><small className="over">Día {q.day}</small><h2 className={'total' + (net < 0 ? ' neg' : '')}>{net > 0 ? '+' : ''}<Cuenta to={net} wait={500} long={1100} /></h2><p className="frase">{frase}</p>
    <dl className="cifras">{([['caja', q.orders, q.orders === 1 ? 'entrega' : 'entregas'], ['produccion', q.made, 'productos'], ['llave', q.oops, q.oops === 1 ? 'accidente' : 'accidentes']] as const).map(([i, n, t]) => <div key={i}><Glyph>{I[i]}</Glyph><dt>{n}</dt><dd>{t}</dd></div>)}</dl>
    {!!by.length && <ul className="reparto">{by.map((c, i) => <li key={c.k} className={c.v < 0 ? 'out' : ''} style={{ animationDelay: 0.5 + i * 0.09 + 's' }}><span>{c.name}</span><i><u style={{ width: (Math.abs(c.v) / top) * 100 + '%' }} /></i><em>{c.v > 0 ? '+' : ''}{euro(c.v)}</em></li>)}</ul>}
    <p className="grade">En caja<span>{euro(q.balance)}</span></p><button className="btn" data-first onClick={() => game.shoot?.siguiente()}>DORMIR</button></div></Layer>;
}
export function TravelCard() { const c = useStore(ui, (s) => s.card); const last = useRef(c); if (c) last.current = c; const q = last.current; return <Layer on={!!c} className="travel">{q && <div className="column"><p>{q.top}</p><h2>{q.title}</h2><p className="dim">{q.note}</p></div>}</Layer>; }
