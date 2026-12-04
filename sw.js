const CACHE_PREFIX = 'luma-web-c70a345e-';
const CACHE = CACHE_PREFIX + '8c307de70780eaa9';
const ASSETS = ["./.nojekyll","./_expo/static/js/web/App-4c2fcb87baf653a5f006719d7e1bd56f.js","./_expo/static/js/web/index-00fd0a2124c3ac98b164f19a8f384c4e.js","./apple-touch-icon.png","./assets/assets/editorial-catalog.0d2f152c6bf2ae7f4cd645e58267ab57.luma","./assets/node_modules/@expo-google-fonts/nunito/400Regular/Nunito_400Regular.f04f0e9ff969fd52a75deade3a9761cd.ttf","./assets/node_modules/@expo-google-fonts/nunito/600SemiBold/Nunito_600SemiBold.b1364260246b29fd9393a1a071f3af61.ttf","./assets/node_modules/@expo-google-fonts/nunito/700Bold/Nunito_700Bold.c133c0b8cd169e7798d0cd239477cf32.ttf","./assets/node_modules/@expo-google-fonts/nunito/800ExtraBold/Nunito_800ExtraBold.2b1bb82750274fc2d1043bf3891cb531.ttf","./assets/node_modules/@expo-google-fonts/nunito/900Black/Nunito_900Black.3ffae19d12dc67269f5cdd8d7a0aaeaf.ttf","./audio-pilot/LICENSE-KOKORO.txt","./audio-pilot/NOTICE.txt","./audio-pilot/everyday-science-1-wing-angle-sara.mp3","./audio-pilot/everyday-science-10-radioactive-half-life-sara.mp3","./audio-pilot/everyday-science-11-perfume-diffusion-sara.mp3","./audio-pilot/everyday-science-12-kettle-limescale-sara.mp3","./audio-pilot/everyday-science-13-ceiling-fan-cools-people-sara.mp3","./audio-pilot/everyday-science-14-aluminium-foil-sides-sara.mp3","./audio-pilot/everyday-science-15-hot-water-jar-lid-sara.mp3","./audio-pilot/everyday-science-2-earthquake-energy-sara.mp3","./audio-pilot/everyday-science-3-contrails-sara.mp3","./audio-pilot/everyday-science-4-cloud-weight-sara.mp3","./audio-pilot/everyday-science-5-boiling-altitude-sara.mp3","./audio-pilot/everyday-science-6-humidity-feels-hot-sara.mp3","./audio-pilot/everyday-science-7-center-of-mass-sara.mp3","./audio-pilot/everyday-science-8-pitch-frequency-sara.mp3","./audio-pilot/everyday-science-9-polarized-sunglasses-sara.mp3","./audio-pilot/home-systems-1-pressure-cooker-sara.mp3","./audio-pilot/home-systems-10-gas-smell-response-sara.mp3","./audio-pilot/home-systems-11-dishwasher-salt-sara.mp3","./audio-pilot/home-systems-12-concrete-hydration-sara.mp3","./audio-pilot/home-systems-13-pilot-hole-wood-sara.mp3","./audio-pilot/home-systems-14-extension-reel-heat-sara.mp3","./audio-pilot/home-systems-15-silicone-vs-acrylic-sealant-sara.mp3","./audio-pilot/home-systems-2-breaker-vs-fuse-sara.mp3","./audio-pilot/home-systems-3-grounding-purpose-sara.mp3","./audio-pilot/home-systems-4-parallel-home-circuits-sara.mp3","./audio-pilot/home-systems-5-extension-voltage-drop-sara.mp3","./audio-pilot/home-systems-6-check-valve-sara.mp3","./audio-pilot/home-systems-7-expansion-vessel-heating-sara.mp3","./audio-pilot/home-systems-8-pipe-thermal-expansion-sara.mp3","./audio-pilot/home-systems-9-oil-down-drain-sara.mp3","./favicon.ico","./icon-192.png","./icon-512.png","./index.html","./manifest.json","./metadata.json"];
/* global CACHE, CACHE_PREFIX, ASSETS */
let download;

async function report(status, completed, reason) {
  const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const client of clients) client.postMessage({ type: 'LUMA_OFFLINE_STATUS', scope: self.registration.scope, status, completed, total: ASSETS.length, reason });
}

async function inspectCache() {
  const cache = await caches.open(CACHE);
  const entries = await Promise.all(ASSETS.map(path => cache.match(new URL(path, self.registration.scope))));
  const completed = entries.filter(Boolean).length;
  await report(completed === ASSETS.length ? 'ready' : 'incomplete', completed);
}

function prepareOffline() {
  if (download) return download;
  download = (async () => {
    let completed = 0;
    try {
      const cache = await caches.open(CACHE);
      await report('downloading', completed);
      for (const path of ASSETS) {
        const url = new URL(path, self.registration.scope);
        if (!(await cache.match(url))) {
          const abort = new AbortController();
          const timeout = setTimeout(() => abort.abort(), 45000);
          try {
            const response = await fetch(url, { cache: 'reload', signal: abort.signal });
            if (!response.ok || response.status === 206) throw new Error('Offline asset unavailable');
            await cache.put(url, response);
          } finally { clearTimeout(timeout); }
        }
        completed += 1;
        await report('downloading', completed);
      }
      await report('ready', completed);
    } catch (error) {
      await report('error', completed, error.name === 'QuotaExceededError' ? 'quota' : 'network');
      throw error;
    }
  })().finally(() => { download = undefined; });
  return download;
}

self.addEventListener('install', event => { event.waitUntil(prepareOffline()); });
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Keep older caches while another app window may still need its assets.
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (clients.length <= 1) {
      const keys = await caches.keys();
      await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE).map(key => caches.delete(key)));
    }
    await self.clients.claim();
    await inspectCache();
  })());
});
self.addEventListener('message', event => {
  if (event.data?.type === 'LUMA_OFFLINE_STATUS') event.waitUntil(inspectCache());
  if (event.data?.type === 'LUMA_DOWNLOAD_OFFLINE') event.waitUntil(prepareOffline().catch(() => undefined));
  if (event.data?.type === 'LUMA_ACTIVATE_UPDATE') event.waitUntil(self.skipWaiting());
});

async function cachedResponse(request, response) {
  const range = request.headers.get('range');
  if (!range) return response;
  const blob = await response.blob();
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  const suffix = match && match[1] === '';
  const start = suffix ? Math.max(0, blob.size - Number(match[2])) : Number(match?.[1]);
  const end = suffix || match?.[2] === '' ? blob.size - 1 : Math.min(blob.size - 1, Number(match?.[2]));
  if (!match || (!match[1] && !match[2]) || !Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start > end || start >= blob.size) {
    return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + blob.size } });
  }
  const headers = new Headers(response.headers);
  headers.delete('Content-Encoding');
  headers.delete('Transfer-Encoding');
  headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + blob.size);
  headers.set('Content-Length', String(end - start + 1));
  headers.set('Accept-Ranges', 'bytes');
  return new Response(blob.slice(start, end + 1, blob.type), { status: 206, headers });
}
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    if (event.request.mode === 'navigate') {
      return (await cache.match(new URL('./index.html', self.registration.scope))) || fetch(event.request);
    }
    const cached = (await cache.match(event.request)) || (await caches.match(event.request));
    return cached ? cachedResponse(event.request, cached) : fetch(event.request);
  }));
});
