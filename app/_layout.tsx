import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Logger } from '../src/services/logger';

export default function RootLayout() {
  useEffect(() => {
    Logger.init();
  }, []);
  return (
    <SafeAreaProvider>
      <View style={{ flex: 1, backgroundColor: '#FAF7F2' }}>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: '#FAF7F2' },
            animation: 'slide_from_right',
            animationDuration: 280,
          }}
        />
      </View>
    </SafeAreaProvider>
  );
}
