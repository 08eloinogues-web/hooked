# Descubrimiento de productos

DRESSUP no depende de acuerdos con cada marca. Reúne varias fuentes y, si una falla, siguen las demás.

| Fuente | Cómo llega | Estado |
|---|---|---|
| Web abierta | Mapa del sitio y ficha pública, datos schema.org | Funciona. Probado con fichas reales de Nike el 2 de enero de 2027 |
| Enlace pegado | La persona pega la dirección de una prenda | Funciona si la tienda permite leerla |
| Índice propio | Lo anterior, guardado 14 días con su fecha de lectura | Funciona |
| Awin, Shopify, eBay, catálogos Merchant | Canales oficiales | Programados. Probados con respuestas simuladas; necesitan cuentas |
| Foto de la persona | Cámara o galería | Funciona |

## Qué permite cada tienda

Comprobado el 2 de enero de 2027 pidiendo una vez `robots.txt` con la identidad `DressupBot`, desde un servidor en la nube. La respuesta puede cambiar según el día y la red.

| Tienda | Respuesta | Qué hace DRESSUP |
|---|---|---|
| Nike | Permite leer las fichas | Las lee, con pausa entre peticiones |
| Levi's | `robots.txt` lo permite, pero las fichas devuelven 403 | Se detiene |
| Zara, Massimo Dutti, Pull&Bear, Bershka | 403 | No lee |
| H&M, COS, Adidas, New Balance, Converse | 403 | No lee |
| Mango | 429 | No lee |
| Uniqlo, ASOS | Sin respuesta en 15 segundos | No lee |

Un 403 no se sortea: ni cambios de identidad, ni navegadores camuflados, ni servicios de desbloqueo. Para esas marcas quedan su red de afiliación, un acuerdo directo, o la foto de la prenda.

**Que `robots.txt` lo permita no equivale a un permiso contractual.** Antes de poner un dominio en `DISCOVER_SITES` hay que leer sus condiciones de uso. No hemos revisado las de Nike: la prueba se limitó a unas pocas fichas.

## Reglas del lector

- Identidad propia y fija. Obedece `robots.txt` (RFC 9309) y `Crawl-delay`, con 3 segundos de pausa como mínimo.
- Si `robots.txt` falla o da 401, 403, 429 o 5xx, se entiende que no hay permiso.
- No indexa páginas con `noindex` o con [reserva de minería de datos](https://w3c.github.io/tdm-reservation-protocol/docs/tdm-meaning.html).
- Ante el primer 401, 403 o 429 deja esa tienda hasta el día siguiente.
- Solo guarda lo que la ficha publica. Lo que falta queda vacío. Descarta ropa infantil.
- El índice no registra quién aportó un enlace.

El marco europeo sobre minería de datos sigue en discusión: [Kluwer Copyright Blog](https://legalblogs.wolterskluwer.com/copyright-blog/laion-round-2-machine-readable-but-still-not-actionable-the-lack-of-progress-on-tdm-opt-outs-part-2/). Conviene asesoramiento legal antes de abrirlo al público.
