/**
 * appConfig.ts
 *
 * Central configuration file for application metadata, versioning,
 * developer details, about descriptions, and privacy policy.
 */

import emojis from '../constants/emojis';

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
    spacesGuide: { icon: string; title: string; desc: string }[];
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
  versionName: '2.0.0',
  versionCode: 4,
  buildNumber: '2026.12.08',
  developer: 'Vishal V Nair',
  tagline: 'Private Local Vault & End-to-End Encrypted Shared Spaces',

  aboutApp: {
    title: 'Why Memory?',
    paragraphs: [
      'Memory brings your notes, tasks, events, and goals into one fast, dark-mode space — while giving you complete control over what stays strictly on your phone and what syncs with the people you trust.',
      'By default, Memory opens directly in your offline Local Note vault with zero forced sign-ins or trackers.',
      'Whenever you want multi-device backup or group collaboration, sign in to sync Cloud Notes or create an encrypted Shared Circle.',
    ],
    spacesGuide: [
      {
        icon: emojis.LOCK,
        title: 'Local Note (Device Only)',
        desc: '100% offline in device storage with optional 4-digit PIN auto-lock. Never sent to any server.',
      },
      {
        icon: emojis.CLOUD,
        title: 'Cloud Notes (Account Backup)',
        desc: 'Synced across your devices when you sign in with your email and password — restored automatically if you reinstall.',
      },
      {
        icon: emojis.GROUP,
        title: 'Shared Circles (Friends & Family)',
        desc: 'Real-time collaborative notes, tasks, events, and goals protected by an invite code, circle password, and AES-256 encryption.',
      },
    ],
  },

  privacyPolicy: {
    title: 'Privacy & Zero-Knowledge Security',
    summary:
      'Your Local Note never leaves your device, and all Cloud & Shared Circle memories are encrypted on-device before syncing.',
    points: [
      'Local Note Stays Offline: Personal offline memories are never uploaded to Firebase or external servers.',
      'End-to-End Encrypted Cloud: Cloud Notes and Shared Circle titles, notes, tasks, events, and goals are encrypted with AES-256-CBC + HMAC-SHA256 before leaving your phone.',
      'Zero Plaintext on Server: Encryption keys are derived via PBKDF2 from your password and backed up encrypted under your account.',
      'No Ads or Analytics Tracking: Memory never tracks behavior or sells personal data.',
    ],
  },

  packagesUsed: [
    {
      name: 'React Native',
      version: '0.87.1',
      description: 'High-performance native mobile engine with Fabric & Bridgeless architecture',
    },
    {
      name: 'firebase',
      version: '13.4.0',
      description: 'Authentication & Cloud Firestore real-time sync with offline persistence',
    },
    {
      name: 'crypto-js',
      version: '4.2.0',
      description: 'Client-side PBKDF2 key derivation, AES-256 encryption, and HMAC-SHA256 integrity verification',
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
      version: '3.1.1',
      description: 'Persistent on-device key-value storage engine for Local Vault & offline caching',
    },
    {
      name: 'react-native-safe-area-context',
      version: '5.5.2',
      description: 'Edge-to-edge layout management across modern mobile screens',
    },
    {
      name: 'react-native-svg',
      version: '15.15.5',
      description: 'Scalable vector icons and crisp visual elements',
    },
  ],
};
