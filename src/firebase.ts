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
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import { getRemoteConfig, isSupported, fetchAndActivate, getValue } from 'firebase/remote-config';
import firebaseConfig from '../firebase-applet-config.json';

const customHost =
  typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
const resolvedFirebaseConfig =
  customHost === 'bitacorn.cfd' || customHost === 'www.bitacorn.cfd'
    ? { ...firebaseConfig, authDomain: 'bitacorn.cfd' }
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
export const db = getFirestore(app, firestoreDatabaseId);
export const auth = initCrossBrowserAuth();
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');
googleProvider.addScope('profile');
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

if (typeof window !== 'undefined') {
  void testConnection();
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

