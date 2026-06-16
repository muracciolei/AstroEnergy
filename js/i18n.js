/**
 * i18n.js — Language detection and translation system.
 * Supports: en, es, fr, de, it, pt, ja, zh (with zh-TW → zh fallback).
 */

'use strict';

const SUPPORTED_LOCALES = ['en', 'es', 'fr', 'de', 'it', 'pt', 'ja', 'zh'];
const DEFAULT_LOCALE = 'en';
const STORAGE_KEY = 'astroenergy_locale';

// Base path for locale files (relative to app root)
const LOCALE_BASE = 'locales/';

let currentLocale = DEFAULT_LOCALE;
let translations = {};

/**
 * Detect the best locale from navigator.language.
 */
function detectLocale() {
  // Check localStorage first
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored && SUPPORTED_LOCALES.includes(stored)) {
    return stored;
  }

  const navLang = navigator.language || navigator.userLanguage || 'en';
  const primary = navLang.toLowerCase().split('-')[0];
  const region = navLang.toLowerCase();

  // zh-TW → zh
  if (region.startsWith('zh')) return 'zh';

  if (SUPPORTED_LOCALES.includes(primary)) return primary;
  return DEFAULT_LOCALE;
}

/**
 * Load a locale JSON file.
 * @param {string} locale
 * @returns {Promise<Object>}
 */
async function loadLocale(locale) {
  // Determine base path — works both locally and under /astroenergy/
  const base = document.querySelector('base')?.href || './';
  const url = `${base}${LOCALE_BASE}${locale}.json`;

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } catch (err) {
    console.warn(`[i18n] Failed to load locale "${locale}":`, err);
    if (locale !== DEFAULT_LOCALE) {
      // Fallback to English
      return loadLocale(DEFAULT_LOCALE);
    }
    return {};
  }
}

/**
 * Initialize i18n: detect locale, load translations.
 * @returns {Promise<string>} the active locale code
 */
async function initI18n() {
  currentLocale = detectLocale();
  translations = await loadLocale(currentLocale);
  return currentLocale;
}

/**
 * Switch to a new locale.
 * @param {string} locale
 */
async function switchLocale(locale) {
  if (!SUPPORTED_LOCALES.includes(locale)) return;
  localStorage.setItem(STORAGE_KEY, locale);
  currentLocale = locale;
  translations = await loadLocale(locale);
}

/**
 * Translate a key, with optional dot-path support.
 * @param {string} key - e.g. "planet_sun" or "energy_messages.high"
 * @param {string} [fallback]
 * @returns {string}
 */
function t(key, fallback) {
  const parts = key.split('.');
  let result = translations;
  for (const part of parts) {
    if (result && typeof result === 'object') {
      result = result[part];
    } else {
      result = undefined;
      break;
    }
  }
  if (result !== undefined && result !== null) return String(result);
  return fallback || key;
}

/**
 * Get current locale code.
 */
function getCurrentLocale() {
  return currentLocale;
}

/**
 * Get all supported locales.
 */
function getSupportedLocales() {
  return [...SUPPORTED_LOCALES];
}

// Export
window.I18n = {
  initI18n,
  switchLocale,
  detectLocale,
  t,
  getCurrentLocale,
  getSupportedLocales,
  SUPPORTED_LOCALES
};
