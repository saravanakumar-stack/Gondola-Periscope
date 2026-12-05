import { WORLD_HEIGHT } from './levels.js';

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
