# HONDO. — One more cast.

Juego de pesca arcade 3D para navegador, en solitario y en línea. Sin compilación.

- **Jugar en local:** `npm install` y `npm start`; abrir `http://localhost:8080`. Sirve el juego y las salas.
- **Código:** `js/data.js` (especies, equipo, zonas, pez contra sedal), `js/fishing.js` (mecánica), `js/state.js` (progreso y guardado), `js/world.js` + `sky.js` + `scenery.js` (mundo y cámara), `js/fish.js` + `gear3d.js` (modelos), `js/studio.js` (visor 3D), `js/audio.js` (sonido), `js/ui.js` (React), `js/main.js` (arranque y controles).
- **Licencias:** three.js, React, htm y ws (MIT/Apache-2.0); Montserrat (SIL OFL).
- **Nombre del juego:** constante `NAME` de `js/data.js` y etiqueta `<title>` de `index.html`. El guardado y las invitaciones antiguas siguen valiendo.
- **Peces y equipo:** `needs` en `js/data.js` marca la caña, el sedal o el señuelo mínimos para que pique una especie.
- **Personalización y cabaña:** catálogo y precios en `js/style.js` (solo estética), personas en `js/person.js` (cabeza, manos y telas generadas por código), barcas y cañas en `js/looks.js`, cabaña en `js/house.js` con materiales y muebles de `js/stuff.js` (madera, cuero, piedra, tela, latón y llamas generados por código), caña, carrete, señuelos y su nudo en `js/gear3d.js`, pantallas en `js/homeui.js`.
- **Ejemplares extraordinarios:** gigantes, albinos, cromáticos y con aura mítica en `js/variants.js`; en línea los sortea el servidor.

## En línea

- `server/index.mjs`: servidor HTTP y WebSocket (`/ws`). Crea las salas y los códigos, controla el aforo, decide cada picada y cada pez, valida capturas y movimientos y reparte el estado.
- Reglas compartidas por juego y servidor: `js/match.js` (salas y retos), `js/nav.js` (agua navegable), `js/lend.js` (equipo prestado de las competiciones).
- Cliente: `js/net.js` (conexión y reconexión), `js/online.js`, `js/onlineui.js`, `js/boats.js` (personajes).
- El progreso se guarda en el dispositivo de cada persona: el servidor comprueba que el equipo declarado existe y es posible, no que se haya comprado. El pulso de la lucha se juega en el dispositivo; el servidor exige que haya tiempo y aciertos suficientes.
- Trastadas de la competición: reglas en `js/match.js` (`TRICKS`), turnos, descanso de la víctima y escudo en el servidor, efectos en `js/tricks.js`. Se apagan en los ajustes de la sala.
- Las salas viven en la memoria de un solo proceso: si el servidor se reinicia, se cierran.
- La etiqueta `hooked-server` de `index.html` indica el servidor: vacía, el mismo sitio; `wss://…/ws`, otro; `off`, sin modo en línea.
- Con `hooked-server` en `off`, la etiqueta `hooked-web` (dirección `https://…`) hace que «Jugar con amigos» abra la web que sí tiene servidor.
- **Alojarlo:** cualquier sitio con Node 20 o superior y WebSocket. En Render, con la configuración de `render.yaml`: [![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/08eloinogues-web/hooked)

## Guardado

`js/state.js` guarda en `localStorage` y `js/save.js` mantiene copias de respaldo: IndexedDB, una cookie del propio servidor (`/partida`; el servidor no guarda nada) y, publicado en claude.ai, los datos privados de cada cuenta. Al abrir se usa la partida más avanzada. «Guardar copia» crea un enlace `#partida=…` con todo el progreso; la parte tras `#` no se envía al servidor. Una copia que no se ha podido leer nunca se sobrescribe.

## Paisajes y agua

`js/nature.js` genera la textura de detalle, rocas, hielo, árboles, exterior de las cabañas y embarcadero; `js/scenery.js` los coloca en cada zona y `js/sky.js` pinta cielo y agua (reflejos, fondo, espuma y lluvia). Las alturas del terreno (`HEIGHT`) no deben cambiar: la navegación y el servidor dependen de ellas. Las imágenes `img/*.webp` son capturas del propio juego.

## Mundo libre
`js/isles.js` levanta siete islas en un mar abierto; `js/open.js` lleva el control (andar, correr, saltar, nadar, navegar, cámara, recoger y pescar desde la orilla o la barca) y `js/walker.js` el cuerpo animado. En este modo las capturas van a una nevera de 24 peces y se cobran en el mercado de Puerto Calma (`js/market.js`), con precios del día, objetos recogidos en las islas y encargos. Es para una sola persona; las salas en línea siguen como estaban.

Tesoros, sorpresas y mejoras: `js/quest.js` guarda las reglas (mapas, doce piezas de colección, avistamientos y mejoras de explorador), `js/treasure.js` dibuja el mapa en pergamino a partir del relieve real y entierra el cofre, y `js/sea.js` hace aparecer delfines, ballenas, bancos de peces, restos de naufragio y tormentas mientras se navega. Las mejoras solo afectan al mundo libre.

Personajes y retos: `js/tales.js` guarda las tres historias (doce encargos encadenados que llevan a El Abuelo, un pez que solo vive en la Fosa) y `js/people.js` coloca a los personajes, sus campamentos y las piezas que piden. `js/rally.js` define los seis retos, sus medallas y el reto del día; `js/course.js` genera los recorridos sobre el terreno real y mide el tiempo. Se prueban con `node test/libre.cjs gente 1280 720 <dir> <farero|exploradora|pescador>` y `node test/libre.cjs retos 1280 720 <dir> [reto…]`.

### Dar carrete (3.12.0)
- `js/fishing.js` `give`: con la tensión alta, mantener pulsado el pomo (o la tecla C, o un gatillo del mando) suelta el freno. Baja la tensión y el pez se aleja; a cambio se pide un acierto más, una sola vez por pez. La bobina (`spool`) da para 2 s por pez, a repartir.

### Fluidez, pelea y variedad (3.11.0)
- `js/pace.js`: elige la calidad inicial según la tarjeta gráfica y, en Automática, ajusta resolución, reflejo y sombras mientras se juega. Lo aprendido se guarda en el navegador, aparte de la partida.
- `server/index.mjs` sirve el juego bajo `/v/<huella>/` (se guarda para siempre en el navegador), pide todos los módulos a la vez y entrega `/sw.js`, que permite abrir el juego con el servidor dormido. Las salas y la partida nunca pasan por esa copia.
- `js/fishing.js`: carreras, saltos (`JUMP`: ceder alivia, tirar castiga), recoger manteniendo pulsado (`hold`), depredador que roba el pez pequeño (`snatch`, solo en solitario) y memoria de lo que ha picado (`note`) para no repetir.
- `js/bar.js`: visor de la pelea. El pez se pinta con los mismos datos que su modelo 3D y es una silueta hasta que se deja ver.
- `js/world.js` `swimFish`: sombra que ronda la boya y pez real durante la pelea.
- Pruebas: `test/fluidez.mjs`, `test/pelea.cjs`, `test/carga.cjs`.

### Personas y vegetación (3.10.0)
- **Personas** (`js/person.js`): piel con poros y luz que la atraviesa, arrugas y ojos más vivos, manos con nudillos, tendones y uñas, lana con canalé y pelusa, vaqueros con costuras y bolsillos.
- **Vegetación** (`js/nature.js`, `js/scenery.js`): hojas, agujas, palmas y helechos dibujados pieza a pieza, corteza con relieve y musgo. Las hojas pegadas a la cámara se funden sin rejilla de puntos.
- **Al apuntar** la hierba se tumba y las ramas se apartan en la línea de tiro (`clearing` en `js/scenery.js`); al dejar de apuntar vuelven a su sitio.

### Armas, puntería y buceo libre (3.9.0)
- **Manejo de verdad**: la pistola sale de la funda, las armas largas se llevan a la espalda, las dos manos agarran, el retroceso sube la mira y cada recarga se ve por pasos (`js/arms.js`).
- **Apuntar**: botón de mira en el móvil, clic derecho o X en el ordenador, gatillo izquierdo con mando. El rifle usa su visor. Se dispara al centro de la pantalla y acertar en la cabeza hace más daño.
- **Menú de armas** (botón Armas o B) y mostrador **Armas** en el mercado: armas, munición especial y complementos. La munición normal sigue siendo gratis y no se acaba.
- **Bucear sin gafas**: 18 segundos de aire. Con gafas, más. Nada hasta que cubra (o para la barca) y pulsa Bucear.
- Pruebas: `node test/libre.cjs apuntar|arsenal|pulmon <ancho> <alto> <carpeta>`.

### Realismo de caza y buceo (3.8.0)
- `js/flesh.js`: esculpe animales como volúmenes fundidos con esqueleto, pelo, escamas y caparazón. `js/fauna.js`: las especies y cómo se mueven. `js/guns.js`: armas con piezas móviles.
- `js/fx.js`: barras de vida, retícula, marca de impacto, números, sangre, esquirlas, humo, fogonazo y casquillos.
- `js/reef.js`: luz bajo el agua (la niebla con densidad negativa significa «bajo el agua»), arrecife, bancos de peces y traje de buceo.
- Precios, daño, vida, botín y progreso son los mismos que en 3.7.0.

### Caza, buceo, barcas y artes (3.7.0)

- `js/hunt.js`: reglas de armas, animales, botín, barcas y nasas, sin 3D. `test/hunt.mjs` las comprueba.
- `js/combat.js`: animales por isla, barra de vida, puntería asistida y botín. `js/fauna.js`: sus modelos y los de las armas.
- `js/fleet.js`: neumática, lancha y pesquero. La barca de siempre no cambia.
- `js/deep.js`: buceo con arpón. `js/ways.js`: red de lanzar, nasas y curricán.
- Las imágenes del mercado (`img/lancha.webp`, `img/rifle.webp`…) salen de `test/fauna.cjs` con `t=1`.
- Pruebas en navegador: `node test/libre.cjs <caza|buceo|artes|flota|armas> <ancho> <alto> <dir>`.

## Pruebas

`npm test` (lógica, progresión, sedales, reglas y servidor). Con Playwright: `sh test/all.sh <dir>`, `node test/feel.cjs <camara|lucha|equipo> <ancho> <alto> <dir>` `node test/save.cjs <dir>` (guardado), `node test/home.cjs <ancho> <alto> <dir> <ropa|casa|peces>` (personalizar, cabaña y variantes), `node test/tricks.cjs <dir>` (trastadas) y `node test/online.cjs <libre|zonas|nuevas|comp> <dir>`. `feel.cjs camara` va en 390×844 o 1280×720. Mundo libre: `node test/libre.cjs <andar|barca|pesca|mercado|tesoro|mar|mejoras|tactil> <ancho> <alto> <dir>` y `fotos` con `isla:hora:giro`. Para mirar piezas sueltas: `test/walk.html`, `test/room.html#salon;{"ca_s":2}` y `test/gear.html#rod`.
