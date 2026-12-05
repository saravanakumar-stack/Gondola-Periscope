/**
 * Level registry, visual theme definitions, and physical platform / cableway /
 * decoration layouts for the three playable stages of Gondola Periscope.
 * All spatial coordinates use the virtual 720p world height (WORLD_HEIGHT = 720).
 */

export const WORLD_HEIGHT = 720;

export const LEVELS = [
  {
    id: 1,
    code: '01',
    name: 'Snowy Mountain Station',
    subtitle: 'Warm sunrise over peaceful blue-white alpine peaks',
    themeType: 'sunrise',
    worldWidth: 2300,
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
    cableSwayAmp: 6,
    cableSwaySpeed: 1.35,
    crosswindStrength: 0.75,
    windForceMax: 42,
    snowDensity: 56,
    prismSpeed: 0.9,
    hasStormClouds: false,
    hasAurora: false,
    spawn: { x: 140, y: 460 },
    cableway: {
      xStart: 1050,
      xEnd: 1590,
      yAnchor: 270,
      travelSpeed: 115,
      pauseDuration: 0.9
    },
    bgCableway: { yStart: 205, yEnd: 175, speed: 48 },
    platforms: [
      { id: 's1-start', x: 60, y: 520, w: 340, h: 26, kind: 'station' },
      { id: 's1-step', x: 470, y: 470, w: 240, h: 22, kind: 'ledge' },
      { id: 's1-mid', x: 780, y: 430, w: 320, h: 24, kind: 'checkpoint', checkpoint: true },
      { id: 's1-far', x: 1510, y: 440, w: 320, h: 24, kind: 'ledge' },
      { id: 's1-goal', x: 1900, y: 390, w: 310, h: 26, kind: 'goal' }
    ],
    prisms: [
      { x: 1665, y: 404, phase: 0.2 }
    ],
    sentries: [
      { platformId: 's1-mid', speed: 0.85, phase: 0.4 },
      { platformId: 's1-far', speed: 0.95, phase: 1.9 }
    ],
    decorations: [
      { type: 'pine', x: 310, y: 520, scale: 1.0 },
      { type: 'sign', x: 368, y: 520, dir: 1 },
      { type: 'pine', x: 520, y: 470, scale: 0.85 },
      { type: 'pine', x: 655, y: 470, scale: 0.72 },
      { type: 'lantern', x: 825, y: 430 },
      { type: 'pine', x: 1560, y: 440, scale: 0.9 },
      { type: 'lantern', x: 1790, y: 440 }
    ]
  },
  {
    id: 2,
    code: '02',
    name: 'Stormy Cable Crossing',
    subtitle: 'Dark storm clouds, dramatic lighting, and high-gale snowfall',
    themeType: 'storm',
    worldWidth: 2600,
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
    cableSwayAmp: 12,
    cableSwaySpeed: 2.0,
    crosswindStrength: 1.8,
    windForceMax: 85,
    snowDensity: 92,
    prismSpeed: 1.35,
    hasStormClouds: true,
    hasAurora: false,
    spawn: { x: 135, y: 460 },
    cableway: {
      xStart: 590,
      xEnd: 1190,
      yAnchor: 280,
      travelSpeed: 135,
      pauseDuration: 0.75
    },
    bgCableway: { yStart: 195, yEnd: 230, speed: 64 },
    platforms: [
      { id: 's2-start', x: 60, y: 520, w: 290, h: 26, kind: 'station' },
      { id: 's2-crag', x: 420, y: 455, w: 210, h: 22, kind: 'ledge' },
      { id: 's2-mid', x: 1110, y: 445, w: 340, h: 24, kind: 'checkpoint', checkpoint: true },
      { id: 's2-ledge-a', x: 1530, y: 390, w: 210, h: 22, kind: 'ledge' },
      { id: 's2-ledge-b', x: 1820, y: 440, w: 280, h: 24, kind: 'ledge' },
      { id: 's2-goal', x: 2180, y: 375, w: 320, h: 26, kind: 'goal' }
    ],
    prisms: [
      { x: 1200, y: 409, phase: 0.7 },
      { x: 1960, y: 404, phase: 2.1 }
    ],
    sentries: [
      { platformId: 's2-mid', speed: 1.05, phase: 0.3 },
      { platformId: 's2-ledge-b', speed: 1.15, phase: 1.6 }
    ],
    decorations: [
      { type: 'lantern', x: 320, y: 520 },
      { type: 'pine', x: 465, y: 455, scale: 0.8 },
      { type: 'sign', x: 585, y: 455, dir: 1 },
      { type: 'lantern', x: 1145, y: 445 },
      { type: 'pine', x: 1585, y: 390, scale: 0.85 },
      { type: 'lantern', x: 1860, y: 440 }
    ]
  },
  {
    id: 3,
    code: '03',
    name: 'Frozen Summit Challenge',
    subtitle: 'Frozen cliffs, icy blue lighting, and glowing arctic aurora',
    themeType: 'aurora',
    worldWidth: 2850,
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
    cableSwayAmp: 14.5,
    cableSwaySpeed: 2.35,
    crosswindStrength: 2.4,
    windForceMax: 112,
    snowDensity: 104,
    prismSpeed: 1.65,
    hasStormClouds: false,
    hasAurora: true,
    spawn: { x: 130, y: 475 },
    cableway: {
      xStart: 890,
      xEnd: 1580,
      yAnchor: 255,
      travelSpeed: 150,
      pauseDuration: 0.65
    },
    bgCableway: { yStart: 180, yEnd: 150, speed: 58 },
    platforms: [
      { id: 's3-start', x: 60, y: 535, w: 270, h: 26, kind: 'station' },
      { id: 's3-ice-a', x: 400, y: 470, w: 195, h: 22, kind: 'ledge' },
      { id: 's3-ice-b', x: 670, y: 410, w: 260, h: 22, kind: 'ledge' },
      { id: 's3-mid', x: 1510, y: 425, w: 330, h: 24, kind: 'checkpoint', checkpoint: true },
      { id: 's3-climb-a', x: 1920, y: 365, w: 210, h: 22, kind: 'ledge' },
      { id: 's3-climb-b', x: 2200, y: 315, w: 200, h: 22, kind: 'ledge' },
      { id: 's3-goal', x: 2470, y: 275, w: 300, h: 26, kind: 'goal' }
    ],
    prisms: [
      { x: 1675, y: 389, phase: 0.4 },
      { x: 2300, y: 279, phase: 1.9 }
    ],
    sentries: [
      { platformId: 's3-ice-b', speed: 1.15, phase: 0.2 },
      { platformId: 's3-mid', speed: 1.25, phase: 1.4 },
      { platformId: 's3-climb-a', speed: 1.05, phase: 2.6 }
    ],
    decorations: [
      { type: 'crystal', x: 295, y: 535, scale: 1.0 },
      { type: 'crystal', x: 440, y: 470, scale: 0.85 },
      { type: 'sign', x: 705, y: 410, dir: 1 },
      { type: 'crystal', x: 1550, y: 425, scale: 1.1 },
      { type: 'lantern', x: 1800, y: 425 },
      { type: 'crystal', x: 1965, y: 365, scale: 0.9 },
      { type: 'crystal', x: 2240, y: 315, scale: 0.95 }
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
