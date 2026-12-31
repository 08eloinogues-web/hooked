import * as THREE from 'three/webgpu';
import { Contract, contract, Difficulty, DIFFICULTY, ProductionId } from '../org/catalog';
import type { Outcome } from '../org/org';
import type { Command } from '../player/PlayerController';
import type { Prompt } from '../game/state';
import type { Who } from './Cast';
import { clamp, Stage } from './Stage';

export interface Spot { x: number; z: number; yaw: number }
/** Un trabajo por encargo. Quien hereda monta el sitio y decide cómo ha salido. */
export abstract class Production {
  c: Contract; ease: number; t = 0; ok = false; over = false; why = ''; goals: Record<string, boolean> = {}; performance = 1; damage = 0; accidents = 0; clock = ''; hud: Prompt[] = []; meter: { label: string; v: number; lo?: number; hi?: number } | null = null;
  abstract start: Spot; abstract crew: Record<Who, Spot>; /** por dónde se entra */ entry: Spot | null = null; closing: [Who, string] | null = null; seed = 1; intro: [Who, string][] = [];
  constructor(public h: Stage, id: ProductionId, public difficulty: Difficulty) { this.c = contract(id); this.ease = DIFFICULTY[difficulty].ease; }
  abstract build(): void;
  /** Lo último que se toca pone el trabajo a prueba. */
  go() {}
  abstract run(dt: number, c: Command): void;
  after(_dt: number) {}
  render(_k: number, _dt: number) {}
  /** desde dónde se mira la prueba */ direct: ((cam: THREE.PerspectiveCamera, dt: number) => void) | null = null;
  dispose() {}
  begin() { this.t = 0; this.ok = this.over = false; this.why = ''; this.performance = 1; this.damage = this.accidents = 0; this.clock = ''; this.hud = []; this.meter = null; }
  /** Se acabó. Manda la primera vez que se llama. */
  end(ok: boolean, why: string) { if (this.over) return; this.over = true; this.ok = ok; this.why = why; }
  accident(cost = 0, n = 1) { this.accidents += n; this.damage += cost; }
  outcome(): Outcome { return { ok: this.ok, goals: this.goals, performance: clamp(this.performance), time: this.t, damage: this.damage, accidents: this.accidents }; }
}
