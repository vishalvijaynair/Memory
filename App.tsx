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
import { useNotifications } from './src/hooks/useNotifications';
import { ScreenType } from './src/types';
import colors from './src/constants/colors';

function App() {
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('home');
  const [openCreateDirectly, setOpenCreateDirectly] = useState(false);
  const fadeAnim = React.useRef(new Animated.Value(1)).current;

  // Preload all offline storage into memory at startup
  useEffect(() => {
    StorageService.preloadAll();
  }, []);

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

  // Notification banner & foreground tap listener
  const { activeBanner, dismissBanner, handleBannerPress } = useNotifications(handleNavigate);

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

  return (
    <SafeAreaProvider style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* Global In-App Notification Toast Banner */}
      <NotificationBanner
        alert={activeBanner}
        onDismiss={dismissBanner}
        onPressAlert={handleBannerPress}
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
