import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppInitializer } from './src/app/AppInitializer';
import { RootStack } from './src/navigation/RootStack';

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <AppInitializer>
        <RootStack />
      </AppInitializer>
    </SafeAreaProvider>
  );
}

export default App;
