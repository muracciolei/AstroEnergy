/* AstroEnergy Service Worker — Cache-first strategy */
'use strict';

const CACHE_NAME = 'astroenergy-v1';
const BASE = '/astroenergy/';

const PRECACHE_ASSETS = [
  BASE,
  BASE + 'index.html',
  BASE + 'manifest.json',
  BASE + 'css/styles.css',
  BASE + 'js/astro.js',
  BASE + 'js/energy.js',
  BASE + 'js/i18n.js',
  BASE + 'js/app.js',
  BASE + 'locales/en.json',
  BASE + 'locales/es.json',
  BASE + 'locales/fr.json',
  BASE + 'locales/de.json',
  BASE + 'locales/it.json',
  BASE + 'locales/pt.json',
  BASE + 'locales/ja.json',
  BASE + 'locales/zh.json',
  BASE + 'icons/icon.svg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
      .catch(err => console.warn('[SW] Precache failed:', err))
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request)
        .then(response => {
          if (response && response.status === 200 && response.type !== 'opaque') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => {
          if (event.request.destination === 'document') {
            return caches.match(BASE + 'index.html');
          }
        });
    })
  );
});
