/**
 * Zero-dependency Web Audio API sound and music synthesizer for Gondola Periscope.
 * Generates original per-level alpine ambient/action music loops plus crisp
 * sound effects for jumping, landing, pickups, prism alignment/misalignment,
 * conveyor reversal, sentry warning/collision, checkpoints, and victory.
 */

const LEVEL_THEMES = {
  1: {
    tempoMs: 420,
    wave: 'triangle',
    volume: 0.045,
    notes: [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 392.0] // Peaceful alpine C-major pentatonic
  },
  2: {
    tempoMs: 320,
    wave: 'sawtooth',
    volume: 0.032,
    notes: [220.0, 261.63, 311.13, 293.66, 220.0, 246.94, 293.66, 329.63] // Stormy A-minor tension
  },
  3: {
    tempoMs: 280,
    wave: 'sine',
    volume: 0.045,
    notes: [293.66, 440.0, 523.25, 659.25, 587.33, 440.0, 392.0, 523.25] // Shimmering glacial D-minor summit
  }
};

export class SoundManager {
  constructor() {
    this.ctx = null;
    this.sfxMuted = false;
    this.musicMuted = false;

    this.musicPlaying = false;
    this.musicPaused = false;
    this.currentMusicLevel = null;
    this.musicStep = 0;
    this.musicTimerId = null;
  }

  /**
   * Lazily initialize AudioContext on first user gesture.
   */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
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
   * Backward-compatible mute toggle (toggles SFX mute).
   * @returns {boolean}
   */
  toggleMute() {
    return this.toggleSfxMute();
  }

  /**
   * Toggle sound effects mute independently.
   * @returns {boolean}
   */
  toggleSfxMute() {
    this.sfxMuted = !this.sfxMuted;
    return this.sfxMuted;
  }

  /**
   * Toggle background music mute independently without resetting track state.
   * @returns {boolean}
   */
  toggleMusicMute() {
    this.musicMuted = !this.musicMuted;
    return this.musicMuted;
  }

  /**
   * Start looping original background music for the specified level (1..3).
   * Does not restart unexpectedly if the same level's music is already active.
   * @param {number} levelId
   */
  startMusic(levelId) {
    if (this.musicPlaying && this.currentMusicLevel === levelId) {
      this.musicPaused = false;
      return;
    }

    this.stopMusic();
    this.currentMusicLevel = levelId;
    this.musicPlaying = true;
    this.musicPaused = false;
    this.musicStep = 0;

    const theme = LEVEL_THEMES[levelId] || LEVEL_THEMES[1];
    const scheduleStep = () => {
      if (!this.musicPlaying) return;
      if (!this.musicPaused && !this.musicMuted) {
        const freq = theme.notes[this.musicStep % theme.notes.length];
        this.#scheduleNote(freq, theme.tempoMs / 1000 * 0.88, theme.wave, theme.volume, 0, true);
        if (this.musicStep % 4 === 0) {
          this.#scheduleNote(freq * 0.5, theme.tempoMs / 1000 * 1.6, 'sine', theme.volume * 0.85, 0, true);
        }
        this.musicStep = (this.musicStep + 1) % theme.notes.length;
      }
    };

    scheduleStep();
    this.musicTimerId = setInterval(scheduleStep, theme.tempoMs);
    this.musicTimerId?.unref?.();
  }

  /**
   * Pause or resume background music without losing track position.
   * @param {boolean} paused
   */
  setMusicPaused(paused) {
    this.musicPaused = Boolean(paused);
  }

  /**
   * Stop the background music loop cleanly.
   */
  stopMusic() {
    if (this.musicTimerId !== null) {
      clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
    this.musicPlaying = false;
    this.musicPaused = false;
    this.currentMusicLevel = null;
  }

  playJump() {
    this.#scheduleNote(330, 0.08, 'sine', 0.09);
    this.#scheduleNote(495, 0.1, 'triangle', 0.08, 0.04);
  }

  playLand() {
    this.#scheduleNote(145, 0.07, 'triangle', 0.08);
  }

  playPrismRotate(aligned = false) {
    if (aligned) {
      this.#scheduleNote(660, 0.12, 'triangle', 0.14);
      this.#scheduleNote(880, 0.18, 'sine', 0.12, 0.08);
    } else {
      this.#scheduleNote(420, 0.1, 'triangle', 0.1);
      this.#scheduleNote(350, 0.12, 'sine', 0.08, 0.06);
    }
  }

  playConveyorReverse() {
    this.#scheduleNote(260, 0.1, 'sawtooth', 0.1);
    this.#scheduleNote(390, 0.16, 'triangle', 0.12, 0.09);
  }

  playPickup() {
    this.#scheduleNote(740, 0.09, 'sine', 0.11);
    this.#scheduleNote(1046, 0.14, 'sine', 0.1, 0.06);
  }

  playCheckpoint() {
    this.#scheduleNote(523, 0.11, 'triangle', 0.12);
    this.#scheduleNote(659, 0.14, 'triangle', 0.12, 0.09);
  }

  playSentryWarning() {
    this.#scheduleNote(780, 0.07, 'square', 0.05);
  }

  playGateUnlock() {
    this.#scheduleNote(523, 0.12, 'triangle', 0.12);
    this.#scheduleNote(659, 0.12, 'triangle', 0.12, 0.1);
    this.#scheduleNote(784, 0.2, 'sine', 0.14, 0.2);
  }

  playHit() {
    this.#scheduleNote(175, 0.18, 'sawtooth', 0.13);
    this.#scheduleNote(125, 0.2, 'square', 0.08, 0.06);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.#scheduleNote(freq, 0.22, 'triangle', 0.13, idx * 0.11);
    });
  }

  #scheduleNote(freq, duration, type = 'sine', volume = 0.1, delay = 0, isMusic = false) {
    if (isMusic ? this.musicMuted : this.sfxMuted) return;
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
