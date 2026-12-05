import { getLevelById } from './levels.js';
import { Player } from './player.js';

/**
 * Core 2D HTML5 Canvas engine for Gondola Periscope.
 * Renders snowy mountain environments, swaying aerial gondola cableways,
 * mountain platforms, rotating prism mechanisms, patrolling sentries,
 * and crosswind snow effects.
 */
export class Game {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 1280;
    this.height = 720;
    this.dpr = 1;

    this.state = 'loading'; // 'loading' | 'menu' | 'playing'
    this.currentLevelId = 1;
    this.level = getLevelById(this.currentLevelId);

    this.player = new Player();
    this.elapsed = 0;
    this.scrollOffset = 0;
    this.crosswindForce = 0;
    this.lastFrameTime = 0;
    this.rafId = null;

    this.input = {
      left: false,
      right: false,
      up: false,
      down: false
    };

    this.stars = this.#createStars(52);
    this.snowflakes = this.#createSnowflakes(96);
    this.windStreaks = this.#createWindStreaks(10);
    this.farPeaks = this.#createMountainProfile(14, 0.38);
    this.nearPeaks = this.#createMountainProfile(12, 0.27);
  }

  /**
   * Resize the canvas backing store to match its CSS container and DPI.
   */
  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const cssWidth = Math.max(320, rect.width || window.innerWidth);
    const cssHeight = Math.max(240, rect.height || window.innerHeight);

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = cssWidth;
    this.height = cssHeight;

    this.canvas.width = Math.round(cssWidth * this.dpr);
    this.canvas.height = Math.round(cssHeight * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  /**
   * Switch active level configuration (1..3).
   * @param {number} levelId
   */
  setLevel(levelId) {
    this.currentLevelId = levelId;
    this.level = getLevelById(levelId);
  }

  /**
   * Transition engine state ('loading' | 'menu' | 'playing').
   * @param {'loading' | 'menu' | 'playing'} nextState
   */
  setState(nextState) {
    this.state = nextState;
    if (nextState === 'playing') {
      this.player.reset();
    }
  }

  /**
   * Handle keyboard press/release events.
   * @param {string} code KeyboardEvent.code
   * @param {boolean} isDown
   */
  handleKey(code, isDown) {
    switch (code) {
      case 'ArrowLeft':
      case 'KeyA':
        this.input.left = isDown;
        break;
      case 'ArrowRight':
      case 'KeyD':
        this.input.right = isDown;
        break;
      case 'ArrowUp':
      case 'KeyW':
        this.input.up = isDown;
        break;
      case 'ArrowDown':
      case 'KeyS':
        this.input.down = isDown;
        break;
      case 'Space':
        if (isDown && this.state === 'playing') {
          this.player.togglePeriscope();
        }
        break;
      default:
        break;
    }
  }

  /**
   * Start the requestAnimationFrame render loop.
   */
  startLoop() {
    if (this.rafId !== null) return;
    this.lastFrameTime = performance.now();

    const tick = (now) => {
      const rawDt = (now - this.lastFrameTime) / 1000;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      this.lastFrameTime = now;

      this.update(dt);
      this.render();

      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  /**
   * Stop the animation loop.
   */
  stopLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  /**
   * Advance simulation state by dt seconds.
   * @param {number} dt
   */
  update(dt) {
    this.elapsed += dt;
    const isPlaying = this.state === 'playing';
    const windBase = this.level.crosswindStrength;

    // Gusting mountain crosswind oscillates smoothly over time
    this.crosswindForce =
      Math.sin(this.elapsed * 0.9) * windBase +
      Math.cos(this.elapsed * 2.1) * (windBase * 0.35);

    this.scrollOffset += (14 + windBase * 8) * (isPlaying ? 1 : 0.45) * dt;

    this.player.update(dt, this.elapsed, this.input, isPlaying, this.crosswindForce);

    const activeCount = Math.min(this.snowflakes.length, this.level.snowDensity);
    for (let i = 0; i < activeCount; i++) {
      const s = this.snowflakes[i];
      s.y += s.fallSpeed * dt;
      s.x += (s.drift + this.crosswindForce * 0.085) * dt;
      if (s.y > 1.04) {
        s.y = -0.04;
        s.x = Math.random();
      }
      if (s.x > 1.06) s.x -= 1.12;
      if (s.x < -0.06) s.x += 1.12;
    }

    for (const streak of this.windStreaks) {
      streak.x += (0.28 + Math.abs(this.crosswindForce) * 0.22) * Math.sign(this.crosswindForce || 1) * dt;
      if (streak.x > 1.25) streak.x = -0.25;
      if (streak.x < -0.25) streak.x = 1.25;
    }
  }

  /**
   * Draw the full layered 2D alpine tramway scene onto the HTML5 Canvas.
   */
  render() {
    const { ctx, width, height, level } = this;
    const cableBaseY = height * 0.34;
    const getCableY = (x) => this.#computeCableY(x, width, cableBaseY, level);

    ctx.clearRect(0, 0, width, height);

    this.#drawSky(ctx, width, height, level);
    this.#drawMoonAndStars(ctx, width, height, level);
    this.#drawMountainLayer(ctx, width, height, this.farPeaks, 0.12, level.mountainFar, level.snowTint, 0.72);
    this.#drawMountainLayer(ctx, width, height, this.nearPeaks, 0.28, level.mountainNear, level.snowTint, 0.92);
    this.#drawMountainPlatforms(ctx, width, height, level);
    this.#drawRotatingPrisms(ctx, width, height, level);
    this.#drawPatrollingSentries(ctx, width, height, level);
    this.#drawCablewayAndPylons(ctx, width, height, cableBaseY, getCableY, level);

    this.player.draw(ctx, width, getCableY, level);

    this.#drawCrosswindAndSnow(ctx, width, height, level);

    if (this.state === 'playing') {
      this.#drawPeriscopeOverlay(ctx, width, height, level);
    }
  }

  #computeCableY(x, width, cableBaseY, level) {
    const t = Math.max(0, Math.min(1, x / Math.max(1, width)));
    const catenarySag = Math.sin(t * Math.PI) * Math.min(68, this.height * 0.095);
    const dynamicSway =
      Math.sin(t * Math.PI) *
      Math.sin(this.elapsed * level.cableSwaySpeed + t * 2.2) *
      (level.cableSwayAmp + Math.abs(this.crosswindForce) * 2.2);
    return cableBaseY + catenarySag + dynamicSway;
  }

  #drawSky(ctx, width, height, level) {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, level.skyPalette[0]);
    grad.addColorStop(0.55, level.skyPalette[1]);
    grad.addColorStop(1, level.skyPalette[2]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  #drawMoonAndStars(ctx, width, height, level) {
    ctx.save();
    for (const star of this.stars) {
      const alpha = 0.3 + 0.55 * (0.5 + 0.5 * Math.sin(this.elapsed * star.twinkle + star.phase));
      ctx.fillStyle = `rgba(235, 248, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * height * 0.52, star.r, 0, Math.PI * 2);
      ctx.fill();
    }

    const moonX = width * 0.8;
    const moonY = height * 0.18;
    const moonR = Math.max(22, Math.min(42, width * 0.032));

    const halo = ctx.createRadialGradient(moonX, moonY, moonR * 0.4, moonX, moonY, moonR * 3.6);
    halo.addColorStop(0, 'rgba(215, 242, 255, 0.32)');
    halo.addColorStop(1, 'rgba(215, 242, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 3.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = level.moonColor;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  #drawMountainLayer(ctx, width, height, peaks, parallaxFactor, bodyColor, snowTint, snowOpacity) {
    const step = width / (peaks.length - 2);
    const drift = (this.scrollOffset * parallaxFactor) % step;

    ctx.save();
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(-step, height);

    for (let i = 0; i < peaks.length; i++) {
      const px = i * step - drift;
      const py = height * peaks[i].yRatio;
      ctx.lineTo(px, py);
    }

    ctx.lineTo(width + step, height);
    ctx.closePath();
    ctx.fill();

    // Snow caps along mountain peaks
    ctx.fillStyle = snowTint;
    ctx.globalAlpha = snowOpacity;
    for (let i = 1; i < peaks.length - 1; i++) {
      const peak = peaks[i];
      if (!peak.snowCap) continue;
      const px = i * step - drift;
      const py = height * peak.yRatio;
      const capW = step * 0.42;
      const capH = height * 0.065;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + capW, py + capH);
      ctx.lineTo(px + capW * 0.35, py + capH * 0.72);
      ctx.lineTo(px, py + capH * 1.05);
      ctx.lineTo(px - capW * 0.35, py + capH * 0.72);
      ctx.lineTo(px - capW, py + capH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  #drawMountainPlatforms(ctx, width, height, level) {
    const platforms = this.#getPlatformLayout(width, height);
    ctx.save();

    for (const p of platforms) {
      // Rocky cliff support pillar under the platform
      ctx.fillStyle = '#0a1828';
      ctx.beginPath();
      ctx.moveTo(p.x + p.w * 0.12, p.y + p.h);
      ctx.lineTo(p.x + p.w * 0.88, p.y + p.h);
      ctx.lineTo(p.x + p.w * 0.96, height);
      ctx.lineTo(p.x + p.w * 0.04, height);
      ctx.closePath();
      ctx.fill();

      // Platform steel & timber deck
      ctx.fillStyle = level.platformColor;
      ctx.strokeStyle = 'rgba(138, 214, 245, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, p.h, 6);
      ctx.fill();
      ctx.stroke();

      // Snow layer crowning the platform
      ctx.fillStyle = level.snowTint;
      ctx.beginPath();
      ctx.roundRect(p.x - 2, p.y - 4, p.w + 4, 7, 4);
      ctx.fill();

      // Station beacon light
      ctx.fillStyle = level.accentColor;
      ctx.beginPath();
      ctx.arc(p.x + p.w * 0.5, p.y + p.h * 0.52, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  #drawRotatingPrisms(ctx, width, height, level) {
    const platforms = this.#getPlatformLayout(width, height);
    const prismAnchors = [
      { x: platforms[1].x + platforms[1].w * 0.5, y: platforms[1].y - 34, phase: 0 },
      { x: platforms[2].x + platforms[2].w * 0.22, y: platforms[2].y - 34, phase: 1.7 }
    ];

    ctx.save();
    for (const anchor of prismAnchors) {
      const angle = this.elapsed * level.prismSpeed + anchor.phase;

      // Pedestal post
      ctx.strokeStyle = '#9fc4dc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(anchor.x, anchor.y + 30);
      ctx.lineTo(anchor.x, anchor.y + 10);
      ctx.stroke();

      // Rotating optical prism & refracted beam
      ctx.save();
      ctx.translate(anchor.x, anchor.y);
      ctx.rotate(angle);

      const beamGrad = ctx.createLinearGradient(0, 0, 145, 0);
      beamGrad.addColorStop(0, 'rgba(92, 232, 255, 0.34)');
      beamGrad.addColorStop(1, 'rgba(92, 232, 255, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(6, -3);
      ctx.lineTo(145, -24);
      ctx.lineTo(145, 24);
      ctx.lineTo(6, 3);
      ctx.closePath();
      ctx.fill();

      // Crystalline diamond prism body
      ctx.fillStyle = level.glowColor;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(11, 0);
      ctx.lineTo(0, 14);
      ctx.lineTo(-11, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  #drawPatrollingSentries(ctx, width, height, level) {
    const platforms = this.#getPlatformLayout(width, height);
    const sentries = [
      { platform: platforms[1], speed: 0.75, phase: 0.4 },
      { platform: platforms[2], speed: 0.95, phase: 2.1 }
    ];

    ctx.save();
    for (const s of sentries) {
      const pad = 20;
      const travelSpan = Math.max(24, s.platform.w - pad * 2);
      const t = 0.5 + 0.5 * Math.sin(this.elapsed * s.speed + s.phase);
      const dir = Math.cos(this.elapsed * s.speed + s.phase) >= 0 ? 1 : -1;
      const sx = s.platform.x + pad + t * travelSpan;
      const sy = s.platform.y - 16;

      // Sentry visor scan beam
      const scanGrad = ctx.createLinearGradient(sx, sy, sx + dir * 75, sy);
      scanGrad.addColorStop(0, 'rgba(255, 126, 103, 0.32)');
      scanGrad.addColorStop(1, 'rgba(255, 126, 103, 0)');
      ctx.fillStyle = scanGrad;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 4);
      ctx.lineTo(sx + dir * 75, sy - 16);
      ctx.lineTo(sx + dir * 75, sy + 12);
      ctx.lineTo(sx, sy + 4);
      ctx.closePath();
      ctx.fill();

      // Patrol sentry chassis
      ctx.fillStyle = '#192f45';
      ctx.strokeStyle = '#99bdd4';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(sx - 11, sy - 9, 22, 18, 6);
      ctx.fill();
      ctx.stroke();

      // Glowing sentry eye
      ctx.fillStyle = level.sentryColor;
      ctx.beginPath();
      ctx.arc(sx + dir * 5, sy - 1, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Treads
      ctx.fillStyle = '#09131e';
      ctx.beginPath();
      ctx.roundRect(sx - 12, sy + 7, 24, 5, 2.5);
      ctx.fill();
    }
    ctx.restore();
  }

  #drawCablewayAndPylons(ctx, width, height, cableBaseY, getCableY, level) {
    ctx.save();

    // Left & right tramway steel support pylons
    for (const pylonX of [width * 0.08, width * 0.92]) {
      const topY = getCableY(pylonX) - 10;
      const baseY = height * 0.84;

      ctx.strokeStyle = '#7599b5';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(pylonX - 18, baseY);
      ctx.lineTo(pylonX - 4, topY);
      ctx.lineTo(pylonX + 4, topY);
      ctx.lineTo(pylonX + 18, baseY);
      ctx.stroke();

      // Cross-bracing
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pylonX - 12, (topY + baseY) * 0.52);
      ctx.lineTo(pylonX + 12, (topY + baseY) * 0.52);
      ctx.moveTo(pylonX - 18, topY + 6);
      ctx.lineTo(pylonX + 18, topY + 6);
      ctx.stroke();

      // Pylon warning beacon
      ctx.fillStyle = level.accentColor;
      ctx.beginPath();
      ctx.arc(pylonX, topY - 4, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Upper haul cable
    ctx.strokeStyle = 'rgba(170, 218, 242, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let x = 0; x <= width + 20; x += 20) {
      const y = getCableY(x) - 12;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Main load-bearing aerial gondola cableway
    ctx.strokeStyle = '#cde8f8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= width + 16; x += 16) {
      const y = getCableY(x);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.restore();
  }

  #drawCrosswindAndSnow(ctx, width, height, level) {
    ctx.save();

    // Subtle crosswind air streaks
    ctx.strokeStyle = 'rgba(206, 242, 255, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    for (const streak of this.windStreaks) {
      const sx = streak.x * width;
      const sy = streak.y * height;
      const len = streak.len * (0.7 + Math.abs(this.crosswindForce) * 0.35);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + len, sy + this.crosswindForce * 3);
      ctx.stroke();
    }

    // Falling wind-driven alpine snow
    const activeCount = Math.min(this.snowflakes.length, level.snowDensity);
    for (let i = 0; i < activeCount; i++) {
      const s = this.snowflakes[i];
      ctx.fillStyle = `rgba(240, 250, 255, ${s.alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle bottom ridge mist for UI contrast
    const mist = ctx.createLinearGradient(0, height * 0.82, 0, height);
    mist.addColorStop(0, 'rgba(6, 16, 28, 0)');
    mist.addColorStop(1, 'rgba(6, 16, 28, 0.5)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, height * 0.82, width, height * 0.18);
    ctx.restore();
  }

  #drawPeriscopeOverlay(ctx, width, height, level) {
    ctx.save();
    const vignette = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.35,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.74
    );
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(3, 10, 18, 0.52)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = 'rgba(202, 240, 255, 0.72)';
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `LEVEL ${level.code}: ${level.name.toUpperCase()}  •  ARROW KEYS / A-D TO GLIDE  •  SPACE TO TOGGLE PERISCOPE`,
      width * 0.5,
      height - 20
    );
    ctx.restore();
  }

  #getPlatformLayout(width, height) {
    return [
      { x: width * 0.03, y: height * 0.74, w: width * 0.16, h: 18 },
      { x: width * 0.32, y: height * 0.79, w: width * 0.22, h: 16 },
      { x: width * 0.68, y: height * 0.72, w: width * 0.26, h: 18 }
    ];
  }

  #createStars(count) {
    return Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.8 + Math.random() * 1.5,
      twinkle: 1.2 + Math.random() * 2.2,
      phase: Math.random() * Math.PI * 2
    }));
  }

  #createSnowflakes(count) {
    return Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.1 + Math.random() * 2.2,
      fallSpeed: 0.08 + Math.random() * 0.14,
      drift: (Math.random() - 0.5) * 0.04,
      alpha: 0.35 + Math.random() * 0.55
    }));
  }

  #createWindStreaks(count) {
    return Array.from({ length: count }, () => ({
      x: Math.random(),
      y: 0.16 + Math.random() * 0.62,
      len: 44 + Math.random() * 76
    }));
  }

  #createMountainProfile(count, baseRatio) {
    return Array.from({ length: count }, (_, idx) => ({
      yRatio: baseRatio + ((idx % 2 === 0 ? -1 : 1) * (0.04 + ((idx * 19) % 10) * 0.012)) + 0.22,
      snowCap: idx % 2 === 0
    }));
  }
}
