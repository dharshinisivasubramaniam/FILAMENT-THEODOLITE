/* ============================================================
   environment.js — Futuristic Vacuum Tube Laboratory Renderer
   Draws deep chasms, tungsten-glow theodolite arrays, vacuum
   chambers, glass anodes, laboratory platforms, and ambient VFX
   consistently across all three levels.
   ============================================================ */

(function (global) {
  "use strict";

  const Game = (global.Game = global.Game || {});
  const { LOGICAL_WIDTH, LOGICAL_HEIGHT, COLORS, LEVEL_THEMES } = Game.Config;

  // Deterministic pseudo-random helper for consistent environmental detail
  function seededRandom(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  // Pre-generated atmospheric ion motes
  const MOTES = (() => {
    const rand = seededRandom(4207);
    const list = [];
    for (let i = 0; i < 42; i++) {
      list.push({
        x: rand() * LOGICAL_WIDTH,
        y: rand() * LOGICAL_HEIGHT,
        r: 1 + rand() * 2.1,
        speed: 10 + rand() * 24,
        phase: rand() * Math.PI * 2,
        kind: i % 3, // 0 = cyan, 1 = amber, 2 = purple
      });
    }
    return list;
  })();

  // Level-specific platform & apparatus layouts (all share the same rendering fidelity)
  const LEVEL_LAYOUTS = {
    1: {
      platforms: [
        { x: 0, y: 540, w: 300, h: 180, trim: "cyan" },
        { x: 380, y: 490, w: 220, h: 28, trim: "amber" },
        { x: 680, y: 450, w: 210, h: 28, trim: "cyan" },
        { x: 960, y: 520, w: 320, h: 200, trim: "blue" },
      ],
      chambers: [
        { x: 160, y: 240, w: 72, h: 220, color: "cyan" },
        { x: 520, y: 170, w: 84, h: 240, color: "amber" },
        { x: 1090, y: 210, w: 78, h: 230, color: "blue" },
      ],
      anodes: [
        { x: 320, y: 90, h: 200, color: "blue" },
        { x: 760, y: 70, h: 190, color: "purple" },
        { x: 930, y: 100, h: 170, color: "cyan" },
      ],
      theodolites: [
        { x: 110, y: 540, angle: -0.32, scale: 1 },
        { x: 1160, y: 520, angle: Math.PI + 0.28, scale: 1 },
      ],
      cables: [
        { x1: 0, y1: 120, x2: 320, y2: 90, sag: 42 },
        { x1: 320, y1: 90, x2: 760, y2: 70, sag: 55 },
        { x1: 760, y1: 70, x2: 1280, y2: 130, sag: 48 },
      ],
    },
    2: {
      platforms: [
        { x: 0, y: 500, w: 260, h: 220, trim: "blue" },
        { x: 330, y: 560, w: 190, h: 28, trim: "purple" },
        { x: 575, y: 420, w: 160, h: 28, trim: "amber" },
        { x: 790, y: 530, w: 190, h: 28, trim: "cyan" },
        { x: 1030, y: 470, w: 250, h: 250, trim: "amber" },
      ],
      chambers: [
        { x: 120, y: 190, w: 80, h: 240, color: "blue" },
        { x: 655, y: 130, w: 74, h: 220, color: "purple" },
        { x: 1140, y: 170, w: 82, h: 230, color: "amber" },
      ],
      anodes: [
        { x: 290, y: 60, h: 210, color: "cyan" },
        { x: 480, y: 85, h: 180, color: "amber" },
        { x: 870, y: 60, h: 215, color: "blue" },
        { x: 990, y: 95, h: 165, color: "purple" },
      ],
      theodolites: [
        { x: 190, y: 500, angle: -0.22, scale: 1 },
        { x: 655, y: 420, angle: -Math.PI / 2, scale: 0.9 },
        { x: 1090, y: 470, angle: Math.PI + 0.35, scale: 1 },
      ],
      cables: [
        { x1: 0, y1: 95, x2: 480, y2: 85, sag: 52 },
        { x1: 480, y1: 85, x2: 870, y2: 60, sag: 46 },
        { x1: 870, y1: 60, x2: 1280, y2: 105, sag: 44 },
      ],
    },
    3: {
      platforms: [
        { x: 0, y: 530, w: 230, h: 190, trim: "purple" },
        { x: 290, y: 440, w: 170, h: 28, trim: "amber" },
        { x: 525, y: 560, w: 230, h: 28, trim: "cyan" },
        { x: 820, y: 420, w: 170, h: 28, trim: "purple" },
        { x: 1050, y: 510, w: 230, h: 210, trim: "cyan" },
      ],
      chambers: [
        { x: 115, y: 200, w: 78, h: 250, color: "purple" },
        { x: 425, y: 150, w: 72, h: 210, color: "cyan" },
        { x: 860, y: 145, w: 72, h: 215, color: "amber" },
        { x: 1165, y: 190, w: 80, h: 245, color: "blue" },
      ],
      anodes: [
        { x: 250, y: 50, h: 220, color: "purple" },
        { x: 640, y: 40, h: 240, color: "amber" },
        { x: 1020, y: 55, h: 215, color: "cyan" },
      ],
      theodolites: [
        { x: 130, y: 530, angle: -0.4, scale: 1 },
        { x: 640, y: 560, angle: -Math.PI / 2, scale: 1.05 },
        { x: 1150, y: 510, angle: Math.PI + 0.42, scale: 1 },
      ],
      cables: [
        { x1: 0, y1: 110, x2: 250, y2: 50, sag: 38 },
        { x1: 250, y1: 50, x2: 640, y2: 40, sag: 62 },
        { x1: 640, y1: 40, x2: 1020, y2: 55, sag: 58 },
        { x1: 1020, y1: 55, x2: 1280, y2: 120, sag: 40 },
      ],
    },
  };

  function resolveGlowColor(name) {
    switch (name) {
      case "amber":
        return COLORS.amber;
      case "blue":
        return COLORS.electricBlue;
      case "purple":
        return COLORS.purple;
      default:
        return COLORS.cyan;
    }
  }

  const Environment = {
    getTheme(level) {
      const idx = Math.max(0, Math.min(LEVEL_THEMES.length - 1, (level || 1) - 1));
      return LEVEL_THEMES[idx];
    },

    getLayout(level) {
      return LEVEL_LAYOUTS[level] || LEVEL_LAYOUTS[1];
    },

    /** Render the full multi-layered laboratory scene behind gameplay elements. */
    renderBackground(ctx, state) {
      const level = state.level || 1;
      const t = state.time || 0;
      const theme = this.getTheme(level);
      const layout = this.getLayout(level);

      this.drawDeepChasm(ctx, theme, t);
      this.drawDistantTrusses(ctx, theme);
      this.drawChasmFog(ctx, theme, t);
      this.drawAmbientLightShafts(ctx, theme, t);
      this.drawCables(ctx, layout.cables, t);

      layout.chambers.forEach((ch, idx) => {
        this.drawVacuumChamber(ctx, ch, t + idx * 1.1);
      });

      layout.anodes.forEach((anode, idx) => {
        this.drawGlassAnode(ctx, anode, t + idx * 0.9);
      });

      layout.platforms.forEach((plat) => {
        this.drawPlatform(ctx, plat, t);
      });

      // Interactive theodolites are rendered by Game.TheodoliteSystem when active
      if (!Game.TheodoliteSystem) {
        layout.theodolites.forEach((theo, idx) => {
          this.drawTheodolite(ctx, theo, theme, t + idx * 0.7);
        });
      }
    },

    /** Render foreground motes and laboratory vignette. */
    renderForeground(ctx, state) {
      const t = state.time || 0;
      this.drawIonMotes(ctx, t);
      this.drawVignette(ctx);
    },

    drawDeepChasm(ctx, theme, t) {
      const grad = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
      grad.addColorStop(0, COLORS.chasmTop);
      grad.addColorStop(0.55, "#070c17");
      grad.addColorStop(1, COLORS.chasmBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Subtle rising abyss glow from chasm bottom
      const abyssPulse = 0.85 + Math.sin(t * 0.9) * 0.15;
      const abyssGrad = ctx.createRadialGradient(
        LOGICAL_WIDTH * 0.5,
        LOGICAL_HEIGHT * 1.05,
        40,
        LOGICAL_WIDTH * 0.5,
        LOGICAL_HEIGHT * 0.95,
        LOGICAL_WIDTH * 0.62
      );
      abyssGrad.addColorStop(0, theme.chasmGlow);
      abyssGrad.addColorStop(0.5, theme.ambientPurple);
      abyssGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.save();
      ctx.globalAlpha = abyssPulse;
      ctx.fillStyle = abyssGrad;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      ctx.restore();

      // Subtle scientific blueprint grid in far background
      ctx.save();
      ctx.lineWidth = 1;
      for (let x = 0; x <= LOGICAL_WIDTH; x += 64) {
        ctx.strokeStyle = x % 256 === 0 ? COLORS.gridMajor : COLORS.gridLine;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, LOGICAL_HEIGHT);
        ctx.stroke();
      }
      for (let y = 0; y <= LOGICAL_HEIGHT; y += 64) {
        ctx.strokeStyle = y % 256 === 0 ? COLORS.gridMajor : COLORS.gridLine;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(LOGICAL_WIDTH, y);
        ctx.stroke();
      }
      ctx.restore();
    },

    drawDistantTrusses(ctx) {
      ctx.save();
      ctx.strokeStyle = "rgba(38, 56, 86, 0.35)";
      ctx.lineWidth = 2;

      const pillars = [95, 360, 640, 920, 1185];
      pillars.forEach((px) => {
        ctx.strokeRect(px - 18, 0, 36, LOGICAL_HEIGHT);
        for (let y = 0; y < LOGICAL_HEIGHT; y += 48) {
          ctx.beginPath();
          ctx.moveTo(px - 18, y);
          ctx.lineTo(px + 18, y + 48);
          ctx.moveTo(px + 18, y);
          ctx.lineTo(px - 18, y + 48);
          ctx.stroke();
        }
      });

      // Horizontal gantry beam near ceiling
      ctx.fillStyle = "rgba(18, 28, 46, 0.85)";
      ctx.fillRect(0, 0, LOGICAL_WIDTH, 34);
      ctx.fillStyle = "rgba(56, 249, 215, 0.14)";
      ctx.fillRect(0, 33, LOGICAL_WIDTH, 2);

      // Faint deep-chasm catwalk silhouette for vertical depth
      ctx.fillStyle = "rgba(8, 13, 24, 0.65)";
      ctx.fillRect(0, LOGICAL_HEIGHT - 64, LOGICAL_WIDTH, 6);
      ctx.restore();
    },

    drawChasmFog(ctx, theme, t) {
      ctx.save();
      const bands = [
        { y: LOGICAL_HEIGHT - 130, h: 130, alpha: 0.14, speed: 0.45 },
        { y: LOGICAL_HEIGHT - 80, h: 90, alpha: 0.22, speed: -0.6 },
      ];
      bands.forEach((b, i) => {
        const shift = Math.sin(t * b.speed + i) * 30;
        const grad = ctx.createLinearGradient(0, b.y, 0, LOGICAL_HEIGHT);
        grad.addColorStop(0, "rgba(0, 0, 0, 0)");
        grad.addColorStop(0.6, i === 0 ? theme.chasmGlow : theme.ambientPurple);
        grad.addColorStop(1, "rgba(3, 6, 14, 0.72)");
        ctx.globalAlpha = b.alpha + 0.08;
        ctx.fillStyle = grad;
        ctx.fillRect(shift - 40, b.y, LOGICAL_WIDTH + 80, b.h);
      });
      ctx.restore();
    },

    drawAmbientLightShafts(ctx, theme, t) {
      ctx.save();
      const sway = Math.sin(t * 0.35) * 18;
      const shafts = [
        { x: 240 + sway, w: 180, color: theme.primaryGlow, alpha: 0.045 },
        { x: 640 - sway * 0.6, w: 220, color: theme.secondaryGlow, alpha: 0.035 },
        { x: 1020 + sway * 0.5, w: 160, color: COLORS.purple, alpha: 0.045 },
      ];

      shafts.forEach((s) => {
        const g = ctx.createLinearGradient(s.x, 0, s.x, LOGICAL_HEIGHT);
        g.addColorStop(0, s.color);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.globalAlpha = s.alpha;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(s.x - s.w * 0.35, 0);
        ctx.lineTo(s.x + s.w * 0.35, 0);
        ctx.lineTo(s.x + s.w * 0.8, LOGICAL_HEIGHT);
        ctx.lineTo(s.x - s.w * 0.8, LOGICAL_HEIGHT);
        ctx.closePath();
        ctx.fill();
      });
      ctx.restore();
    },

    drawCables(ctx, cables, t) {
      ctx.save();
      cables.forEach((c, idx) => {
        const sag = c.sag + Math.sin(t * 0.7 + idx) * 3;
        const mx = (c.x1 + c.x2) / 2;
        const my = (c.y1 + c.y2) / 2 + sag;

        ctx.strokeStyle = "#101827";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(c.x1, c.y1);
        ctx.quadraticCurveTo(mx, my, c.x2, c.y2);
        ctx.stroke();

        ctx.strokeStyle = idx % 2 === 0 ? "rgba(56, 249, 215, 0.28)" : "rgba(139, 92, 246, 0.26)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(c.x1, c.y1);
        ctx.quadraticCurveTo(mx, my, c.x2, c.y2);
        ctx.stroke();
      });
      ctx.restore();
    },

    drawVacuumChamber(ctx, ch, t) {
      const { x, y, w, h } = ch;
      const glow = resolveGlowColor(ch.color);
      const pulse = 0.65 + Math.sin(t * 2.1) * 0.2;

      ctx.save();
      // Ambient halo behind chamber
      const halo = ctx.createRadialGradient(x, y + h / 2, 10, x, y + h / 2, Math.max(w, h) * 0.8);
      halo.addColorStop(0, glow);
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = 0.14 * pulse;
      ctx.fillStyle = halo;
      ctx.fillRect(x - w * 1.4, y - 40, w * 2.8, h + 80);

      // Glass cylinder body
      ctx.globalAlpha = 1;
      const glassGrad = ctx.createLinearGradient(x - w / 2, y, x + w / 2, y);
      glassGrad.addColorStop(0, "rgba(20, 42, 68, 0.72)");
      glassGrad.addColorStop(0.28, "rgba(120, 195, 255, 0.16)");
      glassGrad.addColorStop(0.6, "rgba(10, 22, 40, 0.62)");
      glassGrad.addColorStop(1, "rgba(100, 175, 245, 0.22)");
      ctx.fillStyle = glassGrad;
      ctx.strokeStyle = "rgba(130, 200, 255, 0.42)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y, w, h, 18);
      ctx.fill();
      ctx.stroke();

      // Internal glowing filament core
      ctx.strokeStyle = glow;
      ctx.lineWidth = 3;
      ctx.shadowColor = glow;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(x, y + 26);
      for (let py = y + 36; py < y + h - 26; py += 16) {
        const zig = ((py / 16) % 2 === 0 ? -1 : 1) * (w * 0.14);
        ctx.lineTo(x + zig, py);
      }
      ctx.lineTo(x, y + h - 26);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Specular vertical glass streak
      ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
      ctx.fillRect(x - w * 0.32, y + 18, 6, h - 36);

      // Top & bottom metallic caps + copper rings
      ctx.fillStyle = COLORS.metalMid;
      ctx.fillRect(x - w / 2 - 6, y - 10, w + 12, 22);
      ctx.fillRect(x - w / 2 - 6, y + h - 12, w + 12, 22);

      ctx.fillStyle = COLORS.brass;
      ctx.fillRect(x - w / 2 - 4, y + 32, w + 8, 6);
      ctx.fillRect(x - w / 2 - 4, y + h - 38, w + 8, 6);

      ctx.restore();
    },

    drawGlassAnode(ctx, anode, t) {
      const { x, y, h } = anode;
      const w = 26;
      const glow = resolveGlowColor(anode.color);
      const pulse = 0.7 + Math.sin(t * 2.8) * 0.3;

      ctx.save();
      // Suspension mount
      ctx.fillStyle = COLORS.metalLight;
      ctx.fillRect(x - 10, 0, 20, y);

      // Anode outer glass tube
      ctx.fillStyle = "rgba(18, 32, 54, 0.78)";
      ctx.strokeStyle = "rgba(165, 220, 255, 0.48)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y, w, h, 13);
      ctx.fill();
      ctx.stroke();

      // Inner charged core
      ctx.strokeStyle = glow;
      ctx.lineWidth = 4;
      ctx.globalAlpha = pulse;
      ctx.shadowColor = glow;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(x, y + 18);
      ctx.lineTo(x, y + h - 18);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Glowing collar rings
      ctx.globalAlpha = 1;
      for (let ry = y + 34; ry < y + h - 22; ry += 38) {
        ctx.strokeStyle = glow;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - w / 2 - 3, ry);
        ctx.lineTo(x + w / 2 + 3, ry);
        ctx.stroke();
      }
      ctx.restore();
    },

    drawPlatform(ctx, plat, t) {
      const { x, y, w, h } = plat;
      const trim = resolveGlowColor(plat.trim);

      ctx.save();
      // Support struts descending into the deep chasm with depth fade
      const strutGrad = ctx.createLinearGradient(0, y + h, 0, LOGICAL_HEIGHT);
      strutGrad.addColorStop(0, "#142038");
      strutGrad.addColorStop(1, "#04070e");
      ctx.fillStyle = strutGrad;
      ctx.fillRect(x + 22, y + h, 18, LOGICAL_HEIGHT - (y + h));
      ctx.fillRect(x + w - 40, y + h, 18, LOGICAL_HEIGHT - (y + h));

      // Main deck body
      const bodyGrad = ctx.createLinearGradient(x, y, x, y + h);
      bodyGrad.addColorStop(0, COLORS.metalLight);
      bodyGrad.addColorStop(0.22, COLORS.metalMid);
      bodyGrad.addColorStop(1, COLORS.metalDark);
      ctx.fillStyle = bodyGrad;
      ctx.fillRect(x, y, w, h);

      // Platform boundary guardrails on chasm edges
      ctx.fillStyle = "rgba(56, 189, 248, 0.25)";
      ctx.fillRect(x, y - 10, 4, 10);
      ctx.fillRect(x + w - 4, y - 10, 4, 10);

      // Blinking amber/red chasm warning lights at platform corners
      const blink = 0.45 + 0.55 * Math.abs(Math.sin(t * 2.8 + x * 0.02));
      ctx.fillStyle = `rgba(255, 176, 32, ${blink})`;
      ctx.shadowColor = COLORS.amberGlow;
      ctx.shadowBlur = 10 * blink;
      ctx.beginPath();
      ctx.arc(x + 6, y - 10, 3, 0, Math.PI * 2);
      ctx.arc(x + w - 6, y - 10, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Top glowing edge strip
      ctx.fillStyle = trim;
      ctx.shadowColor = trim;
      ctx.shadowBlur = 10 + Math.sin(t * 2) * 3;
      ctx.fillRect(x, y, w, 3);
      ctx.shadowBlur = 0;

      // Subtle caution tick strip near chasm lip
      ctx.fillStyle = "rgba(255, 176, 32, 0.28)";
      for (let cx = x + 6; cx < x + w - 12; cx += 18) {
        ctx.fillRect(cx, y + 4, 8, 2);
      }

      // Rivets & industrial deck panels
      ctx.fillStyle = "rgba(8, 13, 22, 0.55)";
      for (let rx = x + 16; rx < x + w - 12; rx += 32) {
        ctx.fillRect(rx, y + 10, 4, 4);
      }
      ctx.strokeStyle = "rgba(130, 175, 230, 0.14)";
      ctx.lineWidth = 1;
      for (let px = x + 64; px < x + w - 20; px += 64) {
        ctx.beginPath();
        ctx.moveTo(px, y + 4);
        ctx.lineTo(px, y + Math.min(h, 28));
        ctx.stroke();
      }
      ctx.restore();
    },

    drawTheodolite(ctx, theo, theme, t) {
      const { x, y, angle, scale } = theo;
      const aimAngle = angle + Math.sin(t * 0.9) * 0.12;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      // Tripod / pedestal base
      ctx.strokeStyle = COLORS.brass;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(0, -34);
      ctx.lineTo(18, 0);
      ctx.stroke();

      ctx.fillStyle = COLORS.metalMid;
      ctx.fillRect(-10, -40, 20, 12);

      // Optical housing rotated toward aimAngle
      ctx.translate(0, -38);
      ctx.rotate(aimAngle);

      // Tungsten alignment beam
      const beamLen = 290;
      const beamGrad = ctx.createLinearGradient(18, 0, beamLen, 0);
      beamGrad.addColorStop(0, `rgba(255, 176, 32, ${theme.beamAlpha})`);
      beamGrad.addColorStop(0.55, `rgba(56, 249, 215, ${theme.beamAlpha * 0.45})`);
      beamGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(18, -3);
      ctx.lineTo(beamLen, -34);
      ctx.lineTo(beamLen, 34);
      ctx.lineTo(18, 3);
      ctx.closePath();
      ctx.fill();

      // Brass barrel
      ctx.fillStyle = COLORS.brassLight;
      ctx.fillRect(-14, -7, 32, 14);
      ctx.fillStyle = COLORS.metalDark;
      ctx.fillRect(-18, -9, 6, 18);

      // Tungsten-glow lens core
      ctx.fillStyle = COLORS.amber;
      ctx.shadowColor = COLORS.amberGlow;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(16, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.restore();
    },

    drawIonMotes(ctx, t) {
      ctx.save();
      MOTES.forEach((m) => {
        const py = (m.y - t * m.speed) % LOGICAL_HEIGHT;
        const y = py < 0 ? py + LOGICAL_HEIGHT : py;
        const x = m.x + Math.sin(t * 0.8 + m.phase) * 14;
        const alpha = 0.25 + Math.sin(t * 2.2 + m.phase) * 0.2;

        ctx.globalAlpha = Math.max(0.08, alpha);
        ctx.fillStyle =
          m.kind === 0 ? COLORS.cyan : m.kind === 1 ? COLORS.amber : COLORS.purple;
        ctx.beginPath();
        ctx.arc(x, y, m.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    },

    drawVignette(ctx) {
      const grad = ctx.createRadialGradient(
        LOGICAL_WIDTH / 2,
        LOGICAL_HEIGHT / 2,
        LOGICAL_HEIGHT * 0.35,
        LOGICAL_WIDTH / 2,
        LOGICAL_HEIGHT / 2,
        LOGICAL_WIDTH * 0.68
      );
      grad.addColorStop(0, "rgba(0, 0, 0, 0)");
      grad.addColorStop(1, "rgba(2, 4, 10, 0.58)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    },
  };

  Game.Environment = Environment;
})(window);
