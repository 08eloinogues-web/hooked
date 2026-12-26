// Retos rápidos del mundo libre: carreras con aros, entregas y pesca contrarreloj. Solo reglas, sin 3D.
import { hash } from './market.js';

// at: segundos para bronce, plata y oro (en pesca, capturas).
export const RETOS = {
  bahia: { name: 'Regata de la bahía', ic: 'boat', k: 'barca', text: 'Rodea Puerto Calma pasando por todos los aros.', at: [75, 60, 52] },
  palma: { name: 'Vuelta a Isla Palma', ic: 'boat', k: 'barca', text: 'Curvas cerradas alrededor de las palmeras.', at: [70, 56, 48] },
  slalom: { name: 'Eslalon de Las Raíces', ic: 'boat', k: 'barca', text: 'Aros a un lado y a otro, desde Las Raíces hasta el puerto.', at: [68, 54, 46] },
  playa: { name: 'Carrera de la playa', ic: 'user', k: 'pie', text: 'A pie por la arena de Puerto Calma. ¡Corre!', at: [40, 30, 25] },
  correo: { name: 'Entrega urgente', ic: 'list', k: 'correo', text: 'Lleva un paquete a otra isla antes de que anochezca. Cada día cambia el destino.', at: [65, 48, 37], max: 80 },
  pesca: { name: 'Pesca exprés', ic: 'fish', k: 'pesca', text: 'Tres minutos para sacar todos los peces que puedas.', at: [3, 5, 7], T: 180 },
};
export const MEDAL = ['', 'Bronce', 'Plata', 'Oro'], PAY = [0, 100, 200, 350], AGAIN = 25, DAILY = 150;
const DEST = ['palma', 'raices', 'pinos'];
export const destOf = day => DEST[Math.floor(hash('correo' + day) * DEST.length)];
export const dailyOf = day => Object.keys(RETOS)[Math.floor(hash('reto' + day) * Object.keys(RETOS).length)];
export const medalOf = (id, v) => { const R = RETOS[id]; return R.k === 'pesca' ? R.at.filter(a => v >= a).length : R.at.filter(a => v <= a).length; };
export const showOf = (id, v) => RETOS[id].k === 'pesca' ? `${v} ${v === 1 ? 'pez' : 'peces'}` : `${Math.floor(v / 60)}:${(v % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`;

const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
export const freshRally = () => ({ ret: {}, hoy: '' });
export function cleanRally(r) { const o = freshRally(); if (!isObj(r)) return o; if (isObj(r.ret)) for (const k in RETOS) { const q = r.ret[k], v = +q?.v; if (isObj(q) && v >= 0 && v < 1e4) o.ret[k] = { v: Math.round(v * 10) / 10, m: medalOf(k, Math.round(v * 10) / 10) }; } if (typeof r.hoy === 'string') o.hoy = r.hoy.slice(0, 10); return o; }
export const Rally = {
  // Guarda el resultado y paga: cada medalla nueva una sola vez, un poco por repetir y un extra por el reto del día.
  finish(st, id, v, day) {
    const s = st.s, b = s.libre, old = b.ret[id]; v = Math.round(v * 10) / 10; const m = medalOf(id, v), was = old?.m || 0, best = !old || (RETOS[id].k === 'pesca' ? v > old.v : v < old.v); let coins = 0, gems = 0; for (let i = was + 1; i <= m; i++) coins += PAY[i]; if (m === 3 && was < 3) gems = 2; if (m && !coins) coins = AGAIN; const daily = m > 0 && dailyOf(day) === id && b.hoy !== day; if (daily) { coins += DAILY; b.hoy = day; }
    if (best && (v > 0 || RETOS[id].k !== 'pesca')) b.ret[id] = { v, m: Math.max(m, was) }; s.coins += coins; s.gems += gems; s.stats.earned += coins; if (coins) st.track('coins', coins); st.commit(); return { id, v, m, up: m > was, best: best && !!old, old: old?.v, coins, gems, daily };
  },
  medals: s => Object.values(s.libre.ret).reduce((a, q) => a + (q.m > 0), 0),
};
