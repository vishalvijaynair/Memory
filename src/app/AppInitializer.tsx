/**
 * AppInitializer.tsx
 *
 * Runs all one-time startup side-effects (storage preload, etc.)
 * and renders children once ready.
 */

import React, { useEffect } from 'react';
import { StorageService } from '../services/storage';
import { NotificationService } from '../services/notifications';

interface Props {
  children: React.ReactNode;
}

export const AppInitializer: React.FC<Props> = ({ children }) => {
  useEffect(() => {
    StorageService.preloadAll().then(() => {
      const settings = StorageService.getSettingsSync();
      NotificationService.ensureChannel(settings.notificationSound);
    });
    NotificationService.requestPermissions();
  }, []);

  return children as React.ReactElement;
};
