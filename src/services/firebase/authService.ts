import {
  signInAnonymously,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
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
  photoURL?: string | null;
}

const formatFirebaseUser = (user: FirebaseUser): UserAccount => ({
  uid: user.uid,
  displayName: user.displayName || 'Friend',
  email: user.email,
  isAnonymous: user.isAnonymous,
  photoURL: user.photoURL,
});

export class AuthService {
  private static cachedUser: UserAccount | null = null;
  private static authPromise: Promise<UserAccount> | null = null;
  private static lastAuthError: string | null = null;

  static getLastAuthError(): string | null {
    return this.lastAuthError || getFirebaseInitError();
  }

  /**
   * Returns the active authenticated user.
   * When Firebase is configured, strictly uses real Firebase Auth (`auth.currentUser`)
   * instead of stale local-only mock profiles.
   */
  static async getCurrentUser(): Promise<UserAccount | null> {
    if (isFirebaseConfigured()) {
      if (!auth) return null;
      await auth.authStateReady();
      if (auth.currentUser) {
        this.cachedUser = formatFirebaseUser(auth.currentUser);
        return this.cachedUser;
      }
      return null;
    }

    if (this.cachedUser) return this.cachedUser;

    try {
      const raw = await AsyncStorage.getItem(LOCAL_USER_STORAGE_KEY);
      if (raw) {
        this.cachedUser = JSON.parse(raw);
        return this.cachedUser;
      }
    } catch {
      // Fall through
    }

    return null;
  }

  /**
   * Ensures the user has an active Firebase identity (signing in anonymously if needed).
   * Deduplicates concurrent calls on app startup.
   */
  static async ensureAuthenticated(): Promise<UserAccount> {
    if (this.authPromise) {
      return this.authPromise;
    }

    this.authPromise = this._ensureAuthenticatedInternal().finally(() => {
      this.authPromise = null;
    });

    return this.authPromise;
  }

  private static async _ensureAuthenticatedInternal(): Promise<UserAccount> {
    if (isFirebaseConfigured()) {
      if (!auth) {
        const errMsg = getFirebaseInitError() || 'Firebase Auth not initialized';
        this.lastAuthError = errMsg;
        throw new Error(errMsg);
      }

      await auth.authStateReady();

      if (auth.currentUser) {
        this.lastAuthError = null;
        const formatted = formatFirebaseUser(auth.currentUser);
        this.cachedUser = formatted;
        await AsyncStorage.setItem(LOCAL_USER_STORAGE_KEY, JSON.stringify(formatted));
        return formatted;
      }

      try {
        const cred = await signInAnonymously(auth);
        this.lastAuthError = null;
        const formatted = formatFirebaseUser(cred.user);
        this.cachedUser = formatted;
        await AsyncStorage.setItem(LOCAL_USER_STORAGE_KEY, JSON.stringify(formatted));
        return formatted;
      } catch (error: any) {
        this.lastAuthError = error?.message || 'Anonymous sign-in failed';
        console.warn('[AuthService] Firebase anonymous sign-in failed:', error);
        throw error;
      }
    }

    // Offline / Unconfigured fallback only when `.env` does not contain Firebase credentials
    const existingLocal = await this.getCurrentUser();
    if (existingLocal) return existingLocal;

    const localUid = 'usr_' + Math.random().toString(36).substring(2, 10);
    const mockUser: UserAccount = {
      uid: localUid,
      displayName: 'You',
      email: null,
      isAnonymous: true,
      photoURL: null,
    };

    this.cachedUser = mockUser;
    await AsyncStorage.setItem(LOCAL_USER_STORAGE_KEY, JSON.stringify(mockUser));
    return mockUser;
  }

  /**
   * Update the user's display name.
   */
  static async updateDisplayName(name: string): Promise<void> {
    const cleanName = name.trim();
    if (!cleanName) return;

    if (isFirebaseConfigured() && auth?.currentUser) {
      await updateProfile(auth.currentUser, { displayName: cleanName });
    }

    const current = (await this.getCurrentUser()) || (await this.ensureAuthenticated());
    const updated: UserAccount = { ...current, displayName: cleanName };
    this.cachedUser = updated;
    await AsyncStorage.setItem(LOCAL_USER_STORAGE_KEY, JSON.stringify(updated));
  }

  /**
   * Sign in with email and password.
   */
  static async signInWithEmail(email: string, pass: string): Promise<UserAccount> {
    if (!isFirebaseConfigured() || !auth) {
      throw new Error('Firebase credentials are not configured in .env');
    }

    const cred = await signInWithEmailAndPassword(auth, email.trim(), pass);
    this.lastAuthError = null;
    const formatted = formatFirebaseUser(cred.user);
    this.cachedUser = formatted;
    await AsyncStorage.setItem(LOCAL_USER_STORAGE_KEY, JSON.stringify(formatted));
    return formatted;
  }

  /**
   * Register with email and password.
   */
  static async signUpWithEmail(
    email: string,
    pass: string,
    displayName?: string
  ): Promise<UserAccount> {
    if (!isFirebaseConfigured() || !auth) {
      throw new Error('Firebase credentials are not configured in .env');
    }

    const cred = await createUserWithEmailAndPassword(auth, email.trim(), pass);
    if (displayName) {
      await updateProfile(cred.user, { displayName: displayName.trim() });
    }
    this.lastAuthError = null;
    const formatted = formatFirebaseUser(cred.user);
    this.cachedUser = formatted;
    await AsyncStorage.setItem(LOCAL_USER_STORAGE_KEY, JSON.stringify(formatted));
    return formatted;
  }

  /**
   * Sign out current user.
   */
  static async signOut(): Promise<void> {
    if (isFirebaseConfigured() && auth) {
      await fbSignOut(auth);
    }
    this.cachedUser = null;
    await AsyncStorage.removeItem(LOCAL_USER_STORAGE_KEY);
  }

  /**
   * Listen for authentication state changes.
   */
  static subscribeToAuthState(callback: (user: UserAccount | null) => void): () => void {
    if (isFirebaseConfigured() && auth) {
      return onAuthStateChanged(auth, (fbUser) => {
        if (fbUser) {
          this.lastAuthError = null;
          const user = formatFirebaseUser(fbUser);
          this.cachedUser = user;
          callback(user);
        } else {
          this.cachedUser = null;
          callback(null);
        }
      });
    }

    this.getCurrentUser().then(callback);
    return () => {};
  }
}
