import { PRODUCT_IDS, ProductId, Quality } from './catalog';
/** El mobiliario del local: qué es, cuánto cuesta, cuánto ocupa y para qué sirve. */
export type MuebleId = 'armario' | 'vitrina' | 'cajonera' | 'nevera' | 'rack' | 'caja' | 'archivador' | 'mesa' | 'despacho' | 'silla' | 'sofa' | 'lampara' | 'ventilador' | 'radio' | 'alfombra' | 'corcho' | 'pale';
export interface MuebleDef { id: MuebleId; name: string; grupo: 'Guardar' | 'Trabajar' | 'Estar'; price: number; level: number; text: string; /** ancho, alto y fondo */ m: [number, number, number]; /** unidades que guarda */ cabe: number; /** lo a gusto que se está con él */ amb: number }
const d = (id: MuebleId, name: string, grupo: MuebleDef['grupo'], price: number, level: number, m: [number, number, number], cabe: number, amb: number, text: string): MuebleDef => ({ id, name, grupo, price, level, m, cabe, amb, text });
export const MUEBLES: Record<MuebleId, MuebleDef> = Object.fromEntries([
  d('armario', 'Armario de chapa', 'Guardar', 70, 0, [0.92, 1.86, 0.46], 24, 0, 'Dos puertas y cuatro baldas. Cierra y no se ve nada.'),
  d('cajonera', 'Cajonera de taller', 'Guardar', 110, 0, [0.74, 0.96, 0.5], 20, 1, 'Cinco cajones forrados de espuma. Rueda, pero solo cuando no quieres.'),
  d('rack', 'Estantería de ángulo', 'Guardar', 90, 1, [1.3, 1.9, 0.46], 32, 0, 'Todo a la vista y todo a mano. Para bien y para mal.'),
  d('nevera', 'Nevera antigua', 'Guardar', 160, 1, [0.66, 1.62, 0.62], 16, 2, 'Zumba, guarda y da conversación.'),
  d('vitrina', 'Vitrina de botica', 'Guardar', 240, 1, [1.06, 1.94, 0.44], 18, 4, 'Puertas de cristal. El género parece el doble de serio.'),
  d('caja', 'Caja fuerte', 'Guardar', 420, 2, [0.54, 0.62, 0.56], 12, 1, 'La combinación es la que te imaginas. Lo de dentro no lo encuentra nadie.'),
  d('archivador', 'Archivador', 'Trabajar', 60, 0, [0.46, 1.06, 0.58], 0, 2, 'Tres cajones de papeles y una planta normal, de coartada.'),
  d('mesa', 'Banco de trabajo', 'Trabajar', 80, 0, [1.5, 0.96, 0.7], 0, 1, 'Con tornillo. Una puesta a punto al día alarga la vida a las máquinas.'),
  d('despacho', 'Mesa de despacho', 'Trabajar', 190, 1, [1.3, 1.16, 0.68], 0, 5, 'Con flexo y sumadora. Aquí se miran las cuentas.'),
  d('corcho', 'Corcho con hilos', 'Trabajar', 35, 0, [1.16, 0.8, 0.05], 0, 2, 'Va en la pared. Encargos, nombres y un hilo rojo que lo explica todo.'),
  d('silla', 'Silla giratoria', 'Estar', 40, 0, [0.52, 0.78, 0.52], 0, 2, 'Gira. No hace falta más.'),
  d('sofa', 'Sofá de segunda mano', 'Estar', 150, 0, [1.62, 0.84, 0.8], 0, 6, 'Una cabezada y pasa una hora.'),
  d('lampara', 'Lámpara de pie', 'Estar', 55, 0, [0.4, 1.62, 0.4], 0, 4, 'Se enciende y se apaga. La mitad del trabajo es la luz.'),
  d('ventilador', 'Ventilador', 'Estar', 45, 0, [0.44, 1.32, 0.42], 0, 2, 'Mueve el aire y a veces los papeles.'),
  d('radio', 'Radio de válvulas', 'Estar', 95, 0, [0.54, 0.9, 0.38], 0, 5, 'Coge una sola emisora. Es buena.'),
  d('alfombra', 'Alfombra redonda', 'Estar', 60, 0, [1.98, 0.01, 1.98], 0, 4, 'Tapa la mancha. Todas las manchas.'),
  d('pale', 'Palé', 'Estar', 12, 0, [1.2, 0.14, 1.0], 0, 0, 'Es un palé. A la gente le gustan.'),
].map((q) => [q.id, q])) as Record<MuebleId, MuebleDef>;
export const MUEBLE_IDS = Object.keys(MUEBLES) as MuebleId[];
export type Donde = 'trastienda' | 'warehouse';
/** Un mueble de los tuyos. Sin sitio, espera embalado. `d` es lo que hay en cada hueco. */
export interface Mueble { id: number; k: MuebleId; b: Donde | ''; x: number; z: number; yaw: number; d: string[] }
const P = Math.PI, de = (id: number, k: MuebleId, b: Donde, x: number, z: number, yaw: number): Mueble => ({ id, k, b, x, z, yaw, d: [] });
/** Lo que ya estaba cuando llegaste. */
export const HEREDADO = (): Mueble[] => [
  de(1, 'armario', 'trastienda', -1.36, -4.7, 0), de(2, 'mesa', 'trastienda', 2.95, 1.75, 0), de(3, 'archivador', 'trastienda', 2.66, -4.62, 0), de(4, 'silla', 'trastienda', 3.5, 2.4, 2.7), de(5, 'lampara', 'trastienda', 1.3, -3.05, 0), de(6, 'radio', 'trastienda', -1.42, 4.72, P),
  de(8, 'rack', 'warehouse', -10.6, -7.3, P / 2), de(9, 'mesa', 'warehouse', 3.5, 5.1, 0), de(10, 'pale', 'warehouse', 6.6, -1.1, 0.1), de(11, 'lampara', 'warehouse', 7.6, 5.0, 0), de(12, 'silla', 'warehouse', 3.9, 5.8, 2.8), de(13, 'cajonera', 'warehouse', 5.1, 5.1, 0),
];
export const clave = (p: ProductId, q: Quality) => p + q, lee = (k: string): { p: ProductId; q: Quality } => ({ p: k.slice(0, -1) as ProductId, q: +k.slice(-1) as Quality });
export const cabida = (L: Mueble[]) => L.reduce((a, m) => a + (m.b ? MUEBLES[m.k].cabe : 0), 0), ambiente = (L: Mueble[], b: Donde) => L.reduce((a, m) => a + (m.b === b ? MUEBLES[m.k].amb : 0), 0);
/** Reparte el género por los huecos: respeta lo que ya está puesto y guarda lo nuevo en el primer sitio libre. Null si no cambia nada. */
export function ordena(L: Mueble[], stock: Record<string, number>): Mueble[] | null {
  const queda = { ...stock }; let toca = false;
  const N = L.map((m) => { const n = m.b ? MUEBLES[m.k].cabe : 0, d2 = Array.from({ length: n }, (_, i) => { const k = m.d[i] ?? ''; if (k && (queda[k] ?? 0) > 0) { queda[k]--; return k; } if (k) toca = true; return ''; }); if (n !== m.d.length) toca = true; return { ...m, d: d2 }; });
  for (const m of N) for (let i = 0; i < m.d.length; i++) if (!m.d[i]) { const p = PRODUCT_IDS.flatMap((q) => [2, 1, 0].map((c) => q + c)).find((k) => (queda[k] ?? 0) > 0); if (!p) return toca ? N : null; queda[p]--; m.d[i] = p; toca = true; }
  return toca ? N : null;
}
/** Dónde está cada cosa: género por mueble, para el móvil. */
export const donde = (L: Mueble[], k: ProductId) => L.map((m) => ({ m, n: m.d.filter((q) => q && lee(q).p === k).length })).filter((q) => q.n);
