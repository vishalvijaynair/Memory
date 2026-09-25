/**
 * RootStack.tsx
 *
 * Renders the active screen and handles all navigation between screens.
 * Also owns the hardware back button listener on Android.
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { BackHandler, Animated, StyleSheet } from 'react-native';
import { HomeScreen } from '../screens/HomeScreen';
import { NotesScreen } from '../screens/NotesScreen';
import { TasksScreen } from '../screens/TasksScreen';
import { EventsScreen } from '../screens/EventsScreen';
import { GoalsScreen } from '../screens/GoalsScreen';
import { NotificationBanner } from '../components/common/NotificationBanner';
import { AlarmOverlay } from '../components/common/AlarmOverlay';
import { NotificationService } from '../services/notifications';
import { useNotifications } from '../hooks/useNotifications';
import { ScreenType } from '../types';
import colors from '../constants/colors';

export const RootStack: React.FC = () => {
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('home');
  const [openCreateDirectly, setOpenCreateDirectly] = useState(false);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const animateTo = useCallback((screen: ScreenType, openCreate = false) => {
    fadeAnim.setValue(0.7);
    setOpenCreateDirectly(openCreate);
    setCurrentScreen(screen);
    Animated.timing(fadeAnim, { toValue: 1, duration: 180, useNativeDriver: true }).start();
  }, [fadeAnim]);

  const goHome = useCallback(() => animateTo('home'), [animateTo]);

  // Android hardware back button
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (currentScreen !== 'home') { goHome(); return true; }
      return false;
    });
    return () => sub.remove();
  }, [currentScreen, goHome]);

  const { activeBanner, activeAlarm, dismissBanner, dismissAlarm, handleBannerPress } =
    useNotifications(animateTo);

  const handleSnooze = useCallback(async () => {
    if (activeAlarm) {
      await NotificationService.cancel(activeAlarm.id);
      await NotificationService._schedule(
        activeAlarm.id,
        activeAlarm.title,
        'Snoozed for 10 minutes',
        Date.now() + 10 * 60 * 1000,
      );
    }
    dismissAlarm();
  }, [activeAlarm, dismissAlarm]);

  const handleStop = useCallback(async () => {
    if (activeAlarm) {
      await NotificationService.cancel(activeAlarm.id);
    }
    dismissAlarm();
  }, [activeAlarm, dismissAlarm]);

  return (
    <Animated.View style={[styles.root, { opacity: fadeAnim }]}>
      <NotificationBanner alert={activeBanner} onDismiss={dismissBanner} onPressAlert={handleBannerPress} />
      <AlarmOverlay
        visible={!!activeAlarm}
        title={activeAlarm?.title || ''}
        body={activeAlarm?.body || ''}
        onSnooze={handleSnooze}
        onStop={handleStop}
      />

      {currentScreen === 'home'   && <HomeScreen onNavigate={animateTo} />}
      {currentScreen === 'notes'  && <NotesScreen  onBack={goHome} openCreateDirectly={openCreateDirectly} />}
      {currentScreen === 'tasks'  && <TasksScreen  onBack={goHome} openCreateDirectly={openCreateDirectly} />}
      {currentScreen === 'events' && <EventsScreen onBack={goHome} openCreateDirectly={openCreateDirectly} />}
      {currentScreen === 'goals'  && <GoalsScreen  onBack={goHome} openCreateDirectly={openCreateDirectly} />}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.BACKGROUND_DARK,
  },
});
