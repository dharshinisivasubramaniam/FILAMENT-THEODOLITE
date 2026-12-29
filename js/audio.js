/* ============================================================
   audio.js — Procedural Web Audio Ambience & Interactive SFX
   Zero external audio files required; respects Settings toggles.
   ============================================================ */

(function (global) {
  "use strict";

  const Game = (global.Game = global.Game || {});

  const AudioSys = {
    ctx: null,
    ambienceGain: null,
    ambienceStarted: false,

    _ensureContext() {
      if (this.ctx) {
        if (this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }
        return this.ctx;
      }
      const Ctx = global.AudioContext || global.webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      return this.ctx;
    },

    _settings() {
      return (Game.State && Game.State.data && Game.State.data.settings) || {
        volume: 0.7,
        sfx: true,
      };
    },

    startAmbience() {
      const ctx = this._ensureContext();
      if (!ctx || this.ambienceStarted) return;
      this.ambienceStarted = true;

      const gain = ctx.createGain();
      gain.gain.value = 0.03 * this._settings().volume;
      this.ambienceGain = gain;

      const osc1 = ctx.createOscillator();
      osc1.type = "sine";
      osc1.frequency.value = 58; // subtle laboratory hum

      const osc2 = ctx.createOscillator();
      osc2.type = "triangle";
      osc2.frequency.value = 116;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 180;

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc1.start();
      osc2.start();
    },

    syncVolume() {
      if (!this.ambienceGain) return;
      const s = this._settings();
      this.ambienceGain.gain.value = s.sfx ? 0.03 * s.volume : 0;
    },

    _tone(freq, duration, type = "sine", vol = 0.12, slideTo = null) {
      const s = this._settings();
      if (!s.sfx || s.volume <= 0) return;
      const ctx = this._ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }

      gain.gain.setValueAtTime(vol * s.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    },

    playClick() {
      this._tone(520, 0.055, "triangle", 0.08, 360);
    },

    playLock() {
      this._tone(660, 0.12, "sine", 0.1, 990);
    },

    playVictory() {
      this._tone(523, 0.14, "triangle", 0.11, 659);
      setTimeout(() => this._tone(659, 0.18, "triangle", 0.11, 784), 120);
      setTimeout(() => this._tone(784, 0.28, "sine", 0.12, 1046), 260);
    },

    playFail() {
      this._tone(240, 0.3, "sawtooth", 0.09, 95);
    },
  };

  Game.Audio = AudioSys;
})(window);
