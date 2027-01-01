import { Store } from './store';

export type Quality = 'low' | 'medium' | 'high' | 'ultra';
export interface Settings {
  quality: Quality | 'auto';
  fov: number; sensitivity: number; invertY: boolean; cameraShake: number;
  volume: number; /** frases dichas en alto con las voces del dispositivo */ voces: boolean; /** lista de tareas y flecha en la base */ indica: boolean; /** contestar con ayuda de Claude a lo que se escribe */ ia: boolean; /** desde los ojos o desde detrás, por un hombro o por el otro */ vista: 'primera' | 'tercera';
}
const KEY = 'bajo-mano.settings.v1';
const DEFAULTS: Settings = { quality: 'auto', fov: 58, sensitivity: 1, invertY: false, cameraShake: 1, volume: 0.8, voces: false, indica: true, ia: false, vista: 'primera' };

function load(): Settings {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return { ...DEFAULTS }; }
}
export const settings = new Store<Settings>(load());
settings.subscribe(() => { try { localStorage.setItem(KEY, JSON.stringify(settings.get())); } catch { /* storage may be blocked */ } });
export const resetSettings = () => settings.set(DEFAULTS);

/** What each tier turns on. Everything expensive is listed here and nowhere else. */
export interface Tier {
  pixelRatio: number; minScale: number; shadow: number; spotShadows: boolean;
  ao: false | { samples: number; scale: number }; bloom: boolean; aa: 'fxaa' | 'smaa'; shafts: boolean; dust: number; dof: boolean; anisotropy: number;
}
export const TIERS: Record<Quality, Tier> = {
  low:    { pixelRatio: 1,    minScale: 0.6,  shadow: 1024, spotShadows: false, ao: false, bloom: false, aa: 'fxaa', shafts: false, dust: 0, dof: false, anisotropy: 2 },
  medium: { pixelRatio: 1.25, minScale: 0.65, shadow: 1536, spotShadows: true, ao: { samples: 8, scale: 0.5 }, bloom: true, aa: 'fxaa', shafts: true, dust: 300, dof: false, anisotropy: 4 },
  high:   { pixelRatio: 1.5,  minScale: 0.7,  shadow: 2048, spotShadows: true, ao: { samples: 12, scale: 0.5 }, bloom: true, aa: 'smaa', shafts: true, dust: 700, dof: true, anisotropy: 8 },
  ultra:  { pixelRatio: 2,    minScale: 0.8,  shadow: 3072, spotShadows: true, ao: { samples: 16, scale: 1 }, bloom: true, aa: 'smaa', shafts: true, dust: 1200, dof: true, anisotropy: 16 },
};
