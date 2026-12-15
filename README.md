# Twinlight — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/dita-nih/spot-difference-game/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/dita-nih/spot-difference-game/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

A complete, original spot-the-difference game that runs offline in a desktop
browser. Two near-identical hand-painted scenes sit side by side; find every
difference before the clock runs out.

## The game

- **10 procedural scenes** drawn entirely in code (no image files): Harbor
  Dawn, Market Morning, Forest Camp, Kitchen Nook, Garden Party, Beach Day,
  Library Corner, Winter Village, Space Dock and Festival Night.
- **5–10 differences per scene**, growing subtler as you climb: missing
  objects, colour swaps, moved details, lit windows, extra stars…
- **Streak scoring** — consecutive finds raise your multiplier; wrong clicks
  cost 5 seconds and 30 points.
- **3 hints per scene** that pulse the quadrant hiding a difference.
- **Magnifier (Z)** — a zoom lens that tracks your cursor on both panels.
- **Full keyboard play** — arrows move the reticle, Enter marks, H hints,
  P pauses, M mutes.
- **Grades and stars** — finish fast and clean for an S grade; a level map
  tracks your stars across all ten scenes.
- **Procedural audio** — WebAudio chimes that climb with your streak.
- **Deterministic** — `?seed=<n>` replays the same hunt every time.

## How to play

Click a difference on either picture; a ring marks it on both. Find them all
before the timer bar empties. Use hints sparingly — each costs 75 points.

## Run locally

```sh
node serve.ts          # serves game/ on http://localhost:8080
node tools/test.mjs    # logic tests
node main.ts           # build the make.fun dossier into /output
```

Screenshot stages: `?shot=cover|hunt|hint|win&seed=1`.
