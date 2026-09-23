import React, { useState } from 'react';
import { StatusBar, BackHandler } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { HomeScreen } from './src/screens/HomeScreen';
import { NotesScreen } from './src/screens/NotesScreen';
import { TasksScreen } from './src/screens/TasksScreen';
import { EventsScreen } from './src/screens/EventsScreen';
import { GoalsScreen } from './src/screens/GoalsScreen';
import { ScreenType } from './src/types';

function App() {
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('home');
  const [openCreateDirectly, setOpenCreateDirectly] = useState(false);

  // Handle hardware back button on Android
  React.useEffect(() => {
    const onBackPress = () => {
      if (currentScreen !== 'home') {
        setCurrentScreen('home');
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
    setOpenCreateDirectly(openCreate);
    setCurrentScreen(screen);
  };

  const handleBackToHome = () => {
    setCurrentScreen('home');
    setOpenCreateDirectly(false);
  };

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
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
    </SafeAreaProvider>
  );
}

export default App;
