import { Game } from './game.js';
import { createProgressStore, getLevelById, getNextLevelId } from './levels.js';

/**
 * Bootstrap Gondola Periscope: orchestrates loading progression,
 * main menu level unlocking, live gameplay HUD (lives, score, prisms,
 * safe corridor, wind, tutorial banner), responsive controls, and victory modals.
 */
function reportBootError(message) {
  if (typeof window !== 'undefined' && typeof window.__GP_REPORT_BOOT_ERROR__ === 'function') {
    window.__GP_REPORT_BOOT_ERROR__(message);
    return;
  }
  const statusEl = document.getElementById('loading-status');
  const errorBox = document.getElementById('loading-error');
  const errorMsg = document.getElementById('loading-error-message');
  if (statusEl) statusEl.textContent = 'Startup error';
  if (errorMsg) errorMsg.textContent = message;
  if (errorBox) errorBox.hidden = false;
}

function loadRequiredImage(src, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    let settled = false;
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error(`Timed out loading required asset: ${src}`));
    }, timeoutMs);

    img.onload = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve();
    };

    img.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      reject(new Error(`Failed to load required asset: ${src}`));
    };

    img.src = src;
  });
}

function bootstrap() {
  if (window.location.protocol === 'file:') {
    reportBootError(
      'Blocked by browser CORS policy on file:// URLs. Run run_game.bat or open http://localhost:8000.'
    );
    return;
  }

  window.__GP_BOOTED__ = true;

  const canvas = document.getElementById('game-canvas');
  if (!canvas || !canvas.getContext('2d')) {
    reportBootError('HTML5 2D Canvas is unavailable or #game-canvas could not be initialized.');
    return;
  }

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
  const hudScore = document.getElementById('hud-score');
  const hudPrisms = document.getElementById('hud-prisms');
  const hudCorridor = document.getElementById('hud-corridor');
  const hudWind = document.getElementById('hud-wind');
  const hudBanner = document.getElementById('hud-banner');
  const hudPeriscope = document.getElementById('hud-periscope');
  const hudPause = document.getElementById('hud-pause');
  const hudRestart = document.getElementById('hud-restart');
  const hudMute = document.getElementById('hud-mute');
  const hudMusic = document.getElementById('hud-music');
  const menuButton = document.getElementById('menu-button');

  const touchControls = document.getElementById('touch-controls');
  const touchLeft = document.getElementById('touch-left');
  const touchRight = document.getElementById('touch-right');
  const touchJump = document.getElementById('touch-jump');
  const touchPeriscope = document.getElementById('touch-periscope');

  const pauseOverlay = document.getElementById('pause-overlay');
  const pauseResumeBtn = document.getElementById('pause-resume-btn');
  const pauseRestartBtn = document.getElementById('pause-restart-btn');
  const pauseMenuBtn = document.getElementById('pause-menu-btn');

  const statusOverlay = document.getElementById('status-overlay');
  const statusEyebrow = document.getElementById('status-eyebrow');
  const statusTitle = document.getElementById('status-title');
  const statusMessage = document.getElementById('status-message');
  const statusScore = document.getElementById('status-score');
  const statusPrimaryBtn = document.getElementById('status-primary-btn');
  const statusReplayBtn = document.getElementById('status-replay-btn');
  const statusMenuBtn = document.getElementById('status-menu-btn');

  const progressStore = createProgressStore();
  let selectedLevelId = 1;
  let lastWindLabel = '';
  let lastBannerText = '';

  const renderLives = (lives, maxLives) => {
    hudLives.innerHTML = '';
    for (let i = 0; i < maxLives; i++) {
      const pip = document.createElement('span');
      pip.className = i < lives ? 'life-pip' : 'life-pip is-lost';
      hudLives.appendChild(pip);
    }
  };

  const refreshLevelPills = () => {
    for (const pill of levelPills) {
      const levelId = Number(pill.dataset.level);
      const unlocked = progressStore.isLevelUnlocked(levelId);
      const best = progressStore.getBestScore(levelId);
      const statusEl = pill.querySelector('.level-pill__status');

      pill.disabled = !unlocked;
      pill.classList.toggle('is-locked', !unlocked);
      pill.classList.toggle('is-selected', levelId === selectedLevelId);

      if (statusEl) {
        if (!unlocked) {
          statusEl.textContent = 'Locked';
        } else if (best > 0) {
          statusEl.textContent = `Best ${best}`;
        } else {
          statusEl.textContent = 'Unlocked';
        }
      }
    }
  };

  const setActiveOverlay = (mode, meta = {}) => {
    loadingScreen.classList.toggle('is-active', mode === 'loading');
    loadingScreen.setAttribute('aria-hidden', String(mode !== 'loading'));

    mainMenu.classList.toggle('is-active', mode === 'menu');
    mainMenu.setAttribute('aria-hidden', String(mode !== 'menu'));

    const showHud = mode === 'playing' || mode === 'paused' || mode === 'gameover' || mode === 'levelcomplete';
    hudOverlay.classList.toggle('is-active', showHud);
    hudOverlay.setAttribute('aria-hidden', String(!showHud));

    touchControls.classList.toggle('is-active', mode === 'playing');
    touchControls.setAttribute('aria-hidden', String(mode !== 'playing'));

    if (hudPause) {
      hudPause.classList.toggle('is-active', mode === 'paused');
      hudPause.setAttribute('aria-pressed', String(mode === 'paused'));
      hudPause.textContent = mode === 'paused' ? 'Resume (P)' : 'Pause (P)';
    }

    if (pauseOverlay) {
      pauseOverlay.classList.toggle('is-active', mode === 'paused');
      pauseOverlay.setAttribute('aria-hidden', String(mode !== 'paused'));
      if (mode === 'paused') {
        pauseResumeBtn?.focus();
      }
    }

    if (mode !== 'playing') {
      hudBanner.classList.remove('is-active');
      hudBanner.setAttribute('aria-hidden', 'true');
    }

    const showStatus = mode === 'gameover' || mode === 'levelcomplete';
    statusOverlay.classList.toggle('is-active', showStatus);
    statusOverlay.setAttribute('aria-hidden', String(!showStatus));
    if (showStatus) {
      statusPrimaryBtn?.focus();
    }

    if (mode === 'gameover') {
      const level = getLevelById(selectedLevelId);
      statusEyebrow.textContent = 'SUMMIT RUN INTERRUPTED';
      statusTitle.textContent = 'Out of Lives';
      statusMessage.textContent = `You lost all lives on ${level.name}. Retry from the departure station or return to the menu.`;
      statusScore.textContent = `Run Score: ${meta.score ?? 0}`;
      statusPrimaryBtn.querySelector('.btn-play__label').textContent = 'Retry Level';
      statusReplayBtn.style.display = 'none';
    } else if (mode === 'levelcomplete') {
      const level = getLevelById(selectedLevelId);
      const runScore = meta.score ?? 0;
      progressStore.completeLevel(selectedLevelId, runScore);
      refreshLevelPills();

      if (selectedLevelId === 3) {
        // Final Victory Screen after completing all 3 levels
        statusEyebrow.textContent = 'EXPEDITION COMPLETE';
        statusTitle.textContent = 'Summit Conquered!';
        statusMessage.textContent =
          'You mastered all three alpine cableways, aligned every prism corridor, and reached the Frozen Summit Beacon.';
        statusScore.textContent = `Final Stage Score: ${runScore}  •  Total Best Score: ${progressStore.getTotalBestScore()}`;
        statusPrimaryBtn.querySelector('.btn-play__label').textContent = 'Play From Level 1';
        statusReplayBtn.style.display = 'inline-flex';
      } else {
        statusEyebrow.textContent = 'TRAMWAY CROSSING CLEAR';
        statusTitle.textContent = 'Station Reached!';
        statusMessage.textContent = `Completed ${level.name}. Level ${selectedLevelId + 1} is now unlocked!`;
        statusScore.textContent = `Level Score: ${runScore}`;
        statusPrimaryBtn.querySelector('.btn-play__label').textContent = 'Next Level';
        statusReplayBtn.style.display = 'inline-flex';
      }
    }
  };

  const game = new Game(canvas, {
    onStateChange: (nextState, meta) => {
      setActiveOverlay(nextState, meta);
    },
    onHudChange: (hud) => {
      hudLevelLabel.textContent = `Level ${hud.levelId} — ${hud.levelName}`;
      renderLives(hud.lives, hud.maxLives);
      hudScore.textContent = `Score: ${hud.score}`;
      hudPrisms.textContent = hud.exitGateUnlocked
        ? `Prisms: ${hud.alignedPrisms}/${hud.totalPrisms} (Gate Open)`
        : `Prisms: ${hud.alignedPrisms}/${hud.totalPrisms}`;
      hudPrisms.parentElement?.classList.toggle('is-aligned', hud.exitGateUnlocked);
      hudCorridor.classList.toggle('is-active', Boolean(hud.inSafeCorridor));
      hudCorridor.setAttribute('aria-hidden', String(!hud.inSafeCorridor));
      hudPeriscope.classList.toggle('is-active', hud.periscopeActive);
      hudPeriscope.setAttribute('aria-pressed', String(Boolean(hud.periscopeActive)));
    }
  });

  // Update live wind indicator & tutorial/event banner smoothly on animation frames
  const updateLiveChips = () => {
    if (game.state === 'playing') {
      const speed = Math.round(Math.abs(game.windAccel));
      const dir = game.windAccel >= 8 ? 'East' : game.windAccel <= -8 ? 'West' : 'Calm';
      const nextLabel = dir === 'Calm' ? 'Wind: Calm' : `Wind: ${dir} ${speed}`;
      if (nextLabel !== lastWindLabel) {
        lastWindLabel = nextLabel;
        hudWind.textContent = nextLabel;
      }

      const banner = game.getActiveBannerText();
      if (banner !== lastBannerText) {
        lastBannerText = banner;
        hudBanner.textContent = banner;
        hudBanner.classList.toggle('is-active', Boolean(banner));
        hudBanner.setAttribute('aria-hidden', String(!banner));
      }
    }
    requestAnimationFrame(updateLiveChips);
  };

  const syncLevelUI = (levelId) => {
    selectedLevelId = levelId;
    const level = getLevelById(levelId);
    game.setLevel(levelId);
    refreshLevelPills();
    hudLevelLabel.textContent = `Level ${level.id} — ${level.name}`;
  };

  const setLoadingProgress = (progress, label) => {
    loadingBarFill.style.width = `${progress}%`;
    loadingProgressbar.setAttribute('aria-valuenow', String(progress));
    loadingStatus.textContent = label;
    loadingPercent.textContent = `${progress}%`;
  };

  const startLoadingSequence = async () => {
    setActiveOverlay('loading');
    setLoadingProgress(15, 'Verifying alpine tramway assets...');

    try {
      await loadRequiredImage('assets/images/periscope-emblem.svg');
      setLoadingProgress(45, 'Initializing alpine tramway canvas...');
      await new Promise((resolve) => setTimeout(resolve, 90));

      setLoadingProgress(75, 'Calibrating prism corridors & three mountain levels...');
      await new Promise((resolve) => setTimeout(resolve, 100));

      setLoadingProgress(100, 'Cableway ready. Board the gondola.');
      await new Promise((resolve) => setTimeout(resolve, 120));

      game.setState('menu');
    } catch (err) {
      reportBootError(err?.message || 'Unexpected error while loading Gondola Periscope assets.');
    }
  };

  // Level selection pills on the main menu (only unlocked levels selectable)
  for (const pill of levelPills) {
    pill.addEventListener('click', () => {
      const levelId = Number(pill.dataset.level) || 1;
      if (!progressStore.isLevelUnlocked(levelId)) return;
      syncLevelUI(levelId);
    });
  }

  // Play button starts gameplay on selected level
  playButton.addEventListener('click', () => {
    game.sound.unlock();
    syncLevelUI(selectedLevelId);
    game.setState('playing');
  });

  // HUD controls (blur buttons after click so Space key remains dedicated to jumping)
  hudPeriscope.addEventListener('click', () => {
    if (game.state === 'playing') {
      game.handleKey('KeyE', true);
    }
    hudPeriscope.blur();
  });

  hudPause?.addEventListener('click', () => {
    game.togglePause();
    hudPause.blur();
  });

  hudRestart.addEventListener('click', () => {
    syncLevelUI(selectedLevelId);
    game.setState('playing');
    hudRestart.blur();
  });

  hudMute.addEventListener('click', () => {
    const muted = game.sound.toggleSfxMute();
    hudMute.textContent = muted ? 'SFX: Off' : 'SFX: On';
    hudMute.setAttribute('aria-pressed', String(muted));
    hudMute.blur();
  });

  hudMusic?.addEventListener('click', () => {
    const muted = game.sound.toggleMusicMute();
    hudMusic.textContent = muted ? 'Music: Off' : 'Music: On';
    hudMusic.setAttribute('aria-pressed', String(muted));
    hudMusic.blur();
  });

  const returnToMenu = () => {
    refreshLevelPills();
    game.setState('menu');
  };

  menuButton.addEventListener('click', () => {
    menuButton.blur();
    returnToMenu();
  });
  statusMenuBtn.addEventListener('click', returnToMenu);

  pauseResumeBtn?.addEventListener('click', () => game.resume());
  pauseRestartBtn?.addEventListener('click', () => {
    syncLevelUI(selectedLevelId);
    game.setState('playing');
  });
  pauseMenuBtn?.addEventListener('click', returnToMenu);

  statusReplayBtn.addEventListener('click', () => {
    syncLevelUI(selectedLevelId);
    game.setState('playing');
  });

  statusPrimaryBtn.addEventListener('click', () => {
    if (game.state === 'levelcomplete') {
      const nextId = selectedLevelId === 3 ? 1 : getNextLevelId(selectedLevelId);
      syncLevelUI(nextId);
    } else {
      syncLevelUI(selectedLevelId);
    }
    game.setState('playing');
  });

  window.addEventListener('resize', () => game.resize());
  window.addEventListener('blur', () => game.resetInput());

  window.addEventListener('keydown', (event) => {
    if ((event.code === 'Escape' || event.code === 'KeyP') && (game.state === 'playing' || game.state === 'paused')) {
      event.preventDefault();
      game.togglePause();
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
      button.classList.remove('is-pressed');
      game.handleKey(keyCode, false);
    };

    button.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      button.classList.add('is-pressed');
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

  // Initialize canvas dimensions, unlocked state, animation loop, and boot sequence
  game.resize();
  syncLevelUI(1);
  refreshLevelPills();
  game.startLoop();
  requestAnimationFrame(updateLiveChips);
  startLoadingSequence();
}

function startApp() {
  try {
    bootstrap();
  } catch (err) {
    reportBootError(err?.message || 'Failed to initialize Gondola Periscope.');
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startApp);
  } else {
    startApp();
  }
}
