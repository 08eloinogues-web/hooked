import { Store } from '../core/store';
import type { Difficulty, ProductionId } from '../career/catalog';
import type { Slip } from '../career/career';

export type Screen = 'loading' | 'cover' | 'menu' | 'play' | 'paused' | 'error';
export type PromptKey = 'interact' | 'action' | 'jump' | 'sprint' | 'move' | 'look' | 'hold' | 'turn' | 'updown' | 'pull' | 'rotate' | 'leave' | 'aim' | 'slide' | 'zoom' | 'phone' | 'drive' | 'handbrake' | 'yes' | 'no' | 'click' | 'quarter' | 'tip' | 'crouch' | 'view';
export interface Prompt { key: PromptKey; text: string }
/** '' is Free Studio. Everything else is a stage of a career production. */
export type Phase = '' | 'office' | 'travel' | 'prep' | 'places' | 'slate' | 'take' | 'cut' | 'rushes' | 'slip';
export interface TaskView { id: string; text: string; count: string; done: boolean }
export interface Verdict { ok: boolean; title: string; note: string; score: number; final?: boolean }
export interface UiState {
  screen: Screen; settings: boolean; progress: number; prompts: Prompt[]; zone: string; zoneId: number; device: 'keys' | 'pad'; backend: string; quality: string; entering: boolean; error: string;
  phase: Phase; job: ProductionId | ''; difficulty: Difficulty; take: number; line: { id: number; who: string; role: string; text: string; hold: number } | null; offer: { n: number; id: ProductionId; difficulty: Difficulty } | null; tasks: TaskView[]; meter: { label: string; v: number; lo?: number; hi?: number } | null;
  clock: string; banner: { id: number; text: string; hot: boolean } | null; card: { top: string; title: string; note: string } | null; finder: { score: number; hint: string } | null; verdict: Verdict | null; slip: (Slip & { title: string; record: boolean; levelUp: number; takes: number }) | null; phone: boolean; toast: { id: number; top: string; title: string; text: string } | null;
  /** who else is on set */
  crew: { status: 'off' | 'joining' | 'on'; code: string; reach: string; mates: { id: string; name: string }[] }; coop: boolean;
  /** first person: what the reticle is on, and how the work is going */
  hand: { label: string; v: number; band: [number, number] | null; kind: string; busy: boolean } | null; pop: { id: number; text: string; good: boolean } | null;
}
/** Everything React is allowed to know about the game. */
export const IDLE = { phase: '' as Phase, job: '' as ProductionId | '', take: 0, line: null, offer: null, tasks: [], meter: null, clock: '', banner: null, card: null, finder: null, verdict: null, slip: null, phone: false, toast: null, hand: null, pop: null };
export const ui = new Store<UiState>({ screen: 'loading', settings: false, progress: 0, prompts: [], zone: '', zoneId: 0, device: 'keys', backend: '', quality: '', entering: false, error: '', difficulty: 0, coop: false, crew: { status: 'off', code: '', reach: '', mates: [] }, ...IDLE });
