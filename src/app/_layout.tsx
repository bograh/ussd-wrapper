import '@/global.css';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  type AppStateStatus,
  Platform,
  View,
} from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { queryClient } from '@/stores/query-client';
import { runInitialMigration } from '@/db/client';
import { useOnboardingStatus } from '@/features/onboarding/use-onboarding-status';
import { useAppLock } from '@/features/app-lock/use-app-lock';
import { repos } from '@/repositories';

function RootRouterGate() {
  const router = useRouter();
  const segments = useSegments();
  const status = useOnboardingStatus();
  const lock = useAppLock();

  useEffect(() => {
    if (!status.data || lock === 'checking') return;
    if (lock === 'locked') return;
    const inOnboarding = segments[0] === '(onboarding)';
    if (!status.data.complete && !inOnboarding) {
      router.replace('/(onboarding)');
    } else if (status.data.complete && inOnboarding) {
      router.replace('/(tabs)');
    }
  }, [status.data, segments, lock, router]);

  if (lock === 'locked') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }
  return null;
}

function PendingTxResumer() {
  const router = useRouter();
  const segments = useSegments();
  useEffect(() => {
    const check = async () => {
      if (segments[0] === '(onboarding)') return;
      try {
        const pending = await repos().transactions.listRecentPending(15 * 60 * 1000);
        if (pending[0]) {
          router.push({ pathname: '/ussd-session/[id]', params: { id: pending[0].id } });
        }
      } catch {
        // ignore — DB might not be ready
      }
    };
    const sub = AppState.addEventListener('change', (s: AppStateStatus) => {
      if (s === 'active') void check();
    });
    return () => sub.remove();
  }, [router, segments]);
  return null;
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [dbReady, setDbReady] = useState(Platform.OS === 'web');

  useEffect(() => {
    if (Platform.OS === 'web') return;
    runInitialMigration()
      .catch(() => {})
      .finally(() => setDbReady(true));
  }, []);

  if (!dbReady) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <AnimatedSplashOverlay />
        <RootRouterGate />
        <PendingTxResumer />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(onboarding)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="send-money" />
          <Stack.Screen name="ussd-session/[id]" />
        </Stack>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
