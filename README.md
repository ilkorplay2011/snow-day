# Snow Day

A minimalist interactive winter web sandbox built with vanilla HTML, CSS, and Canvas 2D. Watch snow naturally accumulate from an empty canvas, roll snowballs, build and customize multi-tier snowmen, or clear drifts with a shovel.

## Features

- **Real snow accumulation:** Heightmap-based snowdrifts grow exclusively from landed snowflakes, with one-way gravity so standing snowmen and snowballs naturally get buried instead of floating up.
- **Tactile snowball physics:** Gather and grow snowballs by rolling them across the snow, toss them with gravity and solid circle–circle collisions, shatter them on hard impacts, or double-click to dissolve them back into the snowdrift.
- **2–5 tier snowmen:** Stack up to 5 snowballs, pull off individual tiers or entire upper sub-stacks to move and merge them, and knock snowmen apart with fast throws.
- **Shovel tool:** Scoop real snow out of the heightmap and toss it in an arc to reshape drifts elsewhere, stirring nearby snowflakes in the air vortex.
- **4 snowfall modes:** Cycle between `No snow`, `Light`, `Normal`, and `Blizzard`.
- **Snowman customization:** Minimalist popover for hats, colors, scarves, buttons, noses, expressions, arms (including a broom), plus one-click random styling.
- **Subtle procedural audio:** Optional soft filtered Web Audio sound for snow crunch, puffs, and ambient wind (off by default).
- **Autosave & PNG export:** Automatically persists your glade in `localStorage` and exports clean PNG snapshots without UI cursors.

## Controls & Hotkeys

- **Drag on snow:** Roll a snowball (or scoop snow in Shovel mode)
- **Drag snowball / snowman tier:** Move, stack, split, or throw
- **Double-click:** Dissolve a snowball or snowman tier back into snow
- **`H`** — Hand tool
- **`S`** — Shovel tool
- **`C`** — Toggle customization popover
- **`R`** — Randomize style

## Run Locally

No build step or server required — simply open `index.html` in any modern browser.

## Project Structure

```text
.
├── index.html      # Markup, controls, and customization popover
├── style.css       # Minimalist white theme and responsive UI styles
├── js/
│   ├── config.js   # Constants, palettes, and shared state
│   ├── sound.js    # Procedural Web Audio engine
│   ├── snow.js     # Heightmap, falling snowflakes, air vortex, particles
│   ├── snowman.js  # Snowball rolling, 2–5 tier stacking, splitting, merging
│   ├── physics.js  # One-way gravity and solid circle–circle collisions
│   ├── shovel.js   # Snow scooping and arc tossing
│   ├── storage.js  # localStorage autosave and restore
│   ├── render.js   # Canvas 2D rendering
│   └── main.js     # Input events, UI bindings, hotkeys, PNG export, loop
├── README.md
└── LICENSE
```

## License

MIT
