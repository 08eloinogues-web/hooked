// Pantallas de personalización y de la cabaña.
import htm from '../vendor/htm.module.js';
import { GROUPS, partOf, owns, hexOf, COLORS, TANK, TROPHIES, PHOTOS, caughtList, bestFish, nameOf } from './style.js';
import { RARITY, speciesById, SPECIES } from './data.js';
import { VARIANTS, splitFish } from './variants.js';

export const makeHome = ({ I, Head, Tabs, Thumb, Wallet, Price, Seg, kg, cm }) => {
  const { createElement, useState, useEffect } = window.React, html = htm.bind(createElement), deny = (app, s, o) => { app.audio.play('deny'); app.store.toast(s.coins < o.coins ? 'Te faltan monedas' : 'Te faltan gemas', 'bad'); };
  // Opciones de una pieza: lo que ya es tuyo se pone al tocarlo; lo demás se prueba antes de comprar.
  const Part = ({ app, s, p, tr, setTr }) => { const cur = s.style[p.k] || 0, val = tr?.k === p.k ? tr.i : cur, set = (k, i) => { if (app.store.dress(k, i)) app.audio.play('ui'); }, Sw = ({ k, list }) => html`<div class="pal" role="group" aria-label=${`Color de ${p.name.toLowerCase()}`}>${list.map(([n, c], i) => html`<button key=${i} title=${n} aria-label=${n} aria-pressed=${(s.style[k] || 0) === i} class=${(s.style[k] || 0) === i ? 'on' : ''} style=${c ? { background: c } : {}} onClick=${() => set(k, i)}>${c ? null : 'Serie'}</button>`)}</div>`;
    return html`<section class="part"><h4>${p.name}</h4>${p.colors ? html`<${Sw} k=${p.k} list=${p.colors}/>` : html`<div class="ops">${p.opts.map((o, i) => { const own = owns(s, p.k, i); return html`<button key=${i} aria-pressed=${val === i} class=${'op' + (cur === i ? ' on' : '') + (val === i && cur !== i ? ' try' : '')} onClick=${() => { if (own) { setTr(null); set(p.k, i); } else { app.audio.play('ui'); setTr({ k: p.k, i }); } }}><b>${o.name}</b>${own ? null : html`<small><${Price} c=${o.coins} g=${o.gems}/></small>`}</button>`; })}</div>${p.color && val ? html`<${Sw} k=${p.color} list=${COLORS}/>` : null}`}</section>`; };
  const Buy = ({ app, s, tr, setTr }) => { const p = partOf[tr.k], o = p.opts[tr.i]; return html`<div class="info buy"><div><small>Probando · ${p.name}</small><h3>${o.name}</h3></div><div class="act"><button class="btn" onClick=${() => { app.audio.play('back'); setTr(null); }}>Dejarlo</button><button class="btn go" onClick=${() => { if (app.store.buyPart(tr.k, tr.i)) { app.audio.play('buy'); setTr(null); } else deny(app, s, o); }}>Comprar <${Price} c=${o.coins} g=${o.gems}/></button></div></div>`; };

  function Estilo({ app, s }) {
    const [g, setG] = useState(app.param || 'persona'), [tr, setTr] = useState(null), st = tr ? { ...s.style, [tr.k]: tr.i } : s.style, key = JSON.stringify(st);
    useEffect(() => { app.view3d('look', g, '#2ee6a6', { power: .35, style: st, equip: s.equip, av: s.avatar }); }, [g, key]);
    return html`<div class="scr eq sty"><${Head} app=${app} t="Personalizar"><${Wallet} s=${s}/></${Head}><${Tabs} v=${g} set=${x => { setTr(null); setG(x); }} list=${[['persona', 'Personaje', 'user'], ['barca', 'Barca', 'boat'], ['cana', 'Caña', 'rod']]}/>
    <div class="scroll">${GROUPS[g].filter(p => p.k !== 'ba' || !st.se).map(p => html`<${Part} key=${p.k} app=${app} s=${s} p=${p} tr=${tr} setTr=${setTr}/>`)}<p class="hint">${{ persona: 'Tus amigos te verán así en su barca.', barca: 'Es la barca de tu muelle y la que llevas cuando juegas con amigos.', cana: 'El diseño se aplica a la caña que lleves equipada. No cambia su fuerza.' }[g]}</p></div>
    <div class="det">${tr ? html`<${Buy} app=${app} s=${s} tr=${tr} setTr=${setTr}/>` : null}</div></div>`;
  }

  const Card = ({ app, s, id, on, onClick, n }) => { const [b, v] = splitFish(id), c = v ? VARIANTS[v].color : RARITY[speciesById[b].rarity].color; return html`<button class=${'fc' + (on ? ' on' : '')} aria-pressed=${!!on} style=${{ '--c': c }} onClick=${onClick}><${Thumb} app=${app} k="fish" id=${id}/>${n ? html`<i class="new">${n}</i>` : null}<span>${nameOf(id)}</span></button>`; };
  function Cabana({ app, s }) {
    const [v, setV] = useState(app.param || 'salon'), [slot, setSlot] = useState(0), [tr, setTr] = useState(null), st = tr ? { ...s.style, [tr.k]: tr.i } : s.style, all = bestSort(s), n = caughtList(s).length, cap = TANK[st.ca_q || 0], C = s.casa, T = s.stats;
    useEffect(() => { app.room(v === 'casa' ? 'salon' : v, v !== 'salon', st); }, [v, JSON.stringify(st), JSON.stringify(C), n]);
    useEffect(() => { if (tr) app.focusRoom(['ca_q', 'ca_d'].includes(tr.k) ? 'aq' : 'salon'); }, [tr]);
    const go = x => { app.audio.play('ui'); setTr(null); setSlot(0); setV(x); }, pin = (list, id) => { app.audio.play('ui'); app.store.house(list, slot, id); }, none = html`<p class="hint">Todavía no has pescado nada. Sal al lago y vuelve con tu primera captura.</p>`;
    const Slots = ({ list, n: N, word }) => html`<div class="slots" role="group" aria-label=${word}>${Array.from({ length: N }, (_, i) => html`<button key=${i} aria-pressed=${slot === i} class=${slot === i ? 'on' : ''} onClick=${() => { app.audio.play('ui'); setSlot(i); }}><b>${i + 1}</b><small>${C[list][i] ? nameOf(C[list][i]) : 'Automático'}</small></button>`)}</div>`;
    const pick = (list, N, word) => html`<${Slots} list=${list} n=${N} word=${word}/><button class="btn" disabled=${!C[list][slot]} onClick=${() => pin(list, null)}>Dejar en automático</button><div class="fg">${all.map(id => html`<${Card} key=${id} app=${app} s=${s} id=${id} on=${C[list][slot] === id} onClick=${() => pin(list, id)}/>`)}</div>`;
    const body = { tro: () => html`<h3>Sala de trofeos</h3><div class="spec"><div><small>Récord de peso</small>${kg(T.maxKg)}</div><div><small>Legendarios</small>${T.legend}</div><div><small>Míticos</small>${T.myth}</div><div><small>Especies</small>${Object.keys(s.fish).length}/${SPECIES.length}</div><div><small>Extraordinarios</small>${Object.keys(s.vars).length}</div><div><small>Mejor racha</small>${T.bestStreak}</div></div><p>Elige un hueco y el pez que quieres colgar. En automático se cuelga tu mejor captura.</p>${n ? pick('tro', TROPHIES, 'Huecos de trofeo') : none}`,
      fot: () => html`<h3>Fotografías</h3><p>Cada foto recuerda dónde pescaste esa especie y cuándo fue la primera vez.</p>${n ? pick('fot', PHOTOS, 'Marcos') : none}`,
      aq: () => html`<h3>Tu acuario <small>${C.aq.length} de ${cap}</small></h3><p>Toca un pez para meterlo o sacarlo.${cap < 10 ? ' En Decorar puedes comprar un acuario más grande.' : ''}</p>${n ? html`<div class="fg">${all.map(id => html`<${Card} key=${id} app=${app} s=${s} id=${id} on=${C.aq.includes(id)} n=${C.aq.includes(id) ? 'Dentro' : ''} onClick=${() => { if (!C.aq.includes(id) && C.aq.length >= cap) { app.audio.play('deny'); app.store.toast('El acuario está lleno: saca un pez antes', 'bad'); return; } app.audio.play('ui'); app.store.house('aq', 0, id); }}/>`)}</div>` : none}`,
      casa: () => html`${tr ? html`<${Buy} app=${app} s=${s} tr=${tr} setTr=${setTr}/>` : html`<h3>Decorar</h3>`}${GROUPS.casa.map(p => html`<${Part} key=${p.k} app=${app} s=${s} p=${p} tr=${tr} setTr=${setTr}/>`)}` }[v];
    return html`<div class=${'scr cab' + (v === 'salon' ? ' open' : '')}><${Head} app=${app} t="Mi cabaña"><${Wallet} s=${s}/></${Head}><div class="cabt"><${Seg} v=${v} set=${go} list=${[['salon', 'Salón'], ['tro', 'Trofeos'], ['fot', 'Fotos'], ['aq', 'Acuario'], ['casa', 'Decorar']]}/>${v === 'salon' ? html`<p class="hint">Arrastra para mirar alrededor</p>` : null}</div>${body ? html`<div class="cabp scroll" key=${v}>${body()}</div>` : null}</div>`;
  }
  const bestSort = s => bestFish(s, 999, true);
  return { Estilo, Cabana };
};
