# Gondola Periscope

A modern 2D animated HTML5 Canvas game set across twilight Venetian canals and submerged periscope vistas.

## Phase 1 Foundation

- Clean, zero-dependency HTML5, CSS3, and ES6+ JavaScript architecture
- Responsive full-viewport HTML5 Canvas with high-DPI scaling
- Animated loading screen and main menu overlay
- Modern 2D animated visual direction (parallax twilight canals, glowing lanterns, animated water ripples, and periscope HUD preview)
- Prepared 3-level architecture ready for Phase 2 gameplay expansion:
  1. **Level 1 — Twilight Canal**
  2. **Level 2 — Sunken Colonnade**
  3. **Level 3 — Midnight Lagoon**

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
└── assets/
    ├── images/
    │   └── periscope-emblem.svg
    └── audio/
```

## Running Locally

Serve the project root over any static HTTP server (ES modules require HTTP rather than `file://`):

```bash
python -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

## GitHub Repository Connection

The local Git repository is initialized on the `main` branch and ready to connect to your public GitHub repository once authorized:

```bash
git remote add origin <YOUR_PUBLIC_GITHUB_REPO_URL>
git push -u origin main
```
