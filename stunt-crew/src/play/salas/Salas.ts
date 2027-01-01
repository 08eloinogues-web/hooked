import * as THREE from 'three/webgpu';
import { G, RAPIER, groups } from '../../physics/Physics';
import { Navega } from '../../gente/Navega';
import { ui } from '../../game/state';
import { euro, hora, org, why } from '../../org/org';
import { fluor } from '../../world/taller';
import type { Flow } from '../Flow';
import type { Calle, Cosa } from '../mundo/Calle';
import { puntero } from '../hands/Centro';
import { FICHAS } from './fichas';
import { portada } from './Portadas';
import type { Ficha, Mesa, Sala } from './Sala';
/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

/** Los locales van lejos del pueblo, cada uno en su solar: dentro no se ve nada de fuera y la calle sigue su vida. */
const LEJOS = 900, PASO = 90;
/** «Abre de 17:00 a 04:00» */
export const horario = (f: Ficha) => `de ${reloj(f.abre[0])} a ${reloj(f.abre[1])}`;
export const abierto = (f: Ficha, h = hora()) => (f.abre[0] < f.abre[1] ? h >= f.abre[0] && h < f.abre[1] : h >= f.abre[0] || h < f.abre[1]);
const reloj = (h: number) => `${String(Math.floor(h % 24)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;

/** Las puertas nuevas de Villagrís y lo que hay detrás. */
export class Salas {
  sala: Sala | null = null; ficha: Ficha | null = null; cosas: Cosa[] = []; nav: Navega; private solidos: RAPIER.RigidBody[] = []; private luces = new THREE.Group(); private env: THREE.Texture | null = null; private vuelta: [number, number, number] | null = null; private fachadas = new THREE.Group(); private neones: ((h: number, t: number) => void)[] = []; private cuerpos: RAPIER.RigidBody[] = [];
  constructor(public f: Flow, public c: Calle) { this.nav = new Navega(f.g.ph); }
  /** todos los locales, por su nombre corto */ fichas = Object.fromEntries(FICHAS.map((f) => [f.id, f])) as Record<string, Ficha>;
  get g() { return this.f.g; }
  solar() { const i = FICHAS.indexOf(this.ficha!); return { x: LEJOS, z: i * PASO }; }

  // ------------------------------------------------------------------ desde la calle
  monta() { this.portales(); for (const F of FICHAS) { if (F.oculta) continue; const o = portada(F); this.fachadas.add(o.g); if (o.pinta) this.neones.push(o.pinta); for (const q of o.col) this.cuerpos.push(this.f.h.solid(q[0], q[1], q[2], q[3], q[4], q[5], F.yaw)); const dx = Math.sin(F.yaw), dz = Math.cos(F.yaw); this.c.pon(o.puerta[0] + dx * 0.75, o.puerta[1] + dz * 0.75, 1.7, () => (this.sala ? '' : abierto(F) ? `Entrar en ${F.nombre}` : `${F.nombre}, abre a las ${reloj(F.abre[0])}`), () => void this.entra(F)); } this.g.pueblo!.group.add(this.fachadas); }
  /** Un portal que queda detrás de una fachada nueva pasa a ser el más cercano que sigue a la vista. */
  private portales() { const P = this.g.pueblo!.data.plano?.portales as [number, number, number][] | undefined; if (!P) return; const tapa = (q: number[]) => FICHAS.some((f) => !f.oculta && Math.abs(q[0] - f.x) < (f.yaw ? 1.5 : f.ancho / 2 + 0.6) && Math.abs(q[1] - f.z) < (f.yaw ? f.ancho / 2 + 0.6 : 1.5)), L = P.filter((q) => !tapa(q)).map((q) => [...q] as [number, number, number]); for (const q of P) if (tapa(q)) { let m = 1e9, b = q; for (const o of L) { const d = Math.hypot(o[0] - q[0], o[1] - q[1]); if (d < m) { m = d; b = o; } } q[0] = b[0]; q[1] = b[1]; q[2] = b[2]; } }
  get nombre() { return this.ficha?.nombre ?? ''; }
  /** Dónde está de verdad quien juega, para el mapa y el minimapa. */
  get puerta() { return this.sala && this.vuelta ? { x: this.vuelta[0], z: this.vuelta[1], yaw: this.vuelta[2], speed: 0 } : null; }
  desmonta() { this.sueltaSala(); this.fachadas.removeFromParent(); for (const m of this.fachadas.children) m.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); this.cuerpos = []; }

  entra(F: Ficha, ya = false) { if (this.sala || this.f.ocupado) return; if (!abierto(F) && !ya) { this.g.audio.clunk(0.6); this.f.h.hands.pop(`Cerrado. Abre de ${reloj(F.abre[0])} a ${reloj(F.abre[1])}`, false); return; } const s = this.g.player.s; this.vuelta = [s.x, s.z, s.yaw]; this.g.audio.puerta(true); return this.f.pasaje(() => this.pasa(F)); }
  private async pasa(F: Ficha) {
    const g = this.g; this.ficha = F; const S = (this.sala = F.hace(this)); S.obra(); S.group.add(S.k.cierra(g.studio)); g.view.scene.add(S.group);
    for (const c of S.k.col) { const b = g.ph.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(...c.p).setRotation({ x: c.q[0], y: c.q[1], z: c.q[2], w: c.q[3] })); g.ph.world.createCollider(RAPIER.ColliderDesc.cuboid(...c.h).setFriction(0.9).setCollisionGroups(groups(G.WORLD, 0xffff)), b); this.solidos.push(b); }
    this.enciende(S); const [u, v, yaw] = S.entrada, p = S.xz(u, v); g.player.teleport(p.x, 0.03, p.z, yaw); g.cam.snap(yaw + Math.PI); g.anim.reset(); g.settle(); if (!F.oculta) S.pon(u, v - 0.5, 1.5, 'Salir a la calle', () => this.sal());
    await S.puebla(); for (let i = 0; i < 30; i++) S.vive(1 / 60); g.audio.acustica(S.eco); ui.set({ zone: F.nombre, zoneId: ui.get().zoneId + 1 }); await g.prepara(); S.llega();
  }
  /** De un local a otro sin pisar la calle: un ascensor, una escalera. */
  pasaA(id: string) { const F = this.fichas[id]; if (!F || !this.sala || this.f.ocupado) return; return this.f.pasaje(async () => { this.levanta(); this.sueltaSala(false); await this.pasa(F); }); }
  /** Despertar en un local. */
  async amanece(id: string, puerta: string) { const P = this.fichas[puerta]; this.vuelta = [P.x + Math.sin(P.yaw) * 1.6, P.z + Math.cos(P.yaw) * 1.6, P.yaw + Math.PI]; await this.pasa(this.fichas[id]); }
  /** Las luces del local y el reflejo de su propio interior, sin nada del pueblo. */
  private enciende(S: Sala) {
    const g = this.g, L = S.k.L, scene = g.view.scene as N; fluor.value = 0.16; g.pueblo!.group.visible = false; this.luces = new THREE.Group(); const cx = L.x + L.w / 2, cz = L.z - L.d / 2;
    for (const q of S.k.luces) { const l = q.foco ? new THREE.SpotLight(q.c, q.i, q.d, q.foco, 0.7, 1.6) : new THREE.PointLight(q.c, q.i, q.d, 1.6); l.position.set(...q.p); if (q.foco) { const t = (l as THREE.SpotLight).target; t.position.set(...(q.aim ?? [q.p[0], 0, q.p[2]])); this.luces.add(t); } this.luces.add(l); }
    const sol = new THREE.DirectionalLight(0xfff0dc, 0.55); sol.position.set(cx + 2.5, 20, cz + 3.5); sol.target.position.set(cx, 0, cz); sol.castShadow = true; const q = sol.shadow, r = Math.hypot(L.w, L.d) / 2 + 1; q.mapSize.set(2048, 2048); q.camera.left = q.camera.bottom = -r; q.camera.right = q.camera.top = r; q.camera.near = 5; q.camera.far = 34; q.bias = -0.0004; q.normalBias = 0.03; q.radius = 5; this.luces.add(sol, sol.target, new THREE.HemisphereLight(0xffe8cc, 0x40302a, 0.5)); S.group.add(this.luces);
    scene.fog = null; scene.fogNode = null; scene.background = new THREE.Color(0x020203); scene.environmentNode = null; try { const pm = new THREE.PMREMGenerator(g.view.renderer as N), sola = new THREE.Scene(); const padre = S.group.parent; sola.add(S.group); this.env = pm.fromScene(sola, 0.02, 0.1, 60, { position: new THREE.Vector3(cx, 1.7, cz) } as N).texture; pm.dispose(); padre?.add(S.group); scene.environment = this.env; scene.environmentIntensity = 0.9; } catch (e) { console.warn('reflejo', e); scene.environment = null; }
  }
  sal() { if (!this.sala || this.f.ocupado) return; this.g.audio.puerta(true); void this.f.pasaje(async () => { const v = this.vuelta!; this.sueltaSala(); const g = this.g; g.player.teleport(v[0], 0.25, v[1], v[2] + Math.PI); g.cam.snap(v[2]); g.anim.reset(); g.settle(); await g.prepara(); }); }
  private sueltaSala(calle = true) { const S = this.sala; if (!S) return; this.levanta(); S.sale(); S.quita(); S.group.removeFromParent(); for (const b of this.solidos) this.g.ph.world.removeRigidBody(b); this.solidos = []; this.cosas = []; this.sala = null; this.ficha = null; const s = this.g.view.scene as N; s.environment = null; s.environmentIntensity = 1; this.env?.dispose(); this.env = null; fluor.value = 1; if (calle && this.g.at === 'pueblo') { this.g.pueblo!.enter(); } }

  // ------------------------------------------------------------------ una actividad centrada
  sienta(m: Mesa) {
    const S = this.sala!; S.mesa = m; m.on = true; m.x = m.y = 0; const q = S.xz(m.pies[0], m.pies[1]), g = this.g; this.f.arma.guarda(); m.empieza(); puntero.on = true; const C = g.crew.root;
    g.player.teleport(q.x, 0.03, q.z, m.pies[2]); this.f.h.use({ x: q.x, z: q.z, yaw: m.pies[2], label: m.label, enabled: () => S.mesa === m && !ui.get().dialogo, step: (c) => { m.paso(c); return !!c.view; }, hints: () => [], camera: (cam) => { C.visible = false; m.camara(cam); }, end: () => { if (S.mesa === m) { S.mesa = null; m.on = false; m.acaba(); } C.visible = true; puntero.on = false; g.funde(0.6); } }); g.funde(0.8);
  }
  levanta() { if (this.sala?.mesa) this.f.h.leave(); }
  get vista() { const m = this.sala?.mesa; return m && this.g.player.docked ? m.vista() : null; }

  // ------------------------------------------------------------------ el tiempo
  tick(dt: number) { const S = this.sala; if (!S) return; S.t += dt; if (!this.f.ocupado) S.vive(dt); for (const m of S.mesas) { m.t += dt; m.tick(dt); } S.tick(dt); if (!abierto(this.ficha!) && !S.mesa && !ui.get().dialogo && !this.f.ocupado && !this.fuerza) { this.f.h.hands.pop('Cierran. Hasta mañana', true); this.sal(); } }
  /** para las pruebas: no mirar el horario */ fuerza = false;
  pinta(dt: number) { const S = this.sala; if (S) S.dibuja(dt); else { const h = hora(), t = performance.now() / 1000; for (const n of this.neones) n(h, t); } }
}
void euro; void org; void why;
