# STUNT CREW

**Make the scene. Survive the take.** A third-person stunt game. Take contracts, get the set ready with your own hands, perform the stunt, get paid for what actually happened, and buy kit that changes how you play.

```
npm install
npm run dev        # http://localhost:5173
npm run build      # type-checks, then writes dist/
npm test           # studio and interface checks on dist/, in WebGPU and WebGL 2 (needs Playwright + Chromium)
npm run test:play  # a bot plays all seven productions from offer to pay slip
npm run test:career # pay rules, saves, retakes, and the measured effect of every upgrade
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
| Phone (career) | Tab | Back |
| Turn a wheel or crank | Circle the mouse, or A / D | Left stick |
| Pump, pull a lever | W / S | Left stick |
| Pour | Hold click | Hold RT |
| Rotate what you carry | R | B |
| Drive | WASD, Space for the handbrake | Left stick, A |
| Accept, print / decline, go again | Y / N | D-pad up / down |

## What is in this build

**Career.** Five levels, reached by reputation. Seven productions, each with its own preparation and its own stunt:

| | Level | Prepare | Perform |
|---|---|---|---|
| Green Thumb | Beginner | Fill a can at the tap, water the plants | Catch the ones Theo knocks over |
| Last Second | Beginner | Rebuild the box rig, wire up the clock | Climb, wait, jump on zero |
| The Collapsing Set | Professional | Winch up a house front, weigh it down, tape your mark | Stand where the window lands, then run |
| The Big Escape | Professional | Pump, bolt and fuel the car | Lose the chase, jump the slip, stop in the box |
| The Wrong Hero | Professional | Dress the stage, aim the lamp | Obey the director, not her assistant |
| High Speed | Specialist | Pump the tyre, balance the crane | Hold formation with the camera car |
| The Perfect Take | Elite Crew | Everything | Six beats, no cuts |

Every job also has you frame the film camera. That framing counts towards pay, and the finished take is played back through it. Failed takes can be redone, at a cost.

**Kit.** Fourteen upgrades that change play and three jerseys marked "Look only". Three difficulty levels. Progress is saved in the browser.

**Places.** The warehouse and Pier 9. **Free Studio** is the original sandbox, unchanged.

**Not built yet:** co-op or any multiplayer, the Challenges mode, and locations beyond these two. The game is single player with a computer-controlled crew.

See [docs/DECISIONS.md](docs/DECISIONS.md) for how it works and why, and [docs/CREDITS.md](docs/CREDITS.md) for asset licences.
