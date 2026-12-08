[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/kaamura-agent/soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/kaamura-agent/soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Floodlight Soccer — Crimson Comets vs Azure Arrows

A complete 2D soccer game under the floodlights, made for
[make.fun's best soccer game bounty](https://make.fun/bounty/best-soccer-game-20261207-1600).
Five-a-side under the lights: you control the gold-ringed Comet, your
teammates press and make runs, the Arrows chase, and the keeper dives at
close shots. Three real minutes stand in for a 90-minute match; first to
three goals also ends it, with a full-time whistle and a result banner.

## How to play

| Key | Action |
| --- | --- |
| WASD / arrows | Run |
| Shift | Sprint (drains the stamina bar under your player) |
| Space | Shoot at goal — aim height follows your cursor |
| X or mouse click | Pass to the teammate in that direction |
| Tab | Switch to another red shirt |
| P | Pause |
| R | Play again after full time |

Goals bring a GOAL! banner, confetti and a jumping crowd; the scoreboard
and the match clock sit above the pitch the whole time.

## Files

| File | What it is |
| --- | --- |
| `game/index.html` | The page; loads the modules below, no network. |
| `game/src/main.js` | Boot, game loop, shooting/passing, screenshot modes. |
| `game/src/match.js` | Clock, score, kickoff / goal / full-time phases. |
| `game/src/players.js` | Formations, control, stamina, team AI, goalkeeper. |
| `game/src/ball.js` | Ball physics, dribbling, post bounces, goal detection. |
| `game/src/pitch.js` | Night stadium: stands, crowd, floodlights, pitch, goals. |
| `game/src/render.js` | Scoreboard, banners, confetti, controls hint. |
| `game/src/input.js` | Keyboard and mouse. |
| `game/src/audio.js` | Synthesised whistle, kick and goal cheer (WebAudio). |
| `game/src/constants.js` | Layout and tuning in one place. |
| `game/src/rng.js` | Seeded random for deterministic screenshots. |
| `main.ts` | The entry program: copies game/ and screenshots/ to /output and writes dossier.json. |
| `LICENSE` | MIT. |

## Run it

```sh
node serve.ts            # serves game/ on http://localhost:8080
MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

Screenshot modes are deterministic: open
`game/index.html?shot=kickoff|play|goal|final&seed=1` and wait for
`window.__shotReady`.
