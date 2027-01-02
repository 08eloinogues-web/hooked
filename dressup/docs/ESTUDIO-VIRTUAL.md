# Estudio virtual: estado y plan

**Estado: en desarrollo.** La aplicación no viste a nadie todavía. La sección Estudio ofrece una mesa de looks que sí funciona (componer, comparar, puntuar y guardar) y explica los dos modos pendientes. Los primeros experimentos con ropa superpuesta a la cámara se retiraron.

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

## Modo 1: espejo en directo

La vía con más futuro es un modelo generativo de vídeo que recibe la cámara y la foto de una prenda real. No necesita un modelo 3D por producto.

- [Decart, prueba virtual en tiempo real](https://docs.platform.decart.ai/models/realtime/virtual-try-on): cámara y foto de referencia por WebRTC.
- [Comparativa de fal.ai](https://fal.ai/learn/tools/best-virtual-try-on-apis-2026): otros servicios trabajan sobre foto fija, no en directo. Es un proveedor quien compara.

Por comprobar antes de contratar: calidad con varias capas, calzado y giro completo; retardo desde España; precio por minuto; conservación del vídeo; derecho a usar las fotos de cada tienda como referencia. Nada de esto está verificado.

## Modo 2: mi modelo 3D

- **Cuerpo.** [SAM 3D Body, de Meta](https://huggingface.co/facebook/sam-3d-body-dinov3/blob/main/README.md) estima un cuerpo a partir de una foto. No reproduce cara, pelo ni piel con realismo: eso exige otra pieza. Hay que revisar su licencia. Los modelos basados en SMPL suelen requerir licencia comercial aparte.
- **Prendas.** Reconstruir una prenda con costuras a partir de fotos sigue en fase de investigación: [Dress-1-to-3](https://arxiv.org/abs/2502.03449), [GarmageNet](https://arxiv.org/html/2504.01483v4), [ReWeaver](https://arxiv.org/html/2601.16672). Su uso comercial no está verificado.
- **Alternativa fiable hoy:** encargar los modelos a un estudio de moda 3D a partir de patrones o muestras, con acuerdo de la marca.

No damos por hecho que las tiendas ofrezcan modelos 3D. No hemos encontrado ninguna fuente general que los publique.

## Fases propuestas

1. Conectar catálogos reales con varias fotos por producto.
2. Prueba de concepto del espejo con diez prendas y diez personas de cuerpos distintos. Criterio de salida: que la persona reconozca la prenda y su caída.
3. Si aprueba, abrirlo con las categorías que funcionen y decir cuáles no.
4. Modelo 3D personal, primero con prendas modeladas por encargo.

## Datos personales

Las imágenes del cuerpo son especialmente sensibles. Antes de abrir cualquier modo hacen falta consentimiento expreso por proveedor, evaluación de impacto, contrato de encargo de tratamiento y borrado verificable. El servidor ya dispone de consentimiento `fotos-cuerpo`, cifrado y borrado a los 30 días.
