import { ReactNode, useState } from 'react';
import { useStore } from '../core/store';
import { BARRIOS, DA_EQUIPO, GRADOS, LEVELS, NAMES, NEGOCIO_IDS, ObraId, OBRAS, obrasDe, PersonId, precioObra, PROPERTIES, PROPERTY_IDS, PropertyId } from '../org/catalog';
import { Act, cuentas, cuesta, deny, euro, has, isMirror, levelOf, obra, org, OrgState, precioLocal, presentado, vale, why } from '../org/org';
import { MUEBLES } from '../org/muebles';
import { ARTICULOS, CONFIANZA, deTienda, esProv, PROV, TIENDA_IDS, TIENDAS_, TiendaId, busca, tramo } from '../org/tiendas';
import { SITIOS, TIENDAS } from '../play/mundo/Plano';
import { cara, cosa, foto, Glyph, I } from './marks';
import type { Nav } from './Phone';

const useOrg = () => useStore(org, (s) => s) as OrgState;
/** Un botón que dice por qué no, cuando no. */
const Hacer = ({ nav, a, children }: { nav: Nav; a: Act; children: ReactNode }) => { const s = useOrg(), d = deny(a, s); return <button className="go small" aria-disabled={!!d} onClick={() => nav.act(a)}>{d ? why[d] : children}</button>; };
const Ir = ({ nav, p, name, t = 'Ir a verlo' }: { nav: Nav; p: [number, number]; name: string; t?: string }) => <button className="link" onClick={() => { nav.game.shoot?.marca({ p: [p[0], 1.9, p[1]], name }); nav.game.shoot?.phone(false); }}>{t}</button>;
const Cierre = ({ level }: { level: number }) => <span className="cierre"><Glyph>{I.candado}</Glyph>{LEVELS[level].name}</span>;

// ------------------------------------------------------------------ tiendas
const OTRAS = ['bruno', 'leandro', 'tono', 'amparo', 'salva', 'samir', 'marga'] as PersonId[];
export function Tiendas({ nav }: { nav: Nav }) {
  const s = useOrg(), fila = (k: TiendaId) => { const T = TIENDAS_[k], ya = !esProv(k) || presentado(k, s), P = esProv(k) ? s.prov[k] : null; return <li key={k}><button aria-disabled={!ya} onClick={() => ya && nav.go({ app: 'tiendas', id: k })}>{ya ? <img src={cara(T.quien)} alt="" /> : <span className="hueco"><Glyph>{I.candado}</Glyph></span>}<span><b>{ya ? T.name : 'Sin contacto'}</b><small>{ya ? `${T.sub}, ${T.barrio}` : `${NAMES[PROV[k as 'olmeda'].via[0]].name} conoce a alguien`}</small></span>{P?.oferta && P.oferta.hasta >= s.day && <em>Oferta</em>}</button></li>; };
  return <><h4>Abiertas al público</h4><ul className="rows">{TIENDA_IDS.filter((k) => !esProv(k)).map(fila)}{OTRAS.map((id) => { const t = TIENDAS.find((q) => q.id === id)!; return <li key={id}><button onClick={() => { nav.game.shoot?.marca({ p: [t.p[0], 1.9, t.p[1]], name: t.name }); nav.game.shoot?.phone(false); }}><img src={cara(id)} alt="" /><span><b>{t.name}</b><small>{NAMES[id].name}</small></span></button></li>; })}</ul><h4>Proveedores</h4><ul className="rows">{TIENDA_IDS.filter(esProv).map(fila)}</ul></>;
}
export function FichaTienda({ nav, id }: { nav: Nav; id: TiendaId }) {
  const s = useOrg(), T = TIENDAS_[id], P = esProv(id) ? s.prov[id] : null, L = levelOf(s.rep), todo = deTienda(id), at = TIENDAS.find((q) => q.id === T.quien)!, of = P?.oferta && P.oferta.hasta >= s.day ? ARTICULOS[P.oferta.id] : null, abiertos = todo.filter((a) => a.level <= L && (!P || a.conf <= P.conf)).length;
  return <><p className="cabecera"><img src={cara(T.quien)} alt="" /><span><b>{NAMES[T.quien].name}</b><small>{T.tipo}, {T.barrio}</small></span></p><h3>{T.name}</h3><p>{T.text}</p>
    {P && <section className="fianza"><p>{CONFIANZA(P.conf)}<small>{P.compras ? `${P.compras} compras, ${euro(P.total)}` : 'Sin compras todavía'}</small></p><i className="barra"><u style={{ width: Math.max(2, P.conf) + '%' }} /></i><small>{tramo(P.conf) > 2 ? 'Te guarda lo mejor' : 'Comprando se gana confianza y se abren artículos'}</small></section>}
    {of && <p className="who">Hoy, {of.name}<small>{euro(cuesta(of.id, s))}</small></p>}{id === 'empeno' && <p className="who">Hoy busca<small>{busca(s.day)}</small></p>}
    <h4>{id === 'empeno' ? 'Mercancía distinta cada día' : 'Lo que tiene'}{id !== 'empeno' && <small>{abiertos} de {todo.length}</small>}</h4>{id !== 'empeno' && <ul className="secc">{T.cats.map((c) => <li key={c}>{c}<small>{todo.filter((a) => a.cat === c).length}</small></li>)}</ul>}
    <div className="act"><button className="go" onClick={() => { nav.game.shoot?.marca({ p: [at.p[0], 1.9, at.p[1]], name: T.name }); nav.game.shoot?.phone(false); }}>Cómo llegar</button></div></>;
}

// ------------------------------------------------------------------ propiedades
export function Propiedades({ nav }: { nav: Nav }) {
  const s = useOrg(), L = levelOf(s.rep), nave = s.base === 'warehouse', mias = PROPERTY_IDS.filter((p) => has(p, s)); const [todo, set] = useState(!mias.length); const lista = todo ? PROPERTY_IDS.filter((p) => !has(p, s)) : mias;
  const fila = (p: PropertyId) => { const P = PROPERTIES[p], mine = has(p, s), n = precioLocal(p, s); return <li key={p}><button onClick={() => nav.go({ app: NEGOCIO_IDS.includes(p) && mine ? 'negocios' : 'propiedades', id: p })}><img src={foto(P.photo)} alt="" loading="lazy" /><span><b>{P.name}</b><small>{P.uso}, {BARRIOS[P.barrio].name}, {P.m2} m²</small></span>{mine ? <em>{P.gana ? `${euro(cuentas(p, s).neto)} al día` : 'Tuyo'}</em> : L < P.level ? <Cierre level={P.level} /> : <em>{euro(n)}</em>}</button></li>; };
  return <><div className="chips" role="group"><button aria-pressed={!todo} onClick={() => set(false)}>Tuyas</button><button aria-pressed={todo} onClick={() => set(true)}>En venta</button></div>
    {!todo && <ul className="fincas"><li><button aria-disabled={!nave || isMirror()} onClick={() => nave && !isMirror() && nav.game.shoot?.mudar('trastienda')}><img src={foto('trastienda')} alt="" /><span><b>La trastienda</b><small>{nave ? 'Trasladarse aquí' : 'Tu base'}</small></span></button></li></ul>}
    {[1, 2, 3, 4, 5].map((g) => { const Q = lista.filter((p) => PROPERTIES[p].grado === g); return Q.length ? <div key={g}><h4>{GRADOS[g]}</h4><ul className="fincas">{Q.map(fila)}</ul></div> : null; })}{todo && !lista.length && <p className="vacio">No queda nada en venta en Villagrís.</p>}</>;
}
function Obras({ nav, p }: { nav: Nav; p: PropertyId }) {
  const s = useOrg(), L = obrasDe(p); if (!L.length) return null; const da = (o: ObraId) => (o === 'equipo' ? DA_EQUIPO[PROPERTIES[p].uso] ?? OBRAS[o].da : OBRAS[o].da);
  return <><h4>Mejoras</h4><ul className="obras">{L.map((o) => <li key={o}><span><b>{OBRAS[o].name}</b><small>{da(o)}</small></span>{obra(p, o, s) ? <span className="own">Hecha</span> : <Hacer nav={nav} a={{ t: 'obra', p, o }}>{euro(precioObra(p, o))}</Hacer>}</li>)}</ul></>;
}
function Vender({ nav, p }: { nav: Nav; p: PropertyId }) {
  const s = useOrg(), [seguro, set] = useState(false), d = deny({ t: 'venderlocal', id: p }, s), n = vale(p, s); if (PROPERTIES[p].uso === 'Reforma') return null;
  return <button className="link venta" aria-disabled={!!d} onClick={() => { if (d) return; if (!seguro) return set(true); if (nav.act({ t: 'venderlocal', id: p })) nav.back(); }}>{d === 'lleno' ? 'Vacía antes lo que guarda' : d === 'local' ? 'Saca antes los coches' : d ? 'Ahora no se puede vender' : seguro ? `¿Seguro? Te dan ${euro(n)}` : `Venderlo por ${euro(n)}`}</button>;
}
export function FichaLocal({ nav, id: p }: { nav: Nav; id: PropertyId }) {
  const s = useOrg(), P = PROPERTIES[p], mine = has(p, s), L = levelOf(s.rep), n = precioLocal(p, s), at = SITIOS[p], sh = nav.game.shoot, aqui = sh?.mundo?.com.aqui === p, suyos = s.muebles.filter((m) => m.b === p), sueltos = s.muebles.filter((m) => !m.b);
  return <><img className="vista" src={foto(P.photo)} alt="" /><p className="who">{GRADOS[P.grado]}<small>{BARRIOS[P.barrio].name}</small></p><h3>{P.name}</h3><p>{P.text}</p><dl className="facts"><div><dt>Superficie</dt><dd>{P.m2} m²</dd></div><div><dt>Gastos</dt><dd>{euro(P.rent)} al día</dd></div>{!!P.plazas && <div><dt>Coches</dt><dd>{P.plazas} {P.plazas > 1 ? 'plazas' : 'plaza'}</dd></div>}{!!P.cabe && <div><dt>Guarda</dt><dd>{P.cabe + (obra(p, 'almacen', s) ? 20 : 0)} unidades</dd></div>}</dl><p className="rasgos">{P.rasgos.join(', ')}.</p><p className="gives">{P.gives}.</p>
    {mine ? <>{p === 'nave' && s.base !== 'warehouse' && !isMirror() && <div className="act"><button className="go" onClick={() => sh?.mudar('warehouse')}>Trasladarse aquí</button></div>}<Obras nav={nav} p={p} />
      {P.dentro && <><h4>Dentro<small>{suyos.length ? `${suyos.length} ${suyos.length > 1 ? 'muebles' : 'mueble'}` : 'Sin amueblar'}</small></h4>{!aqui ? <p className="nota">Para colocar cosas hay que estar allí.</p> : !suyos.length && !sueltos.length ? <p className="nota">Lo que compres en Raíz y Metal, en Empeños Toral o en la tienda del móvil se coloca aquí.</p> : null}<ul className="estante mios">{[...(aqui ? sueltos : []), ...suyos].slice(0, 40).map((m) => <li key={m.id}><img src={cosa('m_' + m.k)} alt="" loading="lazy" /><div><b>{MUEBLES[m.k].name}</b><small>{m.b ? 'Colocado' : 'Embalado'}</small></div>{aqui && <button className="go small" onClick={() => sh?.coloca(m.id)}>{m.b ? 'Mover' : 'Colocar'}</button>}</li>)}</ul></>}
      {at && !aqui && <Ir nav={nav} p={at} name={P.name} t="Cómo llegar" />}<Vender nav={nav} p={p} /></>
      : <div className="act buy">{L < P.level ? <Cierre level={P.level} /> : <Hacer nav={nav} a={{ t: 'local', id: p }}>Comprar</Hacer>}<b>{n < P.price && <s>{euro(P.price)}</s>}{euro(n)}</b>{at && <Ir nav={nav} p={at} name={P.name} t={P.dentro ? 'Visitarlo' : 'Ir a verlo'} />}</div>}</>;
}

// ------------------------------------------------------------------ negocios
const GENTE = ['Mínima', 'Justa', 'Completa'], PRECIO = ['Bajos', 'Normales', 'Altos'];
export function Negocios({ nav }: { nav: Nav }) {
  const s = useOrg(), mios = NEGOCIO_IDS.filter((p) => has(p, s)), neto = mios.reduce((a, p) => a + cuentas(p, s).neto, 0), otros = NEGOCIO_IDS.filter((p) => !has(p, s));
  return <>{mios.length ? <><section className="neto"><b className={neto < 0 ? 'hot' : ''}>{euro(neto)}</b><small>al día, entre {mios.length === 1 ? 'un negocio' : `${mios.length} negocios`}</small></section><ul className="fincas">{mios.map((p) => { const c = cuentas(p, s), n = s.neg[p]; return <li key={p}><button onClick={() => nav.go({ app: 'negocios', id: p })}><img src={foto(PROPERTIES[p].photo)} alt="" /><span><b>{PROPERTIES[p].name}</b><small>{n?.abierto === false ? 'Cerrado' : `Reputación ${Math.round(n?.rep ?? 50)}`}</small></span><em className={c.neto < 0 ? 'hot' : ''}>{euro(c.neto)}</em></button></li>; })}</ul></> : <p className="vacio">Todavía no tienes ningún negocio.</p>}
    {!!otros.length && <><h4>Se traspasan</h4><ul className="fincas">{otros.map((p) => <li key={p}><button onClick={() => nav.go({ app: 'propiedades', id: p })}><img src={foto(PROPERTIES[p].photo)} alt="" /><span><b>{PROPERTIES[p].name}</b><small>Unos {euro(PROPERTIES[p].gana)} al día</small></span>{levelOf(s.rep) < PROPERTIES[p].level ? <Cierre level={PROPERTIES[p].level} /> : <em>{euro(precioLocal(p, s))}</em>}</button></li>)}</ul></>}</>;
}
export function FichaNegocio({ nav, id: p }: { nav: Nav; id: PropertyId }) {
  const s = useOrg(), P = PROPERTIES[p], n = s.neg[p], c = cuentas(p, s), at = SITIOS[p]; if (!has(p, s) || !n) return <FichaLocal nav={nav} id={p} />; const top = Math.max(20, ...n.hist.map(Math.abs)), q = (k: 'gente' | 'precio', v: number) => nav.act({ t: 'negocio', p, q: k, v });
  return <><img className="vista" src={foto(P.photo)} alt="" /><h3>{P.name}</h3><p>{BARRIOS[P.barrio].name}. Abierto hace {s.day - n.desde || 'menos de un'} {s.day - n.desde > 1 ? 'días' : 'día'}, {euro(n.total)} en caja desde entonces.</p>
    <section className="fianza"><p>Reputación<small>{Math.round(n.rep)}</small></p><i className="barra"><u style={{ width: n.rep + '%' }} /></i></section>
    <h4>Cada día</h4><dl className="balance"><div><dt>Caja</dt><dd>{euro(c.caja)}</dd></div><div><dt>Sueldos</dt><dd>{euro(-c.sueldos)}</dd></div><div><dt>Gastos</dt><dd>{euro(-c.gastos)}</dd></div><div className={'suma' + (c.neto < 0 ? ' hot' : '')}><dt>Queda</dt><dd>{euro(c.neto)}</dd></div></dl>
    {n.hist.length > 1 && <ol className="historia" aria-label="Resultado de los últimos días">{n.hist.map((v, i) => <li key={i} title={euro(v)} className={v < 0 ? 'baja' : ''}><i style={{ height: Math.max(6, (Math.abs(v) / top) * 100) + '%' }} /></li>)}</ol>}
    <h4>Persiana</h4><div className="chips" role="group"><button aria-pressed={n.abierto} onClick={() => nav.act({ t: 'negocio', p, q: 'abierto', v: 1 })}>Abierto</button><button aria-pressed={!n.abierto} onClick={() => nav.act({ t: 'negocio', p, q: 'abierto', v: 0 })}>Cerrado</button></div>
    <h4>Plantilla</h4><div className="chips" role="group">{GENTE.map((t, v) => <button key={t} aria-pressed={n.gente === v} onClick={() => q('gente', v)}>{t}</button>)}</div>
    <h4>Precios</h4><div className="chips" role="group">{PRECIO.map((t, v) => <button key={t} aria-pressed={n.precio === v} onClick={() => q('precio', v)}>{t}</button>)}</div>
    <p className="nota">{n.precio === 2 && n.gente < 2 ? 'Caro y con poca gente: la reputación bajará.' : n.precio === 0 ? 'Barato se llena, y la reputación sube.' : n.gente === 2 ? 'Bien atendido, la gente vuelve.' : n.gente === 0 ? 'Con tan poca gente, se hacen colas.' : 'Así se mantiene, sin más.'}</p><Obras nav={nav} p={p} />{at && <Ir nav={nav} p={at} name={P.name} t="Cómo llegar" />}<Vender nav={nav} p={p} /></>;
}

