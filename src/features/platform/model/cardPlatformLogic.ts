import type { CardReminderMeta } from './cardPlatform';

export type ReminderRequestLike = {
  identifier: string;
  content: {
    data?: Record<string, unknown>;
  };
};

export type NotificationResponseLike = {
  actionIdentifier: string;
  notification: {
    request: {
      identifier: string;
    };
  };
};

export const REMINDER_KIND = 'card-reminder';

const CARD_ID = /^[A-Za-z]{3}$/;

export function getCardIdFromNotificationData(
  data: Record<string, unknown> | undefined,
): string | null {
  if (data === undefined) return null;
  if (data.kind !== REMINDER_KIND) return null;

  const raw = data.cardId;
  if (typeof raw !== 'string') return null;

  const normalized = raw.trim().toUpperCase();
  return CARD_ID.test(normalized) ? normalized : null;
}

export function findCardReminderRequest<T extends ReminderRequestLike>(
  requests: readonly T[],
  cardId: string,
): T | null {
  const normalized = cardId.trim().toUpperCase();

  for (const request of requests) {
    if (getCardIdFromNotificationData(request.content.data) === normalized) {
      return request;
    }
  }

  return null;
}

export function readReminderMeta(request: ReminderRequestLike): CardReminderMeta | null {
  const triggerAt = request.content.data?.triggerAt;

  if (request.identifier.length === 0) return null;
  if (typeof triggerAt !== 'number' || !Number.isFinite(triggerAt) || triggerAt <= 0) {
    return null;
  }

  return { notificationId: request.identifier, triggerAt };
}

export function notificationResponseKey(response: NotificationResponseLike): string {
  return `${response.notification.request.identifier}:${response.actionIdentifier}`;
}
