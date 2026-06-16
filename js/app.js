/**
 * app.js — Main application controller.
 * Handles DOM updates, clock, PWA install prompt, language switching.
 */

'use strict';

// ─── State ────────────────────────────────────────────────────────────────────
let deferredInstallPrompt = null;
let clockInterval = null;
let midnightTimeout = null;
let currentEnergyData = null;

// Planet display order
const PLANET_ORDER = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];

// Language display names
const LOCALE_NAMES = {
  en: 'English',
  es: 'Español',
  fr: 'Français',
  de: 'Deutsch',
  it: 'Italiano',
  pt: 'Português',
  ja: '日本語',
  zh: '中文'
};

// ─── Initialization ───────────────────────────────────────────────────────────

async function init() {
  try {
    // Initialize i18n
    await I18n.initI18n();

    // Compute astronomical data
    const now = new Date();
    const astroData = AstroCalc.computeAstroData(now);
    currentEnergyData = EnergyCalc.computeEnergyReadings(astroData);
    currentEnergyData.astro = astroData;

    // Build UI
    populateLanguageSelector();
    renderAll(currentEnergyData, astroData, now);

    // Start clock
    startClock();

    // Schedule midnight refresh
    scheduleMidnightRefresh();

    // Register service worker
    registerServiceWorker();

    // PWA install prompt
    setupInstallPrompt();

    // Language selector handler
    document.getElementById('lang-select')?.addEventListener('change', onLanguageChange);

  } catch (err) {
    console.error('[AstroEnergy] Init error:', err);
  }
}

// ─── Rendering ────────────────────────────────────────────────────────────────

function renderAll(energyData, astroData, date) {
  renderHeader(date);
  renderOverallEnergy(energyData.overall);
  renderMoonPhase(astroData.moonPhaseAngle, astroData.moonPhaseName);
  renderPlanetCards(energyData.planets);
  renderStaticText();
}

function renderStaticText() {
  const { t } = I18n;
  safeSetText('app-tagline', t('tagline'));
  safeSetText('overall-label', t('overall_energy'));
  safeSetText('your-energy-label', t('your_energy_today'));
  safeSetText('moon-phase-label', t('moon_phase'));
  safeSetText('footer-text', t('footer_text'));
  safeSetText('install-btn-text', t('install_prompt'));
  document.title = t('app_name') + ' — ' + t('tagline');
}

function renderHeader(date) {
  const clockEl = document.getElementById('clock');
  if (clockEl) {
    clockEl.textContent = formatDateTime(date);
  }
}

function renderOverallEnergy(score) {
  const { t } = I18n;

  // Score number
  safeSetText('overall-score', score);

  // SVG ring animation
  const ring = document.getElementById('energy-ring');
  if (ring) {
    const circumference = 2 * Math.PI * 90; // r=90
    const dashOffset = circumference * (1 - score / 100);
    ring.style.strokeDasharray = circumference;
    ring.style.strokeDashoffset = dashOffset;
    ring.style.stroke = scoreToColor(score);
  }

  // Energy message
  const messageKey = EnergyCalc.getEnergyMessageKey(score);
  safeSetText('energy-message', t(`energy_messages.${messageKey}`));
}

function renderMoonPhase(angle, phaseName) {
  const { t } = I18n;
  safeSetText('moon-phase-name', t(phaseName));

  // Update moon visual
  const moonEl = document.getElementById('moon-visual');
  if (moonEl) {
    moonEl.className = 'moon-visual';
    moonEl.setAttribute('data-phase', phaseName);
    moonEl.setAttribute('data-angle', Math.round(angle));
    updateMoonVisual(moonEl, angle);
  }

  // Phase description
  const pct = Math.round((Math.sin(angle * Math.PI / 180) + 1) / 2 * 100);
  const emotionEl = document.getElementById('moon-illumination');
  if (emotionEl) {
    emotionEl.textContent = `${pct}%`;
  }
}

function updateMoonVisual(el, angle) {
  // CSS-driven moon phases via data attribute — handled by CSS
  // Normalize angle to 0-360
  const norm = ((angle % 360) + 360) % 360;

  // Compute shadow position for CSS moon simulation
  let shadowStyle = '';
  if (norm < 90) {
    // New → Waxing Crescent
    const t2 = norm / 90;
    shadowStyle = `inset ${-60 + t2 * 60}px 0 0 0 rgba(10,10,46,0.95), inset ${60 - t2 * 60}px 0 15px rgba(10,10,46,0.5)`;
  } else if (norm < 180) {
    // First Quarter → Waxing Gibbous
    const t2 = (norm - 90) / 90;
    shadowStyle = `inset ${t2 * -40}px 0 10px rgba(10,10,46,0.9)`;
  } else if (norm < 270) {
    // Full → Waning Gibbous
    const t2 = (norm - 180) / 90;
    shadowStyle = `inset ${t2 * 40}px 0 10px rgba(10,10,46,0.9)`;
  } else {
    // Last Quarter → Waning Crescent → New
    const t2 = (norm - 270) / 90;
    shadowStyle = `inset ${60 - t2 * 60}px 0 0 0 rgba(10,10,46,0.95), inset ${-60 + t2 * 60}px 0 15px rgba(10,10,46,0.5)`;
  }
  el.style.boxShadow = shadowStyle;
}

function renderPlanetCards(planetReadings) {
  const { t } = I18n;
  const grid = document.getElementById('planets-grid');
  if (!grid) return;

  grid.innerHTML = '';

  for (const body of PLANET_ORDER) {
    const reading = planetReadings[body];
    if (!reading) continue;

    const card = createPlanetCard(body, reading, t);
    grid.appendChild(card);
  }

  // Trigger animation after a brief delay
  requestAnimationFrame(() => {
    grid.querySelectorAll('.energy-bar-fill').forEach((bar, i) => {
      setTimeout(() => {
        bar.style.width = bar.dataset.target + '%';
      }, i * 80);
    });
  });
}

function createPlanetCard(body, reading, t) {
  const { energy, domain, symbol, sign, element } = reading;

  const card = document.createElement('div');
  card.className = `planet-card element-${element}`;
  card.setAttribute('data-planet', body);

  const elementClass = `badge-${element}`;
  const domainLabel = t(`domain_${domain}`);
  const planetLabel = t(`planet_${body}`);
  const signLabel = t(`sign_${sign}`);
  const elementLabel = t(`element_${element}`);

  card.innerHTML = `
    <div class="card-header">
      <span class="planet-symbol" aria-hidden="true">${symbol}</span>
      <div class="card-title-group">
        <h3 class="planet-name">${planetLabel}</h3>
        <span class="planet-domain">${domainLabel}</span>
      </div>
      <span class="energy-pct">${energy}<span class="pct-sign">%</span></span>
    </div>
    <div class="zodiac-info">
      <span class="zodiac-sign">♈ ${signLabel}</span>
      <span class="element-badge ${elementClass}">${elementLabel}</span>
    </div>
    <div class="energy-bar-track" role="progressbar" aria-valuenow="${energy}" aria-valuemin="0" aria-valuemax="100" aria-label="${domainLabel}">
      <div class="energy-bar-fill element-fill-${element}" data-target="${energy}" style="width: 0%"></div>
    </div>
    <p class="energy-label">${t('energy_level')}: <strong>${energy}%</strong></p>
  `;

  return card;
}

// ─── Clock ────────────────────────────────────────────────────────────────────

function startClock() {
  updateClock();
  clockInterval = setInterval(updateClock, 1000);
}

function updateClock() {
  const now = new Date();
  const el = document.getElementById('clock');
  if (el) el.textContent = formatDateTime(now);
}

function formatDateTime(date) {
  const locale = I18n.getCurrentLocale();
  const localeMap = { zh: 'zh-CN', ja: 'ja-JP', de: 'de-DE', fr: 'fr-FR', es: 'es-ES', it: 'it-IT', pt: 'pt-PT', en: 'en-US' };
  const localeCode = localeMap[locale] || 'en-US';

  try {
    return date.toLocaleString(localeCode, {
      weekday: 'short', year: 'numeric', month: 'short',
      day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  } catch {
    return date.toLocaleString();
  }
}

// ─── Midnight Refresh ─────────────────────────────────────────────────────────

function scheduleMidnightRefresh() {
  if (midnightTimeout) clearTimeout(midnightTimeout);

  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 5, 0); // 5 seconds past midnight
  const msUntilMidnight = midnight - now;

  midnightTimeout = setTimeout(() => {
    refreshEnergyData();
    scheduleMidnightRefresh();
  }, msUntilMidnight);
}

function refreshEnergyData() {
  const now = new Date();
  const astroData = AstroCalc.computeAstroData(now);
  currentEnergyData = EnergyCalc.computeEnergyReadings(astroData);
  currentEnergyData.astro = astroData;
  renderAll(currentEnergyData, astroData, now);
}

// ─── Language ─────────────────────────────────────────────────────────────────

function populateLanguageSelector() {
  const select = document.getElementById('lang-select');
  if (!select) return;

  select.innerHTML = '';
  const current = I18n.getCurrentLocale();

  for (const locale of I18n.SUPPORTED_LOCALES) {
    const opt = document.createElement('option');
    opt.value = locale;
    opt.textContent = LOCALE_NAMES[locale] || locale.toUpperCase();
    if (locale === current) opt.selected = true;
    select.appendChild(opt);
  }
}

async function onLanguageChange(e) {
  const newLocale = e.target.value;
  await I18n.switchLocale(newLocale);

  // Re-render everything with new translations
  const now = new Date();
  const astroData = currentEnergyData?.astro || AstroCalc.computeAstroData(now);
  const energyData = currentEnergyData || EnergyCalc.computeEnergyReadings(astroData);
  renderAll(energyData, astroData, now);
}

// ─── PWA Install ──────────────────────────────────────────────────────────────

function setupInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    const btn = document.getElementById('install-btn');
    if (btn) btn.classList.remove('hidden');
  });

  document.getElementById('install-btn')?.addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    if (outcome === 'accepted') {
      const btn = document.getElementById('install-btn');
      if (btn) btn.classList.add('hidden');
    }
    deferredInstallPrompt = null;
  });

  window.addEventListener('appinstalled', () => {
    const btn = document.getElementById('install-btn');
    if (btn) btn.classList.add('hidden');
    deferredInstallPrompt = null;
  });
}

// ─── Service Worker ───────────────────────────────────────────────────────────

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    const base = document.querySelector('base')?.href || '/';
    navigator.serviceWorker.register(`${base}sw.js`)
      .then(reg => console.log('[SW] Registered:', reg.scope))
      .catch(err => console.warn('[SW] Registration failed:', err));
  }
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function safeSetText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text || '';
}

function scoreToColor(score) {
  if (score >= 75) return '#fbbf24'; // gold
  if (score >= 50) return '#a78bfa'; // violet
  if (score >= 30) return '#60a5fa'; // blue
  return '#94a3b8'; // grey
}

// ─── Boot ─────────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', init);
