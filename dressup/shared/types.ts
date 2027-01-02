/** Tipos de dominio compartidos por servidor, cliente y motores. */
export type StyleId = 'minimalista' | 'urbano' | 'elegante-informal' | 'contemporaneo' | 'clasico' | 'deportivo' | 'lujo-informal' | 'formal' | 'vintage' | 'vanguardista'
export type CategoryId =
  | 'camiseta' | 'camisa' | 'sudadera' | 'hoodie' | 'punto' | 'chaqueta' | 'abrigo'
  | 'pantalon' | 'vaquero' | 'short' | 'falda' | 'vestido'
  | 'zapatillas' | 'zapatos' | 'botas' | 'reloj' | 'bolso' | 'accesorio'
export type Slot = 'top' | 'mid' | 'outer' | 'bottom' | 'onepiece' | 'shoes' | 'accessory'
export type FitId = 'oversize' | 'relajado' | 'regular' | 'slim' | 'entallado'
export type OccasionId = 'diario' | 'trabajo' | 'universidad' | 'cena' | 'cita' | 'fiesta' | 'boda' | 'viaje' | 'deporte' | 'especial'
export type FabricId = 'jersey' | 'popelina' | 'felpa' | 'punto' | 'lana' | 'sarga' | 'denim' | 'piel' | 'saten' | 'nailon' | 'lona' | 'metal'
export type Pattern = 'liso' | 'rayas' | 'cuadros' | 'estampado'
/** Patrón 3D disponible en el probador. */
export type ShapeId =
  | 'tee' | 'tee_over' | 'tank' | 'shirt' | 'shirt_over' | 'sweat' | 'hoodie' | 'knit' | 'turtle' | 'blazer' | 'coat' | 'bomber' | 'overshirt'
  | 'trousers' | 'wide' | 'jeans' | 'jeans_slim' | 'shorts' | 'skirt' | 'dress' | 'sneaker' | 'loafer' | 'boot'
  | 'tote' | 'watch' | 'belt' | 'scarf' | 'glasses'

/** Atributos que usan los motores; los cumplen tanto las prendas propias como los productos. */
export interface Wearable {
  id: string
  name: string
  category: CategoryId
  color: string
  fabric: FabricId
  pattern: Pattern
  fit: FitId
  tags: StyleId[]
  /** 0 muy ligero … 4 muy abrigado */
  warmth: number
  /** 1 muy informal … 5 etiqueta */
  formality: number
  waterproof: boolean
  shape: ShapeId | null
  brand: string | null
  price: number | null
}
export interface Garment extends Wearable {
  size: string | null
  notes: string
  favorite: boolean
  /** foto: subida por la persona · muestra: cápsula de ejemplo de DRESSUP */
  origin: 'foto' | 'manual' | 'compra' | 'muestra'
  imageId: string | null
  sampleKey: string | null
  wearCount: number
  lastWorn: string | null
  createdAt: string
}
/** Fotos y correcciones con las que se reconstruye una prenda. La malla no se guarda: se recalcula, y mejora cuando mejora el motor. */
export interface GarmentModel { id: string; /** motor con el que se vio por última vez */ engine: string; backImageId: string | null; sideImageId: string | null; lengthCm: number | null; depth: number; createdAt: string }
export interface Product extends Wearable {
  /** demo: ficticio, generado por DRESSUP · verificado: leído de la página o el feed de una tienda */
  source: 'demo' | 'verificado'
  priceWas: number | null
  currency: string
  sizes: string[] | null
  store: string | null
  url: string | null
  imageUrl: string | null
  availability: 'disponible' | 'agotado' | 'desconocida'
  checkedAt: string | null
  sampleKey: string | null
  description: string
  /** por dónde llegó el producto */
  feed?: 'enlace' | 'shopify' | 'awin' | 'ebay' | 'tienda' | 'web'
  images?: string[]; colors?: string[] | null; material?: string | null
  /** modelo 3D publicado por la propia tienda, si existe */
  model3d?: string | null
}
export interface Weather { temp: number; rain: number; wind: number; source: 'real' | 'manual' | 'estacional'; place: string | null; label: string; at?: string }
export interface Profile {
  name: string; ageBand: string; presentation: 'femenino' | 'masculino' | 'mixto'; country: string; language: 'es' | 'en'
  styles: StyleId[]; colors: string[]; avoidColors: string[]; brands: string[]; stores: string[]; fits: FitId[]
  city: string; cityLat: number | null; cityLon: number | null; manualTemp: number | null; manualRain: boolean
  onboarded: boolean; notifications: boolean; createdAt?: string
}
export interface ShoppingPrefs {
  budget: number; categories: CategoryId[]; sizeTop: string; sizeBottom: string; sizeShoes: string
  channel: 'online' | 'fisica' | 'ambas'; places: string; useLocation: boolean
}
export type FeedbackKind = 'like' | 'dislike' | 'save' | 'wear' | 'buy' | 'reject' | 'view'
export interface Feedback { id: string; kind: FeedbackKind; target: 'look' | 'garment' | 'product'; refId: string; styles: StyleId[]; colors: string[]; categories: CategoryId[]; fits: FitId[]; brands: string[]; pairs: string[]; createdAt: string }
export interface Outfit { id: string; name: string; garmentIds: string[]; occasion: OccasionId; notes: string; rationale: string; collectionIds: string[]; favorite: boolean; source: 'estilista' | 'manual' | 'inicio' | 'viaje' | 'adn' | 'compra'; createdAt: string }
export interface Collection { id: string; name: string; kind: 'looks' | 'prendas' | 'mixta'; garmentIds: string[]; createdAt: string }
export interface StyleEvent { id: string; title: string; occasion: OccasionId; date: string; time: string; notes: string; outfitId: string | null; worn: boolean; createdAt: string }
export interface WearLog { id: string; outfitId: string | null; garmentIds: string[]; date: string; createdAt: string }
export interface Purchase { id: string; productId: string; name: string; price: number | null; garmentId: string | null; createdAt: string }
export interface ProductAction { id: string; productId: string; kind: 'guardado' | 'rechazado'; createdAt: string }
/** Medidas y ajustes de la persona para el probador. Opcional y borrable. */
export interface BodyProfile { heightCm: number | null; chestCm: number | null; waistCm: number | null; hipsCm: number | null; fit: FitId; width: number; length: number; photoId: string | null }
export interface Consent { id: string; kind: 'fotos-cuerpo' | 'ubicacion' | 'ia-externa'; granted: boolean; createdAt: string }
export interface Trip { id: string; destination: string; from: string; to: string; tempMin: number; tempMax: number; rain: boolean; activities: OccasionId[]; maxPieces: number; pieceIds: string[]; days: { date: string; occasion: OccasionId; garmentIds: string[] }[]; createdAt: string }
export interface ImageMeta { id: string; kind: 'prenda' | 'cuerpo' | 'resultado'; mime: string; bytes: number; expiresAt: string | null; createdAt: string }
export interface Challenge { id: string; challengeId: string; status: 'activo' | 'completado' | 'abandonado'; createdAt: string }

export interface LookContext { occasion: OccasionId; formality: number; weather: Weather; time: 'mañana' | 'tarde' | 'noche'; styles: StyleId[] }
export interface ScorePart { key: 'color' | 'ocasion' | 'clima' | 'estilo' | 'silueta' | 'rotacion'; label: string; value: number; note: string }
export interface Look { ids: string[]; score: number; parts: ScorePart[]; why: string; tips: string[]; gaps: string[]; palette: string[]; kind?: 'segura' | 'mejor' | 'diferente' }
export interface ChatTurn { id: string; role: 'user' | 'stylist'; text: string; looks?: Look[]; focus?: number; engine?: 'local' | 'ia'; at: string }
export interface Conversation { id: string; title: string; turns: ChatTurn[]; context: LookContext | null; constraints: Constraints; createdAt: string; updatedAt: string }
export interface Constraints { exclude: string[]; lock: string[]; excludeCategories: CategoryId[]; require: { category: CategoryId | null; slot: Slot | null; color: string | null }[]; creativity: number; styleBias: StyleId[] }
export interface Snapshot {
  user: { id: string; email: string | null; guest: boolean }
  profile: Profile | null; shopping: ShoppingPrefs; body: BodyProfile | null
  garments: Garment[]; outfits: Outfit[]; collections: Collection[]; events: StyleEvent[]; wears: WearLog[]; feedback: Feedback[]
  products: Product[]; productActions: ProductAction[]; purchases: Purchase[]; trips: Trip[]; consents: Consent[]; challenges: Challenge[]
  garmentModels: GarmentModel[]
  integrations: Integrations
}
export interface Integration { id: string; name: string; status: 'conectado' | 'local' | 'sin-configurar' | 'sin-probar' | 'sin-respuesta'; detail: string; env: string[] }
export type Integrations = Integration[]
