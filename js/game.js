import { getLevelById, WORLD_HEIGHT } from './levels.js';
import { Gondola, Player } from './player.js';

/**
 * Core 2D HTML5 Canvas engine for Gondola Periscope.
 * Manages responsive world-space camera scaling, alpine parallax scenes,
 * cableway suspension & pendulum sway, platform/sentry collisions,
 * wind forces, and gameplay state transitions.
 */
export class Game {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{ onStateChange?: (state: string) => void, onHudChange?: (hud: object) => void }} callbacks
   */
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.callbacks = callbacks;

    this.width = 1280;
    this.height = 720;
    this.dpr = 1;

    this.state = 'loading'; // 'loading' | 'menu' | 'playing' | 'gameover' | 'levelcomplete'
    this.currentLevelId = 1;
    this.level = getLevelById(this.currentLevelId);

    this.player = new Player();
    this.gondola = new Gondola();

    this.cameraX = 0;
    this.elapsed = 0;
    this.crosswindForce = 0;
    this.windAccel = 0;
    this.lastFrameTime = 0;
    this.rafId = null;

    this.input = {
      left: false,
      right: false,
      jump: false,
      up: false,
      down: false
    };

    this.stars = this.#createStars(56);
    this.snowflakes = this.#createSnowflakes(104);
    this.windStreaks = this.#createWindStreaks(12);
    this.farPeaks = this.#createMountainProfile(24, 0.36);
    this.nearPeaks = this.#createMountainProfile(22, 0.25);

    this.#resetEntities();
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
   * Switch active level configuration (1..3) and reset entities.
   * @param {number} levelId
   */
  setLevel(levelId) {
    this.currentLevelId = levelId;
    this.level = getLevelById(levelId);
    this.#resetEntities();
    this.#emitHud();
  }

  /**
   * Transition engine state ('loading' | 'menu' | 'playing' | 'gameover' | 'levelcomplete').
   * @param {'loading' | 'menu' | 'playing' | 'gameover' | 'levelcomplete'} nextState
   */
  setState(nextState) {
    this.state = nextState;
    if (nextState === 'playing') {
      this.#resetEntities();
    }
    this.callbacks.onStateChange?.(nextState);
    this.#emitHud();
  }

  /**
   * Handle keyboard / virtual touch input state changes.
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
      case 'Space':
      case 'ArrowUp':
      case 'KeyW':
        if (isDown && !this.input.jump && this.state === 'playing') {
          this.player.queueJump();
        } else if (!isDown && this.input.jump && this.state === 'playing') {
          this.player.releaseJump();
        }
        this.input.jump = isDown;
        break;
      case 'KeyE':
      case 'KeyP':
      case 'ShiftLeft':
      case 'ShiftRight':
        if (isDown && this.state === 'playing') {
          this.player.togglePeriscope();
          this.#emitHud();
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
    const windBase = this.level.crosswindStrength;

    // Gusting mountain crosswind oscillates smoothly over time
    this.crosswindForce =
      Math.sin(this.elapsed * 0.85) * windBase +
      Math.cos(this.elapsed * 2.05) * (windBase * 0.35);

    const normalizedWind = this.crosswindForce / Math.max(0.5, windBase);
    this.windAccel = normalizedWind * this.level.windForceMax;

    const getCableY = (x) => this.#computeCableY(x, this.level);

    // Update suspended gondola along its cableway
    this.gondola.update(
      dt,
      this.level.cableway,
      getCableY,
      this.crosswindForce,
      this.player.ridingGondola
    );

    if (this.state === 'playing') {
      const prevLives = this.player.lives;
      const gondolaDeck = this.gondola.getDeckSurface();

      const { reachedGoal } = this.player.update(
        dt,
        this.input,
        this.level.platforms,
        gondolaDeck,
        this.level.worldWidth,
        this.windAccel
      );

      if (reachedGoal) {
        this.setState('levelcomplete');
        return;
      }

      // Check chasm fall and respawn at last checkpoint
      if (this.player.y > WORLD_HEIGHT + 85) {
        const alive = this.player.applyHit({ respawnToCheckpoint: true });
        if (!alive) {
          this.setState('gameover');
          return;
        }
      } else {
        // Check patrolling sentry collisions
        this.#checkSentryCollisions();
      }

      if (this.player.lives !== prevLives) {
        this.#emitHud();
      }

      this.#updateCamera(dt);
    } else if (this.state === 'menu' || this.state === 'loading') {
      // Gently pan camera over the cableway showcase in menu backdrop
      const viewWorldWidth = this.#getViewWorldWidth();
      const maxCam = Math.max(0, this.level.worldWidth - viewWorldWidth);
      const targetCam = Math.max(0, Math.min(maxCam, this.gondola.x - viewWorldWidth * 0.55));
      this.cameraX += (targetCam - this.cameraX) * Math.min(1, dt * 2.5);
    }

    // Update atmospheric snow & wind streaks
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
    const viewScale = this.#getViewScale();

    ctx.clearRect(0, 0, width, height);

    // Screen-space atmospheric sky & distant celestial backdrop
    this.#drawSky(ctx, width, height, level);
    this.#drawMoonAndStars(ctx, width, height, level);
    this.#drawMountainLayer(ctx, width, height, this.farPeaks, 0.16, level.mountainFar, level.snowTint, 0.7);
    this.#drawMountainLayer(ctx, width, height, this.nearPeaks, 0.34, level.mountainNear, level.snowTint, 0.9);

    // World-space platforms, cableway, sentries, prisms, gondola, and explorer
    ctx.save();
    ctx.scale(viewScale, viewScale);
    ctx.translate(-this.cameraX, 0);

    const getCableY = (x) => this.#computeCableY(x, level);

    this.#drawMountainPlatforms(ctx, level);
    this.#drawRotatingPrisms(ctx, level);
    this.#drawPatrollingSentries(ctx, level);
    this.#drawCablewayAndPylons(ctx, getCableY, level);

    this.gondola.draw(ctx, level);

    if (this.state === 'playing' || this.state === 'gameover' || this.state === 'levelcomplete') {
      this.player.draw(ctx, level, this.windAccel);
    }

    ctx.restore();

    // Screen-space crosswind streaks, snow, and optical vignette
    this.#drawCrosswindAndSnow(ctx, width, height);

    if (this.state === 'playing') {
      this.#drawPlayingPrompt(ctx, width, height, level);
    }
  }

  #resetEntities() {
    const getCableY = (x) => this.#computeCableY(x, this.level);
    this.player.reset(this.level.spawn);
    this.gondola.reset(this.level.cableway, getCableY);
    this.cameraX = 0;
  }

  #getViewScale() {
    return this.height / WORLD_HEIGHT;
  }

  #getViewWorldWidth() {
    return this.width / Math.max(0.1, this.#getViewScale());
  }

  #updateCamera(dt) {
    const viewWorldWidth = this.#getViewWorldWidth();
    const maxCam = Math.max(0, this.level.worldWidth - viewWorldWidth);
    const targetCam = Math.max(0, Math.min(maxCam, this.player.x - viewWorldWidth * 0.42));
    this.cameraX += (targetCam - this.cameraX) * Math.min(1, dt * 6.5);
  }

  #computeCableY(x, level) {
    const { xStart, xEnd, yAnchor } = level.cableway;
    const span = Math.max(1, xEnd - xStart);
    const t = Math.max(0, Math.min(1, (x - xStart) / span));
    const catenarySag = Math.sin(t * Math.PI) * 34;
    const dynamicSway =
      Math.sin(t * Math.PI) *
      Math.sin(this.elapsed * level.cableSwaySpeed + t * 2.1) *
      (level.cableSwayAmp + Math.abs(this.crosswindForce) * 2.4);
    return yAnchor + catenarySag + dynamicSway;
  }

  #getSentryPosition(sentry) {
    const platform = this.level.platforms.find((p) => p.id === sentry.platformId);
    if (!platform) return null;

    const pad = 26;
    const travelSpan = Math.max(20, platform.w - pad * 2);
    const t = 0.5 + 0.5 * Math.sin(this.elapsed * sentry.speed + sentry.phase);
    const dir = Math.cos(this.elapsed * sentry.speed + sentry.phase) >= 0 ? 1 : -1;
    const x = platform.x + pad + t * travelSpan;
    const y = platform.y - 14;
    return { x, y, dir, halfW: 12, halfH: 12 };
  }

  #checkSentryCollisions() {
    if (this.player.invulnTimer > 0) return;

    const pBox = this.player.getBounds();
    for (const sentry of this.level.sentries) {
      const sPos = this.#getSentryPosition(sentry);
      if (!sPos) continue;

      const hit =
        pBox.right > sPos.x - sPos.halfW &&
        pBox.left < sPos.x + sPos.halfW &&
        pBox.bottom > sPos.y - sPos.halfH &&
        pBox.top < sPos.y + sPos.halfH;

      if (hit) {
        const knockbackDir = this.player.x < sPos.x ? -1 : 1;
        const alive = this.player.applyHit({ knockbackDir });
        if (!alive) {
          this.setState('gameover');
        }
        break;
      }
    }
  }

  #emitHud() {
    this.callbacks.onHudChange?.({
      levelId: this.level.id,
      levelName: this.level.name,
      lives: this.player.lives,
      maxLives: this.player.maxLives,
      periscopeActive: this.player.periscopeActive,
      windStrength: this.windAccel
    });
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
    const step = width / 10;
    const drift = (this.cameraX * parallaxFactor) % step;

    ctx.save();
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(-step, height);

    for (let i = 0; i < peaks.length; i++) {
      const px = i * step - drift;
      const py = height * peaks[i].yRatio;
      ctx.lineTo(px, py);
    }

    ctx.lineTo(width + step * 3, height);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = snowTint;
    ctx.globalAlpha = snowOpacity;
    for (let i = 1; i < peaks.length - 1; i++) {
      const peak = peaks[i];
      if (!peak.snowCap) continue;
      const px = i * step - drift;
      const py = height * peak.yRatio;
      const capW = step * 0.42;
      const capH = height * 0.062;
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

  #drawMountainPlatforms(ctx, level) {
    ctx.save();
    for (const p of level.platforms) {
      // Cliff pillar extending down into the canyon
      ctx.fillStyle = '#091625';
      ctx.beginPath();
      ctx.moveTo(p.x + 16, p.y + p.h);
      ctx.lineTo(p.x + p.w - 16, p.y + p.h);
      ctx.lineTo(p.x + p.w - 4, WORLD_HEIGHT + 40);
      ctx.lineTo(p.x + 4, WORLD_HEIGHT + 40);
      ctx.closePath();
      ctx.fill();

      // Platform steel & timber deck
      ctx.fillStyle = level.platformColor;
      ctx.strokeStyle = p.kind === 'goal' ? level.accentColor : 'rgba(138, 214, 245, 0.38)';
      ctx.lineWidth = p.kind === 'goal' ? 2.4 : 1.5;
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, p.h, 6);
      ctx.fill();
      ctx.stroke();

      // Snow layer crowning the platform
      ctx.fillStyle = level.snowTint;
      ctx.beginPath();
      ctx.roundRect(p.x - 2, p.y - 4, p.w + 4, 7, 4);
      ctx.fill();

      // Checkpoint or Goal Station beacon mast
      if (p.checkpoint || p.kind === 'goal') {
        const flagX = p.x + p.w * 0.5;
        ctx.strokeStyle = '#c8e4f5';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(flagX, p.y - 4);
        ctx.lineTo(flagX, p.y - 46);
        ctx.stroke();

        ctx.fillStyle = p.kind === 'goal' ? level.accentColor : level.glowColor;
        ctx.beginPath();
        ctx.moveTo(flagX, p.y - 46);
        ctx.lineTo(flagX + 26, p.y - 36);
        ctx.lineTo(flagX, p.y - 26);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  #drawRotatingPrisms(ctx, level) {
    ctx.save();
    for (const anchor of level.prisms) {
      const angle = this.elapsed * level.prismSpeed + anchor.phase;

      ctx.strokeStyle = '#9fc4dc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(anchor.x, anchor.y + 32);
      ctx.lineTo(anchor.x, anchor.y + 10);
      ctx.stroke();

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

  #drawPatrollingSentries(ctx, level) {
    ctx.save();
    for (const sentry of level.sentries) {
      const pos = this.#getSentryPosition(sentry);
      if (!pos) continue;

      const scanGrad = ctx.createLinearGradient(pos.x, pos.y, pos.x + pos.dir * 72, pos.y);
      scanGrad.addColorStop(0, 'rgba(255, 126, 103, 0.34)');
      scanGrad.addColorStop(1, 'rgba(255, 126, 103, 0)');
      ctx.fillStyle = scanGrad;
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y - 4);
      ctx.lineTo(pos.x + pos.dir * 72, pos.y - 16);
      ctx.lineTo(pos.x + pos.dir * 72, pos.y + 12);
      ctx.lineTo(pos.x, pos.y + 4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#192f45';
      ctx.strokeStyle = '#99bdd4';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(pos.x - 11, pos.y - 10, 22, 18, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = level.sentryColor;
      ctx.beginPath();
      ctx.arc(pos.x + pos.dir * 5, pos.y - 2, 3.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#09131e';
      ctx.beginPath();
      ctx.roundRect(pos.x - 12, pos.y + 7, 24, 5, 2.5);
      ctx.fill();
    }
    ctx.restore();
  }

  #drawCablewayAndPylons(ctx, getCableY, level) {
    const { xStart, xEnd } = level.cableway;
    ctx.save();

    for (const pylonX of [xStart, xEnd]) {
      const topY = getCableY(pylonX) - 10;
      const baseY = WORLD_HEIGHT;

      ctx.strokeStyle = '#7599b5';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(pylonX - 18, baseY);
      ctx.lineTo(pylonX - 4, topY);
      ctx.lineTo(pylonX + 4, topY);
      ctx.lineTo(pylonX + 18, baseY);
      ctx.stroke();

      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pylonX - 12, (topY + baseY) * 0.56);
      ctx.lineTo(pylonX + 12, (topY + baseY) * 0.56);
      ctx.moveTo(pylonX - 16, topY + 8);
      ctx.lineTo(pylonX + 16, topY + 8);
      ctx.stroke();

      ctx.fillStyle = level.accentColor;
      ctx.beginPath();
      ctx.arc(pylonX, topY - 4, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Upper haul cable
    ctx.strokeStyle = 'rgba(170, 218, 242, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let x = xStart; x <= xEnd; x += 16) {
      const y = getCableY(x) - 12;
      if (x === xStart) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Main load-bearing aerial gondola cableway
    ctx.strokeStyle = '#cde8f8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = xStart; x <= xEnd; x += 12) {
      const y = getCableY(x);
      if (x === xStart) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.restore();
  }

  #drawCrosswindAndSnow(ctx, width, height) {
    ctx.save();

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

    const activeCount = Math.min(this.snowflakes.length, this.level.snowDensity);
    for (let i = 0; i < activeCount; i++) {
      const s = this.snowflakes[i];
      ctx.fillStyle = `rgba(240, 250, 255, ${s.alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    const mist = ctx.createLinearGradient(0, height * 0.84, 0, height);
    mist.addColorStop(0, 'rgba(6, 16, 28, 0)');
    mist.addColorStop(1, 'rgba(6, 16, 28, 0.45)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, height * 0.84, width, height * 0.16);
    ctx.restore();
  }

  #drawPlayingPrompt(ctx, width, height, level) {
    ctx.save();
    ctx.fillStyle = 'rgba(202, 240, 255, 0.68)';
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `LEVEL ${level.code}: ${level.name.toUpperCase()}  •  A/D OR ARROWS TO MOVE  •  SPACE/W/UP TO JUMP  •  E TO TOGGLE PERISCOPE`,
      width * 0.5,
      height - 16
    );
    ctx.restore();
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
      y: 0.14 + Math.random() * 0.64,
      len: 44 + Math.random() * 76
    }));
  }

  #createMountainProfile(count, baseRatio) {
    return Array.from({ length: count }, (_, idx) => ({
      yRatio: baseRatio + (idx % 2 === 0 ? -1 : 1) * (0.04 + ((idx * 19) % 10) * 0.012) + 0.22,
      snowCap: idx % 2 === 0
    }));
  }
}
