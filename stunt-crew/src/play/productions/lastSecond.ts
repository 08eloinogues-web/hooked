import * as THREE from 'three/webgpu';
import type { Difficulty } from '../../career/catalog';
import type { P3 } from '../../player/PlayerController';
import type { Who } from '../Cast';
import { slots } from '../kit';
import { Production, Spot } from '../Production';
import { clamp, Plug, Slot, Stage } from '../Stage';

/** A tower, a clock, and a pile of boxes that has to be right. Leaving early is safe and worthless; leaving late is neither. */
export class LastSecond extends Production {
  start: Spot = { x: 24.3, z: 5.4, yaw: 0 }; camera = { x: 13.2, z: 1.6, yaw: 0.72, fov: 50 }; crew: Record<Who, Spot> = { mara: { x: 11.4, z: 3.4, yaw: 1 }, theo: { x: 20.6, z: 4.4, yaw: 0.9 }, dov: { x: 13.4, z: 9.8, yaw: 1.4 } };
  interest: P3[] = [[20.8, 6, 8.2], [21.2, 4.2, 7.2], [18.6, 4, 8.2], [17.6, 0.3, 8.2], [16.2, 0.2, 8.2]]; intro: [Who, string][] = [['mara', 'Six boxes are missing from the bit that keeps you alive. Interesting choice.'], ['dov', 'They are over there. I was using them as a chair.']];
  private rig: Slot[] = []; private quality = 1; private left = -1; private boomed = false; private misled = false; private last = 99;
  constructor(h: Stage, d: Difficulty) { super(h, 'last_second', d); }
  build() {
    const h = this.h, X = (i: number) => 17.06 + i * 0.632, Z = (k: number) => 6.93 + k * 0.632, hole = (i: number, y: number, k: number) => i === 0 && k >= 1 && k <= 3 && y < 2; for (let y = 0; y < 3; y++) for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) { if (hole(i, y, k) || (y === 2 && i === 0 && k >= 1 && k <= 3)) continue; h.prop('carton_l', X(i), Z(k), 0, 0.311 + y * 0.622); }
    for (const k of [1, 2, 3]) this.rig.push(h.slot('carton_l', X(0), 0, Z(k), 0)); for (const k of [0, 1, 2]) { const s = h.slot('carton_l', X(0), 0.622, Z(k + 1), 0); s.after = this.rig[k]; this.rig.push(s); }
    for (const [x, z, y, r] of [[13.4, 7.6, 0, 0.4], [13.7, 8.3, 0, 1], [12.7, 7.9, 0, 0.1], [13.5, 7.9, 1, 0.7], [12.5, 6.9, 0, 0.8], [13.9, 6.7, 0, 0.2]]) h.prop('carton_l', x, z, r, 0.312 + y * 0.624); h.prop('mat', 15.0, 10.6, 0.2); for (const [x, z] of [[11.6, 11.2], [18.9, 4.2], [12, 5.6]]) h.prop('cone', x, z);
    slots(h, 'rig', 'Rebuild the box rig', this.rig); h.fixture('timer', 19.84, 3.1, 7.0, -Math.PI / 2); h.fixture('distro', 17.4, 0, 12.6, Math.PI); h.solid(17.4, 0.32, 12.6, 0.26, 0.32, 0.17); const plug = new Plug(h, h.prop('plug', 18.7, 4.9, 0.6), new THREE.Vector3(19.84, 2.7, 7.0), 9.2, [17.4, 0.4, 12.36], Math.PI, () => h.say('theo', 'The clock is thinking!', { g: 'point', at: [19.8, 3.1, 7] })); h.vessels.push(plug);
    h.tasks.push({ id: 'plug', text: 'Plug in the clock', done: () => plug.done, spot: () => (h.player.held === plug.prop ? [17.4, 0.8, 12.4] : [plug.prop.pos.x, plug.prop.pos.y + 0.35, plug.prop.pos.z]), finish: () => plug.plugIn(h) });
    h.fixture('switchbox', 15.8, 0, 12.6, Math.PI); h.solid(15.8, 0.7, 12.6, 0.18, 0.7, 0.1); const lever = h.fixture('lever', 15.8, 1.12, 12.51, Math.PI); let on = false; const pull = () => { on = true; h.audio.beep(true); h.fx.spark(15.8, 1.4, 12.45, 26, 3); h.say('dov', 'Power is on. The other lights were not important.', { g: 'shrug' }); }; h.leverAt({ x: 15.8, z: 11.92, yaw: 0, label: 'Throw the switch', obj: lever, pivot: [15.8, 1.12, 12.51], pulled: pull, enabled: () => plug.done && !on });
    h.tasks.push({ id: 'power', text: 'Throw the main switch', done: () => on, spot: () => [15.8, 1.5, 12.5], finish: pull }); h.tasks.push(this.cameraJob());
  }
  arm() { if (this.rig.length) { this.quality = this.h.slotScore(this.rig); } this.left = -1; this.boomed = this.misled = false; this.last = 99; }
  private get T() { return 10.6 - this.difficulty * 0.9; }
  go() { this.h.say('mara', 'Up the stairs! Wait for it!', { g: 'point', at: [20.6, 5, 8.2], now: true }); }
  run() {
    const h = this.h, p = h.p, left = this.T - this.t; this.clock = Math.max(0, left).toFixed(1); const n = Math.ceil(left); if (n !== this.last && left > 0) { this.last = n; h.audio.beep(n <= 3); }
    if (!this.misled && left < 5.2) { this.misled = true; h.say('theo', 'Now! Go now!', { g: 'cheer', now: true }); h.after(0.9, () => { if (this.left < 0 && !this.over) h.say('mara', 'Not now! Never listen to Theo!', { g: 'facepalm', now: true }); }); }
    if (this.left < 0 && p.y > 2 && p.x < 19.75 && p.mode === 'air') this.left = left;
    if (left <= 0 && !this.boomed) { this.boomed = true; const bang = () => { for (const [x, y, z] of [[21.6, 4.4, 8], [22.4, 3.2, 7.4], [20.8, 5, 8.8], [22, 5.4, 8.4]]) { h.fx.smoke(x, y, z, { n: 3, size: 1.5, spread: 1.2, rise: 1.8, life: 2.6, dark: 0.12, k: 0.6 }); h.fx.spark(x, y, z, 20, 8); } }; bang(); h.rushes.cue(bang); h.audio.boom(); h.cam.shake(0.9); if (this.left < 0) { if (p.y > 2) { h.player.launch(-6.4, 5.6, (Math.random() - 0.5) * 2); this.left = -0.01; this.accident(120, 5); } else { this.accident(60, 2); this.end(false, 'The tower went without you'); } } }
    if (this.left !== -1 && p.mode !== 'air' && p.y < 2.6 && this.t > 1) this.land(p.softLanding || p.landImpact < 7);
    if (this.left < 0 && !this.boomed && p.y > 1 && p.y < 3.4 && p.x < 19.7 && p.mode !== 'air') this.end(false, 'You fell off the tower');
  }
  private land(soft: boolean) {
    const l = this.left, win = 2.2 * this.ease; const boxes = soft && this.h.p.x > 14.4 && this.h.p.x < 19.6; if (l < 0) this.end(false, 'You left after the explosion'); else if (!boxes) { this.accident(40, 3); this.end(false, 'You missed the boxes'); } else if (l > win) this.end(false, `You left with ${l.toFixed(1)} seconds to spare`);
    else { this.goals = { main: true, close: l < 1 * this.ease + 0.05 }; this.performance = clamp((1 - l / win) * 0.6 + this.quality * 0.4); this.end(true, `Clear with ${l.toFixed(2)} seconds left`); }
  }
}
