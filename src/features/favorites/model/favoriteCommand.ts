import { nanoid } from '@reduxjs/toolkit';
import type { AppDispatch, RootState } from '../../../store/store';
import { favoriteDemoService } from '../api/favoriteDemoService';
import { emitFavoriteConfirmed } from './favoriteFeedback';
import { failed, started, succeeded } from './favoritesSlice';

export const toggleFavorite = (id: string) => {
  return async (dispatch: AppDispatch, getState: () => RootState) => {
    const state = getState().favorites;
    if (state.pending[id]) return;

    const next = state.selected[id] !== true;
    const requestId = nanoid();

    dispatch(started({ id, next, requestId }));

    try {
      await favoriteDemoService.set(id, next);
      dispatch(succeeded({ id, requestId }));
      emitFavoriteConfirmed({ id, requestId, added: next });
    } catch {
      dispatch(
        failed({
          id,
          requestId,
          message: 'Изменение не подтверждено. Повторите попытку.',
        }),
      );
    }
  };
};
