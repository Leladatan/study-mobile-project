import { configureStore } from '@reduxjs/toolkit';
import { catalogApi } from '../features/catalog/api/catalogApi';
import catalogUiReducer from '../features/catalog/model/catalogUiSlice';
import favoritesReducer from '../features/favorites/model/favoritesSlice';
import settingsReducer from '../features/settings/model/settingsSlice';

export const store = configureStore({
  reducer: {
    favorites: favoritesReducer,
    settings: settingsReducer,
    catalogUi: catalogUiReducer,
    [catalogApi.reducerPath]: catalogApi.reducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(catalogApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
