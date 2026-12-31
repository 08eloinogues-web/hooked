# STUNT CREW

**Make the scene. Survive the take.** A stunt game, alone or with friends. Take contracts, do the work with your own hands in first person, perform the stunt in third, get paid for what actually happened, and buy kit that changes how you play.

```
npm install
npm run dev        # http://localhost:5173
npm run build      # type-checks, then writes dist/
npm test           # studio and interface checks on dist/, in WebGPU and WebGL 2 (needs Playwright + Chromium)
npm run test:play  # a bot plays all fifteen jobs from offer to pay slip (SEED=, DIFF=0..2, GPU=1)
npm run test:career # pay rules, saves, retakes, and the measured effect of every upgrade
npm run test:coop  # two games on one set: hand-overs, a shared job, a shared stunt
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
| Step in to work with your hands, step back | V | Y |
| Take, place, use a tool | Click, or hold | RT |
| Turn a quarter, tip over | R, T | D-pad right / left |
| Crouch while working | C | Left stick click |
| Wave, clap, shrug, facepalm (co-op) | 1, 2, 3, 4 | |
| Accept, print / decline, go again | Y / N | D-pad up / down |

## What is in this build

**Career.** Five levels, reached by reputation, and companies that remember you: work for one often enough and it pays more and offers jobs nobody else gets. Seven stunts, each with its own preparation:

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

**Hands-on work.** Eight jobs done in first person, then put to the test. Faults, orders, lengths and marks change every time.

| | You | Then |
|---|---|---|
| Fragile, The Big Order, Handle With Dread | Find the items, pack them so they fit, fold, tape and label the box, load it and ratchet it down | Dov drives |
| It Ran Yesterday, The Other Car | Find the faults, change the wheel, torque the nuts, wire a smoke pot | Dov slides it |
| Send Derek, Night Flight | Measure, saw and screw a ramp, patch the power, place the mats, wind the bungee | Derek flies |
| Light the Street | Patch the lamps without blowing the fuse, aim them, move what blocks them, frame the shot | You fall off a building, lit |

**The phone** (Tab between jobs). Productions, Wallet, Equipment, Garage, Locations, Crew, Schedule and Messages. Equipment is shown on a turntable you can spin.

**Kit.** Eighteen upgrades that change play and three jerseys marked "Look only". Three difficulty levels. Progress is saved in the browser.

**Places.** The warehouse, Pier 9 and Alder Street at night. The crew can set up in any of them. **Free Studio** is the original sandbox.

**Co-op.** Two to four people. Choose CO-OP, enter the same word. You see each other work, hand things over, split a job however you like, and are all paid for the same result plus 10%. It connects through the shared page when the game runs as a Claude artifact, over the home network when everyone opens the same `npm run dev -- --host` address, and otherwise between tabs of one browser.

**Not built:** voice or text chat, and a public server for strangers.

See [docs/DECISIONS.md](docs/DECISIONS.md) for how it works and why, and [docs/CREDITS.md](docs/CREDITS.md) for asset licences.
