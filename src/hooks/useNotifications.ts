import { useState, useEffect, useCallback } from 'react';
import { Vibration, AppState, AppStateStatus, DeviceEventEmitter } from 'react-native';
import notifee, { EventType, Event } from '@notifee/react-native';
import { SCREENS, ScreenType } from '../constants/screens';
import { NotificationService } from '../services/notifications';

export interface ActiveBannerAlert {
  id: string;
  type: 'task' | 'event' | 'goal';
  title: string;
  body: string;
}

export function useNotifications(onNavigate: (screen: ScreenType) => void) {
  const [activeBanner, setActiveBanner] = useState<ActiveBannerAlert | null>(null);
  const [activeAlarm, setActiveAlarm] = useState<ActiveBannerAlert | null>(null);

  const triggerAlarm = useCallback((id: string, title: string, body: string) => {
    let itemType: 'task' | 'event' | 'goal' = 'task';
    if (id.startsWith('event-')) itemType = 'event';
    if (id.startsWith('goal-')) itemType = 'goal';

    setActiveAlarm({
      id,
      type: itemType,
      title: title || 'Reminder',
      body: body || '',
    });
  }, []);

  // Check if there is a pending alarm (from background click or cold start)
  const checkPendingAlarm = useCallback(() => {
    const pending = NotificationService.consumePendingAlarm();
    if (pending) {
      triggerAlarm(pending.id, pending.title, pending.body);
    }
  }, [triggerAlarm]);

  // Handle app state changes (background -> active)
  useEffect(() => {
    checkPendingAlarm();

    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        checkPendingAlarm();
      }
    };

    const sub = AppState.addEventListener('change', handleAppStateChange);
    const emitterSub = DeviceEventEmitter.addListener('NOTIFEE_ALARM_EVENT', (payload) => {
      if (payload) {
        triggerAlarm(payload.id, payload.title, payload.body);
      }
    });

    return () => {
      sub.remove();
      emitterSub.remove();
    };
  }, [checkPendingAlarm, triggerAlarm]);

  // Check if the app was opened by tapping a notification (from killed state)
  useEffect(() => {
    notifee.getInitialNotification().then(initial => {
      if (initial?.notification) {
        triggerAlarm(
          initial.notification.id || '',
          initial.notification.title || 'Reminder',
          initial.notification.body || '',
        );
      }
    }).catch(() => {});
  }, [triggerAlarm]);

  // Listen for foreground events (app already open)
  useEffect(() => {
    const unsubscribe = notifee.onForegroundEvent(({ type, detail }: Event) => {
      if (!detail.notification) return;

      const notifId = detail.notification.id || '';

      if (type === EventType.DELIVERED) {
        try { Vibration.vibrate([0, 200, 100, 200]); } catch { /* ignore */ }
        triggerAlarm(
          notifId,
          detail.notification.title || 'Reminder',
          detail.notification.body || '',
        );
      } else if (type === EventType.PRESS) {
        triggerAlarm(
          notifId,
          detail.notification.title || 'Reminder',
          detail.notification.body || '',
        );
      }
    });

    return () => unsubscribe();
  }, [triggerAlarm]);

  const dismissBanner = () => setActiveBanner(null);
  const dismissAlarm = () => setActiveAlarm(null);

  const handleBannerPress = (alert: ActiveBannerAlert) => {
    if (alert.type === 'task') onNavigate(SCREENS.TASKS);
    else if (alert.type === 'event') onNavigate(SCREENS.EVENTS);
    else if (alert.type === 'goal') onNavigate(SCREENS.GOALS);
    dismissBanner();
  };

  return {
    activeBanner,
    activeAlarm,
    dismissBanner,
    dismissAlarm,
    handleBannerPress,
  };
}
