import { Game } from './game.js';
import { getLevelById, getNextLevelId } from './levels.js';

/**
 * Bootstrap Gondola Periscope: orchestrates loading progression,
 * main menu interactions, live gameplay HUD (lives, wind, periscope),
 * responsive keyboard/mouse/touch controls, and level/respawn modals.
 */
function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const loadingScreen = document.getElementById('loading-screen');
  const loadingBarFill = document.getElementById('loading-bar-fill');
  const loadingProgressbar = document.getElementById('loading-progressbar');
  const loadingStatus = document.getElementById('loading-status');
  const loadingPercent = document.getElementById('loading-percent');

  const mainMenu = document.getElementById('main-menu');
  const playButton = document.getElementById('play-button');
  const levelPills = Array.from(document.querySelectorAll('.level-pill'));

  const hudOverlay = document.getElementById('hud-overlay');
  const hudLevelLabel = document.getElementById('hud-level-label');
  const hudLives = document.getElementById('hud-lives');
  const hudWind = document.getElementById('hud-wind');
  const hudPeriscope = document.getElementById('hud-periscope');
  const hudNextLevel = document.getElementById('hud-next-level');
  const menuButton = document.getElementById('menu-button');

  const touchControls = document.getElementById('touch-controls');
  const touchLeft = document.getElementById('touch-left');
  const touchRight = document.getElementById('touch-right');
  const touchJump = document.getElementById('touch-jump');
  const touchPeriscope = document.getElementById('touch-periscope');

  const statusOverlay = document.getElementById('status-overlay');
  const statusEyebrow = document.getElementById('status-eyebrow');
  const statusTitle = document.getElementById('status-title');
  const statusMessage = document.getElementById('status-message');
  const statusPrimaryBtn = document.getElementById('status-primary-btn');
  const statusMenuBtn = document.getElementById('status-menu-btn');

  let selectedLevelId = 1;
  let lastWindLabel = '';

  const renderLives = (lives, maxLives) => {
    hudLives.innerHTML = '';
    for (let i = 0; i < maxLives; i++) {
      const pip = document.createElement('span');
      pip.className = i < lives ? 'life-pip' : 'life-pip is-lost';
      hudLives.appendChild(pip);
    }
  };

  const setActiveOverlay = (mode) => {
    loadingScreen.classList.toggle('is-active', mode === 'loading');
    loadingScreen.setAttribute('aria-hidden', String(mode !== 'loading'));

    mainMenu.classList.toggle('is-active', mode === 'menu');
    mainMenu.setAttribute('aria-hidden', String(mode !== 'menu'));

    const showHud = mode === 'playing' || mode === 'gameover' || mode === 'levelcomplete';
    hudOverlay.classList.toggle('is-active', showHud);
    hudOverlay.setAttribute('aria-hidden', String(!showHud));

    touchControls.classList.toggle('is-active', mode === 'playing');
    touchControls.setAttribute('aria-hidden', String(mode !== 'playing'));

    const showStatus = mode === 'gameover' || mode === 'levelcomplete';
    statusOverlay.classList.toggle('is-active', showStatus);
    statusOverlay.setAttribute('aria-hidden', String(!showStatus));

    if (mode === 'gameover') {
      const level = getLevelById(selectedLevelId);
      statusEyebrow.textContent = 'SUMMIT RUN INTERRUPTED';
      statusTitle.textContent = 'Out of Lives';
      statusMessage.textContent = `You lost all lives on ${level.name}. Retry from the departure station or return to the menu.`;
      statusPrimaryBtn.querySelector('.btn-play__label').textContent = 'Retry Level';
    } else if (mode === 'levelcomplete') {
      const level = getLevelById(selectedLevelId);
      statusEyebrow.textContent = 'TRAMWAY CROSSING CLEAR';
      statusTitle.textContent = 'Station Reached!';
      statusMessage.textContent = `Successfully crossed ${level.name}. Continue to the next alpine stage.`;
      statusPrimaryBtn.querySelector('.btn-play__label').textContent = 'Next Level';
    }
  };

  const game = new Game(canvas, {
    onStateChange: (nextState) => {
      setActiveOverlay(nextState);
    },
    onHudChange: (hud) => {
      hudLevelLabel.textContent = `Level ${hud.levelId} — ${hud.levelName}`;
      renderLives(hud.lives, hud.maxLives);
      hudPeriscope.classList.toggle('is-active', hud.periscopeActive);
    }
  });

  // Update live wind indicator smoothly on animation frames
  const updateWindChip = () => {
    if (game.state === 'playing') {
      const speed = Math.round(Math.abs(game.windAccel));
      const dir = game.windAccel >= 8 ? 'East' : game.windAccel <= -8 ? 'West' : 'Calm';
      const nextLabel = dir === 'Calm' ? 'Wind: Calm' : `Wind: ${dir} ${speed}`;
      if (nextLabel !== lastWindLabel) {
        lastWindLabel = nextLabel;
        hudWind.textContent = nextLabel;
      }
    }
    requestAnimationFrame(updateWindChip);
  };

  const syncLevelUI = (levelId) => {
    selectedLevelId = levelId;
    const level = getLevelById(levelId);
    game.setLevel(levelId);

    for (const pill of levelPills) {
      const pillLevel = Number(pill.dataset.level);
      pill.classList.toggle('is-selected', pillLevel === levelId);
    }

    hudLevelLabel.textContent = `Level ${level.id} — ${level.name}`;
  };

  const startLoadingSequence = async () => {
    setActiveOverlay('loading');

    const steps = [
      { progress: 25, label: 'Initializing alpine tramway canvas...', delay: 160 },
      { progress: 55, label: 'Calibrating gondola periscope optics...', delay: 190 },
      { progress: 82, label: 'Preparing three mountain levels...', delay: 200 },
      { progress: 100, label: 'Cableway ready. Board the gondola.', delay: 160 }
    ];

    const preloadEmblem = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve();
      img.onerror = () => resolve();
      img.src = 'assets/images/periscope-emblem.svg';
    });

    await preloadEmblem;

    for (const step of steps) {
      loadingBarFill.style.width = `${step.progress}%`;
      loadingProgressbar.setAttribute('aria-valuenow', String(step.progress));
      loadingStatus.textContent = step.label;
      loadingPercent.textContent = `${step.progress}%`;
      await new Promise((resolve) => setTimeout(resolve, step.delay));
    }

    game.setState('menu');
  };

  // Level selection pills on the main menu
  for (const pill of levelPills) {
    pill.addEventListener('click', () => {
      const levelId = Number(pill.dataset.level) || 1;
      syncLevelUI(levelId);
    });
  }

  // Play button starts gameplay on selected level
  playButton.addEventListener('click', () => {
    syncLevelUI(selectedLevelId);
    game.setState('playing');
  });

  // HUD buttons
  hudPeriscope.addEventListener('click', () => {
    if (game.state === 'playing') {
      game.handleKey('KeyE', true);
    }
  });

  hudNextLevel.addEventListener('click', () => {
    syncLevelUI(getNextLevelId(selectedLevelId));
    if (game.state !== 'playing') {
      game.setState('playing');
    }
  });

  const returnToMenu = () => {
    game.setState('menu');
  };

  menuButton.addEventListener('click', returnToMenu);
  statusMenuBtn.addEventListener('click', returnToMenu);

  statusPrimaryBtn.addEventListener('click', () => {
    if (game.state === 'levelcomplete') {
      syncLevelUI(getNextLevelId(selectedLevelId));
    } else {
      syncLevelUI(selectedLevelId);
    }
    game.setState('playing');
  });

  // Responsive viewport resize
  window.addEventListener('resize', () => game.resize());

  // Keyboard controls
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Escape' && game.state === 'playing') {
      returnToMenu();
      return;
    }

    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code) && game.state === 'playing') {
      event.preventDefault();
    }

    game.handleKey(event.code, true);
  });

  window.addEventListener('keyup', (event) => {
    game.handleKey(event.code, false);
  });

  // Responsive hold-button binding for mouse & touch controls
  const bindHoldControl = (button, keyCode) => {
    const release = (e) => {
      e.preventDefault();
      game.handleKey(keyCode, false);
    };

    button.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      game.handleKey(keyCode, true);
    });
    button.addEventListener('pointerup', release);
    button.addEventListener('pointerleave', release);
    button.addEventListener('pointercancel', release);
  };

  bindHoldControl(touchLeft, 'ArrowLeft');
  bindHoldControl(touchRight, 'ArrowRight');
  bindHoldControl(touchJump, 'Space');

  touchPeriscope.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    game.handleKey('KeyE', true);
  });

  // Canvas pointer fallback: tap left/right edges to steer, center to jump
  canvas.addEventListener('pointerdown', (event) => {
    if (game.state !== 'playing') return;
    const rect = canvas.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / Math.max(1, rect.width);
    if (relX < 0.3) {
      game.handleKey('ArrowLeft', true);
    } else if (relX > 0.7) {
      game.handleKey('ArrowRight', true);
    } else {
      game.handleKey('Space', true);
    }
  });

  const clearCanvasPointer = () => {
    game.handleKey('ArrowLeft', false);
    game.handleKey('ArrowRight', false);
    game.handleKey('Space', false);
  };

  canvas.addEventListener('pointerup', clearCanvasPointer);
  canvas.addEventListener('pointercancel', clearCanvasPointer);

  // Initialize canvas dimensions, animation loop, and boot sequence
  game.resize();
  syncLevelUI(1);
  game.startLoop();
  requestAnimationFrame(updateWindChip);
  startLoadingSequence();
}

document.addEventListener('DOMContentLoaded', bootstrap);
