import type { PlaceId } from '../org/catalog';

/** How a location looks and sounds, beyond what is baked into it. Adding a place is a bake and one of these. */
export interface PlaceLook { /** cuatro paredes: sin cielo ni niebla */ indoor?: boolean; /** ambient level compared with the stage */ light: number; far: number; sea: number; night: boolean; water: boolean; background: number; fog: [color: [number, number, number], near: number, far: number]; /** sun shadow: distance, half width, top, bottom, far */ sun: [number, number, number, number, number]; beams: boolean; /** the sheet of printed signs has doubled in size since this place was baked */ print?: number }
export const LOOKS: Record<Exclude<PlaceId, 'warehouse'>, PlaceLook> = {
  trastienda: { indoor: true, light: 1.12, far: 60, sea: 0, night: true, water: false, background: 0x05070c, fog: [[0.02, 0.02, 0.03], 40, 90], sun: [22, 9, 8, -8, 40], beams: false },
  port: { light: 0.6, far: 900, sea: 0.05, night: false, water: true, background: 0x9a9a9c, fog: [[0.4, 0.41, 0.46], 70, 620], sun: [130, 98, 46, -34, 260], beams: false, print: 0.5 },
  alder: { light: 0.68, far: 760, sea: 0, night: true, water: false, background: 0x07090f, fog: [[0.018, 0.022, 0.036], 30, 260], sun: [60, 34, 24, -24, 120], beams: true },
};
