import * as Location from 'expo-location';
import type { CardLocationMeta } from '../model/cardPlatform';
import { PlatformError } from '../model/platformError';
import { ensurePermission } from './platformPermissions';

export async function readCurrentLocation(): Promise<CardLocationMeta> {
  await ensurePermission('location');

  const servicesEnabled = await Location.hasServicesEnabledAsync();
  if (!servicesEnabled) {
    throw new PlatformError(
      'services_off',
      'Службы геолокации выключены. Включите их в настройках устройства.',
    );
  }

  const { coords, timestamp } = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  return {
    latitude: coords.latitude,
    longitude: coords.longitude,
    accuracy: coords.accuracy ?? null,
    timestamp,
  };
}
