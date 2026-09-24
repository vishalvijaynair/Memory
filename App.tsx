import React, { useState, useEffect } from 'react';
import { StatusBar, BackHandler, Animated, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { HomeScreen } from './src/screens/HomeScreen';
import { NotesScreen } from './src/screens/NotesScreen';
import { TasksScreen } from './src/screens/TasksScreen';
import { EventsScreen } from './src/screens/EventsScreen';
import { GoalsScreen } from './src/screens/GoalsScreen';
import { NotificationBanner } from './src/components/common/NotificationBanner';
import { StorageService } from './src/services/storage';
import { LocalNotificationScheduler, ScheduledAlert } from './src/services/localNotificationScheduler';
import { ScreenType } from './src/types';
import colors from './src/constants/colors';

import notifee, { EventType } from '@notifee/react-native';

function App() {
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('home');
  const [openCreateDirectly, setOpenCreateDirectly] = useState(false);
  const [activeBannerAlert, setActiveBannerAlert] = useState<ScheduledAlert | null>(null);
  const fadeAnim = React.useRef(new Animated.Value(1)).current;

  // Preload all offline storage into memory and listen for scheduled alerts
  useEffect(() => {
    StorageService.preloadAll();

    const unsubscribe = LocalNotificationScheduler.addListener((alert) => {
      setActiveBannerAlert(alert);
    });

    // Listen for native OS notification press events
    const notifeeUnsubscribe = notifee.onForegroundEvent(({ type, detail }) => {
      if (type === EventType.PRESS && detail.notification?.id) {
        const notifId = detail.notification.id;
        if (notifId.startsWith('task-')) {
          handleNavigate('tasks');
        } else if (notifId.startsWith('event-')) {
          handleNavigate('events');
        } else if (notifId.startsWith('goal-')) {
          handleNavigate('goals');
        }
      }
    });

    return () => {
      unsubscribe();
      notifeeUnsubscribe();
    };
  }, []);

  // Handle hardware back button on Android
  useEffect(() => {
    const onBackPress = () => {
      if (currentScreen !== 'home') {
        handleBackToHome();
        return true;
      }
      return false;
    };

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      onBackPress
    );

    return () => subscription.remove();
  }, [currentScreen]);

  const handleNavigate = (screen: ScreenType, openCreate = false) => {
    fadeAnim.setValue(0.7);
    setOpenCreateDirectly(openCreate);
    setCurrentScreen(screen);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 180,
      useNativeDriver: true,
    }).start();
  };

  const handleBackToHome = () => {
    fadeAnim.setValue(0.7);
    setCurrentScreen('home');
    setOpenCreateDirectly(false);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 180,
      useNativeDriver: true,
    }).start();
  };

  const handlePressBanner = (alert: ScheduledAlert) => {
    if (alert.type === 'task') handleNavigate('tasks');
    else if (alert.type === 'event') handleNavigate('events');
    else if (alert.type === 'goal') handleNavigate('goals');
  };

  return (
    <SafeAreaProvider style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* Global In-App Notification Toast Banner */}
      <NotificationBanner
        alert={activeBannerAlert}
        onDismiss={() => setActiveBannerAlert(null)}
        onPressAlert={handlePressBanner}
      />

      <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
        {currentScreen === 'home' && (
          <HomeScreen onNavigate={handleNavigate} />
        )}
        {currentScreen === 'notes' && (
          <NotesScreen
            onBack={handleBackToHome}
            openCreateDirectly={openCreateDirectly}
          />
        )}
        {currentScreen === 'tasks' && (
          <TasksScreen
            onBack={handleBackToHome}
            openCreateDirectly={openCreateDirectly}
          />
        )}
        {currentScreen === 'events' && (
          <EventsScreen
            onBack={handleBackToHome}
            openCreateDirectly={openCreateDirectly}
          />
        )}
        {currentScreen === 'goals' && (
          <GoalsScreen
            onBack={handleBackToHome}
            openCreateDirectly={openCreateDirectly}
          />
        )}
      </Animated.View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.BACKGROUND_DARK,
  },
  container: {
    flex: 1,
  },
});

export default App;
