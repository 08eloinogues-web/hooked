import { bombilla } from '../../render/bombilla';
import * as THREE from 'three/webgpu';
import { ui } from '../../game/state';
import { aforo, euro, org, pide } from '../../org/org';
import type { P3 } from '../../player/PlayerController';
import { monton, puñado } from '../Dinero';
import type { Op } from '../Flow';
import type { Handle } from '../hands/Hands';
import { Local, Sitio, V } from './Modulo';

export const CAUDAL: Record<'trastienda' | 'warehouse', Sitio> = { trastienda: { x: 1.86, z: -4.7, yaw: 0 }, warehouse: { x: 7.3, z: 7.6, yaw: Math.PI } };
const ALTO = 0.482, SALE = 0.27, EN_CAJON = 1500;
/** El dinero de casa: una mesilla con su cajón, la caja de caudales y, si la hay, la caja fuerte. Lo que se ve dentro es lo que hay. */
export class Caudal {
  private cajon!: THREE.Group; private tapa!: THREE.Object3D; private h_!: Handle; private bajo: THREE.Object3D | null = null; private alto: { id: number; o: THREE.Object3D } | null = null; private firma = ''; /** a qué se está mirando de cerca */ mira: { p: P3; f: P3; safe: number } | null = null; private t = 0; private dentro = 0; private vuelo: { o: THREE.Object3D; t: number; a: THREE.Vector3; b: THREE.Vector3 }[] = []; charla: (who: string, role: string, text: string, ops: Op[]) => void = () => {}; cierra: () => void = () => {}; private tapaK = 0;
  constructor(private b: Local, private s: Sitio, /** dónde está la caja fuerte, si está puesta */ private safe: () => { id: number; x: number; z: number; yaw: number; abre: (v: number) => void; v: number } | null) {}
  private p(x: number, y: number, z: number, s: { x: number; z: number; yaw: number } = this.s): P3 { const c = Math.cos(s.yaw), n = Math.sin(s.yaw); return [s.x + x * c + z * n, y, s.z - x * n + z * c]; }
  build() {
    const h = this.b.h, H = h.hands, s = this.s; h.fixture('mesilla', s.x, 0, s.z, s.yaw); h.solid(s.x, 0.29, s.z, 0.24, 0.29, 0.2, s.yaw); h.fixture('recibos', ...this.p(0.15, 0.58, -0.06), s.yaw + 0.4); h.fixture('libreta', ...this.p(-0.13, 0.58, 0.02), s.yaw + 0.25);
    const g = this.cajon = new THREE.Group(); g.add(h.studio.make('mesilla_c')); const c = h.studio.make('caudales'); c.position.set(0, -0.048, -0.19); g.add(c); this.tapa = new THREE.Group(); this.tapa.add(h.studio.make('caudales_t')); this.tapa.position.set(0, 0.037, -0.28); g.add(this.tapa); h.fx.group.add(g); h.movers.push(g); this.luz.castShadow = false; h.fx.group.add(this.luz);
    const pon = (v: number) => { g.position.set(...this.p(0, ALTO, 0.205 + v * SALE)); g.rotation.y = s.yaw; };
    this.h_ = H.handle({ id: 'caudal.c', label: 'Cajón de la mesilla', r: 0.13, speed: 3, v: H.cells.num('h:caudal.c'), on: () => !this.mira, at: (v, o) => o.set(...this.p(0, ALTO, 0.24 + v * SALE)), grab: () => h.audio.cajon(true), changed: (v) => pon(v), let: (v) => h.audio.cajon(v > 0.5) }); pon(this.h_.v);
    const punto = (id: string, label: string, prompt: string, at: P3, r: number, f: () => void, on = () => true) => { let arma = true; const o = H.point({ id, label, prompt, tool: null, mode: 'hold', r, at: (w) => w.set(...at), dir: (w) => w.set(0, -1, 0), on: () => !this.mira && !this.b.visita && on(), work: (_h, _t, dt) => { if (!arma) return 0; const v = o.v + dt * 5; if (v >= 1) { arma = false; f(); return 0; } return v; }, rest: () => { o.v = 0; arma = true; } }); };
    punto('caudal.d', 'Caja de caudales', 'Guardar o sacar dinero', this.p(0, ALTO + 0.03, 0.27), 0.16, () => this.abre(), () => this.h_.v > 0.4); punto('caudal.r', 'Recibos', 'Repasar los recibos de hoy', this.p(0.15, 0.64, -0.06), 0.07, () => this.recibos()); punto('caudal.l', 'Libreta', 'Abrir las cuentas', this.p(-0.13, 0.6, 0.02), 0.09, () => this.libro());
    const pie = this.p(0, 0, 0.75); h.stations.push({ x: pie[0], z: pie[2], yaw: s.yaw + Math.PI, reach: 0.72, label: 'Abrir el cajón del dinero', enabled: () => !this.b.visita && !this.mira, step: () => { this.abre(); return true; }, hints: () => [] }); H.zones.push({ x: pie[0], z: pie[2], r: 1.1, text: 'Abrir con las manos' });
    this.pinta();
  }
  libro: () => void = () => {}; recibos() { this.b.h.audio.papel(); ui.set({ recibo: true }); this.b.h.capture(false); }
  /** Lo que se ve dentro: primero la caja de la mesilla; de ahí para arriba, en la caja fuerte. */
  private pinta() {
    const g = org.get().guardado, S = this.safe(), aqui = Math.min(g, EN_CAJON), k = `${g}|${S?.id}|${S?.x}|${S?.z}|${S?.yaw}`; if (k === this.firma) return; this.firma = k; const h = this.b.h; if (this.bajo) this.cajon.remove(this.bajo); this.bajo = monton(aqui, 0.2, 0.09, 12); this.bajo.position.set(0, -0.037, -0.225 + 0.075); this.cajon.add(this.bajo);
    if (this.alto) { h.fx.group.remove(this.alto.o); this.alto = null; } if (S && g > EN_CAJON) { const o = monton(g - EN_CAJON, 0.36, 0.17, 84); o.position.set(...this.p(0, 0.103, -0.09, S)); o.rotation.y = S.yaw; h.fx.group.add(o); this.alto = { id: S.id, o }; }
  }
  /** De cerca: el cajón se abre, la tapa se levanta y se decide qué hacer. */
  abre(safe = false) {
    const S = safe ? this.safe() : null; this.dentro = 0; this.t = 0; this.b.h.audio.cajon(true); if (S) this.mira = { p: this.p(0.1, 0.72, 1.12, S), f: this.p(0, 0.27, 0, S), safe: S.id }; else this.mira = { p: this.p(0.12, 1.14, 0.72), f: this.p(0, 0.47, 0.25), safe: 0 }; this.b.h.leave(); this.b.h.hands.leave(true); this.dice();
  }
  private dice(t?: string) {
    const s = org.get(), A = aforo(s), cabe = Math.max(0, A - s.guardado), todo = Math.min(s.money, cabe), safe = !!this.mira?.safe, mueve = (n: number) => () => { if (!n || !pide({ t: 'guardar', n })) { this.b.h.audio.sting('bad'); return; } this.vuela(Math.abs(n), n > 0); this.dice(n > 0 ? 'Bajo llave. Si te registran en la calle, esto no lo encuentran.' : 'A la cartera. Cuidado con quién te cruzas.'); };
    const ops: Op[] = []; if (todo > 0) ops.push({ text: 'Guardar todo', precio: euro(todo), main: true, f: mueve(todo) }); if (todo > 100) ops.push({ text: 'Guardar 100 €', f: mueve(100) }); if (todo > 40) ops.push({ text: 'Guardar la mitad', precio: euro(Math.floor(todo / 2)), f: mueve(Math.floor(todo / 2)) }); if (s.guardado > 100) ops.push({ text: 'Sacar 100 €', f: mueve(-100) }); if (s.guardado > 0) ops.push({ text: 'Sacar todo', precio: euro(s.guardado), f: mueve(-s.guardado) }); ops.push({ text: 'Cerrar', f: () => this.cierra() });
    this.charla(safe ? 'Caja fuerte' : 'Caja de caudales', `${euro(s.guardado)} dentro, ${euro(s.money)} encima`, t ?? (cabe <= 0 ? 'No cabe más. Hace falta una caja fuerte.' : s.guardado ? 'Lo que está aquí no se pierde en un registro. Los pagos por el móvil salen de aquí si no llega la cartera.' : 'Vacía. Lo que guardes aquí no lo encuentran si te paran en la calle.'), ops);
  }
  private vuela(n: number, entra: boolean) { const h = this.b.h, S = this.mira?.safe ? this.safe() : null, d = V(...(S ? this.p(0, 0.18, 0.02, S) : this.p(0, ALTO - 0.02, 0.2 + SALE - 0.12))), m = V(...(S ? this.p(-0.3, 0.62, 0.85, S) : this.p(-0.26, 0.86, 0.62))), o = puñado(n); o.rotation.y = (S ?? this.s).yaw + 0.3; h.fx.group.add(o); this.vuelo.push({ o, t: 0, a: entra ? m : d, b: entra ? d : m }); h.audio.papel(); }
  tick(dt: number) {
    this.t += dt; const S = this.safe(); this.pinta(); if (this.mira && (!ui.get().dialogo || (this.mira.safe && !S))) { this.mira = null; this.b.h.audio.cajon(false); }
    const en = this.mira && !this.mira.safe, H = this.b.h.hands; if (en) H.setHandle(this.h_, Math.min(1, this.h_.v + dt * 2.6)); else if (!H.on && this.h_.v > 0) H.setHandle(this.h_, Math.max(0, this.h_.v - dt * 2.2)); if (this.mira?.safe && S && S.v < 0.92) S.abre(Math.min(0.92, S.v + dt * 1.6));
    this.tapaK += ((this.h_.v > 0.6 ? 1 : 0) - this.tapaK) * Math.min(1, dt * 6); this.tapa.rotation.x = -this.tapaK * 1.75;
    if (this.mira) this.luz.position.set(...(S && this.mira.safe ? this.p(0.12, 0.5, 0.5, S) : this.p(0.1, 0.98, 0.42))); this.luz.intensity += ((this.mira ? (this.mira.safe ? 1.5 : 0.35) : 0) - this.luz.intensity) * Math.min(1, dt * 5); if (this.alto) this.alto.o.visible = !!S && S.v > 0.02; for (const q of this.vuelo) { q.t += dt / 0.55; const k = Math.min(1, q.t), e = k * k * (3 - 2 * k); q.o.position.lerpVectors(q.a, q.b, e); q.o.position.y += Math.sin(e * Math.PI) * 0.06; q.o.rotation.x = (1 - e) * 0.25; if (q.t >= 1.05) this.b.h.fx.group.remove(q.o); } this.vuelo = this.vuelo.filter((q) => q.t < 1.05);
  }
  /** un poco de luz para lo que se mira de cerca */ private luz = bombilla('#ffe2bd', 0, 2.2, 1.4);
  private desde = V(); private hacia = V();
  camara(cam: THREE.PerspectiveCamera, dt: number) { const m = this.mira; if (!m) return false; if (!this.dentro) { this.desde.copy(cam.position); cam.getWorldDirection(this.hacia).add(cam.position); } this.dentro = Math.min(1, this.dentro + dt / 0.7); const e = 1 - Math.exp(-dt * 6.5); this.desde.lerp(V(...m.p), e); this.hacia.lerp(V(...m.f), e); cam.position.copy(this.desde); cam.up.set(0, 1, 0); cam.lookAt(this.hacia); cam.fov += (36 - cam.fov) * e; cam.updateProjectionMatrix(); return true; }
}
