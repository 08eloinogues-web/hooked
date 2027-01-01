/** Al teléfono: quien llama dice lo que quiere, se le contesta y se cuelga. Solo negocio. Cara a cara manda Venta. */
import * as THREE from 'three/webgpu';
import { ui } from '../game/state';
import { NAMES, type PersonId } from '../org/catalog';
import { entiende, marca, opciones, responde, type Llamada, type Salida, type Turno } from '../gente/Contacto';
import { voz, una } from '../gente/Charla';
import { estadoDe } from '../gente/Comercio';
import { alOido, gesturing } from './Cast';
import type { Flow, Op } from './Flow';

export class Conversa {
  private id: PersonId | null = null; private habla = 0; private movil: THREE.Object3D | null = null; private t = 0; private cambia = false;
  constructor(private f: Flow) {}
  get tel() { return !!this.id && !!ui.get().dialogo; }
  /** Alguien llama y lo coges. */
  llamada(l: Llamada) { this.turno(l.who, { t: l.t, cara: '', g: '', ops: l.ops }); }
  /** Llamas tú desde el móvil. Devuelve por qué no ha podido ser, si no contesta. */
  marca(id: PersonId) { const r = marca(id); if (!r.ok) return r.t; this.f.g.audio.sting('tick'); this.f.phone(false); const e = estadoDe(id); this.turno(id, { t: voz(id, una(id, e === 'molesto' ? ['¿Qué quieres ahora?', 'Espero que sea para arreglarlo.'] : ['Dime.', '¿Tienes algo?', 'Te escucho. Rápido.'])), cara: '', g: '', ops: [] }); return ''; }
  suelta() { if (this.cambia || !this.id) return; this.id = null; if (this.movil) this.movil.visible = false; this.f.g.player.s.handR = null; }
  private turno(id: PersonId, T: Turno) {
    this.id = id; const L = T.fin ? [] : T.ops.length ? T.ops : opciones(id), fin = !!T.fin && !L.length, ops: Op[] = [...L.map((o): Op => ({ text: o.text, note: o.note, main: o.main, f: () => this.digo(o) })), { text: 'Colgar', main: fin || undefined, f: () => this.f.cierra() }];
    this.cambia = true; this.f.g.audio.habla(null, id, T.t, 0.8 + T.t.length * 0.045, undefined, true); this.f.charla(NAMES[id].name, 'Al teléfono', T.t, ops); this.cambia = false; this.id = id; const d = ui.get().dialogo; if (d) ui.set({ dialogo: { ...d, libre: !fin, id_: id } });
  }
  /** Dices algo, elegido o escrito. */
  digo(o: Salida) { const id = this.id; if (!id) return; this.boca(o.text); this.turno(id, responde(id, o)); }
  boca(t: string) { const sec = this.f.g.audio.yo(t, Math.min(2.2, 0.5 + t.length * 0.035)); this.habla = sec; this.f.g.cara.di(t, sec); }
  /** Lo que has escrito con tus palabras, de cerca o por teléfono. */
  async palabras(txt: string) { if (this.f.venta.on) return this.f.venta.palabras(txt); const id = this.id, t = txt.replace(/\s+/g, ' ').trim().slice(0, 200); if (id && t) this.digo({ text: t, ...entiende(id, t) }); }
  tick(dt: number) {
    this.t += dt; this.habla -= dt; const s = this.f.g.player.s, on = this.tel && s.mode === 'ground'; if (on) { gesturing(s, 'llama', 1, this.t, null); const r = this.f.g.crew.root, o = (this.movil ??= (() => { const m = this.f.g.studio.make('movil'); this.f.g.view.scene.add(m); return m; })()); o.visible = true; alOido(o, this.f.g.crew, { x: r.position.x, y: r.position.y, z: r.position.z, yaw: r.rotation.y }); } else { if (this.movil?.visible) { this.movil.visible = false; s.handR = null; } if (this.habla > 0 && ui.get().dialogo && s.mode === 'ground') { gesturing(s, 'talk', 1, this.t, null); if (this.habla - dt <= 0) s.handR = null; } }
  }
}
