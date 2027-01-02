# Decisiones técnicas

**Qué se conserva.** Motor, física, personajes, animación, herramientas, coches, manos en primera persona y enlace cooperativo son los del juego anterior. Cambian el mundo, las reglas y casi todo lo que se hace con ellos.

**Todo es ficción.** Los productos, las máquinas y sus procesos son inventados y abstractos: medidores, pulso, haces de luz. Ningún paso, material o aparato corresponde a un proceso real. Es una regla de diseño, no un detalle.

**Una sola pregunta para añadir algo.** ¿Tiene una función dentro del negocio: producto, cliente, instalación o economía? Si no, fuera. Por eso ya no hay encargos ajenos, cajas de cartón, trofeos ni objetos rompibles.

**Capas.** `src/org/` guarda datos y reglas sin nada de 3D: catálogo, pedidos, regateo, nóminas, desgaste, noche. `src/play/base/` es el local: un módulo por puesto (`Vivero`, `Seleccion`, `Polvo`, `Cristal`, `Envasado`), la `Base` que los junta con almacén, reparto, equipo, averías y visitas, y `Cita` para las entregas en mano. `src/play/Flow.ts` lleva de un sitio a otro.

**Un puesto es una lista de fases.** Cada fase declara puntos, asas y huecos en la misma caja de herramientas (`src/play/hands/Hands.ts`). Coger, encajar, avisar y sonar ya están resueltos allí; el módulo solo dice qué cuenta como hacerlo bien.

**La calidad sale de las manos.** Cuidar, clasificar, dosificar o pulir dejan un número, y ese número decide la calidad y el precio. Nada se produce con un botón.

**Automatizar quita repetición, no el juego.** Las máquinas ahorran un paso concreto y el personal trabaja más lento y peor que quien juega.

**Una organización, una persona al mando.** En compañía, quien abre el local guarda las cuentas; las demás personas ven esa organización y piden los cambios. Sus propias partidas no se tocan y se llevan su parte. Los hechos («esta bandeja tiene una flor») se repiten hasta que llegan; cada objeto suelto es de quien lo tocó el último.

**La luz está horneada y se termina en vivo.** Cycles calcula el rebote; las lámparas con sombra son de tiempo real. Los locales y sus colisiones salen de la misma descripción (`tools/env/`).

**El pueblo es una descripción, no un dibujo.** `tools/env/ciudad.py` y sus módulos generan calles, fachadas, tiendas, colisiones, rutas y el plano; el minimapa y el mapa del móvil salen de ese mismo plano, así que nunca mienten.

**Dos luces horneadas.** Cielo y farolas se calculan por separado y se mezclan según la hora. Los detalles pequeños solo se dibujan cerca.

**Un único reparto.** `tools/character/reparto.sh` viste a las 47 personas con cuerpo, ropa y pelo distintos; el rapado y la barba de días van pintados en la piel, que aguanta mejor el primer plano que una peluca de tarjetas.

**Los coches comparten malla.** Cada modelo se funde en una sola pieza con el acabado en los vértices; la pintura es un material.

**La instalación eléctrica sigue a las máquinas.** Nadie coloca enchufes: `Instalacion.ts` pone la toma, el tubo y el cable de lo que haya en el local.

**La simulación va a 60 pasos por segundo** y solo se mueve con órdenes, así que el robot de pruebas juega por el mismo camino que una persona.

**Las escenas son planos con datos.** `cine/Cine.ts` rueda una lista de planos (cámara, frase, gesto, condición de corte) sobre el mismo mundo en el que se juega, y pase lo que pase acaba devolviendo el mando: cada plano tiene un tope de tiempo y todas se saltan. `cine/Historia.ts` decide cuándo toca cada una; busca un hueco libre para la cámara antes de rodar.

**Nada desaparece de la mano.** `play/Gestos.ts` lleva la mano al objeto, lo agarra y lo mueve; solo entonces cambia la bolsa. Lo que se suelta es un objeto guardado en la partida (`suelto`). Lo olvidado en la calle se pierde al dormir y los pedidos vuelven a su estantería.

**Subirse a un coche es andar hasta la puerta.** `play/mundo/Subir.ts` rodea el coche, abre y se sienta. Si no hay sitio para la puerta, entra directamente en vez de quedarse atascado.

**El dinero tiene un sitio.** `play/base/Caudal.ts` llena el cajón y la caja fuerte con lo guardado; lo que se lleva encima es la cartera. La cantidad ya no está siempre en pantalla: aparece al cobrar o gastar.

**Las partidas antiguas se conservan.** `org.ts` traduce los dos personajes retirados a Rafa y Julia al cargar; es el único sitio donde quedan sus nombres.

**Hablar es comerciar.** `gente/Comercio.ts` lleva la cuenta de cada cliente (gustos, bolsillo del día, confianza, satisfacción, compras, precios rechazados) y decide; `play/Venta.ts` es la conversación cara a cara y `gente/Contacto.ts` la del móvil. La charla social que hubo antes se quitó a propósito.

**El trato lo cierran las manos.** `play/Trueque.ts` mueve la pieza de una mano a otra. Mientras no ha cambiado de mano, cancelar no gasta nada; en cuanto ha cambiado, el trato se completa aunque se corte la escena.

**Cada persona está siempre en algún sitio.** `gente/Rutina.ts` calcula dónde está cualquiera a cualquier hora a partir de su plan del día; solo quien está cerca tiene cuerpo. `gente/Vecindario.ts` lo mueve, evita que dos ocupen el mismo sitio y guarda la posición.

**La IA es opcional y nunca manda.** Solo interpreta lo que se escribe a mano si el juego no lo entiende, y hay que activarla en Ajustes. Precios, memoria y respuestas salen siempre de las reglas del juego.

**El mobiliario de los negocios se monta al cargar.** `world/Interiores.ts` construye muebles, rótulos y choques de los cinco locales; cada uno es una malla y solo se dibuja de cerca. No lleva luz calculada de antemano, así que su propio material imita los fluorescentes.

**El pelo y la piel se afinan en el material.** `player/crewMaterials.ts` dibuja mechones, brillo y puntas sobre las pelucas existentes, y poros y rubor sobre la piel.

**Una persona, un archivo.** La malla y sus nueve láminas van en el mismo GLB (`tools/character/empaqueta.py`): diez peticiones menos por persona, y el enlace admite 512 archivos como mucho.

**El ragdoll dura poco.** Una caída es física; después el cuerpo vuelve a la animación y los sólidos se retiran.

**Una tienda es un sitio, no un menú.** `org/tiendas.ts` guarda quién vende qué, existencias y reposición; `play/mundo/Comercios.ts` lo pone en los estantes, en la mano y en la caja. Lo que antes se compraba por una lista del móvil (ropa, coches) pasó a su local; el móvil sigue sirviendo para lo que no necesita ir.

**La vista es la de los ojos.** `PlayerCamera.ojos` cuelga la cámara a 1,60 m con muelles, y `Arma.visto` coloca el arma y los brazos respecto a ella en cada fotograma. Al apuntar, el arma sube hasta que alza y punto de mira caen en el eje de la cámara, así que el disparo va donde dicen las miras y no hace falta dibujar nada encima. La vista por detrás sigue en Ajustes y en Q.

**Mejorar el pueblo sin rehacerlo.** La malla y su luz horneada no se han tocado. Lo nuevo va encima: `world/Hierba.ts` siembra briznas en los triángulos de césped que ya había y evita caminos e interiores; `materials.ts` añade relieve, grietas y suciedad por cálculo; `world/Etiquetas.ts` pega etiquetas en el género de las estanterías con la luz de cada pieza (las posiciones las saca `tools/env/etiquetas.py`). En calidad baja no hay césped.

**El salpicadero dice la verdad.** `play/mundo/Cuadro.ts` dibuja velocidad, vueltas, hora y barrio solo en el coche que se conduce, unas catorce veces por segundo. El volante se separa de la malla al sentarse (`Vehiculo.gira`) y los brazos llevan cuatro posturas calculadas de antemano entre las que se mezcla, así que las manos lo acompañan.

**Las bandas son datos con memoria.** `org/hampa.ts` guarda quién es cada casa, su relación contigo y con las demás, su influencia por barrio y lo que recuerda; `org/bandas.ts` decide qué cambia cada día y por qué; `play/mundo/Bandas.ts` lo pone en la calle. Son doce personas del mismo vecindario que las demás, con sus rutinas, no figurantes. Una partida antigua se abre con todo en su sitio.

**La policía no tira dados.** `play/mundo/Policia.ts` ve con línea de visión y distancia. Lo que pasa tras un registro depende de lo que se encuentra y del historial, siempre por las mismas reglas; sustituye a la inspección al azar que tenía Ledesma. El círculo exige cuatro segundos seguidos dentro y se vacía al salir. El registro es una abstracción: no hay nada que esconder ni truco que aprender.

**Los acontecimientos tienen causa.** `play/mundo/Sucesos.ts` los saca de deudas, rivalidades, zona, hora y atención, de uno en uno y con descanso entre ellos.

**Los temporizadores de la calle no se paran al hablar.** `Stage.luego` sigue contando con un diálogo abierto; `after` se congela, como antes.

**Ocultarse es irse del todo.** Cuando alguien sale de la vista, `Actor.hide` se lleva también su cuerpo sólido. Antes podía quedarse invisible en la calzada y un coche salía despedido al tocarlo. Además, la velocidad del coche tiene tope.

**Quien anda no empuja.** Las personas rodean a quien juega. Las manos tienen palma y dedos propios en cada gesto (`MANOS` en `Cast.ts`), iguales para todos, y en un trato se cruzan de verdad.

## Voces, música y nitidez
- **Voces grabadas con un sintetizador local**, no con el del dispositivo: suenan igual en todos los equipos y no dependen de la red. Ocho timbres, cada persona con el suyo y su propio ritmo. El jugador también tiene voz.
- `tools/voces/frases.mjs` saca del código todo lo que se dice; `graba.py` lo graba; `junta.py` lo empaqueta. Si se cambia un texto hay que volver a pasar los tres.
- Las cifras, los nombres y los sitios se graban sueltos y se enlazan. Lo que no esté grabado suena con el murmullo de antes, que sigue en Ajustes.
- La respuesta espera a que el jugador termine de hablar; una frase nueva de la misma persona corta la anterior. La música baja mientras alguien habla.
- **La música va por ratos**: menú, calle de día, calle de noche, trabajo y persecución. Entre medias hay silencio, para que se oiga el sitio.
- **Realce final** después del suavizado de bordes: devuelve el detalle que el suavizado ablanda, sin salirse de los tonos de alrededor para no hacer halos.
- **Semáforo en cada puesto**: se ve desde lejos si está libre, a medias, listo o averiado, sin abrir nada.

## Límites conocidos

- Las caras, el pelo y la ropa salen de una base libre: son personas distintas y sobrias, pero no fotorrealistas. De muy cerca se nota en el pelo y en las costuras.
- La interpretación con IA del texto escrito no se ha podido probar fuera de Claude; sin ella el juego funciona entero.
- Nadie dispara al jugador.
- Los retrovisores no reflejan la calle.
- En cooperativo, bandas, policía y acontecimientos son de cada partida: no se comparten.
- En calidad baja no sale el coche patrulla.
- El cooperativo se ha probado con dos partidas en un mismo ordenador. Con tres o cuatro personas, o por internet, no.
- En cooperativo el tráfico y los peatones se simulan en cada pantalla por separado: no son los mismos para todos.
- En cooperativo, lo que alguien deja en el suelo solo lo ve esa persona.
- Pasar cosas al maletero no tiene gesto de manos.
- En las persecuciones no se ven los coches de los demás.
- La velocidad en una tarjeta gráfica real no se ha medido: aquí se dibuja por software.
- El sonido se ha medido (cada lugar suena y suena distinto), pero no se ha escuchado. Tampoco las voces: se han comprobado por duración y energía, no de oído. El mando, sin uno físico.
- La economía se ha ajustado con un robot, no con personas.

## HAMPA: nombre, entrada y menú
- El juego pasa a llamarse HAMPA. Las claves de guardado siguen siendo `bajo-mano.*` a propósito: cambiarlas borraría partidas. La partida de siempre es el primero de los tres huecos.
- El menú es la ciudad de verdad (`game/Portada.ts`), no un vídeo: se monta detrás de una lámina sacada del mismo encuadre y las dos se funden. En el arranque ligero se queda la lámina.
- Una partida nueva va de esa calle a la llegada sin pasar por la trastienda.
- `View.calienta` sube modelos y texturas por tandas mientras algo tapa la escena. Antes iban todos en el primer fotograma y el juego se quedaba parado.
- De pie, las rodillas iban a unos 30 grados y al andar la pierna de apoyo a 35. `gait.ts` se ajustó contra la curva de una marcha humana: 7 al apoyar, 19 al cargar, recta a medio paso, 57 en el aire.

## Puertas y mundo continuo
- **Casa y calle** no caben en el mismo sitio, así que se unen con un zaguán que se anda (`play/Zaguan.ts`): dos puertas, y el mundo cambia detrás de ellas con las dos cerradas. No hay negro ni se mueve a quien juega.
- **Locales nuevos**: puerta física con hojas (`play/Puerta.ts`) sobre huecos abiertos en la fachada (`Huecos.ts`). El interior se levanta antes de llegar. Las tiendas antiguas, los pisos y los almacenes llevan dos hojas en su hueco (`play/mundo/Entradas.ts`), que se fabrican una sola vez. Los portones de garaje, almacén y varadero siguen abiertos.
- **Toda puerta** gira alejándose de quien la abre, no le quita velocidad y también cede si se anda contra ella un instante: perder una tecla no puede dejar a nadie delante de una puerta cerrada.
- **Ascensor** (`salas/Ascensor.ts`): cada planta tiene su cabina idéntica. Con las puertas cerradas se pasa de una a otra conservando posición y mirada.
- **Reforma**: la casa se vuelve a montar en la misma tarea, alrededor de quien juega (unos 45 ms).
- **Prueba de coche**: el coche espera en la explanada; al acabar se frena, se baja uno y el coche se retira cuando nadie lo ve.
- Siguen con fundido: dormir, descansar una hora, mudarse, la detención y las escenas de la historia, porque ahí pasa el tiempo. También la primera salida en el arranque ligero, que solo se activa si el navegador ha cortado los gráficos.

## De dónde salían los parones
- Cada persona fabricaba sus propios materiales y cada uno pedía su programa a la tarjeta. Ahora salen de un molde común con valores por persona (`render/plantilla.ts`).
- En cada viaje a casa se quedaban cinco luces en la escena. Cambiar el número de luces obliga a recompilar todo, y se acumulaba. Ahora las luces son fijas y se prestan (`render/bombilla.ts`).
- La calle se vestía entera de golpe en cada salida. Ahora va a trozos de 7 ms y se guarda.
- La gente de dentro de los locales se ensaya una vez al llegar a la calle (`Salas.ensaya`).
- La puerta y el volante se separan de la carrocería al montar la calle, no al subirse.
- El tope de vecinos cercanos impedía traer más, pero no retiraba a nadie: en el centro se juntaban casi cuarenta personas.
- Los muebles se guardaban sin índice y en coma flotante. `world/compacta.ts` suelda vértices y usa enteros normalizados: de 657 a 305 MB de geometría en la calle. No se usa media precisión porque el motor solo la admite en navegadores con `Float16Array`.

## Abierto a todas horas
Ningún local ni tienda cierra: `abre` es `[0, 24]` en todas las fichas y quien atiende (`PUESTO` en `Rutina.ts`) está en su puesto el día entero. Tampoco se «duerme» al teléfono. Lo que sigue cerrado lo está por progreso (proveedores sin presentar, carné del reservado), nunca por la hora.

## Mesas del casino
- El lienzo del tapete tiene las proporciones exactas del paño (`ALTO`): antes salía estirado y el clic no caía en la casilla pintada. `test/mundo.mjs casino` proyecta el centro y las esquinas de las 49 casillas y comprueba que cada una responde.
- Lo que se construye con `Taller.en` queda `ALZA` (1,4 cm) por encima del suelo; lo que se mueve encima lo suma. Sin eso, fichas y resaltado quedaban bajo el paño.
- `Vuelos` y `Monedas` (`Fichas3D.ts`) mueven fichas, pagos y premios; las cuentas se hacen al instante y la animación solo las enseña.
- Los sonidos de una mesa ajena van situados en la sala; los bucles solo los toca la mesa en la que se juega.

## Música
`src/audio/Banda.ts` toca cada pieza al momento (batería, bajo, acordes, melodía) con tempo, tono, rueda y frases nuevas cada vez. Las escenas de la historia conservan sus acordes largos.
