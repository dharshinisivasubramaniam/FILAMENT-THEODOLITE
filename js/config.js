/* ============================================================
   config.js — Central Game Configuration & Constants
   ============================================================ */

(function (global) {
  "use strict";

  const Game = (global.Game = global.Game || {});

  Game.Config = Object.freeze({
    TITLE: "Filament Theodolite",
    VERSION: "0.1.0-phase1",

    // Logical reference resolution (aspect ratio preserved on resize)
    LOGICAL_WIDTH: 1280,
    LOGICAL_HEIGHT: 720,

    // Timing / animation loop settings
    TARGET_FPS: 60,
    FIXED_DT: 1 / 60,
    MAX_FRAME_DT: 0.1, // Clamp dt to prevent huge jumps after tab switch

    // Color palette
    COLORS: Object.freeze({
      background: "#0f1724",
      gridLine: "rgba(116, 198, 255, 0.08)",
      gridMajor: "rgba(116, 198, 255, 0.18)",
      accent: "#4ecdc4",
      accentSoft: "rgba(78, 205, 196, 0.25)",
      amber: "#f7c948",
      text: "#eef4fa",
      textMuted: "#93a7be",
    }),

    // Game states
    STATES: Object.freeze({
      LOADING: "LOADING",
      MENU: "MENU",
      PLAYING: "PLAYING",
      PAUSED: "PAUSED",
      GAME_OVER: "GAME_OVER",
    }),

    // Asset manifest (add image/audio entries here as the game grows)
    ASSETS: Object.freeze({
      images: [
        // Example: { id: "player", src: "assets/images/player.png" }
      ],
      audio: [
        // Example: { id: "click", src: "assets/audio/click.wav" }
      ],
    }),
  });
})(window);
