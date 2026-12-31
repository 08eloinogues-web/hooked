# BAJO MANO

**Monta el negocio. Que nadie se entere.** En Villagrís la Ordenanza 47 prohíbe todo lo que brille de noche. Tú lo cultivas, lo envasas y lo vendes. Todo es inventado: plantas que cantan, niebla en frasco y trocitos de noche.

```
npm install
npm run dev         # http://localhost:5173
npm run build       # comprueba los tipos y escribe dist/
npm test            # motor, menús y controles, en WebGPU y WebGL 2 (necesita Playwright y Chromium)
npm run test:org    # economía, producción, muebles, averías, inspecciones, equipo, móvil
npm run test:mundo  # el pueblo: tiendas, coches, galería de tiro, Ledesma, propiedades, trabajo
npm run test:play   # un robot juega los encargos (SEED=, DIFF=0..1, GPU=1)
npm run test:coop   # dos partidas a la vez
```

Detrás de cada orden se puede poner el nombre de una prueba, y `LANES=1` las hace de una en una. `?webgl` fuerza el dibujado de reserva; `?quality=low|medium|high|ultra` elige la calidad inicial.

## Controles

| | Teclado y ratón | Mando |
|---|---|---|
| Andar, mirar | WASD, ratón | Palancas |
| Correr, saltar | Mayús, Espacio | LT, A |
| Coger, soltar, hablar, entrar | E | X |
| Lanzar o disparar | Clic | RT |
| Trabajar con las manos | V | Y |
| Girar, volcar, agacharse | R, T, C | Cruceta, palanca izquierda |
| Móvil | Tab | Back |
| Moverse por el móvil | Ratón o flechas, Intro | Cruceta o palanca, A, B |
| Mapa | Arrastrar y rueda | Palanca derecha y gatillos |
| Conducir | WASD, Espacio para el freno de mano | Palanca izquierda, A |
| Gestos en compañía | 1, 2, 3, 4 | |
| Pausa | Esc o P | Start |

## Qué hay

**Un pueblo abierto**, con centro, plaza, polígono, ensanche, chalets, parque, rotonda, gasolinera y puerto. Se entra en las tiendas, hay tráfico, vecinos con horario, día, noche y lluvia.

**Tu local**, una trastienda al principio. Se amueblan, se abren armarios y cajones, se guarda dentro, y cada máquina trae su toma y su cable. Después, sala nocturna, garaje, puesto, caseta y una nave a la que mudarse.

**Producción en primera persona.** Tres especies de planta y tres productos, cada uno con su propio juego de manos.

**Pedidos, personal y territorio.** Contactos que regatean, trabajadores que se equivocan a la vista, averías, inspecciones, reputación por barrio y un balance cada noche.

**Coches** con interior, mejoras y abolladuras. **Encargos** en la calle. **Móvil** con diez aplicaciones. **Cooperativo** de dos a cuatro.

Cómo funciona y por qué: [docs/DECISIONS.md](docs/DECISIONS.md). Licencias: [docs/CREDITS.md](docs/CREDITS.md).
