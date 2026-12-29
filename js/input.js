/* ============================================================
   input.js — Keyboard & Pointer Input Manager
   ============================================================ */

(function (global) {
  "use strict";

  const Game = (global.Game = global.Game || {});

  const Input = {
    keys: new Set(),
    justPressed: new Set(),
    pointer: {
      x: Game.Config.LOGICAL_WIDTH / 2,
      y: Game.Config.LOGICAL_HEIGHT / 2,
      down: false,
      justPressed: false,
      justReleased: false,
      inside: false,
      wheelDelta: 0,
    },
    _bound: false,
    _canvas: null,

    init(canvas) {
      if (this._bound) return;
      this._canvas = canvas;
      this._bound = true;

      window.addEventListener("keydown", this._onKeyDown);
      window.addEventListener("keyup", this._onKeyUp);
      window.addEventListener("blur", this._onBlur);

      if (canvas) {
        canvas.addEventListener("pointermove", this._onPointerMove);
        canvas.addEventListener("pointerdown", this._onPointerDown);
        canvas.addEventListener("pointerup", this._onPointerUp);
        canvas.addEventListener("pointerleave", this._onPointerLeave);
        canvas.addEventListener("wheel", this._onWheel, { passive: false });
      }
    },

    destroy() {
      if (!this._bound) return;
      this._bound = false;

      window.removeEventListener("keydown", this._onKeyDown);
      window.removeEventListener("keyup", this._onKeyUp);
      window.removeEventListener("blur", this._onBlur);

      if (this._canvas) {
        this._canvas.removeEventListener("pointermove", this._onPointerMove);
        this._canvas.removeEventListener("pointerdown", this._onPointerDown);
        this._canvas.removeEventListener("pointerup", this._onPointerUp);
        this._canvas.removeEventListener("pointerleave", this._onPointerLeave);
        this._canvas.removeEventListener("wheel", this._onWheel);
      }
    },

    /** Call at the end of each frame to clear one-shot key presses. */
    endFrame() {
      this.justPressed.clear();
      this.pointer.justPressed = false;
      this.pointer.justReleased = false;
      this.pointer.wheelDelta = 0;
    },

    isDown(code) {
      return this.keys.has(code);
    },

    wasPressed(code) {
      return this.justPressed.has(code);
    },

    _onKeyDown: (e) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "Tab"].includes(e.code)) {
        e.preventDefault();
      }
      if (!Input.keys.has(e.code)) {
        Input.justPressed.add(e.code);
      }
      Input.keys.add(e.code);
    },

    _onKeyUp: (e) => {
      Input.keys.delete(e.code);
    },

    _onBlur: () => {
      Input.keys.clear();
      Input.justPressed.clear();
      Input.pointer.down = false;
    },

    _updatePointerCoords(e) {
      if (!Input._canvas) return;
      const rect = Input._canvas.getBoundingClientRect();
      const normX = (e.clientX - rect.left) / Math.max(1, rect.width);
      const normY = (e.clientY - rect.top) / Math.max(1, rect.height);
      Input.pointer.x = normX * Game.Config.LOGICAL_WIDTH;
      Input.pointer.y = normY * Game.Config.LOGICAL_HEIGHT;
      Input.pointer.inside = true;
    },

    _onPointerMove: (e) => {
      Input._updatePointerCoords(e);
    },

    _onPointerDown: (e) => {
      Input._updatePointerCoords(e);
      if (!Input.pointer.down) {
        Input.pointer.justPressed = true;
      }
      Input.pointer.down = true;
    },

    _onPointerUp: () => {
      if (Input.pointer.down) {
        Input.pointer.justReleased = true;
      }
      Input.pointer.down = false;
    },

    _onPointerLeave: () => {
      Input.pointer.inside = false;
      Input.pointer.down = false;
    },

    _onWheel: (e) => {
      e.preventDefault();
      Input.pointer.wheelDelta += Math.sign(e.deltaY);
    },
  };

  Game.Input = Input;
})(window);
