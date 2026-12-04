import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence, getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';
import {
  FIREBASE_API_KEY,
  FIREBASE_AUTH_DOMAIN,
  FIREBASE_PROJECT_ID,
  FIREBASE_STORAGE_BUCKET,
  FIREBASE_MESSAGING_SENDER_ID,
  FIREBASE_APP_ID,
} from '@env';

/**
 * Firebase Configuration for Memory App.
 *
 * Credentials are read safely from `.env` (which is git-ignored).
 * To connect to your real Firebase project:
 * 1. Open `.env` (or copy from `.env.example`).
 * 2. Paste your project credentials.
 * 3. Re-run or restart Metro with `npx react-native start --reset-cache`.
 */
export const FIREBASE_CONFIG = {
  apiKey: FIREBASE_API_KEY || 'PLACEHOLDER_FIREBASE_API_KEY',
  authDomain: FIREBASE_AUTH_DOMAIN || 'memory-app-placeholder.firebaseapp.com',
  projectId: FIREBASE_PROJECT_ID || 'memory-app-placeholder',
  storageBucket: FIREBASE_STORAGE_BUCKET || 'memory-app-placeholder.appspot.com',
  messagingSenderId: FIREBASE_MESSAGING_SENDER_ID || '123456789012',
  appId: FIREBASE_APP_ID || '1:123456789012:web:placeholder_app_id',
};

export const isFirebaseConfigured = (): boolean => {
  return (
    Boolean(FIREBASE_CONFIG.apiKey) &&
    FIREBASE_CONFIG.apiKey !== 'PLACEHOLDER_FIREBASE_API_KEY' &&
    FIREBASE_CONFIG.projectId !== 'memory-app-placeholder'
  );
};

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

try {
  if (isFirebaseConfigured()) {
    if (getApps().length === 0) {
      app = initializeApp(FIREBASE_CONFIG);
      auth = initializeAuth(app, {
        persistence: getReactNativePersistence(ReactNativeAsyncStorage),
      });
      db = getFirestore(app);
    } else {
      app = getApp();
      auth = getAuth(app);
      db = getFirestore(app);
    }
  }
} catch (error) {
  console.warn('[Firebase] Initialization error or running in offline mode:', error);
}

export { app, auth, db };
