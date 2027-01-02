import type { Weather } from '../../shared/types'
export interface WeatherProvider { now(lat: number, lon: number, place: string | null): Promise<Weather>; range(lat: number, lon: number, from: string, to: string): Promise<{ min: number; max: number; rain: boolean } | null>; find(q: string): Promise<{ name: string; lat: number; lon: number }[]> }
const LABEL = (c: number) => (c === 0 ? 'Despejado' : c <= 2 ? 'Nubes y claros' : c === 3 ? 'Cubierto' : c <= 48 ? 'Niebla' : c <= 57 ? 'Llovizna' : c <= 67 ? 'Lluvia' : c <= 77 ? 'Nieve' : c <= 82 ? 'Chubascos' : c <= 86 ? 'Nieve' : 'Tormenta')
/** Última respuesta real del proveedor: null hasta que se comprueba. */
export const weatherHealth = { ok: null as boolean | null }
const get = async (u: string) => { try { const r = await fetch(u, { signal: AbortSignal.timeout(6000) }); if (!r.ok) throw new Error(`clima ${r.status}`); const j = (await r.json()) as any; weatherHealth.ok = true; return j } catch (e) { weatherHealth.ok = false; throw e } }
/** Open-Meteo: previsión real sin clave. */
export const openMeteo: WeatherProvider = {
  async now(lat, lon, place) {
    const d = await get(`https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&current=apparent_temperature,weather_code,wind_speed_10m&hourly=precipitation_probability&forecast_hours=10&timezone=auto`)
    return { temp: d.current.apparent_temperature, wind: d.current.wind_speed_10m, rain: Math.max(0, ...d.hourly.precipitation_probability), source: 'real', place, label: LABEL(d.current.weather_code), at: new Date().toISOString() }
  },
  async range(lat, lon, from, to) {
    if (Date.parse(to) > Date.now() + 15 * 864e5) return null
    const d = await get(`https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&start_date=${from}&end_date=${to}&timezone=auto`)
    return { min: Math.round(Math.min(...d.daily.temperature_2m_min)), max: Math.round(Math.max(...d.daily.temperature_2m_max)), rain: Math.max(...d.daily.precipitation_probability_max) >= 50 }
  },
  async find(q) { const d = await get(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=es`); return (d.results ?? []).map((r: any) => ({ name: [r.name, r.admin1, r.country].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude })) },
}
