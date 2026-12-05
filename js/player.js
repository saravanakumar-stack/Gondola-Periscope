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

    // Open-frame boarding cabin shell so the player stands visibly on the deck
    const cabinGrad = ctx.createLinearGradient(0, 40, 0, 102);
    cabinGrad.addColorStop(0, 'rgba(28, 61, 90, 0.88)');
    cabinGrad.addColorStop(1, 'rgba(11, 27, 45, 0.96)');
    ctx.fillStyle = cabinGrad;
    ctx.strokeStyle = theme.accentColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-48, 34, 96, 68, [12, 12, 16, 16]);
    ctx.fill();
    ctx.stroke();

    // Snow-dusted roof awning
    ctx.fillStyle = theme.snowTint;
    ctx.beginPath();
    ctx.roundRect(-44, 30, 88, 7, 3.5);
    ctx.fill();

    // Interior panoramic window cutouts
    ctx.fillStyle = 'rgba(182, 238, 255, 0.25)';
    ctx.beginPath();
    ctx.roundRect(-38, 46, 32, 34, 6);
    ctx.roundRect(6, 46, 32, 34, 6);
    ctx.fill();

    // Reinforced boarding deck floor
    ctx.fillStyle = '#12273d';
    ctx.strokeStyle = theme.glowColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-48, 90, 96, 12, 5);
    ctx.fill();
    ctx.stroke();

    // Gondola underside beacon
    ctx.fillStyle = theme.accentColor;
    ctx.beginPath();
    ctx.arc(0, 96, 3.2, 0, Math.PI * 2);
    ctx.fill();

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
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;

    this.maxLives = 3;
    this.lives = 3;
    this.invulnTimer = 0;
    this.respawnPoint = { x: 140, y: 460 };

    this.periscopeActive = false;
    this.periscopeExt = 0;
    this.walkCycle = 0;
    this.scarfPhase = 0;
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
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.lives = this.maxLives;
    this.invulnTimer = 0;
    this.respawnPoint = { x: spawn.x, y: spawn.y };
    this.periscopeActive = false;
    this.periscopeExt = 0;
  }

  /**
   * Buffer a jump input so slightly early presses still trigger on landing.
   */
  queueJump() {
    this.jumpBufferTimer = 0.13;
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
   * Apply physics integration, wind force, jump logic, and platform/gondola collisions.
   * @param {number} dt
   * @param {{ left: boolean, right: boolean }} input
   * @param {Array<{ id: string, x: number, y: number, w: number, h: number, kind?: string, checkpoint?: boolean }>} platforms
   * @param {{ id: string, left: number, right: number, top: number, bottom: number, dx: number, dy: number } | null} gondolaDeck
   * @param {number} worldWidth
   * @param {number} windForce Horizontal acceleration in px/s^2
   * @returns {{ landedPlatform: object | null, reachedGoal: boolean }}
   */
  update(dt, input, platforms, gondolaDeck, worldWidth, windForce) {
    this.prevX = this.x;
    this.prevY = this.y;

    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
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

    // Horizontal acceleration & mountain crosswind influence
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (moveDir !== 0) {
      this.facing = moveDir;
      const accel = this.grounded ? 1900 : 1320;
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

    // Coyote time & buffered jump execution
    if (this.grounded) {
      this.coyoteTimer = 0.11;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.vy = -635;
      this.grounded = false;
      this.ridingGondola = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
    }

    // Gravity integration
    const gravity = 1550;
    this.vy = Math.min(880, this.vy + gravity * dt);

    // Advance X then resolve horizontal solid collisions
    this.x += this.vx * dt;
    const halfW = this.width * 0.5;
    if (this.x < halfW + 12) {
      this.x = halfW + 12;
      this.vx = Math.max(0, this.vx);
    } else if (this.x > worldWidth - halfW - 12) {
      this.x = worldWidth - halfW - 12;
      this.vx = Math.min(0, this.vx);
    }

    for (const p of platforms) {
      const pRight = p.x + p.w;
      const pBottom = p.y + p.h;
      const verticalOverlap = this.y > p.y + 8 && this.y - this.height < pBottom - 4;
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

    // Advance Y then resolve top-surface landing on platforms and gondola deck
    this.y += this.vy * dt;
    this.grounded = false;
    this.ridingGondola = false;
    let landedPlatform = null;
    let reachedGoal = false;

    if (this.vy >= 0) {
      for (const p of platforms) {
        const withinX = this.x + halfW - 4 > p.x && this.x - halfW + 4 < p.x + p.w;
        const crossedTop = this.prevY <= p.y + 8 && this.y >= p.y;
        if (withinX && crossedTop) {
          this.y = p.y;
          this.vy = 0;
          this.grounded = true;
          landedPlatform = p;
          if (p.checkpoint || p.kind === 'station') {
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

      if (!this.grounded && gondolaDeck) {
        const withinGondola = this.x + halfW - 6 > gondolaDeck.left && this.x - halfW + 6 < gondolaDeck.right;
        const crossedDeck = this.prevY <= gondolaDeck.top + 12 && this.y >= gondolaDeck.top;
        if (withinGondola && crossedDeck) {
          this.y = gondolaDeck.top;
          this.vy = 0;
          this.grounded = true;
          this.ridingGondola = true;
        }
      }
    }

    // Animation timers
    if (this.grounded && Math.abs(this.vx) > 12) {
      this.walkCycle += dt * (4.5 + Math.abs(this.vx) * 0.025);
    } else {
      this.walkCycle = 0;
    }

    this.scarfPhase += dt * (4 + Math.abs(windForce) * 0.06);
    const targetExt = this.periscopeActive ? 1 : 0;
    this.periscopeExt += (targetExt - this.periscopeExt) * Math.min(1, dt * 8);

    return { landedPlatform, reachedGoal };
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

    this.invulnTimer = 1.65;
    if (respawnToCheckpoint) {
      this.x = this.respawnPoint.x;
      this.y = this.respawnPoint.y;
      this.prevX = this.x;
      this.prevY = this.y;
      this.vx = 0;
      this.vy = 0;
      this.grounded = true;
      this.ridingGondola = false;
    } else {
      this.vy = -380;
      this.vx = (knockbackDir || -this.facing) * 210;
      this.grounded = false;
      this.ridingGondola = false;
    }

    return true;
  }

  /**
   * Render the animated alpine explorer character, scarf, and periscope spyglass.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{ accentColor: string, glowColor: string, snowTint: string }} theme
   * @param {number} windForce
   */
  draw(ctx, theme, windForce) {
    // Blink during post-hit invulnerability
    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 14) % 2 === 1) {
      return;
    }

    ctx.save();
    ctx.translate(this.x, this.y);

    // Subtle ground contact shadow
    if (this.grounded) {
      ctx.fillStyle = 'rgba(4, 12, 22, 0.38)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wind-blown alpine scarf trailing behind the explorer
    const scarfDir = Math.abs(windForce) > 25 ? Math.sign(windForce) : -this.facing;
    const flutter = Math.sin(this.scarfPhase) * 4;
    ctx.strokeStyle = theme.accentColor;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.quadraticCurveTo(scarfDir * 10, -31 + flutter, scarfDir * 20, -25 + flutter * 1.4);
    ctx.stroke();

    ctx.scale(this.facing, 1);

    const stride = this.grounded ? Math.sin(this.walkCycle) * 6 : 5;
    const bodyBob = this.grounded && Math.abs(this.vx) > 15 ? Math.abs(Math.cos(this.walkCycle)) * -2.5 : 0;
    ctx.translate(0, bodyBob);

    // Legs / climbing boots
    ctx.strokeStyle = '#12263a';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -14);
    ctx.lineTo(-4 + stride, -2);
    ctx.moveTo(4, -14);
    ctx.lineTo(4 - stride, -2);
    ctx.stroke();

    // Insulated parka torso
    const coatGrad = ctx.createLinearGradient(0, -36, 0, -12);
    coatGrad.addColorStop(0, '#2c648e');
    coatGrad.addColorStop(1, '#173854');
    ctx.fillStyle = coatGrad;
    ctx.beginPath();
    ctx.roundRect(-10, -35, 20, 23, 7);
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

      const beamGrad = ctx.createLinearGradient(0, -36 - mastH, 110, -36 - mastH);
      beamGrad.addColorStop(0, 'rgba(92, 232, 255, 0.34)');
      beamGrad.addColorStop(1, 'rgba(92, 232, 255, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(0, -38 - mastH);
      ctx.lineTo(110, -56 - mastH);
      ctx.lineTo(110, -16 - mastH);
      ctx.lineTo(0, -33 - mastH);
      ctx.closePath();
      ctx.fill();
    }

    // Hooded head & glowing snow goggles
    ctx.fillStyle = theme.snowTint;
    ctx.beginPath();
    ctx.arc(0, -41, 8.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#142a40';
    ctx.beginPath();
    ctx.roundRect(0, -45, 9, 6.5, 3);
    ctx.fill();

    ctx.fillStyle = theme.glowColor;
    ctx.beginPath();
    ctx.roundRect(2, -44, 6.5, 4.5, 2);
    ctx.fill();

    ctx.restore();
  }
}
