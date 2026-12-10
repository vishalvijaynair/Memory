import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { AuthorInfo, Space, VaultSettings } from '../types';
import {
  StorageService,
  DEFAULT_PERSONAL_SPACE,
  DEFAULT_CLOUD_SPACE,
  DEFAULT_SPACES,
  DEFAULT_VAULT_SETTINGS,
} from '../services/storage';
import { AuthService, UserAccount } from '../services/firebase/authService';
import { isFirebaseConfigured } from '../services/firebase/firebaseConfig';
import { SpacesSyncService } from '../services/firebase/spacesSyncService';
import { ItemsSyncService } from '../services/firebase/itemsSyncService';
import { UserVaultSyncService, CLOUD_PERSONAL_SPACE_ID } from '../services/firebase/userVaultSyncService';
import { CircleCrypto } from '../services/crypto/circleCrypto';

export interface FirebaseConnectionStatus {
  configured: boolean;
  uid: string | null;
  displayName: string | null;
  email: string | null;
  isAnonymous: boolean;
  error: string | null;
}

interface SpacesContextType {
  spaces: Space[];
  activeSpaceId: string;
  activeSpace: Space;
  currentUser: UserAccount | null;
  isSignedIn: boolean;
  firebaseStatus: FirebaseConnectionStatus;
  isCloudUnlocked: boolean;
  hasCloudBackup: boolean;
  isVaultUnlocked: boolean;
  vaultSettings: VaultSettings;
  isPinModalVisible: boolean;
  pinModalMode: 'unlock' | 'setup' | 'change';
  pinModalTitle?: string;
  pinModalSubtitle?: string;
  buildItemAuthor: (existing?: AuthorInfo) => AuthorInfo | undefined;
  buildEditorAuthor: () => AuthorInfo | undefined;
  switchSpace: (spaceId: string) => Promise<boolean>;
  lockVault: () => void;
  openPinUnlock: (customTitle?: string, customSubtitle?: string) => void;
  openPinSetup: () => void;
  openPinChange: () => void;
  closePinModal: () => void;
  handleUnlockSuccess: () => void;
  setPin: (pin: string, question?: string, answer?: string) => Promise<boolean>;
  removePin: () => Promise<boolean>;
  createCircle: (data: {
    name: string;
    icon: string;
    color: string;
    description?: string;
    password: string;
  }) => Promise<Space>;
  joinCircleWithCode: (code: string, password: string) => Promise<Space>;
  deleteCircle: (spaceId: string) => Promise<void>;
  signInEmail: (
    email: string,
    password: string
  ) => Promise<{ user: UserAccount; cloudUnlocked: boolean; restoredCirclesCount: number }>;
  signUpEmail: (
    email: string,
    password: string,
    displayName?: string
  ) => Promise<{ user: UserAccount; cloudUnlocked: boolean; restoredCirclesCount: number }>;
  signInGoogle: () => Promise<{ user: UserAccount; hasBackup: boolean } | null>;
  signOutAccount: () => Promise<void>;
  unlockCloudVault: (passphrase: string) => Promise<{ restoredCirclesCount: number; initialized: boolean }>;
  refreshSpaces: () => Promise<void>;
  refreshVaultSettings: () => Promise<void>;
  retryFirebaseAuth: () => Promise<void>;
}

const SpacesContext = createContext<SpacesContextType | undefined>(undefined);

export const SpacesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [spaces, setSpaces] = useState<Space[]>(() => StorageService.getSpacesSync() || DEFAULT_SPACES);
  // First launch / cold start always opens directly on Local Note (offline private)
  const [activeSpaceId, setActiveSpaceId] = useState<string>('personal');
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isCloudUnlocked, setIsCloudUnlocked] = useState<boolean>(false);
  const [hasCloudBackup, setHasCloudBackup] = useState<boolean>(false);

  const [vaultSettings, setVaultSettings] = useState<VaultSettings>(
    () => StorageService.getVaultSettingsSync() || DEFAULT_VAULT_SETTINGS
  );
  const [isVaultUnlocked, setIsVaultUnlocked] = useState<boolean>(() =>
    StorageService.isVaultUnlockedSync()
  );

  const [pinModal, setPinModal] = useState<{
    visible: boolean;
    mode: 'unlock' | 'setup' | 'change';
    title?: string;
    subtitle?: string;
  }>({ visible: false, mode: 'unlock' });
  const [pendingSpaceSwitch, setPendingSpaceSwitch] = useState<string | null>(null);

  const refreshSpaces = useCallback(async () => {
    setSpaces(await StorageService.getSpaces());
  }, []);

  const refreshCloudState = useCallback(async (uid?: string) => {
    const key = await CircleCrypto.getCircleKey(CLOUD_PERSONAL_SPACE_ID);
    setIsCloudUnlocked(Boolean(key));
    if (uid) {
      setHasCloudBackup(await UserVaultSyncService.hasRemoteBackup(uid));
    } else {
      setHasCloudBackup(false);
    }
  }, []);

  const refreshVaultSettings = useCallback(async () => {
    const settings = await StorageService.getVaultSettings();
    setVaultSettings(settings);
    if (!settings.isPinSet) setIsVaultUnlocked(true);
  }, []);

  const retryFirebaseAuth = useCallback(async () => {
    try {
      setAuthError(null);
      const user = await AuthService.getCurrentUser();
      setCurrentUser(user);
      if (user && !user.isAnonymous) {
        await refreshCloudState(user.uid);
      } else {
        await refreshCloudState(undefined);
      }
    } catch (err: any) {
      setAuthError(err?.message || AuthService.getLastAuthError() || 'Authentication failed');
    }
  }, [refreshCloudState]);

  useEffect(() => {
    refreshSpaces();
    refreshVaultSettings();

    return AuthService.subscribeToAuthState((user) => {
      setAuthError(null);
      setCurrentUser(user);
      if (user && !user.isAnonymous) {
        refreshCloudState(user.uid);
      } else {
        refreshCloudState(undefined);
      }
    });
  }, [refreshSpaces, refreshVaultSettings, refreshCloudState]);

  useEffect(() => {
    if (!currentUser || currentUser.isAnonymous || !isFirebaseConfigured()) return;
    return SpacesSyncService.subscribeToUserSpaces(
      currentUser,
      (remoteSpaces) => {
        const merged = [DEFAULT_PERSONAL_SPACE, DEFAULT_CLOUD_SPACE, ...remoteSpaces];
        setSpaces(merged);
        StorageService.saveSpaces(merged);
      },
      (err) => setAuthError(err.message)
    );
  }, [currentUser, isCloudUnlocked]);

  useEffect(() => {
    if (activeSpaceId === 'personal') return;
    if (!currentUser || currentUser.isAnonymous) return;
    if (activeSpaceId === CLOUD_PERSONAL_SPACE_ID && !isCloudUnlocked) return;
    return ItemsSyncService.subscribeToSpaceItems(activeSpaceId, currentUser.uid, (col, items) => {
      StorageService.mergeRemoteCollection(activeSpaceId, col, items);
    });
  }, [activeSpaceId, currentUser, isCloudUnlocked]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState.match(/inactive|background/) && StorageService.getVaultSettingsSync().isPinSet) {
        StorageService.lockVault();
        setIsVaultUnlocked(false);
      }
    });
    return () => sub.remove();
  }, []);

  const activeSpace = useMemo(
    () => spaces.find((s) => s.id === activeSpaceId) || DEFAULT_PERSONAL_SPACE,
    [spaces, activeSpaceId]
  );

  const isSignedIn = Boolean(currentUser && !currentUser.isAnonymous);

  const firebaseStatus: FirebaseConnectionStatus = useMemo(
    () => ({
      configured: isFirebaseConfigured(),
      uid: currentUser?.uid || null,
      displayName: currentUser?.displayName || null,
      email: currentUser?.email || null,
      isAnonymous: !isSignedIn,
      error: authError || AuthService.getLastAuthError(),
    }),
    [currentUser, isSignedIn, authError]
  );

  const buildItemAuthor = useCallback(
    (existing?: AuthorInfo): AuthorInfo | undefined => {
      if (existing && existing.id !== 'user_local') return existing;
      if (activeSpace.type === 'personal' || !currentUser || currentUser.isAnonymous) return undefined;
      return { id: currentUser.uid, name: currentUser.displayName || 'Member' };
    },
    [activeSpace.type, currentUser]
  );

  const buildEditorAuthor = useCallback((): AuthorInfo | undefined => {
    if (activeSpace.type === 'personal' || !currentUser || currentUser.isAnonymous) return undefined;
    return { id: currentUser.uid, name: currentUser.displayName || 'Member' };
  }, [activeSpace.type, currentUser]);

  const lockVault = useCallback(() => {
    StorageService.lockVault();
    setIsVaultUnlocked(false);
  }, []);

  const openPinUnlock = useCallback((title = 'Local Note Vault', subtitle = 'Enter your 4-digit PIN') => {
    setPinModal({ visible: true, mode: 'unlock', title, subtitle });
  }, []);

  const openPinSetup = useCallback(() => {
    setPinModal({ visible: true, mode: 'setup' });
  }, []);

  const openPinChange = useCallback(() => {
    setPinModal({ visible: true, mode: 'change' });
  }, []);

  const closePinModal = useCallback(() => {
    setPinModal((prev) => ({ ...prev, visible: false }));
    setPendingSpaceSwitch(null);
  }, []);

  const handleUnlockSuccess = useCallback(() => {
    setIsVaultUnlocked(true);
    setPinModal((prev) => ({ ...prev, visible: false }));
    if (pendingSpaceSwitch) {
      setActiveSpaceId(pendingSpaceSwitch);
      StorageService.setActiveSpaceId(pendingSpaceSwitch);
      setPendingSpaceSwitch(null);
    }
  }, [pendingSpaceSwitch]);

  const switchSpace = useCallback(
    async (spaceId: string): Promise<boolean> => {
      if (spaceId === activeSpaceId) return true;
      if (
        spaceId === 'personal' &&
        StorageService.getVaultSettingsSync().isPinSet &&
        !StorageService.isVaultUnlockedSync()
      ) {
        setPendingSpaceSwitch(spaceId);
        openPinUnlock('Local Note Vault', 'Enter passcode to access local memories');
        return false;
      }
      setActiveSpaceId(spaceId);
      await StorageService.setActiveSpaceId(spaceId);
      return true;
    },
    [activeSpaceId, openPinUnlock]
  );

  const setPin = useCallback(
    async (pin: string, question?: string, answer?: string): Promise<boolean> => {
      const ok = await StorageService.setPin(pin, question, answer);
      if (ok) {
        setIsVaultUnlocked(true);
        await refreshVaultSettings();
      }
      return ok;
    },
    [refreshVaultSettings]
  );

  const removePin = useCallback(async (): Promise<boolean> => {
    const ok = await StorageService.removePin();
    if (ok) {
      setIsVaultUnlocked(true);
      await refreshVaultSettings();
    }
    return ok;
  }, [refreshVaultSettings]);

  const createCircle = useCallback(
    async (data: {
      name: string;
      icon: string;
      color: string;
      description?: string;
      password: string;
    }): Promise<Space> => {
      const user = await AuthService.ensureAuthenticated();
      setCurrentUser(user);
      const newSpace = isFirebaseConfigured()
        ? await SpacesSyncService.createRemoteSpace(data, user)
        : await StorageService.createSpace(data);

      await UserVaultSyncService.syncKeyringIfUnlocked(user.uid);
      const current = await StorageService.getSpaces();
      const updated = current.some((s) => s.id === newSpace.id) ? current : [...current, newSpace];
      await StorageService.saveSpaces(updated);
      setSpaces(updated);
      setActiveSpaceId(newSpace.id);
      await StorageService.setActiveSpaceId(newSpace.id);
      return newSpace;
    },
    []
  );

  const joinCircleWithCode = useCallback(async (code: string, password: string): Promise<Space> => {
    const user = await AuthService.ensureAuthenticated();
    setCurrentUser(user);
    const circle = isFirebaseConfigured()
      ? await SpacesSyncService.joinRemoteSpaceWithCode(code, password, user)
      : await StorageService.joinSpaceWithCode(code, password);

    if (!circle) throw new Error('Could not find circle with that invite code.');

    await UserVaultSyncService.syncKeyringIfUnlocked(user.uid);
    const current = await StorageService.getSpaces();
    const updated = current.some((s) => s.id === circle.id)
      ? current.map((s) => (s.id === circle.id ? circle : s))
      : [...current, circle];
    await StorageService.saveSpaces(updated);
    setSpaces(updated);
    setActiveSpaceId(circle.id);
    await StorageService.setActiveSpaceId(circle.id);
    return circle;
  }, []);

  const deleteCircle = useCallback(
    async (spaceId: string): Promise<void> => {
      const user = currentUser || (await AuthService.ensureAuthenticated());
      await SpacesSyncService.deleteRemoteSpace(spaceId, user);
      await UserVaultSyncService.syncKeyringIfUnlocked(user.uid);
      await StorageService.deleteSpace(spaceId);
      await refreshSpaces();
      if (activeSpaceId === spaceId) setActiveSpaceId('personal');
    },
    [activeSpaceId, currentUser, refreshSpaces]
  );

  const signInEmail = useCallback(
    async (email: string, password: string) => {
      await StorageService.clearCloudData();
      const user = await AuthService.signInWithEmail(email, password);
      let cloudUnlocked = false;
      let restoredCirclesCount = 0;

      try {
        const res = await UserVaultSyncService.unlockOrInitializeVault(user.uid, password);
        cloudUnlocked = true;
        restoredCirclesCount = res.restoredCirclesCount;
        setIsCloudUnlocked(true);
        setHasCloudBackup(true);
      } catch (err) {
        console.warn('[SpacesContext] Auto cloud unlock failed with login password:', err);
        await refreshCloudState(user.uid);
      }

      setCurrentUser(user);
      setActiveSpaceId('personal');
      return { user, cloudUnlocked, restoredCirclesCount };
    },
    [refreshCloudState]
  );

  const signUpEmail = useCallback(
    async (email: string, password: string, displayName?: string) => {
      const user = await AuthService.signUpOrUpgradeEmail(email, password, displayName);
      let cloudUnlocked = false;
      let restoredCirclesCount = 0;

      try {
        const res = await UserVaultSyncService.unlockOrInitializeVault(user.uid, password);
        cloudUnlocked = true;
        restoredCirclesCount = res.restoredCirclesCount;
        setIsCloudUnlocked(true);
        setHasCloudBackup(true);
      } catch (err) {
        console.warn('[SpacesContext] Auto cloud init failed on signup:', err);
        await refreshCloudState(user.uid);
      }

      setCurrentUser(user);
      return { user, cloudUnlocked, restoredCirclesCount };
    },
    [refreshCloudState]
  );

  const signInGoogle = useCallback(async () => {
    const user = await AuthService.signInWithGoogle();
    if (!user) return null;

    await StorageService.clearCloudData();
    setCurrentUser(user);
    setActiveSpaceId('personal');
    const backupExists = await UserVaultSyncService.hasRemoteBackup(user.uid);
    const localKey = await CircleCrypto.getCircleKey(CLOUD_PERSONAL_SPACE_ID);
    setHasCloudBackup(backupExists);
    setIsCloudUnlocked(Boolean(localKey));
    return { user, hasBackup: backupExists };
  }, []);

  const signOutAccount = useCallback(async (): Promise<void> => {
    await AuthService.signOut();
    await StorageService.clearCloudData();
    setCurrentUser(null);
    setActiveSpaceId('personal');
    setSpaces(DEFAULT_SPACES);
    setIsCloudUnlocked(false);
    setHasCloudBackup(false);
  }, []);

  const unlockCloudVault = useCallback(
    async (passphrase: string) => {
      const user = await AuthService.ensureAuthenticated();
      setCurrentUser(user);
      const res = await UserVaultSyncService.unlockOrInitializeVault(user.uid, passphrase);
      setIsCloudUnlocked(true);
      setHasCloudBackup(true);
      return res;
    },
    []
  );

  return (
    <SpacesContext.Provider
      value={{
        spaces,
        activeSpaceId,
        activeSpace,
        currentUser,
        isSignedIn,
        firebaseStatus,
        isCloudUnlocked,
        hasCloudBackup,
        isVaultUnlocked,
        vaultSettings,
        isPinModalVisible: pinModal.visible,
        pinModalMode: pinModal.mode,
        pinModalTitle: pinModal.title,
        pinModalSubtitle: pinModal.subtitle,
        buildItemAuthor,
        buildEditorAuthor,
        switchSpace,
        lockVault,
        openPinUnlock,
        openPinSetup,
        openPinChange,
        closePinModal,
        handleUnlockSuccess,
        setPin,
        removePin,
        createCircle,
        joinCircleWithCode,
        deleteCircle,
        signInEmail,
        signUpEmail,
        signInGoogle,
        signOutAccount,
        unlockCloudVault,
        refreshSpaces,
        refreshVaultSettings,
        retryFirebaseAuth,
      }}
    >
      {children}
    </SpacesContext.Provider>
  );
};

export const useSpaces = (): SpacesContextType => {
  const context = useContext(SpacesContext);
  if (!context) throw new Error('useSpaces must be used within a SpacesProvider');
  return context;
};
