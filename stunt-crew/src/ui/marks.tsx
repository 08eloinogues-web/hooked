import { ReactNode, useEffect, useState } from 'react';
import { PRODUCTS, ProductId, Quality } from '../org/catalog';
import { euro } from '../org/org';

export const URL_ = import.meta.env.BASE_URL + 'assets/ui/';
/** Los iconos de los artículos, todos en un fichero; en desarrollo, cada uno en el suyo. */
let KIT: Record<string, string> = {};
export const traeIconos = async () => { if (import.meta.env.PROD) try { KIT = await (await fetch(URL_ + 'kit.json')).json(); } catch { /* se verán sin foto */ } };
const icono_ = (k: string) => (KIT[k] ? `data:image/webp;base64,${KIT[k]}` : import.meta.env.PROD ? 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7' : `${URL_}kit/${k}.webp`);
/** Modelos cuya foto está guardada con otro nombre. */
const FOTO: Record<string, string> = { glock_cargador: 'cargador', petate: 'paquete' };
export const cara = (id: string) => `${URL_}${id}.webp`, foto = (p: string) => `${URL_}place_${p}.webp`, cosa = (id: string) => (id.startsWith('place_') ? `${URL_}${id}.webp` : icono_(id in PRODUCTS ? id + 1 : FOTO[id] ?? id)), genero = (p: ProductId, q: Quality = 1) => icono_(p + q);
export const Glyph = ({ children }: { children: ReactNode }) => <svg className="mk" viewBox="0 0 24 24" aria-hidden>{children}</svg>;
/** Trazos sueltos sobre la misma cuadrícula de 24. */
export const I = {
  negocio: <><path d="M4 10l1-5h14l1 5M5 10v9h14v-9M4 10a2.700 2.700 0 0 0 5.300 0 2.700 2.700 0 0 0 5.400 0A2.700 2.700 0 0 0 20 10" /><path d="M10 19v-5h4v5" /></>,
  produccion: <><path d="M12 21V11" /><path d="M7 4c0 5 2 7 5 7s5-2 5-7c-1.500 0-2.500 1-3 2-.4-1.500-1-2.500-2-3-1 .5-1.600 1.500-2 3-.5-1-1.500-2-3-2ZM12 17c-3 0-5-1.500-5.500-4 3 0 5 1.500 5.500 4ZM12 19c2.500 0 4.500-1.200 5-3.500-2.700 0-4.500 1.300-5 3.500" /></>,
  trabajadores: <><circle cx="9" cy="8.500" r="3" /><path d="M3.500 19c0-3.500 2.500-5.500 5.500-5.500s5.500 2 5.500 5.500M15.500 6a3 3 0 0 1 0 5.500M17 14c2.200.7 3.500 2.500 3.500 5" /></>,
  finanzas: <path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6M20 16V6" />,
  propiedades: <path d="M4 20h16M6 20V9l6-5 6 5v11M10 20v-5h4v5" />,
  vehiculos: <><path d="M3 15v-3l2.500-1L8 7h7l3.500 4 2.500 1v3h-2.500M9 15h6M3 15h1" /><circle cx="6.500" cy="15.500" r="2" /><circle cx="17" cy="15.500" r="2" /></>,
  contactos: <><path d="M6 3.500h12v17H6ZM4 8h3M4 12h3M4 16h3" /><circle cx="12.500" cy="10" r="2" /><path d="M9.500 16c.3-2 1.500-2.800 3-2.800s2.700.8 3 2.800" /></>,
  bandas: <><path d="M12 3.500 19 6v5.500c0 4.500-3 7.600-7 9-4-1.400-7-4.500-7-9V6Z" /><path d="M8.500 11.500h7M12 8v7" /></>,
  mapa: <><path d="M12 21s-6.500-6-6.500-11a6.500 6.500 0 0 1 13 0c0 5-6.500 11-6.500 11Z" /><circle cx="12" cy="10" r="2.200" /></>,
  mensajes: <path d="M4 5h16v11H10l-4 4v-4H4ZM8 9h8M8 12h5" />,
  agenda: <><path d="M4 6h16v14H4ZM4 10.500h16M8.500 3.500V7M15.500 3.500V7" /><path d="M8 15l2.500 2.500L16 13" /></>,
  inventario: <><path d="M6 9h12v11H6ZM9 9V7a3 3 0 0 1 6 0v2M6 14h12M10.500 14v2.500h3V14" /></>,
  tiendas: <><path d="M4 9l1.500-5h13L20 9M4 9v11h16V9M4 9h16" /><path d="M9 20v-6h6v6" /></>,
  negocios: <><path d="M4 9h16v10H4ZM9 9V6h6v3M4 13.500h16" /><path d="M11 13.500v2h2v-2" /></>,
  ojo: <><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z" /><circle cx="12" cy="12" r="2.800" /></>,
  // las familias: una flor de escamas, una pastilla con sello, un frasco y un cristal tallado
  vegetal: <><path d="M12 20v-4M12 4c2.500 2 3 4 0 6-3-2-2.500-4 0-6ZM7 7.500c3 0 4.700 1.600 5 4.500-3 .3-5-1.300-5-4.500ZM17 7.500c-3 0-4.700 1.600-5 4.500 3 .3 5-1.300 5-4.500ZM6.500 12.500c2.700-.3 4.700.9 5.500 3.500-2.800.8-4.900-.5-5.500-3.500ZM17.500 12.500c-2.700-.3-4.700.9-5.500 3.500 2.800.8 4.900-.5 5.500-3.500Z" /></>,
  resina: <><path d="M4 10v5c0 2.200 3.600 4 8 4s8-1.800 8-4v-5" /><ellipse cx="12" cy="10" rx="8" ry="4" /><path d="M9.500 10h5M12 8.700v2.600" /></>,
  polvo: <><path d="M9.500 3.500h5V6h-5ZM10 6v2.500L7 11v9.500h10V11l-3-2.500V6" /><path d="M7 15c2-1.500 3.500.8 5-.2s3-1 5 .2" /></>,
  cristal: <><path d="M12 3l4 5v9l-4 4-4-4V8ZM8 8h8M12 8v13" /><path d="M8 12l-3 1.500v4L8 19M16 12l3 1.500v4L16 19" /></>,
  llave: <path d="M14.500 6.500a4 4 0 0 0-5.300 4.900L4 16.600 7.400 20l5.200-5.200a4 4 0 0 0 4.900-5.300l-2.500 2.500-2.600-.4-.4-2.600Z" />,
  caja: <path d="M3 7l9-4 9 4v10l-9 4-9-4ZM3 7l9 4 9-4M12 11v10" />, bolsa: <path d="M5 8h14l-1 12H6ZM9 8V6a3 3 0 0 1 6 0v2" />, volver: <path d="M15 5l-7 7 7 7" />, bien: <path d="M5 13l4.500 4.500L19 7" />, estrella: <path d="M12 4l2.500 5.200 5.500.7-4 3.900 1 5.600-5-2.700-5 2.700 1-5.600-4-3.900 5.500-.7Z" />, candado: <path d="M6 11h12v9H6ZM9 11V8a3 3 0 0 1 6 0v3" />, gente: <><circle cx="8" cy="9" r="2.500" /><circle cx="16" cy="9" r="2.500" /><path d="M3 18c.4-3 2.400-4.500 5-4.500s4.600 1.500 5 4.500M14 13.800c3-.8 6.500.7 7 4.200" /></>,
};
export { euro };

/** El texto llega al ritmo al que se dice. */
export function Typed({ text, cps = 44 }: { text: string; cps?: number }) {
  const [n, set] = useState(0); useEffect(() => { set(0); const t = performance.now(); let id = 0; const f = () => { const k = Math.floor(((performance.now() - t) / 1000) * cps); set(k); if (k < text.length) id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }, [text, cps]);
  return <span aria-label={text}><span aria-hidden>{text.slice(0, n)}</span><span aria-hidden className="unsaid">{text.slice(n)}</span></span>;
}
/** Un número que corre hasta su sitio. */
export function Cuenta({ to, wait = 0, long = 700 }: { to: number; wait?: number; long?: number }) { const [v, set] = useState(0); useEffect(() => { let id = 0; const t = performance.now() + wait, a = v; const f = () => { const k = Math.max(0, Math.min(1, (performance.now() - t) / long)); set(Math.round(a + (to - a) * (1 - (1 - k) ** 3))); if (k < 1) id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }, [to]); return <>{euro(v)}</>; } // eslint-disable-line react-hooks/exhaustive-deps
