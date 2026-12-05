import { Game } from './game.js';
import { getLevelById, getNextLevelId } from './levels.js';

/**
 * Bootstrap Gondola Periscope: orchestrates loading progression,
 * main menu interactions, responsive canvas sizing, and level transitions.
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
  const hudNextLevel = document.getElementById('hud-next-level');
  const menuButton = document.getElementById('menu-button');

  const game = new Game(canvas);
  let selectedLevelId = 1;

  const setActiveOverlay = (mode) => {
    loadingScreen.classList.toggle('is-active', mode === 'loading');
    loadingScreen.setAttribute('aria-hidden', String(mode !== 'loading'));

    mainMenu.classList.toggle('is-active', mode === 'menu');
    mainMenu.setAttribute('aria-hidden', String(mode !== 'menu'));

    hudOverlay.classList.toggle('is-active', mode === 'playing');
    hudOverlay.setAttribute('aria-hidden', String(mode !== 'playing'));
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
      { progress: 25, label: 'Initializing alpine tramway canvas...', delay: 180 },
      { progress: 55, label: 'Calibrating gondola periscope optics...', delay: 220 },
      { progress: 82, label: 'Preparing three mountain levels...', delay: 240 },
      { progress: 100, label: 'Cableway ready. Board the gondola.', delay: 200 }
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
    setActiveOverlay('menu');
  };

  // Level selection pills on the main menu
  for (const pill of levelPills) {
    pill.addEventListener('click', () => {
      const levelId = Number(pill.dataset.level) || 1;
      syncLevelUI(levelId);
    });
  }

  // Play button launches the selected level preview
  playButton.addEventListener('click', () => {
    syncLevelUI(selectedLevelId);
    game.setState('playing');
    setActiveOverlay('playing');
  });

  // Cycle across the three prepared levels from the HUD
  hudNextLevel.addEventListener('click', () => {
    syncLevelUI(getNextLevelId(selectedLevelId));
  });

  // Return to Main Menu
  const returnToMenu = () => {
    game.setState('menu');
    setActiveOverlay('menu');
  };

  menuButton.addEventListener('click', returnToMenu);

  // Responsive viewport resize
  window.addEventListener('resize', () => game.resize());

  // Keyboard navigation and gameplay preview controls
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Escape' && game.state === 'playing') {
      returnToMenu();
      return;
    }

    if (event.code === 'Space' && game.state === 'playing') {
      event.preventDefault();
    }

    game.handleKey(event.code, true);
  });

  window.addEventListener('keyup', (event) => {
    game.handleKey(event.code, false);
  });

  // Pointer/touch steering support on the canvas
  canvas.addEventListener('pointerdown', (event) => {
    if (game.state !== 'playing') return;
    const rect = canvas.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / Math.max(1, rect.width);
    if (relX < 0.35) {
      game.handleKey('ArrowLeft', true);
    } else if (relX > 0.65) {
      game.handleKey('ArrowRight', true);
    } else {
      game.player.togglePeriscope();
    }
  });

  const clearPointerSteering = () => {
    game.handleKey('ArrowLeft', false);
    game.handleKey('ArrowRight', false);
  };

  canvas.addEventListener('pointerup', clearPointerSteering);
  canvas.addEventListener('pointercancel', clearPointerSteering);

  // Initialize canvas dimensions, animation loop, and boot sequence
  game.resize();
  syncLevelUI(1);
  game.startLoop();
  startLoadingSequence();
}

document.addEventListener('DOMContentLoaded', bootstrap);
