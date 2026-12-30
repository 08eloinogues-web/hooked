# STUNT CREW

**Make the scene. Survive the take.** A third-person stunt game set in a working film warehouse. This is the first playable prototype: the studio, one performer, and physical things to throw them at.

```
npm install
npm run dev        # http://localhost:5173
npm run build      # type-checks, then writes dist/
npm test           # end-to-end checks on dist/, in WebGPU and WebGL 2 (needs Playwright + Chromium)
```

Add `?webgl` to force the fallback renderer, `?quality=low|medium|high|ultra` to pick the starting tier for Auto.

## Controls

| | Keyboard and mouse | Gamepad |
|---|---|---|
| Move, look | WASD, mouse (drag if the pointer cannot be locked) | Sticks |
| Sprint, walk | Shift, Ctrl or C | LT or left stick click, light stick |
| Jump | Space | A |
| Pick up, put down | E | X |
| Throw, shove, break | Click or F | RT |
| Swap shoulder, zoom | Q, wheel | Right stick click |
| Pause | Esc or P | Start |

## What is in this build

- The warehouse: main stage, camera area, vehicle area, stunt zone, props storage and an upstairs control room.
- One performer who walks, runs, sprints, jumps, carries, throws, shoves, and drops to a hand after a hard fall.
- About 120 loose objects. Cardboard rigs break a fall; crates break into planks.
- Cover, main menu, settings, pause, loading and a contextual HUD.

**Not built yet:** drivable vehicles, missions, scoring, career, challenges, character select, replays, multiplayer. Career and Challenges are listed in the menu and marked as unavailable.

See [docs/DECISIONS.md](docs/DECISIONS.md) for how it works and why, and [docs/CREDITS.md](docs/CREDITS.md) for asset licences.
