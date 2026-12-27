'use strict'; /* this address first showed Furqan Hifd alone; this clears what that version left behind, then removes itself */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('app-')) await caches.delete(k); await self.registration.unregister(); for (const c of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) if (['/', '/index.html'].includes(new URL(c.url).pathname)) c.navigate(c.url).catch(() => {}); })()));
