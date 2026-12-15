import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  browserSessionPersistence,
  getAuth,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  inMemoryPersistence,
  type Auth,
} from 'firebase/auth';
import { getFirestore, initializeFirestore, doc, getDocFromServer, type Firestore } from 'firebase/firestore';
import { getRemoteConfig, isSupported, fetchAndActivate, getValue } from 'firebase/remote-config';
import firebaseConfig from '../firebase-applet-config.json';

const customHost =
  typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
const resolvedFirebaseConfig =
  customHost === 'bitacorn.cfd' || customHost === 'www.bitacorn.cfd'
    ? { ...firebaseConfig, authDomain: customHost }
    : firebaseConfig;

const app = getApps().length ? getApp() : initializeApp(resolvedFirebaseConfig);

function initCrossBrowserAuth(): Auth {
  try {
    return initializeAuth(app, {
      persistence: [
        indexedDBLocalPersistence,
        browserLocalPersistence,
        browserSessionPersistence,
        inMemoryPersistence,
      ],
      popupRedirectResolver: browserPopupRedirectResolver,
    });
  } catch {
    return getAuth(app);
  }
}

// Explicitly target the provisioned Firestore database ID
const firestoreDatabaseId =
  (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId ||
  'ai-studio-bitacorneraistud-2af7e1dd-277a-4ca1-93ce-3f78380df54a';

function initResilientFirestore(): Firestore {
  try {
    return initializeFirestore(
      app,
      { experimentalAutoDetectLongPolling: true },
      firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firestoreDatabaseId);
  }
}

export const db = initResilientFirestore();
export const auth = initCrossBrowserAuth();
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');
googleProvider.addScope('profile');
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function testConnection(): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch {
    // Ignore transient offline or rules errors during connectivity probes
  }
}

if (typeof window !== 'undefined') {
  void fetchBitacornerRemoteConfig();
}

export async function fetchBitacornerRemoteConfig(): Promise<string> {
  try {
    if (!(await isSupported())) {
      return '1';
    }
    const remoteConfig = getRemoteConfig(app);
    remoteConfig.defaultConfig = {
      bitacorner_config_version: '1',
    };
    await fetchAndActivate(remoteConfig);
    return getValue(remoteConfig, 'bitacorner_config_version').asString() || '1';
  } catch {
    return '1';
  }
}

