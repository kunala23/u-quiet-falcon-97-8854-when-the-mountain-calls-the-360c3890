# When the Mountain Calls: The ASCII Roguelike

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/kunala23/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/kunala23/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original desktop browser roguelike drawn in ASCII. One adventurer (`@`)
crosses a seeded mountain pass of nine connected regions, one keyboard turn
at a time. Each seed sets a single quest — recover a relic, break a curse, or
drive out a beast — with a true clue hidden in the pass, gear that gates the
danger ahead, and a pass that changes behind you on the way back. Death ends
the run, and the run reports its outcome.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server — no network, no build step).

- **Move:** arrow keys, WASD, or HJKL — one turn per step.
- **Wait a turn:** `.` or Space.
- **Pick up gear:** `G` when standing on it.
- **Read a clue:** `R` when standing on a carved stone.
- **Encounter:** when a creature blocks your path, choose — `A` attack,
  `T` throw a torch to lure it, `S` sneak past, `F` flee back a step.
  Every choice changes how the fight ends.
- **New seed:** `N`. **Restart:** `Enter` on the end screen.

## The pass

- **Nine regions**, from the trailhead (1) to the summit shrine (9).
- **One quest per seed**, named on screen with its true clue.
- **Gear gates danger:** crampons for the ice field, a lantern for the dark
  tunnel, a rope for the cliff face — no gear, no way through.
- **The return journey changes the pass:** after the quest is settled,
  rockfall blocks the old trail, a new shortcut opens, and a snowstorm
  closes in. You must walk back to the trailhead to finish the run.

## Screenshots

`1-start.jpg` the trailhead and the quest, `2-encounter.jpg` an ordinary
encounter with a real choice, `3-return.jpg` the changed pass on the way
back, `4-end.jpg` the run's outcome. Each is a real render of this game's
own code (see `shots.json` for the exact URLs).

## Credits

All art is original ASCII drawn by this game's own code — no third-party
asset packs are used. The `vendor/makefun-game.ts` library is make.fun's
own dossier writer, used unchanged.

## Entry

Built for the make.fun bounty
[When the Mountain Calls: The ASCII Roguelike](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890).
`main.ts` (Node 22, standard library only) hands the game in: it copies
`game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library.
