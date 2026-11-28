'use strict';
/* Service worker: the app shell works offline; artwork and API responses are cached as you browse. */
const VERSION = 'v27';
const SHELL = `dex-shell-${VERSION}`;
const RUNTIME = `dex-runtime-${VERSION}`;
const ASSETS = ['config.js', 'music.js', 'settings.js', 'stats.js', 'daily.js', 'events.js', 'trade.js', 'eggs.js', 'daycare.js', 'contest.js', 'keys.js', 'abilities.js', 'tutor.js', 'wishlist.js', 'backup.js', 'forms.js', 'pwa.js', 'bag.js', 'spotlight.js', 'evosim.js', 'teamcompare.js', 'friends.js', 'showdown.js', 'doubles.js', 'story.js', 'uilang.js', 'lookup.js', 'home.js', 'living.js', 'hilo.js', 'leaderboard.js', 'items.js', 'moves.js', 'map.js', 'calc.js', 'cries.js', 'hunt.js', 'trainer.js', 'images/icon-192.png', 'images/icon-512.png', './', 'index.html', 'style.css', 'data.js', 'app.js', 'audio.js', 'splash.js', 'explore.js', 'profile.js', 'types.js', 'team.js', 'potd.js', 'compare.js', 'share.js', 'badges.js', 'battle.js', 'catch.js', 'generations.js', 'quiz.js', 'fx.js', 'icon.svg', 'manifest.webmanifest'];
const REMOTE = ['raw.githubusercontent.com', 'pokeapi.co', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
    e.waitUntil(caches.open(SHELL).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
    e.waitUntil(
        caches.keys()
            .then(keys => Promise.all(keys.filter(k => k !== SHELL && k !== RUNTIME).map(k => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

/* own files: network first (so a new deploy is never mixed with stale code), cache when offline */
async function networkFirst(req) {
    const cache = await caches.open(SHELL);
    try {
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
    } catch {
        return (await cache.match(req, { ignoreSearch: true })) || cache.match('index.html');
    }
}

/* artwork, API data and fonts: serve from cache instantly, refresh in the background */
async function staleWhileRevalidate(req) {
    const cache = await caches.open(RUNTIME);
    const hit = await cache.match(req);
    const fresh = fetch(req).then(res => {
        if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
        return res;
    }).catch(() => hit);
    return hit || fresh;
}

self.addEventListener('fetch', e => {
    const req = e.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    if (url.origin === self.location.origin) e.respondWith(networkFirst(req));
    else if (REMOTE.includes(url.hostname)) e.respondWith(staleWhileRevalidate(req));
});
