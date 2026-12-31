import { useEffect, useRef, useState } from 'react';
import { useStore } from '../core/store';
import type { Game } from '../game/Game';
import { ui } from '../game/state';
import { LEVELS } from '../org/catalog';
import { balance, dayBooks, euro, levelOf, org } from '../org/org';
import { cambio, imagen, Valor } from '../play/Dinero';
import { Layer } from './App';
import { Glyph, I } from './marks';

/** Las escenas: bandas negras, subtítulo y rótulo. Nada más en pantalla. */
export function Cine() {
  const c = useStore(ui, (s) => s.cine), on = useStore(ui, (s) => s.screen === 'play' && !!s.cine), pad = useStore(ui, (s) => s.device === 'pad'); const [tarde, setTarde] = useState(false); useEffect(() => { if (!on) { setTarde(false); return; } const t = setTimeout(() => setTarde(true), 1600); return () => clearTimeout(t); }, [on]);
  return <div className={'cine' + (on ? ' on' : '')} aria-hidden={!on}><i /><i />{c?.rotulo && <div className="rotulo" key={'r' + c.rotulo[0]}><b>{c.rotulo[0]}</b><span>{c.rotulo[1]}</span></div>}{c?.text && <p className={'sub' + (c.tu ? ' tu' : '')} key={c.id} aria-live="polite"><b>{c.who}</b>{c.text}</p>}{on && tarde && c?.skip && <div className="saltar"><kbd>{pad ? 'X' : 'E'}</kbd>Seguir<kbd>{pad ? 'View' : 'Intro'}</kbd>Saltar</div>}</div>;
}

/** Unos billetes en abanico que suman, más o menos, lo que hay. */
export function Abanico({ n, max = 5 }: { n: number; max?: number }) { const b = cambio(n).billetes, L = [...new Set(b)].slice(0, 3).flatMap((v) => Array(Math.min(max > 3 ? 2 : 1, b.filter((q) => q === v).length)).fill(v) as Valor[]).slice(0, max); if (!L.length) return <span className="abanico vacio" />; return <span className="abanico" aria-hidden>{L.map((v, i) => <img key={i} src={imagen(v)} alt="" style={{ ['--a' as string]: `${(i - (L.length - 1) / 2) * 11}deg`, ['--i' as string]: i }} />)}</span>; }

/** La cartera: sale cuando cambia lo que hay dentro, y se guarda sola. */
export function Purse() {
  const m = useStore(org, (s) => s.money), g = useStore(org, (s) => s.guardado), r = useStore(org, (s) => s.rep), h = useStore(org, (s) => s.heat), p = useStore(ui, (s) => s.phase), open = useStore(ui, (s) => s.phone || s.bolsa || !!s.cine || s.recibo), charla = useStore(ui, (s) => !!s.dialogo); const antes = useRef(m), [mueve, setMueve] = useState<{ d: number; k: number } | null>(null), l = levelOf(r);
  useEffect(() => { const d = m - antes.current; antes.current = m; if (!d) return; setMueve({ d, k: Date.now() }); const t = setTimeout(() => setMueve(null), 5200); return () => clearTimeout(t); }, [m]);
  if ((p !== 'base' && p !== 'mundo') || open) return null; const ver = mueve || charla;
  return <div className="cartera">{ver && <div className="saca" key={mueve?.k ?? 'c'}><Abanico n={m} /><div><b>{euro(m)}</b><span>{mueve ? <em className={mueve.d > 0 ? 'mas' : 'menos'}>{mueve.d > 0 ? '+' : ''}{euro(mueve.d)}</em> : 'En la cartera'}{g > 0 && <small>{euro(g)} en casa</small>}</span></div></div>}{!ver && <span className="rango">{LEVELS[l].name}</span>}{h > 22 && <em className={'ojo' + (h > 55 ? ' hot' : '')}><Glyph>{I.ojo}</Glyph>{h > 75 ? 'Te están buscando' : h > 55 ? 'Ledesma sospecha' : 'La policía pregunta'}</em>}</div>;
}

const TIPO: Record<string, string> = { ventas: 'Ventas', material: 'Material', sueldos: 'Sueldos', locales: 'Locales', maquinas: 'Máquinas', equipo: 'Equipo', otros: 'Varios' };
/** El taco de recibos: lo de hoy y lo de ayer, en papel. */
export function Recibos({ game }: { game: Game }) {
  const on = useStore(ui, (s) => s.recibo && s.screen === 'play'), day = useStore(org, (s) => s.day), L = useStore(org, (s) => s.ledger); void L; const [d, setD] = useState(0); useEffect(() => { if (!on) setD(0); }, [on]); const q = Math.max(1, day - d), B = dayBooks(q), t = balance(q);
  return <Layer on={on} className="capa-recibo"><div className="recibo"><header><b>CAJA DE LA TRASTIENDA</b><span>Calle del Faro, 12. Villagrís</span><span>Día {q}</span></header><ul>{B.slice(0, 14).map((e, i) => <li key={i}><span>{e.label}<small>{TIPO[e.kind]}</small></span><i>{e.amount > 0 ? '+' : ''}{euro(e.amount)}</i></li>)}{!B.length && <li><span>Sin movimientos</span><i>0 €</i></li>}</ul><footer><p><span>Ingresos</span><i>{euro(t.ingresos)}</i></p><p><span>Gastos</span><i>{euro(-t.gastos)}</i></p><p className="tot"><span>Beneficio</span><i>{euro(t.beneficio)}</i></p></footer></div><div className="recibo-pie"><button data-first onClick={() => { ui.set({ recibo: false }); game.audio.papel(); }}>Dejarlo donde estaba</button>{day > 1 && <button onClick={() => { setD(d ? 0 : 1); game.audio.papel(); }}>{d ? 'Los de hoy' : 'Los de ayer'}</button>}</div></Layer>;
}
