import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  findCardReminderRequest,
  getCardIdFromNotificationData,
  notificationResponseKey,
  readReminderMeta,
  type ReminderRequestLike,
} from './cardPlatformLogic';

function request(
  identifier: string,
  data: Record<string, unknown> | undefined,
): ReminderRequestLike {
  return { identifier, content: { data } };
}

describe('cardPlatformLogic', () => {
  it('читает id карточки только из напоминания', () => {
    assert.equal(getCardIdFromNotificationData({ kind: 'card-reminder', cardId: 'jpn' }), 'JPN');
    assert.equal(getCardIdFromNotificationData({ kind: 'other', cardId: 'JPN' }), null);
    assert.equal(getCardIdFromNotificationData({ kind: 'card-reminder', cardId: '12' }), null);
    assert.equal(getCardIdFromNotificationData(undefined), null);
  });

  it('находит напоминание нужной карточки', () => {
    const requests = [
      request('a', { kind: 'card-reminder', cardId: 'RUS' }),
      request('b', { kind: 'card-reminder', cardId: 'JPN' }),
      request('c', { kind: 'other', cardId: 'JPN' }),
    ];

    assert.equal(findCardReminderRequest(requests, 'JPN')?.identifier, 'b');
    assert.equal(findCardReminderRequest(requests, 'USA'), null);
  });

  it('при дубликатах берёт первую запись очереди', () => {
    const requests = [
      request('first', { kind: 'card-reminder', cardId: 'JPN' }),
      request('second', { kind: 'card-reminder', cardId: 'JPN' }),
    ];

    assert.equal(findCardReminderRequest(requests, 'JPN')?.identifier, 'first');
  });

  it('восстанавливает метаданные только при наличии времени запуска', () => {
    assert.deepEqual(
      readReminderMeta(request('id', { kind: 'card-reminder', cardId: 'JPN', triggerAt: 5000 })),
      { notificationId: 'id', triggerAt: 5000 },
    );
    assert.equal(readReminderMeta(request('id', { kind: 'card-reminder', cardId: 'JPN' })), null);
    assert.equal(readReminderMeta(request('', { triggerAt: 5000 })), null);
  });

  it('ключ ответа различает уведомление и действие', () => {
    const response = {
      actionIdentifier: 'default',
      notification: { request: { identifier: 'notification-1' } },
    };

    assert.equal(notificationResponseKey(response), 'notification-1:default');
  });
});
