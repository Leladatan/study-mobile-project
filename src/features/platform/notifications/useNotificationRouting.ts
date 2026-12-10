import * as Notifications from 'expo-notifications';
import { useRootNavigationState, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import {
  getCardIdFromNotificationData,
  notificationResponseKey,
} from '../model/cardPlatformLogic';

const DEDUPE_WINDOW_MS = 2000;

export function useNotificationRouting(): void {
  const router = useRouter();
  const navigationKey = useRootNavigationState()?.key;
  const handled = useRef(new Map<string, number>());

  useEffect(() => {
    if (navigationKey === undefined) return;

    const handle = (response: Notifications.NotificationResponse) => {
      const key = notificationResponseKey(response);
      const now = Date.now();
      const previous = handled.current.get(key);

      if (previous !== undefined && now - previous < DEDUPE_WINDOW_MS) return;

      handled.current.set(key, now);

      const cardId = getCardIdFromNotificationData(
        response.notification.request.content.data,
      );

      if (cardId !== null) {
        router.push({ pathname: '/topic/[id]', params: { id: cardId } });
      }

      try {
        Notifications.clearLastNotificationResponse();
      } catch {
        // Очистка не критична: повторный вход отсекает ключ ответа.
      }
    };

    let subscription: Notifications.Subscription | null = null;

    try {
      subscription = Notifications.addNotificationResponseReceivedListener(handle);

      const last = Notifications.getLastNotificationResponse();
      if (last !== null) handle(last);
    } catch {
      // На web модуль уведомлений может быть недоступен.
    }

    return () => {
      subscription?.remove();
    };
  }, [navigationKey, router]);
}
