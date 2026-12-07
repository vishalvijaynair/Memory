import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { AuthorInfo, Space, VaultSettings } from '../types';
import {
  StorageService,
  DEFAULT_PERSONAL_SPACE,
  DEFAULT_SPACES,
  DEFAULT_VAULT_SETTINGS,
} from '../services/storage';
import { AuthService, UserAccount } from '../services/firebase/authService';
import { isFirebaseConfigured } from '../services/firebase/firebaseConfig';
import { SpacesSyncService } from '../services/firebase/spacesSyncService';
import { ItemsSyncService } from '../services/firebase/itemsSyncService';

export interface FirebaseConnectionStatus {
  configured: boolean;
  uid: string | null;
  error: string | null;
}

interface SpacesContextType {
  spaces: Space[];
  activeSpaceId: string;
  activeSpace: Space;
  currentUser: UserAccount | null;
  firebaseStatus: FirebaseConnectionStatus;
  isVaultUnlocked: boolean;
  vaultSettings: VaultSettings;
  isPinModalVisible: boolean;
  pinModalMode: 'unlock' | 'setup' | 'change';
  pinModalTitle?: string;
  pinModalSubtitle?: string;
  buildItemAuthor: (existing?: AuthorInfo) => AuthorInfo | undefined;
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
  refreshSpaces: () => Promise<void>;
  refreshVaultSettings: () => Promise<void>;
  retryFirebaseAuth: () => Promise<void>;
}

const SpacesContext = createContext<SpacesContextType | undefined>(undefined);

export const SpacesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [spaces, setSpaces] = useState<Space[]>(() => StorageService.getSpacesSync() || DEFAULT_SPACES);
  const [activeSpaceId, setActiveSpaceId] = useState<string>('personal');
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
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

  const refreshVaultSettings = useCallback(async () => {
    const settings = await StorageService.getVaultSettings();
    setVaultSettings(settings);
    if (!settings.isPinSet) setIsVaultUnlocked(true);
  }, []);

  const retryFirebaseAuth = useCallback(async () => {
    try {
      setAuthError(null);
      setCurrentUser(await AuthService.ensureAuthenticated());
    } catch (err: any) {
      setAuthError(err?.message || AuthService.getLastAuthError() || 'Authentication failed');
    }
  }, []);

  useEffect(() => {
    refreshSpaces();
    refreshVaultSettings();
    retryFirebaseAuth();

    return AuthService.subscribeToAuthState((user) => {
      if (user) {
        setAuthError(null);
        setCurrentUser(user);
      }
    });
  }, [refreshSpaces, refreshVaultSettings, retryFirebaseAuth]);

  useEffect(() => {
    if (!currentUser || !isFirebaseConfigured()) return;
    return SpacesSyncService.subscribeToUserSpaces(
      currentUser,
      (remoteSpaces) => {
        setSpaces((prev) => {
          const personal = prev.find((s) => s.id === 'personal') || DEFAULT_PERSONAL_SPACE;
          const merged = [personal, ...remoteSpaces];
          StorageService.saveSpaces(merged);
          return merged;
        });
      },
      (err) => setAuthError(err.message)
    );
  }, [currentUser]);

  useEffect(() => {
    if (activeSpaceId === 'personal') return;
    return ItemsSyncService.subscribeToSpaceItems(activeSpaceId, (col, items) => {
      StorageService.mergeRemoteCollection(activeSpaceId, col, items);
    });
  }, [activeSpaceId]);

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
    () => spaces.find((s) => s.id === activeSpaceId) || spaces[0] || DEFAULT_PERSONAL_SPACE,
    [spaces, activeSpaceId]
  );

  const firebaseStatus: FirebaseConnectionStatus = useMemo(
    () => ({
      configured: isFirebaseConfigured(),
      uid: currentUser?.uid || null,
      error: authError || AuthService.getLastAuthError(),
    }),
    [currentUser, authError]
  );

  const buildItemAuthor = useCallback(
    (existing?: AuthorInfo): AuthorInfo | undefined => {
      if (existing) return existing;
      if (activeSpace.type !== 'shared') return undefined;
      return { id: currentUser?.uid || 'user_local', name: currentUser?.displayName || 'You' };
    },
    [activeSpace.type, currentUser]
  );

  const lockVault = useCallback(() => {
    StorageService.lockVault();
    setIsVaultUnlocked(false);
  }, []);

  const openPinUnlock = useCallback((title = 'Personal Vault', subtitle = 'Enter your 4-digit passcode') => {
    setPinModal({ visible: true, mode: 'unlock', title, subtitle });
  }, []);

  const openPinSetup = useCallback(() => {
    setPinModal({
      visible: true,
      mode: 'setup',
      title: 'Create Passcode',
      subtitle: 'Set a 4-digit PIN for your Personal Space',
    });
  }, []);

  const openPinChange = useCallback(() => {
    setPinModal({
      visible: true,
      mode: 'change',
      title: 'Change Passcode',
      subtitle: 'Enter your current and new 4-digit PIN',
    });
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
        openPinUnlock('Personal Vault', 'Enter passcode to access personal space');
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
      await StorageService.deleteSpace(spaceId);
      await refreshSpaces();
      if (activeSpaceId === spaceId) setActiveSpaceId('personal');
    },
    [activeSpaceId, currentUser, refreshSpaces]
  );

  return (
    <SpacesContext.Provider
      value={{
        spaces,
        activeSpaceId,
        activeSpace,
        currentUser,
        firebaseStatus,
        isVaultUnlocked,
        vaultSettings,
        isPinModalVisible: pinModal.visible,
        pinModalMode: pinModal.mode,
        pinModalTitle: pinModal.title,
        pinModalSubtitle: pinModal.subtitle,
        buildItemAuthor,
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
