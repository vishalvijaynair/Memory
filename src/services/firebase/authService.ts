import {
  signInAnonymously,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  linkWithCredential,
  EmailAuthProvider,
  updateProfile,
  signOut as fbSignOut,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth, isFirebaseConfigured, getFirebaseInitError } from './firebaseConfig';

const LOCAL_USER_STORAGE_KEY = '@memory_local_user_profile';

export interface UserAccount {
  uid: string;
  displayName: string;
  email?: string | null;
  isAnonymous: boolean;
}

const formatFirebaseUser = (user: FirebaseUser): UserAccount => ({
  uid: user.uid,
  displayName: user.displayName || (user.email ? user.email.split('@')[0] : 'Friend'),
  email: user.email,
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
      email: null,
      isAnonymous: true,
    };
    cachedUser = mockUser;
    await AsyncStorage.setItem(LOCAL_USER_STORAGE_KEY, JSON.stringify(mockUser));
    return mockUser;
  },

  /**
   * Registers an Email/Password account. If currently signed in anonymously, links
   * the email credential to the existing anonymous UID so Shared Circles stay intact.
   */
  async signUpOrUpgradeEmail(
    email: string,
    password: string,
    displayName?: string
  ): Promise<UserAccount> {
    if (!isFirebaseConfigured() || !auth) {
      throw new Error('Firebase is not configured.');
    }

    const cleanEmail = email.trim();
    await auth.authStateReady();

    let fbUser: FirebaseUser;
    if (auth.currentUser && auth.currentUser.isAnonymous) {
      const credential = EmailAuthProvider.credential(cleanEmail, password);
      const linked = await linkWithCredential(auth.currentUser, credential);
      fbUser = linked.user;
    } else {
      const created = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      fbUser = created.user;
    }

    if (displayName?.trim()) {
      await updateProfile(fbUser, { displayName: displayName.trim() });
    }

    lastAuthError = null;
    cachedUser = formatFirebaseUser(fbUser);
    return cachedUser;
  },

  async signInWithEmail(email: string, password: string): Promise<UserAccount> {
    if (!isFirebaseConfigured() || !auth) {
      throw new Error('Firebase is not configured.');
    }

    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    lastAuthError = null;
    cachedUser = formatFirebaseUser(cred.user);
    return cachedUser;
  },

  async signOut(): Promise<void> {
    if (isFirebaseConfigured() && auth) {
      await fbSignOut(auth);
    }
    cachedUser = null;
    await AsyncStorage.removeItem(LOCAL_USER_STORAGE_KEY);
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
