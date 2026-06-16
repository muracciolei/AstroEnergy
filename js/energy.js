/**
 * energy.js — Maps astronomical data to energy readings (0–100).
 * Each planetary position generates a specific type of energy.
 */

'use strict';

// Planet → energy domain mapping
const PLANET_DOMAINS = {
  sun:     'vitality',
  moon:    'emotion',
  mercury: 'mind',
  venus:   'love',
  mars:    'action',
  jupiter: 'abundance',
  saturn:  'focus',
  uranus:  'innovation',
  neptune: 'spirit'
};

// Planet symbols (Unicode)
const PLANET_SYMBOLS = {
  sun:     '☀️',
  moon:    '🌙',
  mercury: '☿',
  venus:   '♀',
  mars:    '♂',
  jupiter: '♃',
  saturn:  '♄',
  uranus:  '⛢',
  neptune: '♆'
};

// Weights for overall energy calculation
const PLANET_WEIGHTS = {
  sun:     0.20,
  moon:    0.18,
  mercury: 0.10,
  venus:   0.10,
  mars:    0.12,
  jupiter: 0.10,
  saturn:  0.08,
  uranus:  0.07,
  neptune: 0.05
};

/**
 * Clamp a value between min and max.
 */
function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

/**
 * Compute energy level for a single planet based on its longitude.
 * base = 40 + 60 * |sin((longitude / 360) * 2π)|
 * @param {number} longitude - ecliptic longitude in degrees
 * @returns {number} base energy [40, 100]
 */
function computePlanetBaseEnergy(longitude) {
  const rad = (longitude / 360) * 2 * Math.PI;
  return 40 + 60 * Math.abs(Math.sin(rad));
}

/**
 * Compute element bonus for a planet's energy domain.
 * fire → +10 vitality, water → +10 intuition(emotion), air → +10 mental(mind), earth → +10 stability(focus)
 */
function getElementBonus(element, domain) {
  const bonuses = {
    fire:  ['vitality', 'action'],
    water: ['emotion', 'spirit'],
    air:   ['mind', 'innovation'],
    earth: ['focus', 'abundance']
  };
  const applicableDomains = bonuses[element] || [];
  return applicableDomains.includes(domain) ? 10 : 0;
}

/**
 * Compute Moon emotional energy from phase angle.
 * Full moon (180°) = 100, New moon (0°/360°) = 30
 * Uses sin mapping: sin(angle * π/180) → [0, 1] → [30, 100]
 */
function computeMoonEmotionalEnergy(moonPhaseAngle) {
  const sinVal = Math.sin(moonPhaseAngle * Math.PI / 180);
  // Map [-1,1] to [30,100] with full moon peak
  const mapped = 30 + (sinVal + 1) / 2 * 70;
  return clamp(Math.round(mapped), 30, 100);
}

/**
 * Compute all energy readings from astro data.
 * @param {Object} astroData - result from AstroCalc.computeAstroData()
 * @returns {Object} energy readings per planet + overall score
 */
function computeEnergyReadings(astroData) {
  const { planets, moonPhaseAngle } = astroData;
  const readings = {};

  for (const [body, data] of Object.entries(planets)) {
    const domain = PLANET_DOMAINS[body];
    const symbol = PLANET_SYMBOLS[body];

    let energy;
    if (body === 'moon') {
      // Moon uses phase-based emotion energy
      energy = computeMoonEmotionalEnergy(moonPhaseAngle);
    } else {
      // Other planets use longitude-based energy
      const base = computePlanetBaseEnergy(data.longitude);
      const bonus = getElementBonus(data.element, domain);
      energy = clamp(Math.round(base + bonus), 0, 100);
    }

    readings[body] = {
      energy,
      domain,
      symbol,
      sign: data.sign,
      element: data.element,
      longitude: data.longitude
    };
  }

  // Compute weighted overall energy
  let totalWeight = 0;
  let weightedSum = 0;
  for (const [body, reading] of Object.entries(readings)) {
    const weight = PLANET_WEIGHTS[body] || 0.1;
    weightedSum += reading.energy * weight;
    totalWeight += weight;
  }
  const overallEnergy = clamp(Math.round(weightedSum / totalWeight), 0, 100);

  return {
    planets: readings,
    overall: overallEnergy
  };
}

/**
 * Get energy message key based on overall score.
 */
function getEnergyMessageKey(score) {
  if (score >= 70) return 'high';
  if (score >= 40) return 'medium';
  return 'low';
}

// Export
window.EnergyCalc = {
  computeEnergyReadings,
  getEnergyMessageKey,
  PLANET_DOMAINS,
  PLANET_SYMBOLS,
  PLANET_WEIGHTS,
  computeMoonEmotionalEnergy,
  computePlanetBaseEnergy
};
