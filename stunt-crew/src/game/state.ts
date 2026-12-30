import { Store } from '../core/store';

export type Screen = 'loading' | 'cover' | 'menu' | 'play' | 'paused' | 'error';
export interface Prompt { key: 'interact' | 'action' | 'jump' | 'sprint' | 'move' | 'look'; text: string }
export interface UiState { screen: Screen; settings: boolean; progress: number; prompts: Prompt[]; zone: string; zoneId: number; device: 'keys' | 'pad'; backend: string; quality: string; entering: boolean; error: string }
/** Everything React is allowed to know about the game. */
export const ui = new Store<UiState>({ screen: 'loading', settings: false, progress: 0, prompts: [], zone: '', zoneId: 0, device: 'keys', backend: '', quality: '', entering: false, error: '' });
