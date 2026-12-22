import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { shouldPlayFavoriteSound, type SoundFeedbackInput } from './soundFeedback';

function input(overrides: Partial<SoundFeedbackInput> = {}): SoundFeedbackInput {
  return {
    added: true,
    requestId: 'request-1',
    soundEnabled: true,
    appActive: true,
    lastRequestId: null,
    lastPlayedAt: null,
    now: 5000,
    ...overrides,
  };
}

describe('shouldPlayFavoriteSound', () => {
  it('играет только после подтверждённого добавления', () => {
    assert.equal(shouldPlayFavoriteSound(input()), true);
    assert.equal(shouldPlayFavoriteSound(input({ added: false })), false);
  });

  it('не играет при выключенном звуке и в фоне', () => {
    assert.equal(shouldPlayFavoriteSound(input({ soundEnabled: false })), false);
    assert.equal(shouldPlayFavoriteSound(input({ appActive: false })), false);
  });

  it('одно подтверждение не озвучивается повторно', () => {
    assert.equal(shouldPlayFavoriteSound(input({ lastRequestId: 'request-1' })), false);
  });

  it('быстрые подтверждения ограничиваются по частоте', () => {
    assert.equal(shouldPlayFavoriteSound(input({ lastPlayedAt: 4800, now: 5000 })), false);
    assert.equal(shouldPlayFavoriteSound(input({ lastPlayedAt: 4500, now: 5000 })), true);
  });
});
