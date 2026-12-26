// Keeps the whole site on the device, so it opens without internet.
// Online, the newest files are always used first.
const CACHE = 'puzzle-nest-2';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'fonts/lexend.woff2', 'fonts/atkinson-400.woff2', 'fonts/atkinson-700.woff2', 'fonts/opendyslexic-400.woff2', 'fonts/opendyslexic-700.woff2',
  'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  ...['app', 'creatures', 'help', 'rewards', 'sound', 'store', 'ui', 'words'].map((f) => `js/${f}.js`),
  ...['links', 'maze', 'memory', 'nonogram', 'pictures', 'random', 'sudoku', 'wordsearch'].map((f) => `js/engine/${f}.js`),
  ...['back', 'echo', 'flash', 'links', 'logic', 'maze', 'pairs', 'shared', 'shop', 'sudoku', 'words'].map((f) => `js/games/${f}.js`),
];

addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => skipWaiting()));
});

addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('puzzle-nest-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => clients.claim()),
  );
});

addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  if (request.url.includes('/fonts/')) {
    e.respondWith(caches.match(request).then((hit) => hit ?? fetch(request)));
    return;
  }
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const fresh = await fetch(request, { cache: 'no-cache' });
      if (fresh.ok) await cache.put(request, fresh.clone());
      return fresh;
    } catch {
      return (await cache.match(request, { ignoreSearch: true })) ?? (await cache.match('index.html'));
    }
  })());
});
