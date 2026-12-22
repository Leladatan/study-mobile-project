import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createDefaultSettings,
  parseSettings,
  serializeSettings,
  SETTINGS_KEY,
} from './soundSettings';

describe('soundSettings', () => {
  it('использует отдельный ключ настроек', () => {
    assert.equal(SETTINGS_KEY, 'rmp-settings:v1');
  });

  it('без записи возвращает безопасное выключенное состояние', () => {
    const result = parseSettings(null);

    assert.equal(result.status, 'empty');
    assert.equal(result.settings.soundEnabled, false);
  });

  it('читает валидную настройку', () => {
    const result = parseSettings(serializeSettings({ version: 1, soundEnabled: true }));

    assert.equal(result.status, 'ok');
    assert.equal(result.settings.soundEnabled, true);
    assert.equal(result.message, null);
  });

  it('повреждённый JSON и неверные поля дают выключенный звук', () => {
    const broken = parseSettings('{oops');
    const wrongVersion = parseSettings(JSON.stringify({ version: 2, soundEnabled: true }));
    const wrongType = parseSettings(JSON.stringify({ version: 1, soundEnabled: 'yes' }));

    for (const result of [broken, wrongVersion, wrongType]) {
      assert.equal(result.status, 'corrupted');
      assert.equal(result.settings.soundEnabled, false);
      assert.ok(result.message !== null);
    }
  });

  it('сериализация сохраняет версию и флаг', () => {
    const settings = createDefaultSettings();
    assert.equal(serializeSettings(settings), '{"version":1,"soundEnabled":false}');
  });
});
