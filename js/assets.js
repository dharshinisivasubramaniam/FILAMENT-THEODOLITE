/* ============================================================
   assets.js — Organized Asset Manager (Images, Audio, Fallbacks)
   ============================================================ */

(function (global) {
  "use strict";

  const Game = (global.Game = global.Game || {});

  const Assets = {
    images: new Map(),
    audio: new Map(),
    total: 0,
    loaded: 0,
    errors: [],

    /**
     * Load all assets declared in a manifest.
     * @param {{ images?: Array<{id:string,src:string}>, audio?: Array<{id:string,src:string}> }} manifest
     * @param {(progress: number) => void} [onProgress]
     * @returns {Promise<{ loaded: number, total: number, errors: string[] }>}
     */
    loadAll(manifest, onProgress) {
      const imageList = (manifest && manifest.images) || [];
      const audioList = (manifest && manifest.audio) || [];
      this.total = imageList.length + audioList.length;
      this.loaded = 0;
      this.errors = [];

      const report = () => {
        const progress = this.total === 0 ? 1 : this.loaded / this.total;
        if (typeof onProgress === "function") {
          onProgress(progress);
        }
      };

      if (this.total === 0) {
        report();
        return Promise.resolve({ loaded: 0, total: 0, errors: [] });
      }

      const tasks = [];

      imageList.forEach((entry) => {
        tasks.push(
          this.loadImage(entry.id, entry.src)
            .catch((err) => this.errors.push(err.message))
            .finally(() => {
              this.loaded += 1;
              report();
            })
        );
      });

      audioList.forEach((entry) => {
        tasks.push(
          this.loadAudio(entry.id, entry.src)
            .catch((err) => this.errors.push(err.message))
            .finally(() => {
              this.loaded += 1;
              report();
            })
        );
      });

      return Promise.all(tasks).then(() => ({
        loaded: this.loaded,
        total: this.total,
        errors: this.errors.slice(),
      }));
    },

    loadImage(id, src) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          this.images.set(id, img);
          resolve(img);
        };
        img.onerror = () => reject(new Error(`Failed to load image "${id}" from ${src}`));
        img.src = src;
      });
    },

    loadAudio(id, src) {
      return new Promise((resolve, reject) => {
        const audio = new Audio();
        audio.preload = "auto";
        const onReady = () => {
          cleanup();
          this.audio.set(id, audio);
          resolve(audio);
        };
        const onError = () => {
          cleanup();
          reject(new Error(`Failed to load audio "${id}" from ${src}`));
        };
        const cleanup = () => {
          audio.removeEventListener("canplaythrough", onReady);
          audio.removeEventListener("error", onError);
        };
        audio.addEventListener("canplaythrough", onReady, { once: true });
        audio.addEventListener("error", onError, { once: true });
        audio.src = src;
      });
    },

    getImage(id) {
      return this.images.get(id) || null;
    },

    getAudio(id) {
      return this.audio.get(id) || null;
    },

    playSound(id, volume = 0.6) {
      const base = this.audio.get(id);
      if (!base) return;
      const clone = base.cloneNode();
      clone.volume = Math.max(0, Math.min(1, volume));
      clone.play().catch(() => {
        // Ignore autoplay restrictions before first user gesture.
      });
    },
  };

  Game.Assets = Assets;
})(window);
