# Filament Theodolite

A futuristic vacuum-tube laboratory HTML5 2D puzzle game built with vanilla HTML, CSS, and JavaScript. No frameworks, bundlers, or external dependencies are required.

## Quick Start

Open `index.html` directly in any modern web browser.

## Features

- **3 Progressive Sectors:**
  - **Sector I — Ignition Vault:** Beginner single-chasm reflection with generous energy and thermal limits.
  - **Sector II — Anode Conduit:** Medium multi-chasm layout with optical mirrors, angled bumper walls, and tighter resource budgets.
  - **Sector III — Abyssal Array:** Advanced interconnected chasms, pre-warmed overheating anodes, solid bulkheads, and strict move/energy limits.
- **Laser Physics & Collision:** Real-time vector reflection (`r = d - 2(d · n)n`) off angled mirrors and bumper walls, blocked cleanly by solid bulkheads.
- **Thermal & Resource Management:** Individual glass anode temperature gauges, live warnings, energy drain, and limited component moves.
- **Progression & Persistence:** Unlocks sectors sequentially and saves best scores in `localStorage`.
- **Procedural Audio:** Synthesized Web Audio laboratory ambience and interactive sound effects with volume and SFX controls.
- **Full UI & States:** Animated Main Menu, Level Selection, Instructions, Settings, Pause, Sector Aligned (with score breakdown), and dynamic Game Over (`ANODE OVERHEAT` / `ENERGY DEPLETED`).

## Controls

- **Click & Drag:** Select and reposition theodolites on valid platform zones
- **WASD / Arrow Keys:** Move selected theodolite along its platform
- **Q / E or Mouse Wheel:** Rotate selected theodolite (hold **Shift** for fine precision)
- **Tab / N:** Cycle active theodolite
- **1 / 2 / 3:** Switch sector preview
- **P / Esc:** Pause / Resume
- **Enter / Space:** Start from the main menu

## Architecture

```text
├── index.html          # Structure, canvas host, HUD, and overlays
├── css/style.css       # Responsive futuristic laboratory theme
├── js/
│   ├── config.js       # Constants, color palette, level themes, resource/heat limits
│   ├── progress.js     # Scoring, sector unlocking, and localStorage persistence
│   ├── state.js        # Game state variables and transitions
│   ├── assets.js       # Asset manager
│   ├── input.js        # Keyboard, pointer, and wheel input handling
│   ├── audio.js        # Procedural Web Audio ambience and SFX
│   ├── collision.js    # Ray-circle, ray-segment, and reflection math
│   ├── environment.js  # Vacuum chambers, glass anodes, chasms, platforms, VFX
│   ├── theodolite.js   # Interactive theodolites, laser paths, mirrors, bumpers, heat
│   ├── renderer.js     # DPR-aware responsive canvas renderer
│   ├── engine.js       # Initialization and guarded fixed-timestep animation loop
│   └── main.js         # UI wiring and HUD updates
└── assets/             # Optional image & audio directories
```
