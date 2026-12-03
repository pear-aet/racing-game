# Sunset Ridge Grand Prix

[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/pear-aet/racing-game/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/pear-aet/racing-game/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

A top-down 2D canvas racing game, built for make.fun's
[best racing game bounty](https://make.fun/bounty/best-racing-game-20261202-2000).
Three laps around Sunset Ridge against three rivals — Mara, Juno and Pip — with
a countdown start, a lap counter, a speed readout, a minimap and a results
screen. No library, no network, no build step: plain static files under
`game/`, played with keyboard and mouse in desktop Chrome.

## The track

Sunset Ridge is a closed loop with a shape you can remember: a long bottom
straight, a tight hairpin at the far right that rewards braking early, a fast
top straight, a set of S-curves, and a sweeping left-hander home. Kerbs mark
the tight corners, grandstands line the main straight, and the start/finish
is a checkered band across the road.

## How it drives

- **Arrows / WASD** — accelerate, brake and steer.
- **Space** — drift: the tail steps out, the car slides, and tyre marks stay
  on the road. It costs speed, so it is for the corners, not the straights.
- **R** — restart. **Enter** — start the race.
- Off the road the car is slower and draggier, so the grass is not a shortcut.
- The rivals each play differently — different top speeds, acceleration and
  lines — and a rubber band keeps the field close for the whole race.

## The model

Implied speed comes from the car, not from a script: the engine pushes along
the heading, the steering turns the heading, and grip pulls the velocity back
toward the heading. When the grip drops the car slides. The AI chases a point
ahead on the racing line and brakes for the corner it can see coming. Laps
count only after the car passes every gate in order, so cutting the infield
buys nothing.

## Run it

```
node serve.ts
```

Then open http://localhost:8080. To hand it in:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `game/index.html` — the page and the HUD overlay.
- `game/src/config.js` — every tunable number: track, cars, race, look.
- `game/src/track.js` — the circuit: a closed spline, its geometry, gates,
  kerbs, start line and minimap.
- `game/src/car.js` — the physics: engine, steering, drift, grass, bumps.
- `game/src/ai.js` — the rival drivers and the autopilot.
- `game/src/input.js` — keyboard and mouse.
- `game/src/race.js` — the race: countdown, laps, timing, order, results.
- `game/src/render.js` — the camera, the cars, the tyre marks, the dust.
- `game/src/shots.js` — screenshot staging (`?shot=start|race|finish`).
- `game/src/main.js` — the loop that wires it together.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` and
  writes `dossier.json`.
