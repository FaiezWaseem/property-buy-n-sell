import { DarkTheme, ThemeProvider } from '@react-navigation/native';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { seedSampleData } from '../data/seed';
import { db } from '../db/client';
import migrations from '../db/migrations/migrations';
import { sweepUnusedMedia } from '../services/backup';
import { ensureDirs } from '../services/media';
import { seedAmenities } from '../services/properties';
import { colors, type } from '../theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.bg, card: colors.bg2, text: colors.text, border: colors.border, primary: colors.accent },
};

export default function RootLayout() {
  const { success, error } = useMigrations(db, migrations);
  const [ready, setReady] = useState(false);
  const [failure, setFailure] = useState<Error>();

  useEffect(() => {
    if (!success) return;
    (async () => {
      try {
        ensureDirs();
        seedAmenities();
        sweepUnusedMedia();
        await seedSampleData();
      } catch (e) {
        console.warn('Startup task failed', e);
        setFailure(e as Error);
      }
      setReady(true);
    })();
  }, [success]);

  useEffect(() => {
    if (ready || error) SplashScreen.hideAsync().catch(() => {});
  }, [ready, error]);

  if (error) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center', padding: 24, gap: 8 }}>
        <Text style={type.heading}>The database could not be opened</Text>
        <Text style={type.muted}>{error.message}</Text>
      </View>
    );
  }
  if (!ready) return null;
  if (failure) console.warn(failure.message);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaProvider>
        <ThemeProvider value={theme}>
          <StatusBar style="light" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="filters" options={{ presentation: 'modal' }} />
            <Stack.Screen name="property/form" options={{ gestureEnabled: false }} />
            <Stack.Screen name="viewer" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
          </Stack>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
