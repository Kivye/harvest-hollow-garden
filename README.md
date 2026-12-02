# Harvest Hollow — 4-Season Garden

[![make.fun competition](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Kivye/harvest-hollow-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Kivye/harvest-hollow-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

An original gardening game built for the [make.fun Best Gardening Game](https://make.fun/bounty/best-gardening-game-20261201-2200) competition.

Tend a 4-season garden across a 28-day year: 12 crops (3 per season) on 12 beds. Plant, water and harvest through Sunny, Cloudy, Rain and Heatwave days — rain waters for free, heatwaves dry the soil, and crops wilt after 2 dry days. Aphids block growth and halve value; the shop sells seeds, fertilizer and scarecrows. In-season crops grow faster and pay +25%; a 5% golden crop pays double; chain harvests into a x5 combo.

## Play

Open `game/index.html` in a desktop browser (or run `npx serve game` / any static server). Click a bed to plant, water and harvest; use the mouse and keyboard. Press R to restart instantly.

## Files

- `main.ts` — entry program (Node 22): copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json`
- `game/` — the playable game as static files (no network requests, no build step)
- `screenshots/` — 4 real renders of the game's own code
- `vendor/makefun-game.ts` — make.fun kit library, unchanged
- `serve.ts` — local static server for play-testing
- `shots.json` — screenshot recipe

## License

MIT — see [LICENSE](LICENSE).
