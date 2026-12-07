[![Competition](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![Rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/ziberwew/best-point-and-click-game-20261206-2000/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![Reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/ziberwew/best-point-and-click-game-20261206-2000/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)

# TIDEBOUND — 9-Step Story Puzzle Chain: 3-Clue Tide Dial, Remembering NPC, 3 Painted Scenes, 6-Item Inventory

A point-and-click adventure for the make.fun bounty **best-point-and-click-game-20261206-2000**.
Mara, apprentice to the tide-keeper of Saltwhistle, must relight the Moon Lantern and set the
Tide Dial to bring the sea home before the dawn festival. Static files only — open
`game/index.html` in a desktop browser, no network, no build step.

## How to play

- **Click** to walk Mara; click a glowing hotspot to use it (she walks there first).
- **Talk** to Old Bram — he remembers every question you asked and every item you showed him,
  and his greeting changes as the story moves.
- **Inventory** (bottom strip): click an item to hold it, then click where it belongs.
  Key → hut door · Oil → lantern · Wick → lantern · Flint → lantern (only with oil + wick).
- **Tide Dial** (lantern room, after the lamp burns): infer the setting from three clues
  found in three places — the crescent moon in the dusk sky, three pale shells in the tide
  pool, and the tide-mark post: Bram only says the water "stood at the mark where the gulls
  rest" — the post shows a white feather on the MIDDLE notch. The chart explains only the
  relationship (moon above · shells below · tide itself), never the answer.
- **Echo Conch** (press `C`): replays words already spoken. **Tide Sense** (press `H`, 3 uses):
  hotspots glow bright with name pills and the hint speaks the explicit next step (the
  objective line only ever states the story's problem; nothing glows toward the next step
  for free). `Esc` closes panels, `R` restarts after the ending.
- **Fair score clock**: the score timer stops while a dialogue or panel is open — reading
  never costs rank. The end screen lists the full breakdown (Base − Time − Hints + Dialogues).

## The story chain (9 steps)

1. Talk to Bram — the tide stopped because the Moon Lantern went dark.
2. Search the tide pool — rusty key + three pale shells.
3. Take the Echo Conch from the singing rock.
4. Find flint & steel under the old rowboat's bench.
5. Unlock the Keeper's Hut with the key.
6. Take lamp oil + spare wick; read the tide chart (crescent · three · middle).
7. Climb the lighthouse; pour oil, fit the wick, strike the flint.
   (Read the tide-mark post on the way: the gulls mark one third of the dial.)
8. Turn the Tide Dial to crescent / 3 / middle.
9. The tide comes home — final score + rank (S/A/B/C) from time, hints used, dialogues found.

## What makes it different

- **NPC memory with consequences**: Bram's dialogue tree (16+ lines) branches on what you carry
  and what you already asked — he recognises the key the moment you show it, and Mara can swear
  a promise ("before dawn" / "what I can") that Bram and the ending both answer.
- **Echo Conch**: a living clue log — any past dialogue line can be replayed in-game.
- **Living painted scene**: the tide visibly rises in stages, the lantern beam sweeps once lit,
  gulls and glitter animate; the shore at the end is not the shore at the start.
- **Tide Sense**: a limited, honest hint system (3 charges) instead of a walkthrough.
- **Deterministic screenshots**: `?shot=play|dialogue|puzzle|end&seed=7` stages real game
  states through the same render path a player reaches (see `game/src/shots.js`).

## Structure (one clear job per file)

| File | Job |
|---|---|
| `game/index.html` | Page + canvas + screen-reader status line |
| `game/src/config.js` | All tuning numbers, palette, items, dial answer, dialogue data |
| `game/src/random.js` | Seeded RNG (mulberry32) — same seed, same shore |
| `game/src/world.js` | Game state, scenes, hotspots, puzzle chain, tide |
| `game/src/tide-puzzle.js` | The dial, its 3 scattered clues, `trySetTideDial` |
| `game/src/scoring.js` | `calculateFinalScore` + rank thresholds, with breakdown |
| `game/src/dialogue.js` | Bram's tree, his memory, the Echo Conch log |
| `game/src/inventory.js` | Inventory model + story-driven use rules |
| `game/src/input.js` | Mouse + keyboard, contextual cursor, hotspot labels |
| `game/src/render.js` | Procedural painting: 3 scenes, Mara, Bram, HUD, dialogue, dial, ending |
| `game/src/audio.js` | WebAudio synth SFX, no audio files |
| `game/src/shots.js` | Deterministic `?shot=` staging for screenshots |
| `game/src/main.js` | Game loop, state machine, auto-start into gameplay |
| `main.ts` | Hands the entry in: copies `game/` + `screenshots/`, writes `dossier.json` |
| `serve.ts` | Serves `game/` locally for play-testing |

## Screenshots

All 1280×720 JPEG, ≤256 KiB, short side 720 ≥ 480:

- `1-play.jpg` (cover) — the hut door swinging open the moment Mara's key turns: Mara at the
  door SPEAKING ("The lock finally gives. The sea is still waiting."), 8 hotspots shown by
  faint dashed outlines (labels appear only on hover / Tide Sense), inventory holding the
  Echo Conch + Three Shells, Tide Sense 3 left.
- `2-dialogue.jpg` — Bram recognising the key Mara just found ("Is that… my key?").
- `3-puzzle.jpg` — the Tide Dial, one turn from solved, with the three found clues quoted.
- `4-end.jpg` — the tide came home: final score, rank S, and the full score breakdown.

## Tests

See `TEST_RESULTS.md` — headless logic sim (34 asserts, full playthrough incl. wrong-order
rejections), visual verification of all 4 screenshots, kit check, and sandbox simulation.

## License

MIT — see `LICENSE` (SPDX-License-Identifier: MIT).
