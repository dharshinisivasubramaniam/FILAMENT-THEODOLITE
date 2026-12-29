/* ============================================================
   progress.js — Scoring, Level Unlocking & localStorage Persistence
   ============================================================ */

(function (global) {
  "use strict";

  const Game = (global.Game = global.Game || {});
  const STORAGE_KEY = "filament_theodolite_progress_v1";

  const DEFAULT_DATA = {
    unlockedLevel: 1,
    bestScores: { 1: 0, 2: 0, 3: 0 },
  };

  const Progress = {
    data: { unlockedLevel: 1, bestScores: { 1: 0, 2: 0, 3: 0 } },

    load() {
      try {
        const raw = global.localStorage.getItem(STORAGE_KEY);
        if (!raw) return this.data;
        const parsed = JSON.parse(raw);
        this.data = {
          unlockedLevel: Math.max(1, Math.min(3, Number(parsed.unlockedLevel) || 1)),
          bestScores: {
            1: Number(parsed.bestScores && parsed.bestScores[1]) || 0,
            2: Number(parsed.bestScores && parsed.bestScores[2]) || 0,
            3: Number(parsed.bestScores && parsed.bestScores[3]) || 0,
          },
        };
      } catch (e) {
        this.data = { ...DEFAULT_DATA, bestScores: { ...DEFAULT_DATA.bestScores } };
      }
      return this.data;
    },

    save() {
      try {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      } catch (e) {
        // Ignore storage quota or private browsing errors
      }
    },

    isUnlocked(level) {
      return level <= this.data.unlockedLevel;
    },

    getBestScore(level) {
      return this.data.bestScores[level] || 0;
    },

    /** Compute detailed sector performance score and persist best score / unlock. */
    recordCompletion(level, stats) {
      const alignmentScore = (stats.aligned || 0) * 250;
      const energyRatio = stats.maxEnergy > 0 ? stats.energy / stats.maxEnergy : 0;
      const energyBonus = Math.round(Math.max(0, energyRatio) * 300);
      const thermalBonus = Math.round(Math.max(0, 1 - (stats.peakTempRatio || 0)) * 250);
      const moveBonus = Math.max(0, stats.movesLeft || 0) * 25;
      const total = alignmentScore + energyBonus + thermalBonus + moveBonus;

      const prevBest = this.getBestScore(level);
      const isNewBest = total > prevBest;
      if (isNewBest) {
        this.data.bestScores[level] = total;
      }

      if (level < 3 && this.data.unlockedLevel < level + 1) {
        this.data.unlockedLevel = level + 1;
      }

      this.save();
      return {
        alignmentScore,
        energyBonus,
        thermalBonus,
        moveBonus,
        total,
        best: this.data.bestScores[level],
        isNewBest,
        unlockedLevel: this.data.unlockedLevel,
      };
    },
  };

  Progress.load();
  Game.Progress = Progress;
})(window);
