import { SoundManager } from './audio.js';
import { getLevelById, PRISM_ANGLES, WORLD_HEIGHT } from './levels.js';
import { Gondola, Player } from './player.js';
import { Renderer } from './renderer.js';

/**
 * Core 2D HTML5 Canvas engine for Gondola Periscope.
 * Coordinates simulation physics, prism activation & rotation, safe corridor
 * detection, 3rd-activation conveyor reversal, moving platforms, obstacles,
 * pickups, scoring, exit gates, and layered 2D rendering.
 */
export class Game {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{ onStateChange?: (state: string, meta?: object) => void, onHudChange?: (hud: object) => void }} callbacks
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
    this.sound = new SoundManager();

    this.cameraX = 0;
    this.elapsed = 0;
    this.levelTime = 0;
    this.crosswindForce = 0;
    this.windAccel = 0;
    this.lastFrameTime = 0;
    this.rafId = null;

    // Phase 4 & 5 gameplay state
    this.prismStates = [];
    this.conveyorStates = [];
    this.movingPlatformStates = [];
    this.pickupStates = [];
    this.sentryStates = [];
    this.exitGateUnlocked = false;
    this.score = 0;
    this.bonusScore = 0;
    this.maxProgressX = 0;
    this.feedbackText = '';
    this.feedbackTimer = 0;
    this.shakeTimer = 0;
    this.hitFlashTimer = 0;
    this.transitionTimer = 0;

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
   * Transition engine state ('loading' | 'menu' | 'playing' | 'paused' | 'gameover' | 'levelcomplete').
   * Preserves entity positions and music state when resuming from 'paused'.
   * @param {'loading' | 'menu' | 'playing' | 'paused' | 'gameover' | 'levelcomplete'} nextState
   */
  setState(nextState) {
    const prevState = this.state;
    this.state = nextState;

    if (nextState === 'playing') {
      if (prevState !== 'paused') {
        this.#resetEntities();
        this.transitionTimer = 0.45;
      }
      this.sound.startMusic(this.currentLevelId);
      this.sound.setMusicPaused(false);
    } else {
      this.resetInput();
      if (nextState === 'paused') {
        this.sound.setMusicPaused(true);
      } else if (nextState === 'menu' || nextState === 'loading') {
        this.sound.stopMusic();
      } else {
        this.sound.setMusicPaused(true);
      }
    }

    this.callbacks.onStateChange?.(nextState, {
      levelId: this.currentLevelId,
      score: this.score,
      levelTime: this.levelTime
    });
    this.#emitHud();
  }

  /**
   * Clear all active movement and jump input flags to prevent stuck keys.
   */
  resetInput() {
    this.input.left = false;
    this.input.right = false;
    this.input.jump = false;
    this.input.up = false;
    this.input.down = false;
  }

  /**
   * Pause active gameplay without resetting progress or restarting music.
   */
  pause() {
    if (this.state === 'playing') {
      this.setState('paused');
    }
  }

  /**
   * Resume gameplay from the paused state seamlessly.
   */
  resume() {
    if (this.state === 'paused') {
      this.setState('playing');
    }
  }

  /**
   * Toggle between playing and paused states.
   */
  togglePause() {
    if (this.state === 'playing') {
      this.pause();
    } else if (this.state === 'paused') {
      this.resume();
    }
  }

  /**
   * Handle keyboard / virtual touch input state changes.
   * @param {string} code KeyboardEvent.code
   * @param {boolean} isDown
   */
  handleKey(code, isDown) {
    if (isDown) {
      this.sound.unlock();
    }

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
      case 'KeyF':
      case 'ShiftLeft':
      case 'ShiftRight':
        if (isDown && this.state === 'playing') {
          const activated = this.activateNearestPrism();
          if (!activated) {
            this.player.togglePeriscope();
          }
          this.#emitHud();
        }
        break;
      default:
        break;
    }
  }

  /**
   * Activate the nearest Prism Stalk within interaction distance, rotating its
   * beam/corridor and reversing linked conveyors on every 3rd activation.
   * @returns {boolean} True if a prism stalk was activated
   */
  activateNearestPrism() {
    let closest = null;
    let bestDist = Infinity;

    for (const prism of this.prismStates) {
      const dx = Math.abs(this.player.x - prism.x);
      const dy = Math.abs((this.player.y - 24) - prism.y);
      if (dx <= 105 && dy <= 95 && dx < bestDist) {
        closest = prism;
        bestDist = dx;
      }
    }

    if (!closest) return false;

    const wasAligned = closest.aligned;
    closest.activationCount += 1;
    closest.angleIndex = (closest.angleIndex + 1) % PRISM_ANGLES.length;
    closest.aligned = closest.angleIndex === closest.alignedIndex;
    closest.pulseTimer = 0.7;

    // Also briefly extend personal periscope optics visually
    this.player.periscopeActive = true;

    if (closest.aligned && !closest.scoredAlignment) {
      closest.scoredAlignment = true;
      this.bonusScore += 150;
    }

    this.sound.playPrismRotate(closest.aligned);

    // Every 3rd activation reverses adjacent/linked conveyor directions
    let reversedConveyor = false;
    if (closest.activationCount % 3 === 0) {
      for (const conv of this.conveyorStates) {
        const isLinked = closest.linkedConveyors?.includes(conv.id);
        const isAdjacent = Math.abs((conv.x + conv.w * 0.5) - closest.x) < 380;
        if (isLinked || (closest.linkedConveyors?.length === 0 && isAdjacent)) {
          conv.dir *= -1;
          conv.reverseFlashTimer = 1.8;
          reversedConveyor = true;
        }
      }
    }

    const wasUnlocked = this.exitGateUnlocked;
    this.exitGateUnlocked = this.#checkGateUnlocked();

    if (reversedConveyor && closest.aligned) {
      this.sound.playConveyorReverse();
      this.#setFeedback('3/3 Activations: Conveyor Reversed & Safe Corridor Aligned!');
    } else if (reversedConveyor) {
      this.sound.playConveyorReverse();
      this.#setFeedback('3/3 Activations: Conveyor Reversed — Rotate Again to Align!');
    } else if (!wasUnlocked && this.exitGateUnlocked) {
      this.sound.playGateUnlock();
      this.#setFeedback('Puzzle Solved! All Prisms Aligned — Exit Gate Unlocked!');
    } else if (closest.aligned) {
      this.#setFeedback('Prism Aligned — Safe Corridor Active!');
    } else if (wasAligned && !closest.aligned) {
      this.#setFeedback('Misaligned — Safe Corridor Hidden! Press E to Re-align.');
    } else {
      this.#setFeedback(`Prism Misaligned (${closest.activationCount % 3 || 3}/3) — Align to Target Notch`);
    }

    this.#updateScore();
    return true;
  }

  /**
   * Check whether the player is currently inside any active Safe Corridor.
   * @returns {boolean}
   */
  isPlayerInSafeCorridor() {
    const pBox = this.player.getBounds();
    const cx = (pBox.left + pBox.right) * 0.5;
    const cy = (pBox.top + pBox.bottom) * 0.5;

    for (const prism of this.prismStates) {
      if (!prism.aligned || !prism.corridor) continue;
      const c = prism.corridor;
      if (cx >= c.x && cx <= c.x + c.w && cy >= c.y && cy <= c.y + c.h) {
        return true;
      }
    }
    return false;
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
    this.sound.stopMusic();
  }

  /**
   * Advance simulation state by dt seconds.
   * @param {number} dt
   */
  update(dt) {
    if (this.state === 'paused') {
      return;
    }

    this.elapsed += dt;
    if (this.feedbackTimer > 0) {
      this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
      if (this.feedbackTimer === 0) {
        this.feedbackText = '';
      }
    }
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }
    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    }
    if (this.transitionTimer > 0) {
      this.transitionTimer = Math.max(0, this.transitionTimer - dt);
    }

    for (const conv of this.conveyorStates) {
      if (conv.reverseFlashTimer > 0) {
        conv.reverseFlashTimer = Math.max(0, conv.reverseFlashTimer - dt);
      }
    }

    const windBase = this.level.crosswindStrength;
    this.crosswindForce =
      Math.sin(this.elapsed * 0.85) * windBase +
      Math.cos(this.elapsed * 2.05) * (windBase * 0.35);

    const normalizedWind = this.crosswindForce / Math.max(0.5, windBase);
    this.windAccel = normalizedWind * this.level.windForceMax;

    const getCableY = (x) => this.#computeCableY(x, this.level);

    // Update moving mountain lift platforms
    for (const mp of this.movingPlatformStates) {
      const prevX = mp.x;
      const prevY = mp.y;
      const t = 0.5 + 0.5 * Math.sin(this.elapsed * mp.speed + mp.phase);
      mp.x = mp.xStart + (mp.xEnd - mp.xStart) * t;
      mp.y = mp.yStart + (mp.yEnd - mp.yStart) * t;
      mp.dx = mp.x - prevX;
      mp.dy = mp.y - prevY;
      mp.left = mp.x;
      mp.right = mp.x + mp.w;
      mp.top = mp.y;
      mp.bottom = mp.y + mp.h;
    }

    // Update prism pulse timers
    for (const prism of this.prismStates) {
      if (prism.pulseTimer > 0) {
        prism.pulseTimer = Math.max(0, prism.pulseTimer - dt);
      }
    }

    // Update suspended gondola along its cableway
    this.gondola.update(
      dt,
      this.level.cableway,
      getCableY,
      this.crosswindForce,
      this.player.ridingGondola
    );

    if (this.state === 'playing') {
      this.levelTime += dt;
      const prevLives = this.player.lives;
      const prevCorridor = this.player.inSafeCorridor;
      const prevScore = this.score;
      const gondolaDeck = this.gondola.getDeckSurface();
      const barriers = (this.level.obstacles || []).filter((o) => o.kind === 'barrier');

      const { reachedGoal, newCheckpoint, jumped, landed, landedImpact } = this.player.update(
        dt,
        this.input,
        this.level.platforms,
        gondolaDeck,
        this.level.worldWidth,
        this.windAccel,
        {
          movingPlatforms: this.movingPlatformStates,
          conveyors: this.conveyorStates,
          barriers
        }
      );

      if (jumped) {
        this.sound.playJump();
      }
      if (landed && landedImpact > 0.25) {
        this.sound.playLand();
      }

      if (newCheckpoint) {
        this.bonusScore += 100;
        this.sound.playCheckpoint();
        this.#setFeedback('Checkpoint Reached!');
      }

      this.maxProgressX = Math.max(this.maxProgressX, this.player.x);
      this.player.inSafeCorridor = this.isPlayerInSafeCorridor();

      // Update stateful sentry patrol, warning, and attack behavior
      this.#updateSentries(dt);

      // Collect pickups
      this.#checkPickups();

      // Check exit gate completion (or goal platform if no exitGate configured)
      if (this.#checkExitGateEntered(reachedGoal)) {
        const timeBonus = Math.max(0, Math.round(500 - this.levelTime * 5));
        const lifeBonus = this.player.lives * 100;
        this.bonusScore += timeBonus + lifeBonus;
        this.#updateScore();
        this.sound.playVictory();
        this.setState('levelcomplete');
        return;
      }

      // Check abyss fall, spikes, and sentry collisions
      if (this.player.y > WORLD_HEIGHT + 85) {
        this.#triggerHitVisuals();
        this.sound.playHit();
        const alive = this.player.applyHit({ respawnToCheckpoint: true });
        this.#setFeedback(alive ? 'Respawned at Checkpoint!' : 'Out of Lives!');
        if (!alive) {
          this.setState('gameover');
          return;
        }
      } else {
        this.#checkHazardCollisions();
      }

      this.#updateScore();

      if (
        this.player.lives !== prevLives ||
        this.player.inSafeCorridor !== prevCorridor ||
        this.score !== prevScore
      ) {
        this.#emitHud();
      }

      this.#updateCamera(dt);
    } else if (this.state === 'menu' || this.state === 'loading') {
      const viewWorldWidth = this.#getViewWorldWidth();
      const maxCam = Math.max(0, this.level.worldWidth - viewWorldWidth);
      const targetCam = Math.max(0, Math.min(maxCam, this.gondola.x - viewWorldWidth * 0.52));
      this.cameraX += (targetCam - this.cameraX) * Math.min(1, dt * 2.5);
    }

    // Update snowfall & crosswind streaks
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
   * Return current contextual tutorial or event banner message.
   * @returns {string}
   */
  getActiveBannerText() {
    if (this.feedbackTimer > 0 && this.feedbackText) {
      return this.feedbackText;
    }
    const hint = (this.level.tutorialHints || []).find(
      (h) => this.player.x >= h.xMin && this.player.x < h.xMax
    );
    return hint ? hint.text : '';
  }

  /**
   * Draw the full layered 2D alpine tramway scene onto the HTML5 Canvas.
   */
  render() {
    const { ctx, width, height, level } = this;
    const viewScale = this.#getViewScale();
    const viewWorldWidth = this.#getViewWorldWidth();

    ctx.clearRect(0, 0, width, height);

    this.renderer.renderBackdrop(ctx, {
      width,
      height,
      cameraX: this.cameraX,
      elapsed: this.elapsed,
      crosswindForce: this.crosswindForce,
      level
    });

    // 2. World-space cliffs, stations, towers, decorations, prisms, sentries, gondola, player
    const shakeX = this.shakeTimer > 0 ? (Math.sin(this.elapsed * 55) * 6 * (this.shakeTimer / 0.35)) : 0;
    const shakeY = this.shakeTimer > 0 ? (Math.cos(this.elapsed * 48) * 4 * (this.shakeTimer / 0.35)) : 0;

    ctx.save();
    ctx.scale(viewScale, viewScale);
    ctx.translate(-this.cameraX + shakeX, shakeY);

    const getCableY = (x) => this.#computeCableY(x, level);

    this.renderer.renderWorldStructures(ctx, {
      cameraX: this.cameraX,
      viewWorldWidth,
      elapsed: this.elapsed,
      crosswindForce: this.crosswindForce,
      level,
      getCableY,
      getSentryPosition: (sentry) => sentry.x !== undefined ? sentry : this.#getSentryPosition(sentry),
      sentryStates: this.sentryStates,
      prismStates: this.prismStates,
      conveyorStates: this.conveyorStates,
      movingPlatformStates: this.movingPlatformStates,
      pickupStates: this.pickupStates,
      exitGateUnlocked: this.exitGateUnlocked,
      playerPos: { x: this.player.x, y: this.player.y }
    });

    this.gondola.draw(ctx, level);

    if (this.state === 'playing' || this.state === 'paused' || this.state === 'gameover' || this.state === 'levelcomplete') {
      this.player.draw(ctx, level, this.windAccel);
    }

    ctx.restore();

    this.renderer.renderWeatherAndDepth(ctx, {
      width,
      height,
      elapsed: this.elapsed,
      crosswindForce: this.crosswindForce,
      level,
      snowflakes: this.snowflakes,
      windStreaks: this.windStreaks
    });

    // Brief red impact vignette flash on damage
    if (this.hitFlashTimer > 0) {
      const alpha = (this.hitFlashTimer / 0.3) * 0.28;
      ctx.fillStyle = `rgba(255, 82, 82, ${alpha.toFixed(3)})`;
      ctx.fillRect(0, 0, width, height);
    }

    // Smooth fade-in curtain when entering or switching levels
    if (this.transitionTimer > 0) {
      const fadeAlpha = this.transitionTimer / 0.45;
      ctx.fillStyle = `rgba(4, 11, 20, ${fadeAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, width, height);
    }

    if (this.state === 'playing') {
      this.#drawPlayingPrompt(ctx, width, height, level);
    }
  }

  #resetEntities() {
    const getCableY = (x) => this.#computeCableY(x, this.level);
    this.player.reset(this.level.spawn);
    this.gondola.reset(this.level.cableway, getCableY);
    this.cameraX = 0;
    this.levelTime = 0;
    this.score = 0;
    this.bonusScore = 0;
    this.maxProgressX = this.level.spawn.x;
    this.feedbackText = '';
    this.feedbackTimer = 0;

    this.prismStates = (this.level.prisms || []).map((p) => {
      const idx = p.initialAngleIndex ?? 0;
      return {
        ...p,
        angleIndex: idx,
        activationCount: 0,
        aligned: idx === (p.alignedIndex ?? 0),
        scoredAlignment: false,
        pulseTimer: 0
      };
    });

    this.conveyorStates = (this.level.conveyors || []).map((c) => ({ ...c, reverseFlashTimer: 0 }));

    this.movingPlatformStates = (this.level.movingPlatforms || []).map((m) => {
      const t = 0.5 + 0.5 * Math.sin(m.phase || 0);
      const x = m.xStart + (m.xEnd - m.xStart) * t;
      const y = m.yStart + (m.yEnd - m.yStart) * t;
      return {
        ...m,
        x,
        y,
        left: x,
        right: x + m.w,
        top: y,
        bottom: y + m.h,
        dx: 0,
        dy: 0
      };
    });

    this.pickupStates = (this.level.pickups || []).map((pk) => ({
      ...pk,
      collected: false
    }));

    this.sentryStates = (this.level.sentries || []).map((s, idx) => {
      const pos = this.#getSentryPosition(s, 0);
      return {
        ...s,
        id: `sentry-${idx}`,
        x: pos ? pos.x : 0,
        y: pos ? pos.y : 0,
        dir: pos ? pos.dir : 1,
        halfW: 12,
        halfH: 12,
        patrolTime: 0,
        mode: 'patrol', // 'patrol' | 'warning' | 'attack'
        stateTimer: 0,
        cooldownTimer: 0,
        pulseRadius: 0
      };
    });

    this.shakeTimer = 0;
    this.hitFlashTimer = 0;
    this.transitionTimer = 0;
    this.exitGateUnlocked = this.#checkGateUnlocked();
  }

  #checkGateUnlocked() {
    const required = this.prismStates.filter((p) => p.requiredForGate);
    if (required.length === 0) return true;
    return required.every((p) => p.aligned);
  }

  #checkExitGateEntered(reachedGoalPlatform) {
    const gate = this.level.exitGate;
    if (!gate) return reachedGoalPlatform;
    if (!this.exitGateUnlocked) return false;

    const pBox = this.player.getBounds();
    return (
      pBox.right > gate.x &&
      pBox.left < gate.x + gate.w &&
      pBox.bottom > gate.y &&
      pBox.top < gate.y + gate.h
    );
  }

  #checkPickups() {
    const pBox = this.player.getBounds();
    for (const pk of this.pickupStates) {
      if (pk.collected) continue;
      if (
        pBox.right > pk.x - 16 &&
        pBox.left < pk.x + 16 &&
        pBox.bottom > pk.y - 16 &&
        pBox.top < pk.y + 16
      ) {
        pk.collected = true;
        this.bonusScore += 100;
        this.sound.playPickup();
        this.#setFeedback('+100 Ice Shard Collected');
      }
    }
  }

  #checkHazardCollisions() {
    if (this.player.invulnTimer > 0) return;

    const pBox = this.player.getBounds();

    // Check spike obstacles
    for (const obs of this.level.obstacles || []) {
      if (obs.kind !== 'spikes') continue;
      const hit =
        pBox.right > obs.x + 4 &&
        pBox.left < obs.x + obs.w - 4 &&
        pBox.bottom > obs.y + 4 &&
        pBox.top < obs.y + obs.h;
      if (hit) {
        this.#triggerHitVisuals();
        this.sound.playHit();
        const knockbackDir = this.player.x < obs.x + obs.w * 0.5 ? -1 : 1;
        const alive = this.player.applyHit({ knockbackDir });
        if (!alive) {
          this.setState('gameover');
        }
        return;
      }
    }

    // Safe corridor shields player from sentry detection & damage
    if (this.player.inSafeCorridor) return;

    for (const sPos of this.sentryStates) {
      const hit =
        pBox.right > sPos.x - sPos.halfW &&
        pBox.left < sPos.x + sPos.halfW &&
        pBox.bottom > sPos.y - sPos.halfH &&
        pBox.top < sPos.y + sPos.halfH;

      if (hit) {
        this.#triggerHitVisuals();
        this.sound.playHit();
        const knockbackDir = this.player.x < sPos.x ? -1 : 1;
        const alive = this.player.applyHit({ knockbackDir });
        if (!alive) {
          this.setState('gameover');
        }
        break;
      }
    }
  }

  #triggerHitVisuals() {
    this.shakeTimer = 0.35;
    this.hitFlashTimer = 0.3;
  }

  #updateSentries(dt) {
    const cfg = this.level.sentryConfig || {
      detectRange: 120,
      warningDuration: 0.55,
      attackDuration: 0.35,
      attackRadius: 48
    };

    for (const s of this.sentryStates) {
      if (s.cooldownTimer > 0) {
        s.cooldownTimer = Math.max(0, s.cooldownTimer - dt);
      }

      const dx = this.player.x - s.x;
      const dy = Math.abs((this.player.y - 24) - s.y);
      const dist = Math.abs(dx);
      const inFront = Math.sign(dx) === s.dir || dist < 34;
      const playerExposed = !this.player.inSafeCorridor && this.player.invulnTimer <= 0 && dy < 54;

      if (s.mode === 'patrol') {
        s.patrolTime += dt;
        const pos = this.#getSentryPosition(s, s.patrolTime);
        if (pos) {
          s.x = pos.x;
          s.y = pos.y;
          s.dir = pos.dir;
        }
        s.pulseRadius = 0;

        if (s.cooldownTimer <= 0 && playerExposed && inFront && dist <= cfg.detectRange) {
          s.mode = 'warning';
          s.dir = dx >= 0 ? 1 : -1;
          s.stateTimer = cfg.warningDuration;
          this.sound.playSentryWarning();
        }
      } else if (s.mode === 'warning') {
        s.stateTimer = Math.max(0, s.stateTimer - dt);
        if (!playerExposed || dist > cfg.detectRange * 1.35) {
          s.mode = 'patrol';
          s.stateTimer = 0;
        } else if (s.stateTimer <= 0) {
          s.mode = 'attack';
          s.stateTimer = cfg.attackDuration;
          s.pulseRadius = 10;

          if (dist <= cfg.attackRadius + 24 && dy < 54) {
            this.#triggerHitVisuals();
            this.sound.playHit();
            const alive = this.player.applyHit({ knockbackDir: dx >= 0 ? 1 : -1 });
            if (!alive) {
              this.setState('gameover');
              return;
            }
          }
        }
      } else if (s.mode === 'attack') {
        s.stateTimer = Math.max(0, s.stateTimer - dt);
        s.pulseRadius = (1 - s.stateTimer / Math.max(0.05, cfg.attackDuration)) * cfg.attackRadius;
        if (s.stateTimer <= 0) {
          s.mode = 'patrol';
          s.cooldownTimer = 0.85;
          s.pulseRadius = 0;
        }
      }
    }
  }

  #updateScore() {
    const progressPoints = Math.max(0, Math.floor((this.maxProgressX - this.level.spawn.x) / 10) * 5);
    this.score = progressPoints + this.bonusScore;
  }

  #setFeedback(msg) {
    this.feedbackText = msg;
    this.feedbackTimer = 2.6;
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

  #getSentryPosition(sentry, timeOverride = this.elapsed) {
    const platform = this.level.platforms.find((p) => p.id === sentry.platformId);
    if (!platform) return null;

    const pad = 26;
    const travelSpan = Math.max(20, platform.w - pad * 2);
    const t = 0.5 + 0.5 * Math.sin(timeOverride * sentry.speed + sentry.phase);
    const dir = Math.cos(timeOverride * sentry.speed + sentry.phase) >= 0 ? 1 : -1;
    const x = platform.x + pad + t * travelSpan;
    const y = platform.y - 14;
    return { x, y, dir, halfW: 12, halfH: 12 };
  }

  #emitHud() {
    const alignedPrisms = this.prismStates.filter((p) => p.aligned && p.requiredForGate).length;
    const totalPrisms = this.prismStates.filter((p) => p.requiredForGate).length;

    this.callbacks.onHudChange?.({
      levelId: this.level.id,
      levelName: this.level.name,
      lives: this.player.lives,
      maxLives: this.player.maxLives,
      score: this.score,
      periscopeActive: this.player.periscopeActive,
      inSafeCorridor: this.player.inSafeCorridor,
      alignedPrisms,
      totalPrisms,
      exitGateUnlocked: this.exitGateUnlocked,
      windStrength: this.windAccel,
      bannerText: this.getActiveBannerText()
    });
  }

  #drawPlayingPrompt(ctx, width, height, level) {
    ctx.save();
    ctx.fillStyle = 'rgba(202, 240, 255, 0.72)';
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `LEVEL ${level.code}: ${level.name.toUpperCase()}  •  A/D OR ARROWS TO MOVE  •  SPACE/W/UP TO JUMP  •  E TO ACTIVATE PRISM / PERISCOPE`,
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
