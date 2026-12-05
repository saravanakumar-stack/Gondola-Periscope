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

const { LEVELS, createProgressStore } = await import('../js/levels.js');
const { Game } = await import('../js/game.js');

/**
 * Helper to step simulation frames until a predicate returns true or maxSteps expires.
 */
function stepUntil(game, maxSteps, fn, dt = 0.016) {
  for (let i = 0; i < maxSteps; i++) {
    game.update(dt);
    if (fn()) return true;
  }
  return false;
}

test('1. Prism rotation reveals/hides safe corridor and shields from sentry collisions', () => {
  const game = new Game(createMockCanvas());
  game.resize();
  game.setLevel(1);
  game.setState('playing');

  const prism = game.prismStates[0];
  assert.equal(prism.aligned, false);
  assert.equal(game.exitGateUnlocked, false);

  // Move player right next to Prism 1 on s1-mid
  game.player.x = prism.x;
  game.player.y = 430;
  game.player.prevX = prism.x;
  game.player.prevY = 430;
  game.player.grounded = true;

  assert.equal(game.isPlayerInSafeCorridor(), false);

  // Rotate Prism 1 once (from index 3 -> 0 = aligned!)
  game.handleKey('KeyE', true);
  assert.equal(prism.aligned, true);
  assert.equal(game.exitGateUnlocked, true);

  // Step inside Safe Corridor right over Sentry 1
  const sentry = game.level.sentries[0];
  const mid = game.level.platforms.find((p) => p.id === 's1-mid');
  const sentryX = mid.x + 26 + (0.5 + 0.5 * Math.sin(game.elapsed * sentry.speed + sentry.phase)) * (mid.w - 52);
  game.player.x = sentryX;
  game.player.y = mid.y;
  game.update(0.016);

  assert.equal(game.player.inSafeCorridor, true);
  assert.equal(game.player.lives, 5, 'Active Safe Corridor must shield player from sentry damage');

  // Rotate Prism 1 away from aligned angle -> Safe Corridor hides
  game.player.x = prism.x;
  game.handleKey('KeyE', true);
  assert.equal(prism.aligned, false);
  assert.equal(game.isPlayerInSafeCorridor(), false);
  assert.equal(game.exitGateUnlocked, false);
});

test('2. Every third prism activation reverses adjacent conveyor and physically moves player', () => {
  const game = new Game(createMockCanvas());
  game.resize();
  game.setLevel(2);
  game.setState('playing');

  const prismA = game.prismStates[0];
  const convWest = game.conveyorStates.find((c) => c.id === 'c2-west');
  assert.equal(convWest.dir, -1);

  game.player.x = prismA.x;
  game.player.y = 445;
  game.player.prevX = prismA.x;
  game.player.prevY = 445;
  game.player.grounded = true;

  // 1st activation: not reversed yet
  game.handleKey('KeyE', true);
  assert.equal(prismA.activationCount, 1);
  assert.equal(convWest.dir, -1);

  // 2nd activation: not reversed yet
  game.handleKey('KeyE', true);
  assert.equal(prismA.activationCount, 2);
  assert.equal(convWest.dir, -1);

  // 3rd activation: reverses conveyor direction (-1 -> +1) and aligns prism (1->2->3->0)!
  game.handleKey('KeyE', true);
  assert.equal(prismA.activationCount, 3);
  assert.equal(convWest.dir, 1);
  assert.equal(prismA.aligned, true);

  // Place player onto reversed conveyor and verify rightward belt motion
  game.player.x = convWest.x + 40;
  game.player.y = 445;
  game.player.prevX = game.player.x;
  game.player.prevY = 445;
  game.player.vx = 0;
  game.player.grounded = true;

  const startX = game.player.x;
  for (let i = 0; i < 20; i++) {
    game.update(0.016);
  }
  assert.ok(game.player.x > startX + 20, `Reversed conveyor should carry player rightward (${game.player.x} vs ${startX})`);
});

test('3. Static barriers block horizontally, spikes damage player, and moving lifts carry player', () => {
  const game = new Game(createMockCanvas());
  game.resize();
  game.setLevel(1);
  game.setState('playing');

  // Test solid barrier blocking
  const crate = game.level.obstacles.find((o) => o.id === 'o1-crate');
  game.player.x = crate.x - 16;
  game.player.y = 520;
  game.player.prevX = game.player.x;
  game.player.prevY = 520;
  game.player.grounded = true;

  game.handleKey('ArrowRight', true);
  for (let i = 0; i < 20; i++) {
    game.update(0.016);
  }
  game.handleKey('ArrowRight', false);
  assert.ok(game.player.x <= crate.x - game.player.width * 0.5 + 1, 'Barrier should block horizontal passage');

  // Test spike obstacle damage
  const spikes = game.level.obstacles.find((o) => o.id === 'o1-spikes');
  game.player.x = spikes.x + spikes.w * 0.5;
  game.player.y = 440;
  game.player.prevY = 440;
  game.update(0.016);
  assert.equal(game.player.lives, 4);

  // Test moving platform carry on Level 2
  game.setLevel(2);
  game.setState('playing');
  const lift = game.movingPlatformStates[0];
  game.player.x = lift.x + lift.w * 0.5;
  game.player.y = lift.y - 2;
  game.player.prevY = lift.y - 2;
  stepUntil(game, 10, () => game.player.ridingMovingId === lift.id);

  const liftStartX = game.player.x;
  for (let i = 0; i < 35; i++) {
    game.update(0.016);
  }
  assert.equal(game.player.ridingMovingId, lift.id);
  assert.ok(Math.abs(game.player.x - liftStartX) > 8, 'Moving lift should carry player');
});

test('4. Pickups, checkpoints, score, and begin-to-end completion work across all 3 levels', () => {
  for (const lvl of LEVELS) {
    const game = new Game(createMockCanvas());
    game.resize();
    game.setLevel(lvl.id);
    game.setState('playing');

    assert.equal(game.exitGateUnlocked, false, `Level ${lvl.id} exit gate should start locked`);

    // 1. Verify tutorial / spawn starts cleanly and pickup collection scores +100
    const firstPickup = game.pickupStates[0];
    game.player.x = firstPickup.x;
    game.player.y = firstPickup.y;
    game.player.prevY = firstPickup.y;
    game.update(0.016);
    assert.equal(firstPickup.collected, true);
    assert.ok(game.score >= 100);

    // 2. Verify checkpoint platform updates respawnPoint and grants checkpoint bonus
    const cp = lvl.platforms.find((p) => p.checkpoint);
    assert.ok(cp, `Level ${lvl.id} should have a checkpoint platform`);
    game.player.x = cp.x + cp.w * 0.5;
    game.player.y = cp.y - 4;
    game.player.prevY = cp.y - 4;
    const landedCp = stepUntil(game, 12, () => game.player.grounded && game.player.y === cp.y);
    assert.equal(landedCp, true, `Level ${lvl.id} player should land on checkpoint`);
    assert.equal(game.player.respawnPoint.y, cp.y);

    // 3. Align all required prisms in the level
    for (const prism of game.prismStates) {
      game.player.x = prism.x;
      game.player.y = prism.y + 36;
      game.player.prevY = game.player.y;
      game.player.grounded = true;
      let guard = 0;
      while (!prism.aligned && guard < 6) {
        game.handleKey('KeyE', true);
        guard++;
      }
      assert.equal(prism.aligned, true, `Prism ${prism.id} should align`);
    }

    assert.equal(game.exitGateUnlocked, true, `Level ${lvl.id} exit gate should unlock once prisms align`);

    // 4. Traverse onto goal platform and walk into unlocked Exit Gate
    const goalPlat = lvl.platforms.find((p) => p.kind === 'goal');
    game.player.x = lvl.exitGate.x - 40;
    game.player.y = goalPlat.y;
    game.player.prevY = goalPlat.y;
    game.player.grounded = true;

    game.handleKey('ArrowRight', true);
    const completed = stepUntil(game, 80, () => game.state === 'levelcomplete');
    game.handleKey('ArrowRight', false);

    assert.equal(completed, true, `Level ${lvl.id} should complete when entering unlocked Exit Gate`);
    assert.ok(game.score > 400, `Level ${lvl.id} completion should award progress + completion score`);
  }
});

test('5. Level progression unlocks sequentially (1 -> 2 -> 3) and persists locally', () => {
  const memory = new Map();
  const mockStorage = {
    getItem: (k) => memory.get(k) ?? null,
    setItem: (k, v) => memory.set(k, v)
  };

  const store = createProgressStore(mockStorage);
  assert.equal(store.getUnlockedLevel(), 1);
  assert.equal(store.isLevelUnlocked(1), true);
  assert.equal(store.isLevelUnlocked(2), false);
  assert.equal(store.isLevelUnlocked(3), false);

  store.completeLevel(1, 950);
  assert.equal(store.getUnlockedLevel(), 2);
  assert.equal(store.isLevelUnlocked(2), true);
  assert.equal(store.isLevelUnlocked(3), false);
  assert.equal(store.getBestScore(1), 950);

  store.completeLevel(2, 1240);
  assert.equal(store.getUnlockedLevel(), 3);
  assert.equal(store.isLevelUnlocked(3), true);

  store.completeLevel(3, 1580);
  assert.equal(store.getUnlockedLevel(), 3);
  assert.equal(store.getTotalBestScore(), 950 + 1240 + 1580);

  // Verify reload from storage preserves progress
  const reloaded = createProgressStore(mockStorage);
  assert.equal(reloaded.getUnlockedLevel(), 3);
  assert.equal(reloaded.getTotalBestScore(), 3770);
});
