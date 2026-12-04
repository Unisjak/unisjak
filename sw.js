/* UniSjak service worker – push-notifikationer + offline.
   Appen hentes altid fra nettet først (så den er frisk), men falder tilbage til den gemte kopi, når der ikke er dækning.
   Bibliotekerne (Tailwind, Leaflet, Supabase, ikoner) og kort/billeder fra Supabase Storage gemmes til brug uden net. */
const SHELL = 'unisjak-shell-v1', LIBS = 'unisjak-libs-v1', MEDIA = 'unisjak-media-v1', TILES = 'unisjak-tiles-v1', TILE_MAX = 2500;
const LIB_HOSTS = ['cdn.tailwindcss.com', 'unpkg.com', 'cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const MEDIA_MAX = 1500;

/* Siden gemmes som et "rent" svar (uden omdirigerings-markering), ellers kan browseren nægte at vise den uden net. */
async function putShell(cache, r) {
  if (!r || !r.ok) return;
  const body = await r.clone().blob();
  await cache.put('/', new Response(body, { status: 200, headers: { 'Content-Type': r.headers.get('Content-Type') || 'text/html; charset=utf-8', 'X-Shell-Tag': r.headers.get('etag') || r.headers.get('last-modified') || r.headers.get('content-length') || '' } }));
}
const cacheShell = async () => { const c = await caches.open(SHELL); await putShell(c, await fetch('/', { cache: 'reload' })); };
const OFFLINE_PAGE = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>UniSjak</title><body style="font:16px system-ui;padding:32px;text-align:center"><h2>Ingen forbindelse</h2><p>UniSjak skal åbnes med net én gang, før den kan bruges uden dækning. Prøv igen, når du har net.</p></body>';

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(cacheShell().catch(() => {}));
});
self.addEventListener('activate', e => e.waitUntil((async () => {
  const keep = [SHELL, LIBS, MEDIA, TILES];
  for (const k of await caches.keys()) if (/^unisjak-/.test(k) && !keep.includes(k)) await caches.delete(k);
  await self.clients.claim();
})()));

/* Når brugeren logger ud, tømmer appen de gemte filer (en anden kan bruge telefonen bagefter). */
self.addEventListener('message', e => {
  if (e.data && e.data.type === 'cache-shell') e.waitUntil(cacheShell().catch(() => {}));
  if (e.data && e.data.type === 'clear-offline') e.waitUntil(Promise.all([caches.delete(MEDIA), caches.delete(SHELL), caches.delete(TILES)]));
});

const withTimeout = (p, ms, fallback) => Promise.race([p, new Promise(res => setTimeout(() => res(fallback), ms))]);

async function navFetch(e) {
  const req = e.request, u = new URL(req.url), cache = await caches.open(SHELL);
  const isRoot = u.pathname === '/' || u.pathname === '/index.html';
  const cached = await cache.match('/');
  const net = fetch(req).then(r => { if (isRoot && r.ok && r.type !== 'opaqueredirect') putShell(cache, r.clone()).catch(() => {}); return r; });
  if (!cached || !isRoot) return net.catch(async err => { const hit = await cache.match(req); if (hit) return hit; if (cached) return cached; return new Response(OFFLINE_PAGE, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }); });
  e.waitUntil(net.catch(() => {}));
  return withTimeout(net.catch(() => cached), 5000, cached);   // dårligt net: den gemte side efter 5 sek.
}

async function staticFetch(e) {
  const req = e.request, cache = await caches.open(SHELL);
  try {
    const r = await fetch(req);
    if (r.ok && r.status !== 206) cache.put(req.url, r.clone());
    return r;
  } catch (err) { const hit = await cache.match(req.url); if (hit) return hit; throw err; }
}

async function libFetch(e) {
  const req = e.request, cache = await caches.open(LIBS), hit = await cache.match(req.url);
  const get = async () => {
    let r;
    if (req.mode === 'no-cors' && ['script', 'style', 'font'].includes(req.destination)) {   // ikke "opaque", så gemmen fylder lidt
      try { r = await fetch(req.url, { mode: 'cors', credentials: 'omit' }); } catch (err) { r = null; }
    }
    if (!r) r = await fetch(req);
    if (r.ok || r.type === 'opaque') cache.put(req.url, r.clone());
    return r;
  };
  if (hit) { e.waitUntil(get().catch(() => {})); return hit; }
  return get();
}

async function trim(cache) {
  const keys = await cache.keys();
  if (keys.length > MEDIA_MAX) for (const k of keys.slice(0, keys.length - MEDIA_MAX + 200)) await cache.delete(k);
}
/* Billeder og kort fra Supabase Storage: nettet først, ellers den gemte kopi (nøglen er stien uden token). */
async function mediaFetch(e, u) {
  const req = e.request, cache = await caches.open(MEDIA), key = new Request(u.origin + u.pathname);
  try {
    let net;
    if (req.destination === 'image' && req.mode === 'no-cors') {
      try { net = await fetch(req.url, { mode: 'cors', credentials: 'omit' }); } catch (err) { if (!navigator.onLine) throw err; net = await fetch(req); }
    } else net = await fetch(req);
    if (net.ok && net.status !== 206 && net.type !== 'opaque') { e.waitUntil(cache.put(key, net.clone()).then(() => trim(cache)).catch(() => {})); return net; }
    return (await cache.match(key)) || net;
  } catch (err) {
    const hit = await cache.match(key); if (hit) return hit;
    throw err;
  }
}

/* Kortfliser (OpenStreetMap): den gemte flise først, ellers nettet – så kortet også vises uden dækning. */
async function tileFetch(e, u) {
  const cache = await caches.open(TILES), key = new Request('https://tile.openstreetmap.org' + u.pathname);
  const hit = await cache.match(key); if (hit) return hit;
  const r = await fetch(u.href, { mode: 'cors', credentials: 'omit' });
  if (r.ok) e.waitUntil(cache.put(key, r.clone()).then(async () => { const ks = await cache.keys(); if (ks.length > TILE_MAX) for (const k of ks.slice(0, ks.length - TILE_MAX + 200)) await cache.delete(k); }).catch(() => {}));
  return r;
}

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  let u; try { u = new URL(req.url); } catch (x) { return; }
  if (u.origin === self.location.origin) {
    if (u.pathname.startsWith('/.netlify/') || req.headers.has('range') || /\.(mp4|webm|mov)$/i.test(u.pathname)) return;
    if (req.mode === 'navigate') return e.respondWith(navFetch(e));
    return e.respondWith(staticFetch(e));
  }
  if (/\.supabase\.co$/.test(u.hostname)) { if (u.pathname.startsWith('/storage/v1/object/')) e.respondWith(mediaFetch(e, u)); return; }
  if (/^[abc]\.tile\.openstreetmap\.org$/.test(u.hostname)) return e.respondWith(tileFetch(e, u).catch(() => Response.error()));
  if (LIB_HOSTS.includes(u.hostname)) return e.respondWith(libFetch(e));
});

self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: 'UniSjak', body: e.data ? e.data.text() : '' }; }
  const title = d.title || 'UniSjak';
  e.waitUntil(self.registration.showNotification(title, { body: d.body || '', icon: '/icon-192.png', badge: '/favicon-32.png', tag: d.tag || undefined, renotify: !!d.tag, data: { url: d.url || '/' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if ('focus' in c) { c.postMessage({ type: 'push-open', url }); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
