import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  cardPlatformKey,
  createEmptyCardPlatform,
  parseCardPlatform,
  withoutLocation,
  withoutPhoto,
  withoutReminder,
  type CardPlatformData,
} from './cardPlatform';

const photo = {
  path: 'card-photos/JPN-1.jpg',
  width: 1200,
  height: 800,
  savedAt: 1000,
  mimeType: 'image/jpeg',
};

const location = {
  latitude: 0,
  longitude: 0,
  accuracy: null,
  timestamp: 2000,
};

const reminder = {
  notificationId: 'notification-1',
  triggerAt: 3000,
};

describe('cardPlatform', () => {
  it('строит ключ по стабильному id', () => {
    assert.equal(cardPlatformKey('JPN'), 'card-platform:v1:JPN');
  });

  it('отсутствующая запись — это пустое состояние', () => {
    const result = parseCardPlatform(null, 'JPN');
    assert.equal(result.status, 'empty');
    assert.equal(result.data, null);
  });

  it('читает полную запись и сохраняет нулевые координаты', () => {
    const data: CardPlatformData = {
      version: 1,
      cardId: 'JPN',
      photo,
      location,
      reminder,
    };

    const result = parseCardPlatform(JSON.stringify(data), 'JPN');
    assert.equal(result.status, 'ok');
    assert.deepEqual(result.data, data);
  });

  it('повреждённый JSON даёт состояние ошибки', () => {
    const result = parseCardPlatform('{oops', 'JPN');
    assert.equal(result.status, 'corrupted');
    assert.match(result.message ?? '', /JSON/);
  });

  it('чужая версия или карточка считаются повреждением', () => {
    assert.equal(
      parseCardPlatform(JSON.stringify({ version: 2, cardId: 'JPN' }), 'JPN').status,
      'corrupted',
    );
    assert.equal(
      parseCardPlatform(JSON.stringify({ version: 1, cardId: 'RUS' }), 'JPN').status,
      'corrupted',
    );
  });

  it('некорректные части записи не проходят проверку', () => {
    const brokenPhoto = parseCardPlatform(
      JSON.stringify({ version: 1, cardId: 'JPN', photo: { ...photo, width: -1 } }),
      'JPN',
    );
    const brokenLocation = parseCardPlatform(
      JSON.stringify({ version: 1, cardId: 'JPN', location: { ...location, latitude: 100 } }),
      'JPN',
    );
    const brokenReminder = parseCardPlatform(
      JSON.stringify({ version: 1, cardId: 'JPN', reminder: { notificationId: '' } }),
      'JPN',
    );

    assert.equal(brokenPhoto.status, 'corrupted');
    assert.equal(brokenLocation.status, 'corrupted');
    assert.equal(brokenReminder.status, 'corrupted');
  });

  it('неизвестные поля не попадают в модель', () => {
    const result = parseCardPlatform(
      JSON.stringify({ version: 1, cardId: 'JPN', extra: 'x', photo: { ...photo, extra: 'y' } }),
      'JPN',
    );

    assert.equal(result.status, 'ok');
    assert.equal('extra' in (result.data ?? {}), false);
    assert.equal('extra' in (result.data?.photo ?? {}), false);
  });

  it('удаление одной части сохраняет остальные', () => {
    const data: CardPlatformData = {
      version: 1,
      cardId: 'JPN',
      photo,
      location,
      reminder,
    };

    assert.deepEqual(withoutPhoto(data), { version: 1, cardId: 'JPN', location, reminder });
    assert.deepEqual(withoutLocation(data), { version: 1, cardId: 'JPN', photo, reminder });
    assert.deepEqual(withoutReminder(data), { version: 1, cardId: 'JPN', photo, location });
  });

  it('пустая запись создаётся с версией и id', () => {
    assert.deepEqual(createEmptyCardPlatform('JPN'), { version: 1, cardId: 'JPN' });
  });
});
