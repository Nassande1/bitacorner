import { registerSW } from 'virtual:pwa-register';
import { apiUrl } from './apiBase';
import { auth } from './firebase';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;
let isStandaloneInstalled = false;
let isIOSDevice = false;
let isAndroidDevice = false;
let pwaInitialized = false;
const listeners = new Set<() => void>();

function notifyListeners(): void {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // Ignore listener errors
    }
  });
}

function syncStandaloneFlag(): void {
  if (typeof window === 'undefined') return;
  const nav = window.navigator as unknown as { standalone?: boolean };
  isStandaloneInstalled =
    window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true;
}

export function initPwaSupport(): void {
  if (pwaInitialized || typeof window === 'undefined') return;
  pwaInitialized = true;

  syncStandaloneFlag();
  const ua = window.navigator.userAgent.toLowerCase();
  isIOSDevice = /iphone|ipad|ipod/.test(ua);
  isAndroidDevice = /android/.test(ua);

  window.addEventListener('beforeinstallprompt', (event: Event) => {
    event.preventDefault();
    deferredInstallPrompt = event as BeforeInstallPromptEvent;
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    isStandaloneInstalled = true;
    deferredInstallPrompt = null;
    notifyListeners();
  });

  window.addEventListener('online', notifyListeners);
  window.addEventListener('offline', notifyListeners);

  try {
    if (import.meta.env.DEV) {
      if ('serviceWorker' in window.navigator) {
        void window.navigator.serviceWorker.getRegistrations().then((regs) => {
          regs.forEach((reg) => {
            void reg.unregister();
          });
        });
      }
    } else if ('serviceWorker' in window.navigator) {
      let hasActiveController = Boolean(window.navigator.serviceWorker.controller);
      let reloadingOnUpdate = false;
      let lastUpdateCheckAt = 0;

      const triggerSafeReload = () => {
        if (reloadingOnUpdate) return;
        reloadingOnUpdate = true;
        window.location.reload();
      };

      const activateWaitingWorker = (reg: ServiceWorkerRegistration) => {
        if (reg.waiting) {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
      };

      const attachRegistrationListeners = (reg: ServiceWorkerRegistration) => {
        activateWaitingWorker(reg);
        reg.addEventListener('updatefound', () => {
          const nextWorker = reg.installing;
          if (!nextWorker) return;
          nextWorker.addEventListener('statechange', () => {
            if (nextWorker.state === 'installed' && window.navigator.serviceWorker.controller) {
              nextWorker.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });
      };

      const checkForAppUpdate = (force = false) => {
        const now = Date.now();
        if (!force && now - lastUpdateCheckAt < 30_000) return;
        lastUpdateCheckAt = now;
        void window.navigator.serviceWorker
          .getRegistration()
          .then((reg) => {
            if (!reg) return;
            activateWaitingWorker(reg);
            return reg.update();
          })
          .catch(() => undefined);
      };

      window.navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (hasActiveController) {
          triggerSafeReload();
        } else {
          hasActiveController = true;
        }
      });

      registerSW({
        immediate: true,
        onRegisteredSW(_swUrl, registration) {
          if (registration) {
            attachRegistrationListeners(registration);
            void registration.update().catch(() => undefined);
          }
        },
      });

      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          checkForAppUpdate();
        }
      });
      window.addEventListener('focus', () => checkForAppUpdate());
      window.addEventListener('online', () => checkForAppUpdate(true));
      window.setInterval(() => {
        if (document.visibilityState === 'visible') {
          checkForAppUpdate(true);
        }
      }, 180_000);
    }
  } catch {
    // Service worker registration skipped if blocked in embedded preview
  }
}

export function onPwaStateChange(callback: () => void): () => void {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

export function getPwaInstallState(): {
  canPromptNativeInstall: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  isOnline: boolean;
} {
  syncStandaloneFlag();
  return {
    canPromptNativeInstall: Boolean(deferredInstallPrompt),
    isInstalled: isStandaloneInstalled,
    isIOS: isIOSDevice,
    isAndroid: isAndroidDevice,
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  };
}

export async function triggerNativePwaInstall(): Promise<boolean> {
  if (!deferredInstallPrompt) return false;
  await deferredInstallPrompt.prompt();
  const { outcome } = await deferredInstallPrompt.userChoice;
  if (outcome === 'accepted') {
    isStandaloneInstalled = true;
    deferredInstallPrompt = null;
    notifyListeners();
    return true;
  }
  return false;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isWebPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export async function subscribeToBackgroundPush(): Promise<{
  ok: boolean;
  reason?: string;
}> {
  if (!isWebPushSupported()) {
    return { ok: false, reason: 'Background push requires Chrome, Edge, or installed iOS PWA.' };
  }
  if (!auth.currentUser) {
    return { ok: false, reason: 'Sign in with Google first.' };
  }
  if (Notification.permission !== 'granted') {
    return { ok: false, reason: 'Notification permission is not granted.' };
  }

  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) {
      return {
        ok: false,
        reason: import.meta.env.DEV
          ? 'Browser alerts active here; background push activates on the live bitacorn.cfd build.'
          : 'Service worker is still preparing. Refresh once and try again.',
      };
    }

    const keyRes = await fetch(apiUrl('/api/push/public-key'), { cache: 'no-store' });
    if (!keyRes.ok) {
      return { ok: false, reason: 'Push server public key unavailable.' };
    }
    const { publicKey } = (await keyRes.json()) as { publicKey?: string };
    if (!publicKey) {
      return { ok: false, reason: 'Push key missing on server.' };
    }

    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
    }

    const idToken = await auth.currentUser.getIdToken();
    const saveRes = await fetch(apiUrl('/api/push/subscribe'), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ subscription: sub.toJSON() }),
    });
    if (!saveRes.ok) {
      return { ok: false, reason: 'Could not register device for background push.' };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error ? err.message : 'Background push setup failed',
    };
  }
}

export async function getBackgroundPushActive(): Promise<boolean> {
  if (!isWebPushSupported() || Notification.permission !== 'granted') return false;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return false;
    const sub = await reg.pushManager.getSubscription();
    return Boolean(sub);
  } catch {
    return false;
  }
}
