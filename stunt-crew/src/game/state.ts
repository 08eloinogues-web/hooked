import { Store } from '../core/store';
import type { Difficulty, ProductionId } from '../org/catalog';
import type { Entry, Slip } from '../org/org';

export type Screen = 'loading' | 'cover' | 'menu' | 'play' | 'paused' | 'error';
export type PromptKey = 'interact' | 'action' | 'jump' | 'sprint' | 'move' | 'look' | 'hold' | 'turn' | 'updown' | 'pull' | 'rotate' | 'leave' | 'aim' | 'phone' | 'bolsa' | 'recarga' | 'guardar' | 'drive' | 'handbrake' | 'yes' | 'no' | 'click' | 'quarter' | 'tip' | 'crouch' | 'view';
export interface Prompt { key: PromptKey; text: string }
/** Dónde está quien juega: en su local, en la calle, en un trabajo o de paso. '' es sin empezar. */
export type Phase = '' | 'base' | 'mundo' | 'travel' | 'prep' | 'faena' | 'cierre' | 'slip' | 'night';
export interface Opcion { text: string; note?: string; precio?: string; img?: string; off?: boolean; main?: boolean }
/** Una conversación con alguien que está delante. */
export interface Dialogo { id: number; who: string; role: string; text: string; ops: Opcion[] }
export interface TaskView { id: string; text: string; count: string; done: boolean }
export interface Verdict { ok: boolean; title: string; note: string; score: number }
export interface Night { day: number; in: number; out: number; made: number; wages: number; rent: number; orders: number; oops: number; lost: number; balance: number; books: Entry[]; guest?: boolean }
export interface UiState {
  screen: Screen; settings: boolean; progress: number; prompts: Prompt[]; zone: string; zoneId: number; device: 'keys' | 'pad'; backend: string; quality: string; entering: boolean; error: string;
  phase: Phase; job: ProductionId | ''; difficulty: Difficulty; line: { id: number; who: string; role: string; text: string; hold: number } | null; tasks: TaskView[]; meter: { label: string; v: number; lo?: number; hi?: number } | null;
  clock: string; banner: { id: number; text: string; hot: boolean } | null; card: { top: string; title: string; note: string } | null; verdict: Verdict | null; slip: (Slip & { title: string; record: boolean; levelUp: number }) | null; phone: boolean; /** por dónde se abre */ pagina: { app: string; id?: string } | null; /** lo que se ha marcado en el mapa */ meta: string; /** la bolsa abierta */ bolsa: boolean; dialogo: Dialogo | null; /** la pistola en la mano */ arma: { balas: number; cargadores: number; apunta: boolean; recarga: number; abre: number } | null; /** velocidad al volante, en km/h */ coche: { v: number; chapa: number } | null; toast: { id: number; top: string; title: string; text: string } | null;
  /** el día que se acaba de cerrar */ night: Night | null; alert: string;
  /** quién más está en la partida */
  crew: { status: 'off' | 'joining' | 'on'; code: string; reach: string; mates: { id: string; name: string }[] }; coop: boolean;
  /** primera persona: qué hay bajo el punto de mira y cómo va */
  hand: { label: string; v: number; band: [number, number] | null; kind: string; busy: boolean } | null; pop: { id: number; text: string; good: boolean } | null;
}
/** Todo lo que la interfaz sabe del juego. */
export const IDLE = { phase: '' as Phase, job: '' as ProductionId | '', line: null, tasks: [], meter: null, clock: '', banner: null, card: null, verdict: null, slip: null, night: null, alert: '', phone: false, pagina: null, meta: '', bolsa: false, dialogo: null, arma: null, coche: null, toast: null, hand: null, pop: null };
export const ui = new Store<UiState>({ screen: 'loading', settings: false, progress: 0, prompts: [], zone: '', zoneId: 0, device: 'keys', backend: '', quality: '', entering: false, error: '', difficulty: 0, coop: false, crew: { status: 'off', code: '', reach: '', mates: [] }, ...IDLE });
