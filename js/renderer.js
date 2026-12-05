import { PRISM_ANGLES, WORLD_HEIGHT } from './levels.js';

/**
 * Modern 2D animated alpine graphics and atmospheric effects renderer.
 * Handles sky themes (sunrise, storm clouds + lightning, glacial aurora),
 * 3-layer faceted parallax mountains, valley fog, distant moving cable cars,
 * and snow/wind particle effects.
 */
export class Renderer {
  constructor() {
    this.stars = this.#createStars(64);
    this.clouds = this.#createStormClouds(9);
    this.fogBands = this.#createFogBands(5);
    this.farPeaks = this.#createFacetedMountains(18, 0.34, 0.14);
    this.midPeaks = this.#createFacetedMountains(16, 0.44, 0.16);
    this.nearPeaks = this.#createFacetedMountains(14, 0.56, 0.15);
  }

  /**
   * Render sky gradient, celestial features (sunrise, storm, or aurora),
   * distant background cable cars, and 3-layer faceted parallax mountains.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{ width: number, height: number, cameraX: number, elapsed: number, crosswindForce: number, level: object }} state
   */
  renderBackdrop(ctx, state) {
    const { width, height, cameraX, elapsed, level } = state;

    this.#drawSkyGradient(ctx, width, height, level);

    if (level.themeType === 'sunrise') {
      this.#drawSunrise(ctx, width, height, elapsed, level);
    } else if (level.themeType === 'storm') {
      this.#drawStormSky(ctx, width, height, elapsed, level);
    } else if (level.themeType === 'aurora') {
      this.#drawAuroraSky(ctx, width, height, elapsed, level);
    }

    // 3-layer faceted parallax mountains with atmospheric valley fog between layers
    this.#drawFacetedMountains(ctx, width, height, cameraX, this.farPeaks, 0.1, level.mountainFar, level.mountainLit, level.snowTint, 0.45);
    this.#drawBackgroundCableway(ctx, width, height, elapsed, level);
    this.#drawMountainFog(ctx, width, height, elapsed, cameraX, level, 0.18, 0.62);

    this.#drawFacetedMountains(ctx, width, height, cameraX, this.midPeaks, 0.22, level.mountainMid, level.mountainLit, level.snowTint, 0.72);
    this.#drawMountainFog(ctx, width, height, elapsed, cameraX, level, 0.3, 0.75);

    this.#drawFacetedMountains(ctx, width, height, cameraX, this.nearPeaks, 0.38, level.mountainNear, level.mountainLit, level.snowTint, 0.9);
  }

  /**
   * Render world-space alpine cliffs, stations, cable towers with rotating pulleys,
   * safe corridors, moving platforms, conveyors, obstacles, pickups, exit gates,
   * environmental decorations, rotating prisms, and articulated patrolling sentries.
   * Performs horizontal viewport culling for smooth performance.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} state
   */
  renderWorldStructures(ctx, state) {
    const {
      cameraX,
      viewWorldWidth,
      elapsed,
      crosswindForce,
      level,
      getCableY,
      getSentryPosition,
      sentryStates = level.sentries || [],
      prismStates = level.prisms || [],
      conveyorStates = level.conveyors || [],
      movingPlatformStates = [],
      pickupStates = [],
      exitGateUnlocked = false,
      playerPos = null
    } = state;
    const minX = cameraX - 240;
    const maxX = cameraX + viewWorldWidth + 240;

    this.#drawPlatformsAndCliffs(ctx, level, elapsed, crosswindForce, minX, maxX);
    this.#drawMovingPlatforms(ctx, movingPlatformStates, level, minX, maxX);
    this.#drawConveyors(ctx, conveyorStates, elapsed, level, minX, maxX);
    this.#drawObstacles(ctx, level.obstacles || [], level, minX, maxX);
    this.#drawStations(ctx, level, elapsed, crosswindForce, minX, maxX);
    this.#drawExitGate(ctx, level.exitGate, exitGateUnlocked, elapsed, level, minX, maxX);
    this.#drawDecorations(ctx, level, elapsed, crosswindForce, minX, maxX);
    this.#drawSafeCorridors(ctx, prismStates, elapsed, minX, maxX);
    this.#drawRotatingPrisms(ctx, prismStates, level, elapsed, playerPos, minX, maxX);
    this.#drawPickups(ctx, pickupStates, elapsed, level, minX, maxX);
    this.#drawPatrollingSentries(ctx, sentryStates, level, elapsed, getSentryPosition, minX, maxX);
    this.#drawCableTowersAndCables(ctx, level, elapsed, getCableY);
  }

  /**
   * Render wind streaks, snow particles, and atmospheric depth mist.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{ width: number, height: number, elapsed: number, crosswindForce: number, level: object, snowflakes: Array, windStreaks: Array }} state
   */
  renderWeatherAndDepth(ctx, state) {
    const { width, height, crosswindForce, level, snowflakes, windStreaks } = state;

    ctx.save();

    // Crosswind air streaks
    const windAlpha = level.themeType === 'storm' ? 0.26 : 0.15;
    ctx.strokeStyle = `rgba(214, 244, 255, ${windAlpha})`;
    ctx.lineWidth = level.themeType === 'storm' ? 2 : 1.4;
    ctx.lineCap = 'round';
    for (const streak of windStreaks) {
      const sx = streak.x * width;
      const sy = streak.y * height;
      const len = streak.len * (0.75 + Math.abs(crosswindForce) * 0.4);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + len, sy + crosswindForce * 3.2);
      ctx.stroke();
    }

    // Animated layered snowfall
    const activeCount = Math.min(snowflakes.length, level.snowDensity);
    for (let i = 0; i < activeCount; i++) {
      const s = snowflakes[i];
      ctx.fillStyle = `rgba(242, 251, 255, ${s.alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Canyon depth mist along lower edge
    const mist = ctx.createLinearGradient(0, height * 0.82, 0, height);
    mist.addColorStop(0, 'rgba(6, 16, 28, 0)');
    mist.addColorStop(1, level.themeType === 'storm' ? 'rgba(6, 12, 20, 0.56)' : 'rgba(8, 18, 32, 0.44)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, height * 0.82, width, height * 0.18);

    ctx.restore();
  }

  #drawSkyGradient(ctx, width, height, level) {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    const stops = level.skyPalette;
    grad.addColorStop(0, stops[0]);
    grad.addColorStop(0.38, stops[1]);
    grad.addColorStop(0.75, stops[2]);
    grad.addColorStop(1, stops[3] ?? stops[2]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  #drawSunrise(ctx, width, height, elapsed, level) {
    ctx.save();
    // Subtle fading dawn stars in upper sky
    for (let i = 0; i < 24; i++) {
      const star = this.stars[i];
      const alpha = 0.25 * (0.5 + 0.5 * Math.sin(elapsed * star.twinkle + star.phase));
      ctx.fillStyle = `rgba(255, 246, 232, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * height * 0.3, star.r * 0.85, 0, Math.PI * 2);
      ctx.fill();
    }

    const sunX = width * 0.76;
    const sunY = height * 0.34;
    const sunR = Math.max(30, Math.min(54, width * 0.042));

    // Volumetric sunrise halo
    const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, sunR * 5.2);
    halo.addColorStop(0, 'rgba(255, 240, 198, 0.55)');
    halo.addColorStop(0.35, level.sunGlow);
    halo.addColorStop(1, 'rgba(255, 190, 120, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR * 5.2, 0, Math.PI * 2);
    ctx.fill();

    // Diagonal sunbeams
    ctx.globalAlpha = 0.08 + Math.sin(elapsed * 0.6) * 0.02;
    ctx.fillStyle = '#ffe5ad';
    for (let i = 0; i < 3; i++) {
      const spread = (i - 1) * 0.24;
      ctx.beginPath();
      ctx.moveTo(sunX, sunY);
      ctx.lineTo(sunX - width * (0.55 + spread), height);
      ctx.lineTo(sunX - width * (0.38 + spread), height);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = level.sunColor;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  #drawStormSky(ctx, width, height, elapsed, level) {
    ctx.save();
    // Subtle periodic sheet-lightning flash behind storm clouds
    const cycle = elapsed % 7.5;
    const flash = cycle > 7.15 ? Math.sin(((cycle - 7.15) / 0.35) * Math.PI) * 0.24 : 0;
    if (flash > 0.01) {
      ctx.fillStyle = `rgba(195, 232, 255, ${flash.toFixed(3)})`;
      ctx.fillRect(0, 0, width, height * 0.6);
    }

    // Drifting multi-layered dark storm clouds
    for (const cloud of this.clouds) {
      const cx = ((cloud.x + elapsed * cloud.speed) % 1.35 - 0.18) * width;
      const cy = cloud.y * height * 0.42;
      const cw = cloud.w * Math.min(260, width * 0.24);

      ctx.fillStyle = `rgba(18, 30, 44, ${cloud.alpha})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw, cw * 0.28, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - cw * 0.42, cy + 6, cw * 0.56, cw * 0.22, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + cw * 0.45, cy + 8, cw * 0.52, cw * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Dramatic rim lighting from hidden moon/lightning
      ctx.strokeStyle = flash > 0.05 ? 'rgba(204, 238, 255, 0.45)' : 'rgba(130, 174, 208, 0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, cw * 0.65, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    ctx.restore();
  }

  #drawAuroraSky(ctx, width, height, elapsed, level) {
    ctx.save();
    // Crisp arctic starfield
    for (const star of this.stars) {
      const alpha = 0.35 + 0.6 * (0.5 + 0.5 * Math.sin(elapsed * star.twinkle + star.phase));
      ctx.fillStyle = `rgba(228, 248, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * height * 0.5, star.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Flowing emerald-cyan-violet Aurora Borealis ribbons
    const ribbonConfigs = [
      { yBase: 0.18, amp: 24, freq: 2.8, speed: 0.55, cTop: 'rgba(72, 255, 198, 0)', cMid: 'rgba(72, 255, 198, 0.34)', cBot: 'rgba(84, 186, 255, 0.04)' },
      { yBase: 0.26, amp: 18, freq: 3.6, speed: -0.42, cTop: 'rgba(128, 130, 255, 0)', cMid: 'rgba(104, 218, 255, 0.26)', cBot: 'rgba(148, 120, 255, 0.03)' }
    ];

    for (const r of ribbonConfigs) {
      const bandTop = height * (r.yBase - 0.12);
      const bandBot = height * (r.yBase + 0.16);
      const auroraGrad = ctx.createLinearGradient(0, bandTop, 0, bandBot);
      auroraGrad.addColorStop(0, r.cTop);
      auroraGrad.addColorStop(0.5, r.cMid);
      auroraGrad.addColorStop(1, r.cBot);

      ctx.fillStyle = auroraGrad;
      ctx.beginPath();
      ctx.moveTo(0, bandTop);
      for (let x = 0; x <= width + 32; x += 32) {
        const wave = Math.sin((x / width) * Math.PI * r.freq + elapsed * r.speed) * r.amp;
        ctx.lineTo(x, height * r.yBase + wave - 44);
      }
      for (let x = width + 32; x >= 0; x -= 32) {
        const wave = Math.sin((x / width) * Math.PI * r.freq + elapsed * r.speed + 0.6) * r.amp;
        ctx.lineTo(x, height * r.yBase + wave + 56);
      }
      ctx.closePath();
      ctx.fill();
    }

    // Ice-blue summit moon
    const moonX = width * 0.82;
    const moonY = height * 0.16;
    const moonR = Math.max(20, Math.min(36, width * 0.028));
    const halo = ctx.createRadialGradient(moonX, moonY, moonR * 0.4, moonX, moonY, moonR * 3.4);
    halo.addColorStop(0, 'rgba(195, 244, 255, 0.34)');
    halo.addColorStop(1, 'rgba(195, 244, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 3.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = level.moonColor;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  #drawFacetedMountains(ctx, width, height, cameraX, peaks, parallax, shadowColor, litColor, snowTint, snowAlpha) {
    const step = width / 8;
    const totalSpan = peaks.length * step;
    const shift = (cameraX * parallax) % totalSpan;

    ctx.save();
    const repeatCount = Math.ceil((width + totalSpan) / totalSpan) + 1;

    for (let rep = -1; rep < repeatCount; rep++) {
      const baseOffset = rep * totalSpan - shift;
      for (let i = 0; i < peaks.length; i++) {
        const p = peaks[i];
        const next = peaks[(i + 1) % peaks.length];
        const peakX = baseOffset + i * step + step * 0.5;
        const peakY = height * p.peakY;
        const leftX = baseOffset + i * step;
        const leftY = height * p.valleyY;
        const rightX = baseOffset + (i + 1) * step;
        const rightY = height * next.valleyY;

        if (rightX < -40 || leftX > width + 40) continue;

        // Lit left facet
        ctx.fillStyle = litColor;
        ctx.globalAlpha = snowAlpha * 0.55;
        ctx.beginPath();
        ctx.moveTo(leftX, height);
        ctx.lineTo(leftX, leftY);
        ctx.lineTo(peakX, peakY);
        ctx.lineTo(peakX + step * 0.08, height);
        ctx.closePath();
        ctx.fill();

        // Shaded right facet
        ctx.fillStyle = shadowColor;
        ctx.globalAlpha = 0.96;
        ctx.beginPath();
        ctx.moveTo(peakX, peakY);
        ctx.lineTo(rightX, rightY);
        ctx.lineTo(rightX, height);
        ctx.lineTo(peakX - 1, height);
        ctx.closePath();
        ctx.fill();

        // Crisp snow cap on peak summit
        if (p.hasSnow) {
          ctx.fillStyle = snowTint;
          ctx.globalAlpha = snowAlpha;
          ctx.beginPath();
          ctx.moveTo(peakX, peakY);
          ctx.lineTo(peakX + step * 0.24, peakY + height * 0.065);
          ctx.lineTo(peakX + step * 0.06, peakY + height * 0.048);
          ctx.lineTo(peakX - step * 0.04, peakY + height * 0.072);
          ctx.lineTo(peakX - step * 0.22, peakY + height * 0.056);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  #drawBackgroundCableway(ctx, width, height, elapsed, level) {
    const { yStart, yEnd, speed } = level.bgCableway;
    const y1 = (yStart / WORLD_HEIGHT) * height;
    const y2 = (yEnd / WORLD_HEIGHT) * height;

    ctx.save();
    ctx.strokeStyle = 'rgba(176, 216, 242, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, y1);
    ctx.quadraticCurveTo(width * 0.5, (y1 + y2) * 0.5 + 22, width, y2);
    ctx.stroke();

    // Two distant moving cable cars gliding across the background valley
    for (const offset of [0.15, 0.65]) {
      const t = (elapsed * (speed / 1000) + offset) % 1;
      const inv = 1 - t;
      const midY = (y1 + y2) * 0.5 + 22;
      const carX = t * width;
      const carY = inv * inv * y1 + 2 * inv * t * midY + t * t * y2;

      ctx.save();
      ctx.translate(carX, carY);
      ctx.rotate(Math.sin(elapsed * 1.4 + offset * 6) * 0.05);
      ctx.strokeStyle = 'rgba(176, 216, 242, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 10);
      ctx.stroke();

      ctx.fillStyle = level.mountainNear;
      ctx.beginPath();
      ctx.roundRect(-10, 10, 20, 12, 3);
      ctx.fill();

      ctx.fillStyle = level.accentColor;
      ctx.globalAlpha = 0.7;
      ctx.fillRect(-6, 13, 5, 4);
      ctx.fillRect(1, 13, 5, 4);
      ctx.restore();
    }
    ctx.restore();
  }

  #drawMountainFog(ctx, width, height, elapsed, cameraX, level, speedMul, yBaseRatio) {
    ctx.save();
    ctx.fillStyle = level.fogColor;
    for (const band of this.fogBands) {
      const fx = ((band.x + elapsed * band.speed * speedMul - (cameraX * 0.00015)) % 1.4 - 0.2) * width;
      const fy = height * (yBaseRatio + band.yOffset);
      ctx.beginPath();
      ctx.ellipse(fx, fy, width * band.w, height * band.h, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  #drawPlatformsAndCliffs(ctx, level, elapsed, crosswindForce, minX, maxX) {
    ctx.save();
    for (const p of level.platforms) {
      if (p.x + p.w < minX || p.x > maxX) continue;

      // Faceted rocky cliff pillar descending into the canyon
      const cliffMidX = p.x + p.w * 0.44;
      ctx.fillStyle = level.rockDark;
      ctx.beginPath();
      ctx.moveTo(p.x + 12, p.y + p.h);
      ctx.lineTo(p.x + p.w - 12, p.y + p.h);
      ctx.lineTo(p.x + p.w + 8, WORLD_HEIGHT + 40);
      ctx.lineTo(p.x - 8, WORLD_HEIGHT + 40);
      ctx.closePath();
      ctx.fill();

      // Sun/aurora-lit left rock facet
      ctx.fillStyle = level.rockLight;
      ctx.beginPath();
      ctx.moveTo(p.x + 12, p.y + p.h);
      ctx.lineTo(cliffMidX, p.y + p.h);
      ctx.lineTo(cliffMidX - 18, WORLD_HEIGHT + 40);
      ctx.lineTo(p.x - 8, WORLD_HEIGHT + 40);
      ctx.closePath();
      ctx.fill();

      // Subtle hanging icicles beneath ledge overhang
      ctx.fillStyle = level.snowShadow;
      for (let ix = p.x + 18; ix < p.x + p.w - 16; ix += 34) {
        const icicleLen = 10 + ((ix * 13) % 14);
        ctx.beginPath();
        ctx.moveTo(ix - 4, p.y + p.h);
        ctx.lineTo(ix + 4, p.y + p.h);
        ctx.lineTo(ix, p.y + p.h + icicleLen);
        ctx.closePath();
        ctx.fill();
      }

      // Platform timber/steel structural deck
      ctx.fillStyle = level.platformColor;
      ctx.strokeStyle = p.kind === 'goal' ? level.accentColor : 'rgba(148, 222, 250, 0.42)';
      ctx.lineWidth = p.kind === 'goal' ? 2.4 : 1.6;
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, p.h, 6);
      ctx.fill();
      ctx.stroke();

      // Sculpted snowdrift cap with underside shadow
      ctx.fillStyle = level.snowShadow;
      ctx.beginPath();
      ctx.roundRect(p.x - 2, p.y - 2, p.w + 4, 8, 4);
      ctx.fill();

      ctx.fillStyle = level.snowTint;
      ctx.beginPath();
      ctx.roundRect(p.x - 2, p.y - 5, p.w + 4, 7, 4);
      ctx.fill();

      // Wind-rippled checkpoint / goal beacon flag
      if (p.checkpoint || p.kind === 'goal') {
        const flagX = p.kind === 'goal' ? p.x + p.w - 48 : p.x + p.w * 0.5;
        const flutter = Math.sin(elapsed * 5.2) * (3 + Math.abs(crosswindForce) * 1.8);

        ctx.strokeStyle = '#d8eefc';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(flagX, p.y - 4);
        ctx.lineTo(flagX, p.y - 54);
        ctx.stroke();

        ctx.fillStyle = p.kind === 'goal' ? level.accentColor : level.glowColor;
        ctx.beginPath();
        ctx.moveTo(flagX, p.y - 54);
        ctx.quadraticCurveTo(flagX + 16, p.y - 49 + flutter, flagX + 32, p.y - 43 + flutter * 0.6);
        ctx.lineTo(flagX, p.y - 32);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  #drawStations(ctx, level, elapsed, crosswindForce, minX, maxX) {
    ctx.save();
    for (const p of level.platforms) {
      if (p.kind !== 'station' && p.kind !== 'goal') continue;
      if (p.x + p.w < minX || p.x > maxX) continue;

      const isGoal = p.kind === 'goal';
      const stX = isGoal ? p.x + p.w * 0.52 : p.x + 28;
      const stW = 148;
      const stH = 88;
      const baseY = p.y - 4;

      // Station timber-and-steel shelter body
      ctx.fillStyle = '#182c42';
      ctx.strokeStyle = 'rgba(176, 224, 248, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(stX, baseY - stH, stW, stH, [6, 6, 2, 2]);
      ctx.fill();
      ctx.stroke();

      // Warm lit arched station windows
      for (const wx of [stX + 22, stX + 94]) {
        const winGlow = ctx.createRadialGradient(wx + 16, baseY - 46, 2, wx + 16, baseY - 46, 32);
        winGlow.addColorStop(0, 'rgba(255, 226, 150, 0.85)');
        winGlow.addColorStop(1, 'rgba(255, 200, 110, 0)');
        ctx.fillStyle = winGlow;
        ctx.beginPath();
        ctx.arc(wx + 16, baseY - 46, 32, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffe299';
        ctx.beginPath();
        ctx.roundRect(wx, baseY - 62, 32, 34, [14, 14, 3, 3]);
        ctx.fill();
      }

      // Station arched boarding doorway
      ctx.fillStyle = '#0c1826';
      ctx.beginPath();
      ctx.roundRect(stX + 60, baseY - 50, 28, 50, [14, 14, 0, 0]);
      ctx.fill();

      // Sloped alpine A-frame roof with heavy snow blanket
      ctx.fillStyle = '#223d59';
      ctx.beginPath();
      ctx.moveTo(stX - 14, baseY - stH + 4);
      ctx.lineTo(stX + stW * 0.5, baseY - stH - 36);
      ctx.lineTo(stX + stW + 14, baseY - stH + 4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = level.snowTint;
      ctx.beginPath();
      ctx.moveTo(stX - 18, baseY - stH + 4);
      ctx.lineTo(stX + stW * 0.5, baseY - stH - 42);
      ctx.lineTo(stX + stW + 18, baseY - stH + 4);
      ctx.lineTo(stX + stW + 8, baseY - stH + 9);
      ctx.lineTo(stX + stW * 0.5, baseY - stH - 31);
      ctx.lineTo(stX - 8, baseY - stH + 9);
      ctx.closePath();
      ctx.fill();

      // Rotating bullwheel pulley mounted on roof gable
      const wheelX = stX + stW * 0.5;
      const wheelY = baseY - stH - 14;
      ctx.save();
      ctx.translate(wheelX, wheelY);
      ctx.rotate(elapsed * 1.8);
      ctx.strokeStyle = level.accentColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.moveTo(-12, 0);
      ctx.lineTo(12, 0);
      ctx.moveTo(0, -12);
      ctx.lineTo(0, 12);
      ctx.stroke();
      ctx.restore();

      // Swaying hanging station lantern
      const sway = Math.sin(elapsed * 2.4) * (0.08 + Math.abs(crosswindForce) * 0.04);
      ctx.save();
      ctx.translate(stX + stW + 8, baseY - stH + 6);
      ctx.rotate(sway);
      ctx.strokeStyle = '#9ec3dc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 14);
      ctx.stroke();

      ctx.fillStyle = level.accentColor;
      ctx.shadowColor = level.accentColor;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(0, 17, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();
    }
    ctx.restore();
  }

  #drawDecorations(ctx, level, elapsed, crosswindForce, minX, maxX) {
    if (!level.decorations) return;
    ctx.save();

    for (const d of level.decorations) {
      if (d.x < minX || d.x > maxX) continue;
      const baseY = d.y - 4;

      if (d.type === 'pine') {
        const s = d.scale || 1;
        const sway = Math.sin(elapsed * 1.8 + d.x * 0.01) * (1.8 + Math.abs(crosswindForce) * 1.2);
        ctx.save();
        ctx.translate(d.x, baseY);
        ctx.scale(s, s);

        // Trunk
        ctx.fillStyle = '#2b1e1a';
        ctx.fillRect(-4, -14, 8, 14);

        // Layered snow-dusted pine boughs
        for (let tier = 0; tier < 3; tier++) {
          const yTop = -64 + tier * 16;
          const yBot = -32 + tier * 16;
          const halfW = 14 + tier * 6;
          const tipOffset = sway * (1 - tier * 0.25);

          ctx.fillStyle = '#11333b';
          ctx.beginPath();
          ctx.moveTo(tipOffset, yTop);
          ctx.lineTo(halfW, yBot);
          ctx.lineTo(-halfW, yBot);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = level.snowTint;
          ctx.beginPath();
          ctx.moveTo(tipOffset, yTop);
          ctx.lineTo(halfW * 0.56, yTop + 12);
          ctx.lineTo(tipOffset, yTop + 8);
          ctx.lineTo(-halfW * 0.56, yTop + 12);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      } else if (d.type === 'lantern') {
        const sway = Math.sin(elapsed * 2.6 + d.x) * (0.07 + Math.abs(crosswindForce) * 0.04);
        ctx.strokeStyle = '#7ea3bf';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(d.x, baseY);
        ctx.lineTo(d.x, baseY - 38);
        ctx.lineTo(d.x + 12, baseY - 38);
        ctx.stroke();

        ctx.save();
        ctx.translate(d.x + 12, baseY - 38);
        ctx.rotate(sway);
        const lGlow = ctx.createRadialGradient(0, 10, 2, 0, 10, 24);
        lGlow.addColorStop(0, 'rgba(255, 224, 140, 0.85)');
        lGlow.addColorStop(1, 'rgba(255, 200, 100, 0)');
        ctx.fillStyle = lGlow;
        ctx.beginPath();
        ctx.arc(0, 10, 24, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = level.accentColor;
        ctx.beginPath();
        ctx.roundRect(-4, 5, 8, 10, 3);
        ctx.fill();
        ctx.restore();
      } else if (d.type === 'sign') {
        ctx.fillStyle = '#5c4332';
        ctx.fillRect(d.x - 2, baseY - 26, 4, 26);
        ctx.fillStyle = '#87644b';
        ctx.beginPath();
        ctx.moveTo(d.x - 10, baseY - 24);
        ctx.lineTo(d.x + 12, baseY - 24);
        ctx.lineTo(d.x + 18, baseY - 19);
        ctx.lineTo(d.x + 12, baseY - 14);
        ctx.lineTo(d.x - 10, baseY - 14);
        ctx.closePath();
        ctx.fill();
      } else if (d.type === 'crystal') {
        const s = d.scale || 1;
        const pulse = 0.65 + 0.35 * Math.sin(elapsed * 2.3 + d.x);
        ctx.save();
        ctx.translate(d.x, baseY);
        ctx.scale(s, s);

        const cGlow = ctx.createRadialGradient(0, -18, 2, 0, -18, 30);
        cGlow.addColorStop(0, `rgba(114, 240, 255, ${(0.45 * pulse).toFixed(2)})`);
        cGlow.addColorStop(1, 'rgba(114, 240, 255, 0)');
        ctx.fillStyle = cGlow;
        ctx.beginPath();
        ctx.arc(0, -18, 30, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#5ad4f5';
        ctx.beginPath();
        ctx.moveTo(0, -36);
        ctx.lineTo(10, -14);
        ctx.lineTo(6, 0);
        ctx.lineTo(-6, 0);
        ctx.lineTo(-10, -14);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#c4f8ff';
        ctx.beginPath();
        ctx.moveTo(0, -36);
        ctx.lineTo(0, 0);
        ctx.lineTo(-6, 0);
        ctx.lineTo(-10, -14);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.restore();
  }

  #drawMovingPlatforms(ctx, movingPlatforms, level, minX, maxX) {
    if (!movingPlatforms || movingPlatforms.length === 0) return;
    ctx.save();
    for (const mp of movingPlatforms) {
      if (mp.x + mp.w < minX || mp.x > maxX) continue;

      // Subtle guide rail behind the lift
      ctx.strokeStyle = 'rgba(138, 214, 245, 0.22)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(mp.xStart + mp.w * 0.5, mp.yStart + 9);
      ctx.lineTo(mp.xEnd + mp.w * 0.5, mp.yEnd + 9);
      ctx.stroke();
      ctx.setLineDash([]);

      // Lift chassis & glowing propulsion thrusters
      ctx.fillStyle = '#203c58';
      ctx.strokeStyle = level.glowColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(mp.x, mp.y, mp.w, mp.h, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = level.snowTint;
      ctx.beginPath();
      ctx.roundRect(mp.x, mp.y - 3, mp.w, 5, 3);
      ctx.fill();

      ctx.fillStyle = level.accentColor;
      ctx.beginPath();
      ctx.arc(mp.x + 14, mp.y + mp.h * 0.5, 3, 0, Math.PI * 2);
      ctx.arc(mp.x + mp.w - 14, mp.y + mp.h * 0.5, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  #drawConveyors(ctx, conveyors, elapsed, level, minX, maxX) {
    if (!conveyors || conveyors.length === 0) return;
    ctx.save();

    for (const c of conveyors) {
      if (c.x + c.w < minX || c.x > maxX) continue;

      // Belt track casing
      ctx.fillStyle = '#122234';
      ctx.strokeStyle = c.dir > 0 ? '#5cf2b8' : '#ff9f6e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(c.x, c.y, c.w, c.h, 5);
      ctx.fill();
      ctx.stroke();

      // Animated directional chevrons along the belt
      const isReversedFlash = c.reverseFlashTimer > 0;
      const spacing = 22;
      const scroll = ((elapsed * c.speed * 0.55 * c.dir) % spacing + spacing) % spacing;
      ctx.strokeStyle = isReversedFlash ? '#ffe07d' : c.dir > 0 ? '#6effc8' : '#ffb07d';
      ctx.lineWidth = isReversedFlash ? 2.6 : 2;
      ctx.beginPath();
      for (let bx = c.x + 10 + scroll; bx < c.x + c.w - 10; bx += spacing) {
        const tip = c.dir * 5;
        ctx.moveTo(bx - tip, c.y + 2.5);
        ctx.lineTo(bx + tip, c.y + c.h * 0.5);
        ctx.lineTo(bx - tip, c.y + c.h - 2.5);
      }
      ctx.stroke();

      // Clear reversal callout label when flipped on 3rd prism activation
      if (isReversedFlash) {
        ctx.fillStyle = '#ffe07d';
        ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(c.dir > 0 ? 'REVERSED >>>' : '<<< REVERSED', c.x + c.w * 0.5, c.y - 8);
      }

      // End rollers
      ctx.fillStyle = '#89aec9';
      for (const rx of [c.x + 5, c.x + c.w - 5]) {
        ctx.beginPath();
        ctx.arc(rx, c.y + c.h * 0.5, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  #drawObstacles(ctx, obstacles, level, minX, maxX) {
    if (!obstacles || obstacles.length === 0) return;
    ctx.save();

    for (const o of obstacles) {
      if (o.x + o.w < minX || o.x > maxX) continue;

      if (o.kind === 'barrier') {
        // Frost-dusted alpine supply crate barrier
        ctx.fillStyle = '#334e68';
        ctx.strokeStyle = '#9ec3dc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(o.x, o.y, o.w, o.h, 4);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 207, 110, 0.45)';
        ctx.beginPath();
        ctx.moveTo(o.x + 4, o.y + 4);
        ctx.lineTo(o.x + o.w - 4, o.y + o.h - 4);
        ctx.moveTo(o.x + o.w - 4, o.y + 4);
        ctx.lineTo(o.x + 4, o.y + o.h - 4);
        ctx.stroke();

        ctx.fillStyle = level.snowTint;
        ctx.beginPath();
        ctx.roundRect(o.x - 1, o.y - 3, o.w + 2, 5, 2.5);
        ctx.fill();
      } else if (o.kind === 'spikes') {
        // Sharp glowing frost-crystal hazard spikes
        const spikeCount = Math.max(2, Math.floor(o.w / 12));
        const sw = o.w / spikeCount;
        ctx.fillStyle = '#ff6f7d';
        ctx.strokeStyle = '#ffdce0';
        ctx.lineWidth = 1.2;
        for (let i = 0; i < spikeCount; i++) {
          const sx = o.x + i * sw;
          ctx.beginPath();
          ctx.moveTo(sx, o.y + o.h);
          ctx.lineTo(sx + sw * 0.5, o.y);
          ctx.lineTo(sx + sw, o.y + o.h);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
    }

    ctx.restore();
  }

  #drawExitGate(ctx, gate, unlocked, elapsed, level, minX, maxX) {
    if (!gate || gate.x + gate.w < minX || gate.x > maxX) return;
    ctx.save();

    // Stone & brass portal arch
    ctx.fillStyle = '#182c42';
    ctx.strokeStyle = unlocked ? '#6effc8' : '#ff8c70';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(gate.x, gate.y, gate.w, gate.h, [24, 24, 3, 3]);
    ctx.fill();
    ctx.stroke();

    if (unlocked) {
      const portalGrad = ctx.createRadialGradient(
        gate.x + gate.w * 0.5,
        gate.y + gate.h * 0.52,
        4,
        gate.x + gate.w * 0.5,
        gate.y + gate.h * 0.52,
        gate.h * 0.6
      );
      portalGrad.addColorStop(0, '#ffffff');
      portalGrad.addColorStop(0.45, 'rgba(110, 255, 200, 0.85)');
      portalGrad.addColorStop(1, 'rgba(92, 232, 255, 0.1)');
      ctx.fillStyle = portalGrad;
      ctx.beginPath();
      ctx.roundRect(gate.x + 6, gate.y + 8, gate.w - 12, gate.h - 10, [18, 18, 2, 2]);
      ctx.fill();

      // Swirling energy ring
      ctx.strokeStyle = level.accentColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(gate.x + gate.w * 0.5, gate.y + gate.h * 0.52, 14 + Math.sin(elapsed * 4) * 2, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Locked energy barrier bars
      ctx.strokeStyle = 'rgba(255, 118, 98, 0.85)';
      ctx.lineWidth = 3;
      for (let lx = gate.x + 14; lx < gate.x + gate.w - 10; lx += 13) {
        ctx.beginPath();
        ctx.moveTo(lx, gate.y + 10);
        ctx.lineTo(lx, gate.y + gate.h - 4);
        ctx.stroke();
      }
    }

    ctx.fillStyle = unlocked ? '#8effd6' : '#ffb09e';
    ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(unlocked ? 'EXIT OPEN' : 'LOCKED', gate.x + gate.w * 0.5, gate.y - 8);
    ctx.restore();
  }

  #drawSafeCorridors(ctx, prismStates, elapsed, minX, maxX) {
    ctx.save();
    for (const prism of prismStates) {
      if (!prism.aligned || !prism.corridor) continue;
      const c = prism.corridor;
      if (c.x + c.w < minX || c.x > maxX) continue;

      const shimmer = 0.18 + Math.sin(elapsed * 3.5) * 0.04;
      const grad = ctx.createLinearGradient(c.x, c.y, c.x + c.w, c.y);
      grad.addColorStop(0, `rgba(92, 255, 208, ${(shimmer + 0.08).toFixed(2)})`);
      grad.addColorStop(0.5, `rgba(92, 232, 255, ${shimmer.toFixed(2)})`);
      grad.addColorStop(1, 'rgba(92, 255, 208, 0.08)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(c.x, c.y, c.w, c.h, 12);
      ctx.fill();

      ctx.strokeStyle = 'rgba(110, 255, 208, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.roundRect(c.x, c.y, c.w, c.h, 12);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(155, 255, 224, 0.85)';
      ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SAFE CORRIDOR', c.x + c.w * 0.5, c.y + 14);
    }
    ctx.restore();
  }

  #drawPickups(ctx, pickupStates, elapsed, level, minX, maxX) {
    if (!pickupStates || pickupStates.length === 0) return;
    ctx.save();

    for (const pk of pickupStates) {
      if (pk.collected || pk.x < minX - 24 || pk.x > maxX + 24) continue;
      const bob = Math.sin(elapsed * 3.2 + pk.x * 0.02) * 4;
      const py = pk.y + bob;

      const glow = ctx.createRadialGradient(pk.x, py, 2, pk.x, py, 20);
      glow.addColorStop(0, 'rgba(120, 248, 255, 0.65)');
      glow.addColorStop(1, 'rgba(120, 248, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(pk.x, py, 20, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = level.glowColor;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(pk.x, py - 10);
      ctx.lineTo(pk.x + 8, py);
      ctx.lineTo(pk.x, py + 10);
      ctx.lineTo(pk.x - 8, py);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  #drawRotatingPrisms(ctx, prismStates, level, elapsed, playerPos, minX, maxX) {
    ctx.save();
    for (const anchor of prismStates) {
      if (anchor.x < minX || anchor.x > maxX) continue;
      const angleIdx = anchor.angleIndex ?? 0;
      const angle = PRISM_ANGLES[angleIdx] ?? elapsed * level.prismSpeed;
      const bob = Math.sin(elapsed * 2.2 + (anchor.phase || 0)) * 3;
      const isAligned = Boolean(anchor.aligned);

      // Stone-and-brass optical pedestal
      ctx.fillStyle = '#1f364d';
      ctx.beginPath();
      ctx.roundRect(anchor.x - 14, anchor.y + 18, 28, 16, 4);
      ctx.fill();
      ctx.strokeStyle = isAligned ? '#6effc8' : '#b4d6eb';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(anchor.x, anchor.y + 18);
      ctx.lineTo(anchor.x, anchor.y + 8);
      ctx.stroke();

      // Activation counter pips (1/3 .. 3/3)
      const countMod = anchor.activationCount ? (anchor.activationCount % 3 || 3) : 0;
      for (let pip = 0; pip < 3; pip++) {
        ctx.fillStyle = pip < countMod ? level.accentColor : 'rgba(255, 255, 255, 0.2)';
        ctx.beginPath();
        ctx.arc(anchor.x - 8 + pip * 8, anchor.y + 26, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(anchor.x, anchor.y + bob);

      // Target alignment guide ring & green target notch so players see goal angle
      const targetAngle = PRISM_ANGLES[anchor.alignedIndex ?? 0] ?? 0;
      ctx.strokeStyle = isAligned ? 'rgba(110, 255, 208, 0.5)' : 'rgba(255, 207, 110, 0.32)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#6effc8';
      ctx.beginPath();
      ctx.arc(Math.cos(targetAngle) * 24, Math.sin(targetAngle) * 24, 3.6, 0, Math.PI * 2);
      ctx.fill();

      // Activation shockwave pulse
      if (anchor.pulseTimer > 0) {
        const t = 1 - anchor.pulseTimer / 0.7;
        const ringColor = isAligned ? '110, 255, 208' : '255, 198, 92';
        ctx.strokeStyle = `rgba(${ringColor}, ${(1 - t).toFixed(2)})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 16 + t * 34, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Directional beam reflecting current prism angle
      ctx.save();
      ctx.rotate(angle);
      const beamColor = isAligned ? '110, 255, 208' : '110, 232, 255';
      const beamGrad = ctx.createLinearGradient(0, 0, 145, 0);
      beamGrad.addColorStop(0, `rgba(${beamColor}, ${isAligned ? 0.55 : 0.34})`);
      beamGrad.addColorStop(1, `rgba(${beamColor}, 0)`);
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(6, -4);
      ctx.lineTo(145, -24);
      ctx.lineTo(145, 24);
      ctx.lineTo(6, 4);
      ctx.closePath();
      ctx.fill();

      // 2D faceted crystal prism
      ctx.fillStyle = isAligned ? '#6effc8' : level.glowColor;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(12, 0);
      ctx.lineTo(0, 16);
      ctx.lineTo(-12, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(4, 0);
      ctx.lineTo(0, 16);
      ctx.lineTo(-12, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Orbiting light motes
      for (let m = 0; m < 2; m++) {
        const orbAngle = elapsed * 2.6 + (anchor.phase || 0) + m * Math.PI;
        ctx.fillStyle = isAligned ? '#6effc8' : level.accentColor;
        ctx.beginPath();
        ctx.arc(Math.cos(orbAngle) * 19, Math.sin(orbAngle) * 9, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Interactive puzzle hint badge when player is nearby
      if (playerPos && Math.abs(playerPos.x - anchor.x) <= 105 && Math.abs((playerPos.y - 24) - anchor.y) <= 95) {
        const hasConveyor = (anchor.linkedConveyors && anchor.linkedConveyors.length > 0);
        const label = isAligned
          ? 'ALIGNED (E)'
          : hasConveyor
            ? `PRESS E (${countMod}/3 REV)`
            : 'PRESS E TO ALIGN';
        const boxW = Math.max(78, label.length * 6.8 + 16);

        ctx.fillStyle = 'rgba(8, 22, 38, 0.92)';
        ctx.strokeStyle = isAligned ? '#6effc8' : level.accentColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(-boxW * 0.5, -48, boxW, 21, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isAligned ? '#8effd6' : '#ffffff';
        ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, 0, -34);
      }

      ctx.restore();
    }
    ctx.restore();
  }

  #drawPatrollingSentries(ctx, sentryStates, level, elapsed, getSentryPosition, minX, maxX) {
    ctx.save();
    for (const sentry of sentryStates) {
      const pos = sentry.x !== undefined && sentry.mode !== undefined ? sentry : getSentryPosition(sentry);
      if (!pos || pos.x < minX || pos.x > maxX) continue;

      const mode = sentry.mode || 'patrol';
      const hoverBob = Math.sin(elapsed * (mode === 'warning' ? 16 : 6) + sentry.phase) * 1.4;
      const sy = pos.y + hoverBob;

      // Sweeping optical detection cone (intensifies in warning/attack states)
      const coneLen = mode === 'patrol' ? 86 : 112;
      const coneColor = mode === 'attack' ? '255, 62, 82' : mode === 'warning' ? '255, 198, 72' : '255, 126, 103';
      const coneAlpha = mode === 'patrol' ? 0.34 : 0.56;
      const scanGrad = ctx.createLinearGradient(pos.x, sy, pos.x + pos.dir * coneLen, sy);
      scanGrad.addColorStop(0, `rgba(${coneColor}, ${coneAlpha})`);
      scanGrad.addColorStop(1, `rgba(${coneColor}, 0)`);
      ctx.fillStyle = scanGrad;
      ctx.beginPath();
      ctx.moveTo(pos.x, sy - 4);
      ctx.lineTo(pos.x + pos.dir * coneLen, sy - 20);
      ctx.lineTo(pos.x + pos.dir * coneLen, sy + 16);
      ctx.lineTo(pos.x, sy + 4);
      ctx.closePath();
      ctx.fill();

      // Warning telegraph ring & exclamation indicator before attack
      if (mode === 'warning') {
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 24);
        ctx.strokeStyle = `rgba(255, 208, 92, ${(0.5 + pulse * 0.45).toFixed(2)})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(pos.x, sy, 22 + pulse * 8, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#ffcf56';
        ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', pos.x, sy - 26);
      } else if (mode === 'attack' && sentry.pulseRadius > 0) {
        ctx.strokeStyle = 'rgba(255, 76, 98, 0.85)';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(pos.x, sy, sentry.pulseRadius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Rotating top radar antenna
      const antennaSweep = Math.sin(elapsed * (mode === 'warning' ? 12 : 4.5) + sentry.phase) * 4;
      ctx.strokeStyle = '#9ec3dc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pos.x, sy - 10);
      ctx.lineTo(pos.x, sy - 18);
      ctx.moveTo(pos.x - 5 + antennaSweep, sy - 18);
      ctx.lineTo(pos.x + 5 + antennaSweep, sy - 18);
      ctx.stroke();

      // Armored automaton chassis
      const bodyGrad = ctx.createLinearGradient(pos.x, sy - 12, pos.x, sy + 9);
      bodyGrad.addColorStop(0, mode === 'warning' ? '#4a3d2a' : '#2a4966');
      bodyGrad.addColorStop(1, '#122438');
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = mode === 'attack' ? '#ff647c' : mode === 'warning' ? '#ffcf56' : '#a5cce6';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(pos.x - 13, sy - 11, 26, 19, 7);
      ctx.fill();
      ctx.stroke();

      // Glowing sentry visor eye
      ctx.fillStyle = mode === 'warning' ? '#ffcf56' : level.sentryColor;
      ctx.shadowColor = mode === 'warning' ? '#ffcf56' : level.sentryColor;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(pos.x + pos.dir * 6, sy - 2, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Rolling tread assembly with spinning bogie wheels
      ctx.fillStyle = '#09131e';
      ctx.beginPath();
      ctx.roundRect(pos.x - 14, pos.y + 6, 28, 7, 3.5);
      ctx.fill();

      ctx.fillStyle = '#7599b5';
      for (const wx of [-8, 0, 8]) {
        ctx.beginPath();
        ctx.arc(pos.x + wx, pos.y + 9.5, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  #drawCableTowersAndCables(ctx, level, elapsed, getCableY) {
    const { xStart, xEnd, travelSpeed } = level.cableway;
    ctx.save();

    for (const pylonX of [xStart, xEnd]) {
      const topY = getCableY(pylonX) - 12;
      const baseY = WORLD_HEIGHT;
      const heightSpan = baseY - topY;

      // Concrete snow-capped footing
      ctx.fillStyle = '#192a3d';
      ctx.beginPath();
      ctx.roundRect(pylonX - 24, baseY - 24, 48, 28, 4);
      ctx.fill();

      // Tapered steel lattice legs
      ctx.strokeStyle = '#89aec9';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(pylonX - 20, baseY - 22);
      ctx.lineTo(pylonX - 5, topY);
      ctx.moveTo(pylonX + 20, baseY - 22);
      ctx.lineTo(pylonX + 5, topY);
      ctx.stroke();

      // X-braced cross-struts along tower height
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = 'rgba(137, 174, 201, 0.7)';
      const segments = 5;
      for (let s = 0; s < segments; s++) {
        const t1 = s / segments;
        const t2 = (s + 1) / segments;
        const y1 = topY + heightSpan * t1;
        const y2 = topY + heightSpan * t2;
        const w1 = 5 + t1 * 15;
        const w2 = 5 + t2 * 15;
        ctx.beginPath();
        ctx.moveTo(pylonX - w1, y1);
        ctx.lineTo(pylonX + w2, y2);
        ctx.moveTo(pylonX + w1, y1);
        ctx.lineTo(pylonX - w2, y2);
        ctx.stroke();
      }

      // Crossbar saddle & maintenance catwalk
      ctx.fillStyle = '#324e68';
      ctx.beginPath();
      ctx.roundRect(pylonX - 22, topY + 6, 44, 6, 2);
      ctx.fill();

      // Rotating cable sheave pulleys at tower saddle
      for (const sx of [-12, 12]) {
        ctx.save();
        ctx.translate(pylonX + sx, topY + 2);
        ctx.rotate(elapsed * (travelSpeed * 0.03));
        ctx.fillStyle = '#25415c';
        ctx.strokeStyle = '#cde8f8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-5, 0);
        ctx.lineTo(5, 0);
        ctx.stroke();
        ctx.restore();
      }

      // Pulsing aviation warning beacon
      const beaconPulse = 0.55 + 0.45 * Math.sin(elapsed * 3.8);
      ctx.fillStyle = level.accentColor;
      ctx.globalAlpha = beaconPulse;
      ctx.beginPath();
      ctx.arc(pylonX, topY - 9, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Upper haul cable
    ctx.strokeStyle = 'rgba(176, 224, 248, 0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let x = xStart; x <= xEnd; x += 16) {
      const y = getCableY(x) - 12;
      if (x === xStart) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Main load-bearing aerial gondola cableway
    ctx.strokeStyle = '#d6eefc';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let x = xStart; x <= xEnd; x += 12) {
      const y = getCableY(x);
      if (x === xStart) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.restore();
  }

  #createStars(count) {
    return Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.7 + Math.random() * 1.4,
      twinkle: 1.2 + Math.random() * 2.5,
      phase: Math.random() * Math.PI * 2
    }));
  }

  #createStormClouds(count) {
    return Array.from({ length: count }, (_, i) => ({
      x: i / count,
      y: 0.15 + ((i * 23) % 10) * 0.06,
      w: 0.7 + (i % 3) * 0.25,
      speed: 0.014 + (i % 4) * 0.006,
      alpha: 0.45 + (i % 3) * 0.12
    }));
  }

  #createFogBands(count) {
    return Array.from({ length: count }, (_, i) => ({
      x: i / count,
      yOffset: (i % 3) * 0.055,
      w: 0.22 + (i % 3) * 0.08,
      h: 0.045 + (i % 2) * 0.02,
      speed: 0.012 + i * 0.003
    }));
  }

  #createFacetedMountains(count, basePeakY, variance) {
    return Array.from({ length: count }, (_, i) => ({
      peakY: basePeakY + ((i * 37) % 10) * (variance / 10),
      valleyY: basePeakY + variance + 0.12 + ((i * 17) % 6) * 0.015,
      hasSnow: i % 2 === 0 || i % 3 === 0
    }));
  }
}
