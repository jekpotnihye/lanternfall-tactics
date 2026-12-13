# 🏮 Lanternfall — Wardens of the Sunken Bell

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/jekpotnihye/lanternfall-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/jekpotnihye/lanternfall-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

[![make.fun](https://img.shields.io/badge/make.fun-turn--based%20tactics-ffd166)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![play](https://img.shields.io/badge/play-static%20HTML5-37e0c8)](game/index.html)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

Entry for the make.fun bounty **[Make the best turn-based tactics game](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)**.

Five lantern wardens hold a drowned causeway against the things the mist
brings in. A complete, original turn-based tactics game in static HTML5 —
no network, no build step, keyboard + mouse, desktop browser.

![Cover](screenshots/1-cover.jpg)

## The game

- **Grid tactics, shown plainly** — 12×9 maps, blue move tiles with path
  preview, red attack-range tiles, gold ability targeting with splash preview.
- **Turn order you can read** — units act one at a time by SPEED; the panel
  shows the next ten activations with portraits, heroes teal, foes rose.
- **Five hero classes** — Warden (Shield Slam stun), Lancer (Piercing Line),
  Archer (Lantern Volley), Embermage (Sunburst + burn), Mender (heal + shield),
  each with its own silhouette, weapon, stats and cooldown ability.
- **Five enemy kinds + a boss** — Husk, Spitter, Brute, Wraith and
  THE BELLKEEPER, whose Drowned Toll blasts radius 2. Enemy AI scores every
  reachable tile × target, hunts your back line, and **telegraphs its intent**
  with a rose arrow before it moves.
- **Terrain changes the plan** — Lanternwood cover (−20% to be hit, +2 DEF),
  High Stones (+1 ranged reach), Lantern Shrines (heal 4/turn), sunken
  channels and ruins that block, rope bridges that funnel the fight.
- **Damage forecast before you commit** — damage, hit %, crit, flanking
  bonus and the counterattack you will eat, with miss reasons in the log.
- **Four missions that end** — Causeway, Ferry Court, Drowning Shrines and
  the Sunken Bell boss, with reinforcements, victory/defeat screens, stats,
  replay and next-mission flow.
- **Feel** — animated movement, lunges, projectiles, particles, floating
  damage, screen shake, banners, and an original WebAudio synth score.

## Controls

| Input | Action |
| --- | --- |
| Mouse | Click blue tile to move · click red foe to attack · hover = forecast |
| WASD / arrows | Move cursor |
| Enter / Space | Confirm tile |
| Q | Class ability |
| E | Wait / end turn |
| Tab | Inspect next unit |
| Esc | Cancel targeting / undo move |
| R | Restart mission |
| F | Fullscreen |
| M | Mute |
| H | Help |

## Run it

```bash
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` through any static file server. Node 22+ for
`main.ts`, which copies `game/` + `screenshots/` to the output directory
and writes `dossier.json` via the kit's `buildDossier`:

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Source layout

One file, one job, under `game/src/`:

- `config.js` — terrain, unit classes, the four missions
- `state.js` — battle state, initiative queue, rounds, win/lose
- `pathfinding.js` — Dijkstra movement, path rebuild, range/threat overlays
- `combat.js` — forecast, strikes, counters, abilities, status effects
- `enemy-ai.js` — intent planning and execution, shared move animation
- `audio.js` — original WebAudio synth SFX + pluck loop
- `render-board.js` — terrain, overlays, unit sprites, effects
- `render-ui.js` — turn-order panel, unit card, forecast, title, endings
- `input.js` — mouse + keyboard
- `shots.js` — screenshot staging presets (`?shot=cover|ability|enemy|victory`)
- `main.js` — loop, update, `window.render_game_to_text`, `window.advanceTime`

MIT licensed. All names, art, sounds and maps are original.
