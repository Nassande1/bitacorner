import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { ExpirationPlugin } from 'workbox-expiration';
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { CacheFirst } from 'workbox-strategies';

interface SwPushEvent extends Event {
  data?: {
    json: () => unknown;
    text: () => string;
  } | null;
  waitUntil: (promise: Promise<unknown>) => void;
}

interface SwNotificationClickEvent extends Event {
  action?: string;
  notification: {
    data?: { url?: string };
    close: () => void;
  };
  waitUntil: (promise: Promise<unknown>) => void;
}

interface SwWindowClient {
  url: string;
  focus: () => Promise<SwWindowClient>;
  navigate?: (url: string) => Promise<SwWindowClient | null>;
}

interface SwGlobalScope {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>;
  location: Location;
  skipWaiting: () => Promise<void>;
  clients: {
    claim: () => Promise<void>;
    matchAll: (options?: { type?: string; includeUncontrolled?: boolean }) => Promise<SwWindowClient[]>;
    openWindow: (url: string) => Promise<SwWindowClient | null>;
  };
  registration: {
    getNotifications?: (filter?: { tag?: string }) => Promise<Array<{ close: () => void }>>;
    showNotification: (
      title: string,
      options?: {
        body?: string;
        icon?: string;
        badge?: string;
        tag?: string;
        requireInteraction?: boolean;
        renotify?: boolean;
        vibrate?: number[];
        actions?: Array<{ action: string; title: string }>;
        data?: { url?: string };
      }
    ) => Promise<void>;
  };
  addEventListener: (type: string, listener: (event: Event) => void) => void;
}

const sw = self as unknown as SwGlobalScope;

cleanupOutdatedCaches();
precacheAndRoute((self as unknown as SwGlobalScope).__WB_MANIFEST || []);

sw.addEventListener('install', () => {
  void sw.skipWaiting();
});

sw.addEventListener('message', (rawEvent: Event) => {
  const event = rawEvent as MessageEvent<{ type?: unknown }>;
  if (event.data && event.data.type === 'SKIP_WAITING') {
    void sw.skipWaiting();
  }
});

sw.addEventListener('activate', (event: Event) => {
  (event as SwPushEvent).waitUntil(sw.clients.claim());
});

try {
  const navHandler = createHandlerBoundToURL('/index.html');
  const navRoute = new NavigationRoute(navHandler, {
    denylist: [
      /^\/__\//,
      /^\/api\//,
      /^\/auth\//,
      /^\/\.well-known\//,
      /^\/privacy(\.html)?$/,
      /^\/terms(\.html)?$/,
    ],
  });
  registerRoute(navRoute);
} catch {
  // Ignore if index.html is not precached in non-standard environment
}

registerRoute(
  ({ url }) => url.origin === 'https://fonts.googleapis.com',
  new CacheFirst({
    cacheName: 'google-fonts-cache',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 10,
        maxAgeSeconds: 60 * 60 * 24 * 365,
      }),
      new CacheableResponsePlugin({
        statuses: [0, 200],
      }),
    ],
  })
);

registerRoute(
  ({ url }) => url.origin === 'https://fonts.gstatic.com',
  new CacheFirst({
    cacheName: 'gstatic-fonts-cache',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 10,
        maxAgeSeconds: 60 * 60 * 24 * 365,
      }),
      new CacheableResponsePlugin({
        statuses: [0, 200],
      }),
    ],
  })
);

sw.addEventListener('push', (rawEvent: Event) => {
  const event = rawEvent as SwPushEvent;
  let title = 'Bitacorner';
  let body = 'You have a new update on Bitacorner.';
  let url = '/';
  let tag = 'bitacorner';

  try {
    const parsed = event.data?.json() as
      | { title?: unknown; body?: unknown; url?: unknown; tag?: unknown }
      | undefined;
    if (parsed && typeof parsed === 'object') {
      if (typeof parsed.title === 'string' && parsed.title.trim()) {
        title = parsed.title.trim();
      }
      if (typeof parsed.body === 'string' && parsed.body.trim()) {
        body = parsed.body.trim();
      }
      if (typeof parsed.url === 'string' && parsed.url.startsWith('/')) {
        url = parsed.url;
      }
      if (typeof parsed.tag === 'string' && parsed.tag.trim()) {
        tag = parsed.tag.trim();
      }
    }
  } catch {
    const text = event.data?.text();
    if (text && text.trim()) {
      body = text.trim();
    }
  }

  const isIncomingCall = tag.startsWith('bc_call_');
  const isMissedCall = tag.startsWith('bc_missed_');
  const showMissedOrAlert = async () => {
    if (isMissedCall) {
      const callId = tag.slice('bc_missed_'.length);
      if (callId && typeof sw.registration.getNotifications === 'function') {
        try {
          const active = await sw.registration.getNotifications({ tag: `bc_call_${callId}` });
          for (const n of active) n.close();
        } catch {
          // Ignore notification lookup errors
        }
      }
    }
    await sw.registration.showNotification(title, {
      body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag,
      requireInteraction: isIncomingCall,
      renotify: isIncomingCall,
      ...(isIncomingCall
        ? {
            vibrate: [300, 150, 300, 150, 300],
            actions: [
              { action: 'answer', title: 'Answer' },
              { action: 'dismiss', title: 'Dismiss' },
            ],
          }
        : {}),
      data: { url },
    });
  };
  event.waitUntil(showMissedOrAlert());
});

sw.addEventListener('notificationclick', (rawEvent: Event) => {
  const event = rawEvent as SwNotificationClickEvent;
  event.notification.close();
  if (event.action === 'dismiss') return;
  const targetPath =
    typeof event.notification.data?.url === 'string' &&
    event.notification.data.url.startsWith('/')
      ? event.notification.data.url
      : '/';
  const targetAbsolute = new URL(targetPath, sw.location.origin).href;

  event.waitUntil(
    sw.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then(async (clientList) => {
        for (const client of clientList) {
          if (client.url.startsWith(sw.location.origin)) {
            if (typeof client.navigate === 'function') {
              try {
                await client.navigate(targetAbsolute);
              } catch {
                // Ignore navigate failure
              }
            }
            return client.focus();
          }
        }
        return sw.clients.openWindow(targetAbsolute);
      })
  );
});
