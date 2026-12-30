import RAPIER from '@dimforge/rapier3d-compat';

export const STEP = 1 / 60;
/** Collision groups: (membership << 16) | filter. */
export const G = { WORLD: 1, PROP: 2, PLAYER: 4, SOFT: 8, DEBRIS: 16 } as const;
export const groups = (member: number, filter: number) => ((member << 16) | filter) >>> 0;

export interface WorldCollider { p: [number, number, number]; h: [number, number, number]; q: [number, number, number, number]; tag?: string }
/** The ground a place stands on. Swapped when the crew travels. */

export class Physics {
  world!: RAPIER.World;
  events!: RAPIER.EventQueue;
  static async create(cols: WorldCollider[]) {
    await RAPIER.init();
    const p = new Physics();
    p.world = new RAPIER.World({ x: 0, y: -13.5, z: 0 });   // a touch above real gravity: jumps feel weighty, not floaty
    p.world.timestep = STEP;
    p.world.numSolverIterations = 6;
    p.events = new RAPIER.EventQueue(true);
    p.setStatic(cols);
    return p;
  }
  private ground: RAPIER.RigidBody | null = null;
  setStatic(cols: WorldCollider[]) {
    if (this.ground) this.world.removeRigidBody(this.ground);
    const body = this.ground = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    for (const c of cols) {
      this.world.createCollider(RAPIER.ColliderDesc.cuboid(...c.h).setTranslation(...c.p).setRotation({ x: c.q[0], y: c.q[1], z: c.q[2], w: c.q[3] })
        .setFriction(0.8).setCollisionGroups(groups(G.WORLD, 0xffff)), body);
    }
  }
  /** A solid box that belongs to a production and leaves with it. */
  addSolid(p: [number, number, number], h: [number, number, number], yaw = 0) {
    const b = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(...p).setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }));
    this.world.createCollider(RAPIER.ColliderDesc.cuboid(...h).setFriction(0.8).setCollisionGroups(groups(G.WORLD, 0xffff)), b); return b;
  }
}
export { RAPIER };
