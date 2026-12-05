/**
 * Level registry and visual/environmental configuration for the three
 * prepared playable stages of Gondola Periscope.
 */

export const LEVELS = [
  {
    id: 1,
    code: '01',
    name: 'Twilight Canal',
    subtitle: 'Lantern-lit waterways at dusk',
    skyPalette: ['#0b1d35', '#213e63', '#c8735b'],
    waterPalette: ['#0f4f66', '#082c3d', '#04141f'],
    buildingFar: '#122742',
    buildingNear: '#0b192d',
    accentColor: '#ffcf6e',
    glowColor: '#4ce0f5',
    moonColor: '#fff1cc',
    waveAmplitude: 7,
    waveSpeed: 1.5,
    currentSpeed: 28,
    lanternCount: 16
  },
  {
    id: 2,
    code: '02',
    name: 'Sunken Colonnade',
    subtitle: 'Bioluminescent arches beneath the tide',
    skyPalette: ['#061626', '#113a52', '#267282'],
    waterPalette: ['#0d5c63', '#07353d', '#03171d'],
    buildingFar: '#0d2b3b',
    buildingNear: '#071b26',
    accentColor: '#56f0d8',
    glowColor: '#7bf1a8',
    moonColor: '#d4fbff',
    waveAmplitude: 9.5,
    waveSpeed: 1.85,
    currentSpeed: 38,
    lanternCount: 20
  },
  {
    id: 3,
    code: '03',
    name: 'Midnight Lagoon',
    subtitle: 'Deep harbor beacons under silver moonlight',
    skyPalette: ['#030814', '#0c1d3d', '#243c6b'],
    waterPalette: ['#123c69', '#091f3b', '#040d1c'],
    buildingFar: '#0d1a33',
    buildingNear: '#060e1f',
    accentColor: '#ff8e72',
    glowColor: '#70b5ff',
    moonColor: '#e4eeff',
    waveAmplitude: 11.5,
    waveSpeed: 2.15,
    currentSpeed: 46,
    lanternCount: 24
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
