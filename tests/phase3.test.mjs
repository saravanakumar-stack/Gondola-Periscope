import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = { devicePixelRatio: 2, innerWidth: 1280, innerHeight: 720 };
globalThis.performance = { now: () => 1000 };
globalThis.requestAnimationFrame = () => 1;
globalThis.cancelAnimationFrame = () => {};

const noop = () => {};
const grad = { addColorStop: noop };

function createViewportCanvas(width, height, dpr = 2) {
  globalThis.window.devicePixelRatio = dpr;
  globalThis.window.innerWidth = width;
  globalThis.window.innerHeight = height;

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
    getBoundingClientRect: () => ({ width, height })
  };
}

const { LEVELS } = await import('../js/levels.js');
const { Game } = await import('../js/game.js');

test('1. Three distinct visual themes (sunrise, storm, aurora) render across desktop & mobile sizes', () => {
  assert.deepEqual(
    LEVELS.map((l) => l.themeType),
    ['sunrise', 'storm', 'aurora']
  );

  const viewports = [
    { width: 1920, height: 1080, dpr: 1 },
    { width: 1280, height: 720, dpr: 2 },
    { width: 390, height: 844, dpr: 2 }
  ];

  for (const vp of viewports) {
    const canvas = createViewportCanvas(vp.width, vp.height, vp.dpr);
    const game = new Game(canvas);
    game.resize();

    assert.equal(canvas.width, vp.width * vp.dpr);
    assert.equal(canvas.height, vp.height * vp.dpr);

    for (const lvl of LEVELS) {
      game.setLevel(lvl.id);
      game.setState('menu');
      game.update(0.016);
      game.render();

      game.setState('playing');
      game.update(0.016);
      game.render();
    }
  }
});

test('2. Player idle, run, snow puffs, jump/fall squash-stretch, and gondola animations advance', () => {
  const canvas = createViewportCanvas(1280, 720, 1);
  const game = new Game(canvas);
  game.resize();
  game.setLevel(1);
  game.setState('playing');

  // Settle on starting station and verify idle animation advances
  for (let i = 0; i < 10; i++) {
    game.update(0.016);
  }
  assert.ok(game.player.idlePhase > 0, 'Idle phase should advance while standing still');

  // Run rightward and verify walkCycle + snowPuffs spawn
  game.handleKey('ArrowRight', true);
  let sawActivePuff = false;
  for (let i = 0; i < 30; i++) {
    game.update(0.016);
    if (game.player.snowPuffs.some((p) => p.active)) {
      sawActivePuff = true;
    }
  }
  assert.ok(game.player.walkCycle > 0, 'Walk cycle should advance while running');
  assert.ok(sawActivePuff, 'Running on snow should emit snow puffs');

  // Jump and verify stretch & gondola pulley rotation
  game.handleKey('Space', true);
  game.update(0.016);
  assert.ok(game.player.squashY > 1.05, 'Jumping should apply vertical stretch');
  assert.ok(game.gondola.wheelRotation !== 0, 'Gondola pulleys should rotate');

  game.handleKey('Space', false);
  game.handleKey('ArrowRight', false);
});

test('3. Smooth camera transition follows player across long mountain levels', () => {
  const canvas = createViewportCanvas(1280, 720, 1);
  const game = new Game(canvas);
  game.resize();
  game.setLevel(3);
  game.setState('playing');

  const initialCameraX = game.cameraX;
  game.player.x = 1800;
  for (let i = 0; i < 30; i++) {
    game.update(0.016);
    game.render();
  }

  assert.ok(game.cameraX > initialCameraX + 400, `Camera should pan smoothly rightward, got ${game.cameraX}`);
});

test('4. Rendering performance remains fast across 180 frames (60fps budget)', () => {
  const canvas = createViewportCanvas(1280, 720, 2);
  const game = new Game(canvas);
  game.resize();

  const t0 = Date.now();
  for (const lvl of LEVELS) {
    game.setLevel(lvl.id);
    game.setState('playing');
    for (let f = 0; f < 60; f++) {
      game.update(0.016);
      game.render();
    }
  }
  const elapsedMs = Date.now() - t0;
  assert.ok(elapsedMs < 1500, `180 update+render frames took too long: ${elapsedMs}ms`);
});
