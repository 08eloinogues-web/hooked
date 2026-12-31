import { KeyboardEvent, ReactNode, useEffect, useRef } from 'react';
import { useStore } from '../core/store';
import { resetSettings, Settings, settings } from '../core/settings';
import type { Game } from '../game/Game';
import { Prompt, ui } from '../game/state';
import { CareerHud, SlipLayer, TravelCard } from './Career';
import { Phone, phoneBack } from './Phone';

export function Wordmark({ small }: { small?: boolean }) {
  return <h1 className={'mark' + (small ? ' small' : '')} aria-label="STUNT CREW">{['STUNT', 'CREW'].map((w) => <span key={w} aria-hidden><i>{w}</i><i>{w}</i></span>)}</h1>;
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
const step = (root: Element, d: number) => { const b = [...root.querySelectorAll<HTMLElement>('button,input')]; const i = b.indexOf(document.activeElement as HTMLElement); b[(i + d + b.length) % b.length]?.focus(); };

type Num = 'fov' | 'sensitivity' | 'cameraShake' | 'volume';
function Range({ k, label, min, max, inc, show }: { k: Num; label: string; min: number; max: number; inc: number; show: (v: number) => string }) {
  const v = useStore(settings, (s) => s[k]); return <div className="row"><label htmlFor={k}>{label}</label><div className="range"><input id={k} type="range" min={min} max={max} step={inc} value={v} style={{ ['--p' as string]: ((v - min) / (max - min)) * 100 + '%' }} onChange={(e) => settings.set({ [k]: +e.target.value })} /><output>{show(v)}</output></div></div>;
}
function Choice<K extends keyof Settings>({ k, label, options }: { k: K; label: string; options: [Settings[K], string][] }) {
  const v = useStore(settings, (s) => s[k]); return <div className="row"><label>{label}</label><div className="seg" role="group" aria-label={label}>{options.map(([o, t]) => <button key={t} aria-pressed={v === o} onClick={() => settings.set({ [k]: o } as Partial<Settings>)}>{t}</button>)}</div></div>;
}
function SettingsSheet({ game, on }: { game: Game; on: boolean }) {
  const backend = useStore(ui, (s) => s.backend), q = useStore(ui, (s) => s.quality), pct = (v: number) => Math.round(v * 100) + '%';
  return <Layer on={on}><div className="sheet"><h2>Settings</h2>
    <Choice k="quality" label="Graphics" options={[['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']]} />
    <Range k="fov" label="Field of view" min={45} max={80} inc={1} show={(v) => v + '°'} /><Range k="cameraShake" label="Camera shake" min={0} max={1} inc={0.05} show={pct} /><Range k="sensitivity" label="Look sensitivity" min={0.2} max={2.5} inc={0.05} show={(v) => v.toFixed(2)} />
    <Choice k="invertY" label="Vertical look" options={[[false, 'Normal'], [true, 'Inverted']]} /><Range k="volume" label="Volume" min={0} max={1} inc={0.05} show={pct} />
    <div className="row"><span>Renderer</span><output>{backend}, {q}</output></div>
    <div className="text-btns"><button data-first onClick={() => game.closeSettings()}>Back</button><button onClick={resetSettings}>Reset to defaults</button></div>
  </div></Layer>;
}

const KEYS: Record<Prompt['key'], [string[], string]> = { interact: [['E'], 'X'], action: [['Click'], 'RT'], jump: [['Space'], 'A'], sprint: [['Shift'], 'LT'], move: [['W', 'A', 'S', 'D'], 'L'], look: [['Mouse'], 'R'], hold: [['Hold click'], 'RT'], turn: [['Circle the mouse', 'A', 'D'], 'R'], updown: [['W', 'S'], 'L'], pull: [['S'], 'L'], rotate: [['R'], 'B'], leave: [['E'], 'X'], aim: [['Mouse'], 'R'], slide: [['A', 'D'], 'L'], zoom: [['W', 'S'], 'L'], phone: [['Tab'], 'View'], drive: [['W', 'A', 'S', 'D'], 'L'], handbrake: [['Space'], 'A'], click: [['Click'], 'RT'], quarter: [['R'], '▶'], tip: [['T'], '◀'], crouch: [['C'], 'L'], view: [['V'], 'Y'], yes: [['Y'], '▲'], no: [['N'], '▼'] };
function Hud() {
  const p = useStore(ui, (s) => s.prompts), pad = useStore(ui, (s) => s.device) === 'pad', zone = useStore(ui, (s) => s.zone), id = useStore(ui, (s) => s.zoneId);
  return <>{zone && <div className="zone" key={id}>{zone}</div>}<div className="prompts" aria-live="polite">{p.map((i) => <div className="prompt" key={i.text}>{(pad ? [KEYS[i.key][1]] : KEYS[i.key][0]).map((k) => <kbd key={k}>{k}</kbd>)}{i.text}</div>)}</div></>;
}

export function App({ game }: { game: Game }) {
  const s = useStore(ui, (v) => v.screen), phase = useStore(ui, (v) => v.phase), set = useStore(ui, (v) => v.settings), prog = useStore(ui, (v) => v.progress), err = useStore(ui, (v) => v.error); const hover = () => game.audio.ui('hover');
  useEffect(() => {
    const back = () => { const v = ui.get(); if (v.phone) { if (!phoneBack.current?.()) game.shoot?.phone(false); } else if (v.settings) game.closeSettings(); else if (v.screen === 'paused') game.resume(); else if (v.screen === 'menu') game.toCover(); };
    const key = (e: globalThis.KeyboardEvent) => { if (e.code === 'Tab' && ui.get().phone) { e.preventDefault(); if (!e.repeat) game.shoot?.phone(false); return; } if (/^(Tab|Arrow)/.test(e.key)) document.documentElement.dataset.keys = ''; if (e.code === 'Escape' && !e.repeat && !e.defaultPrevented && !game.input.enabled) back(); }; addEventListener('keydown', key);
    game.input.onMenu = (a) => { const root = [...document.querySelectorAll('.layer.on')].pop(); if (!root) return; if (a === 'ok') (document.activeElement as HTMLElement)?.click(); else if (a === 'back') back(); else step(root, a === 'down' ? 1 : -1); };
    const mouse = () => delete document.documentElement.dataset.keys; addEventListener('pointerdown', mouse);
    return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', mouse); };
  }, [game]);
  return <>
    <Layer on={s === 'cover'} className="shade"><div className="column"><div className="rise"><Wordmark /><p className="tagline">MAKE THE SCENE. SURVIVE THE TAKE.</p></div><button className="btn" data-first style={{ marginTop: 'var(--s6)' }} onClick={() => game.toMenu()}>PLAY</button></div></Layer>
    <Layer on={s === 'menu' && !set} className="shade"><div className="column"><div style={{ marginBottom: 'var(--s6)' }}><Wordmark small /></div><Nav onHover={hover} items={[{ label: 'PLAY', note: 'First take, with guidance', run: () => game.play(true) }, { label: 'CAREER', note: 'Take jobs, get paid, get better', run: () => game.career() }, { label: 'FREE STUDIO', note: 'The whole set, no guidance', run: () => game.play(false) }, { label: 'CHALLENGES', note: 'Not in this build yet' }, { label: 'SETTINGS', run: () => game.openSettings() }]} /></div></Layer>
    {s === 'play' && <Hud />}{s === 'play' && <CareerHud game={game} />}
    <TravelCard /><Phone game={game} /><SlipLayer game={game} />
    <Layer on={s === 'paused' && !set} className="paused"><div className="column"><h2>Paused</h2><Nav onHover={hover} items={[{ label: 'RESUME', run: () => game.resume() }, ...(!phase ? [{ label: 'RESET THE SET', run: () => game.resetSet() }] : phase !== 'office' ? [{ label: 'WALK OFF SET', note: 'Leave this job unpaid', run: () => { game.resume(); game.shoot?.walkOff(); } }] : []), { label: 'SETTINGS', run: () => game.openSettings() }, { label: 'MAIN MENU', run: () => game.quit() }]} /></div></Layer>
    <SettingsSheet game={game} on={set} />
    <Layer on={s === 'loading' || s === 'error'} className="loading"><div className="column"><Wordmark small />{s === 'error' ? <p>{err}</p> : <div className="bar" role="progressbar" aria-label="Loading" aria-valuenow={Math.round(prog * 100)}><i style={{ transform: `scaleX(${prog})` }} /></div>}</div></Layer>
  </>;
}
