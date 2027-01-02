# Tecnologías 3D y de prueba virtual

Revisión de enero de 2027. Lo marcado «por confirmar» no está verificado en la fuente original. No hemos ejecutado ninguno de los motores externos: calidad y velocidad son las que declaran sus autores o terceros.

## Prenda a partir de fotos

| Opción | Calidad y precisión | Coste y GPU | Licencia y uso comercial | Integración y móvil | Decisión |
|---|---|---|---|---|---|
| **silueta-1** (propio) | Volumen aproximado, abierto y con certeza por zona. Sin pliegues ni costuras | Cero. Sin GPU | Propio | En el móvil, menos de un segundo de cálculo en nuestras pruebas de escritorio | **En uso** |
| [TRELLIS.2](https://www.creativeainews.com/articles/best-open-source-ai-3d-models-2026/) | Alta, con materiales. Inventa lo que no ve | Unos 24 GB de GPU | MIT. Su recorte de fondo no es comercial: hay que darle la imagen ya recortada | Servidor | Primera candidata |
| [TripoSG](https://3daistudio.com/state-of-ai-3d-generation-2026) | Buena forma, sin textura | Unos 8 GB de GPU | MIT. Revisar el recorte que incluye | Servidor | Alternativa |
| [Hunyuan3D 2.1](https://www.huggingface.co/tencent/Hunyuan3D-2.1/blob/main/README.md) | Alta | GPU | [Excluye la UE, Reino Unido y Corea del Sur](https://huggingface.co/spaces/tencent/Hunyuan3D-2mv/blob/main/NOTICE) | Servidor | Descartada |
| [ReWeaver](https://arxiv.org/html/2601.16672v2), [DressWild](https://arxiv.org/html/2602.16502), [Dress-1-to-3](https://arxiv.org/html/2502.03449v2) | Patrones cosidos, aptos para simular | GPU | No encontrada | Investigación | En seguimiento |

Un motor generativo completa la espalda con detalles plausibles. Si se incorpora, esas zonas deben seguir marcadas como no vistas.

## Cuerpo

| Opción | Qué da | Licencia | Decisión |
|---|---|---|---|
| [SAM 3D Body](https://fal.ai/models/fal-ai/sam-3/3d-body) con [MHR](https://dev.to/arkadiuss/a-3d-body-scan-for-nine-cents-without-smpl-4me1) | Forma y postura desde una foto. No reproduce cara ni pelo | [Licencia SAM](https://roboflow.com/model-licenses/segment-anything-3), comercial con condiciones, por confirmar. MHR, Apache 2.0 | Candidata |
| SMPL, SMPL-X | Estándar académico | Comercial solo con licencia de pago | Evitar |

## Espejo en directo

| Opción | Rendimiento | Coste | Uso comercial | Decisión |
|---|---|---|---|---|
| [Decart](https://docs.platform.decart.ai/models/realtime/virtual-try-on) | Vídeo en directo, unos 720p | [0,02 $ por segundo](https://docs.platform.decart.ai/getting-started/pricing.md): 1,20 $ por minuto | Por confirmar | Candidata para la prueba de concepto |
| Motor en el móvil | No hemos encontrado ninguno listo con calidad fotográfica | | | En seguimiento |

## Decisiones pendientes

1. Dónde correr la GPU y con qué presupuesto mensual.
2. Si se acepta enviar vídeo del cuerpo a un proveedor externo, con qué contrato y conservación.
3. Derecho a usar las fotos de cada tienda como referencia.
