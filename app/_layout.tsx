import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import '../src/features/platform/notifications/notificationHandler';
import { NotificationRouter } from '../src/features/platform/notifications/NotificationRouter';
import { FavoriteSoundController } from '../src/features/settings/FavoriteSoundController';
import { SettingsBootstrap } from '../src/features/settings/SettingsBootstrap';
import { store } from '../src/store/store';
import { AppThemeProvider, useAppTheme } from '../src/theme';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PTSans: require('../assets/fonts/PT_Sans-Web-Regular.ttf'),
  });
  const fontsReady = fontsLoaded || fontError != null;

  useEffect(() => {
    if (fontsReady) {
      void SplashScreen.hideAsync();
    }
  }, [fontsReady]);

  if (!fontsReady) return null;

  return (
    <Provider store={store}>
      <AppThemeProvider fontFamily={fontsLoaded ? 'PTSans' : undefined}>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <SafeAreaProvider>
            <RootNavigator />
          </SafeAreaProvider>
        </GestureHandlerRootView>
      </AppThemeProvider>
    </Provider>
  );
}

function RootNavigator() {
  const theme = useAppTheme();

  return (
    <>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <SettingsBootstrap />
      <FavoriteSoundController />
      <NotificationRouter />
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: theme.colors.bg },
          headerStyle: { backgroundColor: theme.colors.surface },
          headerTintColor: theme.colors.accent,
          headerTitleStyle: {
            color: theme.colors.text,
            fontFamily: theme.fontFamily,
          },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="topic/[id]" options={{ title: 'Карточка страны' }} />
        <Stack.Screen name="+not-found" options={{ title: 'Страница не найдена' }} />
      </Stack>
    </>
  );
}
