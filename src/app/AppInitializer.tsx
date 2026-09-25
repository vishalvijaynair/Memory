/**
 * AppInitializer.tsx
 *
 * Runs all one-time startup side-effects (storage preload, etc.)
 * and renders children once ready.
 */

import { useEffect } from 'react';
import { StorageService } from '../services/storage';

interface Props {
  children: React.ReactNode;
}

export const AppInitializer: React.FC<Props> = ({ children }) => {
  useEffect(() => {
    StorageService.preloadAll();
  }, []);

  return children as React.ReactElement;
};
