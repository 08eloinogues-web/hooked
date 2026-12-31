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

**Un único reparto.** `tools/character/reparto.sh` viste a las 26 personas con cuerpo, ropa y pelo distintos; el rapado y la barba de días van pintados en la piel, que aguanta mejor el primer plano que una peluca de tarjetas.

**Los coches comparten malla.** Cada modelo se funde en una sola pieza con el acabado en los vértices; la pintura es un material.

**La instalación eléctrica sigue a las máquinas.** Nadie coloca enchufes: `Instalacion.ts` pone la toma, el tubo y el cable de lo que haya en el local.

**La simulación va a 60 pasos por segundo** y solo se mueve con órdenes, así que el robot de pruebas juega por el mismo camino que una persona.

## Límites conocidos

- El cooperativo se ha probado con dos partidas en un mismo ordenador. Con tres o cuatro personas, o por internet, no.
- En cooperativo el tráfico y los peatones se simulan en cada pantalla por separado: no son los mismos para todos.
- En las persecuciones no se ven los coches de los demás.
- La velocidad en una tarjeta gráfica real no se ha medido: aquí se dibuja por software.
- El sonido se ha comprobado sin errores, pero no de oído. El mando, sin uno físico.
- La economía se ha ajustado con un robot, no con personas.
