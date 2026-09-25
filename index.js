/**
 * @format
 */

import { AppRegistry, DeviceEventEmitter } from 'react-native';
import notifee, { EventType } from '@notifee/react-native';
import App from './App';
import { name as appName } from './app.json';
import { NotificationService } from './src/services/notifications';

// Handle notification presses when the app is in the background
notifee.onBackgroundEvent(async ({ type, detail }) => {
  if (type === EventType.PRESS || type === EventType.ACTION_PRESS) {
    if (detail.notification) {
      const payload = {
        id: detail.notification.id || '',
        title: detail.notification.title || 'Reminder',
        body: detail.notification.body || '',
      };
      NotificationService.setPendingAlarm(payload);
      DeviceEventEmitter.emit('NOTIFEE_ALARM_EVENT', payload);
    }
  }
});

AppRegistry.registerComponent(appName, () => App);
