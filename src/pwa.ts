import { registerSW } from 'virtual:pwa-register';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;
let isStandaloneInstalled = false;
let isIOSDevice = false;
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
    } else {
      registerSW({ immediate: true });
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
  isOnline: boolean;
} {
  syncStandaloneFlag();
  return {
    canPromptNativeInstall: Boolean(deferredInstallPrompt),
    isInstalled: isStandaloneInstalled,
    isIOS: isIOSDevice,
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
