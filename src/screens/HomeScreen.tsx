import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
  Alert,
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
import { commonStyles, METRICS } from '../constants/styles';
import { SCREENS, ScreenType } from '../constants/screens';

import { NotificationModal } from '../components/NotificationModal';
import { SettingsModal } from '../components/SettingsModal';
import { NotificationPermissionModal } from '../components/NotificationPermissionModal';
import { SearchModal } from '../components/SearchModal';
import { SpaceSwitcherModal } from '../components/spaces/SpaceSwitcherModal';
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
  const [spaceSwitcherVisible, setSpaceSwitcherVisible] = useState(false);
  const [hasUnreadAlerts, setHasUnreadAlerts] = useState(false);

  const {
    activeSpace,
    activeSpaceId,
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

  const refreshAlertStatus = async () => {
    const hasAlerts = await RemindersService.hasPendingAlerts();
    setHasUnreadAlerts(hasAlerts);
  };

  useEffect(() => {
    refreshAlertStatus();

    // Check if we should prompt the user to enable notifications (every 2 days)
    let isMounted = true;
    const checkNotificationPrompt = async () => {
      const hasPermission = await NotificationService.checkPermissions();
      if (hasPermission) return;

      const lastPrompt = await StorageService.getLastNotificationPromptTime();
      const now = Date.now();

      if (!lastPrompt || now - lastPrompt >= TWO_DAYS_MS) {
        setTimeout(() => {
          if (isMounted) {
            setPermissionPromptVisible(true);
          }
        }, 800);
      }
    };

    checkNotificationPrompt();

    return () => {
      isMounted = false;
    };
  }, []);

  // Dynamic responsive grid metrics
  const horizontalPadding = METRICS.paddingHorizontal;
  const gap = METRICS.cardGap;
  const cardWidth = (width - horizontalPadding * 2 - gap) / 2;
  const cardHeight = Math.round(cardWidth * 1.25);

  const todayDate = new Date().getDate();

  const handleCardPress = (type: CardType) => {
    if (isPersonalLocked) {
      openPinUnlock('Personal Vault', 'Enter passcode to access personal memories');
      return;
    }
    onNavigate(type);
  };

  const handleAddButtonPress = () => {
    if (isPersonalLocked) {
      openPinUnlock('Personal Vault', 'Enter passcode to add memories');
      return;
    }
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

  const handleNotificationPress = () => {
    setNotificationModalVisible(true);
  };

  const handleClosePermissionPrompt = async () => {
    await StorageService.setLastNotificationPromptTime(Date.now());
    setPermissionPromptVisible(false);
    refreshAlertStatus();
  };

  const handlePermissionGranted = async () => {
    setPermissionPromptVisible(false);
    refreshAlertStatus();
  };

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
      {/* Top Header with subtle Space Switcher Pill */}
      <Header
        activeSpace={activeSpace}
        isPersonalLocked={isPersonalLocked}
        hasUnreadNotifications={hasUnreadAlerts}
        onPressSpaceSwitcher={() => setSpaceSwitcherVisible(true)}
        onPressSearch={() => setSearchModalVisible(true)}
        onPressNotifications={handleNotificationPress}
        onPressSettings={() => setSettingsModalVisible(true)}
      />

      {/* When Personal Vault is locked, show a subtle banner */}
      {isPersonalLocked && (
        <TouchableOpacity
          style={styles.lockedVaultBanner}
          activeOpacity={0.8}
          onPress={() => openPinUnlock('Personal Vault', 'Enter passcode to unlock')}
        >
          <View style={styles.lockedVaultIconCircle}>
            <Text style={styles.lockedVaultEmoji}>🔒</Text>
          </View>
          <View style={styles.lockedVaultTextCol}>
            <Text style={styles.lockedVaultTitle}>Personal Vault is Locked</Text>
            <Text style={styles.lockedVaultDesc}>
              Tap to enter passcode and unlock private memories
            </Text>
          </View>
          <View style={styles.unlockPill}>
            <Text style={styles.unlockPillText}>Unlock</Text>
          </View>
        </TouchableOpacity>
      )}

      {/* 2x2 Cards Grid - Clean & Spacious */}
      <View style={[styles.gridContainer, { paddingHorizontal: horizontalPadding }]}>
        {/* Row 1: Notes & Tasks */}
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

        {/* Row 2: Events & Goals */}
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

      {/* Global Universal Search Modal */}
      <SearchModal
        visible={searchModalVisible}
        onClose={() => setSearchModalVisible(false)}
        onNavigateToScreen={onNavigate}
      />

      {/* Space Switcher Sheet (Personal Vault settings & Shared Circles) */}
      <SpaceSwitcherModal
        visible={spaceSwitcherVisible}
        onClose={() => setSpaceSwitcherVisible(false)}
      />

      {/* Pin Lock Modal */}
      <PinLockModal
        visible={isPinModalVisible}
        mode={pinModalMode}
        title={pinModalTitle}
        subtitle={pinModalSubtitle}
        onClose={closePinModal}
        onSuccess={handleUnlockSuccess}
      />

      {/* Quick Add Modal */}
      <AddModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSelectType={handleSelectCreateType}
      />

      {/* In-App Notifications & Reminders Modal */}
      <NotificationModal
        visible={notificationModalVisible}
        onClose={() => {
          setNotificationModalVisible(false);
          refreshAlertStatus();
        }}
        onNavigateToScreen={onNavigate}
        onRefreshHomeScreen={refreshAlertStatus}
      />

      {/* App Settings & Info Modal */}
      <SettingsModal
        visible={settingsModalVisible}
        onClose={() => setSettingsModalVisible(false)}
      />

      {/* 2-Day Notification Permission Modal */}
      <NotificationPermissionModal
        visible={permissionPromptVisible}
        onClose={handleClosePermissionPrompt}
        onGranted={handlePermissionGranted}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  gridContainer: {
    flex: 1,
    justifyContent: 'center',
    gap: METRICS.cardGap,
    paddingVertical: 12,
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
    marginBottom: 4,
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
    color: '#EF4444',
  },
  lockedVaultDesc: {
    fontSize: 12,
    color: colors.TEXT_MUTED,
    marginTop: 2,
  },
  unlockPill: {
    backgroundColor: '#EF4444',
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
