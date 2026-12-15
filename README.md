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
- **81 differences across the campaign** (6–11 per scene), growing subtler
  as you climb: every difference transforms the same object in both panels —
  a plain buoy turns target-striped, a cream balloon turns party red, a lit
  window gains shutters and flowers, a cat curls up asleep…
- **Challenge targets** — every scene carries a 🎯 goal (finish with time
  to spare at high accuracy) worth +200; goals tighten from 80% accuracy
  in Harbor Dawn to 95% in the Festival Night finale, tracked live in the
  HUD and itemised on the win screen.
- **Poster cover screen** — the title screen shows the live twin-panel
  hunt with one glowing difference ringed, feature chips, and your star
  progress across all ten scenes.
- **Combo streak scoring** — each find pays 100 + 25×streak, so chained
  finds climb through COMBO ×1.25, ×1.5, ×1.75…; wrong clicks cost
  5 seconds and 30 points and break the chain.
- **Score breakdown** — finishing a scene adds a time bonus (2 pts per
  second left), a +150 no-miss bonus and the +200 challenge bonus,
  itemised on the win screen next to your accuracy and projected stars.
- **3 hints per scene** that frame the quadrant hiding a difference with a
  dashed gold border and corner brackets.
- **2.6× twin magnifier (Z)** — a true zoom lens (badged 2.6×) that tracks
  your cursor on both panels at once, rendered from 2× pre-rendered panels.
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
