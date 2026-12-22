import type { AppDispatch, RootState } from '../../../store/store';
import { loadSettings, saveSettings } from '../storage/settingsRepository';
import {
  saveFailed,
  settingsLoaded,
  settingsSaved,
  soundEnabledSet,
} from './settingsSlice';

export const loadSettingsCommand = () => {
  return async (dispatch: AppDispatch) => {
    const result = await loadSettings();
    dispatch(
      settingsLoaded({
        soundEnabled: result.settings.soundEnabled,
        error: result.status === 'corrupted' ? result.message : null,
      }),
    );
  };
};

export const setSoundEnabledCommand = (enabled: boolean) => {
  return async (dispatch: AppDispatch, getState: () => RootState) => {
    const previous = getState().settings.soundEnabled;
    dispatch(soundEnabledSet(enabled));

    try {
      await saveSettings({ version: 1, soundEnabled: enabled });
      dispatch(settingsSaved());
    } catch {
      dispatch(soundEnabledSet(previous));
      dispatch(saveFailed('Не удалось сохранить настройку. Значение возвращено.'));
    }
  };
};
