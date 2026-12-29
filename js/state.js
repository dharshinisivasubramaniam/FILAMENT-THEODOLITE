/* ============================================================
   state.js — Custom Game State Variables & State Transitions
   ============================================================ */

(function (global) {
  "use strict";

  const Game = (global.Game = global.Game || {});
  const { STATES } = Game.Config;

  function createInitialState() {
    return {
      // Lifecycle
      mode: STATES.LOADING,
      initialized: false,
      running: false,

      // Timing & metrics
      time: 0,
      frameCount: 0,
      fps: 60,

      // Session variables
      score: 0,
      level: 1,
      lives: 3,

      // Resource management
      resources: {
        energy: Game.Config.RESOURCES.MAX_ENERGY,
        maxEnergy: Game.Config.RESOURCES.MAX_ENERGY,
        adjustments: Game.Config.RESOURCES.MAX_ADJUSTMENTS,
        maxAdjustments: Game.Config.RESOURCES.MAX_ADJUSTMENTS,
      },

      // User settings
      settings: {
        volume: 0.7,
        sfx: true,
        glow: true,
      },

      // Active viewport metadata (updated by Renderer)
      viewport: {
        width: Game.Config.LOGICAL_WIDTH,
        height: Game.Config.LOGICAL_HEIGHT,
        dpr: 1,
        scale: 1,
      },

      // Placeholder entity state for Phase 1 visual heartbeat
      reticle: {
        x: Game.Config.LOGICAL_WIDTH / 2,
        y: Game.Config.LOGICAL_HEIGHT / 2,
        angle: 0,
        radius: 36,
      },
    };
  }

  const State = {
    data: createInitialState(),

    /** Reset session-specific values without losing initialization flags. */
    resetSession() {
      const fresh = createInitialState();
      this.data.time = 0;
      this.data.score = fresh.score;
      this.data.level = fresh.level;
      this.data.lives = fresh.lives;
      this.data.resources = { ...fresh.resources };
      this.data.reticle = fresh.reticle;
    },

    /** Transition to a valid game state. */
    setMode(nextMode) {
      const valid = Object.values(STATES).includes(nextMode);
      if (!valid) {
        console.warn("[State] Unknown state:", nextMode);
        return false;
      }
      this.data.mode = nextMode;
      if (typeof Game.onStateChange === "function") {
        Game.onStateChange(nextMode);
      }
      return true;
    },

    is(mode) {
      return this.data.mode === mode;
    },
  };

  Game.State = State;
})(window);
