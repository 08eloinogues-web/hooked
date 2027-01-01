import { KeyboardEvent, ReactNode, useEffect, useRef, useState } from 'react';
import { useStore } from '../core/store';
import { aligera, resetSettings, Settings, settings } from '../core/settings';
import type { Game } from '../game/Game';
import { Prompt, ui } from '../game/state';
import { euro, hora, levelOf, org, resetOrg } from '../org/org';
import { LEVELS } from '../org/catalog';
import { objetivo } from '../org/objetivo';
import { NIVEL_LEY } from '../org/bandas';
import { cara } from './marks';
import { Inventario } from './Inventario';
import { Probador, Tienda } from './Tienda';
import { Charla, Llamando, GameHud, NightLayer, TravelCard } from './Hud';
import { Cine, Recibos } from './Escena';
import { Parte } from './Hampa';
import { Phone, phoneBack } from './Phone';

export function Wordmark({ small }: { small?: boolean }) {
  return <h1 className={'mark' + (small ? ' small' : '')} aria-label="BAJO MANO">{['BAJO', 'MANO'].map((w) => <span key={w} aria-hidden><i>{w}</i><i>{w}</i></span>)}</h1>;
}
/** Full-screen layer that fades. Hidden layers stay mounted so leaving is as smooth as arriving. */
export function Layer({ on, className = '', children }: { on: boolean; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (on) ref.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); else if (ref.current?.contains(document.activeElement)) (document.activeElement as HTMLElement).blur(); }, [on]);
  return <div ref={ref} className={`layer ${className}${on ? ' on' : ''}`} inert={!on}>{children}</div>;
}
interface Item { label: string; note?: string; run?: () => void }
function Nav({ items, onHover }: { items: Item[]; onHover: () => void }) {
  const key = (e: KeyboardEvent<HTMLUListElement>) => { const d = e.key === 'ArrowDown' || e.key === 's' ? 1 : e.key === 'ArrowUp' || e.key === 'w' ? -1 : 0; if (d) { e.preventDefault(); step(e.currentTarget, d); } };
  return <ul className="nav" onKeyDown={key}>{items.map((i, n) => <li key={i.label}><button data-first={n === 0 || undefined} aria-disabled={!i.run} onClick={() => i.run?.()} onMouseEnter={(e) => e.currentTarget.focus({ preventScroll: true })} onFocus={onHover}>{i.label}{i.note && <small>{i.note}</small>}</button></li>)}</ul>;
}
/** Mueve el foco hacia donde se pide, por dónde está cada botón en la pantalla. */
type Lado = 'up' | 'down' | 'left' | 'right';
const mueve = (root: Element, d: Lado) => {
  const a = document.activeElement as HTMLElement, B = [...root.querySelectorAll<HTMLElement>('button,input')].filter((b) => b.offsetParent && !(b as HTMLButtonElement).disabled); if (!B.includes(a)) { (root.querySelector<HTMLElement>('[data-first]') ?? B[0])?.focus(); return; }
  const c = (e: HTMLElement) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r }; }, o = c(a), h = d === 'left' || d === 'right', s = d === 'left' || d === 'up' ? -1 : 1, marco = root.querySelector('.plano')?.getBoundingClientRect(); let best: HTMLElement | null = null, m = 1e9;
  for (const b of B) { if (b === a) continue; const q = c(b); if (marco && b.closest('.plano') && (q.x < marco.left || q.x > marco.right || q.y < marco.top || q.y > marco.bottom)) continue; const p = (h ? q.x - o.x : q.y - o.y) * s; if (p < 5) continue; const lado = h ? Math.max(0, Math.abs(q.y - o.y) - (q.r.height + o.r.height) / 4) : Math.max(0, Math.abs(q.x - o.x) - (q.r.width + o.r.width) / 4), v = p + lado * 2.4; if (v < m) { m = v; best = b; } }
  if (best) best.focus(); else if (!h) step(root, s);
};
const step = (root: Element, d: number) => { const b = [...root.querySelectorAll<HTMLElement>('button,input')]; const i = b.indexOf(document.activeElement as HTMLElement); b[(i + d + b.length) % b.length]?.focus(); };

type Num = 'fov' | 'sensitivity' | 'cameraShake' | 'volume' | 'musica' | 'vozVol';
function Range({ k, label, min, max, inc, show }: { k: Num; label: string; min: number; max: number; inc: number; show: (v: number) => string }) {
  const v = useStore(settings, (s) => s[k]); return <div className="row"><label htmlFor={k}>{label}</label><div className="range"><input id={k} type="range" min={min} max={max} step={inc} value={v} style={{ ['--p' as string]: ((v - min) / (max - min)) * 100 + '%' }} onChange={(e) => settings.set({ [k]: +e.target.value })} /><output>{show(v)}</output></div></div>;
}
function Choice<K extends keyof Settings>({ k, label, options }: { k: K; label: string; options: [Settings[K], string][] }) {
  const v = useStore(settings, (s) => s[k]); return <div className="row"><label>{label}</label><div className="seg" role="group" aria-label={label}>{options.map(([o, t]) => <button key={t} aria-pressed={v === o} onClick={() => settings.set({ [k]: o } as Partial<Settings>)}>{t}</button>)}</div></div>;
}
function SettingsSheet({ game, on }: { game: Game; on: boolean }) {
  const backend = useStore(ui, (s) => s.backend), q = useStore(ui, (s) => s.quality), pct = (v: number) => Math.round(v * 100) + '%';
  return <Layer on={on}><div className="sheet"><h2>Ajustes</h2>
    <Choice k="quality" label="Gráficos" options={[['auto', 'Auto'], ['low', 'Bajo'], ['medium', 'Medio'], ['high', 'Alto'], ['ultra', 'Ultra']]} />
    <Choice k="vista" label="Vista" options={[['primera', 'Primera persona'], ['tercera', 'Por detrás']]} />
    <Range k="fov" label="Campo de visión" min={45} max={80} inc={1} show={(v) => v + '°'} /><Range k="cameraShake" label="Vibración de cámara" min={0} max={1} inc={0.05} show={pct} /><Range k="sensitivity" label="Sensibilidad" min={0.2} max={2.5} inc={0.05} show={(v) => v.toFixed(2)} />
    <Choice k="invertY" label="Mirada vertical" options={[[false, 'Normal'], [true, 'Invertida']]} /><Range k="volume" label="Volumen" min={0} max={1} inc={0.05} show={pct} /><Range k="musica" label="Música" min={0} max={1} inc={0.05} show={pct} /><Range k="vozVol" label="Volumen de las voces" min={0} max={1} inc={0.05} show={pct} />
    <Choice k="habla" label="Voces" options={[['voz', 'Grabadas'], ['murmullo', 'Murmullo'], ['aparato', 'Dispositivo']]} /><Choice k="ia" label="Respuestas con Claude" options={[[false, 'No'], [true, 'Al escribir']]} /><Choice k="indica" label="Indicaciones" options={[[true, 'Objetivo y ayudas'], [false, 'Ninguna']]} />
    <div className="row"><span>Motor gráfico</span><output>{backend}, {({ low: 'bajo', medium: 'medio', high: 'alto', ultra: 'ultra' } as Record<string, string>)[q] ?? q}</output></div>
    <div className="text-btns"><button data-first onClick={() => game.closeSettings()}>Volver</button><button onClick={resetSettings}>Valores de fábrica</button></div>
  </div></Layer>;
}

const reloj = (h: number) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
/** Con la partida parada, cómo estás: dinero, nombre, ley y lo que tienes entre manos. */
function Situacion() {
  const s = useStore(org, (v) => v); if (!s.met) return null; const l = levelOf(s.rep), N = LEVELS[l + 1], k = N ? (s.rep - LEVELS[l].rep) / (N.rep - LEVELS[l].rep) : 1, o = objetivo(s);
  return <aside className="situ"><header><b>Día {s.day}</b><span>{reloj(hora(s.min))}</span></header>
    <dl><div><dt>Encima</dt><dd>{euro(s.money)}</dd></div><div><dt>Guardado</dt><dd>{euro(s.guardado)}</dd></div><div><dt>Policía</dt><dd className="txt">{NIVEL_LEY()}</dd></div></dl>
    <div className="nom"><p><b>{LEVELS[l].name}</b>{N && <span>Faltan {N.rep - s.rep} de reputación</span>}</p><i><u style={{ width: Math.min(1, k) * 100 + '%' }} /></i></div>
    {o && <div className="entre">{o.quien && <img src={cara(o.quien)} alt="" />}<div><b>{o.titulo}</b><ol>{o.pasos.map((q) => <li key={q.t} className={q.hecho ? 'done' : ''}><span>{q.t}</span>{q.n && !q.hecho && <em>{q.n}</em>}</li>)}</ol>{o.plazo && <small className={o.urge ? 'urge' : ''}>{o.plazo}</small>}</div></div>}
  </aside>;
}
function Resumen() { const s = useStore(org, (v) => v); return <p className="resumen"><b>{euro(s.money + s.guardado)}</b><span>{LEVELS[levelOf(s.rep)].name}</span></p>; }
const AVISOS = ['Cada cliente recuerda cómo le trataste la última vez.', 'El dinero que llevas encima es el que te pueden quitar. Guárdalo en casa.', 'Haz clic en una mesa de trabajo y la actividad se coloca sola delante de ti.', 'Cuanto más vendes en un barrio, más lo vigilan.', 'La calidad reserva se paga mejor, pero no a todo el mundo le importa.', 'De noche hay menos gente y más ojos.'];
function Aviso() { const [i, set] = useState(() => Math.floor(Math.random() * AVISOS.length)); useEffect(() => { const k = setInterval(() => set((v) => (v + 1) % AVISOS.length), 5200); return () => clearInterval(k); }, []); return <p className="consejo" key={i}>{AVISOS[i]}</p>; }

const WORDS = ['muelle', 'grava', 'cobalto', 'ceniza', 'halcon', 'martillo', 'persiana', 'faro', 'piston', 'noche', 'acero', 'niebla', 'puerto', 'plomo', 'callejon', 'motor', 'barrera', 'humo', 'sombra', 'frontera'], LETTERS = /[^a-z0-9]/g;
const tidy = (v: string) => v.toLowerCase().replace(LETTERS, '').slice(0, 16), saved = () => { try { return localStorage.getItem('bajo-mano.name') ?? ''; } catch { return ''; } };
/** Abrir un local o entrar en el de otra persona. La palabra es lo único que hace falta. */
function Together({ game, on }: { game: Game; on: boolean }) {
  const [code, setCode] = useState(() => WORDS[(Math.random() * WORDS.length) | 0] + ((Math.random() * 90 + 10) | 0)), [name, setName] = useState(saved), busy = useStore(ui, (s) => s.crew.status === 'joining');
  const go = () => { if (code.length < 3 || busy) return; const n = name.trim().slice(0, 14) || 'Socio ' + ((Math.random() * 90 + 10) | 0); try { localStorage.setItem('bajo-mano.name', n); } catch { /* storage may be blocked */ } void game.together(code, n); };
  return <Layer on={on}><form className="sheet" onSubmit={(e) => { e.preventDefault(); go(); }}><h2>Cooperativo</h2><p className="dim">Quien escriba la misma palabra entra en el mismo pueblo. Hasta cuatro. El negocio es de quien lo abre; el resto cobra su parte.</p>
    <div className="row"><label htmlFor="who">Tu nombre</label><input id="who" className="word" value={name} maxLength={14} placeholder="Socio" autoComplete="off" onChange={(e) => setName(e.target.value)} /></div>
    <div className="row"><label htmlFor="set">Contraseña</label><input id="set" className="word" value={code} maxLength={16} autoComplete="off" spellCheck={false} onChange={(e) => setCode(tidy(e.target.value))} /></div>
    <div className="text-btns"><button type="submit" data-first aria-disabled={code.length < 3 || busy}>Entrar</button><button type="button" onClick={() => ui.set({ coop: false })}>Volver</button></div></form></Layer>;
}

export const KEYS: Record<Prompt['key'], [string[], string]> = { interact: [['E'], 'X'], action: [['Clic'], 'RT'], jump: [['Espacio'], 'A'], sprint: [['Mayús'], 'LT'], move: [['W', 'A', 'S', 'D'], 'L'], look: [['Ratón'], 'R'], hold: [['Mantén clic'], 'RT'], trazo: [['Mueve el ratón'], 'R'], turn: [['Ratón en círculos', 'A', 'D'], 'R'], updown: [['W', 'S'], 'L'], pull: [['S'], 'L'], rotate: [['R'], 'B'], leave: [['E'], 'X'], aim: [['Clic derecho'], 'LT'], bolsa: [['I'], 'Y'], recarga: [['R'], 'B'], guardar: [['G'], '▲'], phone: [['Tab'], 'View'], drive: [['W', 'A', 'S', 'D'], 'L'], handbrake: [['Espacio'], 'A'], click: [['Clic'], 'RT'], quarter: [['R'], '▶'], tip: [['T'], '◀'], crouch: [['C'], 'L'], vuelca: [['E', 'Clic'], 'X'], endereza: [['Q'], 'X'], lados: [['A', 'D'], 'L'], view: [['V'], 'Y'], yes: [['Y'], '▲'], no: [['N'], '▼'] };
function Hud() {
  const cine = useStore(ui, (s) => !!s.cine), p = useStore(ui, (s) => s.prompts), pad = useStore(ui, (s) => s.device) === 'pad', zone = useStore(ui, (s) => s.zone), id = useStore(ui, (s) => s.zoneId);
  if (cine) return null; return <>{zone && <div className="zone" key={id}>{zone}</div>}<div className="prompts" aria-live="polite">{p.map((i) => <div className="prompt" key={i.text}>{(pad ? [KEYS[i.key][1]] : KEYS[i.key][0]).map((k) => <kbd key={k}>{k}</kbd>)}{i.text}</div>)}</div></>;
}

export function App({ game }: { game: Game }) {
  const s = useStore(ui, (v) => v.screen), set = useStore(ui, (v) => v.settings), prog = useStore(ui, (v) => v.progress), err = useStore(ui, (v) => v.error), coop = useStore(ui, (v) => v.coop); const hover = () => game.audio.ui('hover'), started = useStore(org, (v) => v.met), day = useStore(org, (v) => v.day), [sure, setSure] = useState(false); useEffect(() => { if (s !== 'menu') setSure(false); }, [s]);
  useEffect(() => {
    const back = () => { const v = ui.get(); if (v.coop) ui.set({ coop: false }); else if (v.dialogo) game.shoot?.cierra(); else if (v.tienda || v.probador) game.shoot?.mundo?.com.cierra(); else if (v.parte) ui.set({ parte: null }); else if (v.recibo) ui.set({ recibo: false }); else if (v.bolsa) game.shoot?.bolsa(false); else if (v.phone) { if (!phoneBack.current?.()) game.shoot?.phone(false); } else if (v.settings) game.closeSettings(); else if (v.screen === 'paused') game.resume(); else if (v.screen === 'menu') game.toCover(); };
    const key = (e: globalThis.KeyboardEvent) => { if (e.defaultPrevented) return; if (/^(Tab|Arrow)/.test(e.key)) document.documentElement.dataset.keys = ''; const flecha = ({ ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' } as const)[e.code as 'ArrowUp']; if (flecha && (!game.input.enabled || game.input.soft) && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); game.input.onMenu(flecha); return; } if (e.code === 'Escape' && !e.repeat && (!game.input.enabled || game.input.soft)) back(); }; addEventListener('keydown', key);
    game.input.onMenu = (a) => { const root = [...document.querySelectorAll('.layer.on')].pop(); if (!root) return; if (a === 'ok') (document.activeElement as HTMLElement)?.click(); else if (a === 'back') back(); else { document.documentElement.dataset.keys = ''; mueve(root, a); } };
    const mouse = () => delete document.documentElement.dataset.keys; addEventListener('pointerdown', mouse);
    return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', mouse); };
  }, [game]);
  return <>
    <Layer on={s === 'cover'} className="shade"><div className="column"><div className="rise"><Wordmark /><p className="tagline">DOCE PRODUCTOS. UNA CIUDAD. NINGÚN TESTIGO.</p></div><button className="btn" data-first style={{ marginTop: 'var(--s6)' }} onClick={() => game.toMenu()}>JUGAR</button></div></Layer>
    <Layer on={s === 'menu' && !set && !coop} className="shade"><div className="column"><div style={{ marginBottom: 'var(--s6)' }}><Wordmark small /></div>{started && s === 'menu' && <Resumen />}<Nav onHover={hover} items={[{ label: started ? 'CONTINUAR' : 'JUGAR', note: started ? `Día ${day}` : 'Una ciudad nueva y nadie que te conozca', run: () => game.career() }, { label: 'COOPERATIVO', note: 'Un pueblo, de dos a cuatro personas', run: () => ui.set({ coop: true }) }, ...(started ? [{ label: sure ? '¿BORRAR TODO?' : 'PARTIDA NUEVA', note: sure ? 'Pulsa otra vez para confirmar' : 'Desde cero', run: () => { if (sure) { resetOrg(); setSure(false); game.again(); } else setSure(true); } }] : []), { label: 'AJUSTES', run: () => game.openSettings() }]} /></div></Layer>
    {s === 'play' && <Hud />}{s === 'play' && <GameHud game={game} />}<Cine /><Recibos game={game} /><Parte />
    <TravelCard /><Phone game={game} /><Inventario game={game} /><Tienda game={game} /><Probador game={game} /><Charla game={game} /><Llamando game={game} /><NightLayer game={game} />
    <Layer on={s === 'paused' && !set} className="paused"><div className="column"><h2>Pausa</h2><Nav onHover={hover} items={[{ label: 'SEGUIR', run: () => game.resume() }, { label: 'AJUSTES', run: () => game.openSettings() }, { label: 'MENÚ PRINCIPAL', run: () => game.quit() }]} /></div>{s === 'paused' && <Situacion />}</Layer>
    <SettingsSheet game={game} on={set} /><Together game={game} on={coop} />
    <Layer on={s === 'loading' || s === 'error'} className="loading"><div className="column"><Wordmark small />{s === 'error' ? <><p>{err}</p><button className="btn" style={{ marginTop: 'var(--s3)' }} onClick={() => (ui.get().tarda ? aligera() : location.reload())}>{ui.get().tarda ? 'Abrir en modo ligero' : 'Recargar'}</button></> : <div className="bar" role="progressbar" aria-label="Cargando" aria-valuenow={Math.round(prog * 100)}><i style={{ transform: `scaleX(${prog})` }} /></div>}{s === 'loading' && <><span className="pct">{Math.round(prog * 100)} %</span><Aviso /></>}</div></Layer>
  </>;
}
