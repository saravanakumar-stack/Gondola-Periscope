/**
 * Gondola & Periscope player entity with buoyant 2D animation and
 * foundational steering/periscope extension controls.
 */

export class Player {
  constructor() {
    this.xRatio = 0.5;
    this.vx = 0;
    this.maxSpeed = 0.32; // Normalized viewport width per second
    this.bobOffset = 0;
    this.tilt = 0;
    this.periscopeTarget = 0.65; // 0 = retracted, 1 = fully extended
    this.periscopeHeight = 0.65;
    this.periscopeSweep = 0;
    this.oarPhase = 0;
  }

  /**
   * Reset position and motion state when entering a level.
   */
  reset() {
    this.xRatio = 0.5;
    this.vx = 0;
    this.periscopeTarget = 0.72;
  }

  /**
   * Toggle periscope extension between observation height and tucked posture.
   */
  togglePeriscope() {
    this.periscopeTarget = this.periscopeTarget > 0.5 ? 0.18 : 0.95;
  }

  /**
   * Update gondola kinematics, buoyancy, and periscope animation.
   * @param {number} dt Delta time in seconds
   * @param {number} elapsed Total elapsed time in seconds
   * @param {{ left: boolean, right: boolean, up: boolean, down: boolean }} input
   * @param {boolean} interactive Whether user controls are active
   * @param {number} waveAmplitude Current level wave amplitude
   * @param {number} waveSpeed Current level wave speed
   */
  update(dt, elapsed, input, interactive, waveAmplitude, waveSpeed) {
    if (interactive) {
      const accel = 1.15;
      if (input.left) this.vx -= accel * dt;
      if (input.right) this.vx += accel * dt;

      if (input.up) {
        this.periscopeTarget = Math.min(1, this.periscopeTarget + 0.9 * dt);
      }
      if (input.down) {
        this.periscopeTarget = Math.max(0.12, this.periscopeTarget - 0.9 * dt);
      }

      // Smooth water drag
      this.vx *= Math.pow(0.06, dt);
      this.vx = Math.max(-this.maxSpeed, Math.min(this.maxSpeed, this.vx));
      this.xRatio += this.vx * dt;

      if (this.xRatio < 0.14) {
        this.xRatio = 0.14;
        this.vx = Math.max(0, this.vx);
      } else if (this.xRatio > 0.86) {
        this.xRatio = 0.86;
        this.vx = Math.min(0, this.vx);
      }
    } else {
      // Gentle autonomous figure-eight drift on the main menu backdrop
      const targetX = 0.5 + Math.sin(elapsed * 0.35) * 0.08;
      this.vx = (targetX - this.xRatio) * 1.4;
      this.xRatio += this.vx * dt;
      this.periscopeTarget = 0.7 + Math.sin(elapsed * 0.7) * 0.18;
    }

    // Smooth periscope mast extension & optical sweep
    this.periscopeHeight += (this.periscopeTarget - this.periscopeHeight) * Math.min(1, dt * 6);
    this.periscopeSweep = Math.sin(elapsed * 1.15) * 0.12;

    // Buoyancy & pitch response
    this.bobOffset = Math.sin(elapsed * waveSpeed * 1.4) * (waveAmplitude * 0.55);
    this.tilt =
      Math.cos(elapsed * waveSpeed * 1.4) * 0.045 +
      this.vx * 0.18;

    this.oarPhase += dt * (2.6 + Math.abs(this.vx) * 8);
  }

  /**
   * Render the animated 2D gondola, bow lantern, and brass periscope.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width Viewport width in CSS px
   * @param {number} waterLineY Water surface baseline Y in CSS px
   * @param {{ accentColor: string, glowColor: string }} theme
   */
  draw(ctx, width, waterLineY, theme) {
    const scale = Math.max(0.68, Math.min(1.15, width / 1100));
    const centerX = width * this.xRatio;
    const centerY = waterLineY + this.bobOffset + 4 * scale;

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(this.tilt);
    ctx.scale(scale, scale);

    // Subtle wake shadow beneath the hull
    ctx.fillStyle = 'rgba(2, 10, 18, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 96, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Animated oar dipping rhythmically into the canal
    const oarSweep = Math.sin(this.oarPhase);
    ctx.save();
    ctx.translate(-36, -6);
    ctx.rotate(-0.45 + oarSweep * 0.25);
    ctx.strokeStyle = '#c88c4b';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(14, 34);
    ctx.stroke();
    ctx.fillStyle = '#e0a964';
    ctx.beginPath();
    ctx.ellipse(15, 36, 4, 10, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Extendable brass periscope mast
    const mastLength = 22 + this.periscopeHeight * 48;
    ctx.save();
    ctx.translate(8, -10);

    // Optical light cone when periscope is raised
    if (this.periscopeHeight > 0.35) {
      ctx.save();
      ctx.translate(0, -mastLength);
      ctx.rotate(this.periscopeSweep);
      const beamGrad = ctx.createLinearGradient(14, 0, 185, 0);
      beamGrad.addColorStop(0, 'rgba(130, 244, 255, 0.28)');
      beamGrad.addColorStop(1, 'rgba(130, 244, 255, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(14, -4);
      ctx.lineTo(185, -34);
      ctx.lineTo(185, 34);
      ctx.lineTo(14, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Mast pipe
    const brassGrad = ctx.createLinearGradient(-5, 0, 8, 0);
    brassGrad.addColorStop(0, '#9d6222');
    brassGrad.addColorStop(0.5, '#ffd784');
    brassGrad.addColorStop(1, '#b7742b');
    ctx.fillStyle = brassGrad;
    ctx.fillRect(-4, -mastLength, 8, mastLength + 6);

    // Periscope head & glowing cyan lens
    ctx.beginPath();
    ctx.roundRect(-4, -mastLength - 11, 22, 13, 5);
    ctx.fill();

    ctx.fillStyle = theme.glowColor;
    ctx.shadowColor = theme.glowColor;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(16, -mastLength - 4.5, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();

    // Cabin / Brass housing on gondola deck
    ctx.fillStyle = '#18344e';
    ctx.strokeStyle = '#53c8dc';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-24, -18, 52, 18, [10, 10, 2, 2]);
    ctx.fill();
    ctx.stroke();

    // Gondola curved Venetian hull
    const hullGrad = ctx.createLinearGradient(0, -14, 0, 16);
    hullGrad.addColorStop(0, '#1e3d59');
    hullGrad.addColorStop(1, '#091726');
    ctx.fillStyle = hullGrad;
    ctx.beginPath();
    ctx.moveTo(-104, -12);
    ctx.quadraticCurveTo(-88, 16, 0, 16);
    ctx.quadraticCurveTo(88, 16, 108, -22);
    ctx.quadraticCurveTo(96, -24, 92, -6);
    ctx.quadraticCurveTo(50, 2, 0, 2);
    ctx.quadraticCurveTo(-55, 2, -92, -6);
    ctx.quadraticCurveTo(-98, -14, -104, -12);
    ctx.closePath();
    ctx.fill();

    // Gold trim along the hull gunwale
    ctx.strokeStyle = theme.accentColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-92, -5);
    ctx.quadraticCurveTo(0, 5, 92, -5);
    ctx.stroke();

    // Glowing bow lantern
    ctx.save();
    ctx.translate(92, -16);
    const lanternGlow = ctx.createRadialGradient(0, 0, 1, 0, 0, 22);
    lanternGlow.addColorStop(0, 'rgba(255, 232, 163, 0.95)');
    lanternGlow.addColorStop(0.4, 'rgba(255, 196, 92, 0.35)');
    lanternGlow.addColorStop(1, 'rgba(255, 196, 92, 0)');
    ctx.fillStyle = lanternGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff5cf';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }
}
