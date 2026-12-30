# Technical decisions

**Light is baked, then finished live.** Cycles bakes bounce and fill light to a 4K lightmap (large surfaces) and to vertices (props, steelwork). The sun and three film lamps are left out of the bake and lit in real time, so they cast moving shadows. Shadow maps are redrawn only for lamps with something moving in front of them. Reflections use one captured probe, corrected for the room's box.

**The set is code.** `tools/env/warehouse.py` builds all geometry and the matching colliders from one description, so what you see and what you hit cannot drift apart. If geometry or lights change, rerun every bake stage: `bake.py geo`, `lm_a`, `lm_b`, `vc`, `probe`, then `pack.py`.

**Commands in, state out.** The simulation runs at a fixed 60 Hz. `PlayerController.step(command)` is the only way to move a player, and `PlayerState` is plain data. The animator and camera read that state and nothing else, so a remote player can be animated from a network snapshot and a server can run the same step. Networking itself is not written.

**Animation is authored in code.** No motion-capture library was available, so gaits are curves for hips, spine and feet, blended by speed, with legs solved by IK onto the real ground. It avoids foot sliding, but has less nuance than captured motion. The animator can be replaced without touching the controller.

**Cardboard is a rule, not a simulation.** Falling or charging through boxes pushes them aside and takes speed off the player each tick. Boxes do not crumple.

**React draws the interface only.** It reads one small store (`src/game/state.ts`). Every screen is built from `src/ui/tokens.css`; there is one accent colour.

**Quality.** `TIERS` in `src/core/settings.ts` lists everything a tier switches on. Resolution drops first when frames run long; Auto steps down a tier only if that is not enough.

## Known limits

- Frame rate has not been measured on real graphics hardware. Development used a software renderer, which can check correctness but not speed.
- Sound was checked only for errors, not by ear.
- A gamepad is supported in code but has not been tried with a physical one.
