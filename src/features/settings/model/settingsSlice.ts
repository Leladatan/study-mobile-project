import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type SettingsState = {
  soundEnabled: boolean;
  hydrated: boolean;
  loadError: string | null;
  saveError: string | null;
  testSoundToken: number;
};

const initialState: SettingsState = {
  soundEnabled: false,
  hydrated: false,
  loadError: null,
  saveError: null,
  testSoundToken: 0,
};

const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    settingsLoaded(
      state,
      action: PayloadAction<{ soundEnabled: boolean; error: string | null }>,
    ) {
      state.soundEnabled = action.payload.soundEnabled;
      state.hydrated = true;
      state.loadError = action.payload.error;
    },

    soundEnabledSet(state, action: PayloadAction<boolean>) {
      state.soundEnabled = action.payload;
    },

    settingsSaved(state) {
      state.loadError = null;
      state.saveError = null;
    },

    saveFailed(state, action: PayloadAction<string>) {
      state.saveError = action.payload;
    },

    testSoundRequested(state) {
      state.testSoundToken += 1;
    },
  },
});

export const {
  settingsLoaded,
  soundEnabledSet,
  settingsSaved,
  saveFailed,
  testSoundRequested,
} = settingsSlice.actions;

export default settingsSlice.reducer;
