# Estudio virtual: estado y plan

**Estado.** El volumen de cada prenda ya funciona y se ve en Estudio > Prendas en 3D. Vestir a una persona, no: ni en directo ni sobre un modelo. La aplicación lo dice en los dos modos y no muestra ninguna simulación.

## Arquitectura

`shared/studio.ts` define las piezas. El catálogo es el mismo para los dos modos: un producto se identifica siempre por su `productId`.

| Contrato | Qué hace |
|---|---|
| `GarmentModeler` | Obtiene el modelo 3D de una prenda o lo encarga a partir de sus fotos. Pasa por revisión antes de publicarse. |
| `GarmentAsset` | Modelo resultante: si es oficial o reconstruido, talla, medidas, mapas de material, licencia. |
| `BodyModeler` | Crea y borra el modelo corporal de la persona. Con consentimiento y caducidad. |
| `LiveEngine` | Modo 1. Recibe el vídeo de la cámara y devuelve el vídeo con las prendas puestas. |
| `ModelEngine` | Modo 2. Muestra el modelo de la persona, con prendas, giro, zoom y poses. |

`Product.images` y `Product.model3d` ya guardan todas las fotos y, si la tienda lo publica, su modelo 3D.

## Volumen de la prenda: motor «silueta-1»

Propio, sin dependencias y en el dispositivo (`shared/engine3d/volume.ts`).

1. Recorta la prenda y obtiene su contorno.
2. Resuelve una ecuación de Poisson dentro del contorno. Su raíz cuadrada da una sección redonda en mangas y perneras; las partes anchas se aplanan según el tipo de prenda.
3. Deja abiertos cuello, puños, cintura y bajo: la prenda es hueca.
4. La foto de espalda da la textura trasera. La de lado corrige el grosor fila a fila.
5. Cada vértice guarda su certeza. Sin foto de espalda, esa cara va lisa y marcada como desconocida.

Límites: no separa piezas ni costuras, no simula caída, y botones, cremalleras y logotipos solo están en la imagen. No admite relojes ni gafas. En calzado y bolsos la forma es muy aproximada. El grosor sin foto lateral es un cálculo, no una medida.

Se guardan las fotos y las correcciones, nunca la malla. Al mejorar el motor, todas las prendas mejoran solas. Otro motor solo tiene que devolver un `GarmentMesh` o, si trabaja en servidor, cumplir `GarmentModeler`.

## Camino hasta el probador

1. **Cuerpo.** Prueba con SAM 3D Body y el modelo corporal MHR. Hace falta GPU y revisar la licencia.
2. **Prendas que se puedan poner.** Separar piezas y costuras. Es la parte menos madura: hoy solo hay trabajos de investigación.
3. **Simulación de tela** sobre ese cuerpo, con capas.
4. **Espejo en directo.** Prueba de concepto con diez prendas y diez personas de cuerpos distintos. Se abre si cada persona reconoce la prenda y su caída.

La comparativa con licencias y costes está en `TECNOLOGIAS-3D.md`.

## Datos personales

Las imágenes del cuerpo son especialmente sensibles. Antes de abrir cualquier modo hacen falta consentimiento expreso por proveedor, evaluación de impacto, contrato de encargo de tratamiento y borrado verificable. El servidor ya dispone de consentimiento `fotos-cuerpo`, cifrado y borrado a los 30 días.
