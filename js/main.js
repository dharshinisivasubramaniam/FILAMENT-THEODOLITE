/* ============================================================
   main.js — Application Entry Point & UI Wiring
   ============================================================ */

(function (global) {
  "use strict";

  const Game = (global.Game = global.Game || {});
  const { STATES } = Game.Config;

  function boot() {
    const canvas = document.getElementById("game-canvas");
    const hud = document.getElementById("hud");
    const hudState = document.getElementById("hud-state");
    const hudScore = document.getElementById("hud-score");
    const hudFps = document.getElementById("hud-fps");

    const overlayLoading = document.getElementById("overlay-loading");
    const overlayMenu = document.getElementById("overlay-menu");
    const overlayPaused = document.getElementById("overlay-paused");
    const loadingBar = document.getElementById("loading-bar");
    const loadingStatus = document.getElementById("loading-status");

    const btnStart = document.getElementById("btn-start");
    const btnResume = document.getElementById("btn-resume");
    const btnRestart = document.getElementById("btn-restart");
    const btnMenu = document.getElementById("btn-menu");
    const levelButtons = Array.from(document.querySelectorAll(".lvl-btn"));

    function syncLevelButtons(activeLevel) {
      levelButtons.forEach((btn) => {
        const lvl = Number(btn.dataset.level);
        btn.classList.toggle("active", lvl === activeLevel);
      });
    }

    // Sync UI overlays whenever game state changes
    Game.onStateChange = (mode) => {
      overlayLoading.classList.toggle("hidden", mode !== STATES.LOADING);
      overlayMenu.classList.toggle("hidden", mode !== STATES.MENU);
      overlayPaused.classList.toggle("hidden", mode !== STATES.PAUSED);
      hud.classList.toggle("hidden", mode !== STATES.PLAYING && mode !== STATES.PAUSED);
      hudState.textContent = mode;
    };

    // Update lightweight HUD values on each frame
    Game.onFrame = (state) => {
      if (state.mode === STATES.PLAYING || state.mode === STATES.PAUSED) {
        hudScore.textContent = String(state.score);
        hudFps.textContent = String(state.fps);
        syncLevelButtons(state.level);
      }
    };

    // Button bindings
    btnStart.addEventListener("click", () => Game.Engine.startGame());
    btnResume.addEventListener("click", () => Game.Engine.togglePause());
    btnRestart.addEventListener("click", () => Game.Engine.startGame());
    btnMenu.addEventListener("click", () => Game.Engine.returnToMenu());
    levelButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        Game.Engine.setLevel(Number(btn.dataset.level));
      });
    });

    // Initialize engine & assets
    Game.Engine.init(canvas, {
      onLoadProgress(progress) {
        const pct = Math.round(progress * 100);
        loadingBar.style.width = `${pct}%`;
        loadingStatus.textContent = `${pct}%`;
      },
    });
  }

  document.addEventListener("DOMContentLoaded", boot);
})(window);
