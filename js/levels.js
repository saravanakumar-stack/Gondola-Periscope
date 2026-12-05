/**
 * Level registry and alpine environmental configuration for the three
 * prepared playable stages of Gondola Periscope.
 */

export const LEVELS = [
  {
    id: 1,
    code: '01',
    name: 'Snowy Mountain Station',
    subtitle: 'Alpine departure platforms and clear cableways',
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
    crosswindStrength: 1.0,
    snowDensity: 46,
    prismSpeed: 0.9
  },
  {
    id: 2,
    code: '02',
    name: 'Stormy Cable Crossing',
    subtitle: 'High-gale suspension spans and sweeping prisms',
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
    crosswindStrength: 2.1,
    snowDensity: 78,
    prismSpeed: 1.35
  },
  {
    id: 3,
    code: '03',
    name: 'Frozen Summit Challenge',
    subtitle: 'Glacial peaks, intense crosswinds, and summit sentries',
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
    crosswindStrength: 2.75,
    snowDensity: 92,
    prismSpeed: 1.65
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
