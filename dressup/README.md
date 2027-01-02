# DRESSUP

Tu inteligencia personal de estilo: armario digital, estilista, descubrimiento de prendas y planificación de looks.

## Ejecutar

Necesitas Node 22 o superior.

```bash
npm install
npm run dev        # http://localhost:5173
```

Versión de producción:

```bash
npm run build
npm start          # http://localhost:8787, detrás de HTTPS
```

`npm start` marca la cookie de sesión como segura. Para probarlo por HTTP fuera de localhost usa `COOKIE_SECURE=0`.

Con Docker: `docker build -t dressup . && docker run -p 8787:8787 -v dressup:/data dressup`.

## Conectar servicios

Todo arranca sin claves. Copia `.env.example` como `.env` y rellena lo que quieras activar. En **Perfil > Conexiones** se ve el estado real de cada servicio.

| Servicio | Qué aporta | Qué hace falta |
|---|---|---|
| Claude | Estilista conversacional y reconocimiento de prendas en fotos | `ANTHROPIC_API_KEY` en el servidor. En local: ver abajo |
| Open-Meteo | Clima por ciudad | Nada para pruebas. El uso comercial requiere su plan de pago |
| Enlaces de tiendas | Leer la ficha de una prenda pegando su enlace | Nada. Hay tiendas que bloquean la lectura |
| Descubrimiento en la web | Índice propio con fichas públicas de las tiendas que elijas | `DISCOVER_SITES`. Ver `docs/DESCUBRIMIENTO.md` |
| Shopify | Catálogo de marcas que venden con Shopify | `PUBLIC_URL`: dirección pública https |
| Awin | Catálogos oficiales de marcas | Cuenta de editor y aprobación de cada marca |
| eBay | Prendas de muchas marcas | Claves de desarrollador y acceso a producción |
| Tiendas asociadas | Catálogo de una marca con la que tengas acuerdo | `STORE_FEEDS`, formato Google Merchant |
| PostgreSQL | Base de datos de producción | `DATABASE_URL` |

Claude en local:

```bash
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
```

Si usas `ant auth login`, define también `ANTHROPIC_PROFILE=default`. El modelo por defecto exige 30 días de conservación de datos en Anthropic; con retención cero, cambia `DRESSUP_MODEL`.

Las conexiones con Awin, Shopify y eBay siguen su documentación pública y se han probado solo con respuestas simuladas.

## Pruebas

```bash
npm test                          # motor, lector de productos, servidor, aislamiento de datos
npm run build && npm run test:e2e # recorridos completos en navegador
npm run build:preview             # versión estática sin servidor en dist-preview/
```

## Estructura

- `src/`: interfaz. `src/preview.tsx` arranca la versión sin servidor.
- `shared/`: tipos, taxonomía y motor de estilo. Sin dependencias de navegador ni servidor.
- `shared/engine3d/`: motor que calcula el volumen de una prenda a partir de sus fotos.
- `server/`: API, sesiones, cifrado, IA y proveedores (`server/providers`).
- `db/schema.sql`: tablas y políticas de seguridad por fila. Se aplica al arrancar.
- `docs/ESTADO.md`: qué funciona y qué no, fase a fase.
- `docs/DESCUBRIMIENTO.md`: fuentes de productos y permisos de las tiendas.
- `docs/TECNOLOGIAS-3D.md`: comparativa de motores, licencias y costes.
- `docs/ESTUDIO-VIRTUAL.md`: contratos y plan del probador.
- `pipeline/`: scripts que generaron las imágenes de muestra.

## Privacidad

- Cada consulta se ejecuta con un rol sin privilegios y políticas por usuario en PostgreSQL.
- Las fotos se guardan cifradas (AES-256-GCM). Conserva `PHOTO_KEY`: sin ella no se recuperan.
- El recorte de prendas se hace en el dispositivo. Solo se envían fotos a Claude con permiso expreso.
- Las fotos del cuerpo requieren consentimiento y se borran a los 30 días.
- La cuenta y todos sus datos se eliminan desde el perfil.

## Material de terceros

Recorte: U²-Net (Apache-2.0) sobre ONNX Runtime (MIT). Visor 3D: three.js (MIT). Fotografía editorial: Unsplash (licencia Unsplash), con los identificadores en `pipeline/photos.txt`; son ilustrativas y no representan productos a la venta. Prendas de muestra: renders propios a partir de modelos CC0 de MakeHuman. Tipografías Instrument Serif y Manrope (OFL). Las prendas del catálogo de muestra son ficticias y se etiquetan como «Demo».
