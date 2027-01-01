import { Store } from './store';

export type Quality = 'low' | 'medium' | 'high' | 'ultra';
export interface Settings {
  quality: Quality | 'auto';
  fov: number; sensitivity: number; invertY: boolean; cameraShake: number;
  volume: number; /** música y voces, cada una por su lado */ musica: number; vozVol: number; /** voces grabadas, un murmullo o las del dispositivo */ habla: 'voz' | 'murmullo' | 'aparato'; /** lista de tareas y flecha en la base */ indica: boolean; /** contestar con ayuda de Claude a lo que se escribe */ ia: boolean; /** desde los ojos o desde detrás, por un hombro o por el otro */ vista: 'primera' | 'tercera';
}
const KEY = 'bajo-mano.settings.v1';
const DEFAULTS: Settings = { quality: 'auto', fov: 58, sensitivity: 1, invertY: false, cameraShake: 1, volume: 0.8, musica: 0.8, vozVol: 1, habla: 'voz', indica: true, ia: false, vista: 'primera' };

function load(): Settings {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return { ...DEFAULTS }; }
}
export const settings = new Store<Settings>(load());
settings.subscribe(() => { try { localStorage.setItem(KEY, JSON.stringify(settings.get())); } catch { /* storage may be blocked */ } });
export const resetSettings = () => settings.set(DEFAULTS);

/** What each tier turns on. Everything expensive is listed here and nowhere else. */
export interface Tier {
  pixelRatio: number; minScale: number; shadow: number; spotShadows: boolean;
  ao: false | { samples: number; scale: number }; bloom: boolean; aa: 'fxaa' | 'smaa'; /** realce final, de 0 a 1 */ nitidez: number; shafts: boolean; dust: number; dof: boolean; anisotropy: number;
}
export const TIERS: Record<Quality, Tier> = {
  low:    { pixelRatio: 1,    minScale: 0.6,  shadow: 1024, spotShadows: false, ao: false, bloom: false, aa: 'fxaa', nitidez: 0, shafts: false, dust: 0, dof: false, anisotropy: 2 },
  medium: { pixelRatio: 1.25, minScale: 0.65, shadow: 1536, spotShadows: true, ao: { samples: 8, scale: 0.5 }, bloom: true, aa: 'fxaa', nitidez: 0.7, shafts: true, dust: 300, dof: false, anisotropy: 4 },
  high:   { pixelRatio: 1.5,  minScale: 0.7,  shadow: 2048, spotShadows: true, ao: { samples: 12, scale: 0.5 }, bloom: true, aa: 'smaa', nitidez: 0.6, shafts: true, dust: 700, dof: true, anisotropy: 8 },
  ultra:  { pixelRatio: 2,    minScale: 0.8,  shadow: 3072, spotShadows: true, ao: { samples: 16, scale: 1 }, bloom: true, aa: 'smaa', nitidez: 0.6, shafts: true, dust: 1200, dof: true, anisotropy: 16 },
};

/** Arranque ligero: WebGL y calidad baja, para el aparato que no ha podido con la normal. Se quita al elegir calidad a mano. */
const LIG = 'bajo-mano-ligero';
export function ligero() { try { return localStorage.getItem(LIG) === '1'; } catch { return false; } }
export function ponLigero(on: boolean) { try { if (on) localStorage.setItem(LIG, '1'); else localStorage.removeItem(LIG); } catch { /* sin almacén */ } }
/** Safari, en Mac, iPad o iPhone: empieza en calidad media, que es donde va suelto. */
export const SAFARI = typeof navigator !== 'undefined' && /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Edg|Android/.test(navigator.userAgent);
export function aligera() { ponLigero(true); location.reload(); }
