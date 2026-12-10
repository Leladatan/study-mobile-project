import {
  cardPlatformKey,
  createEmptyCardPlatform,
  parseCardPlatform,
  type CardPlatformData,
  type CardPlatformRead,
} from '../model/cardPlatform';

export type KeyValueStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
};

export type CardPlatformUpdater = (current: CardPlatformData) => CardPlatformData;

export type CardPlatformStore = {
  read(cardId: string): Promise<CardPlatformRead>;
  update(cardId: string, update: CardPlatformUpdater): Promise<CardPlatformData>;
  remove(cardId: string): Promise<void>;
};

export function createCardPlatformStore(storage: KeyValueStorage): CardPlatformStore {
  const queues = new Map<string, Promise<unknown>>();

  function enqueue<T>(cardId: string, task: () => Promise<T>): Promise<T> {
    const previous = queues.get(cardId) ?? Promise.resolve();
    const run = previous.then(task, task);
    const tracked = run
      .then(
        () => undefined,
        () => undefined,
      )
      .finally(() => {
        if (queues.get(cardId) === tracked) queues.delete(cardId);
      });

    queues.set(cardId, tracked);
    return run;
  }

  return {
    read(cardId) {
      return enqueue(cardId, async () => {
        const raw = await storage.getItem(cardPlatformKey(cardId));
        return parseCardPlatform(raw, cardId);
      });
    },

    update(cardId, update) {
      return enqueue(cardId, async () => {
        const key = cardPlatformKey(cardId);
        const raw = await storage.getItem(key);
        const parsed = parseCardPlatform(raw, cardId);
        const current =
          parsed.status === 'ok' ? parsed.data : createEmptyCardPlatform(cardId);
        const next = update(current);

        await storage.setItem(key, JSON.stringify(next));
        return next;
      });
    },

    remove(cardId) {
      return enqueue(cardId, () => storage.removeItem(cardPlatformKey(cardId)));
    },
  };
}
