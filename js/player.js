/**
 * Aerial Tramway Gondola & Periscope player entity suspended from the
 * mountain cableway, reacting to cable sway, crosswind gusts, and player input.
 */

export class Player {
  constructor() {
    this.xRatio = 0.5;
    this.vx = 0;
    this.maxSpeed = 0.34; // Normalized viewport width per second
    this.swingAngle = 0;
    this.periscopeTarget = 0.68; // 0 = tucked, 1 = fully extended
    this.periscopeHeight = 0.68;
    this.periscopeSweep = 0;
    this.wheelRotation = 0;
  }

  /**
   * Reset cabin position and motion state when entering a level.
   */
  reset() {
    this.xRatio = 0.5;
    this.vx = 0;
    this.swingAngle = 0;
    this.periscopeTarget = 0.72;
  }

  /**
   * Toggle periscope extension between scanning height and tucked posture.
   */
  togglePeriscope() {
    this.periscopeTarget = this.periscopeTarget > 0.5 ? 0.16 : 0.96;
  }

  /**
   * Update gondola cabin kinematics, crosswind sway, and periscope animation.
   * @param {number} dt Delta time in seconds
   * @param {number} elapsed Total elapsed time in seconds
   * @param {{ left: boolean, right: boolean, up: boolean, down: boolean }} input
   * @param {boolean} interactive Whether user controls are active
   * @param {number} crosswindForce Instantaneous horizontal wind sway force
   */
  update(dt, elapsed, input, interactive, crosswindForce) {
    if (interactive) {
      const accel = 1.25;
      if (input.left) this.vx -= accel * dt;
      if (input.right) this.vx += accel * dt;

      if (input.up) {
        this.periscopeTarget = Math.min(1, this.periscopeTarget + 0.9 * dt);
      }
      if (input.down) {
        this.periscopeTarget = Math.max(0.12, this.periscopeTarget - 0.9 * dt);
      }

      // Cable roller damping
      this.vx *= Math.pow(0.05, dt);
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
      // Gentle automated patrol glide along the cable on the main menu
      const targetX = 0.5 + Math.sin(elapsed * 0.34) * 0.14;
      this.vx = (targetX - this.xRatio) * 1.3;
      this.xRatio += this.vx * dt;
      this.periscopeTarget = 0.7 + Math.sin(elapsed * 0.65) * 0.2;
    }

    // Smooth periscope mast extension & optical sweep
    this.periscopeHeight += (this.periscopeTarget - this.periscopeHeight) * Math.min(1, dt * 6.5);
    this.periscopeSweep = Math.sin(elapsed * 1.1) * 0.14;

    // Pendulum swing driven by cabin velocity and mountain crosswind gusts
    const targetSwing = -this.vx * 0.36 + crosswindForce * 0.055;
    this.swingAngle += (targetSwing - this.swingAngle) * Math.min(1, dt * 5);

    this.wheelRotation += (this.vx * 18 + 0.8) * dt;
  }

  /**
   * Render the suspended aerial gondola cabin, cable trolley, and periscope.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width Viewport width in CSS px
   * @param {(x: number) => number} getCableY Callback returning swaying cable Y at X
   * @param {{ accentColor: string, glowColor: string, snowTint: string }} theme
   */
  draw(ctx, width, getCableY, theme) {
    const scale = Math.max(0.68, Math.min(1.12, width / 1120));
    const anchorX = width * this.xRatio;
    const anchorY = getCableY(anchorX);

    ctx.save();
    ctx.translate(anchorX, anchorY);
    ctx.scale(scale, scale);

    // Overhead cable trolley carriage & twin pulley wheels
    ctx.fillStyle = '#c8deee';
    ctx.beginPath();
    ctx.roundRect(-20, -10, 40, 12, 5);
    ctx.fill();

    for (const wheelX of [-11, 11]) {
      ctx.save();
      ctx.translate(wheelX, -4);
      ctx.rotate(this.wheelRotation);
      ctx.fillStyle = '#25435e';
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = theme.accentColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(4, 0);
      ctx.stroke();
      ctx.restore();
    }

    // Pivot cabin from cable attachment point with crosswind pendulum sway
    ctx.rotate(this.swingAngle);

    // Suspension hanger arm
    ctx.strokeStyle = '#9ec3dc';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(0, 34);
    ctx.moveTo(-14, 34);
    ctx.lineTo(14, 34);
    ctx.stroke();

    // Extendable periscope turret mounted beside the hanger
    const mastLength = 16 + this.periscopeHeight * 38;
    ctx.save();
    ctx.translate(16, 36);

    if (this.periscopeHeight > 0.32) {
      ctx.save();
      ctx.translate(0, -mastLength);
      ctx.rotate(this.periscopeSweep);
      const beamGrad = ctx.createLinearGradient(12, 0, 180, 0);
      beamGrad.addColorStop(0, 'rgba(118, 240, 255, 0.3)');
      beamGrad.addColorStop(1, 'rgba(118, 240, 255, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(10, -4);
      ctx.lineTo(180, -34);
      ctx.lineTo(180, 34);
      ctx.lineTo(10, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    const brassGrad = ctx.createLinearGradient(-4, 0, 6, 0);
    brassGrad.addColorStop(0, '#996024');
    brassGrad.addColorStop(0.5, '#ffe092');
    brassGrad.addColorStop(1, '#b8762d');
    ctx.fillStyle = brassGrad;
    ctx.fillRect(-3.5, -mastLength, 7, mastLength + 4);

    ctx.beginPath();
    ctx.roundRect(-3.5, -mastLength - 10, 19, 11, 4);
    ctx.fill();

    ctx.fillStyle = theme.glowColor;
    ctx.shadowColor = theme.glowColor;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(14, -mastLength - 4.5, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();

    // Gondola cabin shell
    const cabinGrad = ctx.createLinearGradient(0, 34, 0, 86);
    cabinGrad.addColorStop(0, '#1f4463');
    cabinGrad.addColorStop(1, '#0b1c2e');
    ctx.fillStyle = cabinGrad;
    ctx.strokeStyle = theme.accentColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-42, 34, 84, 52, [14, 14, 18, 18]);
    ctx.fill();
    ctx.stroke();

    // Snow-dusted roof cap
    ctx.fillStyle = theme.snowTint;
    ctx.beginPath();
    ctx.roundRect(-38, 31, 76, 6, 3);
    ctx.fill();

    // Warm cabin windows
    const windowGrad = ctx.createLinearGradient(0, 44, 0, 66);
    windowGrad.addColorStop(0, '#bfefff');
    windowGrad.addColorStop(1, '#ffe09a');
    ctx.fillStyle = windowGrad;
    ctx.beginPath();
    ctx.roundRect(-31, 45, 25, 21, 5);
    ctx.roundRect(6, 45, 25, 21, 5);
    ctx.fill();

    // Lower bumper & stabilizer beacon
    ctx.fillStyle = '#091522';
    ctx.beginPath();
    ctx.roundRect(-34, 78, 68, 9, 4);
    ctx.fill();

    ctx.fillStyle = theme.accentColor;
    ctx.beginPath();
    ctx.arc(0, 82.5, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
