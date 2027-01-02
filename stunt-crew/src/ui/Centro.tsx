import { useEffect, useRef } from 'react';
import { useStore } from '../core/store';
import { ui } from '../game/state';
import { puntero } from '../play/hands/Centro';
import { KEYS } from './App';

/** El cursor: una mano que se abre, se cierra y se enciende sobre lo que responde. Se mueve sin pasar por el estado. */
function Mano({ etiqueta }: { etiqueta: string }) {
  const r = useRef<HTMLDivElement>(null);
  useEffect(() => { let id = 0; const f = () => { const e = r.current; if (e) { e.style.transform = `translate(${(puntero.x * 0.5 + 0.5) * innerWidth}px, ${(0.5 - puntero.y * 0.5) * innerHeight}px)`; e.className = 'puntero' + (puntero.activo ? ' ve' : '') + (puntero.lleno ? ' coge' : '') + (puntero.x > 0.55 ? ' izq' : ''); } id = requestAnimationFrame(f); }; f(); return () => cancelAnimationFrame(id); }, []);
  return <div ref={r} className="puntero"><i /><b />{etiqueta && <span>{etiqueta}</span>}</div>;
}
/** Un trabajo que ocupa la pantalla: qué es, por dónde va, qué toca y su raya. */
export function CentroHud() {
  const c = useStore(ui, (s) => (s.phone || s.bolsa || s.dialogo ? null : s.centro)), pad = useStore(ui, (s) => s.device) === 'pad'; if (!c) return null; const m = c.medida, lo = m?.lo, hi = m?.hi ?? 1, bien = m && lo !== undefined && m.v >= lo && m.v <= hi;
  return <div className="centro">
    <header><b>{c.oficio}</b>{c.fases.length > 1 && <ol>{c.fases.map((f, i) => <li key={f} className={i < c.i ? 'hecha' : i === c.i ? 'ahora' : ''}><i>{i < c.i ? <svg viewBox="0 0 12 12"><path d="M2 6.5 4.8 9.2 10 3.2" /></svg> : i + 1}</i><span>{f}</span></li>)}</ol>}</header>
    <footer>
      {m && <div className={'raya' + (bien ? ' bien' : '') + (m.raya ? ' fina' : '')}><small>{m.label}</small><div>{lo !== undefined && <u style={{ left: lo * 100 + '%', width: (hi - lo) * 100 + '%' }} />}{m.raya ? <i style={{ left: Math.max(0, Math.min(1, m.v)) * 100 + '%' }} /> : <em style={{ width: Math.max(0, Math.min(1, m.v)) * 100 + '%' }} />}</div></div>}
      <p className={c.fin ? 'fin' : ''} key={c.texto} aria-live="polite">{c.texto}{c.count && <strong>{c.count}</strong>}</p>
      {!c.fin && <div className="teclas">{[...c.teclas, ...(c.lados ? [{ key: 'lados' as const, text: 'Otra maceta' }] : []), { key: 'salir' as const, text: 'Salir' }].map((t) => <span key={t.key + t.text}>{(t.key === 'salir' ? [pad ? 'Y' : 'V'] : pad ? [KEYS[t.key][1]] : KEYS[t.key][0]).map((k) => <kbd key={k}>{k}</kbd>)}{t.text}</span>)}</div>}
    </footer>
    <Mano etiqueta={c.etiqueta} />
  </div>;
}
