import { getLevelById, WORLD_HEIGHT } from './levels.js';
import { Gondola, Player } from './player.js';
import { Renderer } from './renderer.js';

/**
 * Core 2D HTML5 Canvas engine for Gondola Periscope.
 * Coordinates simulation physics, camera transitions, collisions, and
 * layered modern 2D rendering via Renderer.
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
    this.renderer = new Renderer();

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

    this.snowflakes = this.#createSnowflakes(110);
    this.windStreaks = this.#createWindStreaks(14);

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
        this.#checkSentryCollisions();
      }

      if (this.player.lives !== prevLives) {
        this.#emitHud();
      }

      this.#updateCamera(dt);
    } else if (this.state === 'menu' || this.state === 'loading') {
      // Smoothly pan camera across the cableway showcase in menu backdrop
      const viewWorldWidth = this.#getViewWorldWidth();
      const maxCam = Math.max(0, this.level.worldWidth - viewWorldWidth);
      const targetCam = Math.max(0, Math.min(maxCam, this.gondola.x - viewWorldWidth * 0.52));
      this.cameraX += (targetCam - this.cameraX) * Math.min(1, dt * 2.5);
    }

    // Update atmospheric snowfall & crosswind streaks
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
    const viewWorldWidth = this.#getViewWorldWidth();

    ctx.clearRect(0, 0, width, height);

    // 1. Sky, theme atmosphere (sunrise/storm/aurora), parallax mountains, valley fog
    this.renderer.renderBackdrop(ctx, {
      width,
      height,
      cameraX: this.cameraX,
      elapsed: this.elapsed,
      crosswindForce: this.crosswindForce,
      level
    });

    // 2. World-space cliffs, stations, towers, decorations, prisms, sentries, gondola, player
    ctx.save();
    ctx.scale(viewScale, viewScale);
    ctx.translate(-this.cameraX, 0);

    const getCableY = (x) => this.#computeCableY(x, level);

    this.renderer.renderWorldStructures(ctx, {
      cameraX: this.cameraX,
      viewWorldWidth,
      elapsed: this.elapsed,
      crosswindForce: this.crosswindForce,
      level,
      getCableY,
      getSentryPosition: (sentry) => this.#getSentryPosition(sentry)
    });

    this.gondola.draw(ctx, level);

    if (this.state === 'playing' || this.state === 'gameover' || this.state === 'levelcomplete') {
      this.player.draw(ctx, level, this.windAccel);
    }

    ctx.restore();

    // 3. Foreground snow, crosswind ribbons, and depth mist
    this.renderer.renderWeatherAndDepth(ctx, {
      width,
      height,
      elapsed: this.elapsed,
      crosswindForce: this.crosswindForce,
      level,
      snowflakes: this.snowflakes,
      windStreaks: this.windStreaks
    });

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

  #drawPlayingPrompt(ctx, width, height, level) {
    ctx.save();
    ctx.fillStyle = 'rgba(202, 240, 255, 0.72)';
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `LEVEL ${level.code}: ${level.name.toUpperCase()}  •  A/D OR ARROWS TO MOVE  •  SPACE/W/UP TO JUMP  •  E TO TOGGLE PERISCOPE`,
      width * 0.5,
      height - 16
    );
    ctx.restore();
  }

  #createSnowflakes(count) {
    return Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.1 + Math.random() * 2.4,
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
}
