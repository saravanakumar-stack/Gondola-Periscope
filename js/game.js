import { getLevelById } from './levels.js';
import { Player } from './player.js';

/**
 * Core 2D HTML5 Canvas engine for Gondola Periscope.
 * Manages responsive DPI scaling, animated multi-layer canal rendering,
 * input state, and transitions between loading, menu, and active levels.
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
    this.lastFrameTime = 0;
    this.rafId = null;

    this.input = {
      left: false,
      right: false,
      up: false,
      down: false
    };

    this.stars = this.#createStars(56);
    this.particles = this.#createParticles(28);
    this.bubbles = this.#createBubbles(20);
    this.skylineBuildings = this.#createSkyline(18);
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
    const driftFactor = isPlaying ? 1 : 0.45;
    this.scrollOffset += this.level.currentSpeed * driftFactor * dt;

    this.player.update(
      dt,
      this.elapsed,
      this.input,
      isPlaying,
      this.level.waveAmplitude,
      this.level.waveSpeed
    );

    for (const p of this.particles) {
      p.x -= p.speed * dt;
      p.y += Math.sin(this.elapsed * p.wobble + p.phase) * 8 * dt;
      if (p.x < -0.05) p.x = 1.05;
    }

    for (const b of this.bubbles) {
      b.y -= b.riseSpeed * dt;
      b.x += Math.sin(this.elapsed * 2 + b.phase) * 0.012 * dt;
      if (b.y < 0.02) {
        b.y = 0.98;
        b.x = Math.random();
      }
    }
  }

  /**
   * Draw the full layered 2D scene onto the HTML5 Canvas.
   */
  render() {
    const { ctx, width, height, level } = this;
    const waterLineY = height * 0.62;

    ctx.clearRect(0, 0, width, height);

    this.#drawSky(ctx, width, waterLineY, level);
    this.#drawMoonAndStars(ctx, width, waterLineY, level);
    this.#drawParallaxSkyline(ctx, width, waterLineY, level);
    this.#drawLanternParticles(ctx, width, waterLineY, level);
    this.#drawWaterAndUnderwater(ctx, width, height, waterLineY, level);

    this.player.draw(ctx, width, waterLineY, level);

    this.#drawForegroundWaves(ctx, width, height, waterLineY, level);

    if (this.state === 'playing') {
      this.#drawPeriscopeOverlay(ctx, width, height, level);
    }
  }

  #drawSky(ctx, width, waterLineY, level) {
    const grad = ctx.createLinearGradient(0, 0, 0, waterLineY);
    grad.addColorStop(0, level.skyPalette[0]);
    grad.addColorStop(0.58, level.skyPalette[1]);
    grad.addColorStop(1, level.skyPalette[2]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, waterLineY + 20);
  }

  #drawMoonAndStars(ctx, width, waterLineY, level) {
    ctx.save();
    for (const star of this.stars) {
      const alpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(this.elapsed * star.twinkle + star.phase));
      ctx.fillStyle = `rgba(240, 250, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * waterLineY * 0.72, star.r, 0, Math.PI * 2);
      ctx.fill();
    }

    const moonX = width * 0.78;
    const moonY = waterLineY * 0.28;
    const moonR = Math.max(24, Math.min(46, width * 0.036));

    const halo = ctx.createRadialGradient(moonX, moonY, moonR * 0.4, moonX, moonY, moonR * 3.8);
    halo.addColorStop(0, 'rgba(255, 245, 214, 0.34)');
    halo.addColorStop(1, 'rgba(255, 245, 214, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = level.moonColor;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  #drawParallaxSkyline(ctx, width, waterLineY, level) {
    this.#drawSkylineLayer(ctx, width, waterLineY, 0.25, level.buildingFar, 0.58, false);
    this.#drawSkylineLayer(ctx, width, waterLineY, 0.55, level.buildingNear, 0.78, true);
  }

  #drawSkylineLayer(ctx, width, waterLineY, speedFactor, fillColor, heightScale, drawWindows) {
    const span = 160;
    const count = Math.ceil(width / span) + 3;
    const offset = (this.scrollOffset * speedFactor) % (span * this.skylineBuildings.length);

    ctx.save();
    ctx.fillStyle = fillColor;

    for (let i = -1; i < count; i++) {
      const bIndex =
        ((i + Math.floor(offset / span)) % this.skylineBuildings.length + this.skylineBuildings.length) %
        this.skylineBuildings.length;
      const b = this.skylineBuildings[bIndex];
      const x = i * span - (offset % span);
      const bWidth = span * 0.88;
      const bHeight = b.h * heightScale * Math.min(1.15, Math.max(0.7, width / 1100));
      const topY = waterLineY - bHeight;

      ctx.fillStyle = fillColor;
      ctx.fillRect(x, topY, bWidth, bHeight + 6);

      if (b.hasDome) {
        ctx.beginPath();
        ctx.arc(x + bWidth * 0.5, topY, bWidth * 0.26, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(x + bWidth * 0.48, topY - bWidth * 0.34, bWidth * 0.04, bWidth * 0.14);
      } else if (b.hasSpire) {
        ctx.beginPath();
        ctx.moveTo(x + bWidth * 0.25, topY);
        ctx.lineTo(x + bWidth * 0.42, topY - 34);
        ctx.lineTo(x + bWidth * 0.58, topY);
        ctx.closePath();
        ctx.fill();
      }

      if (drawWindows) {
        ctx.fillStyle = b.windowWarm ? 'rgba(255, 207, 110, 0.42)' : 'rgba(116, 224, 245, 0.22)';
        for (let row = 0; row < 3; row++) {
          for (let col = 0; col < 3; col++) {
            if ((row + col + bIndex) % 2 === 0) {
              ctx.fillRect(x + 18 + col * 36, topY + 18 + row * 24, 14, 14);
            }
          }
        }
      }
    }

    ctx.restore();
  }

  #drawLanternParticles(ctx, width, waterLineY, level) {
    ctx.save();
    for (const p of this.particles) {
      const px = p.x * width;
      const py = p.y * waterLineY;
      ctx.fillStyle = level.accentColor;
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  #drawWaterAndUnderwater(ctx, width, height, waterLineY, level) {
    const waterHeight = height - waterLineY;

    // Underwater gradient base
    const waterGrad = ctx.createLinearGradient(0, waterLineY, 0, height);
    waterGrad.addColorStop(0, level.waterPalette[0]);
    waterGrad.addColorStop(0.45, level.waterPalette[1]);
    waterGrad.addColorStop(1, level.waterPalette[2]);

    ctx.fillStyle = waterGrad;
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width + 24; x += 24) {
      const y =
        waterLineY +
        Math.sin(x * 0.012 + this.elapsed * level.waveSpeed) * (level.waveAmplitude * 0.65);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Subtle underwater caustic light rays
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const rayX = ((i * 0.28 + Math.sin(this.elapsed * 0.22 + i) * 0.06) % 1) * width;
      const rayGrad = ctx.createLinearGradient(rayX, waterLineY, rayX + 70, height);
      rayGrad.addColorStop(0, 'rgba(120, 240, 255, 0.09)');
      rayGrad.addColorStop(1, 'rgba(120, 240, 255, 0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(rayX - 24, waterLineY);
      ctx.lineTo(rayX + 32, waterLineY);
      ctx.lineTo(rayX + 115, height);
      ctx.lineTo(rayX - 5, height);
      ctx.closePath();
      ctx.fill();
    }

    // Swaying submerged reeds & rising bubbles
    const reedCount = Math.max(8, Math.floor(width / 110));
    ctx.strokeStyle = 'rgba(22, 92, 98, 0.45)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let i = 0; i < reedCount; i++) {
      const baseX = (i + 0.5) * (width / reedCount);
      const sway = Math.sin(this.elapsed * 1.4 + i) * 14;
      const reedHeight = 46 + (i % 3) * 20;
      ctx.beginPath();
      ctx.moveTo(baseX, height);
      ctx.quadraticCurveTo(baseX + sway * 0.5, height - reedHeight * 0.5, baseX + sway, height - reedHeight);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(182, 248, 255, 0.35)';
    for (const b of this.bubbles) {
      const bx = b.x * width;
      const by = waterLineY + 14 + b.y * Math.max(20, waterHeight - 20);
      ctx.beginPath();
      ctx.arc(bx, by, b.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  #drawForegroundWaves(ctx, width, height, waterLineY, level) {
    ctx.save();
    ctx.strokeStyle = 'rgba(160, 244, 255, 0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= width + 20; x += 20) {
      const y =
        waterLineY +
        6 +
        Math.cos(x * 0.017 - this.elapsed * (level.waveSpeed * 1.15)) * (level.waveAmplitude * 0.55);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Soft bottom vignette for UI contrast
    const bottomFade = ctx.createLinearGradient(0, height * 0.78, 0, height);
    bottomFade.addColorStop(0, 'rgba(3, 9, 17, 0)');
    bottomFade.addColorStop(1, 'rgba(3, 9, 17, 0.45)');
    ctx.fillStyle = bottomFade;
    ctx.fillRect(0, height * 0.78, width, height * 0.22);
    ctx.restore();
  }

  #drawPeriscopeOverlay(ctx, width, height, level) {
    ctx.save();
    const vignette = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.34,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(2, 8, 16, 0.52)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);

    // Subtle bottom status bar for Phase 1 foundation preview
    ctx.fillStyle = 'rgba(180, 236, 248, 0.65)';
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `LEVEL ${level.code}: ${level.name.toUpperCase()}  •  ARROW KEYS / A-D TO GLIDE  •  SPACE TO TOGGLE PERISCOPE`,
      width * 0.5,
      height - 20
    );
    ctx.restore();
  }

  #createStars(count) {
    return Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.8 + Math.random() * 1.6,
      twinkle: 1.2 + Math.random() * 2.4,
      phase: Math.random() * Math.PI * 2
    }));
  }

  #createParticles(count) {
    return Array.from({ length: count }, () => ({
      x: Math.random(),
      y: 0.18 + Math.random() * 0.75,
      r: 1.2 + Math.random() * 2.2,
      speed: 0.012 + Math.random() * 0.025,
      wobble: 1 + Math.random() * 1.5,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.25 + Math.random() * 0.55
    }));
  }

  #createBubbles(count) {
    return Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.5 + Math.random() * 3,
      riseSpeed: 0.05 + Math.random() * 0.08,
      phase: Math.random() * Math.PI * 2
    }));
  }

  #createSkyline(count) {
    return Array.from({ length: count }, (_, idx) => ({
      h: 72 + ((idx * 37) % 105),
      hasDome: idx % 4 === 0,
      hasSpire: idx % 5 === 2,
      windowWarm: idx % 3 !== 0
    }));
  }
}
