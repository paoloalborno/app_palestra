const CACHE = 'palestra-v35';
const ASSETS = [
  './',
  'index.html',
  'figure.html',
  'style.css',
  'fonts/barlow-condensed-600.woff2',
  'fonts/barlow-condensed-700.woff2',
  'fonts/atkinson-400.woff2',
  'fonts/atkinson-700.woff2',
  'manifest.json',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-192.png',
  'icons/maskable-512.png',
  'js/app.js',
  'js/cues.js',
  'js/measures.js',
  'js/goals.js',
  'js/data/goals.js',
  'js/details.js',
  'js/ui/stats.js',
  'js/sounds.js',
  'js/data/ex/cooldown.js',
  'js/data/ex/core.js',
  'js/data/ex/helpers.js',
  'js/data/ex/main-lower.js',
  'js/data/ex/main-upper.js',
  'js/data/ex/warmup.js',
  'js/data/exercises.js',
  'js/data/plans.js',
  'js/data/schema.js',
  'js/data/tools.js',
  'js/figure/render.js',
  'js/figure/skeleton.js',
  'js/gamification.js',
  'js/player.js',
  'js/progression.js',
  'js/router.js',
  'js/storage.js',
  'js/store.js',
  'js/time.js',
  'js/version.js',
  'js/ui/celebration.js',
  'js/ui/confetti.js',
  'js/ui/cycle.js',
  'js/ui/goal.js',
  'js/ui/disclaimer.js',
  'js/ui/fx.js',
  'js/ui/crest.js',
  'js/data/collection.js',
  'js/ui/dialog.js',
  'js/ui/dom.js',
  'js/ui/icons.js',
  'js/ui/mascot.js',
  'js/ui/ring.js',
  'js/ui/exercise.js',
  'js/ui/feedback.js',
  'js/ui/figure-review.js',
  'js/ui/home.js',
  'js/ui/medals.js',
  'js/ui/profile-pick.js',
  'js/ui/session.js',
  'js/ui/settings.js',
  'js/ui/tools.js',
  'js/ui/xmas.js',
  'js/data/natale.js',
  'js/season.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

// network-first, fallback cache (aggiornamenti immediati + offline)
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
