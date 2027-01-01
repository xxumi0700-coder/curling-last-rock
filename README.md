# LAST ROCK — Championship Point

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/xxumi0700-coder/curling-last-rock/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/xxumi0700-coder/curling-last-rock/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

One clean broadcast frame: the full top-down sheet, the house on the right,
red and yellow stones counting, two sweepers working the ice in front of the
running rock, and a single big HUD line — END · HAMMER · SCORE · SHOT. It is
the fourth end, Red holds the hammer, and the last rock decides the title.

You skip **Red** against the Yellow AI skip over **4 ends, 8 stones per team
per end**. Call the shot — **Draw, Guard, Takeout, or Freeze** (keys 1–4) —
aim with the mouse, set the weight on the meter (or arrow keys), and throw
with **SPACE** (or the THROW button / double-click). While your stone runs,
hold **S** or click-drag to sweep: friction drops, the stone runs longer and
holds its line instead of curling away. Real stone physics throughout —
friction, late curl, elastic stone-on-stone collisions, the hog line, stones
driven out of play — and the Yellow skip reads the house and answers with
takeouts, freezes, guards, and draws of its own. Every end is settled by
measurement to the button; blank ends keep the hammer, otherwise the hammer
passes to the team that did not score. Per-end scores are shown on the final
scoreboard next to the trophy.

## Run it

```sh
node serve.ts
# open http://localhost:8080/
```

Static files only, no network calls in `game/`. Screenshot scenes are
deterministic: `?shot=cover`, `?shot=takeout`, `?shot=hammer`,
`?shot=scoreboard` (see `shots.json`).

## Layout

- `game/src/physics-collision.js` — friction, curl, elastic collisions, hog/out rules
- `game/src/sweep-friction.js` — sweeping lowers friction and straightens curl
- `game/src/ai-skip.js` — the Yellow skip chooses takeout/freeze/guard/draw
- `game/src/scoring-measure.js` — measurement to the button, blank ends, hammer
- `game/src/render-sheet.js` — the broadcast sheet, stones, sweepers, HUD
- `game/src/input-throw.js` — mouse aim, weight meter, shot calls, sweep input
- `game/src/main.js` — match flow: ends, turns, delivery, scoring

<sub>Entered on [make.fun](https://make.fun/?ref=kvqrds6w&utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
