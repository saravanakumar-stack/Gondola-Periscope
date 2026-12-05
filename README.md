# Gondola Periscope

A modern 2D animated mountain aerial tramway platformer built with HTML5 Canvas, CSS3, and ES6+ JavaScript.

## Features (Phases 1–3)

- Clean, zero-dependency HTML5, CSS3, and ES6+ JavaScript architecture
- Responsive full-viewport HTML5 Canvas with high-DPI scaling and smooth camera tracking
- Animated loading screen, main menu overlay, and live gameplay HUD (level badge, lives, crosswind indicator, periscope toggle)
- Three playable mountain stages with unique visual themes:
  1. **Level 1 — Snowy Mountain Station**: Warm sunrise, volumetric sunbeams, blue-white alpine peaks, pine trees, and station lanterns
  2. **Level 2 — Stormy Cable Crossing**: Dark drifting storm clouds, lightning rim highlights, dramatic wind, and heavy snowfall
  3. **Level 3 — Frozen Summit Challenge**: Arctic night sky, animated Aurora Borealis ribbons, glacial ice crystals, and frozen cliffs
- Detailed 2D art & animation system (`js/renderer.js` & `js/player.js`): 3-layer faceted parallax mountains, valley fog, distant background cable cars, A-frame gondola stations, lattice cable towers with rotating bullwheel pulleys, sculpted snow cliffs with icicles, 3D-faceted rotating prisms, articulated patrolling sentries, and full character idle/run/jump/fall animations with footstep snow puffs
- Phase 2 platformer physics: gravity, coyote-time jumping, variable jump height, solid platform collisions, checkpoint respawning, sentry collisions, crosswind drift, and rideable cable-suspended Gondola with pendulum sway

## Project Structure

```text
Gondola Periscope/
├── index.html
├── README.md
├── .gitignore
├── css/
│   └── style.css
├── js/
│   ├── main.js
│   ├── game.js
│   ├── renderer.js
│   ├── player.js
│   └── levels.js
├── tests/
│   ├── phase2.test.mjs
│   └── phase3.test.mjs
└── assets/
    ├── images/
    │   └── periscope-emblem.svg
    └── audio/
```

## Running Locally & Testing

Serve the project root over any static HTTP server (ES modules require HTTP rather than `file://`):

```bash
python -m http.server 8080
```

Run the automated Phase 2 & Phase 3 test suites with Node.js:

```bash
node --test tests/phase2.test.mjs tests/phase3.test.mjs
```
