'use strict';
const contentRoot = new URL('classroom-196ce9483446b217/', self.registration.scope);
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== contentRoot.origin || !url.pathname.startsWith(contentRoot.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(contentRoot.href);
    const response = await cache.match(url.origin + url.pathname);
    return response || new Response('Please reopen a link from the final page of the course PDF.',{status:404,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  })());
});
