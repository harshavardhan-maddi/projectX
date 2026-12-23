/* ProjectX service worker: shows notifications sent to this device and opens the
   right page when one is tapped. It does not cache anything, so the site is always fresh. */

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { body: event.data ? event.data.text() : '' };
  }
  const url = new URL(data.url || '/', self.location.origin);

  event.waitUntil(
    (async () => {
      // Already looking at that very page (e.g. the open chat): no need to ring
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const watching = windows.some(
        (w) => w.focused && w.visibilityState === 'visible' && new URL(w.url).pathname === url.pathname,
      );
      if (watching) return;
      await self.registration.showNotification(data.title || 'ProjectX', {
        body: data.body || '',
        icon: '/icons/icon-192.png',
        badge: '/icons/badge-96.png',
        tag: data.tag || undefined,
        renotify: !!data.tag,
        data: { url: url.pathname + url.search + url.hash },
      });
    })(),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const open = windows.find((w) => new URL(w.url).origin === self.location.origin);
      if (open) {
        await open.focus();
        // The page moves there itself, without reloading
        open.postMessage({ type: 'px-open', url: target });
        return;
      }
      await self.clients.openWindow(target);
    })(),
  );
});
