import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
  AppState,
  Alert,
} from 'react-native';
import { AuthorizationStatus } from '@notifee/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CloseIcon } from './icons/CloseIcon';
import { BellIcon } from './icons/BellIcon';
import { TaskIcon } from './icons/TaskIcon';
import { EventIcon } from './icons/EventIcon';
import { GoalIcon } from './icons/GoalIcon';
import { CheckmarkSmallIcon } from './icons/CheckmarkSmallIcon';
import { NotificationService } from '../services/notifications';
import { RemindersService } from '../services/reminders';
import { ReminderItem, ReminderCategory } from '../types';
import { StorageService } from '../services/storage';
import colors from '../constants/colors';
import { METRICS } from '../constants/styles';
import { SCREENS, ScreenType } from '../constants/screens';

interface NotificationModalProps {
  visible: boolean;
  onClose: () => void;
  onNavigateToScreen?: (screen: ScreenType) => void;
  onRefreshHomeScreen?: () => void;
}

export const NotificationModal: React.FC<NotificationModalProps> = ({
  visible,
  onClose,
  onNavigateToScreen,
  onRefreshHomeScreen,
}) => {
  const insets = useSafeAreaInsets();
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [activeFilter, setActiveFilter] = useState<'all' | ReminderCategory>('all');
  const [loading, setLoading] = useState(true);
  const [hasSystemPermission, setHasSystemPermission] = useState(true);

  useEffect(() => {
    if (visible) {
      loadReminders();
      checkSystemPermission();

      const sub = AppState.addEventListener('change', (nextState) => {
        if (nextState === 'active') {
          checkSystemPermission();
        }
      });

      return () => sub.remove();
    }
  }, [visible]);

  const checkSystemPermission = async () => {
    const granted = await NotificationService.checkPermissions();
    setHasSystemPermission(granted);
  };

  const handleRequestPermission = async () => {
    try {
      const status = await NotificationService.getAuthorizationStatus();
      if (status === AuthorizationStatus.DENIED) {
        Alert.alert(
          'Notifications are Blocked',
          'Notifications are currently disabled in your system settings. Please enable them to receive alerts for your tasks and events.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Open Settings',
              onPress: () => NotificationService.openSettings(),
            },
          ]
        );
        return;
      }

      const granted = await NotificationService.requestPermissions();
      setHasSystemPermission(granted);

      if (!granted) {
        Alert.alert(
          'Enable Notifications',
          'To receive alerts for your reminders, please allow notifications in system settings.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Open Settings',
              onPress: () => NotificationService.openSettings(),
            },
          ]
        );
      }
    } catch {
      await NotificationService.openSettings();
    }
  };

  const loadReminders = async () => {
    setLoading(true);
    const items = await RemindersService.getReminders();
    setReminders(items);
    setLoading(false);
  };

  const handleToggleTask = async (taskId: string) => {
    await StorageService.toggleTask(taskId);
    // Refresh local list
    await loadReminders();
    if (onRefreshHomeScreen) {
      onRefreshHomeScreen();
    }
  };

  const handleItemPress = (item: ReminderItem) => {
    onClose();
    if (onNavigateToScreen) {
      if (item.type === 'task') onNavigateToScreen(SCREENS.TASKS);
      else if (item.type === 'event') onNavigateToScreen(SCREENS.EVENTS);
      else if (item.type === 'goal') onNavigateToScreen(SCREENS.GOALS);
    }
  };

  const filteredReminders = reminders.filter((r) => {
    if (activeFilter === 'all') return true;
    return r.category === activeFilter;
  });

  const overdueCount = reminders.filter((r) => r.category === 'overdue').length;
  const todayCount = reminders.filter((r) => r.category === 'today').length;
  const upcomingCount = reminders.filter((r) => r.category === 'upcoming').length;

  const getTypeColor = (type: ReminderItem['type']) => {
    switch (type) {
      case 'task':
        return colors.TASKS_GLOW;
      case 'event':
        return colors.EVENTS_GLOW;
      case 'goal':
        return colors.GOALS_GLOW;
    }
  };

  const renderTypeIcon = (type: ReminderItem['type']) => {
    switch (type) {
      case 'task':
        return <TaskIcon size={20} />;
      case 'event':
        return <EventIcon size={20} day={new Date().getDate()} />;
      case 'goal':
        return <GoalIcon size={20} />;
    }
  };

  const getCategoryBadge = (category: ReminderCategory) => {
    switch (category) {
      case 'overdue':
        return { label: 'Overdue', color: colors.NOTIFICATION_RED, bg: 'rgba(255, 59, 48, 0.15)' };
      case 'today':
        return { label: 'Today', color: colors.TASKS_GLOW, bg: 'rgba(16, 185, 129, 0.15)' };
      case 'upcoming':
        return { label: 'Upcoming', color: colors.EVENTS_GLOW, bg: 'rgba(139, 92, 246, 0.15)' };
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.container,
          {
            paddingTop: insets.top,
            paddingBottom: insets.bottom + 8,
          },
        ]}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTitleRow}>
            <View style={styles.bellIconBox}>
              <BellIcon size={20} color={colors.WHITE} />
            </View>
            <Text style={styles.headerTitle}>Notifications</Text>
            {reminders.length > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{reminders.length}</Text>
              </View>
            )}
          </View>

          <TouchableOpacity
            style={styles.closeBtn}
            onPress={onClose}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Close notifications"
          >
            <CloseIcon size={20} color={colors.WHITE} />
          </TouchableOpacity>
        </View>

        {/* Permission Notice Banner (if notifications not yet enabled) */}
        {!hasSystemPermission && (
          <View style={styles.permissionBanner}>
            <View style={styles.permissionTextContainer}>
              <Text style={styles.permissionTitle}>System Alerts Disabled</Text>
              <Text style={styles.permissionSub}>
                Allow notifications to receive reminder alerts when the app is closed.
              </Text>
            </View>
            <TouchableOpacity
              style={styles.enableBtn}
              onPress={handleRequestPermission}
              activeOpacity={0.8}
            >
              <Text style={styles.enableBtnText}>Enable</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterRowWrapper}
          contentContainerStyle={styles.filterRow}
        >
          {(
            [
              { key: 'all', label: 'All', count: reminders.length },
              { key: 'overdue', label: 'Overdue', count: overdueCount },
              { key: 'today', label: 'Today', count: todayCount },
              { key: 'upcoming', label: 'Upcoming', count: upcomingCount },
            ] as const
          ).map((tab) => {
            const isActive = activeFilter === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[
                  styles.filterTab,
                  isActive && styles.filterTabActive,
                ]}
                onPress={() => setActiveFilter(tab.key)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.filterTabText,
                    isActive && styles.filterTabTextActive,
                  ]}
                >
                  {tab.label}
                  {tab.count > 0 ? ` (${tab.count})` : ''}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* List of Reminders */}
        <ScrollView
          style={styles.scrollContainer}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {loading ? (
            <View style={styles.emptyContainer} />
          ) : filteredReminders.length === 0 ? (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconCircle}>
                <BellIcon size={36} color={colors.TEXT_MUTED} />
              </View>
              <Text style={styles.emptyTitle}>
                {activeFilter === 'overdue'
                  ? 'No overdue alerts'
                  : activeFilter === 'today'
                  ? 'Nothing scheduled for today'
                  : 'You’re all caught up!'}
              </Text>
              <Text style={styles.emptySubtitle}>
                {activeFilter === 'all'
                  ? 'Reminders from tasks and scheduled events will appear here.'
                  : 'No items match this filter category.'}
              </Text>
            </View>
          ) : (
            filteredReminders.map((item) => {
              const badge = getCategoryBadge(item.category);
              const typeColor = getTypeColor(item.type);

              return (
                <TouchableOpacity
                  key={item.id}
                  style={styles.reminderCard}
                  activeOpacity={0.75}
                  onPress={() => handleItemPress(item)}
                >
                  {/* Left Type Icon or Task Checkbox */}
                  {item.type === 'task' ? (
                    <TouchableOpacity
                      style={[styles.taskCheckbox, { borderColor: typeColor }]}
                      onPress={() => handleToggleTask(item.sourceId)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      {item.completed && <CheckmarkSmallIcon size={12} color={colors.WHITE} />}
                    </TouchableOpacity>
                  ) : (
                    <View style={[styles.typeIconBox, { backgroundColor: typeColor + '20' }]}>
                      {renderTypeIcon(item.type)}
                    </View>
                  )}

                  {/* Text Details */}
                  <View style={styles.itemDetails}>
                    <View style={styles.itemTopRow}>
                      <Text style={styles.itemTitle} numberOfLines={1}>
                        {item.title}
                      </Text>
                      <View style={[styles.categoryPill, { backgroundColor: badge.bg }]}>
                        <Text style={[styles.categoryPillText, { color: badge.color }]}>
                          {badge.label}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.itemSubtitle} numberOfLines={1}>
                      {item.subtitle}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.BACKGROUND_DARK,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    flexShrink: 1,
    marginRight: 8,
    gap: 10,
  },
  bellIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.BELL_BG,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  headerTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: colors.WHITE,
    letterSpacing: -0.3,
    flexShrink: 1,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: colors.NOTIFICATION_RED,
    flexShrink: 0,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.WHITE,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.BELL_BG,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  permissionBanner: {
    marginHorizontal: 16,
    marginBottom: 14,
    padding: 14,
    backgroundColor: colors.MODAL_ROW_BG,
    borderRadius: METRICS.radiusMd,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.TASKS_BORDER_GLOW,
    gap: 12,
    flexWrap: 'wrap',
  },
  permissionTextContainer: {
    flex: 1,
    minWidth: 160,
    gap: 2,
  },
  permissionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.WHITE,
  },
  permissionSub: {
    fontSize: 12,
    color: colors.TEXT_MUTED,
    lineHeight: 16,
  },
  enableBtn: {
    backgroundColor: colors.TASKS_GLOW,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    flexShrink: 0,
  },
  enableBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.WHITE,
  },
  filterRowWrapper: {
    flexGrow: 0,
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },
  filterTab: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: colors.MODAL_ROW_BG,
  },
  filterTabActive: {
    backgroundColor: colors.WHITE,
  },
  filterTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.TEXT_MUTED,
  },
  filterTabTextActive: {
    color: colors.BACKGROUND_DARK,
    fontWeight: '700',
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
    gap: 10,
  },
  reminderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderRadius: METRICS.radiusMd,
    padding: 14,
    gap: 12,
  },
  taskCheckbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  typeIconBox: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  itemDetails: {
    flex: 1,
    flexShrink: 1,
    gap: 4,
  },
  itemTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: 6,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.WHITE,
    flex: 1,
    flexShrink: 1,
    minWidth: 120,
  },
  categoryPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: 'flex-start',
    flexShrink: 0,
  },
  categoryPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  itemSubtitle: {
    fontSize: 13,
    color: colors.TEXT_MUTED,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    paddingHorizontal: 32,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.CARD_CONTAINER_BG,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.WHITE,
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: colors.TEXT_MUTED,
    textAlign: 'center',
    lineHeight: 20,
  },
});
