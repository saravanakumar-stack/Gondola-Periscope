import test from 'node:test';
import assert from 'node:assert/strict';

// Minimal browser globals for headless Canvas engine verification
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

const { LEVELS, WORLD_HEIGHT } = await import('../js/levels.js');
const { Player, Gondola } = await import('../js/player.js');
const { Game } = await import('../js/game.js');

test('1. Player moves smoothly left and right', () => {
  const player = new Player();
  const platforms = [{ id: 'ground', x: 0, y: 500, w: 1200, h: 30, kind: 'station' }];
  player.reset({ x: 400, y: 500 });

  // Settle onto ground
  for (let i = 0; i < 10; i++) {
    player.update(0.016, { left: false, right: false }, platforms, null, 1200, 0);
  }
  assert.equal(player.grounded, true);

  // Move right
  const startX = player.x;
  for (let i = 0; i < 20; i++) {
    player.update(0.016, { left: false, right: true }, platforms, null, 1200, 0);
  }
  assert.ok(player.x > startX + 35, `Expected rightward movement, got x=${player.x}`);
  assert.equal(player.facing, 1);

  // Move left
  const peakX = player.x;
  for (let i = 0; i < 35; i++) {
    player.update(0.016, { left: true, right: false }, platforms, null, 1200, 0);
  }
  assert.ok(player.x < peakX - 40, `Expected leftward movement, got x=${player.x}`);
  assert.equal(player.facing, -1);
});

test('2. Jumping and gravity physics produce clean arc and landing', () => {
  const player = new Player();
  const platforms = [{ id: 'ground', x: 0, y: 500, w: 1200, h: 30, kind: 'station' }];
  player.reset({ x: 300, y: 500 });

  for (let i = 0; i < 5; i++) {
    player.update(0.016, { left: false, right: false }, platforms, null, 1200, 0);
  }
  assert.equal(player.grounded, true);

  player.queueJump();
  player.update(0.016, { left: false, right: false }, platforms, null, 1200, 0);
  assert.equal(player.grounded, false);
  assert.ok(player.vy < -500, `Expected upward jump velocity, got vy=${player.vy}`);

  let minY = player.y;
  for (let i = 0; i < 80; i++) {
    player.update(0.016, { left: false, right: false }, platforms, null, 1200, 0);
    minY = Math.min(minY, player.y);
  }

  assert.ok(minY < 400, `Expected apex well above 500, got minY=${minY}`);
  assert.equal(player.y, 500);
  assert.equal(player.grounded, true);
  assert.equal(player.vy, 0);
});

test('3. Platform landing, side collision, and checkpoint update work properly', () => {
  const player = new Player();
  const platforms = [
    { id: 'base', x: 50, y: 520, w: 300, h: 26, kind: 'station' },
    { id: 'upper', x: 380, y: 440, w: 220, h: 24, kind: 'checkpoint', checkpoint: true }
  ];
  player.reset({ x: 260, y: 520 });

  for (let i = 0; i < 5; i++) {
    player.update(0.016, { left: false, right: false }, platforms, null, 1000, 0);
  }

  // Jump right onto upper checkpoint platform
  player.queueJump();
  let landedCheckpoint = false;
  for (let i = 0; i < 65; i++) {
    const res = player.update(0.016, { left: false, right: true }, platforms, null, 1000, 0);
    if (res.landedPlatform?.id === 'upper') {
      landedCheckpoint = true;
      break;
    }
  }

  assert.ok(landedCheckpoint, 'Player should land cleanly on upper checkpoint platform');
  assert.equal(player.y, 440);
  assert.ok(player.respawnPoint.x >= 380 && player.respawnPoint.y === 440);
});

test('4. Wind force affects airborne player trajectory', () => {
  const noWindPlayer = new Player();
  const windyPlayer = new Player();
  const platforms = [{ id: 'base', x: 0, y: 500, w: 1200, h: 24, kind: 'station' }];

  noWindPlayer.reset({ x: 400, y: 500 });
  windyPlayer.reset({ x: 400, y: 500 });

  for (let i = 0; i < 4; i++) {
    noWindPlayer.update(0.016, { left: false, right: false }, platforms, null, 1200, 0);
    windyPlayer.update(0.016, { left: false, right: false }, platforms, null, 1200, 0);
  }

  noWindPlayer.queueJump();
  windyPlayer.queueJump();

  for (let i = 0; i < 30; i++) {
    noWindPlayer.update(0.016, { left: false, right: false }, platforms, null, 1200, 0);
    windyPlayer.update(0.016, { left: false, right: false }, platforms, null, 1200, 110);
  }

  assert.ok(
    windyPlayer.x > noWindPlayer.x + 10,
    `Expected rightward wind drift (${windyPlayer.x} vs ${noWindPlayer.x})`
  );
});

test('4b. Patrolling sentry collision reduces lives and grants brief invulnerability', () => {
  const canvas = createMockCanvas();
  const game = new Game(canvas);
  game.resize();
  game.setLevel(1);
  game.setState('playing');

  // Position player onto mid-platform right where sentry #0 patrols at elapsed=0
  const mid = game.level.platforms.find((p) => p.id === 's1-mid');
  const sentry = game.level.sentries[0];
  const travelSpan = mid.w - 52;
  const sentryX = mid.x + 26 + (0.5 + 0.5 * Math.sin(sentry.phase)) * travelSpan;

  game.player.x = sentryX;
  game.player.y = mid.y;
  game.player.prevX = sentryX;
  game.player.prevY = mid.y;
  game.player.grounded = true;

  game.update(0.016);
  assert.equal(game.player.lives, 2);
  assert.ok(game.player.invulnTimer > 1.0);

  // Immediate second frame during invulnerability should not double-damage
  game.update(0.016);
  assert.equal(game.player.lives, 2);
});

test('5. Gondola cable suspension, pendulum sway, and deck riding work together', () => {
  const gondola = new Gondola();
  const cableway = { xStart: 400, xEnd: 900, yAnchor: 260, travelSpeed: 120, pauseDuration: 0.2 };
  const getCableY = (x) => 260 + Math.sin(((x - 400) / 500) * Math.PI) * 30;

  gondola.reset(cableway, getCableY);

  let maxSwing = 0;
  for (let i = 0; i < 50; i++) {
    gondola.update(0.02, cableway, getCableY, 1.8, false);
    maxSwing = Math.max(maxSwing, Math.abs(gondola.swingAngle));
  }
  assert.ok(maxSwing > 0.03, `Expected non-trivial cable pendulum sway, got maxSwing=${maxSwing}`);

  const deck = gondola.getDeckSurface();
  const player = new Player();
  player.reset({ x: (deck.left + deck.right) * 0.5, y: deck.top - 5 });

  // Land on moving gondola deck and verify player rides along
  const startPlayerX = player.x;
  for (let i = 0; i < 25; i++) {
    gondola.update(0.02, cableway, getCableY, 0.5, player.ridingGondola);
    player.update(0.02, { left: false, right: false }, [], gondola.getDeckSurface(), 1400, 0);
  }

  assert.equal(player.ridingGondola, true);
  assert.ok(Math.abs(player.x - startPlayerX) > 20, 'Player should be carried by moving gondola');
});

test('6. Falling into chasm respawns at checkpoint and exhausts lives cleanly', () => {
  const canvas = createMockCanvas();
  let lastState = 'loading';
  const game = new Game(canvas, { onStateChange: (s) => { lastState = s; } });
  game.resize();
  game.setLevel(1);
  game.setState('playing');

  assert.equal(game.player.lives, 3);

  // Simulate falling below chasm three times
  for (let lifeLoss = 1; lifeLoss <= 3; lifeLoss++) {
    game.player.y = WORLD_HEIGHT + 120;
    game.update(0.016);

    if (lifeLoss < 3) {
      assert.equal(game.player.lives, 3 - lifeLoss);
      assert.equal(game.player.x, game.level.spawn.x);
      assert.equal(game.player.y, game.level.spawn.y);
      assert.equal(game.state, 'playing');
    } else {
      assert.equal(game.player.lives, 0);
      assert.equal(game.state, 'gameover');
      assert.equal(lastState, 'gameover');
    }
  }
});

test('7. All three level configurations run and render without error', () => {
  const canvas = createMockCanvas();
  const game = new Game(canvas);
  game.resize();

  const expectedNames = [
    'Snowy Mountain Station',
    'Stormy Cable Crossing',
    'Frozen Summit Challenge'
  ];

  assert.equal(LEVELS.length, 3);

  LEVELS.forEach((lvl, index) => {
    assert.equal(lvl.name, expectedNames[index]);
    game.setLevel(lvl.id);
    game.setState('playing');

    game.handleKey('ArrowRight', true);
    game.handleKey('Space', true);
    game.handleKey('KeyE', true);
    for (let i = 0; i < 30; i++) {
      game.update(0.016);
      game.render();
    }
    game.handleKey('Space', false);
    game.handleKey('ArrowRight', false);

    assert.ok(game.player.x > lvl.spawn.x, `Level ${lvl.id} player should advance rightward`);
    assert.equal(game.player.periscopeActive, true);
  });
});
