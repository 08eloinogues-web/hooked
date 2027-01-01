import { casa, euro, isMirror, money, org, ponCasa } from '../../org/org';
import type { Actor } from '../Cast';
import type { Flow, Op } from '../Flow';
import type { Persona, Sala } from './Sala';

/** ¿Se puede pagar? Lo guardado en casa no cuenta: en un local se paga con lo que se lleva. */
export const llega = (n: number) => org.get().money >= n;
/** Pagar en un local. Devuelve si se ha podido. */
export function cobra(f: Flow, que: string, n: number, a: Actor | null = null) { if (isMirror()) { f.h.hands.pop('En esta partida manda otra persona', false); return false; } if (!llega(n)) { f.g.audio.sting('bad'); f.h.hands.pop(`No llevas ${euro(n)} encima`, false); return false; } money(que, 'otros', -n); f.g.audio.papel(); if (a) f.paga(a, Math.min(6, 1 + Math.floor(n / 40))); return true; }
export function ingresa(f: Flow, que: string, n: number, a: Actor | null = null) { if (isMirror() || n <= 0) return; money(que, 'otros', n); f.g.audio.sting('coin'); if (a) f.paga(a, Math.min(6, 1 + Math.floor(n / 60)), false); }

/** Algo de una carta: lo que cuesta y lo que hace. */
export interface Plato { t: string; n: number; nota?: string; /** minutos del día que se van */ min?: number; hace?: (S: Sala) => void }
/** Pedir en una barra o en una mesa: se elige, se paga y se sirve. */
export function pedir(S: Sala, p: Persona | null, saluda: string, carta: Plato[], listo: (q: Plato) => void) { const ops: Op[] = carta.map((q) => ({ text: q.t, note: q.nota, precio: euro(q.n), off: !llega(q.n), f: () => { S.cierra(); if (cobra(S.S.f, `${S.S.nombre}: ${q.t.toLowerCase()}`, q.n, p?.a)) listo(q); } })); S.dice(p, saluda, [...ops, { text: 'Nada, gracias', f: () => S.cierra() }]); }

// ------------------------------------------------------------------ fichas del casino
export const fichas = () => casa('fichas');
export const daFichas = (n: number) => ponCasa({ fichas: Math.max(0, fichas() + n) });
/** Apuesta con fichas y, si faltan, el crupier cambia billetes en la mesa. */
export function apuesta(S: Sala, n: number) { const f = fichas(); if (f >= n) { daFichas(-n); return true; } if (isMirror()) { S.pop('En esta partida manda otra persona', false); return false; } const falta = n - f, cambio = Math.max(falta, Math.min(50, Math.floor(org.get().money))); if (!llega(falta)) { S.audio.sting('bad'); S.pop('No te quedan fichas ni billetes', false); return false; } money('Casino: cambio de fichas', 'otros', -cambio); S.audio.papel(); daFichas(cambio - n); return true; }
/** Las fichas vuelven a ser billetes. */
export function canjea(S: Sala, a: Actor | null = null) { const n = fichas(); if (!n || isMirror()) return 0; ponCasa({ fichas: 0 }); ingresa(S.S.f, 'Casino: canje de fichas', n, a); return n; }
