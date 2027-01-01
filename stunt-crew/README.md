# BAJO MANO

**Doce productos. Una ciudad. Ningún testigo.** Simulador criminal de mundo abierto en Villagrís. Acabas de mudarte, no conoces a nadie y Rafa, un amigo de hace años, te presta una trastienda, tres macetas y 120 €. El resto es cosa tuya. Los productos, las máquinas y los procesos son inventados: no se corresponden con nada real.

```
npm install
npm run dev         # http://localhost:5173
npm run build       # comprueba los tipos y escribe dist/
npm test            # motor, menús y controles, en WebGPU y WebGL 2 (necesita Playwright y Chromium)
npm run test:org    # economía, producción, muebles, averías, inspecciones, equipo, móvil
npm run test:mundo  # el pueblo: tiendas, coches, galería de tiro, Ledesma, propiedades, trabajo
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
| Girar, volcar | R, T | Cruceta |
| Agacharse | C | LB |
| Inventario | I | Móvil, Inventario |
| Cambiar de vista (primera persona, hombro derecho, hombro izquierdo) | Q | |
| Seguir o saltar una escena | E, Intro | X, Back |
| Móvil | Tab | Back |
| Moverse por el móvil | Ratón o flechas, Intro | Cruceta o palanca, A, B |
| Mapa | Arrastrar y rueda | Palanca derecha y gatillos |
| Conducir | WASD, Espacio para el freno de mano | Palanca izquierda, A |
| Gestos en compañía | 1, 2, 3, 4 | |
| Pausa | Esc o P | Start |

## Qué hay

**Una historia abierta.** Una llegada corta y después nadie manda: Rafa escribe de vez en cuando, y Julia, Damián Rueda y los demás aparecen según lo que creces y lo que contestas. Las escenas se pueden saltar siempre.

**Dinero que se ve.** Billetes, fajos, cartera, cajón y caja fuerte, que se llenan y se vacían con lo que tienes. Finanzas separa efectivo, guardado, ingresos, gastos, sueldos, propiedades y patrimonio.

**Inventario en la mano.** Cada cosa con su modelo, que se gira y se mira de cerca. Lo que sueltas se queda en el suelo donde lo dejaste.

**Un pueblo abierto**, con centro, plaza, polígono, ensanche, chalets, parque, rotonda, gasolinera y puerto. Hay tráfico, día, noche y lluvia. Unas cuarenta personas con cara, oficio y horario propios andan, entran, se sientan, quedan y vuelven a casa.

**Primera persona.** Se ve desde los ojos, a pie y al volante, con brazos y manos de verdad. No hay cruz ni punto en la pantalla: se apunta con el alza y el punto de mira del arma. Quien prefiera verse por detrás lo elige en Ajustes o con Q.

**Tiendas de verdad.** Ferretería, ropa con probador, concesionario con prueba de conducción, lavandería, empeños, vivero, bar y más: se entra, se coge el género, se mira y se paga en caja, con existencias que se agotan y se reponen. Los proveedores clandestinos se ganan por contactos y confianza.

**Propiedades y negocios.** Se visitan antes de comprar, se amueblan, suben de nivel, dan dinero cada noche y se pueden vender.

**Vender en persona.** Te acercas a alguien, le ofreces una muestra y la pieza pasa de tu mano a la suya: la mira, la valora y quizá compra. Propones precio y cantidad, contraoferta, se cierra o se va. Cada cliente tiene gustos, bolsillo, paciencia y memoria, y si confía te da su contacto: después encarga, repite, se queja o te recomienda por el móvil.

**Tu local**, una trastienda al principio. Se amueblan, se abren armarios y cajones, se guarda dentro, y cada máquina trae su toma y su cable. Después, cuarto trasero, garaje, puesto, caseta, lavandería y una nave a la que mudarse.

**Cuatro familias, doce productos.** Vegetal (Rescoldo, Escarcha, Duermevela), resina (Brea, Laca, Bronce), polvo (Bruma, Óxido, Cobalto) y cristal (Noctis, Ámbar, Glaciar), cada uno en tres calidades. Se cultiva, se clasifica pieza a pieza, se trabaja en máquinas inventadas y se envasa a mano, en primera persona.

**Pedidos, personal y territorio.** Clientes con historial que regatean y cambian de trato, contactos que aparecen solos, trabajadores que se equivocan a la vista, averías, inspecciones, reputación por barrio y un balance cada noche.

**Una sola cámara para trabajar.** E entra en un puesto, V sale. Cada familia tiene su mecánica inventada, y salir a medias no gasta ni pierde nada. Las mesas se ensucian y se limpian.

**Un arma, con consecuencias.** Desenfundar, apuntar, retroceso, casquillos y una recarga abstracta. La gente se asusta, se cubre, huye, cae y se levanta, y se acuerda.

**Coches** con interior, mejoras y abolladuras. **Alijos** y venta en la calle. **Móvil** con diez aplicaciones. **Cooperativo** de dos a cuatro.

Cómo funciona y por qué: [docs/DECISIONS.md](docs/DECISIONS.md). Licencias: [docs/CREDITS.md](docs/CREDITS.md).
