/* ============================================================
   engine.js — Initialization System, Fixed-Timestep Loop & Core Logic
   ============================================================ */

(function (global) {
  "use strict";

  const Game = (global.Game = global.Game || {});
  const { STATES, FIXED_DT, MAX_FRAME_DT, ASSETS } = Game.Config;

  const Engine = {
    _rafId: null,
    _lastTimestamp: 0,
    _accumulator: 0,
    _fpsSamples: 0,
    _fpsTimer: 0,

    /** Boot all subsystems and load assets before entering MENU. */
    init(canvas, callbacks = {}) {
      const state = Game.State.data;
      if (state.initialized) return Promise.resolve();

      Game.Renderer.init(canvas);
      Game.Input.init(canvas);

      return Game.Assets.loadAll(ASSETS, callbacks.onLoadProgress).then(() => {
        state.initialized = true;
        if (Game.TheodoliteSystem) {
          Game.TheodoliteSystem.loadLevel(state.level);
        }
        Game.State.setMode(STATES.MENU);
        this.startLoop();
      });
    },

    startLoop() {
      if (Game.State.data.running) return;
      Game.State.data.running = true;
      this._lastTimestamp = performance.now();
      this._rafId = requestAnimationFrame((ts) => this._tick(ts));
    },

    stopLoop() {
      Game.State.data.running = false;
      if (this._rafId !== null) {
        cancelAnimationFrame(this._rafId);
        this._rafId = null;
      }
    },

    startGame() {
      const currentLevel = Game.State.data.level;
      Game.State.resetSession();
      Game.State.data.level = currentLevel;
      if (Game.TheodoliteSystem) {
        Game.TheodoliteSystem.loadLevel(currentLevel);
      }
      Game.State.setMode(STATES.PLAYING);
    },

    togglePause() {
      if (Game.State.is(STATES.PLAYING)) {
        Game.State.setMode(STATES.PAUSED);
      } else if (Game.State.is(STATES.PAUSED)) {
        Game.State.setMode(STATES.PLAYING);
      }
    },

    returnToMenu() {
      Game.State.resetSession();
      Game.State.setMode(STATES.MENU);
    },

    _tick(timestamp) {
      if (!Game.State.data.running) return;

      const rawDt = (timestamp - this._lastTimestamp) / 1000;
      this._lastTimestamp = timestamp;
      const frameDt = Math.min(Math.max(rawDt, 0), MAX_FRAME_DT);

      // Update smoothed FPS readout
      this._fpsSamples += 1;
      this._fpsTimer += rawDt;
      if (this._fpsTimer >= 0.5) {
        Game.State.data.fps = Math.round(this._fpsSamples / this._fpsTimer);
        this._fpsSamples = 0;
        this._fpsTimer = 0;
      }

      this._accumulator += frameDt;
      while (this._accumulator >= FIXED_DT) {
        this._update(FIXED_DT);
        this._accumulator -= FIXED_DT;
      }

      Game.State.data.frameCount += 1;
      Game.Renderer.render(Game.State.data);
      if (typeof Game.onFrame === "function") {
        Game.onFrame(Game.State.data);
      }

      Game.Input.endFrame();
      this._rafId = requestAnimationFrame((ts) => this._tick(ts));
    },

    setLevel(level) {
      const clamped = Math.max(1, Math.min(3, level));
      Game.State.data.level = clamped;
      if (Game.TheodoliteSystem) {
        Game.TheodoliteSystem.loadLevel(clamped);
      }
    },

    _update(dt) {
      const state = Game.State.data;
      const input = Game.Input;

      // Allow quick level preview across all three lab sectors (keys 1, 2, 3)
      if (input.wasPressed("Digit1")) this.setLevel(1);
      if (input.wasPressed("Digit2")) this.setLevel(2);
      if (input.wasPressed("Digit3")) this.setLevel(3);

      // Global shortcut handling
      if (state.mode === STATES.MENU) {
        if (input.wasPressed("Enter") || input.wasPressed("Space")) {
          this.startGame();
        }
        state.time += dt;
        state.reticle.angle += dt * 0.35;
        return;
      }

      if (input.wasPressed("KeyP") || input.wasPressed("Escape")) {
        this.togglePause();
        return;
      }

      if (state.mode !== STATES.PLAYING) {
        return;
      }

      // Active gameplay update
      state.time += dt;
      state.reticle.angle += dt * 0.8;

      if (Game.TheodoliteSystem) {
        Game.TheodoliteSystem.update(dt, input, state.level);
      }

      if (input.pointer.inside) {
        state.reticle.x += (input.pointer.x - state.reticle.x) * Math.min(1, dt * 14);
        state.reticle.y += (input.pointer.y - state.reticle.y) * Math.min(1, dt * 14);
      }

      // Keep reticle inside logical bounds
      state.reticle.x = Math.max(40, Math.min(Game.Config.LOGICAL_WIDTH - 40, state.reticle.x));
      state.reticle.y = Math.max(40, Math.min(Game.Config.LOGICAL_HEIGHT - 40, state.reticle.y));
    },
  };

  Game.Engine = Engine;
})(window);
