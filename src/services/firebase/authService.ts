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
import { auth, isFirebaseConfigured } from './firebaseConfig';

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

  /**
   * Returns the currently signed-in user, or loads the persisted local profile.
   */
  static async getCurrentUser(): Promise<UserAccount | null> {
    if (this.cachedUser) return this.cachedUser;

    if (isFirebaseConfigured() && auth?.currentUser) {
      this.cachedUser = formatFirebaseUser(auth.currentUser);
      return this.cachedUser;
    }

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
   * Ensures the user has an active identity (either via Firebase Anonymous Auth or persistent local profile).
   */
  static async ensureAuthenticated(): Promise<UserAccount> {
    const existing = await this.getCurrentUser();
    if (existing) return existing;

    if (isFirebaseConfigured() && auth) {
      try {
        const cred = await signInAnonymously(auth);
        const formatted = formatFirebaseUser(cred.user);
        this.cachedUser = formatted;
        await AsyncStorage.setItem(LOCAL_USER_STORAGE_KEY, JSON.stringify(formatted));
        return formatted;
      } catch (error) {
        console.warn('[AuthService] Firebase anonymous sign in failed, falling back to local profile:', error);
      }
    }

    // Offline / Mock / Local Profile fallback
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
      try {
        await updateProfile(auth.currentUser, { displayName: cleanName });
      } catch (err) {
        console.warn('[AuthService] Failed updating Firebase profile:', err);
      }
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
      throw new Error('Firebase credentials are not configured yet. Set your API key in firebaseConfig.ts');
    }

    const cred = await signInWithEmailAndPassword(auth, email.trim(), pass);
    const formatted = formatFirebaseUser(cred.user);
    this.cachedUser = formatted;
    await AsyncStorage.setItem(LOCAL_USER_STORAGE_KEY, JSON.stringify(formatted));
    return formatted;
  }

  /**
   * Register with email and password.
   */
  static async signUpWithEmail(email: string, pass: string, displayName?: string): Promise<UserAccount> {
    if (!isFirebaseConfigured() || !auth) {
      throw new Error('Firebase credentials are not configured yet. Set your API key in firebaseConfig.ts');
    }

    const cred = await createUserWithEmailAndPassword(auth, email.trim(), pass);
    if (displayName) {
      await updateProfile(cred.user, { displayName: displayName.trim() });
    }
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
          const user = formatFirebaseUser(fbUser);
          this.cachedUser = user;
          callback(user);
        } else {
          this.cachedUser = null;
          callback(null);
        }
      });
    }

    // In mock/local mode, fire once with cached or local profile
    this.getCurrentUser().then(callback);
    return () => {};
  }
}

