# EMBERWING: THE LONG DUSK

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/Zaianlpfp/best-flight-game-20261219-1200/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/Zaianlpfp/best-flight-game-20261219-1200/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>

A complete original flight game (v5): **12 sorties, 3 aircraft**, one
volcanic archipelago at the long dusk. Thread golden rings, drop mail
parcels by searchlight, survey a smoking volcano, rescue a survivor in
a storm, thread a canyon, race a rival Kestrel gate to gate, and land
by runway lights at night. Every sortie flies in real wind: crosswinds
push her sideways, gusts shake her wings, parcels drift downwind, and
the HUD wind readout tells you how hard to crab on final.

**v5 is the depth overhaul.** Four worlds, four weathers: canyon gold
at dusk with strata cliffs shouldering past your wingtips, a fogged
dawn final where sequenced approach flashers race to the threshold
through layered fog banks over a lit approach village, a storm rescue
with wave crests rolling under the wing, and neon night mail over a
pier whose signs — PIER 9, MAIL, CAFÉ, HOTEL — reflect in the harbour.
Wingtip vapour ribbons are wrung out of the air by bank, speed and
humidity; the banking camera trails your attitude with a speed
zoom-kick; foreground cloud wisps cross the frame edges nearer than
you are; a low sun flares the lens. The searchlight is yours to aim:
**L** toggles it, the mouse swings its pool of light across the ground.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No network, no build step.

- **Pick your aircraft** (Q/E or click): EMBER-1 mail biplane (balanced),
  KESTREL racer monoplane (fast, agile, thirsty), ALBATROSS seaplane
  (slow, steady, huge tank). Stats change the physics, not just the paint.
- **Throttle:** W/S or Shift/Ctrl · **Pitch & roll:** Arrow keys / A,D + mouse steer
- **Drop parcel / action:** Space · **Searchlight:** L + mouse aim · **Pause:** P · **Restart:** R · **Mute:** M
- Watch airspeed: slow + nose-up stalls. Fuel burns; an empty tank means glide.
- Clean objectives build a combo multiplier (up to ×3) — fly the tight line.
- Landings are graded BUTTER / FIRM / HARD / CRASH by sink rate and centerline;
  the PAPI lights and glidepath indicator judge your approach live.

Twelve campaign sorties with stars, unlocks and a pilot rank (36 stars to
Legend of the Long Dusk), plus free flight. Patrol aircraft and your race
rival fly real circuits with contrails. Synthesized engine, wind, chime
and stall-alarm audio (WebAudio, no audio files).

## Layout

- `main.ts` — hands in `game/` + `screenshots/` and writes the dossier
- `game/src/wind-weather.js` — crosswind/gust field, drift physics, HUD wind box
- `game/src/flight-physics.js` — throttle, lift, stall, fuel, glidepath, landing grades
- `game/src/terrain-world.js` — seeded archipelago, horizon ridges, farm fields, foam coasts, volcano, neon-signed town, runway + PAPI + sequenced flashers, red-rock canyon
- `game/src/aircraft-fleet.js` — 3 aircraft: stats, palettes, hangar stat bars
- `game/src/aircraft-render.js` — three-quarter chase view for all 3 airframes, panel rivets, exhaust glow, strobes, prop blur, scarf, ground shadow
- `game/src/sky-traffic.js` — patrol circuits, the race rival, rescue searchlight cone
- `game/src/depth-fx.js` — v5 depth layer: vapour ribbons, foreground cliffs/fog/waves/neon pier, cloud wisps, speed streaks, lens flare, steerable searchlight target
- `game/src/career-stars.js` — combo multipliers, career stars, pilot rank titles
- `game/src/cockpit-hud.js` — ALT/SPD/HDG strip, objective banner, coastline chart, slim lit gauges, hangar + sortie board
- `game/src/missions.js` — twelve sorties (rings, drops, survey, rescue, canyon, race, night), scoring, unlocks
- `game/src/sound-synth.js` — WebAudio engine/wind/chime/alarm synthesis
- `game/src/input-controls.js` — keyboard + mouse steering
- `screenshots/` — real renders of the game (`?shot=1..4`: canyon gold, fog approach, storm rescue, neon night mail)

MIT licensed. Original idea, art, names and sounds.
