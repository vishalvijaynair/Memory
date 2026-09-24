import notifee, { AuthorizationStatus } from '@notifee/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PERMISSION_KEY = '@memory_notification_permission_granted';

export const NotificationPermissionService = {
  // Check if native OS permissions have been granted
  async checkPermission(): Promise<boolean> {
    try {
      const settings = await notifee.getNotificationSettings();
      const isAuthorized = settings.authorizationStatus >= AuthorizationStatus.AUTHORIZED;
      return isAuthorized;
    } catch (e) {
      console.error('Error checking notification permission', e);
      const stored = await AsyncStorage.getItem(PERMISSION_KEY);
      return stored === 'true';
    }
  },

  // Request native OS notification permissions (iOS popup & Android 13+ prompt)
  async requestPermission(): Promise<boolean> {
    try {
      const settings = await notifee.requestPermission();
      const granted = settings.authorizationStatus >= AuthorizationStatus.AUTHORIZED;
      await AsyncStorage.setItem(PERMISSION_KEY, granted ? 'true' : 'false');
      return granted;
    } catch (e) {
      console.error('Error requesting notification permission', e);
      return false;
    }
  },
};
