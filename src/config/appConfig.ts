/**
 * appConfig.ts
 *
 * Central configuration file for application metadata, versioning,
 * developer details, about descriptions, and privacy policy.
 */

export interface PackageInfo {
  name: string;
  version: string;
  description: string;
}

export interface AppConfig {
  appName: string;
  versionName: string;
  versionCode: number;
  buildNumber: string;
  developer: string;
  tagline: string;
  aboutApp: {
    title: string;
    paragraphs: string[];
  };
  privacyPolicy: {
    title: string;
    summary: string;
    points: string[];
  };
  packagesUsed: PackageInfo[];
}

export const APP_CONFIG: AppConfig = {
  appName: 'Memory',
  versionName: '1.0.3',
  versionCode: 3,
  buildNumber: '2026.09.25',
  developer: 'Vishal V Nair',
  tagline: 'Your Offline-First Personal Productivity Hub',

  aboutApp: {
    title: 'Why Memory?',
    paragraphs: [
      'Memory was built to solve a simple problem: keeping your thoughts, tasks, events, and goals in one unified place without distractions or clutter.',
      'It focuses on speed, simplicity, and a dark-mode first design to give you complete control over your daily productivity.',
      'With robust background alarms, Memory ensures you never miss a deadline, even when your phone is locked or the app is closed.',
    ],
  },

  privacyPolicy: {
    title: 'Privacy & Data Ownership',
    summary:
      'Memory is an offline-first app. Your data is yours alone.',
    points: [
      '100% Local Storage: Everything stays on your device.',
      'No Tracking: We don’t use analytics or tracking SDKs.',
      'No Cloud Sync: Your data is never sent to any external servers.',
    ],
  },

  packagesUsed: [
    {
      name: 'React Native',
      version: '0.87.1',
      description: 'High-performance native mobile engine with Fabric & Bridgeless architecture',
    },
    {
      name: '@notifee/react-native',
      version: '9.1.8',
      description: 'Reliable OS-level AlarmManager and notification service',
    },
    {
      name: 'react-native-sound',
      version: '0.13.0',
      description: 'Native audio player for alarm looping and reminder chimes',
    },
    {
      name: '@react-native-async-storage/async-storage',
      version: '2.1.2',
      description: 'Persistent on-device key-value storage engine',
    },
    {
      name: 'react-native-safe-area-context',
      version: '5.6.2',
      description: 'Edge-to-edge layout management across modern mobile screens',
    },
    {
      name: 'react-native-svg',
      version: '15.15.1',
      description: 'Scalable vector icons and crisp visual elements',
    },
  ],
};
