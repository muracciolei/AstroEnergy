/**
 * astro.js — Astronomical calculations (pure JS, no external APIs)
 * Computes planetary longitudes, zodiac signs, elements, and moon phase.
 */

'use strict';

// Planet parameters: mean ecliptic longitude L0 (degrees) and daily rate
const PLANET_PARAMS = {
  sun:     { L0: 280.46646, rate: 36000.76983 },
  moon:    { L0: 218.3165,  rate: 481267.8813 },
  mercury: { L0: 252.2503,  rate: 149472.6742 },
  venus:   { L0: 181.9798,  rate: 58517.8154  },
  mars:    { L0: 355.4330,  rate: 19140.3027  },
  jupiter: { L0: 34.3515,   rate: 3034.7461   },
  saturn:  { L0: 50.0774,   rate: 1222.4936   },
  uranus:  { L0: 314.0550,  rate: 428.4662    },
  neptune: { L0: 304.3487,  rate: 218.4862    }
};

const ZODIAC_SIGNS = [
  'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo',
  'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'
];

const ELEMENT_MAP = {
  aries: 'fire', leo: 'fire', sagittarius: 'fire',
  taurus: 'earth', virgo: 'earth', capricorn: 'earth',
  gemini: 'air', libra: 'air', aquarius: 'air',
  cancer: 'water', scorpio: 'water', pisces: 'water'
};

/**
 * Convert a Date to Julian Day Number.
 */
function getJD(date) {
  return date.getTime() / 86400000 + 2440587.5;
}

/**
 * Compute Julian centuries from J2000.0.
 */
function getT(date) {
  const jd = getJD(date);
  return (jd - 2451545.0) / 36525;
}

/**
 * Normalize an angle to [0, 360).
 */
function normalizeAngle(deg) {
  return ((deg % 360) + 360) % 360;
}

/**
 * Compute mean ecliptic longitude for a body.
 * @param {string} body - key in PLANET_PARAMS
 * @param {number} T - Julian centuries from J2000.0
 * @returns {number} longitude in degrees [0, 360)
 */
function getMeanLongitude(body, T) {
  const { L0, rate } = PLANET_PARAMS[body];
  return normalizeAngle(L0 + rate * T);
}

/**
 * Get zodiac sign index (0=Aries … 11=Pisces) from longitude.
 */
function getZodiacIndex(longitude) {
  return Math.floor(longitude / 30) % 12;
}

/**
 * Get zodiac sign name from longitude.
 */
function getZodiacSign(longitude) {
  return ZODIAC_SIGNS[getZodiacIndex(longitude)];
}

/**
 * Get element for a zodiac sign.
 */
function getElement(sign) {
  return ELEMENT_MAP[sign] || 'fire';
}

/**
 * Compute Moon phase angle in degrees.
 * 0° = New Moon, 180° = Full Moon
 */
function getMoonPhaseAngle(T) {
  const D = normalizeAngle(297.85036 + 445267.11148 * T);
  return D;
}

/**
 * Get moon phase name from phase angle.
 */
function getMoonPhaseName(angle) {
  if (angle < 22.5 || angle >= 337.5)  return 'new_moon';
  if (angle < 67.5)                     return 'waxing_crescent';
  if (angle < 112.5)                    return 'first_quarter';
  if (angle < 157.5)                    return 'waxing_gibbous';
  if (angle < 202.5)                    return 'full_moon';
  if (angle < 247.5)                    return 'waning_gibbous';
  if (angle < 292.5)                    return 'last_quarter';
  return 'waning_crescent';
}

/**
 * Compute all astronomical data for a given date.
 * @param {Date} date
 * @returns {Object} astro data for all planets + moon phase
 */
function computeAstroData(date) {
  const T = getT(date);

  const planets = {};
  for (const body of Object.keys(PLANET_PARAMS)) {
    const longitude = getMeanLongitude(body, T);
    const sign = getZodiacSign(longitude);
    const element = getElement(sign);
    planets[body] = { longitude, sign, element };
  }

  const moonPhaseAngle = getMoonPhaseAngle(T);
  const moonPhaseName = getMoonPhaseName(moonPhaseAngle);

  return {
    date,
    T,
    planets,
    moonPhaseAngle,
    moonPhaseName
  };
}

// Export for use in other modules
window.AstroCalc = {
  computeAstroData,
  getMoonPhaseAngle,
  getMoonPhaseName,
  getZodiacSign,
  getElement,
  ZODIAC_SIGNS,
  ELEMENT_MAP,
  normalizeAngle
};
