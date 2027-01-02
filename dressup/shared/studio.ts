/**
 * Contratos del Estudio virtual. El volumen de cada prenda ya funciona (shared/engine3d, motor «silueta-1»);
 * el cuerpo y la prueba sobre la persona todavía no. Este archivo fija las piezas para incorporarlos
 * sin tocar el catálogo ni la interfaz. Ver docs/ESTUDIO-VIRTUAL.md.
 */
export type StudioMode = 'espejo' | 'modelo'
/** Representación 3D de un producto real. `origin` distingue lo que facilita la marca de lo que reconstruimos nosotros. */
export interface GarmentAsset { productId: string; origin: 'oficial' | 'reconstruido'; format: 'glb' | 'usdz'; url: string; size: string | null; /** medidas de la prenda en cm, si la tienda las publica */ measures: Record<string, number> | null; maps: ('color' | 'normal' | 'roughness' | 'metalness')[]; /** patrón cosido apto para simular la caída */ simulable: boolean; license: string; reviewedAt: string | null }
/** Obtiene o encarga el modelo de una prenda a partir de sus fotografías. */
export interface GarmentModeler { readonly id: string; find(productId: string): Promise<GarmentAsset | null>; request(productId: string, photos: string[]): Promise<{ job: string }>; status(job: string): Promise<{ state: 'en-cola' | 'procesando' | 'revision' | 'listo' | 'rechazado'; asset?: GarmentAsset }> }
/** Modelo corporal de la persona. Requiere consentimiento expreso, caducidad y borrado. */
export interface BodyModel { id: string; url: string; heightCm: number; rig: string; createdAt: string; expiresAt: string }
export interface BodyModeler { readonly id: string; create(photos: Blob[], measures: { heightCm: number; chestCm?: number; waistCm?: number; hipsCm?: number }): Promise<{ job: string }>; status(job: string): Promise<{ state: 'procesando' | 'listo' | 'error'; body?: BodyModel }>; remove(id: string): Promise<void> }
/** Modo 1: vídeo de la cámara en directo con las prendas reales puestas. */
export interface LiveEngine { readonly id: string; readonly remote: boolean; open(camera: MediaStream): Promise<{ output: MediaStream; wear(productIds: string[]): Promise<void>; close(): void }> }
/** Modo 2: el modelo de la persona vestido, con rotación, zoom y poses. */
export interface ModelEngine { readonly id: string; mount(el: HTMLElement, body: BodyModel): Promise<{ wear(assets: GarmentAsset[]): Promise<void>; pose(name: string): void; dispose(): void }> }
export interface StudioStatus { mode: StudioMode; ready: boolean; missing: { title: string; line: string }[] }
export const STUDIO: StudioStatus[] = [
  { mode: 'espejo', ready: false, missing: [{ title: 'Motor en directo', line: 'Elegir y contratar el sistema que viste el vídeo de la cámara sin retardo perceptible.' }, { title: 'Prendas reales', line: 'Conectar catálogos autorizados con fotografías limpias de cada producto.' }, { title: 'Prueba de realismo', line: 'Validar caída, giro y capas con personas y cuerpos distintos antes de abrirlo.' }] },
  { mode: 'modelo', ready: false, missing: [{ title: 'Tu cuerpo en 3D', line: 'Crear un modelo realista a partir de tus fotos y tu altura, con tu consentimiento.' }, { title: 'Prendas listas para vestir', line: 'Ya calculamos el volumen de tu ropa. Falta separar sus piezas y costuras para que se pueda poner.' }, { title: 'Simulación del tejido', line: 'Que cada tela caiga, se pliegue y se superponga como la de verdad.' }] },
]
