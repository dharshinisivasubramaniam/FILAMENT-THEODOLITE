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
    const hudObjective = document.getElementById("hud-objective");
    const hudTemp = document.getElementById("hud-temp");
    const hudScore = document.getElementById("hud-score");
    const hudEnergyPct = document.getElementById("hud-energy-pct");
    const hudEnergyBar = document.getElementById("hud-energy-bar");
    const hudMoves = document.getElementById("hud-moves");
    const hudFps = document.getElementById("hud-fps");
    const hudBtnPause = document.getElementById("hud-btn-pause");
    const hudBtnRestart = document.getElementById("hud-btn-restart");
    const hudBtnHelp = document.getElementById("hud-btn-help");

    const overlayLoading = document.getElementById("overlay-loading");
    const overlayMenu = document.getElementById("overlay-menu");
    const overlayPaused = document.getElementById("overlay-paused");
    const overlayLevelComplete = document.getElementById("overlay-level-complete");
    const overlayGameOver = document.getElementById("overlay-gameover");
    const loadingBar = document.getElementById("loading-bar");
    const loadingStatus = document.getElementById("loading-status");

    const btnStart = document.getElementById("btn-start");
    const btnLevels = document.getElementById("btn-levels");
    const btnInstructions = document.getElementById("btn-instructions");
    const btnSettings = document.getElementById("btn-settings");
    const btnExit = document.getElementById("btn-exit");
    const btnResume = document.getElementById("btn-resume");
    const btnRestart = document.getElementById("btn-restart");
    const btnMenu = document.getElementById("btn-menu");
    const btnRetry = document.getElementById("btn-retry");
    const btnFailMenu = document.getElementById("btn-fail-menu");
    const btnNextLevel = document.getElementById("btn-next-level");
    const btnCompleteRetry = document.getElementById("btn-complete-retry");
    const btnCompleteMenu = document.getElementById("btn-complete-menu");
    const levelButtons = Array.from(document.querySelectorAll(".lvl-btn"));

    // const subModals = {
    //   levels: document.getElementById("overlay-levels"),
    //   instructions: document.getElementById("overlay-instructions"),
    //   settings: document.getElementById("overlay-settings"),
    //   exit: document.getElementById("overlay-exit"),
    // };

    const settingVolume = document.getElementById("setting-volume");
    const settingSfx = document.getElementById("setting-sfx");
    const settingGlow = document.getElementById("setting-glow");

    function closeAllSubModals() {
      Object.values(subModals).forEach((el) => {
        if (el) el.classList.add("hidden");
      });
    }

    function openSubModal(key) {
      closeAllSubModals();
      if (subModals[key]) {
        subModals[key].classList.remove("hidden");
      }
    }

    function syncLevelButtons(activeLevel) {
      levelButtons.forEach((btn) => {
        const lvl = Number(btn.dataset.level);
        btn.classList.toggle("active", lvl === activeLevel);
      });
      document.querySelectorAll("[data-select-level]").forEach((card) => {
        const lvl = Number(card.dataset.selectLevel);
        const unlocked = !Game.Progress || Game.Progress.isUnlocked(lvl);
        card.classList.toggle("locked", !unlocked);
        card.disabled = !unlocked;
      });
    }

    // Sync UI overlays whenever game state changes
    Game.onStateChange = (mode) => {
      closeAllSubModals();
      overlayLoading.classList.toggle("hidden", mode !== STATES.LOADING);
      overlayMenu.classList.toggle("hidden", mode !== STATES.MENU);
      overlayPaused.classList.toggle("hidden", mode !== STATES.PAUSED);
      overlayLevelComplete.classList.toggle("hidden", mode !== STATES.LEVEL_COMPLETE);
      overlayGameOver.classList.toggle("hidden", mode !== STATES.GAME_OVER);
      hud.classList.toggle("hidden", mode !== STATES.PLAYING && mode !== STATES.PAUSED);
      hudState.textContent = mode;
      syncLevelButtons(Game.State.data.level);

      if (mode === STATES.LEVEL_COMPLETE) {
        if (Game.Audio) Game.Audio.playVictory();
        if (Game.lastCompletion) {
          const c = Game.lastCompletion;
          document.getElementById("stat-align").textContent = `+${c.alignmentScore}`;
          document.getElementById("stat-energy").textContent = `+${c.energyBonus}`;
          document.getElementById("stat-thermal").textContent = `+${c.thermalBonus}`;
          document.getElementById("stat-moves").textContent = `+${c.moveBonus}`;
          document.getElementById("stat-total").textContent = String(c.total);
          document.getElementById("stat-best").textContent = c.isNewBest
            ? `${c.best} ★ NEW`
            : String(c.best);
        }
      } else if (mode === STATES.GAME_OVER) {
        if (Game.Audio) Game.Audio.playFail();
        const titleEl = document.getElementById("gameover-title");
        const msgEl = document.getElementById("gameover-msg");
        const energyOut =
          Game.State.data.resources && Game.State.data.resources.energy <= 0;
        if (titleEl && msgEl) {
          if (energyOut) {
            titleEl.textContent = "ENERGY DEPLETED";
            msgEl.textContent =
              "Laboratory energy reserves reached zero. Align targets more efficiently to preserve power.";
          } else {
            titleEl.textContent = "ANODE OVERHEAT";
            msgEl.textContent =
              "A glass anode exceeded its safe thermal threshold. Redirect or pause the laser beam to prevent failure.";
          }
        }
      }
    };

    // Update lightweight HUD values on each frame
    Game.onFrame = (state) => {
      if (state.mode === STATES.PLAYING || state.mode === STATES.PAUSED) {
        hudState.textContent = `L${state.level}`;
        hudScore.textContent = String(state.score);
        hudFps.textContent = String(state.fps);

        if (Game.TheodoliteSystem) {
          const ts = Game.TheodoliteSystem;
          hudObjective.textContent = `${ts.alignedCount} / ${ts.targets.length}`;
          const maxTemp = ts.targets.reduce((m, t) => Math.max(m, t.temp || 0), 0);
          const rounded = Math.round(maxTemp);
          hudTemp.textContent = `${rounded}°`;
          hudTemp.style.color =
            rounded >= 70 ? "#ff4d6d" : rounded >= 40 ? "#ffb020" : "#38f9d7";
        }

        if (state.resources) {
          const pct = Math.max(0, Math.round((state.resources.energy / state.resources.maxEnergy) * 100));
          hudEnergyPct.textContent = `${pct}%`;
          hudEnergyBar.style.width = `${pct}%`;
          hudEnergyBar.style.backgroundColor =
            pct <= 25 ? "#ff4d6d" : pct <= 50 ? "#ffb020" : "#38f9d7";
          hudMoves.textContent = `${state.resources.adjustments}/${state.resources.maxAdjustments}`;
        }
        syncLevelButtons(state.level);
      }
    };

    // Main menu & sub-modal bindings
    btnStart.addEventListener("click", () => {
      if (Game.Audio) {
        Game.Audio.startAmbience();
        Game.Audio.playClick();
      }
      Game.Engine.startGame();
    });
    btnLevels.addEventListener("click", () => openSubModal("levels"));
    btnInstructions.addEventListener("click", () => openSubModal("instructions"));
    btnSettings.addEventListener("click", () => openSubModal("settings"));
    btnExit.addEventListener("click", () => openSubModal("exit"));

    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => closeAllSubModals());
    });

    document.querySelectorAll("[data-select-level]").forEach((card) => {
      card.addEventListener("click", () => {
        const lvl = Number(card.dataset.selectLevel);
        Game.Engine.setLevel(lvl);
        Game.Engine.startGame();
      });
    });

    settingVolume.addEventListener("input", () => {
      Game.State.data.settings.volume = Number(settingVolume.value) / 100;
      if (Game.Audio) Game.Audio.syncVolume();
    });
    settingSfx.addEventListener("change", () => {
      Game.State.data.settings.sfx = settingSfx.checked;
      if (Game.Audio) Game.Audio.syncVolume();
    });
    settingGlow.addEventListener("change", () => {
      Game.State.data.settings.glow = settingGlow.checked;
    });

    // Pause, Game Over & HUD bindings
    btnResume.addEventListener("click", () => Game.Engine.togglePause());
    btnRestart.addEventListener("click", () => Game.Engine.startGame());
    btnMenu.addEventListener("click", () => Game.Engine.returnToMenu());
    hudBtnPause.addEventListener("click", () => Game.Engine.togglePause());
    hudBtnRestart.addEventListener("click", () => Game.Engine.startGame());
    hudBtnHelp.addEventListener("click", () => openSubModal("instructions"));
    btnRetry.addEventListener("click", () => Game.Engine.startGame());
    btnFailMenu.addEventListener("click", () => Game.Engine.returnToMenu());
    btnNextLevel.addEventListener("click", () => {
      const next = Game.State.data.level < 3 ? Game.State.data.level + 1 : 1;
      Game.Engine.setLevel(next);
      Game.Engine.startGame();
    });
    btnCompleteRetry.addEventListener("click", () => Game.Engine.startGame());
    btnCompleteMenu.addEventListener("click", () => Game.Engine.returnToMenu());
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
