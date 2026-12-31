import { useEffect, useState } from 'react';
import { useStore } from '../core/store';
import type { Game } from '../game/Game';
import { ui } from '../game/state';
import { NAMES, OBJETOS, PRODUCT_IDS, PRODUCTS, QUALITY, Quality, VEHICLES } from '../org/catalog';
import { euro, Hueco, huecos, lleva, org, OrgState, stockOf, trasvasa } from '../org/org';
import { cosa, genero } from './marks';

const nombre = (b: Hueco) => (b.id === 'producto' ? PRODUCTS[b.p!].name : b.id === 'paquete' && b.de ? `Pedido de ${NAMES[b.de].nick}` : OBJETOS[b.id].name);
const dibujo = (b: Hueco) => (b.id === 'producto' ? genero(b.p!, b.q ?? 0) : cosa(b.id));
function Celda({ b, i, on, mano, tecla, go }: { b?: Hueco; i: number; on: boolean; mano?: boolean; tecla?: boolean; go: () => void }) {
  return <li className={(on ? 'on ' : '') + (mano ? 'mano' : '')}><button disabled={!b} onClick={go} aria-label={b ? nombre(b) : 'Hueco vacío'} data-first={i === 0 || undefined}>{b && <img src={dibujo(b)} alt="" />}{b && b.n > 1 && <em>{b.n}</em>}{b?.id === 'producto' && !!b.q && <u className={'q' + b.q} />}{tecla && <kbd>{i + 1}</kbd>}</button></li>;
}
/** Lo que se lleva encima: elegir, empuñar, guardar, usar, soltar. */
export function Mochila({ game }: { game: Game }) {
  const s = useStore(org, (v) => v) as OrgState, fase = useStore(ui, (v) => v.phase), [sel, set] = useState(0), [malet, setM] = useState(-1), b = s.bolsa[sel], sh = game.shoot!, casa = fase === 'base', n = huecos(s), cerca = sh?.mundo?.maletero ?? null; useEffect(() => { if (sel >= s.bolsa.length) set(Math.max(0, s.bolsa.length - 1)); }, [s.bolsa.length, sel]);
  const empuna = b && (b.id === 'glock' || b.id === 'linterna'), O = b && OBJETOS[b.id], hay = casa ? PRODUCT_IDS.flatMap((p) => ([2, 1, 0] as Quality[]).filter((q) => stockOf(p, q) - (q < 2 ? stockOf(p, q + 1) : 0) > 0).map((q) => ({ p, q, n: s.stock[p + q] ?? 0 }))) : [];
  return <div className="mochila"><header><b>{euro(s.money)}</b><span>{s.bolsa.length} de {n} huecos</span></header>
    <ul className="huecos">{Array.from({ length: n }, (_, i) => <Celda key={i} b={s.bolsa[i]} i={i} on={i === sel && !!s.bolsa[i]} mano={i === s.mano} tecla={i < 6} go={() => { set(i); setM(-1); game.audio.ui('hover'); }} />)}</ul>
    {b && O ? <div className="objeto" key={sel + b.id}><img src={dibujo(b)} alt="" /><div><b>{nombre(b)}</b><small>{b.id === 'producto' ? QUALITY[b.q ?? 0].name : O.tipo[0].toUpperCase() + O.tipo.slice(1)}{b.id === 'glock' && `, ${s.balas} en el cargador y ${lleva('cargador', s)} de repuesto`}</small><p>{b.id === 'producto' ? PRODUCTS[b.p!].text : O.text}</p>
      <div className="act">{empuna ? <button className="go small" onClick={() => sh.usa(sel)}>{s.mano === sel ? 'Guardar' : O.uso}</button> : O.uso && <button className="go small" onClick={() => sh.usa(sel)}>{O.uso}</button>}{casa && (b.id === 'producto' || b.id === 'paquete') && <button className="go small" onClick={() => sh.deja(sel)}>Dejar en el almacén</button>}{cerca && <button onClick={() => { if (!trasvasa(sel, true, VEHICLES[cerca.id].maletero)) game.audio.sting('bad'); }}>Al maletero</button>}<button onClick={() => sh.tira(sel)}>Soltar</button></div></div></div> : <p className="vacio">No llevas nada encima.</p>}
    {cerca && <><h4>Maletero, {VEHICLES[cerca.id].name}<small>{s.maletero.length} de {VEHICLES[cerca.id].maletero}</small></h4><ul className="huecos">{Array.from({ length: VEHICLES[cerca.id].maletero }, (_, i) => <Celda key={i} b={s.maletero[i]} i={i + 100} on={i === malet} go={() => { if (malet === i) { trasvasa(i, false, VEHICLES[cerca.id].maletero); setM(-1); } else setM(i); }} />)}</ul>{malet >= 0 && s.maletero[malet] && <div className="act"><button className="go small" onClick={() => { if (!trasvasa(malet, false, VEHICLES[cerca.id].maletero)) game.audio.sting('bad'); setM(-1); }}>Sacar {nombre(s.maletero[malet])}</button></div>}</>}
    {!!hay.length && <><h4>Llevarte género</h4><div className="genero">{hay.map((h) => <button key={h.p + h.q} onClick={() => sh.coge(h.p, h.q)}><img src={genero(h.p, h.q)} alt="" /><b>{PRODUCTS[h.p].name}</b><small>{QUALITY[h.q].name}, quedan {h.n}</small></button>)}</div></>}</div>;
}
