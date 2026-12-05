import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = { devicePixelRatio: 2, innerWidth: 1280, innerHeight: 720 };
globalThis.performance = { now: () => 1000 };
globalThis.requestAnimationFrame = () => 1;
globalThis.cancelAnimationFrame = () => {};

const noop = () => {};
const grad = { addColorStop: noop };

function createMockCanvas() {
  const ctx = new Proxy(
    {
      createLinearGradient: () => grad,
      createRadialGradient: () => grad
    },
    { get: (target, prop) => target[prop] ?? noop }
  );

  return {
    width: 0,
    height: 0,
    getContext: () => ctx,
    getBoundingClientRect: () => ({ width: 1280, height: 720 })
  };
}

const { LEVELS } = await import('../js/levels.js');
const { Game } = await import('../js/game.js');

test('1. Turnaround acceleration and impact-scaled landing squash work smoothly', () => {
  const game = new Game(createMockCanvas());
  game.resize();
  game.setLevel(1);
  game.setState('playing');

  // Settle on start platform (spawn y=460 drops onto s1-start y=520)
  for (let i = 0; i < 25; i++) {
    game.update(0.016);
    if (game.player.grounded) break;
  }
  assert.equal(game.player.grounded, true);

  // Accelerate right, then reverse left
  game.handleKey('ArrowRight', true);
  for (let i = 0; i < 15; i++) game.update(0.016);
  assert.ok(game.player.vx > 150);

  game.handleKey('ArrowRight', false);
  game.handleKey('ArrowLeft', true);
  for (let i = 0; i < 8; i++) game.update(0.016);
  assert.ok(game.player.vx < 0, `Expected crisp turnaround to negative vx, got ${game.player.vx}`);
  game.handleKey('ArrowLeft', false);

  // Drop from height and verify strong landing squash + snow puffs
  game.player.y = 320;
  game.player.prevY = 320;
  game.player.vy = 520;
  game.player.grounded = false;
  for (let i = 0; i < 30; i++) {
    game.update(0.016);
    if (game.player.grounded) break;
  }
  assert.equal(game.player.grounded, true);
  assert.ok(game.player.squashX > 1.1, 'Heavy landing should produce horizontal squash');
  assert.ok(game.player.snowPuffs.some((p) => p.active), 'Landing should emit snow puffs');
  game.sound.stopMusic();
});

test('2. Pause and resume preserve player state, score, music, and clear held inputs', () => {
  const game = new Game(createMockCanvas());
  game.resize();
  game.setLevel(1);
  game.setState('playing');

  game.handleKey('ArrowRight', true);
  for (let i = 0; i < 20; i++) game.update(0.016);

  const savedX = game.player.x;
  const savedTime = game.levelTime;
  const savedScore = game.score;

  game.pause();
  assert.equal(game.state, 'paused');
  assert.equal(game.input.right, false, 'Pause must clear held movement inputs');
  assert.equal(game.sound.musicPlaying, true);
  assert.equal(game.sound.musicPaused, true);

  // Simulation updates while paused should not advance position or levelTime
  for (let i = 0; i < 20; i++) game.update(0.016);
  assert.equal(game.player.x, savedX);
  assert.equal(game.levelTime, savedTime);

  game.resume();
  assert.equal(game.state, 'playing');
  assert.equal(game.player.x, savedX);
  assert.equal(game.score, savedScore);
  assert.equal(game.sound.musicPlaying, true);
  assert.equal(game.sound.musicPaused, false);

  game.sound.stopMusic();
});

test('3. Independent SFX and Music mute controls do not reset music track state', () => {
  const game = new Game(createMockCanvas());
  game.setLevel(2);
  game.setState('playing');

  assert.equal(game.sound.sfxMuted, false);
  assert.equal(game.sound.musicMuted, false);
  assert.equal(game.sound.currentMusicLevel, 2);

  assert.equal(game.sound.toggleSfxMute(), true);
  assert.equal(game.sound.musicMuted, false);

  assert.equal(game.sound.toggleMusicMute(), true);
  assert.equal(game.sound.musicPlaying, true);
  assert.equal(game.sound.currentMusicLevel, 2);

  // Calling startMusic again for the same level must not reset step or restart unexpectedly
  game.sound.musicStep = 5;
  game.sound.startMusic(2);
  assert.equal(game.sound.musicStep, 5);

  game.sound.stopMusic();
});

test('4. Progressive sentry AI warns before attacking and respects Safe Corridor protection', () => {
  // Verify progressive difficulty across all 3 levels
  assert.ok(LEVELS[0].sentryConfig.detectRange < LEVELS[1].sentryConfig.detectRange);
  assert.ok(LEVELS[1].sentryConfig.detectRange < LEVELS[2].sentryConfig.detectRange);
  assert.ok(LEVELS[0].sentryConfig.warningDuration > LEVELS[1].sentryConfig.warningDuration);
  assert.ok(LEVELS[1].sentryConfig.warningDuration > LEVELS[2].sentryConfig.warningDuration);

  const game = new Game(createMockCanvas());
  game.resize();
  game.setLevel(1);
  game.setState('playing');

  const sentry = game.sentryStates[0];
  const mid = game.level.platforms.find((p) => p.id === 's1-mid');

  // Position player in front of sentry (exposed, outside Safe Corridor)
  game.player.x = sentry.x + sentry.dir * 55;
  game.player.y = mid.y;
  game.player.prevY = mid.y;
  game.player.grounded = true;

  game.update(0.016);
  assert.equal(sentry.mode, 'warning', 'Sentry should enter warning state before attacking');
  assert.equal(game.player.lives, 5, 'Warning phase should give player reaction time before damage');

  // Activating Safe Corridor during warning cancels attack and protects player
  game.player.x = game.prismStates[0].x;
  game.handleKey('KeyE', true);
  assert.equal(game.prismStates[0].aligned, true);

  game.player.x = sentry.x + sentry.dir * 20;
  game.update(0.016);
  assert.equal(game.player.inSafeCorridor, true);
  assert.equal(sentry.mode, 'patrol', 'Safe Corridor should cancel sentry alert and shield player');
  assert.equal(game.player.lives, 5);

  game.sound.stopMusic();
});

test('5. Difficulty reductions are applied across all 3 levels (5 lives, checkpoints, slower hazards/wind)', () => {
  const game = new Game(createMockCanvas());
  assert.equal(game.player.maxLives, 5);
  assert.equal(game.player.lives, 5);

  for (const lvl of LEVELS) {
    const checkpoints = lvl.platforms.filter((p) => p.checkpoint);
    assert.ok(checkpoints.length >= 2, `Level ${lvl.id} should have at least 2 checkpoints`);
    assert.ok(lvl.windForceMax <= 55, `Level ${lvl.id} wind should be reduced`);
    for (const s of lvl.sentries) {
      assert.ok(s.speed <= 0.8, `Level ${lvl.id} sentry speed should be reduced`);
    }
    for (const mp of lvl.movingPlatforms) {
      assert.ok(mp.speed <= 0.7, `Level ${lvl.id} moving platform speed should be reduced`);
    }
  }
});
