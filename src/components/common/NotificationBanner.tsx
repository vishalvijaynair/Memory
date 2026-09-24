import React, { useEffect, useRef } from 'react';
import {
  Animated,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  PanResponder,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BellIcon } from '../icons/BellIcon';
import { CloseIcon } from '../icons/CloseIcon';
import { TaskIcon } from '../icons/TaskIcon';
import { EventIcon } from '../icons/EventIcon';
import { ScheduledAlert } from '../../services/localNotificationScheduler';
import colors from '../../constants/colors';
import { METRICS } from '../../constants/styles';

interface NotificationBannerProps {
  alert: ScheduledAlert | null;
  onDismiss: () => void;
  onPressAlert?: (alert: ScheduledAlert) => void;
}

export const NotificationBanner: React.FC<NotificationBannerProps> = ({
  alert,
  onDismiss,
  onPressAlert,
}) => {
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(-120)).current;
  const dismissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (alert) {
      // Clear previous auto-dismiss timer
      if (dismissTimerRef.current) {
        clearTimeout(dismissTimerRef.current);
      }

      // Slide down
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        bounciness: 4,
        speed: 14,
      }).start();

      // Auto dismiss after 6 seconds
      dismissTimerRef.current = setTimeout(() => {
        handleDismiss();
      }, 6000);
    } else {
      translateY.setValue(-120);
    }

    return () => {
      if (dismissTimerRef.current) {
        clearTimeout(dismissTimerRef.current);
      }
    };
  }, [alert]);

  const handleDismiss = () => {
    Animated.timing(translateY, {
      toValue: -140,
      duration: 220,
      useNativeDriver: true,
    }).start(() => {
      onDismiss();
    });
  };

  if (!alert) return null;

  const getTypeColor = () => {
    switch (alert.type) {
      case 'task':
        return colors.TASKS_GLOW;
      case 'event':
        return colors.EVENTS_GLOW;
      default:
        return colors.GOALS_GLOW;
    }
  };

  const typeColor = getTypeColor();

  return (
    <Animated.View
      style={[
        styles.bannerContainer,
        {
          top: insets.top + 6,
          transform: [{ translateY }],
        },
      ]}
    >
      <TouchableOpacity
        style={styles.bannerInner}
        activeOpacity={0.88}
        onPress={() => {
          if (onPressAlert) {
            onPressAlert(alert);
          }
          handleDismiss();
        }}
      >
        {/* Left Icon */}
        <View style={[styles.iconBox, { backgroundColor: typeColor + '25' }]}>
          {alert.type === 'task' ? (
            <TaskIcon size={20} />
          ) : alert.type === 'event' ? (
            <EventIcon size={20} day={new Date().getDate()} />
          ) : (
            <BellIcon size={20} color={typeColor} />
          )}
        </View>

        {/* Content */}
        <View style={styles.textContainer}>
          <View style={styles.titleRow}>
            <Text style={styles.alertLabel}>REMINDER</Text>
            <Text style={styles.alertTitle} numberOfLines={1}>
              {alert.title}
            </Text>
          </View>
          <Text style={styles.alertBody} numberOfLines={1}>
            {alert.body}
          </Text>
        </View>

        {/* Dismiss Button */}
        <TouchableOpacity
          style={styles.dismissBtn}
          onPress={(e) => {
            e.stopPropagation();
            handleDismiss();
          }}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <CloseIcon size={16} color={colors.TEXT_MUTED} />
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  bannerContainer: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 9999,
    elevation: 10,
    shadowColor: colors.BLACK,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
  },
  bannerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.CARD_CONTAINER_BG,
    borderRadius: METRICS.radiusMd,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.BORDER_MODAL,
    gap: 12,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textContainer: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  alertLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.TASKS_GLOW,
    letterSpacing: 0.5,
  },
  alertTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.WHITE,
    flex: 1,
  },
  alertBody: {
    fontSize: 13,
    color: colors.TEXT_MUTED,
  },
  dismissBtn: {
    padding: 6,
    borderRadius: 12,
    backgroundColor: colors.BELL_BG,
  },
});
