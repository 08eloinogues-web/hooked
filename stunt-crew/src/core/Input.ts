import { Command, idleCommand } from '../player/PlayerController';

const DZ = 0.16; const dead = (v: number) => (Math.abs(v) < DZ ? 0 : (v - Math.sign(v) * DZ) / (1 - DZ));

/** Teclado y ratón (capturado si el navegador deja; suelto si no) y mando, juntos en una sola orden. */
export class Input {
  enabled = false; device: 'keys' | 'pad' = 'keys'; onPause: () => void = () => {}; onDevice: (d: 'keys' | 'pad') => void = () => {}; onLook: (dx: number, dy: number) => void = () => {}; onZoom: (d: number) => void = () => {}; onSwap: () => void = () => {}; /** palanca derecha y gatillos con una pantalla abierta: arrastrar y acercar el mapa */ onStick: ((x: number, y: number, z: number) => void) | null = null; onMenu: (a: 'up' | 'down' | 'left' | 'right' | 'ok' | 'back') => void = () => {};
  /** hands are busy: mouse and right stick turn things instead of the camera */
  capture = false; onKey: (code: string) => void = () => {}; private held = false; private wheel = { x: 0, y: 0, a: 0 }; private turnAcc = 0; private wheelAcc = 0; private aim = { x: 0, y: 0 };
  private keys = new Set<string>(); private edges = new Set<string>(); private pad: boolean[] = []; private wanted = false; private navT = 0;
  /** el navegador no presta el ratón: se juega igual, y empujar contra un borde sigue girando */
  free = false; private push = { x: 0, y: 0 };
  /** pantalla en la mano: se puede andar, pero el ratón es del móvil o de la bolsa */
  soft = false;
  constructor(private el: HTMLElement) {
    addEventListener('keydown', (e) => { if (!this.enabled || e.repeat) return; if (this.soft) { if (/^(Tab|KeyM|KeyI)$/.test(e.code)) { e.preventDefault(); this.onKey(e.code); } else if (/^(Key[WASD]|Shift.*)$/.test(e.code)) this.keys.add(e.code); return; } this.use('keys'); if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); this.onPause(); return; } if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); this.keys.add(e.code); this.edges.add(e.code); this.onKey(e.code); if (e.code === 'KeyQ') this.onSwap(); });
    addEventListener('keyup', (e) => this.keys.delete(e.code)); addEventListener('blur', () => { this.keys.clear(); this.held = false; this.push.x = this.push.y = 0; });
    el.addEventListener('mousedown', (e) => { if (!this.enabled || this.soft) return; this.use('keys'); if (e.button === 0) { this.edges.add('Action'); this.held = true; } if (e.button === 2) this.aiming = true; if (!this.locked) this.lock(); });
    addEventListener('mouseup', (e) => { if (e.button === 2) this.aiming = false; else this.held = false; });
    addEventListener('mousemove', (e) => { if (!this.enabled || this.soft) return; if (!this.locked) { this.abs = { x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 }; const x = (e.clientX / innerWidth) * 2 - 1, y = (e.clientY / innerHeight) * 2 - 1, k = (v: number) => (Math.abs(v) > 0.86 ? Math.sign(v) * Math.min(1, (Math.abs(v) - 0.86) / 0.12) : 0); this.push.x = k(x); this.push.y = k(y); } if (Math.abs(e.movementX) < 400) { if (this.capture) this.crank(e.movementX, e.movementY); else this.onLook(e.movementX, e.movementY); } });
    document.addEventListener('mouseleave', () => (this.push.x = this.push.y = 0)); document.addEventListener('pointerlockerror', () => (this.free = true));
    el.addEventListener('wheel', (e) => { if (this.enabled && !this.soft) { e.preventDefault(); this.wheelAcc += Math.sign(e.deltaY); if (this.capture) this.turnAcc += Math.sign(e.deltaY) * 0.5; else this.onZoom(e.deltaY); } }, { passive: false }); el.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', () => { if (!this.locked && this.wanted && this.enabled) { this.wanted = false; this.onPause(); } else if (this.locked) { this.free = false; this.push.x = this.push.y = 0; if (this.asked) this.wanted = true; else document.exitPointerLock(); } });
  }
  /** Drawing circles turns a wheel: the direction of travel is fed to a virtual crank pin. */
  private crank(dx: number, dy: number) { this.aim.x += dx; this.aim.y += dy; const w = this.wheel; w.x += dx; w.y += dy; const l = Math.hypot(w.x, w.y); if (l > 46) { w.x *= 46 / l; w.y *= 46 / l; } if (l > 14) { const a = Math.atan2(w.y, w.x), d = Math.atan2(Math.sin(a - w.a), Math.cos(a - w.a)); w.a = a; if (Math.abs(d) < 1.6) this.turnAcc += d; } }
  get locked() { return document.pointerLockElement === this.el; }
  /** The browser may take a moment to hand over the mouse; by then somebody may have opened the phone. */
  private asked = false;
  lock() { this.asked = true; try { const p = this.el.requestPointerLock?.() as unknown as Promise<void> | undefined; p?.catch?.(() => (this.free = true)); } catch { this.free = true; } this.cursor(); }
  private cursor() { this.el.style.cursor = this.enabled && !this.soft ? 'none' : ''; }
  /** botón derecho o gatillo izquierdo: apuntar */ aiming = false;
  release() { this.asked = this.wanted = false; if (this.locked) document.exitPointerLock(); this.keys.clear(); this.edges.clear(); this.held = this.aiming = false; this.push.x = this.push.y = 0; this.cursor(); }
  private use(d: 'keys' | 'pad') { if (d !== this.device) { this.device = d; this.onDevice(d); } }

  /** Polled every frame: pad look, pad buttons, and menu navigation while the game is not in control. */
  poll(dt: number) {
    if (this.enabled && !this.soft && !this.locked && !this.capture && (this.push.x || this.push.y)) this.onLook(this.push.x * 900 * dt, this.push.y * 420 * dt);
    const g = navigator.getGamepads?.()?.find((p) => p?.connected); if (!g) return; const now = g.buttons.map((b) => b.pressed), hit = (i: number) => now[i] && !this.pad[i];
    if (now.some(Boolean) || g.axes.some((a) => Math.abs(a) > 0.4)) this.use('pad');
    if (this.enabled && !this.soft) { this.padAim = (g.buttons[6]?.value ?? 0) > 0.4; const x = dead(g.axes[2] ?? 0), y = dead(g.axes[3] ?? 0); if (this.capture) { const l = Math.hypot(x, y); if (l > 0.5) { const a = Math.atan2(y, x), q = Math.atan2(Math.sin(a - this.wheel.a), Math.cos(a - this.wheel.a)); this.wheel.a = a; if (Math.abs(q) < 1.6) this.turnAcc += q; } this.aim.x += x * 700 * dt; this.aim.y += y * 500 * dt; } else if (x || y) this.onLook(x * Math.abs(x) * 1500 * dt, y * Math.abs(y) * 1000 * dt); if (hit(0)) this.edges.add('Space'); if (hit(2)) this.edges.add('KeyE'); if (hit(7) || hit(5)) this.edges.add('Action'); if (hit(11)) this.onSwap(); if (hit(15)) this.edges.add('KeyR'); if (hit(14)) this.edges.add('KeyT'); if (hit(3)) this.edges.add('KeyV'); if (hit(9)) this.onPause(); if (hit(8)) this.onKey('Tab'); if (hit(12)) this.onKey('KeyI'); if (hit(13)) this.onKey('KeyH'); if (hit(1)) this.onKey('KeyB'); }
    else { this.navT -= dt; const y = g.axes[1] ?? 0; if (hit(12) || (y < -0.6 && this.navT <= 0)) { this.onMenu('up'); this.navT = 0.22; } if (hit(13) || (y > 0.6 && this.navT <= 0)) { this.onMenu('down'); this.navT = 0.22; } const x = g.axes[0] ?? 0; if (hit(14) || (x < -0.6 && this.navT <= 0)) { this.onMenu('left'); this.navT = 0.22; } if (hit(15) || (x > 0.6 && this.navT <= 0)) { this.onMenu('right'); this.navT = 0.22; } if (this.onStick) { const sx = dead(g.axes[2] ?? 0), sy = dead(g.axes[3] ?? 0), z = (g.buttons[7]?.value ?? 0) - (g.buttons[6]?.value ?? 0); if (sx || sy || z) this.onStick(sx * dt, sy * dt, z * dt); } if (hit(0)) this.onMenu('ok'); if (hit(1) || hit(9)) this.onMenu('back'); if (this.soft && hit(8)) this.onKey('Tab'); if (this.soft && hit(3)) this.onKey('KeyI'); }
    this.pad = now;
  }
  private abs: { x: number; y: number } | null = null; private padAim = false;
  /** Build this tick's command relative to the camera. Edge-triggered buttons are consumed. */
  command(camYaw: number, camPitch: number): Command {
    const c = idleCommand(); c.lookYaw = camYaw + Math.PI; c.lookPitch = -camPitch; if (!this.enabled) return c; const k = this.keys, d = (...n: string[]) => (n.some((x) => k.has(x)) ? 1 : 0); let x = d('KeyD', 'ArrowRight') - d('KeyA', 'ArrowLeft'), y = d('KeyW', 'ArrowUp') - d('KeyS', 'ArrowDown'); let sprint = !!d('ShiftLeft', 'ShiftRight'); const g = navigator.getGamepads?.()?.find((p) => p?.connected);
    if (g) { const gx = dead(g.axes[0] ?? 0), gy = -dead(g.axes[1] ?? 0); if (gx || gy) { x = gx; y = gy; } sprint ||= !!g.buttons[10]?.pressed || (g.buttons[6]?.value ?? 0) > 0.4 ; }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const s = Math.sin(camYaw), co = Math.cos(camYaw); c.x = x * co - y * s; c.z = -x * s - y * co; c.sprint = sprint; c.walk = !!d('ControlLeft', 'AltLeft') || (l > 0 && l < 0.55);
    c.baja = k.has('KeyC') || !!g?.buttons[4]?.pressed; c.jump = this.edges.has('Space'); c.interact = this.edges.has('KeyE'); c.action = this.edges.has('KeyF') || this.edges.has('Action'); c.quarter = this.edges.has('KeyR'); c.tip = this.edges.has('KeyT'); c.view = this.edges.has('KeyV'); c.wheel = this.wheelAcc; this.wheelAcc = 0; this.edges.clear();
    c.hold = this.held || k.has('KeyF') || !!g?.buttons[7]?.pressed; c.spin = d('KeyR') + (g?.buttons[1]?.pressed ? 1 : 0); c.aim = this.aiming || this.padAim; c.brake = k.has('Space') || !!g?.buttons[0]?.pressed; c.lift = y; c.lado = x; c.ladeo = (k.has('KeyE') ? 1 : 0) - (k.has('KeyQ') ? 1 : 0) + (g?.buttons[2]?.pressed ? 1 : 0); c.abs = this.device === 'keys' && !this.locked ? this.abs : null; c.turn = this.turnAcc + (this.capture ? x * 0.13 : 0); c.aimX = this.aim.x; c.aimY = this.aim.y; this.turnAcc = 0; this.aim.x = this.aim.y = 0; return c;
  }
}
