import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { ImagePickerAsset } from 'expo-image-picker';
import {
  createEmptyCardPlatform,
  withoutLocation,
  withoutPhoto,
  withoutReminder,
  type CardPlatformData,
} from '../features/platform/model/cardPlatform';
import { isPlatformError } from '../features/platform/model/platformError';
import { readCurrentLocation } from '../features/platform/services/locationService';
import {
  cancelCardReminder,
  getScheduledReminder,
  scheduleCardReminder,
} from '../features/platform/services/notificationService';
import {
  deletePhoto,
  pickPhoto,
  savePhoto,
  takePhoto,
} from '../features/platform/services/photoService';
import {
  openAppSettings,
  readPermission,
  type PermissionKind,
  type PermissionSnapshot,
} from '../features/platform/services/platformPermissions';
import { shareCard } from '../features/platform/services/shareService';
import { cardPlatformStore } from '../features/platform/storage/cardPlatformRepository';

export type PlatformAction = 'photo' | 'location' | 'reminder' | 'share' | 'reset';

export type PlatformFailure = {
  message: string;
  settings: boolean;
};

export type CardPlatformStatus = 'loading' | 'ready' | 'corrupted' | 'error';

type Permissions = Record<PermissionKind, PermissionSnapshot | null>;

const EMPTY_PERMISSIONS: Permissions = {
  camera: null,
  location: null,
  notifications: null,
};

function toFailure(error: unknown): PlatformFailure {
  if (isPlatformError(error)) {
    return { message: error.message, settings: error.openSettings };
  }
  return {
    message: 'Не удалось выполнить действие. Попробуйте ещё раз.',
    settings: false,
  };
}

export function useCardPlatform(cardId: string, cardTitle: string) {
  const [data, setData] = useState<CardPlatformData | null>(null);
  const [status, setStatus] = useState<CardPlatformStatus>('loading');
  const [busy, setBusy] = useState<PlatformAction | null>(null);
  const [failure, setFailure] = useState<PlatformFailure | null>(null);
  const [permissions, setPermissions] = useState<Permissions>(EMPTY_PERMISSIONS);
  const [reloadKey, setReloadKey] = useState(0);

  const busyRef = useRef(false);
  const mountedRef = useRef(false);
  const attemptRef = useRef(0);

  const refreshPermissions = useCallback(async () => {
    try {
      const [camera, location, notifications] = await Promise.all([
        readPermission('camera'),
        readPermission('location'),
        readPermission('notifications'),
      ]);

      if (!mountedRef.current) return;
      setPermissions({ camera, location, notifications });
    } catch {
      // Статусы разрешений нужны только для подсказок, действие всё равно покажет ошибку.
    }
  }, []);

  const reconcileReminder = useCallback(
    async (current: CardPlatformData, isCancelled: () => boolean) => {
      try {
        const active = await getScheduledReminder(cardId);
        if (isCancelled()) return;

        if (active === null && current.reminder !== undefined) {
          const next = await cardPlatformStore.update(cardId, withoutReminder);
          if (!isCancelled() && mountedRef.current) setData(next);
          return;
        }

        if (
          active !== null &&
          (current.reminder === undefined ||
            current.reminder.notificationId !== active.notificationId ||
            current.reminder.triggerAt !== active.triggerAt)
        ) {
          const next = await cardPlatformStore.update(cardId, (previous) => ({
            ...previous,
            reminder: active,
          }));
          if (!isCancelled() && mountedRef.current) setData(next);
        }
      } catch {
        // Очередь уведомлений может быть недоступна на web; метаданные не трогаем.
      }
    },
    [cardId],
  );

  useEffect(() => {
    mountedRef.current = true;
    attemptRef.current += 1;
    let cancelled = false;

    cardPlatformStore
      .read(cardId)
      .then((result) => {
        if (cancelled) return;

        if (result.status === 'corrupted') {
          setStatus('corrupted');
          setFailure({ message: result.message, settings: false });
          return;
        }

        const next =
          result.status === 'ok' ? result.data : createEmptyCardPlatform(cardId);

        setData(next);
        setStatus('ready');
        void reconcileReminder(next, () => cancelled);
      })
      .catch(() => {
        if (cancelled) return;
        setStatus('error');
        setFailure({
          message: 'Не удалось прочитать данные карточки с устройства.',
          settings: false,
        });
      });

    const permissionsTimer = setTimeout(() => {
      void refreshPermissions();
    }, 0);

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refreshPermissions();
    });

    return () => {
      cancelled = true;
      mountedRef.current = false;
      attemptRef.current += 1;
      clearTimeout(permissionsTimer);
      subscription.remove();
    };
  }, [cardId, reloadKey, reconcileReminder, refreshPermissions]);

  const run = useCallback(
    async (action: PlatformAction, task: () => Promise<void>) => {
      if (busyRef.current) return;

      busyRef.current = true;
      setBusy(action);
      setFailure(null);

      try {
        await task();
      } catch (error) {
        if (mountedRef.current) {
          const nextFailure = toFailure(error);
          setFailure(nextFailure);
          if (nextFailure.settings) void refreshPermissions();
        }
      } finally {
        busyRef.current = false;
        if (mountedRef.current) setBusy(null);
      }
    },
    [refreshPermissions],
  );

  const applyPhoto = useCallback(
    async (asset: ImagePickerAsset) => {
      const photo = await savePhoto(cardId, asset);
      const previousPath = data?.photo?.path;

      try {
        const next = await cardPlatformStore.update(cardId, (current) => ({
          ...current,
          photo,
        }));
        if (mountedRef.current) setData(next);
      } catch (error) {
        await deletePhoto(photo.path);
        throw error;
      }

      if (previousPath !== undefined && previousPath !== photo.path) {
        await deletePhoto(previousPath);
      }
    },
    [cardId, data?.photo?.path],
  );

  const takeCardPhoto = useCallback(() => {
    return run('photo', async () => {
      const asset = await takePhoto();
      if (asset !== null) await applyPhoto(asset);
    });
  }, [applyPhoto, run]);

  const pickCardPhoto = useCallback(() => {
    return run('photo', async () => {
      const asset = await pickPhoto();
      if (asset !== null) await applyPhoto(asset);
    });
  }, [applyPhoto, run]);

  const removeCardPhoto = useCallback(() => {
    return run('photo', async () => {
      let removedPath: string | undefined;
      const next = await cardPlatformStore.update(cardId, (current) => {
        removedPath = current.photo?.path;
        return withoutPhoto(current);
      });

      if (mountedRef.current) setData(next);
      if (removedPath !== undefined) await deletePhoto(removedPath);
    });
  }, [cardId, run]);

  const addLocation = useCallback(() => {
    return run('location', async () => {
      const attempt = attemptRef.current + 1;
      attemptRef.current = attempt;

      const location = await readCurrentLocation();
      if (attempt !== attemptRef.current) return;

      const next = await cardPlatformStore.update(cardId, (current) => ({
        ...current,
        location,
      }));

      if (attempt !== attemptRef.current) return;
      if (mountedRef.current) setData(next);
    });
  }, [cardId, run]);

  const removeLocation = useCallback(() => {
    return run('location', async () => {
      const next = await cardPlatformStore.update(cardId, withoutLocation);
      if (mountedRef.current) setData(next);
    });
  }, [cardId, run]);

  const toggleReminder = useCallback(() => {
    return run('reminder', async () => {
      if (data?.reminder !== undefined) {
        await cancelCardReminder(cardId, data.reminder.notificationId);
        const next = await cardPlatformStore.update(cardId, withoutReminder);
        if (mountedRef.current) setData(next);
        return;
      }

      const reminder = await scheduleCardReminder({ cardId, title: cardTitle });

      try {
        const next = await cardPlatformStore.update(cardId, (current) => ({
          ...current,
          reminder,
        }));
        if (mountedRef.current) setData(next);
      } catch (error) {
        await cancelCardReminder(cardId, reminder.notificationId);
        throw error;
      }
    });
  }, [cardId, cardTitle, data, run]);

  const share = useCallback(() => {
    return run('share', async () => {
      await shareCard(cardId, cardTitle);
    });
  }, [cardId, cardTitle, run]);

  const resetCorrupted = useCallback(() => {
    return run('reset', async () => {
      const next = await cardPlatformStore.update(cardId, () =>
        createEmptyCardPlatform(cardId),
      );
      if (!mountedRef.current) return;

      setData(next);
      setStatus('ready');
      setFailure(null);
    });
  }, [cardId, run]);

  const reload = useCallback(() => {
    setStatus('loading');
    setFailure(null);
    setReloadKey((value) => value + 1);
  }, []);

  const openSettings = useCallback(() => {
    void openAppSettings().catch(() => undefined);
  }, []);

  return {
    data,
    status,
    busy,
    failure,
    permissions,
    takePhoto: takeCardPhoto,
    pickPhoto: pickCardPhoto,
    removePhoto: removeCardPhoto,
    addLocation,
    removeLocation,
    toggleReminder,
    share,
    resetCorrupted,
    reload,
    openSettings,
  };
}
