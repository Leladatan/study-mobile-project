import type { PermissionResponse } from 'expo';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { Linking } from 'react-native';
import {
  canRequestAccess,
  isAccessGranted,
  toAccessState,
  type AccessState,
} from '../model/permissionState';
import { PlatformError } from '../model/platformError';

export type PermissionKind = 'camera' | 'location' | 'notifications';

export type PermissionSnapshot = {
  kind: PermissionKind;
  state: AccessState;
  canAskAgain: boolean;
  iosStatus?: number;
  accessPrivileges?: 'all' | 'limited' | 'none';
};

type RawPermission = PermissionResponse & {
  accessPrivileges?: 'all' | 'limited' | 'none';
  ios?: { status?: number; scope?: string; accuracy?: string };
};

const LABELS: Record<PermissionKind, string> = {
  camera: 'камере',
  location: 'геолокации',
  notifications: 'уведомлениям',
};

export function permissionLabel(kind: PermissionKind): string {
  return LABELS[kind];
}

async function readRaw(kind: PermissionKind): Promise<RawPermission> {
  if (kind === 'camera') return ImagePicker.getCameraPermissionsAsync();
  if (kind === 'location') return Location.getForegroundPermissionsAsync();
  return Notifications.getPermissionsAsync();
}

async function requestRaw(kind: PermissionKind): Promise<RawPermission> {
  if (kind === 'camera') return ImagePicker.requestCameraPermissionsAsync();
  if (kind === 'location') return Location.requestForegroundPermissionsAsync();
  return Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowBadge: true, allowSound: true },
  });
}

function toSnapshot(kind: PermissionKind, raw: RawPermission): PermissionSnapshot {
  return {
    kind,
    state: toAccessState({
      granted: raw.granted,
      canAskAgain: raw.canAskAgain,
      status: raw.status,
      accessPrivileges: raw.accessPrivileges,
      iosStatus: raw.ios?.status,
    }),
    canAskAgain: raw.canAskAgain,
    iosStatus: raw.ios?.status,
    accessPrivileges: raw.accessPrivileges,
  };
}

export async function readPermission(kind: PermissionKind): Promise<PermissionSnapshot> {
  return toSnapshot(kind, await readRaw(kind));
}

export async function ensurePermission(kind: PermissionKind): Promise<PermissionSnapshot> {
  let snapshot = await readPermission(kind);
  if (isAccessGranted(snapshot.state)) return snapshot;

  if (!canRequestAccess(snapshot.state)) {
    throw new PlatformError(
      'blocked',
      `Нет доступа к ${LABELS[kind]}. Разрешите его в настройках приложения.`,
      true,
    );
  }

  snapshot = toSnapshot(kind, await requestRaw(kind));
  if (isAccessGranted(snapshot.state)) return snapshot;

  throw new PlatformError(
    snapshot.state === 'blocked' ? 'blocked' : 'permission',
    `Доступ к ${LABELS[kind]} не выдан.`,
    snapshot.state === 'blocked',
  );
}

export async function openAppSettings(): Promise<void> {
  await Linking.openSettings();
}
