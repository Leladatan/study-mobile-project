export const SOUND_MIN_INTERVAL_MS = 300;

export type SoundFeedbackInput = {
  added: boolean;
  requestId: string;
  soundEnabled: boolean;
  appActive: boolean;
  lastRequestId: string | null;
  lastPlayedAt: number | null;
  now: number;
};

export function shouldPlayFavoriteSound(input: SoundFeedbackInput): boolean {
  if (!input.added) return false;
  if (!input.soundEnabled) return false;
  if (!input.appActive) return false;
  if (input.lastRequestId === input.requestId) return false;
  if (
    input.lastPlayedAt !== null &&
    input.now - input.lastPlayedAt < SOUND_MIN_INTERVAL_MS
  ) {
    return false;
  }
  return true;
}
