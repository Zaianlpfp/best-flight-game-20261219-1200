# EMBERWING: THE LONG DUSK

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/Zaianlpfp/best-flight-game-20261219-1200/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/Zaianlpfp/best-flight-game-20261219-1200/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>

A complete original flight game (v3): pilot a copper-and-cream mail biplane at
dusk over a volcanic archipelago. Thread golden rings, drop mail parcels,
survey a smoking volcano, rescue a survivor in a storm, thread a canyon, and
land by runway lights at night. Every mission flies in real wind: crosswinds
push her sideways, gusts shake her wings, parcels drift downwind, and the HUD
wind box tells you how hard to crab on final.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No network, no build step.

- **Throttle:** W/S or Shift/Ctrl · **Pitch & roll:** Arrow keys / A,D + mouse steer
- **Drop parcel / action:** Space · **Pause:** P · **Restart:** R · **Mute:** M
- Watch airspeed: slow + nose-up stalls. Fuel burns; an empty tank means glide.
- Read the WIND box: crosswind and gusts are real physics, not decoration.
- Landings are graded BUTTER / FIRM / HARD / CRASH by sink rate and centerline;
  the PAPI lights and glidepath indicator judge your approach live.

Six campaign missions with stars and unlocks, plus free flight. Synthesized
engine, wind, chime and stall-alarm audio (WebAudio, no audio files).

## Layout

- `main.ts` — hands in `game/` + `screenshots/` and writes the dossier
- `game/src/wind-weather.js` — crosswind/gust field, drift physics, HUD wind box
- `game/src/flight-physics.js` — throttle, lift, stall, fuel, glidepath, landing grades
- `game/src/terrain-world.js` — seeded archipelago, farm fields, foam coasts, volcano, lit town, runway + PAPI, canyon strata
- `game/src/aircraft-render.js` — the built biplane, chase view, prop blur, scarf, nav lights
- `game/src/cockpit-hud.js` — lit gauges, artificial horizon, compass card, ALT/SPD/HDG/WIND HUD, minimap, VSI, glidepath indicator
- `game/src/missions.js` — six missions, scoring, stars, campaign unlocks
- `game/src/sound-synth.js` — WebAudio engine/wind/chime/alarm synthesis
- `game/src/input-controls.js` — keyboard + mouse steering
- `screenshots/` — real renders of the game (`?shot=1..4` demo states)

MIT licensed. Original idea, art, names and sounds.
