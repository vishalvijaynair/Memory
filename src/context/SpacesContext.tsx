import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { Space, VaultSettings } from '../types';
import {
  StorageService,
  DEFAULT_PERSONAL_SPACE,
  DEFAULT_SPACES,
  DEFAULT_VAULT_SETTINGS,
} from '../services/storage';
import { AuthService, UserAccount } from '../services/firebase/authService';
import { SpacesSyncService } from '../services/firebase/spacesSyncService';
import { ItemsSyncService } from '../services/firebase/itemsSyncService';

interface SpacesContextType {
  spaces: Space[];
  activeSpaceId: string;
  activeSpace: Space;
  currentUser: UserAccount | null;
  isVaultUnlocked: boolean;
  vaultSettings: VaultSettings;
  isPinModalVisible: boolean;
  pinModalMode: 'unlock' | 'setup' | 'change';
  pinModalTitle?: string;
  pinModalSubtitle?: string;
  switchSpace: (spaceId: string) => Promise<boolean>;
  lockVault: () => void;
  openPinUnlock: (customTitle?: string, customSubtitle?: string) => void;
  openPinSetup: () => void;
  openPinChange: () => void;
  closePinModal: () => void;
  handleUnlockSuccess: () => void;
  setPin: (pin: string, question?: string, answer?: string) => Promise<boolean>;
  removePin: () => Promise<boolean>;
  createCircle: (data: { name: string; icon: string; color: string; description?: string }) => Promise<Space>;
  joinCircleWithCode: (code: string) => Promise<Space | null>;
  deleteCircle: (spaceId: string) => Promise<void>;
  refreshSpaces: () => Promise<void>;
  refreshVaultSettings: () => Promise<void>;
}

const SpacesContext = createContext<SpacesContextType | undefined>(undefined);

export const SpacesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [spaces, setSpaces] = useState<Space[]>(() => StorageService.getSpacesSync() || DEFAULT_SPACES);
  const [activeSpaceId, setActiveSpaceId] = useState<string>('personal');
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [vaultSettings, setVaultSettings] = useState<VaultSettings>(() => StorageService.getVaultSettingsSync() || DEFAULT_VAULT_SETTINGS);
  const [isVaultUnlocked, setIsVaultUnlocked] = useState<boolean>(() => StorageService.isVaultUnlockedSync());

  // PIN modal state
  const [isPinModalVisible, setIsPinModalVisible] = useState(false);
  const [pinModalMode, setPinModalMode] = useState<'unlock' | 'setup' | 'change'>('unlock');
  const [pinModalTitle, setPinModalTitle] = useState<string | undefined>(undefined);
  const [pinModalSubtitle, setPinModalSubtitle] = useState<string | undefined>(undefined);
  const [pendingSpaceSwitch, setPendingSpaceSwitch] = useState<string | null>(null);

  const refreshSpaces = useCallback(async () => {
    const list = await StorageService.getSpaces();
    setSpaces(list);
  }, []);

  const refreshVaultSettings = useCallback(async () => {
    const settings = await StorageService.getVaultSettings();
    setVaultSettings(settings);
    if (!settings.isPinSet) {
      setIsVaultUnlocked(true);
    }
  }, []);

  // Initialize on mount: spaces, vault settings, and auth user
  useEffect(() => {
    const init = async () => {
      await refreshSpaces();
      await refreshVaultSettings();
      const user = await AuthService.ensureAuthenticated();
      setCurrentUser(user);
    };
    init();

    const unsubAuth = AuthService.subscribeToAuthState((user) => {
      setCurrentUser(user);
    });

    return () => unsubAuth();
  }, [refreshSpaces, refreshVaultSettings]);

  // Real-time synchronization of shared spaces for current user
  useEffect(() => {
    if (!currentUser) return;

    const unsubSpaces = SpacesSyncService.subscribeToUserSpaces(currentUser, (remoteSpaces) => {
      if (remoteSpaces.length > 0) {
        setSpaces((prev) => {
          const personal = prev.find((s) => s.id === 'personal') || DEFAULT_PERSONAL_SPACE;
          const merged = [personal, ...remoteSpaces];
          StorageService.saveSpaces(merged);
          return merged;
        });
      }
    });

    return () => unsubSpaces();
  }, [currentUser]);

  // Real-time synchronization of items when viewing a shared circle
  useEffect(() => {
    if (activeSpaceId === 'personal') return;

    const unsubItems = ItemsSyncService.subscribeToSpaceItems(activeSpaceId, (payload) => {
      StorageService.mergeRemoteItems(activeSpaceId, payload);
    });

    return () => unsubItems();
  }, [activeSpaceId]);

  // Auto-lock when app moves to background/inactive
  useEffect(() => {
    const handleAppStateChange = (nextState: AppStateStatus) => {
      if (nextState.match(/inactive|background/)) {
        const settings = StorageService.getVaultSettingsSync();
        if (settings.isPinSet) {
          StorageService.lockVault();
          setIsVaultUnlocked(false);
        }
      }
    };

    const sub = AppState.addEventListener('change', handleAppStateChange);
    return () => sub.remove();
  }, []);

  const activeSpace = useMemo(() => {
    const found = spaces.find((s) => s.id === activeSpaceId);
    return found || spaces[0] || DEFAULT_PERSONAL_SPACE;
  }, [spaces, activeSpaceId]);

  const lockVault = useCallback(() => {
    StorageService.lockVault();
    setIsVaultUnlocked(false);
  }, []);

  const openPinUnlock = useCallback((customTitle?: string, customSubtitle?: string) => {
    setPinModalMode('unlock');
    setPinModalTitle(customTitle || 'Personal Vault');
    setPinModalSubtitle(customSubtitle || 'Enter your 4-digit passcode');
    setIsPinModalVisible(true);
  }, []);

  const openPinSetup = useCallback(() => {
    setPinModalMode('setup');
    setPinModalTitle('Create Passcode');
    setPinModalSubtitle('Set a 4-digit PIN for your Personal Space');
    setIsPinModalVisible(true);
  }, []);

  const openPinChange = useCallback(() => {
    setPinModalMode('change');
    setPinModalTitle('Change Passcode');
    setPinModalSubtitle('Enter your current and new 4-digit PIN');
    setIsPinModalVisible(true);
  }, []);

  const closePinModal = useCallback(() => {
    setIsPinModalVisible(false);
    setPendingSpaceSwitch(null);
  }, []);

  const handleUnlockSuccess = useCallback(() => {
    setIsVaultUnlocked(true);
    setIsPinModalVisible(false);
    if (pendingSpaceSwitch) {
      setActiveSpaceId(pendingSpaceSwitch);
      StorageService.setActiveSpaceId(pendingSpaceSwitch);
      setPendingSpaceSwitch(null);
    }
  }, [pendingSpaceSwitch]);

  const switchSpace = useCallback(
    async (spaceId: string): Promise<boolean> => {
      if (spaceId === activeSpaceId) return true;

      // If switching to personal space and it's locked by PIN
      if (spaceId === 'personal') {
        const settings = StorageService.getVaultSettingsSync();
        if (settings.isPinSet && !StorageService.isVaultUnlockedSync()) {
          setPendingSpaceSwitch(spaceId);
          openPinUnlock('Personal Vault', 'Enter passcode to access personal space');
          return false;
        }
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
    async (data: { name: string; icon: string; color: string; description?: string }): Promise<Space> => {
      const user = currentUser || (await AuthService.ensureAuthenticated());
      const newSpace = await SpacesSyncService.createRemoteSpace(data, user);
      const currentSpaces = await StorageService.getSpaces();
      const updatedSpaces = [...currentSpaces, newSpace];
      await StorageService.saveSpaces(updatedSpaces);
      setSpaces(updatedSpaces);
      setActiveSpaceId(newSpace.id);
      await StorageService.setActiveSpaceId(newSpace.id);
      return newSpace;
    },
    [currentUser]
  );

  const joinCircleWithCode = useCallback(
    async (code: string): Promise<Space | null> => {
      const user = currentUser || (await AuthService.ensureAuthenticated());
      let circle = await SpacesSyncService.joinRemoteSpaceWithCode(code, user);

      if (!circle) {
        circle = await StorageService.joinSpaceWithCode(code);
      } else {
        const currentSpaces = await StorageService.getSpaces();
        if (!currentSpaces.some((s) => s.id === circle!.id)) {
          const updated = [...currentSpaces, circle];
          await StorageService.saveSpaces(updated);
          setSpaces(updated);
        }
      }

      if (circle) {
        setActiveSpaceId(circle.id);
        await StorageService.setActiveSpaceId(circle.id);
      }
      return circle;
    },
    [currentUser]
  );

  const deleteCircle = useCallback(
    async (spaceId: string): Promise<void> => {
      if (currentUser) {
        await SpacesSyncService.deleteRemoteSpace(spaceId, currentUser);
      }
      await StorageService.deleteSpace(spaceId);
      await refreshSpaces();
      if (activeSpaceId === spaceId) {
        setActiveSpaceId('personal');
      }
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
        isVaultUnlocked,
        vaultSettings,
        isPinModalVisible,
        pinModalMode,
        pinModalTitle,
        pinModalSubtitle,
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
      }}
    >
      {children}
    </SpacesContext.Provider>
  );
};

export const useSpaces = (): SpacesContextType => {
  const context = useContext(SpacesContext);
  if (!context) {
    throw new Error('useSpaces must be used within a SpacesProvider');
  }
  return context;
};
