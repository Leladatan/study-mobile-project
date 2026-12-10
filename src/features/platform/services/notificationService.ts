import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';
import type { CardReminderMeta } from '../model/cardPlatform';
import {
  findCardReminderRequest,
  readReminderMeta,
} from '../model/cardPlatformLogic';
import { PlatformError } from '../model/platformError';
import { ensurePermission } from './platformPermissions';

export const REMINDERS_CHANNEL_ID = 'reminders';
export const REMINDER_SECONDS = 30;

async function ensureRemindersChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;

  const existing = await Notifications.getNotificationChannelAsync(REMINDERS_CHANNEL_ID);
  if (existing !== null) {
    if (existing.importance === AndroidImportance.NONE) {
      throw new PlatformError(
        'blocked',
        'Канал напоминаний отключён в настройках Android.',
        true,
      );
    }
    return;
  }

  await Notifications.setNotificationChannelAsync(REMINDERS_CHANNEL_ID, {
    name: 'Напоминания',
    importance: AndroidImportance.HIGH,
    sound: 'default',
    vibrationPattern: [0, 250, 250, 250],
    enableVibrate: true,
  });
}

export async function getScheduledReminder(cardId: string): Promise<CardReminderMeta | null> {
  const requests = await Notifications.getAllScheduledNotificationsAsync();
  const request = findCardReminderRequest(requests, cardId);
  return request === null ? null : readReminderMeta(request);
}

export async function scheduleCardReminder(params: {
  cardId: string;
  title: string;
  seconds?: number;
}): Promise<CardReminderMeta> {
  const { cardId, title, seconds = REMINDER_SECONDS } = params;

  await ensureRemindersChannel();
  await ensurePermission('notifications');

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const existing = findCardReminderRequest(scheduled, cardId);

  if (existing !== null) {
    const meta = readReminderMeta(existing);
    if (meta !== null) {
      await cancelDuplicateReminders(cardId, existing.identifier);
      return meta;
    }
    await Notifications.cancelScheduledNotificationAsync(existing.identifier);
  }

  const triggerAt = Date.now() + seconds * 1000;
  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Напоминание о карточке',
      body: title,
      data: {
        kind: 'card-reminder',
        cardId,
        triggerAt,
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
      channelId: Platform.OS === 'android' ? REMINDERS_CHANNEL_ID : undefined,
    },
  });

  return { notificationId, triggerAt };
}

export async function cancelCardReminder(
  cardId: string,
  notificationId: string,
): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const ids = new Set<string>([notificationId]);

  for (const request of scheduled) {
    if (findCardReminderRequest([request], cardId) !== null) {
      ids.add(request.identifier);
    }
  }

  await Promise.all(
    Array.from(ids).map((id) =>
      Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined),
    ),
  );
}

async function cancelDuplicateReminders(
  cardId: string,
  keepIdentifier: string,
): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();

  await Promise.all(
    scheduled
      .filter(
        (request) =>
          request.identifier !== keepIdentifier &&
          findCardReminderRequest([request], cardId) !== null,
      )
      .map((request) =>
        Notifications.cancelScheduledNotificationAsync(request.identifier).catch(
          () => undefined,
        ),
      ),
  );
}
