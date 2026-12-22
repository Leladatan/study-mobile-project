export type AppSettings = {
  version: 1;
  soundEnabled: boolean;
};

export const SETTINGS_KEY = 'rmp-settings:v1';

export function createDefaultSettings(): AppSettings {
  return { version: 1, soundEnabled: false };
}

export type SettingsRead = {
  status: 'empty' | 'ok' | 'corrupted';
  settings: AppSettings;
  message: string | null;
};

export function parseSettings(raw: string | null): SettingsRead {
  if (raw === null) {
    return { status: 'empty', settings: createDefaultSettings(), message: null };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      status: 'corrupted',
      settings: createDefaultSettings(),
      message: 'Не удалось разобрать настройки. Звук выключен.',
    };
  }

  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    Array.isArray(parsed) ||
    (parsed as { version?: unknown }).version !== 1 ||
    typeof (parsed as { soundEnabled?: unknown }).soundEnabled !== 'boolean'
  ) {
    return {
      status: 'corrupted',
      settings: createDefaultSettings(),
      message: 'Настройки повреждены. Звук выключен.',
    };
  }

  return {
    status: 'ok',
    settings: {
      version: 1,
      soundEnabled: (parsed as { soundEnabled: boolean }).soundEnabled,
    },
    message: null,
  };
}

export function serializeSettings(settings: AppSettings): string {
  return JSON.stringify(settings);
}
