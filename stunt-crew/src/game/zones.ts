export interface Zone { name: string; min: [number, number, number]; max: [number, number, number] }
/** First match wins, so the raised control room is tested before the floor beneath it. */
export const ZONES: Zone[] = [
  { name: 'Oficina de arriba', min: [17.2, 2.9, -17], max: [26, 9, -5.6] },
  { name: 'Invernadero', min: [-3.6, 0, -17], max: [12, 6, -4.2] },
  { name: 'Zona de carga', min: [-8, 0, -4.2], max: [9, 3, 4.6] },
  { name: 'Taller', min: [-26, 0, 3.5], max: [-11.5, 5, 17] },
  { name: 'Zona de pruebas', min: [2.5, 0, 4.6], max: [26, 9, 17] },
  { name: 'Almacén', min: [-26, 0, -17], max: [-12.5, 5, -2.5] },
];
export const zoneAt = (x: number, y: number, z: number) => ZONES.find((q) => x >= q.min[0] && x <= q.max[0] && y >= q.min[1] - 0.2 && y <= q.max[1] && z >= q.min[2] && z <= q.max[2])?.name ?? '';
