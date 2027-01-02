/** Lo que sabes de las organizaciones y lo que la policía sabe de ti, en el móvil. */
import { useStore } from '../core/store';
import { ui } from '../game/state';
import { BARRIO_IDS, BARRIOS, NAMES, type PersonId } from '../org/catalog';
import { clock, org } from '../org/org';
import { BANDA_IDS, type BandaId, BANDAS, FAENAS } from '../org/hampa';
import { abandona, acepta, INC_T, LAZO_T, lazoB, NIVEL_LEY, pasoT, rehusa, textoT, TRATO_B } from '../org/bandas';
import { Layer } from './App';
import type { Nav } from './Phone';
import { cara, cosa, euro } from './marks';

const TRAZO: Record<BandaId, string> = { salitre: 'M12 6.200a1.700 1.700 0 1 0 0-3.400 1.700 1.700 0 0 0 0 3.400Zm0 0V20M8.500 9.500h7M4.500 13.500c.6 4 3.400 6.500 7.500 6.500s6.900-2.500 7.500-6.500', novena: 'M6 5v13M10.500 5l8 13M18.500 5l-8 13M4 21h16', orvalle: 'M12 10.500a3.700 3.700 0 1 0 0-7.500 3.700 3.700 0 0 0 0 7.500Zm0 0V21m0-.5h4m-4-3.500h3' };
export const Emblema = ({ b }: { b: BandaId }) => <svg className="emblema" viewBox="0 0 24 24" style={{ ['--b' as string]: BANDAS[b].color }} aria-hidden><path d={TRAZO[b]} /></svg>;
const signo = (v: number) => (v > 0 ? 'sube' : v < 0 ? 'baja' : '');
function Encargo({ nav }: { nav: Nav }) {
  const t = useStore(org, (s) => s.hampa.trabajo), day = useStore(org, (s) => s.day); if (!t) return null;
  return <section className="faena"><header><Emblema b={t.b} /><div><b>{FAENAS[t.k].name}</b><small>{NAMES[t.who].name}. {t.hasta <= day ? 'Hasta esta noche' : 'Hasta mañana'}</small></div><em>{euro(t.paga)}</em></header><p>{textoT(t)}</p><p className="paso">{pasoT(t)}</p><div className="act buy"><button className="go small" onClick={() => { nav.game.shoot?.mundo?.bandas?.marca(); nav.game.shoot?.phone(false); }}>Marcar en el mapa</button><button className="link" onClick={() => { abandona(); nav.game.shoot?.mundo?.bandas?.quitaBulto(); nav.game.audio.ui('back'); }}>Dejarlo</button></div></section>;
}
export function Hampa({ nav }: { nav: Nav }) {
  const s = useStore(org, (v) => v), h = s.hampa, L = h.ley;
  return <div className="hampa"><Encargo nav={nav} />
    {!h.trabajo && h.ofertas.filter((o) => h.b[o.b].sabe).map((o) => <section key={o.n} className="faena"><header><Emblema b={o.b} /><div><b>{FAENAS[o.k].name}</b><small>De parte de {NAMES[o.who].name}</small></div><em>{euro(o.paga)}</em></header><p>{textoT(o)}</p><div className="act buy"><button className="go small" onClick={() => { acepta(o); nav.game.audio.sting('message'); }}>Aceptar</button><button className="link" onClick={() => { rehusa(o); nav.game.audio.ui('back'); }}>No me interesa</button></div></section>)}
    <ul className="casas">{BANDA_IDS.map((b) => { const q = h.b[b], sabe = q.sabe; return <li key={b}><button onClick={() => nav.go({ app: 'bandas', id: b })}><Emblema b={b} /><span><b>{BANDAS[b].name}</b><small>{sabe ? TRATO_B(b) : `Se les ve por ${BARRIOS[BANDAS[b].casa].name}`}</small></span><i className="trato" title="Relación"><u style={{ left: 50 + q.rel / 2 + '%' }} /></i></button></li>; })}</ul>
    <h4>Entre ellas</h4><ul className="extra">{([['salitre', 'novena'], ['salitre', 'orvalle'], ['novena', 'orvalle']] as [BandaId, BandaId][]).map(([a, b]) => <li key={a + b}><span>{BANDAS[a].corto} y {BANDAS[b].corto}</span><em>{LAZO_T(lazoB(a, b))}</em></li>)}</ul>
    {!!Object.keys(h.clientes).length && <><h4>Clientes en disputa</h4><div className="disputa">{(Object.entries(h.clientes) as [PersonId, { b: BandaId; e: string }][]).map(([id, c]) => <button key={id} onClick={() => { nav.game.shoot?.marca({ id, name: NAMES[id].name }); nav.game.shoot?.phone(false); }}><img src={cara(id)} alt="" /><span><b>{NAMES[id].name}</b><small>{c.e === 'perdido' ? `Ahora compra a ${BANDAS[c.b].name}` : `${BANDAS[c.b].name} le ha hecho una oferta`}</small></span></button>)}</div></>}
    <h4>La policía</h4><div className="leyes"><p><b>{NIVEL_LEY()}</b><small>{L.det ? `${L.det === 1 ? 'Una detención' : `${L.det} detenciones`}, la última el día ${L.ult}` : 'Sin detenciones'}</small></p><i className="aten"><u style={{ width: Math.min(100, s.heat) + '%' }} /></i>{!!L.caras.length && <div className="conocen"><small>Te conocen la cara</small>{L.caras.map((c) => <img key={c} src={cara(c)} alt={NAMES[c].name} title={NAMES[c].name} />)}</div>}</div>
    {!!L.inc.length && <ol className="partes">{L.inc.slice(0, 6).map((i, k) => <li key={k}><time>Día {i.d}, {clock(i.m)}</time><span>{INC_T[i.k]}<small>{i.l[0].toUpperCase() + i.l.slice(1)}</small></span></li>)}</ol>}
    {!!h.su.length && <><h4>Lo último en la calle</h4><ol className="partes">{h.su.slice(0, 7).map((i, k) => <li key={k}><time>Día {i.d}, {clock(i.m)}</time><span>{i.t}</span></li>)}</ol></>}</div>;
}
export function Casa({ nav, id }: { nav: Nav; id: BandaId }) {
  const h = useStore(org, (s) => s.hampa), B = BANDAS[id], q = h.b[id]; if (!B) return null;
  return <div className="hampa casa" style={{ ['--b' as string]: B.color }}><div className="escudo"><Emblema b={id} /><div><h3>{B.name}</h3><small>{B.gremio}</small></div></div><p>{B.text}</p><p className="modo">{B.modo}</p>
    <ul className="extra"><li><span>Contigo</span><em>{TRATO_B(id)}</em></li><li><span>Confianza</span><em>{q.conf >= 60 ? 'Mucha' : q.conf >= 25 ? 'Alguna' : 'Poca'}</em></li><li><span>Encargos cumplidos</span><em>{q.hechos}{q.rotos ? `, ${q.rotos} a medias` : ''}</em></li><li><span>Recursos</span><em>{q.caja > 6000 ? 'Les sobra' : q.caja > 2500 ? 'Van bien' : 'Van justos'}</em></li>{q.tregua > org.get().day && <li><span>Acuerdo</span><em>Hasta el día {q.tregua}</em></li>}</ul>
    <h4>Su gente</h4><div className="miembros">{B.gente.map((g) => <button key={g} onClick={() => { nav.game.shoot?.marca({ id: g, name: NAMES[g].name }); nav.game.shoot?.phone(false); }}><img src={cara(g)} alt="" /><b>{NAMES[g].name}</b><small>{NAMES[g].nick}</small></button>)}</div>
    <h4>Dónde mandan</h4><ul className="zonas">{BARRIO_IDS.filter((z) => q.inf[z] > 1).sort((a, b) => q.inf[b] - q.inf[a]).map((z) => <li key={z}><span>{BARRIOS[z].name}</span><i><u style={{ width: q.inf[z] + '%' }} /></i></li>)}</ul><p className="vacio">Se reúnen en {B.nombreSede}.</p>
    {!!q.mem.length && <><h4>De ti recuerdan</h4><ol className="partes">{q.mem.slice(0, 6).map((m, i) => <li key={i} className={signo(m.v)}><time>Día {m.d}</time><span>{m.t}</span></li>)}</ol></>}
    <button className="go" onClick={() => { nav.game.shoot?.marca({ p: [B.sede[0], 1.6, B.sede[1]], name: B.nombreSede }); nav.game.shoot?.phone(false); }}>Ir a {B.nombreSede}</button></div>;
}
/** El papel que te dan al salir. */
export function Parte() {
  const p = useStore(ui, (s) => s.parte); return <Layer on={!!p} className="capa-recibo capa-parte"><div className="recibo parte">{p && <><header><b>COMISARÍA DE VILLAGRÍS</b><span>Diligencia de salida</span><span>Detención en {p.lugar}</span></header><ul><li><span>Efectivo intervenido</span><i>{euro(p.dinero)}</i></li></ul>{p.cosas.length ? <div className="intervenido">{p.cosas.map((c, i) => <figure key={i}><img src={cosa(c.img)} alt="" /><figcaption>{c.name}{c.n > 1 ? ` ×${c.n}` : ''}</figcaption></figure>)}</div> : <p className="nada"><span>Sin objetos intervenidos</span></p>}<footer><p><span>Dinero guardado en casa</span><i>{euro(p.guardado)}</i></p><p><span>Detenciones</span><i>{p.veces}</i></p></footer><small className="nota">Tus propiedades y lo que tienes guardado siguen siendo tuyos.</small></>}</div><div className="recibo-pie"><button data-first onClick={() => ui.set({ parte: null })}>Salir a la calle</button></div></Layer>;
}
