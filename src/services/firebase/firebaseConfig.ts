import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  initializeAuth,
  getReactNativePersistence,
  getAuth,
  Auth,
} from 'firebase/auth';
import { initializeFirestore, getFirestore, Firestore } from 'firebase/firestore';
import AsyncStorage, { createAsyncStorage } from '@react-native-async-storage/async-storage';
import {
  FIREBASE_API_KEY,
  FIREBASE_AUTH_DOMAIN,
  FIREBASE_PROJECT_ID,
  FIREBASE_STORAGE_BUCKET,
  FIREBASE_MESSAGING_SENDER_ID,
  FIREBASE_APP_ID,
  GOOGLE_WEB_CLIENT_ID,
} from '@env';

export const FIREBASE_CONFIG = {
  apiKey: FIREBASE_API_KEY || 'PLACEHOLDER_FIREBASE_API_KEY',
  authDomain: FIREBASE_AUTH_DOMAIN || 'memory-app-placeholder.firebaseapp.com',
  projectId: FIREBASE_PROJECT_ID || 'memory-app-placeholder',
  storageBucket: FIREBASE_STORAGE_BUCKET || 'memory-app-placeholder.appspot.com',
  messagingSenderId: FIREBASE_MESSAGING_SENDER_ID || '123456789012',
  appId: FIREBASE_APP_ID || '1:123456789012:web:placeholder_app_id',
};

export const GOOGLE_SIGNIN_WEB_CLIENT_ID =
  GOOGLE_WEB_CLIENT_ID && !GOOGLE_WEB_CLIENT_ID.startsWith('your_google_')
    ? GOOGLE_WEB_CLIENT_ID.trim()
    : '';

export const isGoogleSignInConfigured = (): boolean => Boolean(GOOGLE_SIGNIN_WEB_CLIENT_ID);

export const isFirebaseConfigured = (): boolean => {
  return (
    Boolean(FIREBASE_CONFIG.apiKey) &&
    FIREBASE_CONFIG.apiKey !== 'PLACEHOLDER_FIREBASE_API_KEY' &&
    Boolean(FIREBASE_CONFIG.projectId) &&
    FIREBASE_CONFIG.projectId !== 'memory-app-placeholder'
  );
};

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let initError: string | null = null;

try {
  if (isFirebaseConfigured()) {
    const isNewApp = getApps().length === 0;
    app = isNewApp ? initializeApp(FIREBASE_CONFIG) : getApp();

    // Initialize Auth with AsyncStorage v3 persistence (and safe fallback if already initialized or bundled without RN persistence)
    try {
      const authStorage =
        typeof createAsyncStorage === 'function'
          ? createAsyncStorage('firebase_auth')
          : AsyncStorage;

      if (isNewApp && typeof getReactNativePersistence === 'function') {
        auth = initializeAuth(app, {
          persistence: getReactNativePersistence(authStorage),
        });
      } else {
        auth = getAuth(app);
      }
    } catch (authErr: any) {
      // Fast Refresh or non-RN bundle fallback
      try {
        auth = getAuth(app);
      } catch {
        initError = authErr?.message || 'Firebase Auth failed to initialize';
        console.warn('[Firebase] Auth init error:', authErr);
      }
    }

    // Initialize Firestore with ignoreUndefinedProperties so optional fields never crash writes
    try {
      if (isNewApp) {
        db = initializeFirestore(app, {
          ignoreUndefinedProperties: true,
        });
      } else {
        db = getFirestore(app);
      }
    } catch (dbErr: any) {
      try {
        db = getFirestore(app);
      } catch {
        initError = dbErr?.message || 'Firestore failed to initialize';
        console.warn('[Firebase] Firestore init error:', dbErr);
      }
    }
  }
} catch (error: any) {
  initError = error?.message || 'Firebase initialization failed';
  console.warn('[Firebase] Initialization error:', error);
}

export const getFirebaseInitError = (): string | null => initError;

export { app, auth, db };
