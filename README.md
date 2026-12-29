# Filament Theodolite — Phase 1

HTML5 2D game project built with vanilla HTML, CSS, and JavaScript using the HTML5 Canvas API. No frameworks, bundlers, or external dependencies are required.

## Running

Open `index.html` directly in any modern web browser.

## Project Structure

```text
├── index.html          # Application structure & canvas host
├── css/
│   └── style.css       # Responsive layout, HUD, and overlay styles
├── js/
│   ├── config.js       # Constants, palette, logical dimensions, asset manifest
│   ├── state.js        # Custom game state variables & state transitions
│   ├── assets.js       # Asset loader & manager (images, audio)
│   ├── input.js        # Keyboard & pointer input handling
│   ├── renderer.js     # Responsive DPR-aware canvas sizing & draw helpers
│   ├── engine.js       # Initialization system & fixed-timestep animation loop
│   └── main.js         # Entry point & UI wiring
└── assets/
    ├── images/         # Image assets
    └── audio/          # Audio assets
```

## Controls

- **Enter / Space**: Start from the menu
- **WASD / Arrow Keys / Pointer**: Move the test reticle
- **P / Esc**: Pause / resume
