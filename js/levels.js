/**
 * Level registry and physical platform / cableway / hazard layouts for the
 * three playable stages of Gondola Periscope.
 * All spatial coordinates use the virtual 720p world height (WORLD_HEIGHT = 720).
 */

export const WORLD_HEIGHT = 720;

export const LEVELS = [
  {
    id: 1,
    code: '01',
    name: 'Snowy Mountain Station',
    subtitle: 'Alpine departure platforms and clear cableways',
    worldWidth: 2300,
    skyPalette: ['#0b1f38', '#224970', '#84b7d9'],
    mountainFar: '#163452',
    mountainNear: '#0f253d',
    snowTint: '#eef8ff',
    platformColor: '#2c3e52',
    accentColor: '#ffcf6e',
    glowColor: '#5ce8ff',
    sentryColor: '#ff7e67',
    moonColor: '#f5fbff',
    cableSwayAmp: 6,
    cableSwaySpeed: 1.35,
    crosswindStrength: 0.75,
    windForceMax: 42,
    snowDensity: 46,
    prismSpeed: 0.9,
    spawn: { x: 140, y: 460 },
    cableway: {
      xStart: 1050,
      xEnd: 1590,
      yAnchor: 270,
      travelSpeed: 115,
      pauseDuration: 0.9
    },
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
    ]
  },
  {
    id: 2,
    code: '02',
    name: 'Stormy Cable Crossing',
    subtitle: 'High-gale suspension spans and sweeping prisms',
    worldWidth: 2600,
    skyPalette: ['#071320', '#16324a', '#3d5f75'],
    mountainFar: '#122a3d',
    mountainNear: '#0b1c2b',
    snowTint: '#d6ecfa',
    platformColor: '#253747',
    accentColor: '#6ef2d6',
    glowColor: '#8cf7ff',
    sentryColor: '#ff9654',
    moonColor: '#cce8f7',
    cableSwayAmp: 12,
    cableSwaySpeed: 2.0,
    crosswindStrength: 1.8,
    windForceMax: 85,
    snowDensity: 78,
    prismSpeed: 1.35,
    spawn: { x: 135, y: 460 },
    cableway: {
      xStart: 590,
      xEnd: 1190,
      yAnchor: 280,
      travelSpeed: 135,
      pauseDuration: 0.75
    },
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
    ]
  },
  {
    id: 3,
    code: '03',
    name: 'Frozen Summit Challenge',
    subtitle: 'Glacial peaks, intense crosswinds, and summit sentries',
    worldWidth: 2850,
    skyPalette: ['#040b18', '#11294a', '#2d5c7f'],
    mountainFar: '#102442',
    mountainNear: '#081529',
    snowTint: '#e2f4ff',
    platformColor: '#21364f',
    accentColor: '#ff9e75',
    glowColor: '#72d6ff',
    sentryColor: '#ff5d73',
    moonColor: '#e8f4ff',
    cableSwayAmp: 14.5,
    cableSwaySpeed: 2.35,
    crosswindStrength: 2.4,
    windForceMax: 112,
    snowDensity: 92,
    prismSpeed: 1.65,
    spawn: { x: 130, y: 475 },
    cableway: {
      xStart: 890,
      xEnd: 1580,
      yAnchor: 255,
      travelSpeed: 150,
      pauseDuration: 0.65
    },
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
