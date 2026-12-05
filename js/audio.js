/**
 * Zero-dependency Web Audio API sound synthesizer for Gondola Periscope.
 * Provides crisp procedural audio cues for prism activation, 3rd-activation
 * conveyor reversal, pickups, checkpoints, damage, and gate/victory fanfares.
 */

export class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  /**
   * Lazily initialize AudioContext on first user gesture.
   */
  unlock() {
    if (this.muted || this.ctx) return;
    const AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch {
      this.ctx = null;
    }
  }

  /**
   * Toggle mute state.
   * @returns {boolean}
   */
  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playPrismRotate(aligned = false) {
    this.#tone(aligned ? 660 : 480, 0.12, 'triangle', 0.14);
    if (aligned) {
      this.#tone(880, 0.18, 'sine', 0.12, 0.08);
    }
  }

  playConveyorReverse() {
    this.#tone(260, 0.1, 'sawtooth', 0.1);
    this.#tone(390, 0.16, 'triangle', 0.12, 0.09);
  }

  playPickup() {
    this.#tone(740, 0.09, 'sine', 0.11);
    this.#tone(1046, 0.14, 'sine', 0.1, 0.06);
  }

  playCheckpoint() {
    this.#tone(523, 0.11, 'triangle', 0.12);
    this.#tone(659, 0.14, 'triangle', 0.12, 0.09);
  }

  playGateUnlock() {
    this.#tone(523, 0.12, 'triangle', 0.12);
    this.#tone(659, 0.12, 'triangle', 0.12, 0.1);
    this.#tone(784, 0.2, 'sine', 0.14, 0.2);
  }

  playHit() {
    this.#tone(175, 0.18, 'sawtooth', 0.13);
    this.#tone(125, 0.2, 'square', 0.08, 0.06);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.#tone(freq, 0.22, 'triangle', 0.13, idx * 0.11);
    });
  }

  #tone(freq, duration, type = 'sine', volume = 0.1, delay = 0) {
    if (this.muted) return;
    if (!this.ctx) this.unlock();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio scheduling errors in restricted environments
    }
  }
}
