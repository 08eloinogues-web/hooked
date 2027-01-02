/** Las voces grabadas: cada persona tiene su timbre, y cada frase sale de lo que dice el texto. Las cifras, los nombres y los sitios van en trozos sueltos que se enlazan. */
import { settings } from '../core/settings';
import { frases, palabras, parte } from './habla';

/** [paquete, comienzo, bytes, milésimas] */
type Trozo = [string, number, number, number];
interface Indice { quien: Record<string, [string, number]>; /** por timbre: cada paquete y sus trozos seguidos, [clave, bytes, milésimas] */ c: Record<string, [string, [string, number, number][]][]> }
export interface Dicho { /** trozos y el silencio que les sigue */ L: { q: Trozo; tras: number }[]; ritmo: number; sec: number }
const RAIZ = './assets/voz/';
class Voces {
  private quien: Indice['quien'] = {}; private c = new Map<string, Map<string, Trozo>>(); private paq = new Map<string, Promise<ArrayBuffer>>(); private peso = 0; private hechos = new Map<string, AudioBuffer>(); listas = false; /** lo que no se ha podido decir, para las pruebas */ faltan: [string, string][] = [];
  /** El índice se pide con el juego ya andando; las grabaciones, cuando hacen falta. */
  async carga() { if (this.listas) return; try { const r = await fetch(RAIZ + 'voz.json'); if (!r.ok) return; const d = (await r.json()) as Indice; for (const [c, P] of Object.entries(d.c)) { const m = new Map<string, Trozo>(); for (const [f, L] of P) { let o = 0; for (const [k, n, ms] of L) { m.set(k, [f, o, n, ms]); o += n; } } this.c.set(c, m); } this.quien = d.quien; this.listas = true; } catch { /* sin índice, murmullo */ } }
  get puestas() { return this.listas && settings.get().habla === 'voz'; }
  /** Cómo se dice una frase, o nada si falta demasiado por grabar. */
  plan(id: string, t: string): Dicho | null {
    const Q = this.quien[id], m = Q && this.c.get(Q[0]); if (!m || !this.puestas) return null; const L: Dicho['L'] = []; let n = 0, f = 0; const F = frases(t);
    F.forEach((q, i) => { const p = parte(q, (k) => m.has(k)); n += palabras(q).length; f += p.faltan; p.k.forEach((k, j) => L.push({ q: m.get(k)!, tras: j < p.k.length - 1 ? (/~$/.test(k) ? -0.03 : -0.05) : i < F.length - 1 ? (/…$/.test(q) ? 0.42 : 0.2) : 0 })); });
    if (f && !this.faltan.some((q) => q[0] === id && q[1] === t)) this.faltan.push([id, t]); if (!L.length || f > n * 0.2) return null; return { L, ritmo: Q[1], sec: L.reduce((a, q) => a + q.q[3] / 1000 / Q[1] + q.tras, 0) };
  }
  /** Lo que dura dicha; sin voz, lo que se tarda en leer. */
  dura(id: string, t: string, si: number) { return this.plan(id, t)?.sec ?? si; }
  private trae(f: string) { let p = this.paq.get(f); if (!p) { if (this.peso > 24e6) { this.paq.clear(); this.peso = 0; } p = fetch(RAIZ + f).then((r) => { if (!r.ok) throw new Error('falta ' + f); return r.arrayBuffer(); }).then((b) => { this.peso += b.byteLength; return b; }); this.paq.set(f, p); p.catch(() => this.paq.delete(f)); } return p; }
  private cerca = new Set<string>();
  /** Deja a mano lo suyo de alguien que está cerca; con cifras, lo que hace falta para hablar de precios. */
  acerca(id: string, cifras = false) { const k = id + cifras, Q = this.quien[id], m = Q && this.puestas && this.c.get(Q[0]); if (!m || this.cerca.has(k)) return; this.cerca.add(k); const s = new Set<string>(); for (const [f] of m.values()) if (f.startsWith(`${Q[0]}_${id}_`) || (cifras && f.startsWith(`${Q[0]}_cifras`))) s.add(f); for (const f of s) void this.trae(f).catch(() => {}); }
  private async suena(c: AudioContext, q: Trozo) { const k = q[0] + q[1]; let b = this.hechos.get(k); if (!b) { const d = await this.trae(q[0]); b = await c.decodeAudioData(d.slice(q[1], q[1] + q[2])); if (this.hechos.size > 90) this.hechos.delete(this.hechos.keys().next().value!); this.hechos.set(k, b); } return b; }
  /** Lo dice. Devuelve cómo callarlo. */
  di(c: AudioContext, b: AudioNode, P: Dicho, espera: number): () => void {
    let calla = false; const S: AudioBufferSourceNode[] = [], g = c.createGain(), t0 = c.currentTime + espera; g.connect(b);
    void Promise.all(P.L.map((q) => this.suena(c, q.q))).then((B) => { if (calla) return; let t = Math.max(t0, c.currentTime + 0.01); if (t - t0 > 1.6) return; B.forEach((a, i) => { const s = c.createBufferSource(); s.buffer = a; s.playbackRate.value = P.ritmo; s.connect(g); const d = a.getChannelData(0); let o = 0; while (o < 3600 && Math.abs(d[o]) < 0.006) o++; if (o >= 3600) o = 0; s.start(t, Math.max(0, o / a.sampleRate - 0.012)); S.push(s); t += P.L[i].q[3] / 1000 / P.ritmo + P.L[i].tras; }); S[S.length - 1].onended = () => g.disconnect(); }).catch(() => {});
    return () => { calla = true; g.gain.setTargetAtTime(0, c.currentTime, 0.025); for (const s of S) try { s.stop(c.currentTime + 0.15); } catch { /* ya había acabado */ } };
  }
}
export const voces = new Voces();
