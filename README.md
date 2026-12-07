# Starlight Salvage

![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)
![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/imduui/best-space-exploration-game/rank.svg)
![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/imduui/best-space-exploration-game/reward.svg)

An original 2D space exploration game built for the [best space exploration game bounty on make.fun](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

## The game

You are the survey pilot of Sector K-7, a star map nobody has charted.
Fly out from Haven Station, chart all 9 planets, scan 6 strange anomalies,
mine what your hold can carry — and make it home before the mission clock
runs out.

- **Chart planets** — fly close to a planet to chart it (+120 credits).
  Each world is a different place: ocean, volcanic, gas giant, ice, desert,
  jungle, crystal, rocky, barren.
- **Scan anomalies** — press E near a pulsing `?` to reveal what it is
  (+150 credits): a derelict ark, a signal choir, a void bloom…
- **Mine resources** — hold SPACE near a planet to fill your hold
  (12 units), then dock at Haven Station to bank the cargo (+25 each)
  and refuel.
- **Fuel and time are the decisions** — thrust burns fuel, scans cost fuel,
  and the 6-minute clock never stops. A long route to a rich planet may
  leave you adrift.
- **Win** — chart all 9 planets and dock home for the return bonus.
  **Lose** — run dry adrift, or let the clock hit zero.

## Controls

- **WASD / arrows** — thrust (the ship drifts: cut thrust and glide)
- **Click a planet, anomaly or the station** — autopilot there
- **E** — scan for anomalies
- **Hold SPACE** — mine the nearest planet
- **P** — pause, **M** — mute, **R** — restart, **Enter** — launch

## Play it

Static files, no build step, no network: serve `game/` with any static
server and open `game/index.html` in desktop Chrome. All sound is
synthesized in code with WebAudio — no audio files.

## Layout

- `game/index.html` — the page, loads the game modules
- `game/src/config.js` — tuning, palette, planet and anomaly names
- `game/src/random.js` — seeded random numbers for the sector
- `game/src/world.js` — sector generation: planets, anomalies, station
- `game/src/ship.js` — ship physics: thrust, drift, autopilot
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — synthesized WebAudio sound effects
- `game/src/log.js` — the discovery log
- `game/src/render.js` — canvas drawing, HUD, minimap, screens
- `game/src/game.js` — game state and rules: chart, scan, mine, dock, win, lose
- `game/src/shots.js` — screenshot staging (`?shot=cover|scan|mine|end`)
- `game/src/main.js` — frame loop and wiring
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json`
- `screenshots/` — real renders of the game (cover, scan, mining, complete)

## License

MIT — see [LICENSE](LICENSE).
