// Equipo prestado e idéntico para todos en las competiciones.
import { GEAR, zoneById } from './data.js';
export const LENT_SPEED = 55; // picadas ágiles para que las rondas tengan ritmo
export function lendGear(s) { s.lent = true; s.tutorial = true; s.level = 10; s.wear = {}; for (const g of GEAR) if (g.slot === 'lure') s.gear[g.id] = 1; Object.assign(s.gear, { glaciar: 3, brisa: 3, trenzado: 3, acero: 1, boya: 1 }); s.equip = { rod: 'glaciar', reel: 'brisa', line: 'trenzado', hook: 'acero', lure: 'cuchara', acc: 'boya' }; s.zones = Object.keys(zoneById); }
