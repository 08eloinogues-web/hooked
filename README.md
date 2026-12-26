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

### Racha, cofres, fiebre y caja del muelle (3.15.0)
- Reglas y probabilidades en `js/premios.js`; se guardan con la partida en `js/state.js`. Solo cuentan en la pesca en solitario: las competiciones no cambian.
- El pez se cobra siempre; la racha solo arriesga el bote extra. Las probabilidades de los cofres se enseñan en Misiones, Cofres. No hay compras con dinero real.
- `js/tesoro.js`: cofres, caja, luz bajo la sombra y destello del salto. `js/premiosui.js`: su interfaz.
- Pruebas: `node test/premios.mjs` y `node test/racha.cjs 844 390 <dir>`.

### Sonido y agua (3.14.0)
- `js/foley.js` calcula unos 40 sonidos imitando su física, sin grabaciones ni archivos: burbujas para el agua, golpes de metal para el carrete, aire para la caña y gargantas para los animales. Son generadores: `Audio2.prep` los prepara unos milisegundos por fotograma.
- `js/audio.js`: fondo por zona y hora (`AMB`), animales sueltos (`CALLS`), posición y distancia (`water`), eco de valle o de sitio abierto y sonidos mantenidos (`keep`: freno, manivela y sedal tenso).
- `Splash` en `js/world.js`: gotas alargadas por su velocidad, bruma y espuma.
- Prueba: `node test/sonido.mjs`.

### Equipo especial, anzuelos y mujer (3.13.0)
- El mundo libre en solitario se ha retirado (la pesca libre con amigos sigue). El código queda en el historial, en la versión 3.12.0. `js/legado.js` devuelve en monedas, una sola vez, lo que valía cuanto tuviera la partida.
- Nueva ranura `hook` (anzuelos). Cada variante tiene su conjunto (`fam` en `js/data.js`): Titán (gigantes), Nácar (albinos), Prisma (cromáticos) y Áureo (auras), con anzuelo, hilo y caña. `statsOf` suma las piezas; las tres juntas valen la mitad más.
- `js/variants.js`: `chance` da la probabilidad y es la misma que enseña la interfaz. Sin piezas: 1 de cada 120, 240, 400 y 1200; con el conjunto: 9, 18, 31 y 88. Con el equipo prestado de las competiciones es igual para todos (45, 90, 150 y 450).
- Un ejemplar especial pelea más si no se llevan sus piezas (`help` en `js/fishing.js`).
- El Abuelo vive ahora en el Fiordo y el Volcán y pide caña, sedal y anzuelo de nivel 3.
- `js/person.js`: cuerpo de mujer (`se`) con toda la ropa de siempre y peinados (`pl`) para ambos.
- Pruebas: `node test/especial.mjs` y `node test/home.cjs <ancho> <alto> <carpeta> mujer|especial`.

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

## Pruebas

`npm test` (lógica, progresión, sedales, reglas y servidor). Con Playwright: `sh test/all.sh <dir>`, `node test/feel.cjs <camara|lucha|equipo> <ancho> <alto> <dir>` `node test/save.cjs <dir>` (guardado), `node test/home.cjs <ancho> <alto> <dir> <ropa|casa|peces|mujer|especial>` (personalizar, cabaña y variantes), `node test/tricks.cjs <dir>` (trastadas) y `node test/online.cjs <libre|zonas|nuevas|comp> <dir>`. `feel.cjs camara` va en 390×844 o 1280×720. Para mirar piezas sueltas: `test/room.html#salon;{"ca_s":2}` y `test/gear.html#rod`.
