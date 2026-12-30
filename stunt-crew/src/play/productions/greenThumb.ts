import * as THREE from 'three/webgpu';
import type { Difficulty } from '../../career/catalog';
import type { P3 } from '../../player/PlayerController';
import type { Who } from '../Cast';
import { Catch } from '../kit';
import { Production, Spot } from '../Production';
import { clamp, Stage, Tap, Vessel } from '../Stage';

/** Houseplants, filmed like a war. Prepare: fill, carry, pour. Perform: catch them before they land. */
export class GreenThumb extends Production {
  start: Spot = { x: 14, z: 7.6, yaw: Math.PI }; camera = { x: 13.4, z: 1.0, yaw: 0.05, fov: 46 }; crew: Record<Who, Spot> = { mara: { x: 10.6, z: 1.6, yaw: 0.4 }, theo: { x: 8.6, z: 4.4, yaw: 1 }, dov: { x: 17.2, z: 2.4, yaw: -0.5 } };
  interest: P3[] = [[11.2, 0, 8.5], [17, 0, 8.5], [14, 3.2, 8], [11.2, 1.8, 8.5], [17, 1.8, 8.5]]; intro: [Who, string][] = [['mara', 'The plants are the heroes. The plants are dying. Water them.'], ['theo', 'The tap sticks a bit! And then it does not stick at all!']];
  private c1!: Catch; private next = 0; private said = 0;
  constructor(h: Stage, d: Difficulty) { super(h, 'green_thumb', d); }
  build() {
    const h = this.h, can = h.prop('can', 9.6, 6.6, 0.4); const plants = [[12.2, 10.3], [13.9, 10.5], [15.6, 10.2]].map(([x, z], i) => { const y = 0.155; h.fixture('pot_empty', x, y, z); const leaf = h.fixture(`leaf${[1, 0, 2][i]}`, x, y + 0.12, z, i * 1.3); h.solid(x, y, z, 0.13, 0.15, 0.13); return { x, y: y + 0.13, z, r: 0.34, wet: 0, leaf, sag: 1, drink: (_q: number) => {} }; });
    let flooded = false; const spill = (q: number) => { h.spilled += q; if (!flooded && h.spilled > 0.25) { flooded = true; h.say('dov', 'That is a lot of water near a lot of cable.', { g: 'point', at: [h.p.x, 0.2, h.p.z] }); } };
    for (const p of plants) { let drowned = false; p.drink = (q) => { p.wet += q; if (p.wet > 0.46) { h.spilled += q; if (!drowned) { drowned = true; h.say('mara', 'It is a fern. Not a duck.', { g: 'facepalm' }); } } }; }
    const v = new Vessel(can, [0, 0.165, 0.38], 0.2, 'Watering can', plants, spill); h.vessels.push(v); const tap = new Tap(h, 9, 8.6, Math.PI / 2, () => v, spill); let time = 0;
    h.every((dt) => { time += dt; for (const p of plants) { p.sag += (clamp(1 - p.wet / 0.24) - p.sag) * Math.min(1, dt * 2.2); p.leaf.scale.set(1 + p.sag * 0.12, 1 - p.sag * 0.62, 1 + p.sag * 0.12); p.leaf.rotation.set(p.sag * 0.3, p.leaf.rotation.y, Math.sin(time * 1.4 + p.x) * 0.02 * (1 - p.sag)); } });
    h.tasks.push({ id: 'fill', text: 'Fill the watering can', done: () => v.level > 0.6 || plants.every((p) => p.wet > 0.24), count: () => (v.level > 0 ? Math.round(v.level * 100) + '%' : ''), spot: () => (h.player.held === can ? [tap.tray.x, 0.6, tap.tray.z] : tap.under(v) ? [9.1, 1.25, 8.6] : [can.pos.x, can.pos.y + 0.4, can.pos.z]), finish: () => { v.level = 0.95; tap.open = 0; } });
    h.tasks.push({ id: 'water', text: 'Water the plants', done: () => plants.every((p) => p.wet > 0.24), count: () => `${plants.filter((p) => p.wet > 0.24).length}/3`, spot: () => { if (tap.under(v) && v.level > 0.6) return tap.open > 0.03 ? [9.1, 1.25, 8.6] : [can.pos.x, 0.6, can.pos.z]; const p = plants.find((q) => q.wet <= 0.24); return p ? [p.x, 1, p.z] : null; }, finish: () => { for (const p of plants) p.wet = 0.3; } });
    // a tap left running is still running
    h.tasks.push({ id: 'tap', text: 'Turn the tap off', optional: true, done: () => tap.open < 0.03 && v.level + plants[0].wet > 0, spot: () => null, finish: () => { tap.open = 0; } }); h.tasks.push(this.cameraJob()); void THREE;
  }
  arm() { const h = this.h; h.cast.theo.put(20.35, 4.2, 8.2, -Math.PI / 2); this.next = 0; this.said = 0; this.c1 = new Catch(h, () => { this.meterUp(); }, () => { this.accident(18, 1); if (this.said++ < 3) h.say('mara', ['That one had a name!', 'Catch them! That is the entire film!', 'I am watching money become soil.'][this.said - 1], { g: 'facepalm', now: true }); }); }
  private meterUp() { this.clock = `${this.c1.saved}/6`; }
  go() { this.h.say('theo', 'Incoming!', { g: 'cheer', now: true }); this.clock = '0/6'; }
  private static AIM: [number, number][][] = [[[15.4, 7.4], [12.6, 6.2], [16.2, 9.2], [12.2, 8.8], [15.8, 5.6], [13.4, 7.6]], [[13.2, 6.2], [16.4, 7.6], [12.4, 9], [15.2, 5.4], [11.8, 7], [15, 8.6]], [[16, 6], [13, 8.6], [15.8, 8.8], [12.4, 5.8], [14.6, 8.2], [11.8, 6.6]]];
  run() {
    const h = this.h, gap = 1.15 + 2.55 * this.ease; const A = GreenThumb.AIM[(this.take - 1) % 3]; if (this.next < 6 && this.t > 0.5 + this.next * gap - (this.next === 5 ? gap * 0.3 : 0)) { const [x, z] = A[this.next++]; const lead = this.lead(0.85); h.cast.theo.gesture('cheer', lead + 0.3); this.c1.toss([19.75, 5.5, 8.2], x, z, lead, 1.35); if (this.next === 4) h.say('theo', 'This one is heavy!', { g: 'cheer' }); }
    this.c1.step(); this.meterUp(); if (this.next === 6 && this.c1.live.length === 6 && this.c1.live.every((q) => q.dead || q.caught) && (this.wait += 1 / 60) > 0.8) { const n = this.c1.saved; this.goals = { main: n >= 4, all: n === 6, dry: h.spilled < 0.25 }; this.performance = n / 6; this.end(n >= 4, n === 6 ? 'All six plants saved' : `${n} of six saved`); } else if (this.next < 6) this.wait = 0;
  }
  private wait = 0;
}
