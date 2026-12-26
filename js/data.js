export const NAME = 'HONDO'; // nombre del juego: se cambia aquí (y en el <title> de index.html)
// Catálogo del juego: rarezas, zonas, especies, equipo, misiones, logros y eventos.
export const RARITY = [
  { id: 0, name: 'Común', plural: 'Comunes', color: '#a9bac6', weight: 42, coins: 22, xp: 14 },
  { id: 1, name: 'Poco común', plural: 'Poco comunes', color: '#3fe0a0', weight: 32, coins: 48, xp: 26 },
  { id: 2, name: 'Raro', plural: 'Raros', color: '#46a6ff', weight: 20, coins: 115, xp: 50 },
  { id: 3, name: 'Épico', plural: 'Épicos', color: '#a865ff', weight: 7, coins: 290, xp: 110 },
  { id: 4, name: 'Legendario', plural: 'Legendarios', color: '#ffb02e', weight: 1.9, coins: 820, xp: 280 },
  { id: 5, name: 'Mítico', plural: 'Míticos', color: '#ff4a5e', weight: 0.6, coins: 2600, xp: 750 },
];

export const ZONES = [
  { id: 'lago', name: 'Lago Esmeralda', tag: 'Fácil', level: 1, cost: 0, diff: 0, desc: 'Aguas tranquilas entre bosques y cumbres nevadas.' },
  { id: 'rio', name: 'Río Salvaje', tag: 'Medio', level: 5, cost: 700, diff: 0.12, desc: 'Corriente, cascadas y peces rápidos.' },
  { id: 'manglar', name: 'Manglar Dormido', short: 'Manglar', tag: 'Medio', level: 7, cost: 1500, diff: 0.16, desc: 'Raíces retorcidas, nenúfares y luciérnagas.' },
  { id: 'costa', name: 'Costa Tropical', tag: 'Avanzado', level: 9, cost: 2500, diff: 0.2, desc: 'Mar turquesa, palmeras e islotes de roca.' },
  { id: 'abismo', name: 'Abismo Azul', tag: 'Experto', level: 14, cost: 8000, diff: 0.3, desc: 'Agua negra y luz imposible. Aquí viven las leyendas.' },
  { id: 'fiordo', name: 'Fiordo Boreal', short: 'Fiordo', tag: 'Maestro', level: 18, cost: 16000, diff: 0.33, desc: 'Paredes nevadas, icebergs y auroras.' },
  { id: 'volcan', name: 'Caldera Ígnea', short: 'Caldera', tag: 'Leyenda', level: 24, cost: 36000, diff: 0.36, desc: 'Un lago negro al pie de un volcán despierto.' },
];
export const zoneById = Object.fromEntries(ZONES.map(z => [z.id, z]));

export const PATTERNS = {
  calmo: 'Nado sereno', lineal: 'Ritmo constante', rafagas: 'Acelera a ráfagas', quiebros: 'Cambia de sentido', abisal: 'Impredecible',
};
export const WHEN = { dia: 'Día', noche: 'Noche', alba: 'Amanecer y ocaso' };
export const WEATHER = { sol: 'Despejado', lluvia: 'Lluvia', niebla: 'Niebla' };

// kg:[min,max] · cm:[min,max] · hits: aciertos base · speed: velocidad de la línea · resist: 0..1
const S = (id, name, rarity, zones, kg, cm, hits, speed, resist, pattern, lures, when, weather, desc) =>
  ({ id, name, rarity, zones, kg, cm, hits, speed, resist, pattern, lures, when, weather, desc });
const N = (needs, ...a) => ({ ...S(...a), needs });
export const SPECIES = [
  S('perca', 'Perca', 0, ['lago'], [0.2, 1.4], [15, 42], 3, 0.50, 0.12, 'calmo', ['lombriz', 'cuchara'], 'dia', 'sol', 'Rayas oscuras y dorsal espinosa. Caza en grupo junto a los muelles.'),
  S('carpa', 'Carpa común', 0, ['lago', 'rio'], [1.5, 14], [35, 95], 3, 0.44, 0.28, 'calmo', ['lombriz'], 'alba', 'niebla', 'Pesada y paciente. Remueve el fondo en busca de alimento.'),
  S('trucha', 'Trucha arcoíris', 1, ['lago', 'rio'], [0.4, 5], [25, 72], 3, 0.66, 0.25, 'lineal', ['mosca', 'cuchara'], 'alba', 'lluvia', 'Una franja rosada recorre su costado. Salta en cuanto nota el anzuelo.'),
  S('koi', 'Koi imperial', 2, ['lago'], [2, 12], [35, 88], 4, 0.60, 0.32, 'calmo', ['lombriz', 'mosca'], 'dia', 'sol', 'Escapó de un jardín hace generaciones. No hay dos con el mismo dibujo.'),
  S('lucio', 'Lucio', 2, ['lago', 'rio'], [2, 18], [50, 130], 4, 0.76, 0.45, 'rafagas', ['minnow', 'cuchara'], 'alba', 'niebla', 'Inmóvil entre las hierbas hasta que ataca en un solo golpe.'),
  S('lucioperca', 'Lucioperca', 3, ['lago'], [1.5, 12], [40, 105], 5, 0.80, 0.50, 'quiebros', ['minnow'], 'noche', 'niebla', 'Ojos de cristal que ven en la oscuridad. La reina del lago.'),
  S('barbo', 'Barbo', 0, ['rio'], [0.8, 6], [25, 78], 3, 0.58, 0.26, 'lineal', ['lombriz'], 'dia', 'lluvia', 'Cuatro barbillas y un cuerpo hecho para la corriente.'),
  S('salmon', 'Salmón rojo', 1, ['rio'], [2, 7.5], [45, 84], 4, 0.76, 0.40, 'rafagas', ['mosca', 'cuchara'], 'alba', 'lluvia', 'Remonta cascadas enteras vestido de rojo para volver a casa.'),
  S('siluro', 'Siluro', 2, ['rio'], [12, 95], [100, 250], 5, 0.62, 0.68, 'calmo', ['lombriz', 'calamar'], 'noche', 'lluvia', 'Un gigante bigotudo que duerme en las pozas más hondas.'),
  S('esturion', 'Esturión', 3, ['rio'], [20, 180], [120, 340], 6, 0.72, 0.74, 'lineal', ['lombriz', 'minnow'], 'noche', 'niebla', 'Placas óseas y una silueta que apenas ha cambiado en millones de años.'),
  S('dorado', 'Dorado del río', 4, ['rio'], [6, 34], [60, 132], 6, 0.98, 0.72, 'quiebros', ['minnow', 'cuchara'], 'dia', 'sol', 'Oro vivo. Cuando salta, el río entero se detiene a mirar.'),
  S('loro', 'Pez loro', 0, ['costa'], [0.8, 7], [25, 72], 4, 0.62, 0.28, 'calmo', ['lombriz', 'calamar'], 'dia', 'sol', 'Tritura coral con su pico y fabrica la arena de las playas.'),
  S('globo', 'Pez globo', 1, ['costa'], [0.5, 5], [18, 58], 4, 0.72, 0.35, 'quiebros', ['calamar'], 'dia', 'sol', 'Se hincha y saca las púas. Todo carácter.'),
  S('mahi', 'Dorado mahi-mahi', 2, ['costa'], [5, 32], [70, 168], 5, 0.94, 0.55, 'rafagas', ['minnow', 'calamar'], 'dia', 'sol', 'Frente roma y colores eléctricos que cambian al luchar.'),
  S('vela', 'Pez vela', 3, ['costa', 'abismo'], [25, 92], [170, 320], 6, 1.10, 0.68, 'rafagas', ['minnow'], 'dia', 'lluvia', 'El más veloz del océano. Despliega la vela antes de atacar.'),
  S('atun', 'Atún rojo', 4, ['costa', 'abismo'], [80, 460], [150, 310], 7, 0.98, 0.88, 'lineal', ['calamar', 'minnow'], 'alba', 'lluvia', 'Media tonelada de músculo. No se cansa: te cansa.'),
  S('linterna', 'Pez linterna', 1, ['abismo'], [0.05, 0.6], [6, 28], 4, 0.84, 0.25, 'calmo', ['luminoso'], 'noche', 'niebla', 'Una constelación diminuta que sube cada noche a la superficie.'),
  S('rape', 'Rape abisal', 3, ['abismo'], [4, 48], [40, 125], 6, 0.88, 0.70, 'abisal', ['luminoso', 'calamar'], 'noche', 'niebla', 'La luz bonita del fondo tiene dientes detrás.'),
  S('manta', 'Manta astral', 4, ['abismo'], [180, 1400], [280, 690], 7, 0.94, 0.84, 'calmo', ['luminoso'], 'noche', 'sol', 'Vuela bajo el agua con un cielo de estrellas en la espalda.'),
  S('leviatan', 'Leviatán', 5, ['abismo'], [900, 5200], [900, 2400], 7, 1.10, 0.97, 'abisal', ['luminoso'], 'noche', 'lluvia', 'Los mapas antiguos terminaban donde empezaba él.'),
  // Especies con equipo mínimo: needs indica el nivel de caña y sedal, y a veces el señuelo, sin los que no pican.
  N({ }, 'bass', 'Perca negra', 1, ['lago', 'manglar'], [0.5, 5], [22, 70], 3, 0.70, 0.30, 'rafagas', ['rana', 'minnow'], 'alba', 'sol', 'Boca enorme y peor carácter. Ataca a todo lo que se mueve en la superficie.'),
  S('bagre', 'Bagre gigante', 2, ['lago'], [8, 52], [70, 152], 5, 0.56, 0.52, 'calmo', ['lombriz', 'calamar'], 'noche', 'lluvia', 'Sube del cieno al caer la tarde. Primero parece que has enganchado el fondo; luego el fondo se mueve.'),
  S('lacustre', 'Trucha lacustre', 3, ['lago'], [5, 31], [65, 142], 5, 0.84, 0.58, 'rafagas', ['cuchara', 'minnow', 'mosca'], 'alba', 'niebla', 'Vive donde el lago no tiene fondo y pasa años sin dejarse ver. Cuando corre, no hay freno que la pare.'),
  S('pejelagarto', 'Pejelagarto', 4, ['lago', 'manglar'], [28, 148], [140, 305], 6, 0.92, 0.80, 'quiebros', ['minnow', 'calamar', 'rana'], 'dia', 'sol', 'Hocico de caimán y escamas de armadura. En el lago nadie te creerá hasta que lo saques.'),
  S('tigre', 'Pez tigre goliat', 3, ['rio', 'manglar'], [6, 58], [70, 152], 5, 1.00, 0.66, 'rafagas', ['minnow', 'cuchara'], 'dia', 'lluvia', 'Treinta y dos dientes como puñales. Se come a los que se comen a los demás.'),
  N({ line: 1, rod: 1 }, 'huchen', 'Salmón del Danubio', 3, ['rio'], [8, 52], [80, 165], 6, 0.90, 0.70, 'rafagas', ['minnow', 'cuchara'], 'alba', 'niebla', 'El señor de los rápidos. Hay quien lo busca durante años.'),
  N({}, 'anguila', 'Anguila', 0, ['manglar'], [0.3, 4], [35, 120], 3, 0.60, 0.24, 'quiebros', ['lombriz'], 'noche', 'lluvia', 'Se escurre entre las raíces y cruza prados enteros si hace falta.'),
  N({}, 'pirana', 'Piraña roja', 1, ['manglar'], [0.3, 3.5], [14, 40], 4, 0.82, 0.30, 'quiebros', ['calamar', 'lombriz'], 'dia', 'sol', 'Pequeña, puntual y nunca viene sola.'),
  N({ line: 1 }, 'barramundi', 'Barramundi', 2, ['manglar'], [3, 38], [50, 150], 4, 0.88, 0.50, 'rafagas', ['rana', 'minnow'], 'alba', 'lluvia', 'Escamas de plata y ojos que brillan en rojo bajo el farol.'),
  N({ line: 1, rod: 1, lure: ['rana', 'minnow', 'calamar'] }, 'tarpon', 'Tarpón', 3, ['manglar'], [20, 125], [110, 240], 6, 1.02, 0.70, 'rafagas', ['rana', 'minnow'], 'alba', 'sol', 'El rey de plata. Salta más alto que tu barca.'),
  N({ line: 2, rod: 2, lure: ['rana'] }, 'arapaima', 'Arapaima', 4, ['manglar'], [40, 210], [150, 310], 7, 1.04, 0.82, 'lineal', ['rana'], 'dia', 'lluvia', 'Sube a respirar con un suspiro que se oye en todo el manglar.'),
  N({ line: 1, rod: 1 }, 'barracuda', 'Barracuda', 2, ['costa', 'manglar'], [3, 42], [60, 180], 5, 1.06, 0.55, 'rafagas', ['minnow', 'cuchara'], 'dia', 'sol', 'Un cuchillo con prisa.'),
  N({ line: 2, rod: 2, lure: ['calamar', 'minnow'] }, 'martillo', 'Tiburón martillo', 4, ['costa'], [90, 440], [220, 540], 7, 1.06, 0.88, 'quiebros', ['calamar'], 'noche', 'sol', 'Ve en todas direcciones a la vez. A ti también.'),
  N({ line: 2, rod: 1, lure: ['luminoso', 'calamar'] }, 'dragon', 'Dragón abisal', 2, ['abismo'], [0.5, 9], [30, 90], 5, 1.02, 0.55, 'abisal', ['luminoso'], 'noche', 'niebla', 'Lleva su propio farol y una sonrisa llena de agujas.'),
  N({ line: 2, rod: 2 }, 'espada', 'Pez espada', 3, ['abismo'], [60, 520], [180, 440], 7, 1.12, 0.82, 'rafagas', ['calamar', 'luminoso'], 'noche', 'sol', 'De día duerme en lo hondo. De noche sube a batirse en duelo.'),
  N({}, 'bacalao', 'Bacalao', 0, ['fiordo'], [2, 38], [45, 145], 4, 0.72, 0.42, 'calmo', ['jig', 'lombriz', 'calamar'], 'dia', 'niebla', 'Barbilla blanca y apetito sin fondo. Alimentó a medio norte.'),
  N({}, 'salvelino', 'Trucha ártica', 1, ['fiordo'], [0.8, 11], [30, 100], 4, 0.86, 0.42, 'lineal', ['mosca', 'cuchara', 'jig'], 'alba', 'sol', 'Vientre de fuego y lunares de nieve.'),
  N({ line: 2 }, 'fletan', 'Fletán gigante', 2, ['fiordo'], [20, 280], [90, 300], 5, 0.80, 0.78, 'calmo', ['jig', 'calamar'], 'dia', 'niebla', 'Plano como una mesa y con los dos ojos en el mismo lado.'),
  N({ line: 3, rod: 2, lure: ['jig', 'calamar'] }, 'boreal', 'Tiburón boreal', 3, ['fiordo'], [200, 1000], [250, 640], 7, 0.92, 0.86, 'calmo', ['jig', 'calamar'], 'noche', 'niebla', 'Nada despacio desde hace siglos. Puede que ya fuera viejo cuando se trazó este mapa.'),
  N({ line: 3, rod: 3, lure: ['jig'] }, 'regaleco', 'Rey de los arenques', 4, ['fiordo'], [40, 270], [300, 1100], 7, 1.10, 0.84, 'abisal', ['jig'], 'noche', 'sol', 'Una cinta de plata con corona roja. De él nacieron las serpientes marinas.'),
  N({ line: 4, rod: 3, lure: ['jig'] }, 'jormun', 'Jormun', 5, ['fiordo'], [1500, 7200], [1200, 3000], 7, 1.16, 0.98, 'abisal', ['jig'], 'noche', 'lluvia', 'Dicen que rodea el mundo y que el hielo cruje cuando se despereza.'),
  N({}, 'ceniza', 'Cíclido ceniza', 0, ['volcan'], [0.4, 6], [15, 52], 4, 0.80, 0.36, 'calmo', ['lombriz', 'brasa'], 'dia', 'sol', 'Gris como el suelo que pisa el volcán, con brasas entre las escamas.'),
  N({}, 'leon', 'Pez león', 1, ['volcan'], [0.3, 3], [18, 47], 4, 0.92, 0.38, 'calmo', ['calamar', 'brasa'], 'noche', 'sol', 'Un abanico de espinas. Precioso, siempre que no lo toques.'),
  N({ line: 2 }, 'morena', 'Morena de magma', 2, ['volcan'], [5, 60], [90, 260], 5, 1.02, 0.66, 'quiebros', ['calamar', 'brasa'], 'noche', 'niebla', 'Vive en grietas donde el agua hierve.'),
  N({ line: 3, rod: 2, lure: ['brasa', 'calamar'] }, 'brasero', 'Tiburón de brasa', 3, ['volcan'], [90, 620], [200, 480], 7, 1.10, 0.86, 'rafagas', ['brasa', 'calamar'], 'noche', 'sol', 'Las grietas de su piel se encienden cuando se enfada.'),
  N({ line: 3, rod: 3, lure: ['brasa'] }, 'fenix', 'Carpa fénix', 4, ['volcan'], [18, 95], [90, 210], 7, 1.18, 0.80, 'quiebros', ['brasa'], 'alba', 'sol', 'Arde sin quemarse. Cada captura parece la primera.'),
  N({ line: 4, rod: 4, lure: ['brasa'] }, 'ignar', 'Ignar', 5, ['volcan'], [2500, 9800], [1400, 3600], 7, 1.20, 0.99, 'abisal', ['brasa'], 'noche', 'sol', 'El volcán no despierta solo.'),
  { ...S('koiluna', 'Koi espectral', 4, [], [4, 16], [50, 98], 5, 0.86, 0.5, 'calmo', ['mosca', 'luminoso'], 'noche', 'niebla', 'Translúcida como la luna en el agua. Solo aparece durante la Luna Espectral.'), event: 'luna' },
  { ...S('celacanto', 'Celacanto', 5, [], [30, 98], [110, 200], 6, 0.95, 0.75, 'abisal', ['calamar', 'lombriz'], 'noche', 'lluvia', 'Se creía extinto. La Marea Ancestral lo devuelve a la superficie.'), event: 'marea' },
  N({ rod: 3, line: 3, hook: 3 }, 'abuelo', 'El Abuelo', 5, ['fiordo', 'volcan'], [120, 240], [240, 330], 6, 0.88, 0.7, 'calmo', ['lombriz'], 'noche', 'niebla', 'Barbas blancas y lomo de roca. Muchos lo han buscado toda la vida: solo muerde un anzuelo digno de él.'),
];
// Equipo mínimo de una especie: qué falta para que pueda picar. Las especies sin requisitos pican siempre; con equipo prestado (competiciones) solo cuenta el señuelo.
export function lacks(sp, equip) { const n = sp.needs, o = []; if (!n || !equip) return o; for (const k of equip.lent ? [] : ['rod', 'line']) if (n[k] && (gearById[equip[k]]?.tier ?? 0) < n[k]) o.push(k); if (n.hook && (gearById[equip.hook]?.tier ?? 0) < n.hook) o.push('hook'); if (n.lure && !n.lure.includes(equip.lure)) o.push('lure'); return o; }
// Los que saltan durante la pelea, y los que pueden quitarte del anzuelo un pez pequeño.
export const LEAPS = new Set(['trucha', 'salmon', 'lucio', 'bass', 'lacustre', 'pejelagarto', 'tigre', 'dorado', 'huchen', 'barramundi', 'tarpon', 'arapaima', 'mahi', 'vela', 'barracuda', 'espada', 'salvelino', 'fenix', 'martillo']);
export const HUNTERS = new Set(['lucio', 'lucioperca', 'bagre', 'lacustre', 'pejelagarto', 'siluro', 'tigre', 'dorado', 'huchen', 'barramundi', 'tarpon', 'barracuda', 'mahi', 'atun', 'martillo', 'rape', 'dragon', 'espada', 'fletan', 'boreal', 'morena', 'brasero']);
export const speciesById = Object.fromEntries(SPECIES.map(s => [s.id, s]));

export const EVENTS = [
  { id: 'luna', name: 'Luna Espectral', fish: 'koiluna', desc: 'La Koi espectral nada en todas las zonas. La experiencia aumenta un 25 %.', xp: 1.25, coins: 1, goal: 8, reward: { coins: 900, gems: 12 } },
  { id: 'marea', name: 'Marea Ancestral', fish: 'celacanto', desc: 'El Celacanto regresa a todas las zonas. Las monedas aumentan un 25 %.', xp: 1, coins: 1.25, goal: 8, reward: { coins: 900, gems: 12 } },
];
const WEEK = 7 * 864e5;
// Cada evento dura una semana y alterna con el otro; empieza el lunes.
export function currentEvent(now = Date.now()) {
  const off = new Date(now).getTimezoneOffset() * 6e4, local = now - off - 4 * 864e5, n = Math.floor(local / WEEK);
  return { ...EVENTS[((n % 2) + 2) % 2], key: 'w' + n, ends: (n + 1) * WEEK + 4 * 864e5 + off };
}

export const SLOTS = [
  { id: 'rod', name: 'Cañas' }, { id: 'reel', name: 'Carretes' }, { id: 'line', name: 'Sedales' }, { id: 'hook', name: 'Anzuelos' }, { id: 'lure', name: 'Señuelos' }, { id: 'acc', name: 'Accesorios' },
];
// Efectos: power (menos resistencia y aciertos), range (m), control (línea más lenta), strength (tensión máx.),
// luck (rarezas), focus (zona verde), speed (picada antes), window (tiempo de reacción), coins/xp (%), hot (puntos calientes)
export const MAX_LV = 5;
const G = (id, slot, name, tier, price, gems, stats, step, desc, look) => ({ id, slot, name, tier, price, gems, stats, step, desc, look });
// Piezas especiales: fam es la variante que atraen. Las tres juntas (anzuelo, hilo y caña) valen la mitad más.
const E = (fam, ...a) => ({ ...G(...a), fam });
export const GEAR = [
  G('ribera', 'rod', 'Caña Ribera', 0, 0, 0, { power: 8, range: 15 }, { power: 4, range: 0.8 }, 'Fibra sencilla y honesta para empezar.', ['#3a4650', '#b98a5a', '#c7d2da']),
  G('glaciar', 'rod', 'Caña Glaciar', 1, 850, 0, { power: 28, range: 19 }, { power: 5, range: 0.8 }, 'Blanca, ligera y con más alcance.', ['#d7e6ee', '#2b3a44', '#2ee6a6']),
  G('tormenta', 'rod', 'Caña Tormenta', 2, 4200, 0, { power: 50, range: 23 }, { power: 5, range: 1 }, 'Carbono trenzado para peces de carácter.', ['#16324f', '#1b1f24', '#46a6ff']),
  G('amatista', 'rod', 'Caña Amatista', 3, 15000, 25, { power: 74, range: 28 }, { power: 5, range: 1 }, 'Obra maestra. Dobla a los gigantes.', ['#34205c', '#15131c', '#d9a441']),
  G('aurora', 'rod', 'Caña Aurora', 4, 36000, 45, { power: 88, range: 30 }, { power: 4, range: 1 }, 'Forjada para lo que duerme bajo el hielo y el fuego.', ['#0f3d4a', '#e9f6ff', '#5dffc8']),
  G('roble', 'reel', 'Carrete Roble', 0, 0, 0, { control: 6 }, { control: 4 }, 'Freno básico y fiable.', ['#4a5157', '#c9a25e']),
  G('brisa', 'reel', 'Carrete Brisa', 1, 700, 0, { control: 24 }, { control: 5 }, 'Giro suave que calma la línea.', ['#dfe9ee', '#2ee6a6']),
  G('mareas', 'reel', 'Carrete Mareas', 2, 3800, 0, { control: 46 }, { control: 5 }, 'Doble rodamiento sellado para agua salada.', ['#1d3f63', '#8fd0ff']),
  G('eclipse', 'reel', 'Carrete Eclipse', 3, 13500, 20, { control: 70 }, { control: 5 }, 'El tiempo parece ir más despacio.', ['#1a1722', '#e0a93f']),
  G('solar', 'reel', 'Carrete Solar', 4, 30000, 40, { control: 82 }, { control: 4 }, 'Un sol en miniatura que no se detiene.', ['#3a1410', '#ffb43c']),
  G('nailon', 'line', 'Nailon', 0, 0, 0, { strength: 6, kg: 4, shock: 10, dura: 45 }, { strength: 5, kg: 0.9, shock: 3, dura: 8 }, 'Básico. Perfecto para peces pequeños; con los grandes hay que afinar mucho.', ['#dfeef2']),
  G('trenzado', 'line', 'Trenzado', 1, 600, 0, { strength: 26, kg: 14, shock: 26, dura: 80 }, { strength: 6, kg: 3, shock: 4, dura: 12 }, 'Intermedio. Ocho hebras para peces medianos y algún grande.', ['#38d49a']),
  G('fluoro', 'line', 'Fluorocarbono', 2, 3200, 0, { strength: 44, luck: 6, kg: 40, shock: 42, dura: 130 }, { strength: 6, luck: 1, kg: 9, shock: 4, dura: 18 }, 'Avanzado. Casi invisible y hecho para peces grandes.', ['#7cc9ff']),
  G('titanio', 'line', 'Titanio', 3, 12000, 20, { strength: 78, kg: 110, shock: 58, dura: 200 }, { strength: 7, kg: 24, shock: 4, dura: 26 }, 'Épico. Para lo que no debería poder pescarse.', ['#c8a6ff']),
  G('leyenda', 'line', 'Hilo de leyenda', 4, 32000, 45, { strength: 96, luck: 4, kg: 260, shock: 74, dura: 320 }, { strength: 7, luck: 1, kg: 58, shock: 4, dura: 40 }, 'Legendario. Dicen que con él se amarró una isla.', ['#ffc65a']),
  G('lombriz', 'lure', 'Lombriz', 0, 0, 0, { luck: 0 }, { luck: 3, speed: 4 }, 'Un clásico. Atrae a peces de fondo.', ['#c56a5a']),
  G('cuchara', 'lure', 'Cuchara plateada', 0, 250, 0, { luck: 4, speed: 10 }, { luck: 3, speed: 3 }, 'Destellos que despiertan a los cazadores.', ['#dfe8ee']),
  G('mosca', 'lure', 'Mosca de plumas', 1, 600, 0, { luck: 8, speed: 14 }, { luck: 3, speed: 3 }, 'Irresistible para truchas y salmones.', ['#e2603f']),
  G('minnow', 'lure', 'Minnow', 1, 1400, 0, { luck: 13, speed: 12 }, { luck: 4, speed: 3 }, 'Pez artificial para grandes depredadores.', ['#2fa3b5']),
  G('calamar', 'lure', 'Calamar', 2, 3600, 0, { luck: 18, speed: 16 }, { luck: 4, speed: 3 }, 'El favorito en mar abierto.', ['#ff7fa8']),
  G('luminoso', 'lure', 'Señuelo abisal', 3, 9000, 15, { luck: 26, speed: 18 }, { luck: 5, speed: 3 }, 'Brilla donde no llega el sol.', ['#38f0ff']),
  G('rana', 'lure', 'Rana saltarina', 1, 1900, 0, { luck: 14, speed: 14 }, { luck: 4, speed: 3 }, 'Salta entre nenúfares. Los gigantes del manglar no la perdonan.', ['#6fc23a']),
  G('jig', 'lure', 'Jig polar', 2, 7000, 8, { luck: 22, speed: 17 }, { luck: 4, speed: 3 }, 'Pesado y brillante, para bajar donde el agua casi se hiela.', ['#a8e4ff']),
  G('brasa', 'lure', 'Señuelo de brasa', 3, 17000, 22, { luck: 30, speed: 19 }, { luck: 5, speed: 3 }, 'Lleva dentro una chispa del volcán.', ['#ff7a2a']),
  G('boya', 'acc', 'Boya de precisión', 0, 400, 0, { focus: 8, window: 10 }, { focus: 2, window: 5 }, 'Zona verde más ancha y picada más clara.', ['#e23b3b']),
  G('sacadera', 'acc', 'Sacadera', 1, 1200, 0, { coins: 15 }, { coins: 5 }, 'Las piezas llegan enteras: valen más.', ['#2ee6a6']),
  G('farol', 'acc', 'Farol de proa', 2, 2600, 0, { hot: 30, speed: 15 }, { hot: 8, speed: 3 }, 'Los puntos calientes rinden más.', ['#ffb254']),
  G('brujula', 'acc', 'Brújula del capitán', 3, 8000, 18, { xp: 25, luck: 10 }, { xp: 5, luck: 2 }, 'Más experiencia y mejor rumbo.', ['#e0a93f']),
  G('kit', 'acc', 'Kit de sedales', 1, 900, 0, { care: 30 }, { care: 10 }, 'Cera, tijeras y nudos: el sedal se gasta mucho menos.', ['#ff7a5a']),
  G('chubasquero', 'acc', 'Chubasquero', 1, 1500, 0, { rain: 22 }, { rain: 5 }, 'Con lluvia o niebla, los raros se confían.', ['#ffd23c']),
  G('sonda', 'acc', 'Sonda de peces', 2, 3400, 0, { spots: 1, speed: 6 }, { speed: 3 }, 'Descubre un tercer punto caliente en cada lance.', ['#38c8ff']),
  G('luna', 'acc', 'Amuleto lunar', 2, 4800, 0, { moon: 26 }, { moon: 6 }, 'De noche brilla, y lo que vive en lo hondo sube a mirar.', ['#b9c8ff']),
  G('arnes', 'acc', 'Arnés de combate', 2, 5600, 5, { power: 12, kg: 20 }, { power: 3, kg: 10 }, 'Reparte el tirón por todo el cuerpo. Para peleas largas.', ['#d8542c']),
  G('nudo', 'acc', 'Nudo salvavidas', 3, 9500, 15, { save: 1, shock: 6 }, { shock: 5 }, 'Una vez por pelea, salva el sedal justo cuando iba a romperse.', ['#ff5a4a']),
  G('iman', 'acc', 'Imán de gemas', 3, 14000, 10, { gem: 12 }, { gem: 3 }, 'A veces el pez trae una gema pegada.', ['#d8322c']),
  G('trofeo', 'acc', 'Anzuelo de oro', 4, 28000, 40, { twin: 15 }, { twin: 4 }, 'Algunas capturas pagan el doble de monedas y experiencia.', ['#ffc23a']),
  G('acero', 'hook', 'Anzuelo de acero', 0, 0, 0, { window: 4 }, { window: 3 }, 'El de toda la vida. Para el pez de cada día va perfecto.', ['#b9c2c8', '#b9c2c8']),
  G('triple', 'hook', 'Anzuelo triple', 1, 650, 0, { focus: 5, power: 4 }, { focus: 2, power: 2 }, 'Tres puntas: agarra mejor y perdona algún fallo.', ['#8e979e', '#8e979e']),
  G('circular', 'hook', 'Anzuelo circular', 1, 850, 0, { window: 16, strength: 6 }, { window: 5, strength: 2 }, 'Se clava solo en la comisura. Más tiempo para reaccionar.', ['#c98d4a', '#c98d4a']),
  E('gigante', 'a_titan', 'hook', 'Anzuelo Titán', 2, 900, 0, { gigante: 300, strength: 6 }, { gigante: 50 }, 'Grueso como un dedo y abierto de par en par. Solo un pez enorme se lo traga.', ['#5a6068', '#ff9a3c']),
  E('gigante', 'h_titan', 'line', 'Hilo Titán', 1, 2400, 0, { gigante: 200, strength: 36, kg: 60, shock: 30, dura: 110 }, { gigante: 35, strength: 6, kg: 13, shock: 4, dura: 14 }, 'Cabo trenzado de barco. Los gigantes no lo parten ni a dentelladas.', ['#ff9a3c']),
  E('gigante', 'c_titan', 'rod', 'Caña Titán', 2, 5200, 0, { gigante: 300, power: 44, range: 21 }, { gigante: 50, power: 5, range: 0.8 }, 'Corta, gruesa y tozuda. Hecha para arrastrar monstruos.', ['#4a2a16', '#2b2f35', '#ff9a3c']),
  E('albino', 'a_nacar', 'hook', 'Anzuelo Nácar', 2, 2200, 0, { albino: 300, window: 14 }, { albino: 50 }, 'Tallado en nácar: brilla blanco en agua turbia y atrae a los que son como él.', ['#f4ecea', '#ffd9e2']),
  E('albino', 'h_nacar', 'line', 'Hilo Nácar', 2, 4200, 0, { albino: 200, strength: 44, kg: 46, shock: 46, dura: 130 }, { albino: 35, strength: 6, kg: 10, shock: 4, dura: 17 }, 'Seda blanca que casi no se ve. Los albinos, muy asustadizos, no la notan.', ['#ffe3ea']),
  E('albino', 'c_nacar', 'rod', 'Caña Nácar', 2, 8500, 4, { albino: 300, power: 54, range: 24 }, { albino: 50, power: 5, range: 0.8 }, 'Ligera y pálida como un hueso. Se mueve sin asustar a nadie.', ['#efe6e4', '#d8b8bf', '#ffd0dc']),
  E('cromatico', 'a_prisma', 'hook', 'Anzuelo Prisma', 3, 5200, 8, { cromatico: 300, focus: 6 }, { cromatico: 50 }, 'Vidrio tallado que parte la luz en siete colores.', ['#5ff0ff', '#ff5fd0']),
  E('cromatico', 'h_prisma', 'line', 'Hilo Prisma', 3, 9000, 10, { cromatico: 200, strength: 74, kg: 95, shock: 56, dura: 190 }, { cromatico: 35, strength: 6, kg: 21, shock: 4, dura: 25 }, 'Cambia de color con cada giro. Los cromáticos la siguen como hipnotizados.', ['#5ff0ff']),
  E('cromatico', 'c_prisma', 'rod', 'Caña Prisma', 3, 17000, 18, { cromatico: 300, power: 74, range: 27 }, { cromatico: 50, power: 5, range: 0.8 }, 'Carbono irisado. Su reflejo recorre el agua como un banco de peces.', ['#2a3a8c', '#181a2c', '#5ff0ff']),
  E('mitico', 'a_aureo', 'hook', 'Anzuelo Áureo', 4, 14000, 20, { mitico: 300, focus: 8, luck: 8 }, { mitico: 50 }, 'Oro viejo con una luz dentro. Dicen que lo forjó quien vio el primer pez con aura.', ['#ffd23c', '#fff3c0']),
  E('mitico', 'h_aureo', 'line', 'Hilo Áureo', 4, 22000, 30, { mitico: 200, strength: 94, kg: 240, shock: 72, dura: 300 }, { mitico: 35, strength: 6, kg: 53, shock: 4, dura: 39 }, 'Un hilo de sol. No hay criatura que lo haya roto dos veces.', ['#ffd23c']),
  E('mitico', 'c_aureo', 'rod', 'Caña Áurea', 4, 38000, 40, { mitico: 300, power: 88, range: 30 }, { mitico: 50, power: 5, range: 0.8 }, 'La caña que late. Solo despierta cuando hay un aura cerca.', ['#7a5410', '#1c1710', '#ffd23c']),
  G('talisman', 'acc', 'Talismán del coleccionista', 3, 16000, 25, { gigante: 80, albino: 80, cromatico: 80, mitico: 80 }, { gigante: 30, albino: 30, cromatico: 30, mitico: 30 }, 'Cuatro escamas, una de cada rareza. Las llama a todas.', ['#ffd23c']),
  { ...G('centenaria', 'rod', 'Caña Centenaria', 3, 0, 0, { power: 72, range: 28, luck: 10 }, { power: 5, range: 1, luck: 1 }, 'Bambú partido, hilo de seda y latón. Ha pasado de mano en mano en este muelle y no está a la venta.', ['#8a5a26', '#c9a25e', '#b8322a']), how: 'Se consigue al abrir 30 cajas del muelle' },
];
export const gearById = Object.fromEntries(GEAR.map(g => [g.id, g]));
// Especies que se abren gracias a una pieza concreta (para mostrarlo en Equipo).
export const opensWith = g => SPECIES.filter(p => p.needs && (g.slot === 'lure' ? p.needs.lure?.includes(g.id) : p.needs[g.slot] === g.tier));
export const STAT = {
  power: ['Potencia', 100, ''], control: ['Control', 100, ''], strength: ['Resistencia', 115, ''], range: ['Alcance', 34, ' m'], luck: ['Suerte', 60, ''],
  focus: ['Precisión', 20, ' %'], speed: ['Atracción', 45, ' %'], window: ['Reacción', 40, ' %'], coins: ['Monedas', 50, ' %'], xp: ['Experiencia', 60, ' %'], hot: ['Puntos calientes', 80, ' %'],
  gigante: ['Más gigantes', 600, ' %'], albino: ['Más albinos', 600, ' %'], cromatico: ['Más cromáticos', 600, ' %'], mitico: ['Más auras', 600, ' %'],
  kg: ['Aguanta', 500, ' kg', 1], shock: ['Amortigua', 100, ' %'], dura: ['Durabilidad', 500, '', 1],
  spots: ['Puntos calientes extra', 1, ''], care: ['Menos desgaste', 80, ' %'], rain: ['Suerte con lluvia o niebla', 45, ''], moon: ['Suerte de noche', 50, ''], save: ['Rescates por pelea', 1, ''], gem: ['Probabilidad de gema', 25, ' %'], twin: ['Premio doble', 32, ' %'],
};
// --- Sedal contra pez. Todo sale de los datos del pez y del equipo, sin azar oculto.
const lim = (x, a, b) => Math.max(a, Math.min(b, x));
// Tirón real en kg: crece con el peso y con la resistencia de la especie.
export const pullOf = (kg, resist) => Math.pow(kg, 0.62) * (1 + resist * 2);
// Fuerza 0..1 que se nota en cámara, vibración, agua y sonido.
export const forceOf = (kg, resist, rarity) => lim(0.5 * resist + 0.095 * Math.log10(1 + kg) + 0.03 * rarity, 0, 1);
// Cuánto castiga la tensión: 1 si el sedal va justo, menos si sobra, más si se queda corto.
export const loadOf = ratio => lim(Math.pow(ratio, 0.4), 0.74, 1.9);
export const WEAR_LOSS = 0.3; // un sedal muy gastado aguanta hasta un 30 % menos
export const TENSION = [[0, 'baja', '#2ee6a6'], [0.45, 'media', '#ffe14a'], [0.68, 'alta', '#ff9a3c'], [0.86, 'crítica', '#ff4a5e']];
export const tensionState = k => { let i = 3; while (i && k < TENSION[i][0]) i--; return i; };
export const riskOf = ratio => ratio < 0.75 ? ['bajo', '#2ee6a6'] : ratio < 1.5 ? ['medio', '#ffe14a'] : ratio < 3 ? ['alto', '#ff9a3c'] : ['muy alto', '#ff4a5e'];
export const repairCost = (g, wear) => Math.ceil(wear * (8 + g.price * 0.05));
export const itemStats = (g, lv) => { const o = {}; for (const k of new Set([...Object.keys(g.stats), ...Object.keys(g.step)])) o[k] = +(((g.stats[k] || 0) + (g.step[k] || 0) * (lv - 1)).toFixed(1)); return o; };
const FAMS = ['gigante', 'albino', 'cromatico', 'mitico'];
export const famOf = (equip, v) => ['rod', 'line', 'hook'].filter(k => gearById[equip[k]]?.fam === v).length;
// Suma de todo lo equipado. Con el equipo prestado de las competiciones, las rarezas salen igual para todos.
export function statsOf(equip, gear, lent) {
  const t = { range: 12 }; for (const k in STAT) t[k] ??= 0; for (const slot in equip) { const g = gearById[equip[slot]]; if (!g) continue; const st = itemStats(g, gear[g.id] || 1); for (const k in st) t[k] = k === 'range' ? st[k] : t[k] + st[k]; }
  for (const v of FAMS) t[v] = lent ? 500 / 3 : t[v] * (famOf(equip, v) === 3 ? 1.5 : 1); return t;
}
export const upgradeCost = (g, lv) => Math.round((90 + g.price * 0.22 + g.tier * 120) * Math.pow(1.55, lv - 1) / 10) * 10;

export const xpNeed = lv => 45 + (lv - 1) * 38 + (lv - 1) ** 2 * 5;
export const TITLES = [[1, 'Aprendiz de ribera'], [4, 'Pescador del lago'], [8, 'Rastreador de corrientes'], [12, 'Lobo de costa'], [14, 'Explorador abisal'], [18, 'Vigía del norte'], [22, 'Cazador de leyendas'], [26, 'Domador de fuego'], [30, 'Maestro ' + NAME]];
export const titleFor = lv => TITLES.filter(t => lv >= t[0]).pop()[1];

// Misiones diarias: type casa con los contadores que emite state.track()
export const DAILY = [
  { type: 'catch', n: [4, 6, 8], text: n => `Captura ${n} peces` },
  { type: 'perfect', n: [6, 10, 14], text: n => `Consigue ${n} aciertos perfectos` },
  { type: 'clean', n: [2, 3, 4], text: n => `Captura ${n} peces sin fallar` },
  { type: 'rare1', n: [2, 3, 4], text: n => `Captura ${n} peces poco comunes o mejores` },
  { type: 'rare2', n: [1, 2, 2], text: n => `Captura ${n} ${n > 1 ? 'peces raros o mejores' : 'pez raro o mejor'}` },
  { type: 'hot', n: [2, 3, 5], text: n => `Pesca ${n} veces en un punto caliente` },
  { type: 'kg', n: [15, 40, 90], text: n => `Suma ${n} kg de capturas` },
  { type: 'coins', n: [200, 600, 1500], text: n => `Gana ${n} monedas pescando` },
  { type: 'species', n: [2, 3, 4], text: n => `Captura ${n} especies distintas hoy` },
];
export const ACHIEVEMENTS = [
  { id: 'a1', name: 'Primera captura', text: 'Captura tu primer pez', get: s => s.stats.caught, n: 1, coins: 60, gems: 2 },
  { id: 'a2', name: 'Cubo lleno', text: 'Captura 25 peces', get: s => s.stats.caught, n: 25, coins: 400, gems: 5 },
  { id: 'a3', name: 'Una más', text: 'Captura 100 peces', get: s => s.stats.caught, n: 100, coins: 2000, gems: 12 },
  { id: 'a4', name: 'Pulso firme', text: 'Logra 50 aciertos perfectos', get: s => s.stats.perfect, n: 50, coins: 600, gems: 6 },
  { id: 'a5', name: 'Intocable', text: 'Captura 10 peces seguidos', get: s => s.stats.bestStreak, n: 10, coins: 800, gems: 8 },
  { id: 'a6', name: 'Naturalista', text: 'Descubre 10 especies', get: s => Object.keys(s.fish).length, n: 10, coins: 1200, gems: 10 },
  { id: 'a7', name: 'Enciclopedia viva', text: 'Descubre 20 especies', get: s => Object.keys(s.fish).length, n: 20, coins: 8000, gems: 40 },
  { id: 'a8', name: 'Peso pesado', text: 'Captura un pez de 100 kg', get: s => s.stats.maxKg, n: 100, coins: 1500, gems: 10, unit: ' kg' },
  { id: 'a9', name: 'Trotamundos', text: 'Desbloquea cuatro zonas', get: s => s.zones.length, n: 4, coins: 3000, gems: 20 },
  { id: 'a10', name: 'Épica personal', text: 'Captura 5 peces épicos o mejores', get: s => s.stats.epic, n: 5, coins: 1500, gems: 12 },
  { id: 'a11', name: 'Leyenda viva', text: 'Captura un pez legendario', get: s => s.stats.legend, n: 1, coins: 2500, gems: 20 },
  { id: 'a12', name: 'Mito', text: 'Captura un pez mítico', get: s => s.stats.myth, n: 1, coins: 8000, gems: 50 },
  { id: 'a13', name: 'Taller propio', text: 'Mejora el equipo 15 veces', get: s => s.stats.upgrades, n: 15, coins: 1500, gems: 10 },
  { id: 'a14', name: 'Fin del mapa', text: 'Desbloquea las siete zonas', get: s => s.zones.length, n: 7, coins: 12000, gems: 50 },
  { id: 'a15', name: 'Todos los mares', text: 'Descubre 40 especies', get: s => Object.keys(s.fish).length, n: 40, coins: 20000, gems: 80 },
  { id: 'a16', name: 'Fuera de lo común', text: 'Captura un ejemplar extraordinario', get: s => Object.keys(s.vars || {}).length, n: 1, coins: 500, gems: 5 },
  { id: 'a17', name: 'Gabinete de rarezas', text: 'Reúne 15 variantes distintas', get: s => Object.keys(s.vars || {}).length, n: 15, coins: 6000, gems: 30 },
  { id: 'a18', name: 'Luz dorada', text: 'Captura un pez con aura mítica', get: s => Object.keys(s.vars || {}).filter(k => k.endsWith(':mitico')).length, n: 1, coins: 8000, gems: 40 },
  { id: 'a19', name: 'Hogar, dulce hogar', text: 'Compra 6 cosas para tu cabaña', get: s => (s.own || []).filter(k => k.startsWith('ca_')).length, n: 6, coins: 2000, gems: 10 },
];
