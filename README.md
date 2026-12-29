# button-and-brush-curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/Mec8/button-and-brush-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/Mec8/button-and-brush-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**Button & Brush** — a complete top-down curling game in the browser. Aim with the
mouse, set weight and turn, deliver, then hold to sweep: brushing straightens the
line and stretches the slide, just like warming the ice. Real end scoring, the
hammer, blank ends, the free guard zone, hog-line removals, a rival skip that
simulates draws, guards, raises and takeouts before choosing its shot, synthesized
rink sound, ice spray, and 4/6/8/10-end matches against three AI levels or a
second player on the same keyboard.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or serve `game/` with any static file server and open `game/index.html`.
No build step, no network requests, no dependencies.

## How to play

- Move the mouse to aim; the dotted line previews the curl.
- `↑`/`↓` or the slider sets weight (guard → draw → takeout → peel).
- `←`/`→` sets the turn; the stone curls late as it slows.
- `Space` delivers. Then **hold** `Space` or the mouse to sweep.
- Closest stone to the button scores; the non-scoring team gets the hammer.

## Structure

- `game/src/physics.js` — friction, late curl, sweeping, collisions
- `game/src/rules.js` — scoring, hammer, free guard zone
- `game/src/ai.js` — the rival skip's shot search
- `game/src/render.js` — the sheet, house, stones and brush
- `game/src/audio.js` — synthesized granite, brush and crowd sound
- `game/src/main.js` — match flow and input
- `main.ts` — hands the game in with the make.fun dossier library

---

<sub>Entered on [make.fun](https://make.fun/?ref=mykjphtx&utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
