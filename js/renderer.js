/* ============================================================
   renderer.js — Responsive Canvas Sizing & Reusable Draw Helpers
   ============================================================ */

(function (global) {
  "use strict";

  const Game = (global.Game = global.Game || {});
  const { LOGICAL_WIDTH, LOGICAL_HEIGHT, COLORS } = Game.Config;

  const Renderer = {
    canvas: null,
    ctx: null,
    _onResizeBound: null,

    init(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this._onResizeBound = () => this.resize();
      window.addEventListener("resize", this._onResizeBound);
      this.resize();
    },

    destroy() {
      if (this._onResizeBound) {
        window.removeEventListener("resize", this._onResizeBound);
        this._onResizeBound = null;
      }
    },

    /** Resize canvas backing store with devicePixelRatio for crisp rendering. */
    resize() {
      if (!this.canvas) return;
      const parent = this.canvas.parentElement;
      const cssWidth = parent ? parent.clientWidth : window.innerWidth;
      const cssHeight = parent ? parent.clientHeight : window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.canvas.width = Math.max(1, Math.floor(cssWidth * dpr));
      this.canvas.height = Math.max(1, Math.floor(cssHeight * dpr));

      // Scale logical coordinate space to fit cleanly
      const scaleX = this.canvas.width / LOGICAL_WIDTH;
      const scaleY = this.canvas.height / LOGICAL_HEIGHT;
      const scale = Math.min(scaleX, scaleY);

      Game.State.data.viewport = {
        width: this.canvas.width,
        height: this.canvas.height,
        dpr,
        scale,
      };
    },

    /** Clear canvas and render a full frame in logical coordinates. */
    render(state) {
      const ctx = this.ctx;
      if (!ctx) return;

      const { width, height, scale } = state.viewport;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = COLORS.background;
      ctx.fillRect(0, 0, width, height);

      // Center logical 1280x720 stage
      const offsetX = (width - LOGICAL_WIDTH * scale) / 2;
      const offsetY = (height - LOGICAL_HEIGHT * scale) / 2;
      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      if (Game.Environment) {
        Game.Environment.renderBackground(ctx, state);
      } else {
        this.drawGrid(ctx);
      }

      if (Game.TheodoliteSystem) {
        Game.TheodoliteSystem.render(ctx, state);
      }

      this.drawReticle(ctx, state.reticle, state.time);

      if (Game.Environment) {
        Game.Environment.renderForeground(ctx, state);
      }
      this.drawCornerMarks(ctx);

      ctx.restore();
    },

    drawGrid(ctx, step = 64) {
      ctx.save();
      ctx.lineWidth = 1;

      for (let x = 0; x <= LOGICAL_WIDTH; x += step) {
        ctx.strokeStyle = x % (step * 4) === 0 ? COLORS.gridMajor : COLORS.gridLine;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, LOGICAL_HEIGHT);
        ctx.stroke();
      }

      for (let y = 0; y <= LOGICAL_HEIGHT; y += step) {
        ctx.strokeStyle = y % (step * 4) === 0 ? COLORS.gridMajor : COLORS.gridLine;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(LOGICAL_WIDTH, y);
        ctx.stroke();
      }

      ctx.restore();
    },

    drawReticle(ctx, reticle, time) {
      const pulse = 1 + Math.sin(time * 2.5) * 0.06;
      const r = reticle.radius * pulse;

      ctx.save();
      ctx.translate(reticle.x, reticle.y);
      ctx.rotate(reticle.angle);

      // Outer ring
      ctx.strokeStyle = COLORS.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      // Inner crosshair ticks
      ctx.strokeStyle = COLORS.amber;
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(r + 6, 0);
        ctx.lineTo(r + 16, 0);
        ctx.stroke();
      }

      // Center dot
      ctx.fillStyle = COLORS.accent;
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    },

    drawCornerMarks(ctx) {
      const pad = 20;
      const len = 24;
      ctx.save();
      ctx.strokeStyle = COLORS.accentSoft;
      ctx.lineWidth = 2;

      const corners = [
        [pad, pad, 1, 1],
        [LOGICAL_WIDTH - pad, pad, -1, 1],
        [pad, LOGICAL_HEIGHT - pad, 1, -1],
        [LOGICAL_WIDTH - pad, LOGICAL_HEIGHT - pad, -1, -1],
      ];

      corners.forEach(([x, y, dx, dy]) => {
        ctx.beginPath();
        ctx.moveTo(x + dx * len, y);
        ctx.lineTo(x, y);
        ctx.lineTo(x, y + dy * len);
        ctx.stroke();
      });

      ctx.restore();
    },
  };

  Game.Renderer = Renderer;
})(window);
