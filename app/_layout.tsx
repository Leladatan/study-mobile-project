import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import '../src/features/platform/notifications/notificationHandler';
import { NotificationRouter } from '../src/features/platform/notifications/NotificationRouter';
import { store } from '../src/store/store';
import { colors } from '../src/theme';

export default function RootLayout() {
  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <NotificationRouter />
        <Stack
          screenOptions={{
            contentStyle: { backgroundColor: colors.bg },
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.accent,
            headerTitleStyle: { color: colors.text },
          }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="topic/[id]" options={{ title: 'Карточка страны' }} />
          <Stack.Screen name="+not-found" options={{ title: 'Страница не найдена' }} />
        </Stack>
      </SafeAreaProvider>
    </Provider>
  );
}
