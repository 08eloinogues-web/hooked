import { BARRIO_IDS, BARRIOS, BOXES, CONTACTS, contact, MachineId, NAMES, PersonId, PRODUCTS, PROPERTIES, PROPERTY_IDS, RAW_IDS, RAWS, worker, BarrioId, PropertyId } from './catalog';
import { act, crecen, DIA, euro, knows, level, makes, offer, olvida, order, org, pace, precioLocal, querer, rel, seFia, Shift, shift, tell } from './org';

const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
/** Lo que cuenta alguien del equipo cuando no estás delante. */
const PARTE: Partial<Record<Shift['what'], string[]>> = { 'sin material': ['Me he quedado sin material.', 'Aquí falta género. Estoy parado.'], 'sin máquina': ['La máquina no arranca. Alguien tiene que mirarla.'], siesta: ['Todo tranquilo por aquí.'], avería: ['Ha hecho un ruido raro y se ha parado. Ven.'], etiqueta: ['He estropeado un precinto. Lo repito.'], tropiezo: ['Se ha caído algo. Nada grave.'] };
/** El mundo, que sigue a lo suyo estés donde estés: el reloj, los mensajes, el equipo y las sorpresas. */
export class Marcha {
  private seg = 0; private oferta = 12; private suceso = 75; private turno = new Map<PersonId, number>(); private hechas = new Map<PersonId, number>(); private aviso = new Map<string, number>(); private t = 0; private ultimo = '';
  /** la base está delante: lo cuenta con su cuerpo. Si devuelve falso, lo cuenta por mensaje */
  alTurno: (id: PersonId, r: Shift) => boolean = () => false; dormido: (id: PersonId) => boolean = () => false; averia: (m: MachineId) => void = () => {}; suena: () => void = () => {}; alFin: () => void = () => {}; visita: () => boolean = () => false; private fin = -1;
  tick(dt: number) {
    if ((this.seg += dt) < 1) return; this.seg -= 1; this.t++; const s = org.get();
    if (s.min >= DIA) { if (this.fin !== s.day) { this.fin = s.day; this.alFin(); } return; } org.set({ min: Math.min(DIA, s.min + 0.9) }); crecen(0.9); if (this.visita()) return;
    for (const w of s.staff) { if (!w.task || this.dormido(w.id)) continue; const left = (this.turno.get(w.id) ?? pace(w.id) * (0.3 + Math.random() * 0.5)) - 1; if (left > 0) { this.turno.set(w.id, left); continue; } this.turno.set(w.id, pace(w.id) * (0.85 + Math.random() * 0.3)); const rota = this.rota(), r = shift(w.id); const br = this.rota(); if (br && br !== rota) this.averia(br); if (!this.alTurno(w.id, r)) this.cuenta(w.id, r); }
    if ((this.oferta -= 1) <= 0) { this.oferta = 42 + Math.random() * 38; if (s.orders.filter((o) => o.state === 'oferta').length < (level() > 1 ? 3 : 2)) { if (offer(s.done === 0 && !s.orders.length ? 'remedios' : undefined)) this.suena(); } }
    if (s.done > 0 && (this.suceso -= 1) <= 0) { this.suceso = 80 + Math.random() * 60; this.sorpresa(); }
  }
  private rota() { const m = org.get().machines; return (Object.keys(m) as MachineId[]).find((q) => m[q]!.broken) ?? null; }
  /** El equipo informa por el móvil, sin dar la lata. */
  private cuenta(id: PersonId, r: Shift) {
    const n = (this.hechas.get(id) ?? 0) + 1, st = org.get().staff.find((w) => w.id === id); if (!st) return; if (r.what === 'reparto') { tell(id, `Entregado a ${NAMES[r.who!].nick}. ${euro(r.n ?? 0)}.`); this.suena(); return; } if (r.what === 'nada') return;
    if (r.what === 'hecho' && r.order) { const o = order(r.order); tell(id, o ? `El pedido de ${NAMES[o.who].nick} está cerrado y en la balda.` : 'Pedido cerrado.'); this.suena(); return; }
    if (r.what === 'hecho' || r.what === 'venta') { this.hechas.set(id, n); if (n % 4 === 1) { tell(id, r.what === 'venta' ? `Vendido. ${euro(r.n ?? 0)}. Sin problemas.` : st.task === 'cuidar' ? 'Máquinas revisadas. Todo en marcha.' : st.task === 'gestionar' ? 'Pendientes resueltos.' : `Tanda terminada: ${r.n ?? 0} más en el almacén.`); this.suena(); } return; }
    const L = PARTE[r.what], k = id + r.what; if (L && this.t - (this.aviso.get(k) ?? -999) > 150) { this.aviso.set(k, this.t); tell(id, pick(L)); this.suena(); }
  }
  /** Cosas que pasan sin que nadie las pida. `que` las fuerza en las pruebas. */
  sorpresa(que?: string) {
    const s = org.get(), L = level(), R = Math.random; const ops: [string, boolean][] = [
      ['cambio', s.orders.some((o) => o.state === 'aceptado' && !o.cambio && o.id !== s.packing)], ['material', !s.ganga], ['local', !s.ganga && PROPERTY_IDS.some((p) => !s.places.includes(p) && PROPERTIES[p].level <= L)], ['nuevo', this.porConocer().length > 0], ['especial', s.orders.length < 5], ['confianza', s.conocidos.some((c) => c !== 'mara' && rel(c, s).v < 20)], ['control', !s.control && s.heat > 18]];
    const v = ops.filter(([k, ok]) => ok && k !== this.ultimo).map(([k]) => k); const k = que ?? (v.includes('confianza') ? 'confianza' : v.length ? pick(v) : ''); this.ultimo = k;
    if (k === 'cambio') { const o = pick(s.orders.filter((q) => q.state === 'aceptado' && !q.cambio)); if (!o) return ''; const c = contact(o.who), mas = R() < 0.55, n = mas ? Math.min(12, o.n + 1 + Math.floor(R() * 2)) : o.n, due = mas ? o.due : Math.max(s.day, o.due - 1), price = Math.round(o.price * (mas ? 1.06 : 1.14)); if (!mas && due === o.due && o.due === s.day) return ''; const t = mas ? `Necesito más. ¿Pueden ser ${n}? Pago ${price} € cada una.` : due < o.due ? `Me corre prisa. ¿Un día antes, a ${price} € cada una?` : `Te subo a ${price} € si me lo traes hoy mismo.`; org.set({ orders: org.get().orders.map((q) => (q.id === o.id ? { ...q, cambio: { n: mas ? n : undefined, due: mas ? undefined : due, price, t }, talk: [...q.talk, { t }].slice(-8) } : q)) }); tell(c.id, t); }
    else if (k === 'material') { const r = pick(RAW_IDS.filter((q) => RAWS[q].level <= L)), who: PersonId = RAWS[r].for in { bruma: 1, oxido: 1, cobalto: 1 } ? 'iker' : r.startsWith('matriz') ? 'iker' : 'amparo', d = 0.55 + R() * 0.15; org.set({ ganga: { id: 'm' + s.day, que: 'material', ref: r, k: d, hasta: s.day, who, t: '' } }); tell(who, `${RAWS[r].name} a buen precio. Solo hoy.`); }
    else if (k === 'local') { const p = pick(PROPERTY_IDS.filter((q) => !s.places.includes(q) && PROPERTIES[q].level <= L)); org.set({ ganga: { id: 'l' + s.day, que: 'local', ref: p, k: 0.8, hasta: s.day + 1, who: 'mara', t: '' } }); tell('mara', `${PROPERTIES[p].name}: el dueño tiene prisa. ${euro(precioLocal(p as PropertyId))} hasta mañana.`); }
    else if (k === 'nuevo') { const c = pick(this.porConocer()); if (!c || !act({ t: 'conocer', id: c.id })) return ''; tell(c.id, pick(['Me han dado tu número. No digo quién.', 'Dicen que eres de fiar. Vamos a verlo.', 'He probado lo tuyo. Quiero hablar.'])); offer(c.id); }
    else if (k === 'especial') { if (!offer(undefined, true)) return ''; }
    else if (k === 'confianza') { const id = s.conocidos.find((c) => c !== 'mara' && rel(c, s).v < 20); if (!id) return ''; olvida(id); tell(id, 'Borro tu número. Si quieres algo, me lo dices a la cara.'); }
    else if (k === 'control') { const b = pick(BARRIO_IDS) as BarrioId; org.set({ control: b }); tell(s.conocidos.includes('marga') ? 'marga' : 'mara', `Ledesma está registrando bolsas en ${BARRIOS[b].name}. Da un rodeo.`); }
    else return ''; this.suena(); return k;
  }
  private porConocer() { const s = org.get(); return CONTACTS.filter((c) => !knows(c.id, s) && seFia(c.id, s) && c.likes.some((p) => makes(p, s)) && !s.rel[c.id]); }
}
void worker; void PRODUCTS; void BOXES; void querer;
