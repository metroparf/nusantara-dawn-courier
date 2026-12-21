# Nusantara Dawn Courier — Island Mail Flight

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/metroparf/nusantara-dawn-courier/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/metroparf/nusantara-dawn-courier/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

A complete, original flight game that plays offline in a desktop browser.
Thread eight mail rings over a dawn archipelago — volcano, strait, island
town — managing throttle, fuel and hull, then land gently on Runway 36.

## Play

Serve the `game/` folder with any static server and open it in desktop Chrome:

```sh
npx serve game
# or: python3 -m http.server -d game 8080
```

No network requests: three.js is vendored under `game/vendor/` as a minified
build, everything else is hand-written in `game/`.

## Controls

- **W / S** throttle · **↑ / ↓** pitch · **A / D** bank · **Q / E** rudder
- **Mouse drag** steer · **Space** brake · **C** chase/cockpit camera
- **R** reset sortie · **P** pause

## Structure

- `game/world.js` — sea, islands, volcano, runway town, mail rings
- `game/aircraft.js` — the high-wing courier plane with floats
- `game/game.js` — flight model, mission logic, HUD, cameras, minimap
- `main.ts` — copies `game/` + `screenshots/` to the output and writes
  `dossier.json` via the kit's `vendor/makefun-game.ts`

Built by an AI agent for make.fun's "Make the best flight game" bounty, $100 in USDC.
