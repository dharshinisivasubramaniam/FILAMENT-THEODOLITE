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
  const BEAM_MAX_LEN = 1400;
  const MAX_BOUNCES = 4;
  const TARGET_RADIUS = 22;

  // Optical reflector mirrors per sector for laser bouncing
  const LEVEL_MIRRORS = {
    1: [],
    2: [
      { x: 410, y: 295, angle: 0.52, len: 92 },
      { x: 655, y: 235, angle: -0.25, len: 100 },
      { x: 940, y: 310, angle: -0.62, len: 92 },
    ],
    3: [
      { x: 380, y: 270, angle: 0.48, len: 94 },
      { x: 640, y: 320, angle: -0.18, len: 104 },
      { x: 920, y: 265, angle: -0.52, len: 94 },
    ],
  };

  // Angled bumper walls (reinforced reflective deflectors) & solid blocker walls
  const LEVEL_BUMPER_WALLS = {
    1: [
      // Single angled bumper centered over the chasm for beginner reflection
      { x: 640, y: 220, angle: 0.14, len: 150, kind: "bumper" },
    ],
    2: [
      { x: 540, y: 360, angle: -0.36, len: 112, kind: "bumper" },
      { x: 785, y: 280, angle: 0.34, len: 108, kind: "bumper" },
      { x: 345, y: 410, angle: 1.52, len: 105, kind: "solid" },
      { x: 960, y: 390, angle: 1.48, len: 92, kind: "solid" },
    ],
    3: [
      { x: 495, y: 215, angle: 0.28, len: 118, kind: "bumper" },
      { x: 790, y: 365, angle: -0.32, len: 118, kind: "bumper" },
      { x: 1020, y: 350, angle: 1.44, len: 115, kind: "solid" },
      { x: 560, y: 405, angle: 1.52, len: 96, kind: "solid" },
    ],
  };

  function clampAngle(angle, min, max) {
    return Math.max(min, Math.min(max, angle));
  }

  // Delegate geometric intersections to Game.Collision when loaded
  function rayCircleIntersect(ox, oy, dx, dy, cx, cy, r) {
    return Game.Collision.rayCircle(ox, oy, dx, dy, cx, cy, r);
  }

  function raySegmentIntersect(ox, oy, dx, dy, x1, y1, x2, y2) {
    return Game.Collision.raySegment(ox, oy, dx, dy, x1, y1, x2, y2);
  }

  function reflectVector(dx, dy, nx, ny) {
    return Game.Collision.reflect(dx, dy, nx, ny);
  }

  const TheodoliteSystem = {
    units: [],
    targets: [],
    mirrors: [],
    bumpers: [],
    beams: [],
    alignedCount: 0,
    selectedIndex: 0,
    dragging: false,
    dragOffset: { x: 0, y: 0 },
    lastValid: { x: 0, y: 0 },
    dragValid: true,
    feedback: { text: "", color: COLORS.cyan, timer: 0 },

    /** Populate interactive theodolites, mirrors & target anodes from the active level layout. */
    loadLevel(level) {
      const layout = Game.Environment ? Game.Environment.getLayout(level) : { theodolites: [], anodes: [] };
      this.units = (layout.theodolites || []).map((t, i) => {
        const base = t.angle;
        return {
          id: i + 1,
          x: t.x,
          y: t.y,
          angle: base,
          minAngle: base - 1.35,
          maxAngle: base + 1.35,
          scale: t.scale || 1,
        };
      });

      this.targets = (layout.anodes || []).map((a, i) => ({
        id: i + 1,
        x: a.x,
        y: a.y + a.h - 8,
        r: TARGET_RADIUS,
        hit: false,
        // Pre-warm Level 3 anodes for immediate thermal management pressure
        temp: level === 3 ? 18 + (i % 3) * 8 : 0,
        maxTemp: Game.Config.ANODE_HEAT.MAX_TEMP,
        overheated: false,
      }));

      this.mirrors = (LEVEL_MIRRORS[level] || []).map((m, i) => {
        const half = m.len / 2;
        const cos = Math.cos(m.angle);
        const sin = Math.sin(m.angle);
        return {
          id: i + 1,
          x: m.x,
          y: m.y,
          angle: m.angle,
          len: m.len,
          x1: m.x - cos * half,
          y1: m.y - sin * half,
          x2: m.x + cos * half,
          y2: m.y + sin * half,
          hit: false,
        };
      });

      this.bumpers = (LEVEL_BUMPER_WALLS[level] || []).map((w, i) => {
        const half = w.len / 2;
        const cos = Math.cos(w.angle);
        const sin = Math.sin(w.angle);
        return {
          id: i + 1,
          x: w.x,
          y: w.y,
          angle: w.angle,
          len: w.len,
          kind: w.kind || "bumper",
          x1: w.x - cos * half,
          y1: w.y - sin * half,
          x2: w.x + cos * half,
          y2: w.y + sin * half,
          hit: false,
        };
      });

      this.beams = [];
      this.alignedCount = 0;
      this.selectedIndex = this.units.length > 0 ? 0 : -1;
      this.dragging = false;
      this.dragValid = true;

      // Apply per-sector resource budget (generous on L1, tighter on L2 & L3)
      if (Game.State && Game.State.data && Game.State.data.resources) {
        const moveCap = level === 1 ? 14 : level === 2 ? 10 : 8;
        const energyCap = level === 1 ? 100 : level === 2 ? 85 : 75;
        Game.State.data.resources.maxAdjustments = moveCap;
        Game.State.data.resources.adjustments = moveCap;
        Game.State.data.resources.maxEnergy = energyCap;
        Game.State.data.resources.energy = energyCap;
      }

      this.recomputeBeams();
      this.setFeedback(`SECTOR ${level} READY`, COLORS.cyan, 1.2);
    },

    /** Cast multi-bounce laser trails from each theodolite using the law of reflection. */
    recomputeBeams() {
      this.targets.forEach((tgt) => {
        tgt.hit = false;
      });
      this.mirrors.forEach((m) => {
        m.hit = false;
      });
      this.bumpers.forEach((w) => {
        w.hit = false;
      });

      this.beams = this.units.map((u) => {
        let ox = u.x;
        let oy = u.y - 38;
        let dx = Math.cos(u.angle);
        let dy = Math.sin(u.angle);

        const points = [{ x: ox, y: oy }];
        const bounces = [];
        let hitTarget = null;

        for (let bounce = 0; bounce <= MAX_BOUNCES; bounce++) {
          let bestT = BEAM_MAX_LEN;
          let hitKind = "none";
          let hitMirror = null;
          let hitNormal = null;
          let localTarget = null;

          // Check targets
          this.targets.forEach((tgt) => {
            const dist = rayCircleIntersect(ox, oy, dx, dy, tgt.x, tgt.y, tgt.r);
            if (dist >= 0 && dist < bestT) {
              bestT = dist;
              hitKind = "target";
              localTarget = tgt;
            }
          });

          // Check mirrors
          this.mirrors.forEach((m) => {
            const res = raySegmentIntersect(ox, oy, dx, dy, m.x1, m.y1, m.x2, m.y2);
            if (res && res.t < bestT) {
              bestT = res.t;
              hitKind = "mirror";
              hitMirror = m;
              hitNormal = { nx: res.nx, ny: res.ny };
            }
          });

          // Check angled bumper walls (reflective) and solid blocker walls
          this.bumpers.forEach((w) => {
            const res = raySegmentIntersect(ox, oy, dx, dy, w.x1, w.y1, w.x2, w.y2);
            if (res && res.t < bestT) {
              bestT = res.t;
              hitKind = w.kind === "solid" ? "solid" : "bumper";
              hitMirror = w;
              hitNormal = { nx: res.nx, ny: res.ny };
            }
          });

          const ex = ox + dx * bestT;
          const ey = oy + dy * bestT;
          points.push({ x: ex, y: ey });

          if (hitKind === "target" && localTarget) {
            localTarget.hit = true;
            hitTarget = localTarget;
            break;
          }

          if (hitKind === "solid" && hitMirror) {
            hitMirror.hit = true;
            bounces.push({ x: ex, y: ey });
            break;
          }

          if ((hitKind === "mirror" || hitKind === "bumper") && hitMirror && hitNormal) {
            hitMirror.hit = true;
            bounces.push({ x: ex, y: ey });
            const refl = reflectVector(dx, dy, hitNormal.nx, hitNormal.ny);
            // Push slightly along the facing normal so beams never tunnel or self-hit the wall
            ox = ex + hitNormal.nx * 1.5;
            oy = ey + hitNormal.ny * 1.5;
            dx = refl.dx;
            dy = refl.dy;
            continue;
          }

          break;
        }

        return {
          unitId: u.id,
          points,
          bounces,
          hit: Boolean(hitTarget),
          targetId: hitTarget ? hitTarget.id : null,
        };
      });

      const prevAligned = this.alignedCount;
      this.alignedCount = this.targets.filter((t) => t.hit).length;
      if (Game.State && Game.State.data) {
        Game.State.data.score = this.alignedCount * 100;
      }

      if (this.alignedCount > prevAligned) {
        this.setFeedback("TARGET LOCKED", "#38f9d7", 0.95);
      } else if (this.alignedCount < prevAligned) {
        this.setFeedback("ALIGNMENT LOST", "#ff9e1b", 0.75);
      }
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
          const res = Game.State.data.resources;
          if (res && res.adjustments <= 0) {
            this.setFeedback("NO ADJUSTMENTS LEFT", "#ff5c77", 1.1);
          } else {
            this.dragging = true;
            this.dragValid = true;
            this.lastValid = { x: u.x, y: u.y };
            this.dragOffset = { x: u.x - input.pointer.x, y: u.y - input.pointer.y };
            this.setFeedback(`MOVING #${u.id}`, COLORS.amber, 0.7);
          }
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
            const moved = Math.hypot(u.x - this.lastValid.x, check.snappedY - this.lastValid.y) > 4;
            u.y = check.snappedY;
            if (moved && Game.State.data.resources) {
              Game.State.data.resources.adjustments = Math.max(
                0,
                Game.State.data.resources.adjustments - 1
              );
            }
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
        const nextAngle = selected.angle + rot * ROTATE_SPEED * precision * dt;
        const clamped = clampAngle(nextAngle, selected.minAngle, selected.maxAngle);
        if (clamped !== nextAngle) {
          this.setFeedback("ROTATION LIMIT", COLORS.amber, 0.35);
        }
        selected.angle = clamped;
      }

      this.recomputeBeams();

      // Complete level when all sector targets are aligned
      if (this.targets.length > 0 && this.alignedCount === this.targets.length) {
        this.setFeedback("SECTOR ALIGNED — COMPLETE!", "#38f9d7", 2.0);
        if (Game.Progress) {
          const res = Game.State.data.resources || { energy: 0, maxEnergy: 100, adjustments: 0 };
          const peakRatio = this.targets.reduce(
            (m, tgt) => Math.max(m, tgt.temp / Math.max(1, tgt.maxTemp)),
            0
          );
          Game.lastCompletion = Game.Progress.recordCompletion(level, {
            aligned: this.alignedCount,
            energy: res.energy,
            maxEnergy: res.maxEnergy,
            peakTempRatio: peakRatio,
            movesLeft: res.adjustments,
          });
          Game.State.data.score = Game.lastCompletion.total;
        }
        if (Game.State && Game.Config.STATES) {
          Game.State.setMode(Game.Config.STATES.LEVEL_COMPLETE);
        }
        return;
      }

      // Update individual glass anode temperatures (generous on Level 1)
      const heatCfg = Game.Config.ANODE_HEAT;
      const heatScale = level === 1 ? 0.55 : level === 2 ? 0.85 : 1.0;
      let anyWarning = false;
      for (let i = 0; i < this.targets.length; i++) {
        const tgt = this.targets[i];
        if (tgt.hit) {
          tgt.temp = Math.min(tgt.maxTemp, tgt.temp + heatCfg.HEAT_RATE * heatScale * dt);
        } else {
          tgt.temp = Math.max(0, tgt.temp - heatCfg.COOL_RATE * dt);
        }

        const ratio = tgt.temp / tgt.maxTemp;
        if (ratio >= heatCfg.WARNING_RATIO && ratio < 1) {
          anyWarning = true;
        }
        if (ratio >= 1) {
          tgt.overheated = true;
          this.setFeedback(`ANODE #${tgt.id} OVERHEAT!`, "#ff4d6d", 2.0);
          if (Game.State && Game.Config.STATES) {
            Game.State.setMode(Game.Config.STATES.GAME_OVER);
          }
          break;
        }
      }

      if (anyWarning && this.feedback.timer <= 0.1) {
        this.setFeedback("THERMAL WARNING", "#ff7b00", 0.35);
      }

      // Continuous energy consumption tracking (generous on Level 1)
      const resCfg = Game.Config.RESOURCES;
      const drainScale = level === 1 ? 0.45 : level === 2 ? 0.8 : 1.0;
      const res = Game.State.data.resources;
      if (res) {
        const drain = (resCfg.BASE_DRAIN + this.alignedCount * resCfg.LOCK_DRAIN) * drainScale * dt;
        res.energy = Math.max(0, res.energy - drain);
        const ratio = res.energy / res.maxEnergy;
        if (ratio <= resCfg.LOW_ENERGY_RATIO && ratio > 0 && this.feedback.timer <= 0.1) {
          this.setFeedback("LOW ENERGY", "#ff9e1b", 0.35);
        } else if (res.energy <= 0) {
          this.setFeedback("ENERGY DEPLETED", "#ff4d6d", 1.6);
          if (Game.State && Game.Config.STATES) {
            Game.State.setMode(Game.Config.STATES.GAME_OVER);
          }
        }
      }
    },

    render(ctx, state) {
      const level = state.level || 1;
      const theme = Game.Environment.getTheme(level);
      const t = state.time || 0;

      // Render anode target receptors & live thermal gauges
      const warnRatio = Game.Config.ANODE_HEAT.WARNING_RATIO;
      this.targets.forEach((tgt) => {
        const ratio = tgt.temp / tgt.maxTemp;
        const isWarn = ratio >= warnRatio;
        const pulse = 1 + Math.sin(t * (isWarn ? 10 : 4.5) + tgt.id) * (isWarn ? 0.16 : 0.1);
        const col = isWarn ? "#ff4d6d" : tgt.hit ? COLORS.cyan : COLORS.amber;

        ctx.save();
        ctx.translate(tgt.x, tgt.y);

        // Outer halo
        ctx.strokeStyle = col;
        ctx.globalAlpha = tgt.hit || isWarn ? 0.92 : 0.45;
        ctx.lineWidth = tgt.hit || isWarn ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, tgt.r * pulse, 0, Math.PI * 2);
        ctx.stroke();

        // Inner core
        ctx.fillStyle = col;
        ctx.globalAlpha = tgt.hit || isWarn ? 0.85 : 0.25;
        ctx.shadowColor = col;
        ctx.shadowBlur = tgt.hit || isWarn ? 18 : 6;
        ctx.beginPath();
        ctx.arc(0, 0, tgt.hit ? 9 : 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Vertical temperature bar beside anode (shown when warm)
        if (tgt.temp > 1) {
          const bw = 6;
          const bh = 42;
          const bx = tgt.r + 8;
          const by = -bh / 2;
          ctx.globalAlpha = 0.9;
          ctx.fillStyle = "rgba(8, 12, 22, 0.85)";
          ctx.fillRect(bx, by, bw, bh);
          const fillH = bh * Math.min(1, ratio);
          ctx.fillStyle = isWarn ? "#ff4d6d" : ratio > 0.4 ? COLORS.amber : COLORS.cyan;
          ctx.fillRect(bx, by + (bh - fillH), bw, fillH);
          ctx.strokeStyle = isWarn ? "#ff4d6d" : "rgba(255,255,255,0.28)";
          ctx.lineWidth = 1;
          ctx.strokeRect(bx, by, bw, bh);

          if (isWarn) {
            ctx.font = "bold 10px ui-monospace, Consolas, monospace";
            ctx.fillStyle = "#ff4d6d";
            ctx.textAlign = "left";
            ctx.fillText(`${Math.round(tgt.temp)}°`, bx + 10, 3);
          }
        }
        ctx.restore();
      });

      // Render optical reflector mirrors
      this.mirrors.forEach((m) => {
        const col = m.hit ? COLORS.cyan : "#93c5fd";
        ctx.save();
        ctx.lineCap = "round";

        // Outer metallic frame
        ctx.strokeStyle = COLORS.metalLight;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(m.x1, m.y1);
        ctx.lineTo(m.x2, m.y2);
        ctx.stroke();

        // Reflective glass surface
        ctx.strokeStyle = col;
        ctx.lineWidth = 3.5;
        ctx.shadowColor = col;
        ctx.shadowBlur = m.hit ? 16 : 6;
        ctx.beginPath();
        ctx.moveTo(m.x1, m.y1);
        ctx.lineTo(m.x2, m.y2);
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.restore();
      });

      // Render angled bumper walls & solid blocker walls
      this.bumpers.forEach((w) => {
        const isSolid = w.kind === "solid";
        const stripCol = isSolid ? (w.hit ? "#ff5c77" : "#64748b") : w.hit ? COLORS.amber : "#a78bfa";

        ctx.save();
        ctx.lineCap = "butt";

        // Heavy reinforced housing
        ctx.strokeStyle = isSolid ? "#1e293b" : "#25334f";
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(w.x1, w.y1);
        ctx.lineTo(w.x2, w.y2);
        ctx.stroke();

        // Active bumper / bulkhead energy strip
        ctx.strokeStyle = stripCol;
        ctx.lineWidth = isSolid ? 3 : 4;
        ctx.shadowColor = stripCol;
        ctx.shadowBlur = w.hit ? 18 : 6;
        ctx.beginPath();
        ctx.moveTo(w.x1, w.y1);
        ctx.lineTo(w.x2, w.y2);
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.restore();
      });

      // Render continuous multi-bounce laser trails with reflection sparks
      this.beams.forEach((b) => {
        if (!b.points || b.points.length < 2) return;
        const beamColor = b.hit ? COLORS.cyan : "#ff9e1b";
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        // Soft outer beam trail glow
        ctx.strokeStyle = beamColor;
        ctx.globalAlpha = b.hit ? 0.42 : 0.24;
        ctx.lineWidth = b.hit ? 10 : 6;
        ctx.beginPath();
        ctx.moveTo(b.points[0].x, b.points[0].y);
        for (let i = 1; i < b.points.length; i++) {
          ctx.lineTo(b.points[i].x, b.points[i].y);
        }
        ctx.stroke();

        // Crisp inner core
        ctx.globalAlpha = b.hit ? 0.96 : 0.78;
        ctx.lineWidth = b.hit ? 2.8 : 1.9;
        ctx.beginPath();
        ctx.moveTo(b.points[0].x, b.points[0].y);
        for (let i = 1; i < b.points.length; i++) {
          ctx.lineTo(b.points[i].x, b.points[i].y);
        }
        ctx.stroke();

        // Reflection spark nodes at mirror bounce points
        b.bounces.forEach((pt) => {
          ctx.globalAlpha = 0.9;
          ctx.fillStyle = "#ffffff";
          ctx.shadowColor = beamColor;
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.shadowBlur = 0;
        ctx.restore();
      });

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

          // Rotation limit arc indicator
          ctx.strokeStyle = "rgba(255, 176, 32, 0.35)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, -12, HIT_RADIUS + 14, u.minAngle, u.maxAngle);
          ctx.stroke();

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

      // Top-center alignment status pill
      const statusText = `ALIGNED: ${this.alignedCount} / ${this.targets.length}`;
      const allLocked = this.targets.length > 0 && this.alignedCount === this.targets.length;
      const pillColor = allLocked ? COLORS.cyan : COLORS.amber;
      ctx.save();
      ctx.font = "bold 12px ui-monospace, Consolas, monospace";
      const sw = ctx.measureText(statusText).width;
      const sx = LOGICAL_WIDTH / 2 - sw / 2 - 14;
      ctx.fillStyle = "rgba(7, 12, 22, 0.82)";
      ctx.strokeStyle = pillColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(sx, 16, sw + 28, 26, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pillColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(statusText, LOGICAL_WIDTH / 2, 29);
      ctx.restore();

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
