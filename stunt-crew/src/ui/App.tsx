import { KeyboardEvent, ReactNode, useEffect, useRef, useState } from 'react';
import { useStore } from '../core/store';
import { aligera, resetSettings, Settings, settings } from '../core/settings';
import type { Game } from '../game/Game';
import { Prompt, ui } from '../game/state';
import { abreHueco, borraHueco, enHueco, euro, hora, levelOf, org, partidas, resetOrg } from '../org/org';
import { LOGO } from './marca';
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

/** El logotipo: la H es un pilar más alto que los demás, cruzado por una diagonal roja. */
export function Wordmark({ small, dibuja }: { small?: boolean; dibuja?: boolean }) {
  return <h1 className={'mark' + (small ? ' small' : '') + (dibuja ? ' dibuja' : '')}><svg viewBox={LOGO.caja} role="img" aria-label="HAMPA"><path className="l" d={LOGO.letras} /><path className="d" d={LOGO.diagonal} /></svg></h1>;
}
export function Simbolo() { return <svg className="simbolo" viewBox={LOGO.cajaS} aria-hidden><path className="l" d={LOGO.simbolo} /><path className="d" d={LOGO.diagonal} /></svg>; }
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
const MANDOS: [string, [string[], string, string][]][] = [['A pie', [[['W', 'A', 'S', 'D'], 'L', 'Andar'], [['Mayús'], 'LT', 'Correr'], [['Espacio'], 'A', 'Saltar'], [['C'], 'L', 'Agacharse'], [['E'], 'X', 'Usar, hablar, abrir'], [['V'], 'Y', 'Ver tu local por dentro, o manos libres'], [['Q'], 'R', 'Cambiar de vista']]], ['Encima', [[['Tab'], 'View', 'Móvil'], [['I'], 'Y', 'Inventario'], [['Clic derecho'], 'LT', 'Apuntar'], [['R'], 'B', 'Recargar'], [['G'], '▲', 'Guardar lo que llevas en la mano']]], ['En una mesa', [[['Ratón'], 'R', 'Mover'], [['Clic'], 'RT', 'Usar'], [['E'], 'X', 'Volcar'], [['Q'], 'X', 'Enderezar'], [['Esc'], 'B', 'Dejarlo']]], ['Al volante', [[['W', 'S'], 'RT / LT', 'Acelerar y frenar'], [['A', 'D'], 'L', 'Girar'], [['Espacio'], 'A', 'Freno de mano'], [['E'], 'X', 'Bajar']]]];
const HOJAS = [['graficos', 'Gráficos'], ['camara', 'Cámara'], ['sonido', 'Sonido'], ['juego', 'Juego'], ['controles', 'Controles']] as const; type HojaA = (typeof HOJAS)[number][0]; export const abreEn = { hoja: 'graficos' as HojaA };
function SettingsSheet({ game, on }: { game: Game; on: boolean }) {
  const backend = useStore(ui, (s) => s.backend), q = useStore(ui, (s) => s.quality), pad = useStore(ui, (s) => s.device) === 'pad', pct = (v: number) => Math.round(v * 100) + '%', [h, setH] = useState<HojaA>('graficos'); useEffect(() => { if (on) { setH(abreEn.hoja); abreEn.hoja = 'graficos'; } }, [on]);
  return <Layer on={on}><div className="sheet"><h2>Ajustes</h2>
    <div className="pestanas" role="tablist">{HOJAS.map(([k, t]) => <button key={k} role="tab" aria-selected={h === k} onClick={() => { game.audio.ui('hover'); setH(k); }}>{t}</button>)}</div>
    <div className="hojas" key={h}>
    {h === 'graficos' && <><Choice k="quality" label="Calidad" options={[['auto', 'Auto'], ['low', 'Baja'], ['medium', 'Media'], ['high', 'Alta'], ['ultra', 'Ultra']]} /><Range k="fov" label="Campo de visión" min={45} max={80} inc={1} show={(v) => v + '°'} /><div className="row"><span>Motor</span><output className="ancho">{backend}, {({ low: 'baja', medium: 'media', high: 'alta', ultra: 'ultra' } as Record<string, string>)[q] ?? q}</output></div></>}
    {h === 'camara' && <><Choice k="vista" label="Vista" options={[['primera', 'Primera persona'], ['tercera', 'Por detrás']]} /><Range k="sensitivity" label="Sensibilidad" min={0.2} max={2.5} inc={0.05} show={(v) => v.toFixed(2)} /><Choice k="invertY" label="Mirada vertical" options={[[false, 'Normal'], [true, 'Invertida']]} /><Range k="cameraShake" label="Vibración" min={0} max={1} inc={0.05} show={pct} /></>}
    {h === 'sonido' && <><Range k="volume" label="General" min={0} max={1} inc={0.05} show={pct} /><Range k="musica" label="Música" min={0} max={1} inc={0.05} show={pct} /><Range k="vozVol" label="Voces" min={0} max={1} inc={0.05} show={pct} /><Choice k="habla" label="Tipo de voz" options={[['voz', 'Grabadas'], ['murmullo', 'Murmullo'], ['aparato', 'Dispositivo']]} /></>}
    {h === 'juego' && <><Choice k="indica" label="Indicaciones" options={[[true, 'Objetivo y ayudas'], [false, 'Ninguna']]} /><Choice k="ia" label="Respuestas con Claude" options={[[false, 'No'], [true, 'Al escribir']]} /></>}
    {h === 'controles' && <div className="mandos">{MANDOS.map(([t, L]) => <section key={t}><h3>{t}</h3>{L.map(([k, b, q]) => <p key={q}><span>{(pad ? [b] : k).map((x) => <kbd key={x}>{x}</kbd>)}</span>{q}</p>)}</section>)}</div>}
    </div>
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
function Resumen() { const s = useStore(org, (v) => v); return <dl className="resumen"><div><dt>Día {s.day}</dt><dd>{reloj(hora(s.min))}</dd></div><div><dt>Patrimonio</dt><dd>{euro(s.money + s.guardado)}</dd></div><div><dt>En la calle te llaman</dt><dd>{LEVELS[levelOf(s.rep)].name}</dd></div></dl>; }
/** Tres partidas, cada una en su sitio. Borrar pide confirmarlo. */
function Partidas({ game, on }: { game: Game; on: boolean }) {
  const [v, set] = useState(0), [sure, setSure] = useState(-1); useEffect(() => { setSure(-1); set((n) => n + 1); }, [on]); const L = on ? partidas() : [], act = enHueco(); void v;
  return <Layer on={on}><div className="sheet"><h2>Partidas</h2><ol className="partidas">{L.map((s, n) => <li key={n} className={(s ? '' : 'vacio') + (n === act && s ? ' act' : '')}>
    <button className="abre" data-first={n === act || undefined} onClick={() => { abreHueco(n); if (s) game.career(); else { resetOrg(); game.again(); } }}><i aria-hidden>{n + 1}</i>{s ? <><b>{LEVELS[levelOf(s.rep)].name}</b><span>Día {s.day}, {reloj(hora(s.min))}</span><em>{euro(s.money + s.guardado)}</em></> : <><b>Empezar de cero</b><span>Una ciudad nueva y nadie que te conozca</span></>}</button>
    {s && <button className={'borra' + (sure === n ? ' sure' : '')} onClick={() => { if (sure === n) { borraHueco(n); setSure(-1); set((k) => k + 1); game.audio.ui('back'); } else setSure(n); }}>{sure === n ? 'Pulsa otra vez para borrarla' : 'Borrar'}</button>}</li>)}</ol>
    <div className="text-btns"><button onClick={() => game.hoja('')}>Volver</button></div></div></Layer>;
}
function Creditos({ game, on }: { game: Game; on: boolean }) {
  return <Layer on={on}><div className="sheet"><h2>Créditos</h2><div className="creditos"><p>HAMPA es una ficción. Villagrís no existe, y tampoco sus productos, sus máquinas ni su gente.</p>
    {[['Cuerpos y ropa de partida', 'MakeHuman, dominio público'], ['Voces', 'Supertonic 3, síntesis de voz'], ['Letra', 'Hampa Titular y Archivo, de Omnibus-Type, licencia OFL'], ['Motor', 'Three.js, Rapier y React']].map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</div>
    <div className="text-btns"><button data-first onClick={() => game.hoja('')}>Volver</button></div></div></Layer>;
}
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

function Ayuda({ pad }: { pad: boolean }) { return <p className="ayuda">{(pad ? [['✚', 'Elegir'], ['A', 'Aceptar'], ['B', 'Volver']] : [['↑ ↓', 'Elegir'], ['Intro', 'Aceptar'], ['Esc', 'Volver']]).map(([k, t]) => <span key={t}><kbd>{k}</kbd>{t}</span>)}</p>; }

export function App({ game }: { game: Game }) {
  const s = useStore(ui, (v) => v.screen), set = useStore(ui, (v) => v.settings), prog = useStore(ui, (v) => v.progress), err = useStore(ui, (v) => v.error), coop = useStore(ui, (v) => v.coop), hoja = useStore(ui, (v) => v.hoja), ciudad = useStore(ui, (v) => v.ciudad), pad = useStore(ui, (v) => v.device) === 'pad'; const hover = () => game.audio.ui('hover'), started = useStore(org, (v) => v.met);
  useEffect(() => {
    const back = () => { const v = ui.get(); if (v.coop) ui.set({ coop: false }); else if (v.hoja) game.hoja(''); else if (v.dialogo) game.shoot?.cierra(); else if (v.tienda || v.probador) game.shoot?.mundo?.com.cierra(); else if (v.parte) ui.set({ parte: null }); else if (v.recibo) ui.set({ recibo: false }); else if (v.bolsa) game.shoot?.bolsa(false); else if (v.phone) { if (!phoneBack.current?.()) game.shoot?.phone(false); } else if (v.settings) game.closeSettings(); else if (v.screen === 'paused') game.resume(); else if (v.screen === 'menu') game.toCover(); };
    const key = (e: globalThis.KeyboardEvent) => { if (e.defaultPrevented) return; if (ui.get().screen === 'cover') { if (!e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && !/^(F\d+|Shift|Control|Alt|Meta|Escape)/.test(e.key)) { e.preventDefault(); game.toMenu(); } return; } if (/^(Tab|Arrow)/.test(e.key)) document.documentElement.dataset.keys = ''; const flecha = ({ ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' } as const)[e.code as 'ArrowUp']; if (flecha && (!game.input.enabled || game.input.soft) && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); game.input.onMenu(flecha); return; } if (e.code === 'Escape' && !e.repeat && (!game.input.enabled || game.input.soft)) back(); }; addEventListener('keydown', key);
    game.input.onMenu = (a) => { const root = [...document.querySelectorAll('.layer.on')].pop(); if (!root) return; if (a === 'ok') (document.activeElement as HTMLElement)?.click(); else if (a === 'back') back(); else { document.documentElement.dataset.keys = ''; mueve(root, a); } };
    const mouse = () => delete document.documentElement.dataset.keys; addEventListener('pointerdown', mouse);
    return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', mouse); };
  }, [game]);
  return <>
    <div className={'lamina' + (!ciudad && ['loading', 'cover', 'menu'].includes(s) ? ' on' : '') + (s === 'menu' ? ' cerca' : '')} aria-hidden />
    <Layer on={s === 'cover'} className="cubierta"><button className="entrar" data-first onClick={() => game.toMenu()}><Wordmark /><span className="pulsa">{pad ? 'Pulsa un botón' : 'Pulsa cualquier tecla'}</span></button></Layer>
    <Layer on={s === 'menu' && !set && !coop && !hoja} className="shade"><div className="column menu"><Wordmark small /><Nav onHover={hover} items={[{ label: started ? 'Continuar' : 'Nueva partida', note: started ? '' : 'Llegas a Villagrís con 140 euros', run: () => game.career() }, { label: 'Partidas', run: () => game.hoja('partidas') }, { label: 'Cooperativo', note: 'De dos a cuatro', run: () => ui.set({ coop: true }) }, { label: 'Ajustes', run: () => game.openSettings() }, { label: 'Créditos', run: () => game.hoja('creditos') }]} />{started && s === 'menu' && <Resumen />}</div><Ayuda pad={pad} /></Layer>
    {s === 'play' && <Hud />}{s === 'play' && <GameHud game={game} />}<Cine /><Recibos game={game} /><Parte />
    <TravelCard /><Phone game={game} /><Inventario game={game} /><Tienda game={game} /><Probador game={game} /><Charla game={game} /><Llamando game={game} /><NightLayer game={game} />
    <Layer on={s === 'paused' && !set} className="paused"><div className="column"><Simbolo /><h2>Pausa</h2><Nav onHover={hover} items={[{ label: 'Seguir', run: () => game.resume() }, { label: 'Ajustes', run: () => game.openSettings() }, { label: 'Controles', run: () => { abreEn.hoja = 'controles'; game.openSettings(); } }, { label: 'Menú principal', note: 'La partida se guarda sola', run: () => game.quit() }]} /></div>{s === 'paused' && <Situacion />}</Layer>
    <SettingsSheet game={game} on={set} /><Partidas game={game} on={s === 'menu' && hoja === 'partidas'} /><Creditos game={game} on={s === 'menu' && hoja === 'creditos'} /><Together game={game} on={coop} />
    <Layer on={s === 'loading' || s === 'error'} className={'loading' + (s === 'error' ? ' roto' : '')}><div className="column"><Wordmark dibuja />{s === 'error' ? <><p>{err}</p><button className="btn" style={{ marginTop: 'var(--s3)' }} onClick={() => (ui.get().tarda ? aligera() : location.reload())}>{ui.get().tarda ? 'Abrir en modo ligero' : 'Recargar'}</button></> : <div className="bar" role="progressbar" aria-label="Cargando" aria-valuenow={Math.round(prog * 100)}><i style={{ transform: `scaleX(${prog})` }} /></div>}{s === 'loading' && <><span className="pct">{Math.round(prog * 100)} %</span><Aviso /></>}</div></Layer>
  </>;
}
