/**
 * Central configuration for a high-detail, concentrated dark-crimson
 * sparkling rose on a deep obsidian theme.
 */

export const COLOR_PALETTES = {
  crimsonRose: {
    label: 'Concentrated Crimson Rose',
    baseColor: [0.045, 0.002, 0.008],
    midColor: [0.34, 0.01, 0.035],
    tipColor: [0.58, 0.028, 0.075],
    glitterColors: [
      [1.0, 0.12, 0.24],  // Deep ruby pinpoint
      [1.0, 0.42, 0.56],  // Rose quartz spark
      [1.0, 0.84, 0.52],  // Warm champagne gold
      [1.0, 0.94, 0.96],  // Crisp diamond flash
      [0.88, 0.04, 0.32], // Garnet flash
    ],
    coreGlow: 0x990c28,
  },
};

export const PETAL_TIERS = [
  {
    name: 'budCenter',
    count: 5,
    radius: 0.09,
    yOffset: 0.22,
    length: 1.25,
    width: 0.96,
    cupDepth: 0.28,
    closedTilt: 0.08,
    openTilt: 0.46,
    curlAmount: 0.18,
    spiralTwist: 0.24,
    phaseOffset: 0.0,
    tierSeed: 0.12,
    tierDepth: 0.55,
  },
  {
    name: 'inner',
    count: 7,
    radius: 0.16,
    yOffset: 0.14,
    length: 1.55,
    width: 1.24,
    cupDepth: 0.34,
    closedTilt: 0.18,
    openTilt: 0.78,
    curlAmount: 0.32,
    spiralTwist: 0.18,
    phaseOffset: Math.PI / 7,
    tierSeed: 0.36,
    tierDepth: 0.72,
  },
  {
    name: 'middle',
    count: 9,
    radius: 0.24,
    yOffset: 0.05,
    length: 1.88,
    width: 1.48,
    cupDepth: 0.38,
    closedTilt: 0.28,
    openTilt: 1.12,
    curlAmount: 0.48,
    spiralTwist: 0.12,
    phaseOffset: Math.PI / 9,
    tierSeed: 0.62,
    tierDepth: 0.88,
  },
  {
    name: 'outer',
    count: 11,
    radius: 0.31,
    yOffset: -0.05,
    length: 2.15,
    width: 1.65,
    cupDepth: 0.4,
    closedTilt: 0.4,
    openTilt: 1.44,
    curlAmount: 0.62,
    spiralTwist: 0.06,
    phaseOffset: Math.PI / 11,
    tierSeed: 0.88,
    tierDepth: 1.0,
  },
];

export const SEPAL_CONFIG = {
  count: 5,
  radius: 0.22,
  yOffset: -0.15,
  length: 1.25,
  width: 0.42,
  closedTilt: 0.78,
  openTilt: 1.88,
};

// High threshold ensures only intense glitter pinpoints bloom, keeping petals crisp
export const BLOOM_CONFIG = {
  strength: 0.42,
  radius: 0.32,
  threshold: 0.88,
};

export const PARTICLE_CONFIG = {
  ambientCount: 72,
  glitterBurstPool: 550,
  backgroundSparkColors: [
    [0.95, 0.28, 0.48], // Rose pink
    [0.84, 0.16, 0.36], // Deep rose
    [1.0, 0.45, 0.62],  // Blush pink
    [0.68, 0.08, 0.25], // Dark rose shade
  ],
};
