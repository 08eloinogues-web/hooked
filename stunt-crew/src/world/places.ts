import type { PlaceId } from '../org/catalog';

/** How a location looks and sounds, beyond what is baked into it. Adding a place is a bake and one of these. */
export interface PlaceLook { /** cuatro paredes: sin cielo ni niebla */ indoor?: boolean; /** ambient level compared with the stage */ light: number; far: number; sea: number; night: boolean; water: boolean; background: number; fog: [color: [number, number, number], near: number, far: number]; /** sun shadow: distance, half width, top, bottom, far */ sun: [number, number, number, number, number]; beams: boolean; /** the sheet of printed signs has doubled in size since this place was baked */ print?: number }
export const LOOKS: Record<Exclude<PlaceId, 'warehouse' | 'pueblo'>, PlaceLook> = {
  trastienda: { indoor: true, light: 1.12, far: 60, sea: 0, night: true, water: false, background: 0x05070c, fog: [[0.02, 0.02, 0.03], 40, 90], sun: [22, 9, 8, -8, 40], beams: false },
};
