import type { CategoryId, FabricId, FitId, OccasionId, ShapeId, Slot, StyleId } from './types'

export interface CategoryDef { id: CategoryId; label: string; plural: string; slot: Slot; warmth: number; formality: number; shape: ShapeId | null; fabric: FabricId }
export const CATEGORIES: CategoryDef[] = [
  { id: 'camiseta', label: 'Camiseta', plural: 'Camisetas', slot: 'top', warmth: 0, formality: 1.5, shape: 'tee', fabric: 'jersey' },
  { id: 'camisa', label: 'Camisa', plural: 'Camisas', slot: 'top', warmth: 1, formality: 3.5, shape: 'shirt', fabric: 'popelina' },
  { id: 'sudadera', label: 'Sudadera', plural: 'Sudaderas', slot: 'top', warmth: 2, formality: 1.5, shape: 'sweat', fabric: 'felpa' },
  { id: 'hoodie', label: 'Hoodie', plural: 'Hoodies', slot: 'top', warmth: 2, formality: 1, shape: 'hoodie', fabric: 'felpa' },
  { id: 'punto', label: 'Punto', plural: 'Punto', slot: 'top', warmth: 3, formality: 3, shape: 'knit', fabric: 'punto' },
  { id: 'chaqueta', label: 'Chaqueta', plural: 'Chaquetas', slot: 'outer', warmth: 2, formality: 3, shape: 'blazer', fabric: 'lana' },
  { id: 'abrigo', label: 'Abrigo', plural: 'Abrigos', slot: 'outer', warmth: 4, formality: 4, shape: 'coat', fabric: 'lana' },
  { id: 'pantalon', label: 'Pantalón', plural: 'Pantalones', slot: 'bottom', warmth: 2, formality: 3.5, shape: 'trousers', fabric: 'lana' },
  { id: 'vaquero', label: 'Vaquero', plural: 'Vaqueros', slot: 'bottom', warmth: 2, formality: 2, shape: 'jeans', fabric: 'denim' },
  { id: 'short', label: 'Short', plural: 'Shorts', slot: 'bottom', warmth: 0, formality: 1.5, shape: 'shorts', fabric: 'sarga' },
  { id: 'falda', label: 'Falda', plural: 'Faldas', slot: 'bottom', warmth: 1, formality: 3.5, shape: 'skirt', fabric: 'saten' },
  { id: 'vestido', label: 'Vestido', plural: 'Vestidos', slot: 'onepiece', warmth: 1, formality: 4, shape: 'dress', fabric: 'saten' },
  { id: 'zapatillas', label: 'Zapatillas', plural: 'Zapatillas', slot: 'shoes', warmth: 1, formality: 1.5, shape: 'sneaker', fabric: 'piel' },
  { id: 'zapatos', label: 'Zapatos', plural: 'Zapatos', slot: 'shoes', warmth: 1, formality: 4, shape: 'loafer', fabric: 'piel' },
  { id: 'botas', label: 'Botas', plural: 'Botas', slot: 'shoes', warmth: 3, formality: 3, shape: 'boot', fabric: 'piel' },
  { id: 'reloj', label: 'Reloj', plural: 'Relojes', slot: 'accessory', warmth: 0, formality: 3.5, shape: 'watch', fabric: 'metal' },
  { id: 'bolso', label: 'Bolso', plural: 'Bolsos', slot: 'accessory', warmth: 0, formality: 3, shape: 'tote', fabric: 'piel' },
  { id: 'accesorio', label: 'Accesorio', plural: 'Accesorios', slot: 'accessory', warmth: 0, formality: 3, shape: null, fabric: 'piel' },
]
export const CAT = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<CategoryId, CategoryDef>
export const slotOf = (c: CategoryId): Slot => CAT[c].slot

export interface StyleDef { id: StyleId; label: string; line: string; formality: number; /** croma medio que admite */ chroma: number; fits: FitId[]; near: StyleId[] }
export const STYLES: StyleDef[] = [
  { id: 'minimalista', label: 'Minimalista', line: 'Líneas limpias, pocas piezas, todas precisas.', formality: 3, chroma: 0.02, fits: ['regular', 'relajado'], near: ['contemporaneo', 'lujo-informal'] },
  { id: 'urbano', label: 'Urbano', line: 'Volumen, capas y calzado con presencia.', formality: 1.5, chroma: 0.08, fits: ['oversize', 'relajado'], near: ['deportivo', 'vanguardista'] },
  { id: 'elegante-informal', label: 'Elegante informal', line: 'Sastrería sin corbata.', formality: 3.5, chroma: 0.04, fits: ['regular', 'entallado'], near: ['clasico', 'lujo-informal'] },
  { id: 'contemporaneo', label: 'Contemporáneo', line: 'Proporción actual sobre básicos impecables.', formality: 3, chroma: 0.05, fits: ['relajado', 'regular'], near: ['minimalista', 'vanguardista'] },
  { id: 'clasico', label: 'Clásico', line: 'Lo que funcionaba hace treinta años y funcionará en treinta más.', formality: 3.8, chroma: 0.05, fits: ['regular', 'entallado'], near: ['formal', 'elegante-informal'] },
  { id: 'deportivo', label: 'Deportivo', line: 'Comodidad técnica, movimiento libre.', formality: 1, chroma: 0.1, fits: ['regular', 'relajado'], near: ['urbano'] },
  { id: 'lujo-informal', label: 'Lujo informal', line: 'Materiales nobles que no levantan la voz.', formality: 3.3, chroma: 0.03, fits: ['relajado', 'regular'], near: ['minimalista', 'elegante-informal'] },
  { id: 'formal', label: 'Formal', line: 'Estructura, contraste y rigor.', formality: 4.7, chroma: 0.02, fits: ['entallado', 'slim'], near: ['clasico'] },
  { id: 'vintage', label: 'Vintage', line: 'Tonos tostados y prendas con historia.', formality: 2.4, chroma: 0.1, fits: ['relajado', 'regular'], near: ['clasico', 'urbano'] },
  { id: 'vanguardista', label: 'Vanguardista', line: 'Siluetas que hacen una pregunta.', formality: 3, chroma: 0.12, fits: ['oversize', 'entallado'], near: ['contemporaneo', 'urbano'] },
]
export const STYLE = Object.fromEntries(STYLES.map((s) => [s.id, s])) as Record<StyleId, StyleDef>

export interface OccasionDef { id: OccasionId; label: string; formality: number; tolerance: number; styles: StyleId[]; time: 'mañana' | 'tarde' | 'noche'; phrase: string }
export const OCCASIONS: OccasionDef[] = [
  { id: 'diario', label: 'Diario', formality: 2.3, tolerance: 1.3, styles: [], time: 'mañana', phrase: 'el día a día' },
  { id: 'trabajo', label: 'Trabajo', formality: 3.4, tolerance: 0.9, styles: ['elegante-informal', 'clasico', 'minimalista'], time: 'mañana', phrase: 'una jornada de trabajo' },
  { id: 'universidad', label: 'Universidad', formality: 1.9, tolerance: 1.1, styles: ['urbano', 'contemporaneo'], time: 'mañana', phrase: 'la universidad' },
  { id: 'cena', label: 'Cena', formality: 3.5, tolerance: 0.9, styles: ['elegante-informal', 'lujo-informal'], time: 'noche', phrase: 'una cena' },
  { id: 'cita', label: 'Cita', formality: 3.1, tolerance: 1, styles: ['contemporaneo', 'elegante-informal'], time: 'noche', phrase: 'una cita' },
  { id: 'fiesta', label: 'Fiesta', formality: 3, tolerance: 1.3, styles: ['vanguardista', 'contemporaneo'], time: 'noche', phrase: 'una fiesta' },
  { id: 'boda', label: 'Boda', formality: 4.5, tolerance: 0.6, styles: ['formal', 'clasico'], time: 'tarde', phrase: 'una boda' },
  { id: 'viaje', label: 'Viaje', formality: 2, tolerance: 1.1, styles: ['deportivo', 'minimalista'], time: 'mañana', phrase: 'un viaje' },
  { id: 'deporte', label: 'Deporte', formality: 1, tolerance: 0.7, styles: ['deportivo'], time: 'mañana', phrase: 'hacer deporte' },
  { id: 'especial', label: 'Evento especial', formality: 4, tolerance: 0.9, styles: ['formal', 'elegante-informal'], time: 'noche', phrase: 'un evento especial' },
]
export const OCCASION = Object.fromEntries(OCCASIONS.map((o) => [o.id, o])) as Record<OccasionId, OccasionDef>

export const FITS: { id: FitId; label: string; line: string }[] = [
  { id: 'oversize', label: 'Oversize', line: 'Una talla de aire, hombro caído' },
  { id: 'relajado', label: 'Relajado', line: 'Holgado sin perder la forma' },
  { id: 'regular', label: 'Regular', line: 'Recto, el equilibrio' },
  { id: 'slim', label: 'Slim', line: 'Cerca del cuerpo' },
  { id: 'entallado', label: 'Entallado', line: 'Marca cintura y hombro' },
]
export const FABRICS: { id: FabricId; label: string }[] = [
  { id: 'jersey', label: 'Punto de algodón' }, { id: 'popelina', label: 'Popelina' }, { id: 'felpa', label: 'Felpa' }, { id: 'punto', label: 'Lana tricotada' },
  { id: 'lana', label: 'Paño de lana' }, { id: 'sarga', label: 'Sarga de algodón' }, { id: 'denim', label: 'Denim' }, { id: 'piel', label: 'Piel' },
  { id: 'saten', label: 'Satén' }, { id: 'nailon', label: 'Nailon' }, { id: 'lona', label: 'Lona' }, { id: 'metal', label: 'Metal' },
]
/** Marcas y tiendas reales que la persona puede elegir como preferencia. DRESSUP no afirma relación comercial con ellas. */
export const BRANDS = ['COS', 'Arket', 'Massimo Dutti', 'Zara', 'Uniqlo', 'Mango', 'Acne Studios', 'A.P.C.', 'Carhartt WIP', 'Nike', 'Adidas', 'New Balance', "Levi's", 'Loewe', 'Ami Paris', 'Ralph Lauren', 'Lemaire', 'Stüssy', 'The North Face', 'Dr. Martens']
export const STORES: { id: string; name: string; domain: string }[] = [
  { id: 'zara', name: 'Zara', domain: 'zara.com' }, { id: 'cos', name: 'COS', domain: 'cos.com' }, { id: 'arket', name: 'Arket', domain: 'arket.com' },
  { id: 'massimo', name: 'Massimo Dutti', domain: 'massimodutti.com' }, { id: 'mango', name: 'Mango', domain: 'mango.com' }, { id: 'uniqlo', name: 'Uniqlo', domain: 'uniqlo.com' },
  { id: 'zalando', name: 'Zalando', domain: 'zalando.es' }, { id: 'eci', name: 'El Corte Inglés', domain: 'elcorteingles.es' }, { id: 'vinted', name: 'Vinted', domain: 'vinted.es' }, { id: 'mrporter', name: 'Mr Porter', domain: 'mrporter.com' }, { id: 'nap', name: 'Net-a-Porter', domain: 'net-a-porter.com' },
]
