// Personajes con historia: quiénes son, qué cuentan y cómo avanza cada encargo. Solo reglas, sin 3D.
import { OBJ } from './market.js';

// go.k: busca (piezas en tierra), mar (balizas o redes desde la barca), lleva (entregar a otra persona), obj (objetos de la bolsa),
//       ver (avistamiento), tesoro (desenterrar uno), pesca (capturas) y leyenda (el pez de la Fosa).
export const PEOPLE = {
  farero: {
    name: 'Elías', of: 'el farero', isla: 'puerto', at: 'junto al faro de Puerto Calma', look: { go: 5, goc: 9, ch: 3, chc: 3, ba: 3, pe: 5, pa: 0, bo: 1 }, av: ['#f0bc28', '#d9a67e', '#b8bcc0', '#1c2f55'],
    steps: [
      { t: 'La lente rota', say: ['Buenas. Soy Elías y cuido este faro desde hace cincuenta años.', 'La última tormenta reventó la lente y los trozos rodaron ladera abajo. Sin ella, la luz no llega a ninguna parte.', '¿Me ayudas a encontrar los tres trozos? Brillan con el sol.'], go: { k: 'busca', id: 'lente', n: 3, on: ['puerto'], near: 'faro' }, q: 'Encuentra los trozos de la lente cerca del faro', wait: 'Los trozos de la lente no andan lejos. Busca cerca del faro.', end: ['¡Los tres! Con esto la dejo como nueva.', 'Tienes buen ojo. Eso, en el mar, vale más que una buena caña.'], coins: 200, gems: 0 },
      { t: 'Las balizas apagadas', say: ['El faro ya alumbra, pero las cuatro balizas que rodean la isla siguen a oscuras.', 'Hay que ir en barca y encenderlas una a una. Yo ya no estoy para esos trotes.'], go: { k: 'mar', id: 'baliza', n: 4, on: ['puerto'] }, q: 'Enciende las balizas alrededor de Puerto Calma', wait: 'Desde aquí arriba aún veo balizas apagadas. Rodea la isla con la barca.', end: ['Mira qué bonito: cuatro lucecitas, como antes.', 'Hacía años que ningún barco volvía a casa tan tranquilo.'], coins: 300, gems: 0 },
      { t: 'Una carta para Nora', say: ['En Isla Palma acampa Nora, una exploradora que pregunta por cosas viejas.', 'Llévale esta carta. Le cuento lo que vi una noche, hace cuarenta años.'], go: { k: 'lleva', to: 'exploradora' }, q: 'Lleva la carta a Nora, en Isla Palma', wait: 'Nora acampa en Isla Palma, cerca del embarcadero. No pierdas la carta.', end: ['¿Una carta de Elías? A ver…', '«La noche en que se apagó el faro, algo enorme dio tres vueltas a la isla». ¡Lo sabía!', 'Gracias por traerla. Si te gustan los misterios, tengo trabajo para ti.'], coins: 250, gems: 0 },
      { t: 'El cuaderno del faro', say: ['Aquella noche lo apunté todo en mi cuaderno, pero el viento me arrancó tres páginas.', 'Unos pescadores dicen haberlas visto en Las Raíces, enganchadas entre los mangles.'], go: { k: 'busca', id: 'pagina', n: 3, on: ['raices'] }, q: 'Recupera las páginas del cuaderno en Las Raíces', wait: 'Las páginas volaron hasta Las Raíces. Mira cerca de los mangles.', end: ['Aquí está mi letra: «Lomo como una roca, barbas blancas. Se marchó hacia el norte».', 'Bruno, el pescador, lo llama el Abuelo. Nadie le creyó nunca. Yo sí.', 'Cuéntale que tenemos la dirección: el norte.'], coins: 400, gems: 3, clue: 'Se marchó hacia el norte.' },
    ],
    bye: 'Buena mar. Cuando vuelvas de noche, busca mi luz.',
  },
  exploradora: {
    name: 'Nora', of: 'la exploradora', isla: 'palma', at: 'en su campamento de Isla Palma', look: { go: 3, ch: 1, chc: 13, ba: 1, pa: 1, pac: 12 }, av: ['#2f7d46', '#a06a44', '#2a1710', '#d8bd8a'],
    steps: [
      { t: 'Conchas de muestra', say: ['¡Hola! Soy Nora. Dibujo mapas de sitios que no salen en los mapas.', 'Estoy estudiando las playas y necesito tres conchas. Las hay en cualquier orilla.'], go: { k: 'obj', id: 'concha', n: 3 }, q: 'Trae tres conchas de las playas', wait: 'Necesito tres conchas. Pasea por la orilla de cualquier isla y las verás brillar.', end: ['Perfectas. Mira esta línea oscura: solo sale donde el agua es muy, muy profunda.', 'Aquí cerca hay un pozo en el mar que nadie ha dibujado.'], coins: 180, gems: 0 },
      { t: 'Los que saben el camino', say: ['Los delfines conocen cada corriente de estas islas.', 'Navega por mar abierto hasta que se acerquen a tu barca y fíjate en cómo se mueven.'], go: { k: 'ver', id: 'delfines' }, q: 'Navega con los delfines en mar abierto', wait: 'Los delfines aparecen lejos de la costa cuando la barca va rápida.', end: ['¿Y ninguno quiso ir hacia el norte? Lo que me imaginaba.', 'Allí abajo hay algo que les da respeto.'], coins: 250, gems: 0 },
      { t: 'Las piedras marcadas', say: ['He encontrado dibujos antiguos de tres piedras talladas, cada una en una isla.', 'Una en los Pinos, otra en Isla Nevada y otra en Isla Cristal. ¿Las buscas y me copias las marcas?'], go: { k: 'busca', id: 'piedra', n: 3, on: ['pinos', 'nevada', 'cristal'] }, q: 'Copia las marcas de las piedras en Pinos, Nevada y Cristal', wait: 'Faltan piedras: Isla de los Pinos, Isla Nevada e Isla Cristal. Suelen estar cerca del embarcadero.', end: ['A ver… un pez con barbas, dos montañas y una ola en medio.', 'Una montaña es de hielo y la otra echa fuego. ¡Está entre Isla Nevada y La Fragua!'], coins: 500, gems: 0 },
      { t: 'El sello del capitán', say: ['Un capitán encontró el pozo hace siglos y lo selló en un mapa del tesoro.', 'Desentierra un tesoro y tráeme lo que descubras. Toma, este mapa es para ti.'], go: { k: 'tesoro', n: 1 }, q: 'Desentierra un tesoro', wait: 'Sigue tu mapa del tesoro. Lo abres desde el pergamino, bajo el minimapa.', end: ['¡Lleva el mismo dibujo! La Fosa existe, entre la nieve y el fuego.', 'He marcado el sitio en tu mapa. Bruno tiene que saberlo.'], coins: 500, gems: 3, clue: 'La Fosa está entre Isla Nevada y La Fragua.' },
    ],
    bye: 'Todavía me quedan muchas islas por dibujar. ¡Nos vemos en el mar!',
  },
  pescador: {
    name: 'Bruno', of: 'el viejo pescador', isla: 'puerto', at: 'en la playa de Puerto Calma, junto al muelle', look: { go: 2, goc: 9, ch: 0, chc: 1, ba: 2, pe: 6, pa: 2, bo: 1 }, av: ['#7a2e24', '#c98d68', '#eef0f0', '#1c2f55'],
    steps: [
      { t: 'A ver esas manos', say: ['¿Otra cara nueva con caña? Me llamo Bruno. Llevo aquí desde antes que el muelle.', 'Tráeme tres capturas de estas aguas y te diré si sabes pescar o solo mojas el anzuelo.'], go: { k: 'pesca', n: 3 }, q: 'Pesca tres peces en el mundo libre', wait: 'Tres capturas, he dicho. En la orilla o en la barca, me da igual.', end: ['Mmm. No está mal. He visto cosas peores.', 'Yo también tuve buenas manos, hasta que se me escapó el más grande.'], coins: 150, gems: 0 },
      { t: 'Las redes perdidas', say: ['Aquel pez se llevó mis redes. Siguen flotando cerca de Las Raíces, después de tantos años.', 'Recógelas antes de que se enrede una tortuga. Son tres.'], go: { k: 'mar', id: 'red', n: 3, on: ['raices'] }, q: 'Recoge las redes perdidas en el mar de Las Raíces', wait: 'Las redes están en el agua, alrededor de Las Raíces. Ve con la barca.', end: ['Mira estos agujeros. ¿Ves algún diente? No. Las abrió de un cabezazo.', 'Lo llamo el Abuelo, porque ya era viejo cuando yo era joven.'], coins: 350, gems: 0 },
      { t: 'Un pez de verdad', say: ['Para el Abuelo hace falta aguantar un buen tirón.', 'Pesca uno de un kilo o más y ven a contármelo.'], go: { k: 'pesca', n: 1, kg: 1 }, q: 'Pesca un pez de un kilo o más en el mundo libre', wait: 'Ese no llega al kilo. Lanza más lejos y ten paciencia.', end: ['Eso ya es otra cosa. Se te nota en los hombros.', 'Ahora solo nos falta saber dónde se esconde.'], coins: 250, gems: 0 },
      { t: 'El Abuelo', need: ['farero', 'exploradora'], lock: 'Para encontrar al Abuelo necesito dos cosas: hacia dónde se fue y dónde se esconde. Pregunta a Elías, en el faro, y a Nora, en Isla Palma.', say: ['¿Al norte, entre la nieve y el fuego? Cuarenta años buscándolo al sur… ¡Seré burro!', 'Toma mi sedal trenzado. Lo guardaba para esta noche y aguanta lo que le eches.', 'Ve a la Fosa, para la barca y lanza. Si pica, no tengas prisa. Él nunca la tiene.'], go: { k: 'leyenda', n: 1 }, q: 'Pesca al Abuelo en la Fosa, entre Isla Nevada y La Fragua', wait: 'La Fosa está marcada en tu mapa. Para la barca justo encima y lanza.', end: ['Lo has visto. Lo has tenido en las manos…', 'Cuarenta años, y resulta que era verdad. Gracias. De corazón.', 'Quédate el sedal. A mí ya me basta con contarlo.'], coins: 3000, gems: 25 },
    ],
    bye: 'Ahora me creen todos. Hasta me invitan al café.',
  },
};
export const FOSA = { x: 118, z: -338, r: 24 };
export const THINGS = { lente: ['Trozo de la lente', 'Coger el trozo de lente'], pagina: ['Página del cuaderno', 'Coger la página'], piedra: ['Piedra marcada', 'Copiar las marcas'], baliza: ['Baliza', 'Encender la baliza'], red: ['Red perdida', 'Recoger la red'] };

const isObj = o => o && typeof o === 'object' && !Array.isArray(o), int = (x, a, b) => Math.max(a, Math.min(b, Math.floor(+x || 0)));
export const freshTales = () => ({ his: {}, sig: 'farero' });
export function cleanTales(r) {
  const o = freshTales(); if (!isObj(r)) return o; if (isObj(r.his)) for (const k in PEOPLE) { const q = r.his[k]; if (!isObj(q)) continue; const S = PEOPLE[k].steps, i = int(q.i, 0, S.length), n = S[i]?.go.n || 1; o.his[k] = { i, on: i < S.length && !!q.on, n: i < S.length ? int(q.n, 0, n) : 0, g: Array.isArray(q.g) && i < S.length ? [...new Set(q.g.filter(x => Number.isInteger(x) && x >= 0 && x < n))] : [] }; }
  if (Object.hasOwn(PEOPLE, r.sig)) o.sig = r.sig; return o;
}
export const Tales = {
  of(s, w) { return s.libre.his[w] || { i: 0, on: false, n: 0, g: [] }; },
  step(s, w) { return PEOPLE[w].steps[this.of(s, w).i] || null; },
  // nuevo: tiene algo que pedir · curso: en marcha · listo: se puede entregar · espera: faltan otras historias · fin
  state(s, w) { const q = this.of(s, w), p = this.step(s, w); if (!p) return 'fin'; if (!q.on) return (p.need || []).every(k => this.state(s, k) === 'fin') ? 'nuevo' : 'espera'; return this.done(s, w) ? 'listo' : 'curso'; },
  count(s, w) { const q = this.of(s, w), g = this.step(s, w)?.go; if (!g) return [0, 0]; const n = g.n || 1; return [Math.min(n, g.k === 'obj' ? s.libre.bolsa[g.id] || 0 : ['busca', 'mar'].includes(g.k) ? q.g.length : q.n), n]; },
  done(s, w) { const g = this.step(s, w)?.go; if (!g || !this.of(s, w).on) return false; if (g.k === 'lleva') return true; const [a, n] = this.count(s, w); return a >= n; },
  // Con quién se termina el encargo: en las entregas, con quien lo recibe.
  giver(s, w) { const g = this.step(s, w)?.go; return g?.k === 'lleva' ? g.to : w; },
  // Qué toca al hablar con alguien: primero cerrar algo que esté listo.
  talk(s, w) { for (const k in PEOPLE) if (this.state(s, k) === 'listo' && this.giver(s, k) === w) return { a: 'fin', k, p: this.step(s, k) }; const t = this.state(s, w), p = this.step(s, w); return t === 'fin' ? { a: 'adios', say: [PEOPLE[w].bye] } : t === 'espera' ? { a: 'espera', say: [p.lock] } : t === 'nuevo' ? { a: 'nuevo', k: w, p } : { a: 'curso', k: w, p, say: [p.wait] }; },
  mark(s, w) { const t = this.talk(s, w).a; return t === 'fin' ? '?' : t === 'nuevo' ? '!' : ''; },
  accept(st, w) { const s = st.s; if (this.state(s, w) !== 'nuevo') return false; s.libre.his[w] = { i: this.of(s, w).i, on: true, n: 0, g: [] }; s.libre.sig = w; st.commit(); return true; },
  // Recoge la pieza número i de un encargo en marcha.
  got(st, w, i) { const s = st.s, q = s.libre.his[w], g = this.step(s, w)?.go; if (!q?.on || !['busca', 'mar'].includes(g?.k) || i < 0 || i >= g.n || q.g.includes(i)) return false; q.g.push(i); st.commit(); return true; },
  // Algo ha pasado en el mundo: avistamiento, tesoro o captura. Devuelve de quién es el encargo que avanza.
  note(st, k, d = {}) { const s = st.s; let out = null; for (const w in PEOPLE) { const q = s.libre.his[w], g = this.step(s, w)?.go; if (!q?.on || g.k !== k || q.n >= (g.n || 1)) continue; if (g.id && g.id !== d.id || g.kg && !(d.kg >= g.kg) || k === 'leyenda' && d.id !== 'abuelo') continue; q.n++; out = w; } if (out) st.commit(); return out; },
  finish(st, w) { const s = st.s, p = this.step(s, w); if (!p || !this.done(s, w)) return null; if (p.go.k === 'obj') { const b = s.libre.bolsa; b[p.go.id] -= p.go.n; if (!b[p.go.id]) delete b[p.go.id]; } s.libre.his[w] = { i: this.of(s, w).i + 1, on: false, n: 0, g: [] }; s.coins += p.coins; s.gems += p.gems; s.stats.earned += p.coins; st.track('coins', p.coins); if (this.state(s, w) === 'fin' || this.state(s, w) === 'espera') s.libre.sig = Object.keys(PEOPLE).find(k => !['fin', 'espera'].includes(this.state(s, k))) || w; st.commit(); return { coins: p.coins, gems: p.gems, clue: p.clue }; },
  follow(st, w) { if (!Object.hasOwn(PEOPLE, w)) return; st.s.libre.sig = w; st.commit(); },
  // Frase corta para el rótulo: qué hacer ahora.
  hint(s, w) { const P = PEOPLE[w], t = this.state(s, w), p = this.step(s, w); if (t === 'fin') return 'Historia completa'; if (t === 'espera') return 'Termina antes las historias de Elías y Nora'; if (t === 'nuevo') return `Habla con ${P.name}, ${P.at}`; if (t === 'listo' && p.go.k !== 'lleva') return `Vuelve con ${P.name}, ${P.at}`; const [a, n] = this.count(s, w); return n > 1 ? `${p.q}: ${a} de ${n}` : p.q; },
  // El Abuelo: seguro la primera vez; después, de vez en cuando.
  legend(s) { const q = this.of(s, 'pescador'), p = this.step(s, 'pescador'); return !p ? .2 : p.go.k === 'leyenda' && q.on ? q.n ? .2 : 1 : 0; },
  open(s) { return this.legend(s) > 0; },
};
