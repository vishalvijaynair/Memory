import React, { useState, useEffect } from 'react';
import {
  View,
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
import { TaskItem } from '../types';
import colors from '../constants/colors';
import { commonStyles, METRICS } from '../constants/styles';
import { SCREENS, ScreenType } from '../constants/screens';

import { NotificationModal } from '../components/NotificationModal';
import { SettingsModal } from '../components/SettingsModal';
import { RemindersService } from '../services/reminders';

interface HomeScreenProps {
  onNavigate: (screen: ScreenType, openCreate?: boolean) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ onNavigate }) => {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [modalVisible, setModalVisible] = useState(false);
  const [notificationModalVisible, setNotificationModalVisible] = useState(false);
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);
  const [hasUnreadAlerts, setHasUnreadAlerts] = useState(false);

  const refreshAlertStatus = async () => {
    const hasAlerts = await RemindersService.hasPendingAlerts();
    setHasUnreadAlerts(hasAlerts);
  };

  useEffect(() => {
    refreshAlertStatus();
  }, []);

  // Dynamic responsive grid metrics
  const horizontalPadding = METRICS.paddingHorizontal;
  const gap = METRICS.cardGap;
  const cardWidth = (width - horizontalPadding * 2 - gap) / 2;
  const cardHeight = Math.round(cardWidth * 1.25);

  const todayDate = new Date().getDate();

  const handleCardPress = (type: CardType) => {
    onNavigate(type);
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
      {/* Top Header */}
      <Header
        hasUnreadNotifications={hasUnreadAlerts}
        onPressNotifications={handleNotificationPress}
        onPressSettings={() => setSettingsModalVisible(true)}
      />

      {/* 2x2 Cards Grid */}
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
        <AddButton onPress={() => setModalVisible(true)} size={76} />
      </View>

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
});
