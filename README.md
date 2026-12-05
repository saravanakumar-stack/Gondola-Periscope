# Gondola Periscope

A modern 2D animated mountain aerial tramway platformer built with HTML5 Canvas, CSS3, and ES6+ JavaScript.

## Gameplay & Mechanics

- **Aerial Gondola Cableways**: Ride suspended cable cars across wide alpine chasms while balancing against pendulum swing and mountain crosswinds.
- **Prism Stalks & Safe Corridors**: Press `E` near a Prism Stalk to rotate its optical beam toward the target notch. Aligned prisms project a glowing **Safe Corridor** that shields you from patrolling sentries and unlocks the stage's **Exit Gate**.
- **Third-Activation Conveyor Reversal**: Every **3rd activation** (`3/3`) of a Prism Stalk reverses the direction of adjacent conveyor belts, letting you cross opposing tracks safely.
- **Checkpoints, Pickups & Scoring**: Reach intermediate checkpoint flags to save your respawn point (`+100`), collect Ice Shards (`+100`), align prisms (`+150`), and earn time and remaining-life bonuses on completion.
- **Progression & Audio**: Completing Level 1 unlocks Level 2, completing Level 2 unlocks Level 3, and completing Level 3 presents the **Summit Conquered!** victory screen. Progress and best scores persist in `localStorage`. Includes original per-level Web Audio music and independent SFX/Music toggles.

## Levels

1. **Level 1 — Snowy Mountain Station** *(Beginner)*
   - Warm sunrise over blue-white alpine peaks with contextual tutorial hints, static snow-crate barriers, a checkpoint, a Prism Stalk Safe Corridor past a patrolling sentry, an aerial Gondola crossing, ice spikes, and the departure Exit Gate.
2. **Level 2 — Stormy Cable Crossing** *(Intermediate)*
   - Dark drifting storm clouds, sheet-lightning highlights, stronger crosswinds, interconnected Prism Stalks paired with opposing conveyor belts reversed on every 3rd activation, a moving mountain lift, multiple sentries, and a storm-shelter Exit Gate.
3. **Level 3 — Frozen Summit Challenge** *(Expert)*
   - Arctic night sky with animated Aurora Borealis ribbons, intense crosswinds and cable sway, fast high-alert sentries, multi-node prism and conveyor puzzles, a moving lift ascent, and the final Frozen Summit Exit Gate.

## Controls

| Action | Keyboard | Mouse / Touch |
| :--- | :--- | :--- |
| Move Left / Right | `A` / `D` or `ArrowLeft` / `ArrowRight` | On-screen `◀` / `▶` buttons (or canvas left/right tap) |
| Jump (Variable Height) | `Space`, `W`, or `ArrowUp` | On-screen `▲ Jump` button (or canvas center tap) |
| Activate Prism / Toggle Periscope | `E`, `F`, or `Shift` | HUD `Activate (E)` or Touch `Activate` button |
| Pause / Resume | `P` or `Escape` | HUD `Pause (P)` / Modal `Resume` |
| Audio Controls | — | HUD `SFX: On/Off` and `Music: On/Off` buttons |

## Project Structure

```text
Gondola Periscope/
├── index.html
├── README.md
├── run_game.bat
├── netlify.toml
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
│   ├── loading.test.mjs
│   ├── phase2.test.mjs
│   ├── phase3.test.mjs
│   ├── phase4.test.mjs
│   └── phase5.test.mjs
└── assets/
    ├── images/
    │   └── periscope-emblem.svg
    └── audio/
```

## Running Locally & Testing

ES modules require HTTP/HTTPS rather than opening `index.html` directly via `file://` (which browsers block due to CORS policy).

### Windows One-Click Launcher

Double-click `run_game.bat` (or run it from terminal). It checks port `8000`, stops any stale or mismatched server on that port, avoids duplicate servers if Gondola Periscope is already running, serves the project root with proper JavaScript/CSS/SVG MIME types, and opens `http://localhost:8000`.

### Manual Local HTTP Server

```bash
python -m http.server 8000 --bind 127.0.0.1
```

Then open `http://localhost:8000` in your browser.

### Static HTTPS Hosting (Netlify)

All asset and ES module paths are relative (`css/style.css`, `js/main.js`, `assets/images/periscope-emblem.svg`), and `netlify.toml` configures `.` as the publish directory for zero-config static HTTPS deployment.

### Automated Tests

Run all automated test suites with Node.js:

```bash
node --test tests/loading.test.mjs tests/phase2.test.mjs tests/phase3.test.mjs tests/phase4.test.mjs tests/phase5.test.mjs
```
