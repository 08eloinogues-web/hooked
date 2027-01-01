/** La conversación en curso, cara a cara o por teléfono: qué dice cada cual, qué se le puede contestar y qué pasa con lo que escribes. */
import * as THREE from 'three/webgpu';
import { ui } from '../game/state';
import { BARRIOS, barrioDe, NAMES, type PersonId } from '../org/catalog';
import { knows } from '../org/org';
import { disponible, piensa } from '../gente/Cerebro';
import { entiende, Hilo, hilo, opciones, responde, Salida, saludo, Turno } from '../gente/Charla';
import { estrena, marca, type Llamada } from '../gente/Contacto';
import { PERSONAS, VECINOS } from '../gente/Persona';
import { conmueve, etapa, ficha, mueve, recuerda } from '../gente/Vida';
import { alOido, gesturing } from './Cast';
import type { Flow, Op } from './Flow';

export class Conversa {
  private H: Hilo | null = null; private dicho: [boolean, string][] = []; private corta: AbortController | null = null; private habla = 0; private movil: THREE.Object3D | null = null; private t = 0; private cambia = false;
  constructor(private f: Flow) {}
  get con() { return ui.get().dialogo ? this.H?.id ?? null : null; }
  get tel() { return !!this.H?.tel && !!ui.get().dialogo; }
  /** El panel se ha abierto por otro lado (una tienda, un trato): también se puede escribir. */
  oye(id: PersonId) { if (this.H?.id !== id || this.H.tel) { this.H = hilo(id); this.dicho = []; } const d = ui.get().dialogo; if (d) { this.dicho.push([false, d.text]); ui.set({ dialogo: { ...d, libre: true, id_: id } }); } }
  empieza(H: Hilo, T: Turno = saludo(H)) { this.dicho = []; this.turno(H, T); }
  /** Alguien llama y lo coges. */
  llamada(l: Llamada) { const H = hilo(l.who, true); this.empieza(H, { t: l.t, cara: '', g: '', ops: l.ops }); }
  /** Llamas tú desde el móvil. Devuelve por qué no ha podido ser, si no contesta. */
  marca(id: PersonId) { const r = marca(id); if (!r.ok) return r.t; this.f.g.audio.sting('tick'); this.f.phone(false); this.empieza(hilo(id, true)); return ''; }
  suelta() { if (this.cambia) return; this.corta?.abort(); this.corta = null; this.H = null; this.dicho = []; if (this.movil) this.movil.visible = false; const s = this.f.g.player.s; s.handR = null; }
  private turno(H: Hilo, T: Turno) {
    const id = H.id, M = this.f.mundo, v = M?.vec?.vivos.get(id), a = H.tel ? null : v?.a ?? null, conocido = ficha(id).s || !VECINOS.includes(id), s = this.f.g.player.s, extra = H.tel || !M ? [] : M.extras(id); this.H = H; if (v && M && !H.tel) v.hasta = M.reloj_ + 14 + T.t.length * 0.06; this.dicho.push([false, T.t]); this.dicho = this.dicho.slice(-10); const L = T.fin ? [] : T.ops.length ? T.ops : opciones(H, 5 - Math.min(1, extra.length));
    const ops: Op[] = T.fin ? [{ text: H.tel ? 'Colgar' : 'Hasta luego', main: true, f: () => this.acaba() }] : [...L.map((o): Op => ({ text: o.text, note: o.note, main: o.main, f: () => this.digo(o) })), ...(T.ops.length ? [] : [...extra, { text: H.tel ? 'Colgar' : 'Despedirte', f: () => this.digo({ text: 'Hasta luego', k: 'adios' }) }])];
    const quien = conocido ? NAMES[id].name : 'Alguien del pueblo', rol = H.tel ? 'Al teléfono' : conocido ? M?.rol(id) ?? NAMES[id].nick : BARRIOS[barrioDe(s.x, s.z)].name; this.cambia = true; if (a) a.cara.animo = T.cara as never; if (M) M.dice(quien, rol, T.t, ops, a, id); else { this.f.g.audio.voz(id, T.t, 0.8 + T.t.length * 0.045); this.f.charla(quien, rol, T.t, ops); } this.cambia = false; this.H = H;
    const d = ui.get().dialogo; if (d) ui.set({ dialogo: { ...d, libre: !T.fin, id_: id } }); if (a) { if (T.g) a.gesture(T.g, 1.7, [s.x, s.y + 1.25, s.z]); if (T.cab) a.cabezada(T.cab, 1); a.ojos = s; }
  }
  /** Dices algo, elegido o escrito. */
  digo(o: Salida) { const H = this.H; if (!H) return; this.dicho.push([true, o.text]); this.boca(o.text); const q = o.k === 'presenta' && o.a ? (o.a as PersonId) : null, antes = q ? knows(q) : true, T = responde(H, o); if (q && !antes && knows(q)) estrena(q, H.id); this.turno(H, T); }
  private boca(t: string) { const sec = Math.min(2.2, 0.5 + t.length * 0.035); this.habla = sec; this.f.g.cara.di(t, sec); }
  acaba() { const H = this.H, v = H && this.f.mundo?.vec?.vivos.get(H.id); if (H && v && !H.tel) { v.hasta = this.f.mundo!.reloj_ + 1.2; v.harto = 25; if (!['enfrentado', 'distante'].includes(etapa(H.id))) v.a?.gesture('wave', 1.2); } this.f.cierra(); }
  /** Lo que has escrito con tus palabras. Con la ayuda activada contesta ella; sin ella, o si falla, el motor propio. */
  async palabras(txt: string) {
    const H = this.H, t = txt.replace(/\s+/g, ' ').trim().slice(0, 200), d = ui.get().dialogo; if (!H || !t || !d || d.piensa) return; const id = H.id, q = entiende(id, t); if (!disponible() || ['presenta', 'quedar', 'numero', 'adios'].includes(q.k)) return this.digo({ text: t, ...q });
    this.dicho.push([true, t]); this.boca(t); const C = (this.corta = new AbortController()), a = H.tel ? null : this.f.mundo?.vec?.vivos.get(id)?.a ?? null; ui.set({ dialogo: { ...d, piensa: true } }); if (a) { a.gesture('rasca', 2.6); a.ojos = { x: a.s.x + Math.sin(a.s.yaw + 0.7) * 3, z: a.s.z + Math.cos(a.s.yaw + 0.7) * 3 }; }
    const I = await piensa(id, this.dicho, C.signal); if (C.signal.aborted || this.H !== H || !ui.get().dialogo) return; if (!I) { this.dicho.pop(); return this.digo({ text: t, ...q }); }
    H.n++; mueve(id, { conf: I.conf, cer: I.cer, ten: I.ten }); recuerda(id, 'charla', I.recuerdo || 'hablamos un rato', I.recuerdo ? 5 : 3, { q: q.a ?? 'libre' }); if (I.ten > 5) conmueve(id, 'enfadado', 0.7, 'cómo me hablaste'); this.turno(H, { t: I.t, cara: I.cara, g: I.g, ops: I.ops.map((text) => ({ text, ...entiende(id, text) })) });
  }
  tick(dt: number) {
    this.t += dt; this.habla -= dt; const s = this.f.g.player.s, on = this.tel && s.mode === 'ground'; if (on) { gesturing(s, 'llama', 1, this.t, null); const r = this.f.g.crew.root, o = (this.movil ??= (() => { const m = this.f.g.studio.make('movil'); this.f.g.view.scene.add(m); return m; })()); o.visible = true; alOido(o, this.f.g.crew, { x: r.position.x, y: r.position.y, z: r.position.z, yaw: r.rotation.y }); } else { if (this.movil?.visible) { this.movil.visible = false; s.handR = null; } if (this.habla > 0 && ui.get().dialogo && s.mode === 'ground') { gesturing(s, 'talk', 1, this.t, null); if (this.habla - dt <= 0) s.handR = null; } }
  }
}
void PERSONAS;
