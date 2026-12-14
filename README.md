[![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![make.fun rank](https://make.fun/badge/best-fishing-game-20261213-1200/InfoScout-X/lantern-lake-fishing/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![make.fun reward](https://make.fun/badge/best-fishing-game-20261213-1200/InfoScout-X/lantern-lake-fishing/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200)

# Lantern Lake

A fishing game for the [make.fun best fishing game bounty](https://make.fun/bounty/best-fishing-game-20261213-1200)
([competition page](https://make.fun/c/best-fishing-game-20261213-1200)).
Fish one lake from long afternoon to lantern-light: choose a spot, charge a
cast, read the nibbles, strike on the real bite, then reel the calm and ease
off during a surge or the line snaps. Landed fish fill the creel and the
catch log; sell the day at the Lantern Shop and buy a better rod, line, lure
and lantern. A day worth 320 coins before 23:00 wins the lake — and after
dusk, the Moon Koi comes out under the lanterns.

![Lantern Lake cover](screenshots/1-cover.jpg)

## How to play

- **1–4** or click a tab: Reed Shallows, Lily Cove, Deep Channel, Lantern Dock.
  Spot, cast distance and the hour decide which of the eight species bite.
- **Mouse or A/D** aims. **Hold Space or the mouse button** to charge the
  cast, release to throw. Far water holds heavier fish; cover snags.
- A **nibble** dips the bobber halfway — don't strike. A **real bite** pulls
  it under with a gold ring: strike then.
- Hooked: **hold to reel while the fish is calm, let go when it surges**.
  The tension meter and the bending rod tell you how close the line is to
  snapping.
- **L** catch log, **B** shop (sell the creel, buy gear), **H** help,
  **P** pause, **M** mute. All sound is synthesised; there are no assets.

## Run it

Static files, no build step, no network:

```sh
node serve.ts          # then open http://localhost:8080
```

Or open `game/index.html` through any static file server. `?seed=N` fixes
the lake; `?shot=cover|bite|caught|shop` stages the screenshot scenes.

## Layout

- `game/` — the game: `index.html` plus ES modules in `game/src/`
  (`config`, `world` rules, `scene`, `fish`, `panels`, `input`, `audio`,
  `shots`, `main`), each with one job.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`.
- `screenshots/` — four real renders of the game (cover first).
- `serve.ts` — a tiny local static server for `game/`.

MIT licensed; see `LICENSE`.
