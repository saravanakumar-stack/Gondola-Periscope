/**
 * Playable alpine explorer character (Player) and cable-suspended aerial
 * tramway cabin (Gondola) with pendulum sway, wind physics, platform landing,
 * periscope optics, and respawn management.
 */

export class Gondola {
  constructor() {
    this.x = 1050;
    this.y = 270;
    this.prevX = 1050;
    this.prevY = 270;
    this.dx = 0;
    this.dy = 0;
    this.direction = 1;
    this.pauseTimer = 0;
    this.swingAngle = 0;
    this.swingVelocity = 0;
    this.wheelRotation = 0;
    this.hasPassenger = false;
    this.loadSag = 0;
    this.deckHalfWidth = 44;
    this.deckOffsetY = 92;
  }

  /**
   * Initialize gondola position at the start of a level's cableway.
   * @param {{ xStart: number, xEnd: number, yAnchor: number }} cableway
   * @param {(x: number) => number} getCableY
   */
  reset(cableway, getCableY) {
    this.x = cableway.xStart;
    this.y = getCableY(this.x);
    this.prevX = this.x;
    this.prevY = this.y;
    this.dx = 0;
    this.dy = 0;
    this.direction = 1;
    this.pauseTimer = cableway.pauseDuration * 0.5;
    this.swingAngle = 0;
    this.swingVelocity = 0;
    this.loadSag = 0;
    this.hasPassenger = false;
  }

  /**
   * Advance cableway travel, passenger weight sag, and pendulum sway physics.
   * @param {number} dt
   * @param {{ xStart: number, xEnd: number, travelSpeed: number, pauseDuration: number }} cableway
   * @param {(x: number) => number} getCableY
   * @param {number} crosswindForce
   * @param {boolean} hasPassenger
   */
  update(dt, cableway, getCableY, crosswindForce, hasPassenger) {
    this.prevX = this.x;
    this.prevY = this.y;
    this.hasPassenger = hasPassenger;

    let moveVx = 0;
    if (this.pauseTimer > 0) {
      this.pauseTimer = Math.max(0, this.pauseTimer - dt);
    } else {
      moveVx = this.direction * cableway.travelSpeed;
      this.x += moveVx * dt;

      if (this.x >= cableway.xEnd) {
        this.x = cableway.xEnd;
        this.direction = -1;
        this.pauseTimer = cableway.pauseDuration;
      } else if (this.x <= cableway.xStart) {
        this.x = cableway.xStart;
        this.direction = 1;
        this.pauseTimer = cableway.pauseDuration;
      }
    }

    // Extra cable sag when the player boards the gondola
    const targetSag = hasPassenger ? 8 : 0;
    this.loadSag += (targetSag - this.loadSag) * Math.min(1, dt * 8);

    this.y = getCableY(this.x) + this.loadSag;
    this.dx = this.x - this.prevX;
    this.dy = this.y - this.prevY;

    // Damped pendulum equation responding to travel acceleration and crosswind
    const springK = 18;
    const damping = 3.2;
    const windTorque = crosswindForce * 0.72;
    const travelTorque = -moveVx * 0.0045;
    const angularAccel = -springK * this.swingAngle - damping * this.swingVelocity + windTorque + travelTorque;

    this.swingVelocity += angularAccel * dt;
    this.swingAngle += this.swingVelocity * dt;
    this.swingAngle = Math.max(-0.34, Math.min(0.34, this.swingAngle));

    this.wheelRotation += (moveVx * 0.05 + 0.35) * dt;
  }

  /**
   * Compute the rideable deck surface rectangle in world coordinates.
   * @returns {{ id: string, left: number, right: number, top: number, bottom: number, dx: number, dy: number }}
   */
  getDeckSurface() {
    const swayOffsetX = Math.sin(this.swingAngle) * 58;
    const cx = this.x - swayOffsetX;
    const top = this.y + this.deckOffsetY;
    return {
      id: 'gondola-deck',
      left: cx - this.deckHalfWidth,
      right: cx + this.deckHalfWidth,
      top,
      bottom: top + 14,
      dx: this.dx,
      dy: this.dy
    };
  }

  /**
   * Render the suspended aerial gondola cabin and twin-pulley cable carriage.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{ accentColor: string, glowColor: string, snowTint: string }} theme
   */
  draw(ctx, theme) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Respawn recovery flash ring
    if (this.respawnFlashTimer > 0) {
      const rt = 1 - this.respawnFlashTimer / 0.75;
      ctx.strokeStyle = `rgba(110, 240, 255, ${(1 - rt).toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -24, 18 + rt * 32, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Safe corridor optical shield aura
    if (this.inSafeCorridor) {
      ctx.strokeStyle = 'rgba(110, 255, 208, 0.72)';
      ctx.fillStyle = 'rgba(110, 255, 208, 0.12)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, -24, 22, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Overhead cable trolley carriage & twin spinning pulley wheels
    ctx.fillStyle = '#c8deee';
    ctx.beginPath();
    ctx.roundRect(-22, -11, 44, 13, 5);
    ctx.fill();

    for (const wheelX of [-12, 12]) {
      ctx.save();
      ctx.translate(wheelX, -4.5);
      ctx.rotate(this.wheelRotation);
      ctx.fillStyle = '#24415c';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = theme.accentColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(4, 0);
      ctx.stroke();
      ctx.restore();
    }

    // Pivot suspended cabin with pendulum swing
    ctx.rotate(this.swingAngle);

    // Hanger frame
    ctx.strokeStyle = '#9ec3dc';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(0, 34);
    ctx.moveTo(-26, 34);
    ctx.lineTo(26, 34);
    ctx.moveTo(-26, 34);
    ctx.lineTo(-42, 46);
    ctx.moveTo(26, 34);
    ctx.lineTo(42, 46);
    ctx.stroke();

    // Open-frame panoramic tramway cabin with brushed steel ribs & warm interior lantern
    const cabinGrad = ctx.createLinearGradient(0, 36, 0, 102);
    cabinGrad.addColorStop(0, 'rgba(34, 72, 106, 0.92)');
    cabinGrad.addColorStop(1, 'rgba(11, 27, 45, 0.98)');
    ctx.fillStyle = cabinGrad;
    ctx.strokeStyle = theme.accentColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-50, 34, 100, 68, [14, 14, 18, 18]);
    ctx.fill();
    ctx.stroke();

    // Soft interior lantern glow
    const cabinGlow = ctx.createRadialGradient(0, 56, 4, 0, 56, 44);
    cabinGlow.addColorStop(0, 'rgba(255, 224, 148, 0.42)');
    cabinGlow.addColorStop(1, 'rgba(255, 224, 148, 0)');
    ctx.fillStyle = cabinGlow;
    ctx.beginPath();
    ctx.arc(0, 56, 44, 0, Math.PI * 2);
    ctx.fill();

    // Snow-dusted roof awning with trim
    ctx.fillStyle = theme.snowTint;
    ctx.beginPath();
    ctx.roundRect(-46, 29, 92, 8, 4);
    ctx.fill();

    // Panoramic glass windows with diagonal reflection sheen
    ctx.fillStyle = 'rgba(182, 238, 255, 0.28)';
    ctx.beginPath();
    ctx.roundRect(-40, 46, 34, 36, 6);
    ctx.roundRect(6, 46, 34, 36, 6);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-34, 52);
    ctx.lineTo(-22, 66);
    ctx.moveTo(12, 52);
    ctx.lineTo(24, 66);
    ctx.stroke();

    // Reinforced boarding deck floor & side handrails
    ctx.fillStyle = '#12273d';
    ctx.strokeStyle = theme.glowColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-50, 90, 100, 12, 5);
    ctx.fill();
    ctx.stroke();

    // Gondola underside beacon
    ctx.fillStyle = theme.accentColor;
    ctx.shadowColor = theme.accentColor;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, 96, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.restore();
  }
}

export class Player {
  constructor() {
    this.width = 28;
    this.height = 48;
    this.x = 140;
    this.y = 460;
    this.prevX = 140;
    this.prevY = 460;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;

    this.grounded = false;
    this.ridingGondola = false;
    this.ridingMovingId = null;
    this.activeConveyor = null;
    this.inSafeCorridor = false;
    this.lastCheckpointId = null;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;

    this.maxLives = 5;
    this.lives = 5;
    this.invulnTimer = 0;
    this.respawnFlashTimer = 0;
    this.respawnPoint = { x: 140, y: 460 };

    this.periscopeActive = false;
    this.periscopeExt = 0;
    this.idlePhase = 0;
    this.walkCycle = 0;
    this.scarfPhase = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.stepAccum = 0;
    this.snowPuffs = Array.from({ length: 12 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.35,
      r: 3
    }));
  }

  /**
   * Reset player state at a level's starting station.
   * @param {{ x: number, y: number }} spawn
   */
  reset(spawn) {
    this.x = spawn.x;
    this.y = spawn.y;
    this.prevX = spawn.x;
    this.prevY = spawn.y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.grounded = false;
    this.ridingGondola = false;
    this.ridingMovingId = null;
    this.activeConveyor = null;
    this.inSafeCorridor = false;
    this.lastCheckpointId = null;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.lives = this.maxLives;
    this.invulnTimer = 0;
    this.respawnFlashTimer = 0;
    this.respawnPoint = { x: spawn.x, y: spawn.y };
    this.periscopeActive = false;
    this.periscopeExt = 0;
    this.idlePhase = 0;
    this.walkCycle = 0;
    this.squashX = 1;
    this.squashY = 1;
    for (const puff of this.snowPuffs) {
      puff.active = false;
    }
  }

  /**
   * Buffer a jump input so slightly early presses still trigger on landing.
   */
  queueJump() {
    this.jumpBufferTimer = 0.18;
  }

  /**
   * Cut upward velocity when jump key is released early for variable jump height.
   */
  releaseJump() {
    if (this.vy < -220) {
      this.vy *= 0.6;
    }
  }

  /**
   * Toggle the explorer's extendable optical periscope.
   */
  togglePeriscope() {
    this.periscopeActive = !this.periscopeActive;
  }

  /**
   * Return world-space AABB bounds for collision checks.
   * @returns {{ left: number, right: number, top: number, bottom: number }}
   */
  getBounds() {
    const halfW = this.width * 0.5;
    return {
      left: this.x - halfW,
      right: this.x + halfW,
      top: this.y - this.height,
      bottom: this.y
    };
  }

  /**
   * Apply physics integration, wind force, jump logic, and platform/gondola/conveyor/obstacle collisions.
   * @param {number} dt
   * @param {{ left: boolean, right: boolean }} input
   * @param {Array<{ id: string, x: number, y: number, w: number, h: number, kind?: string, checkpoint?: boolean }>} platforms
   * @param {{ id: string, left: number, right: number, top: number, bottom: number, dx: number, dy: number } | null} gondolaDeck
   * @param {number} worldWidth
   * @param {number} windForce Horizontal acceleration in px/s^2
   * @param {{ movingPlatforms?: Array, conveyors?: Array, barriers?: Array }} worldExtras
   * @returns {{ landedPlatform: object | null, reachedGoal: boolean, newCheckpoint: boolean }}
   */
  update(dt, input, platforms, gondolaDeck, worldWidth, windForce, worldExtras = {}) {
    const { movingPlatforms = [], conveyors = [], barriers = [] } = worldExtras;
    this.prevX = this.x;
    this.prevY = this.y;

    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }
    if (this.respawnFlashTimer > 0) {
      this.respawnFlashTimer = Math.max(0, this.respawnFlashTimer - dt);
    }
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    // Carry player smoothly if standing on the moving gondola deck
    if (this.ridingGondola && gondolaDeck) {
      this.x += gondolaDeck.dx;
      this.y += gondolaDeck.dy;
      this.prevY = this.y;
    }

    // Carry player smoothly if standing on a moving mountain lift platform
    if (this.ridingMovingId) {
      const mp = movingPlatforms.find((m) => m.id === this.ridingMovingId);
      if (mp) {
        this.x += mp.dx;
        this.y += mp.dy;
        this.prevY = this.y;
      }
    }

    // Apply conveyor belt surface drift when grounded on an active conveyor
    if (this.grounded && this.activeConveyor) {
      this.x += this.activeConveyor.dir * this.activeConveyor.speed * dt;
    }

    // Horizontal acceleration with crisp turnaround response & crosswind influence
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (moveDir !== 0) {
      this.facing = moveDir;
      const isTurning = this.vx !== 0 && Math.sign(this.vx) !== moveDir;
      const accel = this.grounded
        ? (isTurning ? 3100 : 1950)
        : (isTurning ? 1650 : 1320);
      this.vx += moveDir * accel * dt;
    } else {
      const friction = this.grounded ? 13 : 1.8;
      this.vx *= Math.exp(-friction * dt);
      if (this.grounded && Math.abs(windForce) < 10 && Math.abs(this.vx) < 4) {
        this.vx = 0;
      }
    }

    // Crosswind pushes airborne climbers noticeably while crampons resist most ground drift
    const windInfluence = this.grounded ? 0.15 : 1.35;
    this.vx += windForce * windInfluence * dt;

    const maxSpeed = 315;
    this.vx = Math.max(-maxSpeed, Math.min(maxSpeed, this.vx));

    // Coyote time & buffered jump execution (forgiving platformer timing)
    if (this.grounded) {
      this.coyoteTimer = 0.16;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    let jumped = false;
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.vy = -660;
      this.grounded = false;
      this.ridingGondola = false;
      this.ridingMovingId = null;
      this.activeConveyor = null;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.squashX = 0.82;
      this.squashY = 1.22;
      this.#spawnSnowPuff(-this.facing * 20, -40);
      jumped = true;
    }

    // Gravity integration
    const gravity = 1420;
    this.vy = Math.min(820, this.vy + gravity * dt);

    // Advance X then resolve horizontal solid collisions (platforms & barriers)
    this.x += this.vx * dt;
    const halfW = this.width * 0.5;
    if (this.x < halfW + 12) {
      this.x = halfW + 12;
      this.vx = Math.max(0, this.vx);
    } else if (this.x > worldWidth - halfW - 12) {
      this.x = worldWidth - halfW - 12;
      this.vx = Math.min(0, this.vx);
    }

    const solids = barriers.length > 0 ? [...platforms, ...barriers] : platforms;
    for (const p of solids) {
      const pRight = p.x + p.w;
      const pBottom = p.y + p.h;
      const verticalOverlap =
        this.y > p.y + 8 &&
        this.prevY > p.y + 8 &&
        this.y - this.height < pBottom - 4;
      if (verticalOverlap && this.x + halfW > p.x && this.x - halfW < pRight) {
        if (this.prevX <= p.x) {
          this.x = p.x - halfW;
          this.vx = Math.min(0, this.vx);
        } else if (this.prevX >= pRight) {
          this.x = pRight + halfW;
          this.vx = Math.max(0, this.vx);
        }
      }
    }

    // Advance Y then resolve top-surface landing on barriers, platforms, lifts, and gondola deck
    const wasGrounded = this.grounded;
    const preLandVy = this.vy;
    this.y += this.vy * dt;
    this.grounded = false;
    this.ridingGondola = false;
    this.ridingMovingId = null;
    this.activeConveyor = null;
    let landedPlatform = null;
    let reachedGoal = false;
    let newCheckpoint = false;

    if (this.vy >= 0) {
      for (const b of barriers) {
        const withinX = this.x + halfW - 4 > b.x && this.x - halfW + 4 < b.x + b.w;
        const crossedTop = this.prevY <= b.y + 8 && this.y >= b.y;
        if (withinX && crossedTop) {
          this.y = b.y;
          this.vy = 0;
          this.grounded = true;
          landedPlatform = b;
          break;
        }
      }

      if (!this.grounded) {
        for (const p of platforms) {
          const withinX = this.x + halfW + 2 > p.x && this.x - halfW - 2 < p.x + p.w;
          const crossedTop = this.prevY <= p.y + 14 && this.y >= p.y;
          if (withinX && crossedTop) {
            this.y = p.y;
            this.vy = 0;
            this.grounded = true;
            landedPlatform = p;
            if (p.checkpoint || p.kind === 'station') {
              if (p.checkpoint && this.lastCheckpointId !== p.id) {
                this.lastCheckpointId = p.id;
                newCheckpoint = true;
              }
              this.respawnPoint = {
                x: Math.max(p.x + 36, Math.min(p.x + p.w - 36, this.x)),
                y: p.y
              };
            }
            if (p.kind === 'goal') {
              reachedGoal = true;
            }
            break;
          }
        }
      }

      if (!this.grounded && movingPlatforms.length > 0) {
        for (const mp of movingPlatforms) {
          const withinX = this.x + halfW + 2 > mp.left && this.x - halfW - 2 < mp.right;
          const crossedTop = this.prevY <= mp.top + 16 && this.y >= mp.top;
          if (withinX && crossedTop) {
            this.y = mp.top;
            this.vy = 0;
            this.grounded = true;
            this.ridingMovingId = mp.id;
            break;
          }
        }
      }

      if (!this.grounded && gondolaDeck) {
        const withinGondola = this.x + halfW > gondolaDeck.left && this.x - halfW < gondolaDeck.right;
        const crossedDeck = this.prevY <= gondolaDeck.top + 18 && this.y >= gondolaDeck.top;
        if (withinGondola && crossedDeck) {
          this.y = gondolaDeck.top;
          this.vy = 0;
          this.grounded = true;
          this.ridingGondola = true;
        }
      }
    }

    // Detect if grounded player is standing on an active conveyor belt
    if (this.grounded && conveyors.length > 0) {
      for (const c of conveyors) {
        const overBelt = this.x + halfW - 6 > c.x && this.x - halfW + 6 < c.x + c.w;
        const atBeltY = this.y >= c.y - 4 && this.y <= c.y + c.h + 4;
        if (overBelt && atBeltY) {
          this.activeConveyor = c;
          break;
        }
      }
    }

    const landed = !wasGrounded && this.grounded;
    const landedImpact = landed ? Math.min(1, Math.max(0.25, preLandVy / 680)) : 0;
    if (landed) {
      this.squashX = 1 + 0.24 * landedImpact;
      this.squashY = 1 - 0.2 * landedImpact;
      this.#spawnSnowPuff(-28 * (0.8 + landedImpact * 0.5), -28);
      this.#spawnSnowPuff(28 * (0.8 + landedImpact * 0.5), -28);
      if (landedImpact > 0.6) {
        this.#spawnSnowPuff(-48, -42);
        this.#spawnSnowPuff(48, -42);
      }
    }

    // Smooth squash & stretch recovery
    this.squashX += (1 - this.squashX) * Math.min(1, dt * 12);
    this.squashY += (1 - this.squashY) * Math.min(1, dt * 12);

    // Animation timers (idle breathing, run cycle + footstep puffs, scarf, periscope)
    this.idlePhase += dt * 2.8;
    if (this.grounded && Math.abs(this.vx) > 12) {
      const cycleRate = 5.2 + Math.abs(this.vx) * 0.028;
      this.walkCycle += dt * cycleRate;
      this.stepAccum += dt * cycleRate;
      if (this.stepAccum >= Math.PI) {
        this.stepAccum -= Math.PI;
        this.#spawnSnowPuff(-Math.sign(this.vx) * 32, -24);
      }
    } else {
      this.walkCycle = 0;
      this.stepAccum = 0;
    }

    for (const puff of this.snowPuffs) {
      if (!puff.active) continue;
      puff.life -= dt;
      if (puff.life <= 0) {
        puff.active = false;
        continue;
      }
      puff.x += (puff.vx + windForce * 0.25) * dt;
      puff.y += puff.vy * dt;
      puff.vy += 80 * dt;
    }

    this.scarfPhase += dt * (4.2 + Math.abs(windForce) * 0.06);
    const targetExt = this.periscopeActive ? 1 : 0;
    this.periscopeExt += (targetExt - this.periscopeExt) * Math.min(1, dt * 8);

    return { landedPlatform, reachedGoal, newCheckpoint, jumped, landed, landedImpact };
  }

  #spawnSnowPuff(vx, vy) {
    const slot = this.snowPuffs.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.x = this.x;
    slot.y = this.y - 2;
    slot.vx = vx;
    slot.vy = vy;
    slot.life = slot.maxLife;
    slot.r = 2.4 + Math.random() * 2;
  }

  /**
   * Apply hazard hit or abyss fall damage and respawn if lives remain.
   * @param {{ respawnToCheckpoint?: boolean, knockbackDir?: number }} options
   * @returns {boolean} True if player still has lives remaining, false if out of lives
   */
  applyHit({ respawnToCheckpoint = false, knockbackDir = 0 } = {}) {
    if (this.invulnTimer > 0 && !respawnToCheckpoint) {
      return true;
    }

    this.lives = Math.max(0, this.lives - 1);
    if (this.lives <= 0) {
      return false;
    }

    this.invulnTimer = 2.2;
    if (respawnToCheckpoint) {
      this.x = this.respawnPoint.x;
      this.y = this.respawnPoint.y;
      this.prevX = this.x;
      this.prevY = this.y;
      this.vx = 0;
      this.vy = 0;
      this.grounded = true;
      this.ridingGondola = false;
      this.respawnFlashTimer = 0.75;
      this.#spawnSnowPuff(-36, -45);
      this.#spawnSnowPuff(36, -45);
    } else {
      this.vy = -380;
      this.vx = (knockbackDir || -this.facing) * 210;
      this.grounded = false;
      this.ridingGondola = false;
    }

    return true;
  }

  /**
   * Render the animated alpine explorer character (idle, walk/run, jump/fall poses),
   * footstep snow puffs, wind-blown scarf, and extendable brass periscope.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{ accentColor: string, glowColor: string, snowTint: string }} theme
   * @param {number} windForce
   */
  draw(ctx, theme, windForce) {
    // Draw footstep / landing snow puffs in world space
    ctx.save();
    for (const puff of this.snowPuffs) {
      if (!puff.active) continue;
      const alpha = (puff.life / puff.maxLife) * 0.65;
      ctx.fillStyle = `rgba(236, 248, 255, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(puff.x, puff.y, puff.r * (1.2 - alpha * 0.4), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Blink during post-hit invulnerability
    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 14) % 2 === 1) {
      return;
    }

    ctx.save();
    ctx.translate(this.x, this.y);

    // Respawn recovery flash ring
    if (this.respawnFlashTimer > 0) {
      const rt = 1 - this.respawnFlashTimer / 0.75;
      ctx.strokeStyle = `rgba(110, 240, 255, ${(1 - rt).toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -24, 18 + rt * 32, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Safe corridor optical shield aura
    if (this.inSafeCorridor) {
      ctx.strokeStyle = 'rgba(110, 255, 208, 0.72)';
      ctx.fillStyle = 'rgba(110, 255, 208, 0.12)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, -24, 22, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Subtle ground contact shadow
    if (this.grounded) {
      ctx.fillStyle = 'rgba(4, 12, 22, 0.42)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 15 * this.squashX, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wind-blown two-segment alpine scarf
    const scarfDir = Math.abs(windForce) > 25 ? Math.sign(windForce) : -this.facing;
    const flutter = Math.sin(this.scarfPhase) * 4.5;
    const fallLift = !this.grounded && this.vy > 40 ? -Math.min(12, this.vy * 0.025) : 0;
    ctx.strokeStyle = theme.accentColor;
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.quadraticCurveTo(scarfDir * 11, -31 + flutter + fallLift * 0.4, scarfDir * 22, -25 + flutter * 1.4 + fallLift);
    ctx.stroke();

    // Apply facing, squash/stretch, and speed-based lean
    const isRunning = this.grounded && Math.abs(this.vx) > 18;
    const isJumping = !this.grounded && this.vy < -20;
    const isFalling = !this.grounded && this.vy >= -20;
    const speedLean = isRunning ? (Math.abs(this.vx) / 315) * 0.14 : 0;

    ctx.scale(this.facing * this.squashX, this.squashY);
    ctx.rotate(speedLean);

    const idleBob = this.grounded && !isRunning ? Math.sin(this.idlePhase) * 1.3 : 0;
    const runBob = isRunning ? Math.abs(Math.cos(this.walkCycle)) * -3.2 : 0;
    ctx.translate(0, idleBob + runBob);

    // Articulated legs / alpine climbing boots
    const stride = isRunning ? Math.sin(this.walkCycle) * 8 : isJumping ? 4 : isFalling ? 6 : 0;
    const kneeLift = isRunning ? Math.max(0, Math.cos(this.walkCycle)) * 3 : isJumping ? 5 : 0;

    ctx.strokeStyle = '#12263a';
    ctx.lineWidth = 5.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    // Back leg
    ctx.moveTo(-4, -14);
    ctx.lineTo(-4 - stride, -2 - (isJumping ? 4 : 0));
    // Front leg
    ctx.moveTo(4, -14);
    ctx.lineTo(4 + stride, -2 - kneeLift);
    ctx.stroke();

    // Back arm (swings opposite front leg or raises on jump/fall)
    const armSwing = isRunning ? -Math.sin(this.walkCycle) * 7 : isJumping ? -10 : isFalling ? -13 : Math.sin(this.idlePhase) * 1.5;
    ctx.strokeStyle = '#1b4161';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(-3, -30);
    ctx.lineTo(-5 + armSwing, -18 + (isJumping || isFalling ? -8 : 0));
    ctx.stroke();

    // Insulated expedition parka torso
    const coatGrad = ctx.createLinearGradient(0, -37, 0, -12);
    coatGrad.addColorStop(0, '#3272a1');
    coatGrad.addColorStop(1, '#173854');
    ctx.fillStyle = coatGrad;
    ctx.beginPath();
    ctx.roundRect(-10, -35, 20, 23, 7);
    ctx.fill();

    // Fur trim collar
    ctx.fillStyle = theme.snowTint;
    ctx.beginPath();
    ctx.roundRect(-9, -36, 18, 4.5, 2.5);
    ctx.fill();

    // Backpack with mounted optical periscope tube
    ctx.fillStyle = '#0f2438';
    ctx.beginPath();
    ctx.roundRect(-14, -33, 6, 17, 3);
    ctx.fill();

    if (this.periscopeExt > 0.05) {
      const mastH = 26 * this.periscopeExt;
      ctx.fillStyle = '#e7a94e';
      ctx.fillRect(-12, -33 - mastH, 4, mastH + 3);
      ctx.beginPath();
      ctx.roundRect(-12, -39 - mastH, 12, 7, 3);
      ctx.fill();

      const beamGrad = ctx.createLinearGradient(0, -36 - mastH, 118, -36 - mastH);
      beamGrad.addColorStop(0, 'rgba(92, 232, 255, 0.36)');
      beamGrad.addColorStop(1, 'rgba(92, 232, 255, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(0, -38 - mastH);
      ctx.lineTo(118, -58 - mastH);
      ctx.lineTo(118, -14 - mastH);
      ctx.lineTo(0, -33 - mastH);
      ctx.closePath();
      ctx.fill();
    }

    // Hooded head & glowing snow goggles
    ctx.fillStyle = theme.snowTint;
    ctx.beginPath();
    ctx.arc(0, -41.5, 8.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#142a40';
    ctx.beginPath();
    ctx.roundRect(0, -45.5, 9.5, 6.8, 3);
    ctx.fill();

    ctx.fillStyle = theme.glowColor;
    ctx.beginPath();
    ctx.roundRect(2, -44.5, 6.8, 4.6, 2);
    ctx.fill();

    // Front articulated arm & glove
    ctx.strokeStyle = '#3c85b8';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(3, -30);
    ctx.lineTo(5 - armSwing, -18 + (isJumping || isFalling ? -9 : 0));
    ctx.stroke();

    ctx.restore();
  }
}
