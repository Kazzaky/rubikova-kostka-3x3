# Rubik's Cube 3×3 — Interactive 3D Guide

A static web application for beginners. The cube is rendered with Three.js/WebGL, moves are animated, and each solving stage includes its own example situations.

## Features

- 9 solving stages with selectable variants.
- 3×3×3 3D model with animated layer rotations.
- Step forward and backward through moves, play the full sequence, reset, and adjust playback speed.
- Mouse-controlled camera with quick left-side and bottom views.
- Fixed cube colour orientation: yellow on top, white on the bottom, blue in front, red on the right, orange on the left, and green at the back.
- Moves are described using face names, visual symbols, and standard move notation.
- No server, database, analytics, or storage of user data.

## Running locally

The application uses ES modules and loads Three.js and OrbitControls from jsDelivr. Run it through a local HTTP server (do not open `index.html` directly using `file://`). For example:

```bash
python -m http.server 8000
```

Then open <http://localhost:8000>.

## Main files

- `index.html` — page structure and content.
- `styles.css` — responsive styling.
- `app.js` — solving-stage data, cube model, animations, and controls.
- `.github/workflows/deploy.yml` — automatic deployment.
- `POKRACOVANI_V_NOVEM_CHATU.md` — handoff notes for future development.

## Note about the example algorithms

Each variant has its own initial demonstration state, generated from a defined sequence of moves. The algorithms and their instructional explanations should be further tested on a physical cube; the project is designed to allow individual variants to be refined over time.

## License

The project's original source code and educational content (HTML, CSS, JavaScript, text, algorithms, diagrams, illustrations, and documentation) are licensed under **CC BY-NC-SA 4.0**. When sharing the material, you must give appropriate credit, provide a link to the license, and indicate any changes. Adapted material must be distributed under the same or a compatible license. Commercial use is not permitted under this license.

- Legal code: https://creativecommons.org/licenses/by-nc-sa/4.0/legalcode
- Human-readable summary: https://creativecommons.org/licenses/by-nc-sa/4.0/
- Overview of external libraries and materials, each covered by its own license:
  [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)

**Important:** CC BY-NC-SA 4.0 does not apply to third-party libraries and other materials listed in `THIRD-PARTY-NOTICES.md`. Those materials remain under their respective licenses.

Suggested attribution: **“Rubik's Cube 3×3” by Kazzaky** —
https://github.com/Kazzaky/rubikova-kostka-3x3.
