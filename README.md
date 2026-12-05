# Gondola Periscope

A modern 2D animated mountain aerial tramway platformer built with HTML5 Canvas, CSS3, and ES6+ JavaScript.

## Features (Phases 1–4)

- Clean, zero-dependency HTML5, CSS3, and ES6+ JavaScript architecture
- Responsive full-viewport HTML5 Canvas with high-DPI scaling and smooth camera tracking
- Animated loading screen, main menu with sequential level unlocking (`localStorage`), live HUD (lives, score, prism alignment, safe corridor indicator, crosswind, tutorial/event banner), sound toggle, restart/replay, and Final Victory screen
- Three complete playable levels:
  1. **Level 1 — Snowy Mountain Station**: Sunrise theme, interactive tutorial prompts, static obstacles, patrolling sentry, Prism Stalk Safe Corridor, aerial Gondola crossing, pickups, and Exit Gate
  2. **Level 2 — Stormy Cable Crossing**: Storm theme, interconnected Prism Stalks, 3rd-activation conveyor direction reversal, moving lift platform, stronger crosswinds, multiple sentries, and Exit Gate
  3. **Level 3 — Frozen Summit Challenge**: Arctic aurora theme, multi-node prism & conveyor summit puzzle, strong dynamic wind & cable sway, fast sentries, moving lift, and final summit Exit Gate
- Web Audio API procedural sound effects (`js/audio.js`) for prism rotation, conveyor reversal, pickups, checkpoints, hits, gate unlock, and victory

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
│   ├── levels.js
│   └── audio.js
├── tests/
│   ├── phase2.test.mjs
│   ├── phase3.test.mjs
│   └── phase4.test.mjs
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

Run the automated Phase 2, Phase 3, and Phase 4 test suites with Node.js:

```bash
node --test tests/phase2.test.mjs tests/phase3.test.mjs tests/phase4.test.mjs
```
