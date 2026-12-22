import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { configureStore } from '@reduxjs/toolkit';
import { catalogApi } from '../../catalog/api/catalogApi';
import catalogUiReducer from '../../catalog/model/catalogUiSlice';
import { favoriteDemoService } from '../api/favoriteDemoService';
import { subscribeFavoriteConfirmed } from './favoriteFeedback';
import { toggleFavorite } from './favoriteCommand';
import favoritesReducer from './favoritesSlice';
import settingsReducer from '../../settings/model/settingsSlice';

function createTestStore() {
  return configureStore({
    reducer: {
      favorites: favoritesReducer,
      settings: settingsReducer,
      catalogUi: catalogUiReducer,
      [catalogApi.reducerPath]: catalogApi.reducer,
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(catalogApi.middleware),
  });
}

describe('favoriteFeedback', () => {
  it('успешное добавление отправляет одно событие', async () => {
    const store = createTestStore();
    const original = favoriteDemoService.set;
    const events: { id: string; added: boolean; requestId: string }[] = [];
    const unsubscribe = subscribeFavoriteConfirmed((event) => events.push(event));
    favoriteDemoService.set = async () => undefined;

    try {
      await store.dispatch(toggleFavorite('JPN'));
      assert.equal(events.length, 1);
      assert.equal(events[0].id, 'JPN');
      assert.equal(events[0].added, true);
      assert.ok(events[0].requestId.length > 0);
    } finally {
      unsubscribe();
      favoriteDemoService.set = original;
    }
  });

  it('отказ не отправляет сигнал успеха', async () => {
    const store = createTestStore();
    const original = favoriteDemoService.set;
    let calls = 0;
    const unsubscribe = subscribeFavoriteConfirmed(() => {
      calls += 1;
    });
    favoriteDemoService.set = async () => {
      throw new Error('boom');
    };

    try {
      await store.dispatch(toggleFavorite('JPN'));
      assert.equal(calls, 0);
      assert.equal(store.getState().favorites.selected.JPN, undefined);
    } finally {
      unsubscribe();
      favoriteDemoService.set = original;
    }
  });

  it('удаление сообщает added=false и не считается добавлением', async () => {
    const store = createTestStore();
    const original = favoriteDemoService.set;
    const events: { added: boolean }[] = [];
    const unsubscribe = subscribeFavoriteConfirmed((event) => events.push(event));
    favoriteDemoService.set = async () => undefined;

    try {
      await store.dispatch(toggleFavorite('JPN'));
      await store.dispatch(toggleFavorite('JPN'));
      assert.equal(events.length, 2);
      assert.equal(events[0].added, true);
      assert.equal(events[1].added, false);
    } finally {
      unsubscribe();
      favoriteDemoService.set = original;
    }
  });
});
