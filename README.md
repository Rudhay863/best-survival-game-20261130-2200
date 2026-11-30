# Ember Hollow

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Rudhay863/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Rudhay863/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

An original 2D survival game built for make.fun's ["Make the best survival game"](https://make.fun/bounty/best-survival-game-20261130-2200) bounty ($100 in USDC).

You are a lone wanderer in Ember Hollow, a pine valley with two ponds, berry bushes and boulders. Gather by day, raise a campfire before dusk, and keep its light between you and the grey fangs that hunt at night.

## How it plays

- **Day and night cycle** — a full day runs about two minutes. Daylight is safe; at dusk the wolves come out, and at dawn they melt away.
- **Health and hunger** — hunger always drains. Eat berries or cook berry stew; stand in the firelight to heal. Starving hurts.
- **Inventory** — wood, stone, berries and fibre, gathered from pines, boulders, berry bushes and tuft grass.
- **Gather and build** — chop wood and crack stone to raise a campfire (wolves will not cross its light), palisades (wolves cannot cross them) and torch posts. A slain wolf's hide strips become fibre.
- **Threats** — grey fangs hunt in packs at night. Your axe answers them, but every swing costs a moment you could have spent gathering.
- **Weather** — rain rolls in and makes fires burn faster; fireflies drift through the dark.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | Move |
| Mouse click | Swing the axe, or gather what is near |
| Hold E | Work a tree, rock or bush; feed the campfire wood |
| Q | Eat a berry (+12 hunger) |
| 1 / 2 / 3 / 4 | Campfire / Palisade / Torch post / Berry stew |
| Space | Swing the axe |
| P | Pause |

## Run it

Serve `game/` with any static server and open `index.html` in desktop Chrome:

```sh
npx serve game
# or
python3 -m http.server --directory game 8080
```

No build step, no network requests, no external assets — every sound is synthesized in the browser.

## Layout

- `game/index.html` — page shell and HUD
- `game/js/state.js` — game state, tuning and helpers
- `game/js/world.js` — world generation and terrain
- `game/js/player.js` — movement, gathering, eating, axe swings
- `game/js/creatures.js` — wolf behaviour and night spawning
- `game/js/crafting.js` — campfires, palisades, torches and stew
- `game/js/render.js` — canvas rendering, firelight and weather
- `game/js/hud.js` — health, hunger, day dial, inventory and toasts
- `game/js/audio.js` — synthesized sounds (WebAudio, no files)
- `game/js/main.js` — loop, input and the day rollover
- `main.ts` — copies `game/` and `screenshots/` to the output and writes `dossier.json`
- `screenshots/` — real renders of the game

## Referral

Built with make.fun — try it yourself: https://make.fun/r/xk7vph3j

## License

MIT — see [LICENSE](LICENSE).
