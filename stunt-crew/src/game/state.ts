import { Store } from '../core/store';
import type { Entry } from '../org/org';
import type { PersonId } from '../org/catalog';
import type { TiendaId } from '../org/tiendas';

export type Screen = 'loading' | 'cover' | 'menu' | 'play' | 'paused' | 'error';
export type PromptKey = 'interact' | 'action' | 'jump' | 'sprint' | 'move' | 'look' | 'hold' | 'turn' | 'trazo' | 'updown' | 'pull' | 'rotate' | 'leave' | 'aim' | 'phone' | 'bolsa' | 'recarga' | 'guardar' | 'drive' | 'handbrake' | 'yes' | 'no' | 'click' | 'quarter' | 'tip' | 'crouch' | 'view' | 'vuelca' | 'endereza' | 'lados';
export interface Prompt { key: PromptKey; text: string }
/** Dónde está quien juega: en su local, en la calle o de paso. '' es sin empezar. */
export type Phase = '' | 'base' | 'mundo' | 'travel' | 'night';
export interface Opcion { text: string; note?: string; precio?: string; img?: string; off?: boolean; main?: boolean }
/** Una venta cara a cara: cómo va, con qué y a qué precio. */
export interface Trato { fase: 'habla' | 'elige' | 'manos' | 'opina' | 'precio' | 'fin'; interes: number; interesT: string; estado: string; val: { v: number; t: string; de: string } | null; prod: { p: string; q: number; name: string; cal: string; hay: number } | null; n: number; max: number; pr: number; base: number; contra: number; final: boolean }
/** Una conversación con alguien que está delante. */
export interface Dialogo { id: number; who: string; role: string; text: string; ops: Opcion[]; /** se le puede decir algo con palabras propias */ libre?: boolean; /** está pensando qué contestar */ piensa?: boolean; id_?: string; trato?: Trato; /** la bolsa, pieza a pieza, delante de un agente */ registro?: RegistroV }
export interface RegistroV { piezas: { k: number; img: string; name: string; n: number; visto: boolean; mal: boolean; que: string }[]; foco: number; mira: boolean; tension: number; fase: 'mira' | 'fin'; sel: number }
/** lo que queda escrito al salir de comisaría */
export interface Parte { dinero: number; cosas: { img: string; name: string; n: number }[]; lugar: string; veces: number; guardado: number }
export interface TaskView { id: string; text: string; count: string; done: boolean }
export interface Night { day: number; in: number; out: number; made: number; wages: number; rent: number; orders: number; oops: number; lost: number; balance: number; books: Entry[]; guest?: boolean }
export interface UiState {
  screen: Screen; settings: boolean; progress: number; prompts: Prompt[]; zone: string; zoneId: number; device: 'keys' | 'pad'; backend: string; quality: string; entering: boolean; error: string; /** cuánto falta para llegar, de 0 a 1 */ carga: number; /** está tardando de más: se ofrece el arranque ligero */ tarda: boolean;
  phase: Phase; line: { id: number; who: string; role: string; text: string; hold: number } | null; tasks: TaskView[]; meter: { label: string; v: number; lo?: number; hi?: number; raya?: boolean } | null;
  /** el papel de la detención */ parte: Parte | null; /** alguien llama */ llamada: { who: PersonId; n: number } | null; /** quién está escribiendo */ escribe: PersonId[]; clock: string; banner: { id: number; text: string; hot: boolean } | null; card: { top: string; title: string; note: string } | null; phone: boolean; /** el móvil sube hasta la vista, o ya está delante */ enMano: '' | 'sube' | 'lista'; /** por dónde se abre */ pagina: { app: string; id?: string } | null; /** lo que se ha marcado en el mapa */ meta: string; /** el inventario abierto */ bolsa: boolean; /** los recibos de hoy, en la mano */ recibo: boolean; /** lo que se mira en una tienda */ tienda: { id: TiendaId | 'autos'; sel: string } | null; /** delante del espejo; `mio`, con ropa ya pagada */ probador: { mio: boolean; cat: string; n: number } | null; dialogo: Dialogo | null; /** la pistola en la mano */ arma: { balas: number; cargadores: number; apunta: boolean; recarga: number; abre: number } | null; /** velocidad al volante, en km/h */ coche: { v: number; chapa: number } | null; toast: { id: number; top: string; title: string; text: string } | null;
  /** el día que se acaba de cerrar */ night: Night | null; alert: string;
  /** quién más está en la partida */
  /** una escena en marcha: subtítulo y rótulo */ cine: { id: number; who: string; text: string; hold: number; tu: boolean; rotulo: [string, string] | null; skip: boolean } | null;
  crew: { status: 'off' | 'joining' | 'on'; code: string; reach: string; mates: { id: string; name: string }[] }; coop: boolean; /** ya se ve la ciudad de verdad detrás del menú */ ciudad: boolean; /** qué hoja del menú está abierta */ hoja: '' | 'partidas' | 'creditos';
  /** el trabajo que ocupa la pantalla */ centro: import('../play/hands/Centro').CentroV | null;
  /** primera persona: qué hay bajo el punto de mira y cómo va */
  hand: { label: string; v: number; band: [number, number] | null; kind: string; busy: boolean; mudo?: boolean } | null; pop: { id: number; text: string; good: boolean } | null;
}
/** Todo lo que la interfaz sabe del juego. */
export const IDLE = { phase: '' as Phase, line: null, tasks: [], meter: null, centro: null, clock: '', banner: null, card: null, night: null, alert: '', parte: null, phone: false, enMano: '' as '' | 'sube' | 'lista', pagina: null, meta: '', bolsa: false, recibo: false, tienda: null, probador: null, dialogo: null, llamada: null, escribe: [] as PersonId[], cine: null, arma: null, coche: null, toast: null, hand: null, pop: null };
export const ui = new Store<UiState>({ screen: 'loading', settings: false, progress: 0, prompts: [], zone: '', zoneId: 0, device: 'keys', backend: '', quality: '', entering: false, error: '', carga: 0, tarda: false, coop: false, ciudad: false, hoja: '', crew: { status: 'off', code: '', reach: '', mates: [] }, ...IDLE });
