# Twin Scenes — 120 Spot-the-Difference Hunts

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/sleepingcalmsounds/twin-scenes-spot-the-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/sleepingcalmsounds/twin-scenes-spot-the-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

A spot-the-difference game with **120 procedurally generated levels** across
**6 worlds** (Cozy Room, Garden, Seaside, Space Station, City Street,
Kitchen), **7 kinds of differences**, and **1,008 differences** to find in
total. Every scene is drawn with canvas vector art — no image assets, no
build step, no network calls. Just open `game/index.html` in a browser
(or serve the `game/` folder with any static file server).

![Cover screenshot](screenshots/1-cover.jpg)

## How to play

- The left panel is the **original** scene; the right panel is the
  **changed** twin. Click every difference on either panel before the
  countdown reaches zero.
- Found differences get a green ring and check mark on both panels.
  The HUD tracks **FOUND**, **REMAINING**, your **combo**, the timer,
  and your score.
- Finds within 6 seconds of each other build a combo multiplier (up to
  ×8). A wrong click costs **5 seconds**, shakes the screen, and resets
  the combo.
- You get **3 hints** per level; a hint pulses a ring around one
  remaining difference.
- Clearing a level earns **1–3 stars** (fast + flawless = 3) and unlocks
  the next level on the 120-level map. Progress is saved locally.

### Controls

| Input | Action |
| --- | --- |
| Click / tap | Pick a difference on either panel |
| `H` | Use a hint |
| `P` / `Esc` | Pause / resume |
| `Tab` | Switch keyboard aim between panels |
| Arrow keys + `Space` | Move the aim ring and pick |
| `Enter` | Confirm (play, resume, next level) |

## The 7 difference types

1. **Color change** — an object changes color (subtler in later levels).
2. **Missing object** — something vanished from the changed scene.
3. **Extra object** — a new object snuck in.
4. **Shape change** — an object turned into a different thing.
5. **Moved object** — something shifted from its original spot.
6. **Count change** — petals, star points, windows, candles: the number changed.
7. **Pattern change** — stripes, dots, or checks appeared, vanished, or swapped.

## How it works

- Each level is generated from a fixed seed, so level N is identical for
  every player. Scenes place 44–59 themed objects (41 kinds: furniture,
  plants, rockets, fish, buildings, cakes…) over a hand-drawn vector
  backdrop per world.
- Differences ramp from 5 to 12 per level inside each world, objects get
  denser, and color/moved changes get subtler as you advance.
- Sound effects are synthesized with WebAudio — there are no audio files.

### Project layout

```
game/
  index.html        page shell and HUD
  style.css         layout, counters, overlay screens
  src/
    rng.js          seeded RNG (deterministic levels)
    themes.js       6 worlds, backdrops, 41 object painters
    scene.js        level table + procedural scene placement
    differences.js  the 7 difference generators
    render.js       panel pre-render + markers/hints/popups
    state.js        run state, scoring, stars, saved progress
    input.js        pointer + keyboard input
    audio.js        WebAudio sound effects
    screens.js      title, level map, pause, result screens
    main.js         game loop and orchestration
screenshots/        1-cover, 2-map, 3-hard, 4-result (1280×800)
main.ts             packaging entry point (copies game + screenshots, writes dossier)
```

Deterministic screenshot states are available at `?shot=cover`,
`?shot=map`, `?shot=hard`, and `?shot=result`.

## License

MIT — see [LICENSE](LICENSE).
