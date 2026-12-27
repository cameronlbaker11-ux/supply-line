# Iron Arteries

A real-time strategy game about keeping an army supplied: roads, convoys, trains, ships, planes and missiles.

**Play the first version, Supply Line, in your browser:** https://cameronlbaker11-ux.github.io/supply-line/

**Mac app, with a map ten times the size:** get it from the [releases page](https://github.com/cameronlbaker11-ux/supply-line/releases). For Apple silicon Macs, macOS 13 or later. If macOS blocks it the first time, go to System Settings, Privacy & Security, and click Open Anyway.

Press K in the game for the list of keys.

## Working on it

- `js/world.js` and `js/sim.js` are the rules, `js/art.js` draws the pictures, `js/game.js` is the screen and controls.
- `node build.js` packs everything into `docs/index.html`, the page GitHub serves.
- `node test/<name>.js` runs a test.

The Mac app is in `app/`: C++ and Metal, with the rules (`src/sim*.cpp`) apart from the drawing.

- `app/build.sh` makes `app/build/Iron Arteries.app`.
- `app/test.sh` builds `app/build/tests` (each part of the rules) and `app/build/warsim` (whole wars without a window).
