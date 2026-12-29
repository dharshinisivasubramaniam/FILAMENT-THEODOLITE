/* ============================================================
   theodolite.js — Interactive Theodolite Controls & Validation
   Supports mouse + keyboard selection, rotation, positioning,
   placement boundary visualization, and invalid-drop prevention.
   ============================================================ */

(function (global) {
  "use strict";

  const Game = (global.Game = global.Game || {});
  const { COLORS, LOGICAL_WIDTH, LOGICAL_HEIGHT } = Game.Config;

  const EDGE_MARGIN = 26;
  const MIN_SPACING = 62;
  const HIT_RADIUS = 38;
  const MOVE_SPEED = 240;
  const ROTATE_SPEED = 1.9;

  const TheodoliteSystem = {
    units: [],
    selectedIndex: 0,
    dragging: false,
    dragOffset: { x: 0, y: 0 },
    lastValid: { x: 0, y: 0 },
    dragValid: true,
    feedback: { text: "", color: COLORS.cyan, timer: 0 },

    /** Populate interactive theodolites from the active level layout. */
    loadLevel(level) {
      const layout = Game.Environment ? Game.Environment.getLayout(level) : { theodolites: [] };
      this.units = (layout.theodolites || []).map((t, i) => ({
        id: i + 1,
        x: t.x,
        y: t.y,
        angle: t.angle,
        scale: t.scale || 1,
      }));
      this.selectedIndex = this.units.length > 0 ? 0 : -1;
      this.dragging = false;
      this.dragValid = true;
      this.setFeedback(`SECTOR ${level} READY`, COLORS.cyan, 1.2);
    },

    getSelected() {
      if (this.selectedIndex < 0 || this.selectedIndex >= this.units.length) return null;
      return this.units[this.selectedIndex];
    },

    setFeedback(text, color = COLORS.cyan, duration = 0.9) {
      this.feedback.text = text;
      this.feedback.color = color;
      this.feedback.timer = duration;
    },

    /** Check whether (x, y) rests safely on a laboratory platform without overlapping others. */
    validatePlacement(x, y, ignoreIndex, level) {
      if (x < EDGE_MARGIN || x > LOGICAL_WIDTH - EDGE_MARGIN || y < 80 || y > LOGICAL_HEIGHT - 20) {
        return { valid: false, snappedY: y, reason: "OUT OF BOUNDS" };
      }

      const layout = Game.Environment.getLayout(level);
      const platforms = layout.platforms || [];
      let matchedPlatform = null;

      for (let i = 0; i < platforms.length; i++) {
        const p = platforms[i];
        const withinX = x >= p.x + EDGE_MARGIN && x <= p.x + p.w - EDGE_MARGIN;
        const nearTop = Math.abs(y - p.y) <= 44;
        if (withinX && nearTop) {
          matchedPlatform = p;
          break;
        }
      }

      if (!matchedPlatform) {
        return { valid: false, snappedY: y, reason: "NO PLATFORM" };
      }

      for (let i = 0; i < this.units.length; i++) {
        if (i === ignoreIndex) continue;
        const other = this.units[i];
        const dist = Math.hypot(x - other.x, matchedPlatform.y - other.y);
        if (dist < MIN_SPACING) {
          return { valid: false, snappedY: matchedPlatform.y, reason: "TOO CLOSE" };
        }
      }

      return { valid: true, snappedY: matchedPlatform.y, reason: "VALID" };
    },

    findUnitAt(px, py) {
      for (let i = this.units.length - 1; i >= 0; i--) {
        const u = this.units[i];
        // Center hit area on the tripod/optical rig
        const dist = Math.hypot(px - u.x, py - (u.y - 26));
        if (dist <= HIT_RADIUS) return i;
      }
      return -1;
    },

    cycleSelection() {
      if (this.units.length === 0) return;
      this.selectedIndex = (this.selectedIndex + 1) % this.units.length;
      const u = this.getSelected();
      this.setFeedback(`THEODOLITE #${u.id} SELECTED`, COLORS.cyan, 1.0);
    },

    update(dt, input, level) {
      if (this.feedback.timer > 0) {
        this.feedback.timer = Math.max(0, this.feedback.timer - dt);
      }

      if (this.units.length === 0) return;

      // Keyboard selection cycling (Tab or N)
      if (input.wasPressed("Tab") || input.wasPressed("KeyN")) {
        this.cycleSelection();
      }

      // Mouse pointer press: select & start drag
      if (input.pointer.justPressed) {
        const hit = this.findUnitAt(input.pointer.x, input.pointer.y);
        if (hit !== -1) {
          this.selectedIndex = hit;
          const u = this.units[hit];
          this.dragging = true;
          this.dragValid = true;
          this.lastValid = { x: u.x, y: u.y };
          this.dragOffset = { x: u.x - input.pointer.x, y: u.y - input.pointer.y };
          this.setFeedback(`MOVING #${u.id}`, COLORS.amber, 0.7);
        }
      }

      // Mouse drag repositioning
      if (this.dragging && input.pointer.down) {
        const u = this.getSelected();
        if (u) {
          const targetX = input.pointer.x + this.dragOffset.x;
          const targetY = input.pointer.y + this.dragOffset.y;
          const check = this.validatePlacement(targetX, targetY, this.selectedIndex, level);
          this.dragValid = check.valid;
          u.x = targetX;
          u.y = check.valid ? check.snappedY : targetY;
          if (!check.valid) {
            this.setFeedback(check.reason, "#ff5c77", 0.25);
          }
        }
      }

      // Mouse release: commit valid placement or revert invalid drop
      if (this.dragging && input.pointer.justReleased) {
        const u = this.getSelected();
        if (u) {
          const check = this.validatePlacement(u.x, u.y, this.selectedIndex, level);
          if (check.valid) {
            u.y = check.snappedY;
            this.setFeedback(`PLACED #${u.id}`, COLORS.cyan, 0.9);
          } else {
            u.x = this.lastValid.x;
            u.y = this.lastValid.y;
            this.setFeedback("INVALID PLACEMENT — REVERTED", "#ff5c77", 1.3);
          }
        }
        this.dragging = false;
        this.dragValid = true;
      }

      // Keyboard movement & rotation for selected unit
      const selected = this.getSelected();
      if (!selected || this.dragging) return;

      const precision = input.isDown("ShiftLeft") || input.isDown("ShiftRight") ? 0.35 : 1;

      let dx = 0;
      if (input.isDown("ArrowLeft") || input.isDown("KeyA")) dx -= 1;
      if (input.isDown("ArrowRight") || input.isDown("KeyD")) dx += 1;

      if (dx !== 0) {
        const candX = selected.x + dx * MOVE_SPEED * precision * dt;
        const check = this.validatePlacement(candX, selected.y, this.selectedIndex, level);
        if (check.valid) {
          selected.x = candX;
          selected.y = check.snappedY;
        } else {
          this.setFeedback(check.reason, "#ff5c77", 0.35);
        }
      }

      let rot = 0;
      if (input.isDown("KeyQ")) rot -= 1;
      if (input.isDown("KeyE")) rot += 1;
      if (input.pointer.wheelDelta !== 0) {
        rot += input.pointer.wheelDelta * 3.2;
      }

      if (rot !== 0) {
        selected.angle += rot * ROTATE_SPEED * precision * dt;
      }
    },

    render(ctx, state) {
      const level = state.level || 1;
      const theme = Game.Environment.getTheme(level);
      const t = state.time || 0;

      // Highlight valid platform placement zones while dragging
      if (this.dragging) {
        const platforms = Game.Environment.getLayout(level).platforms || [];
        ctx.save();
        platforms.forEach((p) => {
          const zx = p.x + EDGE_MARGIN;
          const zw = Math.max(0, p.w - EDGE_MARGIN * 2);
          ctx.fillStyle = "rgba(56, 249, 215, 0.12)";
          ctx.strokeStyle = "rgba(56, 249, 215, 0.65)";
          ctx.setLineDash([8, 6]);
          ctx.lineWidth = 2;
          ctx.fillRect(zx, p.y - 44, zw, 44);
          ctx.strokeRect(zx, p.y - 44, zw, 44);
        });
        ctx.restore();
      }

      // Render interactive theodolites
      this.units.forEach((u, idx) => {
        const isSelected = idx === this.selectedIndex;
        Game.Environment.drawTheodolite(ctx, u, theme, t + idx * 0.7);

        if (isSelected) {
          const validState = this.dragging ? this.dragValid : true;
          const ringColor = validState ? COLORS.cyan : "#ff5c77";

          ctx.save();
          ctx.translate(u.x, u.y - 26);

          // Selection boundary ring
          const pulse = 1 + Math.sin(t * 4) * 0.05;
          ctx.strokeStyle = ringColor;
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.arc(0, 0, HIT_RADIUS * pulse, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          // Angle readout pill
          const deg = Math.round(((u.angle * 180) / Math.PI) % 360);
          const label = `#${u.id} · ${deg}°`;
          ctx.font = "bold 11px ui-monospace, Consolas, monospace";
          const tw = ctx.measureText(label).width;
          ctx.fillStyle = "rgba(7, 12, 22, 0.85)";
          ctx.strokeStyle = ringColor;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(-tw / 2 - 7, -HIT_RADIUS - 26, tw + 14, 18, 4);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = ringColor;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(label, 0, -HIT_RADIUS - 17);
          ctx.restore();
        }
      });

      // Interaction feedback toast at bottom-center of logical stage
      if (this.feedback.timer > 0 && this.feedback.text) {
        const alpha = Math.min(1, this.feedback.timer * 2);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = "bold 13px ui-monospace, Consolas, monospace";
        const tw = ctx.measureText(this.feedback.text).width;
        const bx = LOGICAL_WIDTH / 2 - tw / 2 - 14;
        const by = LOGICAL_HEIGHT - 56;
        ctx.fillStyle = "rgba(7, 12, 22, 0.86)";
        ctx.strokeStyle = this.feedback.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(bx, by, tw + 28, 28, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = this.feedback.color;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(this.feedback.text, LOGICAL_WIDTH / 2, by + 14);
        ctx.restore();
      }
    },
  };

  Game.TheodoliteSystem = TheodoliteSystem;
})(window);
