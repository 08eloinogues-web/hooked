import { Purse } from './Escena';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three/webgpu';
import { aligera } from '../core/settings';
import { useStore } from '../core/store';
import type { Game } from '../game/Game';
import { ui, type RegistroV, type Trato } from '../game/state';
import { settings } from '../core/settings';
import { CONTACTS, NAMES, PersonId, PRODUCTS } from '../org/catalog';
import { euro, Kind, org } from '../org/org';
import { objetivo } from '../org/objetivo';
import { Layer } from './App';
import { CentroHud } from './Centro';
import { Minimapa } from './Mapa';
import { cara, cosa, Cuenta, Glyph, I, Typed } from './marks';

const quien = (name: string) => (Object.keys(NAMES) as PersonId[]).find((k) => NAMES[k].name === name) ?? 'rafa';
function Speech() { const l = useStore(ui, (s) => (s.phone || s.bolsa || s.dialogo || s.tienda || s.probador ? null : s.line)); return l && <div className="speech" key={l.id} style={{ ['--hold' as string]: l.hold + 's' }}><img src={cara(quien(l.who))} alt="" /><div><b>{l.who}<small>{l.role}</small></b><p><Typed text={l.text} /></p></div></div>; }
/** El objetivo de ahora: qué es y para quién, qué hace falta, por dónde vas, qué se gana y para cuándo. A los pocos segundos se queda en lo justo, y vuelve entero cuando cambia algo. */
function Tasks() {
  const t = useStore(ui, (s) => s.tasks), p = useStore(ui, (s) => s.phase), hide = useStore(ui, (s) => s.bolsa || !!s.dialogo || s.phone || !!s.coche || !!s.arma?.apunta), quiere = useStore(settings, (s) => s.indica), s = useStore(org, (v) => v), o = quiere ? objetivo(s) : null;
  const pasos = o?.pasos ?? [], ya = pasos.findIndex((q) => !q.hecho), base = p === 'base', aqui = base ? t.filter((q) => !/^(o\d|tel$)/.test(q.id)).slice(0, 2) : [], firma = o ? o.id + ya + (pasos[ya]?.n ?? '') + p : '', [visto, setVisto] = useState(''), lleno = visto !== firma; useEffect(() => { if (hide || !firma) return; const k = setTimeout(() => setVisto(firma), 9000); return () => clearTimeout(k); }, [firma, hide]);
  if ((!base && p !== 'mundo') || hide || !quiere || (!o && !aqui.length)) return null; const largo = lleno || s.day === 1;
  return <div className={'tasks' + (largo ? '' : ' corto')}>{o && <><header>{o.quien && <img src={cara(o.quien)} alt="" />}<div><b>{o.titulo}</b><p><span>{o.premio}</span>{o.plazo && <em className={o.urge ? 'urge' : ''}>{o.plazo}</em>}</p></div></header>
    {pasos.length > 1 && <i className="tramos" aria-hidden>{pasos.map((q, i) => <u key={i} className={q.hecho ? 'si' : i === ya ? 'va' : ''} />)}</i>}<ol>{pasos.map((q, i) => (i === ya || (largo && i < ya + 2) ? <li key={q.t} className={q.hecho ? 'done' : i === ya ? 'now' : ''}><span>{q.t}</span>{q.n && !q.hecho && <em>{q.n}</em>}</li> : null))}</ol>
    {largo && !!o.falta.length && <ul className="falta">{o.falta.map((f) => <li key={f.k} className={f.tengo >= f.pide ? 'si' : ''}><img src={cosa(f.k)} alt="" /><span>{f.name}<small>{f.pide === 1 && f.tengo ? `${f.tengo} en casa` : `${f.tengo} de ${f.pide}`}</small></span></li>)}</ul>}</>}
    {!!aqui.length && largo && <ol className="aqui">{aqui.map((q) => <li key={q.id + q.text} className={o ? '' : 'now'}><span>{q.text}</span>{q.count && <em>{q.count}</em>}</li>)}</ol>}</div>;
}
function MeterBar() { const m = useStore(ui, (s) => s.meter); if (!m) return null; const good = m.lo === undefined || (m.v >= m.lo && m.v <= (m.hi ?? 1)); return <div className={'meter' + (good && m.lo !== undefined ? ' good' : '')}><span>{m.label}</span><div>{m.lo !== undefined && <u style={{ left: m.lo * 100 + '%', width: ((m.hi ?? 1) - m.lo) * 100 + '%' }} />}<i style={{ width: Math.max(0, Math.min(1, m.v)) * 100 + '%' }} /></div></div>; }
/** Primera persona: un punto por el que mirar, el nombre de la cosa y cómo va el trabajo. Nada más. */
function Reticle() {
  const h = useStore(ui, (s) => s.hand); if (!h) return null; const v = Math.max(0, Math.min(1, h.v)), C = 2 * Math.PI * 17, on = !!h.kind, good = h.band && v >= h.band[0] && v <= h.band[1];
  return <div className={'reticle' + (on ? ' on' : '') + (h.busy ? ' busy' : '') + (h.mudo ? ' mudo' : '') + (good ? ' good' : '')}><svg viewBox="0 0 40 40" aria-hidden><circle className="dot" cx="20" cy="20" r="1.8" />{on && <circle className="ring" cx="20" cy="20" r="17" />}{h.v >= 0 && h.band && <circle className="band" cx="20" cy="20" r="17" strokeDasharray={`${(h.band[1] - h.band[0]) * C} ${C}`} strokeDashoffset={-h.band[0] * C} />}{h.v >= 0 && <circle className="fill" cx="20" cy="20" r="17" strokeDasharray={`${v * C} ${C}`} />}</svg>{h.label && <span key={h.label}>{h.label}</span>}</div>;
}
function Pop() { const p = useStore(ui, (s) => s.pop); return p ? <div className={'pop' + (p.good ? '' : ' bad')} key={p.id}>{p.text}</div> : null; }

/** Con la pistola en la mano: dónde va a dar y qué queda. */
/** El cargador, tal y como se vería por dentro: se vacía desde arriba. */
function Cargador({ n }: { n: number }) { const N = useStore(org, (s) => (s.util.cargador_xl ? 24 : 17)), p = 56.1 / N; return <svg viewBox="0 0 30 74" className="cargador"><path d="M7 3h16l3 62H4z" className="caja" /><path d="M2 65h26v6H2z" className="base" />{Array.from({ length: N }, (_, i) => { const y = 61 - i * p, x = i % 2 ? 1.2 : -1.2; return <rect key={i} x={8 + x} y={y - 1.2} width="14" height={p * 0.7} rx="1.1" className={i < n ? 'hay' : ''} />; })}</svg>; }
function Arma() { const a = useStore(ui, (s) => (s.phone || s.bolsa || s.dialogo || s.tienda || s.probador ? null : s.arma)); if (!a) return null; return <><div className={'balas' + (a.apunta || a.recarga > 0 ? ' ve' : '')} aria-label={`${a.balas} balas, ${a.cargadores} cargadores`}><Cargador n={a.recarga > 0.38 ? 0 : a.balas} /><span className="reserva">{Array.from({ length: Math.min(4, a.cargadores) }, (_, i) => <i key={i} />)}</span></div></>; }
function Volante() { const c = useStore(ui, (s) => (s.phone ? null : s.coche)); return c ? <div className="balas"><b>{Math.round(c.v)}</b><span>km/h</span><i className="barra"><u style={{ width: c.chapa * 100 + '%' }} /></i></div> : null; }
/** Alguien delante, y lo que se le puede contestar. */
/** Decir algo con palabras propias. Mientras se escribe, las teclas son letras y no pasos. */
function Libre({ game, piensa }: { game: Game; piensa: boolean }) {
  const [v, set] = useState(''), ref = useRef<HTMLInputElement>(null); return <form className="libre" onSubmit={(e) => { e.preventDefault(); const t = v.trim(); if (!t || piensa) return; set(''); ref.current?.blur(); void game.shoot?.conversa.palabras(t); }}><input ref={ref} value={v} maxLength={200} disabled={piensa} autoComplete="off" aria-label="Decir otra cosa" placeholder={piensa ? 'Se lo está pensando…' : 'O dilo a tu manera'} onChange={(e) => set(e.target.value)} onKeyDown={(e) => { if (e.code === 'Escape') ref.current?.blur(); else e.stopPropagation(); }} onKeyUp={(e) => e.stopPropagation()} /><button type="submit" aria-disabled={!v.trim() || piensa}>Decir</button></form>;
}
/** Suena el móvil. Se coge o no se coge. */
export function Llamando({ game }: { game: Game }) {
  const l = useStore(ui, (s) => s.llamada), pad = useStore(ui, (s) => s.device) === 'pad', k = (c: string) => game.shoot?.key(c); if (!l) return null;
  return <div className="llamando" key={l.n} role="alertdialog" aria-label={`Llama ${NAMES[l.who].name}`}><img src={cara(l.who)} alt="" /><div><small>Llamada entrante</small><b>{NAMES[l.who].name}</b></div><button className="si" onClick={() => k('KeyY')}><kbd>{pad ? '▲' : 'Y'}</kbd>Contestar</button><button onClick={() => k('KeyN')}><kbd>{pad ? '▼' : 'N'}</kbd>Colgar</button></div>;
}
/** Cuánto le interesa y qué le pareció lo último: lo que se le nota, sin cifras. */
function Estado({ t }: { t: Trato }) { return <div className="estado-trato"><div className="interes" title="Interés"><i>{[0, 1, 2, 3, 4].map((i) => <u key={i} className={t.interes > i * 20 + 4 ? 'on' : ''} />)}</i><small>{t.interesT}</small></div>{t.val && <div className={'valora v' + (t.val.v >= 62 ? 2 : t.val.v >= 42 ? 1 : 0)}><Glyph>{t.val.v >= 62 ? <path d="M5 12.5l4.5 4.5L19 7.500" /> : t.val.v >= 42 ? <path d="M6 12h12" /> : <path d="M7 7l10 10M17 7L7 17" />}</Glyph><small><b>{t.val.t}</b>{t.val.de}</small></div>}</div>; }
/** La propuesta: qué se ofrece, cuántas y a cuánto. El precio se pone con la mano o con las teclas de dirección. */
function Precio({ game, t }: { game: Game; t: Trato }) {
  const v = game.shoot?.venta, lo = Math.max(1, Math.round(t.base * 0.4)), hi = Math.max(lo + 4, Math.round(t.base * 2.2)), x = (n: number) => Math.max(0, Math.min(100, ((n - lo) / (hi - lo)) * 100)), paso = Math.max(1, Math.round(t.base / 20)); useEffect(() => { const k = (e: KeyboardEvent) => { if (e.target instanceof HTMLInputElement) return; const d = { ArrowLeft: -1, ArrowRight: 1 }[e.code]; if (d) { e.preventDefault(); e.stopPropagation(); v?.sube(d * paso); } }; addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true); }, [v, paso]);
  return <div className="propuesta"><div className="lote"><img src={cosa(t.prod!.p)} alt="" /><div><b>{t.prod!.name}</b><small>{t.prod!.cal}. Llevas {t.prod!.hay}</small></div>{t.max > 1 && <div className="cuantas" role="group" aria-label="Cantidad"><button aria-label="Una menos" aria-disabled={t.n <= 1} onClick={() => v?.ajusta({ n: t.n - 1 })}>−</button><b>{t.n}</b><button aria-label="Una más" aria-disabled={t.n >= t.max} onClick={() => v?.ajusta({ n: t.n + 1 })}>+</button></div>}</div>
    <div className="cifra"><button aria-label="Bajar el precio" onClick={() => v?.sube(-paso)}>−</button><p><b>{euro(t.pr)}</b><small>{t.n > 1 ? `por unidad, ${euro(t.pr * t.n)} en total` : 'por todo'}</small></p><button aria-label="Subir el precio" onClick={() => v?.sube(paso)}>+</button></div>
    <div className="regla"><input type="range" min={lo} max={hi} value={t.pr} aria-label="Precio por unidad" onChange={(e) => v?.ajusta({ pr: +e.target.value })} style={{ ['--x' as string]: x(t.pr) + '%' }} /><span className="marca" style={{ left: x(t.base) + '%' }}>Habitual</span>{!!t.contra && <span className={'marca suya' + (t.final ? ' final' : '')} style={{ left: x(t.contra) + '%' }}>{t.final ? 'Su límite' : 'Ofrece'} {euro(t.contra)}</span>}</div></div>;
}
/** Tu bolsa delante de un agente: va pieza por pieza. Lo que muevas mientras mira, lo ve. */
function Registro({ game, r }: { game: Game; r: RegistroV }) {
  useEffect(() => { const k = (e: KeyboardEvent) => { const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code); if (n && !e.repeat && r.fase === 'mira') { e.preventDefault(); e.stopImmediatePropagation(); game.shoot?.mundo?.poli.toca(+n[1] - 1); } }; addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true); }, [game, r.fase]);
  return <div className={'registro' + (r.mira ? '' : ' suelto')}><p className="estado">{r.fase === 'fin' ? 'Ha terminado' : r.mira ? 'Está mirando tu bolsa' : 'Algo le ha distraído'}</p><ol>{r.piezas.map((p, i) => <li key={p.k}><button className={(i === r.foco ? 'foco ' : '') + (p.visto ? 'visto ' : '') + (p.mal ? 'mal ' : '') + (i === r.sel ? 'sel' : '')} onClick={() => game.shoot?.mundo?.poli.toca(i)} aria-label={`${p.name}${p.visto ? ', revisado' : ''}`}><img src={cosa(p.img)} alt="" /><b>{p.name}{p.n > 1 ? ` ×${p.n}` : ''}</b><small>{p.que || (i === r.foco ? 'Lo está mirando' : '')}</small></button></li>)}</ol>{r.fase === 'mira' && <div className="tension" title="Paciencia"><u style={{ width: r.tension * 100 + '%' }} /></div>}{r.fase === 'mira' && <p className="pista">Toca dos cosas para cambiarlas de sitio. Lo que ya ha revisado no lo vuelve a mirar.</p>}</div>;
}
export function Charla({ game }: { game: Game }) {
  const d = useStore(ui, (s) => s.dialogo), last = useRef(d); if (d) last.current = d; const q = last.current; useEffect(() => { if (!d) return; const k = (e: KeyboardEvent) => { const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code); if (n && !e.repeat) { e.preventDefault(); game.shoot?.elige(+n[1] - 1); } else if (e.code === 'KeyE' && !e.repeat) game.shoot?.cierra(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [d, game]);
  const cara_ = q && ((q.id_ as PersonId | undefined) ?? (Object.keys(NAMES) as PersonId[]).find((k) => NAMES[k].name === q.who)); return <Layer on={!!d} className="charla">{q && <div className={'panel' + (q.trato ? ' venta f-' + q.trato.fase : q.registro ? ' registrando' : '')} key={q.trato ? q.id_ : q.registro ? 'registro' : q.id}><div className="quien">{cara_ && <img src={cara(cara_)} alt="" />}<div><b>{q.who}</b><small>{q.role}</small>{q.trato && <Estado t={q.trato} />}</div></div><p key={q.id} className={'dice' + (q.piensa ? ' piensa' : '')}>{q.text}</p>{q.trato?.fase === 'precio' && q.trato.prod && <Precio game={game} t={q.trato} />}{q.registro && <Registro game={game} r={q.registro} />}<ul className="opciones">{q.ops.map((o, i) => <li key={o.text + i}><button data-first={i === 0 || undefined} className={o.main ? 'main' : ''} aria-disabled={o.off} onClick={() => game.shoot?.elige(i)}><kbd>{i + 1}</kbd>{o.img && <img src={cosa(o.img)} alt="" />}<span><b>{o.text}</b>{o.note && <small>{o.note}</small>}</span>{o.precio && <em>{o.precio}</em>}</button></li>)}</ul>{q.libre && d && <Libre game={game} piensa={!!q.piensa} />}</div>}</Layer>;
}

/** La única marca del mundo. Se mueve en cada fotograma, así que no molesta a React. */
function Pointer({ game }: { game: Game }) {
  const ref = useRef<HTMLDivElement>(null); useEffect(() => { const v = new THREE.Vector3(); let id = 0; const f = () => { id = requestAnimationFrame(f); const e = ref.current; if (!e) return; const t = game.shoot?.ready && !ui.get().phone && !ui.get().dialogo ? game.shoot.target() : null; if (!t) { e.style.opacity = '0'; return; } const c = game.view.camera, d = Math.hypot(t.x - game.player.s.x, t.z - game.player.s.z); v.copy(t).project(c); const back = v.z > 1; let x = back ? -v.x : v.x, y = back ? -1 : v.y; const edge = back || Math.abs(x) > 0.9 || Math.abs(y) > 0.8; x = Math.max(-0.9, Math.min(0.9, x)); y = Math.max(x < -0.55 ? -0.3 : -0.62, Math.min(x > 0.5 ? 0.6 : 0.8, y)); e.style.opacity = d < 1.5 && !edge ? '0' : '1'; e.style.transform = `translate(${(x * 0.5 + 0.5) * innerWidth}px, ${(0.5 - y * 0.5) * innerHeight}px)`; e.dataset.d = d > 3 ? Math.round(d) + ' m' : ''; }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }, [game]);
  return <div className="pointer" ref={ref}><svg viewBox="0 0 20 14" aria-hidden><path d="M0 0h20L10 14Z" /></svg></div>;
}
/** Los nombres del resto del equipo, sobre sus cabezas. */
function Tags({ game }: { game: Game }) {
  const m = useStore(ui, (s) => s.crew.mates), hide = useStore(ui, (s) => s.phone || s.phase === 'night'), ref = useRef<HTMLDivElement>(null); useEffect(() => { const v = new THREE.Vector3(); let id = 0; const f = () => { id = requestAnimationFrame(f); for (const e of ref.current?.children ?? []) { const o = e as HTMLElement, q = game.coop.friends.get(o.dataset.id!)?.mate; if (!q?.visible) { o.style.opacity = '0'; continue; } v.set(q.s.x, q.s.y + 1.98, q.s.z).project(game.view.camera); o.style.opacity = v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1 ? '0' : '1'; o.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px, ${(0.5 - v.y * 0.5) * innerHeight}px) translate(-50%, -100%)`; } }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }, [game]);
  return hide ? null : <div ref={ref}>{m.map((q) => <b className="tag" key={q.id} data-id={q.id}>{q.name}</b>)}</div>;
}
/** Un mensaje que entra. Se lee de un vistazo; se contesta en el móvil. */
function Aviso() {
  const orders = useStore(org, (s) => s.orders), notes = useStore(org, (s) => s.notes), phone = useStore(ui, (s) => s.phone), phase = useStore(ui, (s) => s.phase), pad = useStore(ui, (s) => s.device) === 'pad'; const [v, set] = useState<{ id: number; who: PersonId; text: string; ask: boolean } | null>(null), seen = useRef(new Set<number>()), first = useRef(true);
  useEffect(() => { const L = [...orders.filter((o) => o.state === 'oferta').map((o) => ({ id: o.id, who: o.who, ask: true, text: `${o.n} de ${PRODUCTS[o.p].name} a ${o.price} €` })), ...notes.filter((n) => !n.read).map((n) => ({ id: n.n, who: n.who, ask: false, text: n.text }))]; const fresh = L.filter((q) => !seen.current.has(q.id)); for (const q of L) seen.current.add(q.id); const q = fresh[0]; if (first.current) { first.current = false; if (!q?.ask) return; } if (q) set(q); }, [orders, notes]);
  useEffect(() => { if (!v) return; const t = setTimeout(() => set(null), v.ask ? 9000 : 5200); return () => clearTimeout(t); }, [v]); if (!v || phone || (phase !== 'base' && phase !== 'mundo')) return null;
  return <div className="aviso" key={v.id}><img src={cara(v.who)} alt="" /><div><b>{CONTACTS.some((c) => c.id === v.who) ? NAMES[v.who].nick : NAMES[v.who].name}</b><p>{v.text}</p></div>{v.ask && <span><kbd>{pad ? 'View' : 'Tab'}</kbd>Responder</span>}</div>;
}

export function GameHud({ game }: { game: Game }) {
  const phase = useStore(ui, (s) => s.phase), clock = useStore(ui, (s) => s.clock), b = useStore(ui, (s) => s.banner), t = useStore(ui, (s) => s.toast), card = useStore(ui, (s) => !!s.card), al = useStore(ui, (s) => s.alert), phone = useStore(ui, (s) => s.phone); const cine = useStore(ui, (s) => !!s.cine); const centro = useStore(ui, (s) => !!s.centro), inv = useStore(ui, (s) => s.bolsa || !!s.tienda || !!s.probador); if (!phase || card || phase === 'night' || cine) return null; if (inv) return <Pop />;
  if (centro && !phone) return <><CentroHud /><Pop />{al && <div className="alarm" key={al}><Glyph>{I.ojo}</Glyph>{al}</div>}{phase !== 'travel' && <Speech />}</>;
  return <><Purse /><Tasks /><Minimapa game={game} />{clock && !phone && <div className={'clock' + (phase === 'base' || phase === 'mundo' ? ' soft' : '')}>{clock}</div>}{al && !phone && <div className="alarm" key={al}><Glyph>{I.ojo}</Glyph>{al}</div>}{b && (phase === 'base' || phase === 'mundo') && <div className={'banner' + (b.hot ? ' hot' : '')} key={'b' + b.id}><span>{b.text}</span></div>}<Arma /><Volante /><MeterBar /><Reticle /><Pop />{phase !== 'travel' && <Speech />}<Aviso /><Pointer game={game} /><Tags game={game} />{t && <div className="toast" key={'t' + t.id}><small>{t.top}</small><b>{t.title}</b><span>{t.text}</span></div>}</>;
}

export const CLASES: { k: Kind; name: string }[] = [{ k: 'ventas', name: 'Pedidos' }, { k: 'material', name: 'Material y envases' }, { k: 'sueldos', name: 'Sueldos' }, { k: 'locales', name: 'Locales' }, { k: 'maquinas', name: 'Máquinas' }, { k: 'equipo', name: 'Equipo' }, { k: 'otros', name: 'Multas y otros' }];
/** Cómo ha ido la noche. */
export function NightLayer({ game }: { game: Game }) {
  const s = useStore(ui, (v) => v.night), last = useRef(s); if (s) last.current = s; const q = last.current; if (!q) return <Layer on={false}>{null}</Layer>; const net = q.in - q.out, by = CLASES.map((c) => ({ ...c, v: q.books.filter((e) => e.kind === c.k).reduce((a, e) => a + e.amount, 0) })).filter((c) => c.v), top = Math.max(1, ...by.map((c) => Math.abs(c.v)));
  const frase = q.lost ? 'Un cliente se ha quedado sin su pedido. No lo va a olvidar.' : net > 400 ? 'Una noche de las buenas.' : net > 0 ? 'El negocio avanza.' : q.made ? 'Hoy tocaba invertir.' : 'Un día sin movimiento.';
  return <Layer on={!!s} className="slip shade noche"><div className="column" key={s ? 'on' : 'off'}><small className="over">Día {q.day}</small><h2 className={'total' + (net < 0 ? ' neg' : '')}>{net > 0 ? '+' : ''}<Cuenta to={net} wait={500} long={1100} /></h2><p className="frase">{frase}</p>
    <dl className="cifras">{([['caja', q.orders, q.orders === 1 ? 'entrega' : 'entregas'], ['produccion', q.made, 'productos'], ['llave', q.oops, q.oops === 1 ? 'accidente' : 'accidentes']] as const).map(([i, n, t]) => <div key={i}><Glyph>{I[i]}</Glyph><dt>{n}</dt><dd>{t}</dd></div>)}</dl>
    {!!by.length && <ul className="reparto">{by.map((c, i) => <li key={c.k} className={c.v < 0 ? 'out' : ''} style={{ animationDelay: 0.5 + i * 0.09 + 's' }}><span>{c.name}</span><i><u style={{ width: (Math.abs(c.v) / top) * 100 + '%' }} /></i><em>{c.v > 0 ? '+' : ''}{euro(c.v)}</em></li>)}</ul>}
    <p className="grade">En caja<span>{euro(q.balance)}</span></p><button className="btn" data-first onClick={() => game.shoot?.siguiente()}>DORMIR</button></div></Layer>;
}
export function TravelCard() { const c = useStore(ui, (s) => s.card); const last = useRef(c); if (c) last.current = c; const q = last.current; return <Layer on={!!c} className="travel">{q && <div className="column"><p>{q.top}</p><h2>{q.title}</h2><p className="dim">{q.note}</p><Carga /></div>}</Layer>; }
/** Cuánto falta para llegar; y si se eterniza, una salida. */
function Carga() { const k = useStore(ui, (s) => s.carga), t = useStore(ui, (s) => s.tarda); return <><div className="bar" role="progressbar" aria-label="Cargando la ciudad" aria-valuenow={Math.round(k * 100)} style={{ opacity: k ? 1 : 0 }}><i style={{ transform: `scaleX(${k})` }} /></div>{t && <><p className="dim" style={{ marginTop: 'var(--s3)' }}>Está tardando más de lo normal.</p><button className="btn" style={{ marginTop: 'var(--s2)' }} onClick={() => aligera()}>Cargar en modo ligero</button></>}</>; }
