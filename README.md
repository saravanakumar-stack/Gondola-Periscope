# Gondola Periscope

A modern 2D animated mountain aerial tramway platformer built with HTML5 Canvas, CSS3, and ES6+ JavaScript.

## Phase 1 & Phase 2 Features

- Clean, zero-dependency HTML5, CSS3, and ES6+ JavaScript architecture
- Responsive full-viewport HTML5 Canvas with high-DPI scaling and camera tracking
- Animated loading screen, main menu overlay, and live gameplay HUD (level badge, lives, crosswind indicator, periscope toggle)
- Three playable mountain stages:
  1. **Level 1 — Snowy Mountain Station**
  2. **Level 2 — Stormy Cable Crossing**
  3. **Level 3 — Frozen Summit Challenge**
- Responsive keyboard (`A`/`D` or `ArrowLeft`/`ArrowRight`, `Space`/`W`/`ArrowUp` to jump, `E`/`Shift` to toggle periscope) and on-screen mouse/touch controls
- Gravity, coyote-time jumping, variable jump height, solid platform collisions, checkpoint respawning, sentry hazard collisions, crosswind drift, and rideable cable-suspended Gondola with pendulum sway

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
│   ├── player.js
│   └── levels.js
├── tests/
│   └── phase2.test.mjs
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

Run the automated Phase 2 physics, collision, cableway, and level tests with Node.js:

```bash
node --test tests/phase2.test.mjs
```
