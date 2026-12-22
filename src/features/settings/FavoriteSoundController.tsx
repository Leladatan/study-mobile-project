import { useAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useCallback, useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { useStore } from 'react-redux';
import { subscribeFavoriteConfirmed } from '../favorites/model/favoriteFeedback';
import type { RootState } from '../../store/store';
import { useAppSelector } from '../../store/hooks';
import { shouldPlayFavoriteSound } from './model/soundFeedback';

export function FavoriteSoundController() {
  if (Platform.OS === 'web') return null;
  return <NativeFavoriteSoundController />;
}

function NativeFavoriteSoundController() {
  const player = useAudioPlayer(require('../../../assets/audio/favorite-added.wav'));
  const store = useStore<RootState>();
  const testSoundToken = useAppSelector((state) => state.settings.testSoundToken);
  const appActiveRef = useRef(AppState.currentState === 'active');
  const lastRequestIdRef = useRef<string | null>(null);
  const lastPlayedAtRef = useRef<number | null>(null);
  const lastTestTokenRef = useRef(testSoundToken);

  const play = useCallback(async () => {
    try {
      player.pause();
      await player.seekTo(0);
      player.play();
    } catch {
      // Ошибка звука не отменяет действие избранного.
    }
  }, [player]);

  useEffect(() => {
    void setAudioModeAsync({
      playsInSilentMode: false,
      allowsRecording: false,
      shouldPlayInBackground: false,
      shouldRouteThroughEarpiece: false,
      interruptionMode: 'mixWithOthers',
      allowsBackgroundRecording: false,
    }).catch(() => undefined);
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      appActiveRef.current = state === 'active';
      if (state !== 'active') {
        try {
          player.pause();
        } catch {
          // Плеер ещё не готов или уже освобождён.
        }
      }
    });

    return () => subscription.remove();
  }, [player]);

  useEffect(() => {
    return subscribeFavoriteConfirmed((event) => {
      const now = Date.now();
      const settings = store.getState().settings;

      const allowed = shouldPlayFavoriteSound({
        added: event.added,
        requestId: event.requestId,
        soundEnabled: settings.soundEnabled,
        appActive: appActiveRef.current,
        lastRequestId: lastRequestIdRef.current,
        lastPlayedAt: lastPlayedAtRef.current,
        now,
      });

      if (!allowed) return;

      lastRequestIdRef.current = event.requestId;
      lastPlayedAtRef.current = now;
      void play();
    });
  }, [play, store]);

  useEffect(() => {
    if (testSoundToken === lastTestTokenRef.current) return;
    lastTestTokenRef.current = testSoundToken;
    if (!appActiveRef.current) return;
    void play();
  }, [play, testSoundToken]);

  return null;
}
