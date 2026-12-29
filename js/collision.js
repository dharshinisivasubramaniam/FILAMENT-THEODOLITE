/* ============================================================
   collision.js — Reusable 2D Geometric Collision Module
   Provides accurate ray-circle, ray-segment, reflection, and
   AABB intersection routines for lasers, walls, anodes, and targets.
   ============================================================ */

(function (global) {
  "use strict";

  const Game = (global.Game = global.Game || {});

  const Collision = {
    /** Exact ray vs circle intersection. Returns distance t >= 0 or -1 on miss. */
    rayCircle(ox, oy, dx, dy, cx, cy, r) {
      const fx = ox - cx;
      const fy = oy - cy;
      const b = 2 * (fx * dx + fy * dy);
      const c = fx * fx + fy * fy - r * r;
      const disc = b * b - 4 * c;
      if (disc < 0) return -1;
      const t = (-b - Math.sqrt(disc)) / 2;
      return t >= 0 ? t : -1;
    },

    /**
     * Exact ray vs line-segment intersection.
     * Returns { t, nx, ny } with facing unit normal, or null on miss.
     */
    raySegment(ox, oy, dx, dy, x1, y1, x2, y2) {
      const sx = x2 - x1;
      const sy = y2 - y1;
      const denom = dx * sy - dy * sx;
      if (Math.abs(denom) < 1e-6) return null;

      const qx = x1 - ox;
      const qy = y1 - oy;
      const t = (qx * sy - qy * sx) / denom;
      const u = (qx * dy - qy * dx) / denom;

      if (t > 0.5 && u >= 0 && u <= 1) {
        const len = Math.hypot(sx, sy) || 1;
        let nx = -sy / len;
        let ny = sx / len;
        if (dx * nx + dy * ny > 0) {
          nx = -nx;
          ny = -ny;
        }
        return { t, nx, ny };
      }
      return null;
    },

    /** Law of reflection: r = d - 2(d · n)n */
    reflect(dx, dy, nx, ny) {
      const dot = dx * nx + dy * ny;
      return {
        dx: dx - 2 * dot * nx,
        dy: dy - 2 * dot * ny,
      };
    },

    /** Fast point-in-rectangle check. */
    pointInRect(px, py, rx, ry, rw, rh) {
      return px >= rx && px <= rx + rw && py >= ry && py <= ry + rh;
    },
  };

  Game.Collision = Collision;
})(window);
