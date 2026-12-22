import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createDefaultSettings,
  parseSettings,
  serializeSettings,
  SETTINGS_KEY,
  type AppSettings,
  type SettingsRead,
} from '../model/soundSettings';

export async function loadSettings(): Promise<SettingsRead> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    return parseSettings(raw);
  } catch {
    return {
      status: 'corrupted',
      settings: createDefaultSettings(),
      message: 'Не удалось прочитать настройки с устройства. Звук выключен.',
    };
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await AsyncStorage.setItem(SETTINGS_KEY, serializeSettings(settings));
}
