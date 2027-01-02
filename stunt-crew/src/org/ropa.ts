/** El vestuario: qué prendas existen, cuánto cuestan, en qué colores y qué dicen de quien las lleva. */
export type Ranura = 'torso' | 'piernas' | 'pies' | 'cabeza' | 'gafas' | 'cuello' | 'muneca';
export type Estilo = 'urbano' | 'deportivo' | 'trabajo' | 'elegante' | 'exclusivo';
export interface Prenda { id: string; name: string; ranura: Ranura; grupo: string; estilo: Estilo; price: number; level: number; colores: string[]; text: string; /** tapa también las piernas */ entero?: boolean }
/** Tintes sobrios, en sRGB. */
export const TINTES: Record<string, { name: string; hex: number }> = {
  grafito: { name: 'Grafito', hex: 0x34363a }, negro: { name: 'Negro', hex: 0x1b1b1d }, hueso: { name: 'Hueso', hex: 0xb9b2a2 }, blanco: { name: 'Blanco roto', hex: 0xd2cec4 }, marino: { name: 'Azul marino', hex: 0x232d40 }, oliva: { name: 'Oliva', hex: 0x4a4c38 }, tierra: { name: 'Tierra', hex: 0x6b513a }, vino: { name: 'Vino', hex: 0x4c2026 }, gris: { name: 'Gris', hex: 0x77797b }, acero: { name: 'Azul acero', hex: 0x4d5d6e }, indigo: { name: 'Índigo', hex: 0x3a4a63 }, arena: { name: 'Arena', hex: 0x93836a }, cuero: { name: 'Cuero', hex: 0x4a2f20 }, oro: { name: 'Oro viejo', hex: 0xa8843f }, plata: { name: 'Plata', hex: 0xa9abad }, natural: { name: 'De serie', hex: 0xbababa },
};
const p = (id: string, name: string, ranura: Ranura, grupo: string, estilo: Estilo, price: number, level: number, colores: string, text: string, entero = false): Prenda => ({ id, name, ranura, grupo, estilo, price, level, colores: colores.split(' '), text, entero });
export const PRENDAS: Prenda[] = [
  p('sudadera', 'Sudadera lisa', 'torso', 'Sudaderas', 'urbano', 45, 0, 'grafito negro oliva marino vino gris', 'Algodón pesado, sin una sola letra.'),
  p('deportiva', 'Sudadera técnica', 'torso', 'Sudaderas', 'deportivo', 70, 0, 'negro marino gris vino', 'Costura reforzada y ribete claro en la manga.'),
  p('camiseta', 'Camiseta ajustada', 'torso', 'Camisetas', 'urbano', 18, 0, 'negro blanco gris oliva vino marino', 'Cuello alto y manga corta. Aguanta lavados.'),
  p('basica', 'Camiseta holgada', 'torso', 'Camisetas', 'deportivo', 22, 0, 'blanco negro arena acero', 'Corte ancho. Cae bien encima de todo.'),
  p('camisa', 'Camisa lisa', 'torso', 'Camisas', 'elegante', 60, 0, 'blanco negro acero arena vino', 'Popelín, botones cosidos a mano.'),
  p('rayas', 'Camisa de rayas', 'torso', 'Camisas', 'urbano', 65, 1, 'vino marino gris', 'Raya fina. Arremangada queda mejor.'),
  p('campera', 'Chaqueta de campo', 'torso', 'Chaquetas', 'trabajo', 140, 0, 'oliva negro tierra marino', 'Cuatro bolsillos y una camisa debajo.'),
  p('cuero', 'Chaqueta de cuero', 'torso', 'Chaquetas', 'urbano', 320, 1, 'negro cuero', 'Usada, con peso. Impone al regatear.'),
  p('americana', 'Americana con corbata', 'torso', 'Traje', 'elegante', 480, 2, 'grafito marino negro tierra', 'Dos botones. Los clientes estiran más el precio.'),
  p('cruzada', 'Americana cruzada', 'torso', 'Traje', 'elegante', 760, 3, 'marino grafito vino', 'Raya diplomática y solapa ancha.'),
  p('gala', 'Chaqueta de gala', 'torso', 'Exclusivo', 'exclusivo', 1400, 3, 'blanco negro vino', 'Solapa de raso negro. Una sola por temporada.'),
  p('mono', 'Peto de trabajo', 'torso', 'Conjuntos', 'trabajo', 95, 0, 'acero grafito tierra', 'Peto y camiseta. Nadie mira dos veces a quien va a trabajar.', true),
  p('vaquero', 'Vaqueros', 'piernas', 'Vaqueros', 'urbano', 55, 0, 'indigo negro gris acero', 'Tela recta, algo gastada en la rodilla.'),
  p('chandal', 'Pantalón deportivo', 'piernas', 'Pantalones', 'deportivo', 38, 0, 'negro gris marino', 'Punto grueso y cintura elástica.'),
  p('vestir', 'Pantalón de vestir', 'piernas', 'Pantalones', 'elegante', 110, 0, 'negro grafito marino arena', 'Raya planchada y caída recta.'),
  p('raya', 'Pantalón diplomático', 'piernas', 'Traje', 'elegante', 260, 2, 'marino grafito negro', 'A juego con la americana cruzada.'),
  p('cordones', 'Botín de cordones', 'pies', 'Botas', 'urbano', 60, 0, 'natural', 'Piel negra y suela cosida.'),
  p('runner', 'Zapatillas de correr', 'pies', 'Zapatillas', 'deportivo', 85, 0, 'natural', 'Suela partida y malla clara.'),
  p('montana', 'Zapatillas de montaña', 'pies', 'Zapatillas', 'trabajo', 95, 0, 'natural', 'Piel y goma. Hechas para pisar charcos.'),
  p('bota', 'Bota de cuero', 'pies', 'Botas', 'urbano', 130, 0, 'cuero negro tierra', 'Engrasada, con años por delante.'),
  p('salon', 'Zapato de salón', 'pies', 'Botas', 'elegante', 220, 2, 'natural', 'Ante negro. No son para correr.'),
  p('gorra', 'Gorra', 'cabeza', 'Gorras', 'urbano', 20, 0, 'negro oliva marino vino arena', 'Visera curva, sin logotipo.'),
  p('gorro', 'Gorro de lana', 'cabeza', 'Gorras', 'urbano', 18, 0, 'grafito negro vino oliva', 'Punto inglés y vuelta ancha.'),
  p('fedora01', 'Sombrero de ala', 'cabeza', 'Gorras', 'exclusivo', 260, 2, 'grafito negro tierra', 'Fieltro. Hay que saber llevarlo.'),
  p('sol', 'Gafas de sol', 'gafas', 'Gafas', 'urbano', 40, 0, 'negro cuero', 'Pasta ancha y cristal oscuro.'),
  p('aviador', 'Gafas de aviador', 'gafas', 'Gafas', 'urbano', 75, 1, 'oro plata', 'Montura de metal fina.'),
  p('vista', 'Gafas de ver', 'gafas', 'Gafas', 'elegante', 55, 0, 'negro cuero plata', 'Redondas. Dan aire de contable.'),
  p('cadena', 'Cadena', 'cuello', 'Accesorios', 'urbano', 180, 1, 'oro plata', 'Eslabón plano, por fuera de la ropa.'),
  p('reloj', 'Reloj de acero', 'muneca', 'Accesorios', 'elegante', 240, 1, 'plata oro', 'Automático. Da la hora y algo más.'),
];
export const prenda = (id: string) => PRENDAS.find((q) => q.id === id);
export const ESTILOS: Record<Estilo, string> = { urbano: 'Urbana', deportivo: 'Deportiva', trabajo: 'De trabajo', elegante: 'Elegante', exclusivo: 'Exclusiva' };
export const PEINADOS: { id: string; name: string; price: number }[] = [
  { id: 'short02', name: 'Corto natural', price: 15 }, { id: 'short04', name: 'Muy corto', price: 12 }, { id: 'short01', name: 'Despuntado', price: 18 }, { id: 'short03', name: 'De lado', price: 20 }, { id: 'c02', name: 'Revuelto', price: 22 }, { id: 'c05', name: 'Volumen', price: 26 }, { id: 'afro', name: 'Afro corto', price: 24 }, { id: 'coleta', name: 'Recogido atrás', price: 24 }, { id: 'mono_alto', name: 'Moño', price: 26 }, { id: 'trenza', name: 'Trenza', price: 34 }, { id: 'largo', name: 'Media melena', price: 30 }, { id: 'rapado', name: 'Rapado', price: 10 }, { id: 'calvo', name: 'Afeitado', price: 10 } ];
export const BARBAS: { id: string; name: string; price: number }[] = [{ id: '', name: 'Sin barba', price: 6 }, { id: 'sombra', name: 'De tres días', price: 6 }, { id: 'corta', name: 'Recortada', price: 10 }, { id: 'cerrada', name: 'Cerrada', price: 12 }, { id: 'perilla', name: 'Perilla', price: 12 }];
export const PELO: Record<string, { name: string; hex: number }> = { castano: { name: 'Castaño', hex: 0x3a281c }, negro: { name: 'Negro', hex: 0x15120f }, cobre: { name: 'Cobre', hex: 0x6a3520 }, rubio: { name: 'Rubio oscuro', hex: 0x8a7150 }, cano: { name: 'Cano', hex: 0x807c76 } };
/** Cómo se va por la calle: cada prenda es "id/color". */
export interface Aspecto { torso: string; piernas: string; pies: string; cabeza: string; gafas: string; cuello: string; muneca: string; pelo: string; tinte: string; barba: string }
export const DE_SERIE = (): Aspecto => ({ torso: 'sudadera/grafito', piernas: 'vaquero/indigo', pies: 'cordones/natural', cabeza: '', gafas: '', cuello: '', muneca: '', pelo: 'short02', tinte: 'castano', barba: '' });
export const ROPA_INICIAL = ['sudadera/grafito', 'vaquero/indigo', 'cordones/natural'];
export const RANURAS: Ranura[] = ['torso', 'piernas', 'pies', 'cabeza', 'gafas', 'cuello', 'muneca'];
export const validaPrenda = (k: unknown): k is string => { if (typeof k !== 'string') return false; const [a, b] = k.split('/'), q = prenda(a); return !!q && q.colores.includes(b); };
/** Lo que llega de un guardado o de otra persona, limpio. */
export function saneaAspecto(a: unknown): Aspecto {
  const b = DE_SERIE(), s = (a && typeof a === 'object' ? a : {}) as Partial<Aspecto>; for (const r of RANURAS) { const v = s[r]; if (validaPrenda(v) && prenda(v.split('/')[0])!.ranura === r) b[r] = v; else if (v === '' && !['torso', 'piernas', 'pies'].includes(r)) b[r] = ''; }
  if (PEINADOS.some((q) => q.id === s.pelo)) b.pelo = s.pelo!; if (s.tinte && s.tinte in PELO) b.tinte = s.tinte; if (BARBAS.some((q) => q.id === s.barba)) b.barba = s.barba!; return b;
}
export const estiloDe = (a: Aspecto): Estilo => prenda(a.torso.split('/')[0])?.estilo ?? 'urbano';
/** Lo que nota la gente: una chaqueta de cuero impone, un traje abre puertas. */
export const efectoDe = (a: Aspecto): '' | 'look_cuero' | 'look_traje' => { const t = a.torso.split('/')[0]; return t === 'cuero' ? 'look_cuero' : ['americana', 'cruzada', 'gala'].includes(t) ? 'look_traje' : ''; };
/** Conjuntos ya pensados: los que llevan los maniquíes y los que se venden enteros, con un diez por ciento menos. */
export const CONJUNTOS: { id: string; name: string; level: number; a: Partial<Aspecto> }[] = [
  { id: 'ronda', name: 'De ronda', level: 1, a: { torso: 'cuero/negro', piernas: 'vaquero/negro', pies: 'bota/negro', cabeza: '', gafas: '', cuello: 'cadena/plata' } },
  { id: 'pista', name: 'De pista', level: 0, a: { torso: 'deportiva/marino', piernas: 'chandal/gris', pies: 'runner/natural', cabeza: 'gorra/negro', gafas: '', cuello: '' } },
  { id: 'faena', name: 'De faena', level: 0, a: { torso: 'campera/oliva', piernas: 'vaquero/indigo', pies: 'montana/natural', cabeza: 'gorro/grafito', gafas: '', cuello: '' } },
  { id: 'notaria', name: 'De notaría', level: 3, a: { torso: 'cruzada/marino', piernas: 'raya/marino', pies: 'salon/natural', cabeza: '', gafas: 'vista/negro', cuello: '', muneca: 'reloj/plata' } },
  { id: 'estreno', name: 'De estreno', level: 3, a: { torso: 'gala/blanco', piernas: 'vestir/negro', pies: 'salon/natural', cabeza: '', gafas: '', cuello: '', muneca: 'reloj/oro' } } ];
/** Lo que costaría llevarse lo que se tiene puesto en el probador. */
export function cuentaRopa(a: Aspecto, antes: Aspecto, tengo: string[]) {
  const nuevas = RANURAS.map((r) => a[r]).filter((k) => k && !tengo.includes(k)), ropa = nuevas.reduce((n, k) => n + (prenda(k.split('/')[0])?.price ?? 0), 0); const junto = CONJUNTOS.some((c) => nuevas.length >= 3 && RANURAS.every((r) => !c.a[r] || c.a[r] === a[r]));
  const pelo = a.pelo !== antes.pelo ? PEINADOS.find((q) => q.id === a.pelo)?.price ?? 0 : 0, tinte = a.tinte !== antes.tinte ? 18 : 0, barba = a.barba !== antes.barba ? BARBAS.find((q) => q.id === a.barba)?.price ?? 0 : 0, rebaja = junto ? Math.round(ropa * 0.1) : 0; return { nuevas, ropa, rebaja, pelo: pelo + tinte + barba, total: ropa - rebaja + pelo + tinte + barba };
}
