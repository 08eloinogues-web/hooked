# Technical decisions

**Light is baked, then finished live.** Cycles bakes bounce and fill light to a 4K lightmap (large surfaces) and to vertices (props, steelwork). The sun and three film lamps are left out of the bake and lit in real time, so they cast moving shadows. Shadow maps are redrawn only for lamps with something moving in front of them. Reflections use one captured probe, corrected for the room's box.

**The set is code.** `tools/env/warehouse.py` builds all geometry and the matching colliders from one description, so what you see and what you hit cannot drift apart. If geometry or lights change, rerun every bake stage: `bake.py geo`, `lm_a`, `lm_b`, `vc`, `probe`, then `pack.py`.

**Commands in, state out.** The simulation runs at a fixed 60 Hz. `PlayerController.step(command)` is the only way to move a player, and `PlayerState` is plain data. The animator and camera read that state and nothing else, so a remote player can be animated from a network snapshot and a server can run the same step.

**Animation is authored in code.** No motion-capture library was available, so gaits are curves for hips, spine and feet, blended by speed, with legs solved by IK onto the real ground. It avoids foot sliding, but has less nuance than captured motion. The animator can be replaced without touching the controller.

**Cardboard is a rule, not a simulation.** Falling or charging through boxes pushes them aside and takes speed off the player each tick. Boxes do not crumple.

**React draws the interface only.** It reads one small store (`src/game/state.ts`). Every screen is built from `src/ui/tokens.css`; there is one accent colour.

**Quality.** `TIERS` in `src/core/settings.ts` lists everything a tier switches on. Resolution drops first when frames run long; Auto steps down a tier only if that is not enough.

## Career mode

**Layers.** `src/career/` holds rules and data with no 3D in it: the catalogue, the pure `settle()` function that turns an `Outcome` into a pay slip, and the save. `src/play/Shoot.ts` runs one job from offer to pay slip. `src/play/productions/` holds one class per contract. A production only sees `Stage`, the toolkit, so a new contract is one file and one catalogue entry.

**One set of interactions, used everywhere.** `Stage` provides placement slots, wheels and cranks, pumps, levers, taps, pouring, cables and the film camera. Each is driven by the same `Command` as movement, so the test bot plays through the same path as a person.

**Pay follows the take.** Nothing in a production awards money. It reports goals, performance, damage and time, and `settle()` does the rest.

**Upgrades are measured.** `test/career.mjs` compares each gameplay item with and without it in the running game. An item that makes no measurable difference fails.

**Replays are recorded states, not video.** `Rushes` samples players, props and set pieces during the take, then plays them back through the camera the player framed.

**The house front.** The view turns to face the performer until the wall is down, because from behind the player would only see the back of it.

**Walking.** Steps on slopes follow the ground just ahead of the feet, because the physics library otherwise stalls at the foot of the stairs. Shallow invisible skirts (`tools/env/skirts.py`) cover low kerbs.

## Hands, phone and co-op

**First person is a toolkit.** `src/play/hands/Hands.ts` knows five things: loose objects, points a tool works on, handles that move along a path, sockets that accept a kind of object, and stickers. A job declares them and the toolkit does the looking, grabbing, prompts, hands and sound. Held things are real physics bodies pulled towards the hand, so they bump, drag and drop.

**Results come from the work.** A strap has a tension, tape has a path, a screw has a depth, a board has a length. The test drive reads those numbers. Mishaps are consequences of them or of a seeded event, so the same job rarely goes the same way.

**Co-op shares facts, not frames.** `src/net/Coop.ts` rides on a link that can only show everybody's latest small state object (`Link.ts`). Facts such as "this nut is tight" are resent until acknowledged, and the newest hand wins. A loose object belongs to whoever touched it last; that game's physics is the truth and the others follow. If a pile settles differently somewhere, all of it is put right at once.

**During a take each game runs its own physics.** Afterwards the results are compared: a stunt pays everybody for the best performance, hands-on work for the result of whoever took the job. Taking a job, moving the crew, asking for another take or printing it does so for everyone.

**Company standing, bookings and the ledger** live in the same pure rules as the rest of the career. A booked job pays 15% more on time and costs a little reputation if forgotten.

**CO-OP took the place of the inactive CHALLENGES entry** in the main menu.

## Known limits

- Co-op was tested with two games on one computer, over the development server and between tabs. Three or four people, real internet delay and the artifact's own connection have not been tried.
- In chases, players do not see each other's cars. Two tabs of one browser share one save.
- Frame rate has not been measured on real graphics hardware. Development used a software renderer, which can check correctness but not speed.
- Sound was checked only for errors, not by ear.
- Career difficulty was tuned with a scripted player. It has not been balanced with real people.
- A gamepad is supported in code but has not been tried with a physical one.
