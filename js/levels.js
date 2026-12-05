/**
 * Level registry, visual themes, and complete playable Phase 4 layouts
 * (platforms, moving lifts, conveyors, prism stalks with safe corridors,
 * static obstacles, pickups, patrolling sentries, and exit gates).
 * All spatial coordinates use the virtual 720p world height (WORLD_HEIGHT = 720).
 */

export const WORLD_HEIGHT = 720;

export const PRISM_ANGLES = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5];

export const LEVELS = [
  {
    id: 1,
    code: '01',
    name: 'Snowy Mountain Station',
    subtitle: 'Warm sunrise over peaceful blue-white alpine peaks',
    difficulty: 'Beginner',
    themeType: 'sunrise',
    sentryConfig: { detectRange: 85, warningDuration: 1.1, attackDuration: 0.3, attackRadius: 36 },
    worldWidth: 2450,
    skyPalette: ['#173156', '#3f6e9c', '#d48d75', '#ffd89e'],
    sunColor: '#ffe7b3',
    sunGlow: 'rgba(255, 200, 128, 0.36)',
    mountainFar: '#3d638c',
    mountainMid: '#24456b',
    mountainNear: '#152d4a',
    mountainLit: '#79a5cf',
    snowTint: '#f2f9ff',
    snowShadow: '#b7d7f0',
    rockDark: '#16293d',
    rockLight: '#284563',
    platformColor: '#2c445c',
    fogColor: 'rgba(220, 238, 255, 0.22)',
    accentColor: '#ffcf6e',
    glowColor: '#5ce8ff',
    sentryColor: '#ff7e67',
    moonColor: '#fff2cc',
    cableSwayAmp: 4,
    cableSwaySpeed: 1.15,
    crosswindStrength: 0.375,
    windForceMax: 21,
    snowDensity: 56,
    prismSpeed: 0.9,
    hasStormClouds: false,
    hasAurora: false,
    spawn: { x: 130, y: 460 },
    cableway: {
      xStart: 1150,
      xEnd: 1650,
      yAnchor: 270,
      travelSpeed: 95,
      pauseDuration: 1.3
    },
    bgCableway: { yStart: 205, yEnd: 175, speed: 48 },
    tutorialHints: [
      { xMin: 0, xMax: 440, text: 'Tutorial: Use A/D or Arrows to walk, and Space/W/Up to jump over snow barriers.' },
      { xMin: 440, xMax: 840, text: 'Tutorial: Collect ice shards ahead and reach the Checkpoint station.' },
      { xMin: 840, xMax: 1220, text: 'Tutorial: Press E near the Prism Stalk to project a Safe Corridor past the Sentry!' },
      { xMin: 1220, xMax: 2450, text: 'Tutorial: Ride the aerial Gondola, clear the ice spikes, and enter the Exit Gate.' }
    ],
    platforms: [
      { id: 's1-start', x: 60, y: 520, w: 400, h: 26, kind: 'station' },
      { id: 's1-step', x: 500, y: 475, w: 275, h: 22, kind: 'checkpoint', checkpoint: true },
      { id: 's1-mid', x: 820, y: 430, w: 360, h: 24, kind: 'checkpoint', checkpoint: true },
      { id: 's1-far', x: 1580, y: 440, w: 365, h: 24, kind: 'ledge' },
      { id: 's1-goal', x: 1990, y: 390, w: 360, h: 26, kind: 'goal' }
    ],
    movingPlatforms: [],
    conveyors: [],
    obstacles: [
      { id: 'o1-crate', x: 295, y: 484, w: 36, h: 36, kind: 'barrier' },
      { id: 'o1-spikes', x: 1747, y: 424, w: 28, h: 16, kind: 'spikes' }
    ],
    prisms: [
      {
        id: 'p1-station',
        x: 865,
        y: 394,
        phase: 0.2,
        initialAngleIndex: 3,
        alignedIndex: 0,
        requiredForGate: true,
        linkedConveyors: [],
        corridor: { x: 865, y: 338, w: 315, h: 92 }
      }
    ],
    sentries: [
      { platformId: 's1-mid', speed: 0.51, phase: 0.4 }
    ],
    pickups: [
      { id: 'pk1-1', x: 313, y: 452 },
      { id: 'pk1-2', x: 630, y: 432 },
      { id: 'pk1-3', x: 1020, y: 390 },
      { id: 'pk1-4', x: 1400, y: 325 },
      { id: 'pk1-5', x: 1760, y: 378 }
    ],
    exitGate: { x: 2230, y: 312, w: 54, h: 78 },
    decorations: [
      { type: 'pine', x: 240, y: 520, scale: 1.0 },
      { type: 'sign', x: 395, y: 520, dir: 1 },
      { type: 'pine', x: 540, y: 470, scale: 0.85 },
      { type: 'pine', x: 695, y: 470, scale: 0.72 },
      { type: 'lantern', x: 836, y: 430 },
      { type: 'pine', x: 1625, y: 440, scale: 0.9 },
      { type: 'lantern', x: 1885, y: 440 }
    ]
  },
  {
    id: 2,
    code: '02',
    name: 'Stormy Cable Crossing',
    subtitle: 'Dark storm clouds, dramatic lighting, and high-gale snowfall',
    difficulty: 'Intermediate',
    themeType: 'storm',
    sentryConfig: { detectRange: 105, warningDuration: 0.85, attackDuration: 0.34, attackRadius: 42 },
    worldWidth: 2800,
    skyPalette: ['#070e19', '#122133', '#273c52', '#445e75'],
    sunColor: '#a6c7e2',
    sunGlow: 'rgba(130, 178, 224, 0.18)',
    mountainFar: '#1b2c3d',
    mountainMid: '#12202e',
    mountainNear: '#091420',
    mountainLit: '#415d78',
    snowTint: '#d8ebf8',
    snowShadow: '#87a8c4',
    rockDark: '#0c1622',
    rockLight: '#1c2f42',
    platformColor: '#243545',
    fogColor: 'rgba(116, 152, 184, 0.24)',
    accentColor: '#6ef2d6',
    glowColor: '#8cf7ff',
    sentryColor: '#ff9654',
    moonColor: '#cce2f2',
    cableSwayAmp: 7.5,
    cableSwaySpeed: 1.6,
    crosswindStrength: 0.9,
    windForceMax: 42,
    snowDensity: 92,
    prismSpeed: 1.35,
    hasStormClouds: true,
    hasAurora: false,
    spawn: { x: 130, y: 460 },
    cableway: {
      xStart: 640,
      xEnd: 1210,
      yAnchor: 280,
      travelSpeed: 110,
      pauseDuration: 1.15
    },
    bgCableway: { yStart: 195, yEnd: 230, speed: 64 },
    tutorialHints: [
      { xMin: 1120, xMax: 1550, text: 'Storm Tip: Every 3rd Prism activation reverses adjacent Conveyor belts!' }
    ],
    platforms: [
      { id: 's2-start', x: 60, y: 520, w: 315, h: 26, kind: 'station' },
      { id: 's2-crag', x: 415, y: 475, w: 265, h: 22, kind: 'checkpoint', checkpoint: true },
      { id: 's2-mid', x: 1140, y: 445, w: 390, h: 24, kind: 'checkpoint', checkpoint: true },
      { id: 's2-upper', x: 1900, y: 410, w: 405, h: 24, kind: 'checkpoint', checkpoint: true },
      { id: 's2-goal', x: 2350, y: 365, w: 360, h: 26, kind: 'goal' }
    ],
    movingPlatforms: [
      { id: 'm2-lift', xStart: 1575, xEnd: 1755, yStart: 425, yEnd: 385, w: 145, h: 18, speed: 0.585, phase: 0 }
    ],
    conveyors: [
      { id: 'c2-west', x: 1255, y: 437, w: 240, h: 10, dir: -1, speed: 85 },
      { id: 'c2-east', x: 2020, y: 402, w: 220, h: 10, dir: -1, speed: 90 }
    ],
    obstacles: [
      { id: 'o2-bar1', x: 545, y: 441, w: 32, h: 34, kind: 'barrier' },
      { id: 'o2-sp1', x: 2446, y: 349, w: 26, h: 16, kind: 'spikes' }
    ],
    prisms: [
      {
        id: 'p2-a',
        x: 1190,
        y: 409,
        phase: 0.7,
        initialAngleIndex: 1,
        alignedIndex: 0,
        requiredForGate: true,
        linkedConveyors: ['c2-west'],
        corridor: { x: 1195, y: 348, w: 325, h: 97 }
      },
      {
        id: 'p2-b',
        x: 1950,
        y: 374,
        phase: 2.1,
        initialAngleIndex: 1,
        alignedIndex: 0,
        requiredForGate: true,
        linkedConveyors: ['c2-east'],
        corridor: { x: 1955, y: 313, w: 315, h: 97 }
      }
    ],
    sentries: [
      { platformId: 's2-mid', speed: 0.63, phase: 0.3 },
      { platformId: 's2-upper', speed: 0.69, phase: 1.6 }
    ],
    pickups: [
      { id: 'pk2-1', x: 475, y: 426 },
      { id: 'pk2-2', x: 925, y: 335 },
      { id: 'pk2-3', x: 1365, y: 402 },
      { id: 'pk2-4', x: 1715, y: 338 },
      { id: 'pk2-5', x: 2125, y: 368 },
      { id: 'pk2-6', x: 2458, y: 308 }
    ],
    exitGate: { x: 2585, y: 287, w: 54, h: 78 },
    decorations: [
      { type: 'lantern', x: 325, y: 520 },
      { type: 'pine', x: 460, y: 465, scale: 0.8 },
      { type: 'sign', x: 615, y: 465, dir: 1 },
      { type: 'lantern', x: 1160, y: 445 },
      { type: 'pine', x: 1930, y: 410, scale: 0.85 },
      { type: 'lantern', x: 2245, y: 410 }
    ]
  },
  {
    id: 3,
    code: '03',
    name: 'Frozen Summit Challenge',
    subtitle: 'Frozen cliffs, icy blue lighting, and glowing arctic aurora',
    difficulty: 'Expert',
    themeType: 'aurora',
    sentryConfig: { detectRange: 130, warningDuration: 0.65, attackDuration: 0.36, attackRadius: 48 },
    worldWidth: 3150,
    skyPalette: ['#030816', '#0a1f3d', '#153b63', '#245d82'],
    sunColor: '#d9f4ff',
    sunGlow: 'rgba(114, 214, 255, 0.25)',
    mountainFar: '#16355c',
    mountainMid: '#0e2442',
    mountainNear: '#071429',
    mountainLit: '#54a4d4',
    snowTint: '#e6f6ff',
    snowShadow: '#85bfe6',
    rockDark: '#0a1a33',
    rockLight: '#1c3f6b',
    platformColor: '#1d3757',
    fogColor: 'rgba(104, 212, 255, 0.18)',
    accentColor: '#ff9e75',
    glowColor: '#72f0ff',
    sentryColor: '#ff5d73',
    moonColor: '#e8f7ff',
    cableSwayAmp: 9,
    cableSwaySpeed: 1.85,
    crosswindStrength: 1.175,
    windForceMax: 52,
    snowDensity: 104,
    prismSpeed: 1.65,
    hasStormClouds: false,
    hasAurora: true,
    spawn: { x: 130, y: 475 },
    cableway: {
      xStart: 955,
      xEnd: 1615,
      yAnchor: 255,
      travelSpeed: 120,
      pauseDuration: 1.05
    },
    bgCableway: { yStart: 180, yEnd: 150, speed: 58 },
    tutorialHints: [],
    platforms: [
      { id: 's3-start', x: 60, y: 535, w: 300, h: 26, kind: 'station' },
      { id: 's3-ice-a', x: 405, y: 480, w: 220, h: 22, kind: 'ledge' },
      { id: 's3-ice-b', x: 675, y: 425, w: 315, h: 22, kind: 'checkpoint', checkpoint: true },
      { id: 's3-mid', x: 1540, y: 425, w: 410, h: 24, kind: 'checkpoint', checkpoint: true },
      { id: 's3-ridge', x: 2285, y: 340, w: 405, h: 24, kind: 'checkpoint', checkpoint: true },
      { id: 's3-goal', x: 2740, y: 290, w: 350, h: 26, kind: 'goal' }
    ],
    movingPlatforms: [
      { id: 'm3-a', xStart: 1990, xEnd: 2135, yStart: 405, yEnd: 355, w: 140, h: 18, speed: 0.68, phase: 0 }
    ],
    conveyors: [
      { id: 'c3-mid', x: 1665, y: 417, w: 240, h: 10, dir: -1, speed: 95 },
      { id: 'c3-summit', x: 2405, y: 332, w: 220, h: 10, dir: -1, speed: 100 }
    ],
    obstacles: [
      { id: 'o3-sp1', x: 494, y: 464, w: 24, h: 16, kind: 'spikes' },
      { id: 'o3-bar1', x: 2795, y: 254, w: 34, h: 36, kind: 'barrier' }
    ],
    prisms: [
      {
        id: 'p3-a',
        x: 720,
        y: 389,
        phase: 0.4,
        initialAngleIndex: 3,
        alignedIndex: 0,
        requiredForGate: true,
        linkedConveyors: [],
        corridor: { x: 725, y: 332, w: 255, h: 93 }
      },
      {
        id: 'p3-b',
        x: 1595,
        y: 389,
        phase: 1.4,
        initialAngleIndex: 1,
        alignedIndex: 0,
        requiredForGate: true,
        linkedConveyors: ['c3-mid'],
        corridor: { x: 1600, y: 328, w: 330, h: 97 }
      },
      {
        id: 'p3-c',
        x: 2335,
        y: 304,
        phase: 2.2,
        initialAngleIndex: 1,
        alignedIndex: 0,
        requiredForGate: true,
        linkedConveyors: ['c3-summit'],
        corridor: { x: 2340, y: 243, w: 315, h: 97 }
      }
    ],
    sentries: [
      { platformId: 's3-ice-b', speed: 0.72, phase: 0.2 },
      { platformId: 's3-mid', speed: 0.78, phase: 1.4 },
      { platformId: 's3-ridge', speed: 0.75, phase: 2.4 }
    ],
    pickups: [
      { id: 'pk3-1', x: 506, y: 412 },
      { id: 'pk3-2', x: 845, y: 368 },
      { id: 'pk3-3', x: 1285, y: 308 },
      { id: 'pk3-4', x: 1785, y: 382 },
      { id: 'pk3-5', x: 2120, y: 310 },
      { id: 'pk3-6', x: 2515, y: 296 },
      { id: 'pk3-7', x: 2812, y: 208 }
    ],
    exitGate: { x: 2965, y: 206, w: 60, h: 84 },
    decorations: [
      { type: 'crystal', x: 295, y: 535, scale: 1.0 },
      { type: 'crystal', x: 438, y: 470, scale: 0.85 },
      { type: 'sign', x: 695, y: 410, dir: 1 },
      { type: 'crystal', x: 1555, y: 425, scale: 1.1 },
      { type: 'lantern', x: 1915, y: 425 },
      { type: 'crystal', x: 2305, y: 340, scale: 0.9 },
      { type: 'crystal', x: 2635, y: 340, scale: 0.95 }
    ]
  }
];

/**
 * Retrieve a level configuration by numeric ID, falling back to Level 1.
 * @param {number} id
 * @returns {typeof LEVELS[number]}
 */
export function getLevelById(id) {
  return LEVELS.find((level) => level.id === id) ?? LEVELS[0];
}

/**
 * Cycle to the next prepared level ID (1 -> 2 -> 3 -> 1).
 * @param {number} currentId
 * @returns {number}
 */
export function getNextLevelId(currentId) {
  const index = LEVELS.findIndex((level) => level.id === currentId);
  const nextIndex = index === -1 ? 0 : (index + 1) % LEVELS.length;
  return LEVELS[nextIndex].id;
}

/**
 * Manage unlocked level progression and best scores in localStorage (with safe fallback).
 * @param {Storage | null} storage
 */
export function createProgressStore(storage = globalThis.localStorage) {
  const STORAGE_KEY = 'gondola_periscope_progress_v1';
  let data = { unlockedLevel: 1, bestScores: {} };

  const load = () => {
    try {
      const raw = storage?.getItem?.(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.unlockedLevel === 'number') {
        data.unlockedLevel = Math.max(1, Math.min(LEVELS.length, Math.floor(parsed.unlockedLevel)));
      }
      if (parsed && parsed.bestScores && typeof parsed.bestScores === 'object') {
        data.bestScores = { ...parsed.bestScores };
      }
    } catch {
      // Fallback safely when storage is unavailable
    }
  };

  const save = () => {
    try {
      storage?.setItem?.(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota/security errors
    }
  };

  load();

  return {
    getUnlockedLevel: () => data.unlockedLevel,
    isLevelUnlocked: (levelId) => levelId >= 1 && levelId <= data.unlockedLevel,
    getBestScore: (levelId) => data.bestScores[levelId] || 0,
    getTotalBestScore: () => LEVELS.reduce((sum, l) => sum + (data.bestScores[l.id] || 0), 0),
    completeLevel: (levelId, score = 0) => {
      const cleanScore = Math.max(0, Math.round(score));
      data.bestScores[levelId] = Math.max(data.bestScores[levelId] || 0, cleanScore);
      if (levelId >= data.unlockedLevel && levelId < LEVELS.length) {
        data.unlockedLevel = levelId + 1;
      }
      save();
      return { ...data };
    },
    reset: () => {
      data = { unlockedLevel: 1, bestScores: {} };
      save();
    }
  };
}
