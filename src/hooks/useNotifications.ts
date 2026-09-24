import { useState, useEffect } from 'react';
import { Vibration } from 'react-native';
import notifee, { EventType, Event } from '@notifee/react-native';
import { ScreenType } from '../types';

export interface ActiveBannerAlert {
  id: string;
  type: 'task' | 'event' | 'goal';
  title: string;
  body: string;
}

export function useNotifications(onNavigate: (screen: ScreenType) => void) {
  const [activeBanner, setActiveBanner] = useState<ActiveBannerAlert | null>(null);

  useEffect(() => {
    const unsubscribe = notifee.onForegroundEvent(({ type, detail }: Event) => {
      if (type === EventType.DELIVERED && detail.notification) {
        const notifId = detail.notification.id || '';
        let itemType: 'task' | 'event' | 'goal' = 'task';
        if (notifId.startsWith('event-')) itemType = 'event';
        if (notifId.startsWith('goal-')) itemType = 'goal';

        try {
          Vibration.vibrate([0, 200, 100, 200]);
        } catch {
          // Ignore
        }

        setActiveBanner({
          id: notifId,
          type: itemType,
          title: detail.notification.title || 'Reminder',
          body: detail.notification.body || '',
        });
      } else if (type === EventType.PRESS && detail.notification?.id) {
        const notifId = detail.notification.id;
        if (notifId.startsWith('task-')) {
          onNavigate('tasks');
        } else if (notifId.startsWith('event-')) {
          onNavigate('events');
        } else if (notifId.startsWith('goal-')) {
          onNavigate('goals');
        }
      }
    });

    return () => unsubscribe();
  }, [onNavigate]);

  const dismissBanner = () => setActiveBanner(null);

  const handleBannerPress = (alert: ActiveBannerAlert) => {
    if (alert.type === 'task') onNavigate('tasks');
    else if (alert.type === 'event') onNavigate('events');
    else if (alert.type === 'goal') onNavigate('goals');
    dismissBanner();
  };

  return {
    activeBanner,
    dismissBanner,
    handleBannerPress,
  };
}
