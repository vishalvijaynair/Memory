import {
  signInAnonymously,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth, isFirebaseConfigured, getFirebaseInitError } from './firebaseConfig';

const LOCAL_USER_STORAGE_KEY = '@memory_local_user_profile';

export interface UserAccount {
  uid: string;
  displayName: string;
  isAnonymous: boolean;
}

const formatFirebaseUser = (user: FirebaseUser): UserAccount => ({
  uid: user.uid,
  displayName: user.displayName || 'Friend',
  isAnonymous: user.isAnonymous,
});

let cachedUser: UserAccount | null = null;
let authPromise: Promise<UserAccount> | null = null;
let lastAuthError: string | null = null;

export const AuthService = {
  getLastAuthError(): string | null {
    return lastAuthError || getFirebaseInitError();
  },

  async getCurrentUser(): Promise<UserAccount | null> {
    if (isFirebaseConfigured()) {
      if (!auth) return null;
      await auth.authStateReady();
      if (!auth.currentUser) return null;
      cachedUser = formatFirebaseUser(auth.currentUser);
      return cachedUser;
    }

    if (cachedUser) return cachedUser;
    try {
      const raw = await AsyncStorage.getItem(LOCAL_USER_STORAGE_KEY);
      cachedUser = raw ? JSON.parse(raw) : null;
      return cachedUser;
    } catch {
      return null;
    }
  },

  ensureAuthenticated(): Promise<UserAccount> {
    if (authPromise) return authPromise;
    authPromise = this._ensureInternal().finally(() => {
      authPromise = null;
    });
    return authPromise;
  },

  async _ensureInternal(): Promise<UserAccount> {
    if (isFirebaseConfigured()) {
      if (!auth) {
        const msg = getFirebaseInitError() || 'Firebase Auth not initialized';
        lastAuthError = msg;
        throw new Error(msg);
      }

      await auth.authStateReady();
      if (auth.currentUser) {
        lastAuthError = null;
        cachedUser = formatFirebaseUser(auth.currentUser);
        return cachedUser;
      }

      try {
        const cred = await signInAnonymously(auth);
        lastAuthError = null;
        cachedUser = formatFirebaseUser(cred.user);
        return cachedUser;
      } catch (error: any) {
        lastAuthError = error?.message || 'Anonymous sign-in failed';
        console.warn('[AuthService] Anonymous sign-in failed:', error);
        throw error;
      }
    }

    const existing = await this.getCurrentUser();
    if (existing) return existing;

    const mockUser: UserAccount = {
      uid: 'usr_' + Math.random().toString(36).substring(2, 10),
      displayName: 'You',
      isAnonymous: true,
    };
    cachedUser = mockUser;
    await AsyncStorage.setItem(LOCAL_USER_STORAGE_KEY, JSON.stringify(mockUser));
    return mockUser;
  },

  subscribeToAuthState(callback: (user: UserAccount | null) => void): () => void {
    if (isFirebaseConfigured() && auth) {
      return onAuthStateChanged(auth, (fbUser) => {
        if (fbUser) {
          lastAuthError = null;
          cachedUser = formatFirebaseUser(fbUser);
          callback(cachedUser);
        } else {
          cachedUser = null;
          callback(null);
        }
      });
    }
    this.getCurrentUser().then(callback);
    return () => {};
  },
};
