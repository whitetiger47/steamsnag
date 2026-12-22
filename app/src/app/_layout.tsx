import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { Sora_500Medium, Sora_600SemiBold } from '@expo-google-fonts/sora';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { gameIdFromResponse } from '@/lib/notifications';
import { AppProvider, useApp } from '@/lib/store';
import { C } from '@/lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Sora_500Medium, Sora_600SemiBold, Inter_400Regular, Inter_500Medium, Inter_600SemiBold });
  return (
    <SafeAreaProvider style={{ backgroundColor: C.ground }}>
      <AppProvider>
        <StatusBar style="light" />
        {fontsLoaded ? <Root /> : null}
      </AppProvider>
    </SafeAreaProvider>
  );
}

function Root() {
  const { ready } = useApp();
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);
  if (!ready) return null;
  return (
    <>
      {Platform.OS !== 'web' ? <NotificationTaps /> : null}
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.ground }, animation: 'fade_from_bottom' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="welcome" options={{ animation: 'fade' }} />
        <Stack.Screen name="game/[id]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="share" options={{ animation: 'slide_from_bottom' }} />
      </Stack>
    </>
  );
}

// Tapping an alert or reminder opens that game's page.
function NotificationTaps() {
  const response = Notifications.useLastNotificationResponse();
  const handled = useRef<string | null>(null);
  useEffect(() => {
    const id = gameIdFromResponse(response);
    const key = response?.notification.request.identifier ?? null;
    if (!id || !key || handled.current === key) return;
    handled.current = key;
    router.push({ pathname: '/game/[id]', params: { id } });
  }, [response]);
  return null;
}
