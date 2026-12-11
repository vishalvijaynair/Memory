import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header } from '../components/Header';
import { MemoryCard, CardType } from '../components/MemoryCard';
import { AddButton } from '../components/AddButton';
import { AddModal } from '../components/AddModal';
import { NoteIcon } from '../components/icons/NoteIcon';
import { TaskIcon } from '../components/icons/TaskIcon';
import { EventIcon } from '../components/icons/EventIcon';
import { GoalIcon } from '../components/icons/GoalIcon';
import { StorageService } from '../services/storage';
import colors from '../constants/colors';
import emojis from '../constants/emojis';
import { commonStyles, METRICS } from '../constants/styles';
import { SCREENS, ScreenType } from '../constants/screens';

import { NotificationModal } from '../components/NotificationModal';
import { SettingsModal } from '../components/SettingsModal';
import { NotificationPermissionModal } from '../components/NotificationPermissionModal';
import { SearchModal } from '../components/SearchModal';
import { SpaceSwitcherModal } from '../components/spaces/SpaceSwitcherModal';
import { SpaceQuickPickerModal } from '../components/spaces/SpaceQuickPickerModal';
import { CreateCircleModal } from '../components/spaces/CreateCircleModal';
import { PinLockModal } from '../components/vault/PinLockModal';
import { useSpaces } from '../context/SpacesContext';
import { RemindersService } from '../services/reminders';
import { NotificationService } from '../services/notifications';

const TWO_DAYS_MS = 2 * 24 * 60 * 60 * 1000;

interface HomeScreenProps {
  onNavigate: (screen: ScreenType, openCreate?: boolean) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ onNavigate }) => {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [modalVisible, setModalVisible] = useState(false);
  const [notificationModalVisible, setNotificationModalVisible] = useState(false);
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);
  const [permissionPromptVisible, setPermissionPromptVisible] = useState(false);
  const [searchModalVisible, setSearchModalVisible] = useState(false);
  const [quickPickerVisible, setQuickPickerVisible] = useState(false);
  const [hubVisible, setHubVisible] = useState(false);
  const [createCircleVisible, setCreateCircleVisible] = useState(false);
  const [hasUnreadAlerts, setHasUnreadAlerts] = useState(false);

  const {
    activeSpace,
    activeSpaceId,
    isCloudUnlocked,
    isVaultUnlocked,
    vaultSettings,
    isPinModalVisible,
    pinModalMode,
    pinModalTitle,
    pinModalSubtitle,
    openPinUnlock,
    closePinModal,
    handleUnlockSuccess,
  } = useSpaces();

  const isPersonalLocked =
    activeSpaceId === 'personal' && vaultSettings.isPinSet && !isVaultUnlocked;
  const isCloudVaultLocked = activeSpaceId === 'cloud_personal' && !isCloudUnlocked;

  const refreshAlertStatus = async () => {
    const isLocked = isPersonalLocked || isCloudVaultLocked;
    const hasAlerts = await RemindersService.hasPendingAlerts(activeSpaceId, isLocked);
    setHasUnreadAlerts(hasAlerts);
  };

  useEffect(() => {
    refreshAlertStatus();
    const unsub = StorageService.subscribe(() => {
      refreshAlertStatus();
    });
    return () => unsub();
  }, [activeSpaceId, isPersonalLocked, isCloudVaultLocked]);

  useEffect(() => {
    let isMounted = true;
    const checkNotificationPrompt = async () => {
      const hasPermission = await NotificationService.checkPermissions();
      if (hasPermission) return;

      const lastPrompt = await StorageService.getLastNotificationPromptTime();
      const now = Date.now();
      if (!lastPrompt || now - lastPrompt >= TWO_DAYS_MS) {
        setTimeout(() => {
          if (isMounted) setPermissionPromptVisible(true);
        }, 800);
      }
    };

    checkNotificationPrompt();
    return () => {
      isMounted = false;
    };
  }, []);

  const horizontalPadding = METRICS.paddingHorizontal;
  const gap = METRICS.cardGap;
  const cardWidth = (width - horizontalPadding * 2 - gap) / 2;
  const cardHeight = Math.round(cardWidth * 1.25);
  const todayDate = new Date().getDate();

  const guardLockedAccess = (actionText: string): boolean => {
    if (isPersonalLocked) {
      openPinUnlock('Local Note Vault', `Enter passcode to ${actionText}`);
      return true;
    }
    if (isCloudVaultLocked) {
      setHubVisible(true);
      return true;
    }
    return false;
  };

  const handleCardPress = (type: CardType) => {
    if (guardLockedAccess('access local memories')) return;
    onNavigate(type);
  };

  const handleAddButtonPress = () => {
    if (guardLockedAccess('add memories')) return;
    setModalVisible(true);
  };

  const handleSelectCreateType = (type: 'note' | 'task' | 'event' | 'goal') => {
    const screenMap: Record<string, ScreenType> = {
      note: SCREENS.NOTES,
      task: SCREENS.TASKS,
      event: SCREENS.EVENTS,
      goal: SCREENS.GOALS,
    };
    onNavigate(screenMap[type], true);
  };

  const spacePillLabel =
    activeSpace.type === 'personal'
      ? 'Local Note • Offline'
      : activeSpace.type === 'cloud_personal'
      ? isCloudUnlocked
        ? 'Cloud Notes • Synced'
        : 'Cloud Notes • Locked'
      : `${activeSpace.name} • Shared`;

  const spacePillAccent = activeSpace.color || colors.SPACE_PERSONAL_GREEN;

  return (
    <View
      style={[
        commonStyles.screenContainer,
        {
          paddingTop: insets.top + 4,
          paddingBottom: insets.bottom + 8,
        },
      ]}
    >
      {/* Top Header with Mode/Cloud Hub Button */}
      <Header
        activeSpace={activeSpace}
        isPersonalLocked={isPersonalLocked}
        hasUnreadNotifications={hasUnreadAlerts}
        onPressSpaceSwitcher={() => setHubVisible(true)}
        onPressSearch={() => setSearchModalVisible(true)}
        onPressNotifications={() => setNotificationModalVisible(true)}
        onPressSettings={() => setSettingsModalVisible(true)}
      />

      {/* Centered Breathable Mode Pill (Fast Switcher) */}
      <View style={styles.centerPillWrapper}>
        <TouchableOpacity
          style={[
            styles.centerSpacePill,
            {
              borderColor: spacePillAccent + '60',
              backgroundColor: spacePillAccent + '14',
            },
          ]}
          activeOpacity={0.75}
          onPress={() => setQuickPickerVisible(true)}
          accessibilityRole="button"
          accessibilityLabel={`Active space: ${spacePillLabel}. Tap to switch space.`}
        >
          <Text style={styles.centerPillIcon}>{activeSpace.icon}</Text>
          <Text style={[styles.centerPillText, { color: colors.WHITE }]} numberOfLines={1}>
            {spacePillLabel}
          </Text>
          <Text style={[styles.centerPillArrow, { color: spacePillAccent }]}>{emojis.DROPDOWN_ARROW}</Text>
        </TouchableOpacity>
      </View>

      {/* Locked State Prompt */}
      {(isPersonalLocked || isCloudVaultLocked) && (
        <TouchableOpacity
          style={styles.lockedVaultBanner}
          activeOpacity={0.8}
          onPress={() =>
            isPersonalLocked
              ? openPinUnlock('Local Note Vault', 'Enter passcode to unlock')
              : setHubVisible(true)
          }
        >
          <View style={styles.lockedVaultIconCircle}>
            <Text style={styles.lockedVaultEmoji}>{isPersonalLocked ? emojis.LOCK : emojis.CLOUD}</Text>
          </View>
          <View style={styles.lockedVaultTextCol}>
            <Text style={styles.lockedVaultTitle}>
              {isPersonalLocked ? 'Local Vault is Locked' : 'Cloud Notes Locked'}
            </Text>
            <Text style={styles.lockedVaultDesc}>
              {isPersonalLocked
                ? 'Tap to enter PIN and view offline memories'
                : 'Tap to sign in and sync your cloud memories'}
            </Text>
          </View>
          <View style={styles.unlockPill}>
            <Text style={styles.unlockPillText}>Unlock</Text>
          </View>
        </TouchableOpacity>
      )}

      {/* 2x2 Cards Grid */}
      <View style={[styles.gridContainer, { paddingHorizontal: horizontalPadding }]}>
        <View style={[styles.row, { gap }]}>
          <MemoryCard
            type="notes"
            title="Notes"
            icon={<NoteIcon size={cardWidth * 0.46} />}
            width={cardWidth}
            height={cardHeight}
            onPress={() => handleCardPress('notes')}
          />
          <MemoryCard
            type="tasks"
            title="Tasks"
            icon={<TaskIcon size={cardWidth * 0.46} />}
            width={cardWidth}
            height={cardHeight}
            onPress={() => handleCardPress('tasks')}
          />
        </View>

        <View style={[styles.row, { gap }]}>
          <MemoryCard
            type="events"
            title="Events"
            icon={<EventIcon size={cardWidth * 0.46} day={todayDate} />}
            width={cardWidth}
            height={cardHeight}
            onPress={() => handleCardPress('events')}
          />
          <MemoryCard
            type="goals"
            title="Goals"
            icon={<GoalIcon size={cardWidth * 0.46} />}
            width={cardWidth}
            height={cardHeight}
            onPress={() => handleCardPress('goals')}
          />
        </View>
      </View>

      {/* Bottom Centered Floating Action Button (+) */}
      <View style={styles.fabContainer}>
        <AddButton onPress={handleAddButtonPress} size={76} />
      </View>

      <SearchModal
        visible={searchModalVisible}
        onClose={() => setSearchModalVisible(false)}
        onNavigateToScreen={onNavigate}
      />

      {/* Fast Space Switcher (Center Pill) */}
      <SpaceQuickPickerModal
        visible={quickPickerVisible}
        onClose={() => setQuickPickerVisible(false)}
        onOpenCreateCircle={() => setCreateCircleVisible(true)}
        onOpenHub={() => setHubVisible(true)}
      />

      {/* Big Account, Cloud & Vault Hub (Top-Right Mode Button) */}
      <SpaceSwitcherModal
        visible={hubVisible}
        onClose={() => setHubVisible(false)}
      />

      <CreateCircleModal
        visible={createCircleVisible}
        onClose={() => setCreateCircleVisible(false)}
      />

      <PinLockModal
        visible={isPinModalVisible}
        mode={pinModalMode}
        title={pinModalTitle}
        subtitle={pinModalSubtitle}
        onClose={closePinModal}
        onSuccess={handleUnlockSuccess}
      />

      <AddModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSelectType={handleSelectCreateType}
      />

      <NotificationModal
        visible={notificationModalVisible}
        onClose={() => {
          setNotificationModalVisible(false);
          refreshAlertStatus();
        }}
        onNavigateToScreen={onNavigate}
        onRefreshHomeScreen={refreshAlertStatus}
      />

      <SettingsModal
        visible={settingsModalVisible}
        onClose={() => setSettingsModalVisible(false)}
      />

      <NotificationPermissionModal
        visible={permissionPromptVisible}
        onClose={async () => {
          await StorageService.setLastNotificationPromptTime(Date.now());
          setPermissionPromptVisible(false);
          refreshAlertStatus();
        }}
        onGranted={() => {
          setPermissionPromptVisible(false);
          refreshAlertStatus();
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  centerPillWrapper: {
    alignItems: 'center',
    paddingHorizontal: METRICS.paddingHorizontal,
    marginTop: 2,
    marginBottom: 4,
  },
  centerSpacePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    gap: 8,
    maxWidth: '88%',
  },
  centerPillIcon: {
    fontSize: 14,
  },
  centerPillText: {
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
  centerPillArrow: {
    fontSize: 12,
    fontWeight: '800',
  },
  gridContainer: {
    flex: 1,
    justifyContent: 'center',
    gap: METRICS.cardGap,
    paddingVertical: 10,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 16,
    paddingTop: 8,
  },
  lockedVaultBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    borderRadius: 14,
    marginHorizontal: METRICS.paddingHorizontal,
    padding: 12,
    marginTop: 4,
  },
  lockedVaultIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  lockedVaultEmoji: {
    fontSize: 18,
  },
  lockedVaultTextCol: {
    flex: 1,
    marginRight: 8,
  },
  lockedVaultTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.VAULT_DANGER_RED,
  },
  lockedVaultDesc: {
    fontSize: 12,
    color: colors.TEXT_MUTED,
    marginTop: 2,
  },
  unlockPill: {
    backgroundColor: colors.VAULT_DANGER_RED,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  unlockPillText: {
    color: colors.WHITE,
    fontSize: 12,
    fontWeight: '700',
  },
});
