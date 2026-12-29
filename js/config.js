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

    // Color palette — Futuristic Vacuum Tube Laboratory
    COLORS: Object.freeze({
      background: "#070b14",
      chasmTop: "#0b1222",
      chasmBottom: "#03050a",
      gridLine: "rgba(56, 189, 248, 0.06)",
      gridMajor: "rgba(78, 205, 196, 0.14)",
      cyan: "#38f9d7",
      electricBlue: "#3b82f6",
      amber: "#ffb020",
      amberGlow: "#ff7b00",
      purple: "#8b5cf6",
      purpleSoft: "rgba(139, 92, 246, 0.22)",
      accent: "#38f9d7",
      accentSoft: "rgba(56, 249, 215, 0.22)",
      metalDark: "#141d2e",
      metalMid: "#22304a",
      metalLight: "#3b4f73",
      brass: "#8f6b32",
      brassLight: "#c99b4f",
      text: "#eef4fa",
      textMuted: "#8ea4bf",
    }),

    // Three cohesive level themes sharing the same visual quality
    LEVEL_THEMES: Object.freeze([
      {
        id: 1,
        name: "SECTOR I · IGNITION VAULT",
        chasmGlow: "rgba(56, 249, 215, 0.12)",
        primaryGlow: "#38f9d7",
        secondaryGlow: "#ffb020",
        ambientPurple: "rgba(139, 92, 246, 0.10)",
        beamAlpha: 0.14,
      },
      {
        id: 2,
        name: "SECTOR II · ANODE CONDUIT",
        chasmGlow: "rgba(59, 130, 246, 0.16)",
        primaryGlow: "#3b82f6",
        secondaryGlow: "#ff9e1b",
        ambientPurple: "rgba(139, 92, 246, 0.16)",
        beamAlpha: 0.18,
      },
      {
        id: 3,
        name: "SECTOR III · ABYSSAL ARRAY",
        chasmGlow: "rgba(139, 92, 246, 0.18)",
        primaryGlow: "#a78bfa",
        secondaryGlow: "#ffb020",
        ambientPurple: "rgba(56, 249, 215, 0.10)",
        beamAlpha: 0.2,
      },
    ]),

    // Limited energy & component adjustment resources
    RESOURCES: Object.freeze({
      MAX_ENERGY: 100,
      BASE_DRAIN: 1.5, // energy/sec baseline while operating
      LOCK_DRAIN: 3.5, // extra energy/sec per active target lock
      LOW_ENERGY_RATIO: 0.25,
      MAX_ADJUSTMENTS: 12,
    }),

    // Glass anode thermal limits (configurable)
    ANODE_HEAT: Object.freeze({
      MAX_TEMP: 100,
      WARNING_RATIO: 0.7,
      HEAT_RATE: 18, // degrees/sec while exposed to laser
      COOL_RATE: 12, // degrees/sec while unexposed
    }),

    // Game states
    STATES: Object.freeze({
      LOADING: "LOADING",
      MENU: "MENU",
      PLAYING: "PLAYING",
      PAUSED: "PAUSED",
      LEVEL_COMPLETE: "LEVEL_COMPLETE",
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
