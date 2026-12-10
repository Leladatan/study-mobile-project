import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createCardPlatformStore,
  type KeyValueStorage,
} from './cardPlatformStore';

function memoryStorage(): KeyValueStorage & { dump(): Map<string, string> } {
  const values = new Map<string, string>();

  return {
    getItem: async (key) => values.get(key) ?? null,
    setItem: async (key, value) => {
      values.set(key, value);
    },
    removeItem: async (key) => {
      values.delete(key);
    },
    dump: () => values,
  };
}

const photo = {
  path: 'card-photos/JPN-1.jpg',
  width: 100,
  height: 100,
  savedAt: 1000,
};

const location = {
  latitude: 0,
  longitude: 0,
  accuracy: null,
  timestamp: 2000,
};

describe('cardPlatformStore', () => {
  it('пустое хранилище читается как empty', async () => {
    const store = createCardPlatformStore(memoryStorage());
    const result = await store.read('JPN');

    assert.equal(result.status, 'empty');
  });

  it('параллельные обновления не затирают друг друга', async () => {
    const store = createCardPlatformStore(memoryStorage());

    await Promise.all([
      store.update('JPN', (current) => ({ ...current, photo })),
      store.update('JPN', (current) => ({ ...current, location })),
    ]);

    const result = await store.read('JPN');
    assert.equal(result.status, 'ok');
    assert.deepEqual(result.data?.photo, photo);
    assert.deepEqual(result.data?.location, location);
  });

  it('разные карточки обновляются независимо', async () => {
    const store = createCardPlatformStore(memoryStorage());

    await store.update('JPN', (current) => ({ ...current, photo }));
    await store.update('RUS', (current) => ({ ...current, location }));

    const japan = await store.read('JPN');
    const russia = await store.read('RUS');

    assert.deepEqual(japan.data?.photo, photo);
    assert.equal(japan.data?.location, undefined);
    assert.deepEqual(russia.data?.location, location);
    assert.equal(russia.data?.photo, undefined);
  });

  it('повреждённая запись читается как corrupted', async () => {
    const storage = memoryStorage();
    await storage.setItem('card-platform:v1:JPN', '{broken');
    const store = createCardPlatformStore(storage);

    const result = await store.read('JPN');
    assert.equal(result.status, 'corrupted');
  });

  it('обновление восстанавливает повреждённую запись', async () => {
    const storage = memoryStorage();
    await storage.setItem('card-platform:v1:JPN', '{broken');
    const store = createCardPlatformStore(storage);

    const next = await store.update('JPN', (current) => ({ ...current, photo }));
    const result = await store.read('JPN');

    assert.equal(next.cardId, 'JPN');
    assert.equal(result.status, 'ok');
    assert.deepEqual(result.data?.photo, photo);
  });

  it('remove очищает запись', async () => {
    const storage = memoryStorage();
    const store = createCardPlatformStore(storage);

    await store.update('JPN', (current) => ({ ...current, photo }));
    await store.remove('JPN');

    assert.equal((await store.read('JPN')).status, 'empty');
    assert.equal(storage.dump().has('card-platform:v1:JPN'), false);
  });
});
