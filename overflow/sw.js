/* Keeps the whole game on the phone. Files come from the phone first, so a slow or blocked network never matters.
   VERSION changes with the files (app.py writes it): the browser then downloads the new set and uses it on the next start. */
const VERSION = 'overflow-64096f911168';
const FILES = [
  './',
  'app.js',
  'ready.js',
  'manifest.webmanifest',
  'icon-180.png',
  'icon-192.png',
  'icon-512.png',
  '../games/overflow/songs.js',
  '../games/overflow/songs2.js',
  '../games/overflow/audio.js',
  '../games/overflow/world.js',
  '../games/overflow/scenery.js',
  '../games/overflow/lands.js',
  '../games/overflow/cat.js',
  '../games/overflow/beasts.js',
  '../games/overflow/levels.js',
  '../games/overflow/levels2.js',
  '../games/overflow/journey.js',
  '../games/overflow/road2.js',
  '../games/overflow/views.js',
  '../games/overflow/road3.js',
  '../games/overflow/levels30.js',
  '../games/overflow/levels35.js',
  '../games/overflow/foes.js',
  '../games/overflow/game.js',
  '../games/overflow/bosses.js',
  '../games/overflow/bosses2.js',
  '../games/overflow/bosses35.js',
  '../games/overflow/plane.js',
  '../games/overflow/progs.js',
  '../games/overflow/rivals.js',
  '../games/overflow/meta.js',
  '../games/overflow/menu.js',
  '../games/overflow/cut.js',
  '../games/overflow/foes2.js',
  '../games/overflow/render.js',
  '../games/overflow/story.js',
  '../games/overflow/tale.js',
  '../games/overflow/arena.js',
  '../games/overflow/arenabot.js',
  '../games/overflow/arenaui.js',
  '../games/overflow/input.js',
  '../platform/fonts/fonts.css',
  '../platform/fonts/press-start-2p-cyrillic-400-normal.woff2',
  '../platform/fonts/press-start-2p-latin-ext-400-normal.woff2',
  '../platform/fonts/press-start-2p-latin-400-normal.woff2',
  '../platform/fonts/jersey-10-latin-ext-400-normal.woff2',
  '../platform/fonts/jersey-10-latin-400-normal.woff2',
];
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(VERSION);
  await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('overflow-') && k !== VERSION) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    const hit = await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true });
    return hit || fetch(e.request);
  })());
});
